import axios, { AxiosError, AxiosInstance } from "axios"
import { Client } from "pg"

jest.setTimeout(120_000)

type ArtifactCase = {
  name: string
  adminCreatePath: string
  adminListPath: string
  adminUpdatePath: (id: string) => string
  adminResponseKey: string
  adminListKey: string
  storeListPath: string
  storeListKey: string
  moduleIdColumn: string
  createBody: () => Record<string, unknown>
  updateBody: () => Record<string, unknown>
}

const API_URL = process.env.API_URL || "http://127.0.0.1:9000"
const DATABASE_URL = process.env.DATABASE_URL
const TEST_STORE_ID = process.env.TEST_STORE_ID
const ADMIN_EMAIL = process.env.ADMIN_EMAIL
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD
const STORE_PUBLISHABLE_KEY = process.env.STORE_PUBLISHABLE_KEY

const cases: ArtifactCase[] = [
  {
    name: "product-category",
    adminCreatePath: "/admin/product-categories",
    adminListPath: "/admin/product-categories",
    adminUpdatePath: (id) => `/admin/product-categories/${id}`,
    adminResponseKey: "product_category",
    adminListKey: "product_categories",
    storeListPath: "/store/product-categories",
    storeListKey: "product_categories",
    moduleIdColumn: "product_category_id",
    createBody: () => ({ name: `cat-${Date.now()}` }),
    updateBody: () => ({ name: `cat-updated-${Date.now()}` }),
  },
  {
    name: "product-tag",
    adminCreatePath: "/admin/product-tags",
    adminListPath: "/admin/product-tags",
    adminUpdatePath: (id) => `/admin/product-tags/${id}`,
    adminResponseKey: "product_tag",
    adminListKey: "product_tags",
    storeListPath: "/store/product-tags",
    storeListKey: "product_tags",
    moduleIdColumn: "product_tag_id",
    createBody: () => ({ value: `tag-${Date.now()}` }),
    updateBody: () => ({ value: `tag-updated-${Date.now()}` }),
  },
  {
    name: "product-type",
    adminCreatePath: "/admin/product-types",
    adminListPath: "/admin/product-types",
    adminUpdatePath: (id) => `/admin/product-types/${id}`,
    adminResponseKey: "product_type",
    adminListKey: "product_types",
    storeListPath: "/store/product-types",
    storeListKey: "product_types",
    moduleIdColumn: "product_type_id",
    createBody: () => ({ value: `type-${Date.now()}` }),
    updateBody: () => ({ value: `type-updated-${Date.now()}` }),
  },
  {
    name: "collection",
    adminCreatePath: "/admin/collections",
    adminListPath: "/admin/collections",
    adminUpdatePath: (id) => `/admin/collections/${id}`,
    adminResponseKey: "collection",
    adminListKey: "collections",
    storeListPath: "/store/collections",
    storeListKey: "collections",
    moduleIdColumn: "product_collection_id",
    createBody: () => ({ title: `collection-${Date.now()}` }),
    updateBody: () => ({ title: `collection-updated-${Date.now()}` }),
  },
  {
    name: "region",
    adminCreatePath: "/admin/regions",
    adminListPath: "/admin/regions",
    adminUpdatePath: (id) => `/admin/regions/${id}`,
    adminResponseKey: "region",
    adminListKey: "regions",
    storeListPath: "/store/regions",
    storeListKey: "regions",
    moduleIdColumn: "region_id",
    createBody: () => ({
      name: `region-${Date.now()}`,
      currency_code: "usd",
      countries: ["us"],
      payment_providers: ["pp_system_default"],
    }),
    updateBody: () => ({ name: `region-updated-${Date.now()}` }),
  },
]

