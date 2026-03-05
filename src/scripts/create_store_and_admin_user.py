#!/usr/bin/env python3
"""
Raw SQL bootstrap script for Medusa multitenancy:
1) create store
2) create admin user (in `user` table)
3) create user<->store link row

python src/scripts/create_store_and_admin_user.py \
  --store-name "My New Store" \
  --admin-email "newadmin@example.com" \
  --admin-first-name "New" \
  --admin-last-name "Admin"

python src/scripts/create_store_and_admin_user.py \
  --database-url "postgresql://user:pass@localhost:5432/dbname" \
  --store-name "My New Store" \
  --admin-email "newadmin@example.com"


Notes:
- This script DOES NOT create auth/emailpass credentials.
- It creates the commerce user record + store link only.
- For login-ready invited users, use the invite/accept flow.
"""

from __future__ import annotations

import argparse
import os
import secrets
import string
from dataclasses import dataclass
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional, Sequence, Tuple

try:
    import psycopg2
    import psycopg2.extras
except Exception as exc:  # pragma: no cover
    raise SystemExit(
        "Missing dependency: psycopg2-binary\n"
        "Install with: pip install psycopg2-binary\n"
        f"Import error: {exc}"
    )


def now_utc() -> datetime:
    return datetime.now(timezone.utc)


def gen_id(prefix: str) -> str:
    alphabet = string.ascii_lowercase + string.digits
    return f"{prefix}_{''.join(secrets.choice(alphabet) for _ in range(26))}"


@dataclass
class ColumnInfo:
    name: str
    is_nullable: bool
    has_default: bool
    data_type: str


def get_columns(cur, table: str) -> List[ColumnInfo]:
    cur.execute(
        """
        SELECT
          column_name,
          is_nullable = 'YES' AS is_nullable,
          column_default IS NOT NULL AS has_default,
          data_type
        FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = %s
        ORDER BY ordinal_position
        """,
        (table,),
    )
    return [
        ColumnInfo(
            name=r[0],
            is_nullable=bool(r[1]),
            has_default=bool(r[2]),
            data_type=r[3],
        )
        for r in cur.fetchall()
    ]


def table_exists(cur, table: str) -> bool:
    cur.execute(
        """
        SELECT 1
        FROM information_schema.tables
        WHERE table_schema = 'public' AND table_name = %s
        """,
        (table,),
    )
    return cur.fetchone() is not None


def find_user_store_link_table(cur) -> str:
    cur.execute(
        """
        SELECT table_name
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND column_name IN ('user_id', 'store_id')
        GROUP BY table_name
        HAVING COUNT(DISTINCT column_name) = 2
        ORDER BY table_name
        """
    )
    candidates = [r[0] for r in cur.fetchall()]
    if not candidates:
        raise RuntimeError(
            "No link table with both user_id and store_id was found."
        )

    preferred = [
        t
        for t in candidates
        if "user" in t.lower() and "store" in t.lower()
    ]
    if len(preferred) == 1:
        return preferred[0]
    if len(candidates) == 1:
        return candidates[0]

    raise RuntimeError(
        f"Multiple possible link tables found: {candidates}. "
        "Pass --link-table explicitly."
    )


def first_row(cur, sql: str, params: Sequence[Any]) -> Optional[Tuple[Any, ...]]:
    cur.execute(sql, params)
    return cur.fetchone()


def insert_dynamic(
    cur,
    table: str,
    values: Dict[str, Any],
) -> None:
    cols = get_columns(cur, table)
    by_name = {c.name: c for c in cols}

    payload = dict(values)
    ts = now_utc()

    if "id" in by_name and "id" not in payload and not by_name["id"].has_default:
        payload["id"] = gen_id("link")
    if "created_at" in by_name and "created_at" not in payload:
        payload["created_at"] = ts
    if "updated_at" in by_name and "updated_at" not in payload:
        payload["updated_at"] = ts

    required_missing = []
    for c in cols:
        if c.name in payload:
            continue
        if c.is_nullable or c.has_default:
            continue
        required_missing.append(c.name)
    if required_missing:
        raise RuntimeError(
            f"Missing required columns for table {table}: {required_missing}"
        )

    insert_cols = [k for k in payload.keys() if k in by_name]
    placeholders = ", ".join(["%s"] * len(insert_cols))
    col_sql = ", ".join([f'"{c}"' for c in insert_cols])
    sql = f'INSERT INTO "{table}" ({col_sql}) VALUES ({placeholders})'
    cur.execute(sql, [payload[c] for c in insert_cols])


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Create store + admin user + user-store link via raw SQL"
    )
    parser.add_argument(
        "--database-url",
        default=os.getenv("DATABASE_URL"),
        help="Postgres connection URL (default: DATABASE_URL env)",
    )
    parser.add_argument("--store-id", default=None)
    parser.add_argument("--store-name", required=True)
    parser.add_argument("--admin-user-id", default=None)
    parser.add_argument("--admin-email", required=True)
    parser.add_argument("--admin-first-name", default=None)
    parser.add_argument("--admin-last-name", default=None)
    parser.add_argument(
        "--link-table",
        default=None,
        help="Optional explicit user<->store link table name",
    )

    args = parser.parse_args()
    if not args.database_url:
        raise SystemExit(
            "Missing database URL. Pass --database-url or set DATABASE_URL."
        )

    conn = psycopg2.connect(args.database_url)
    conn.autocommit = False

    created_store = False
    created_user = False
    created_link = False

    try:
        with conn.cursor() as cur:
            if not table_exists(cur, "store"):
                raise RuntimeError('Table "store" not found.')
            if not table_exists(cur, "user"):
                raise RuntimeError('Table "user" not found.')

            # 1) Store
            store_id = args.store_id or gen_id("store")
            store_row = first_row(
                cur,
                'SELECT id FROM "store" WHERE id = %s',
                (store_id,),
            )
            if not store_row:
                insert_dynamic(
                    cur,
                    "store",
                    {
                        "id": store_id,
                        "name": args.store_name,
                    },
                )
                created_store = True

            # 2) User
            user_row = first_row(
                cur,
                'SELECT id FROM "user" WHERE email = %s AND deleted_at IS NULL',
                (args.admin_email,),
            )
            if user_row:
                user_id = user_row[0]
            else:
                user_id = args.admin_user_id or gen_id("user")
                insert_dynamic(
                    cur,
                    "user",
                    {
                        "id": user_id,
                        "email": args.admin_email,
                        "first_name": args.admin_first_name,
                        "last_name": args.admin_last_name,
                    },
                )
                created_user = True

            # 3) User<->Store link
            link_table = args.link_table or find_user_store_link_table(cur)
            if not table_exists(cur, link_table):
                raise RuntimeError(f'Link table "{link_table}" not found.')

            link_cols = {c.name for c in get_columns(cur, link_table)}
            if "deleted_at" in link_cols:
                where_deleted = " AND deleted_at IS NULL"
            else:
                where_deleted = ""

            cur.execute(
                f'SELECT 1 FROM "{link_table}" WHERE user_id = %s AND store_id = %s{where_deleted}',
                (user_id, store_id),
            )
            if not cur.fetchone():
                insert_dynamic(
                    cur,
                    link_table,
                    {
                        "user_id": user_id,
                        "store_id": store_id,
                    },
                )
                created_link = True

        conn.commit()
        print("Success")
        print(
            {
                "store_id": store_id,
                "user_id": user_id,
                "link_table": link_table,
                "created_store": created_store,
                "created_user": created_user,
                "created_link": created_link,
                "note": (
                    "User row + store link created. "
                    "If you need password login, use invite/accept flow "
                    "or create auth_identity/provider_identity separately."
                ),
            }
        )
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


if __name__ == "__main__":
    main()