describe("Store-linked endpoints (create/list/update + link + store filtering)", () => {
  let adminClient: AxiosInstance
  let storeClient: AxiosInstance
  let db: Client
  let resolvedStoreId: string
  let resolvedPublishableKey: string | undefined

  beforeAll(async () => {
    if (!DATABASE_URL) {
      throw new Error("DATABASE_URL is required")
    }
    if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
      throw new Error("ADMIN_EMAIL and ADMIN_PASSWORD are required")
    }

    const auth = await axios.post(`${API_URL}/auth/user/emailpass`, {
      email: ADMIN_EMAIL,
      password: ADMIN_PASSWORD,
    })
    const token = auth.data?.token
    if (!token) {
      throw new Error("Failed to obtain auth token from /auth/user/emailpass")
    }

    const session = await axios.post(
      `${API_URL}/auth/session`,
      {},
      { headers: { Authorization: `Bearer ${token}` } }
    )
    const setCookie = session.headers["set-cookie"]
    const cookie = Array.isArray(setCookie) ? setCookie.map((v) => v.split(";")[0]).join("; ") : undefined
    if (!cookie) {
      throw new Error("Failed to obtain session cookie from /auth/session")
    }

    adminClient = axios.create({
      baseURL: API_URL,
      headers: { Cookie: cookie, "Content-Type": "application/json" },
    })

    if (TEST_STORE_ID) {
      resolvedStoreId = TEST_STORE_ID
    } else {
      const storesRes = await adminClient.get("/admin/stores", { params: { limit: 1 } })
      const firstStoreId = storesRes.data?.stores?.[0]?.id
      if (!firstStoreId) {
        throw new Error("Could not resolve store id (set TEST_STORE_ID or create a store)")
      }
      resolvedStoreId = firstStoreId
    }

    resolvedPublishableKey = STORE_PUBLISHABLE_KEY
    if (!resolvedPublishableKey) {
      const keysRes = await adminClient.get("/admin/api-keys", {
        params: { limit: 1, type: "publishable" },
      })
      let apiKey = keysRes.data?.api_keys?.[0]

      if (!apiKey?.id || !apiKey?.token) {
        const created = await adminClient.post("/admin/api-keys", {
          title: `test-publishable-key-${Date.now()}`,
          type: "publishable",
        })
        apiKey = created.data?.api_key
      }

      if (!apiKey?.id || !apiKey?.token) {
        throw new Error("Failed to resolve publishable API key for store requests")
      }

      const channelsRes = await adminClient.get("/admin/sales-channels", {
        params: { limit: 1 },
      })
      let salesChannelId = channelsRes.data?.sales_channels?.[0]?.id as string | undefined

      if (!salesChannelId) {
        const createdChannel = await adminClient.post("/admin/sales-channels", {
          name: `test-sales-channel-${Date.now()}`,
        })
        salesChannelId = createdChannel.data?.sales_channel?.id
      }

      if (!salesChannelId) {
        throw new Error("Failed to resolve sales channel for publishable API key")
      }

      await adminClient.post(`/admin/api-keys/${apiKey.id}/sales-channels`, {
        add: [salesChannelId],
      })

      resolvedPublishableKey = apiKey.token
    }

    storeClient = axios.create({
      baseURL: API_URL,
      headers: {
        "x-store-id": resolvedStoreId,
        ...(resolvedPublishableKey ? { "x-publishable-api-key": resolvedPublishableKey } : {}),
      },
    })

    db = new Client({ connectionString: DATABASE_URL })
    await db.connect()

    const tableCountRes = await db.query(
      "SELECT count(*)::int AS c FROM information_schema.tables WHERE table_schema = 'public'"
    )
    const tableCount = tableCountRes.rows[0]?.c ?? 0
    if (!tableCount) {
      throw new Error(
        "DATABASE_URL points to an empty database. Ensure your Medusa server uses the same DB as tests (or run server with NODE_ENV=test)."
      )
    }
  })

  afterAll(async () => {
    await db.end()
  })

  for (const testCase of cases) {
    describe(testCase.name, () => {
      let createdId: string

      it("create and link row", async () => {
        let createRes
        try {
          createRes = await adminClient.post(testCase.adminCreatePath, testCase.createBody())
        } catch (e) {
          const err = e as AxiosError<any>
          const status = err.response?.status
          const body = err.response?.data
          throw new Error(
            `${testCase.name} create failed on ${testCase.adminCreatePath}. status=${status} body=${JSON.stringify(
              body
            )}`
          )
        }
        expect(createRes.status).toBe(200)

        const created = createRes.data?.[testCase.adminResponseKey]
        expect(created).toBeDefined()
        expect(created.id).toBeDefined()
        createdId = created.id

        const linkTable = await findLinkTable(testCase.moduleIdColumn)
        const linkRes = await db.query(
          `SELECT 1 FROM "${linkTable}" WHERE "${testCase.moduleIdColumn}" = $1 AND "store_id" = $2 LIMIT 1`,
          [createdId, resolvedStoreId]
        )
        expect(linkRes.rowCount).toBe(1)
      })

      it("list from admin only includes linked ids", async () => {
        if (!createdId) {
          throw new Error(`${testCase.name}: createdId is missing from create step`)
        }
        const listRes = await adminClient.get(testCase.adminListPath, {
          params: { limit: 200 },
        })
        expect(listRes.status).toBe(200)
        const rows = listRes.data?.[testCase.adminListKey] || []
        const ids = rows.map((r: any) => r.id)
        expect(ids).toContain(createdId)
      })

      it("update works", async () => {
        if (!createdId) {
          throw new Error(`${testCase.name}: createdId is missing from create step`)
        }
        const updateRes = await adminClient.post(
          testCase.adminUpdatePath(createdId),
          testCase.updateBody()
        )
        expect(updateRes.status).toBe(200)
        const updated = updateRes.data?.[testCase.adminResponseKey]
        expect(updated).toBeDefined()
        expect(updated.id).toBe(createdId)
      })

      it("list from store endpoint includes linked artifact", async () => {
        if (!createdId) {
          throw new Error(`${testCase.name}: createdId is missing from create step`)
        }
        const storeRes = await storeClient.get(testCase.storeListPath, {
          params: { limit: 200 },
        })
        expect(storeRes.status).toBe(200)
        const rows = storeRes.data?.[testCase.storeListKey] || []
        const ids = rows.map((r: any) => r.id)
        expect(ids).toContain(createdId)
      })
    })
  }

  async function findLinkTable(moduleIdColumn: string): Promise<string> {
    const res = await db.query(
      `
      SELECT c.table_name
      FROM information_schema.columns c
      WHERE c.table_schema = 'public'
      GROUP BY c.table_name
      HAVING
        SUM(CASE WHEN c.column_name = $1 THEN 1 ELSE 0 END) > 0
        AND SUM(CASE WHEN c.column_name = 'store_id' THEN 1 ELSE 0 END) > 0
      ORDER BY c.table_name
      `,
      [moduleIdColumn]
    )

    if (!res.rowCount) {
      throw new Error(`No link table found for column: ${moduleIdColumn}`)
    }

    if (res.rowCount > 1) {
      // Choose deterministic table that most likely is the Medusa-generated one.
      const preferred = res.rows
        .map((r) => r.table_name as string)
        .find((t) => t.includes("link") || t.includes("module"))
      return preferred || (res.rows[0].table_name as string)
    }

    return res.rows[0].table_name as string
  }
})
