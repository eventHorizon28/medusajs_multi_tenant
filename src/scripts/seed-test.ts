import { ExecArgs } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { createUserAccountWorkflow } from "@medusajs/core-flows"
import { loadEnv } from "@medusajs/utils"

if (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD) {
  loadEnv("test", process.cwd())
}

type AuthResult = {
  success: boolean
  error?: string
  authIdentity?: {
    id: string
    app_metadata?: Record<string, unknown>
  }
}

export default async function seedTestData({ container }: ExecArgs) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const storeService = container.resolve(Modules.STORE) as any
  const authService = container.resolve(Modules.AUTH) as any
  const userService = container.resolve(Modules.USER) as any
  const link = container.resolve(ContainerRegistrationKeys.LINK) as any

  const testStoreId = process.env.TEST_STORE_ID
  const adminEmail = process.env.ADMIN_EMAIL
  const adminPassword = process.env.ADMIN_PASSWORD
  const adminFirstName = process.env.ADMIN_FIRST_NAME || "Test"
  const adminLastName = process.env.ADMIN_LAST_NAME || "Admin"
  const defaultStoreName = process.env.TEST_STORE_NAME || "Test Store"

  if (!adminEmail || !adminPassword) {
    throw new Error("ADMIN_EMAIL and ADMIN_PASSWORD are required for seed-test.ts")
  }

  let resolvedStoreId = testStoreId
  if (resolvedStoreId) {
    const configuredStore = await storeService.retrieveStore(resolvedStoreId).catch(() => null)
    if (!configuredStore) {
      throw new Error(
        `Store not found for TEST_STORE_ID=${resolvedStoreId}. Remove TEST_STORE_ID or set a valid one.`
      )
    }
  } else {
    const stores = await storeService.listStores({}, { take: 1 })
    if (stores[0]?.id) {
      resolvedStoreId = stores[0].id
    } else {
      const createdStore = await storeService.createStores({ name: defaultStoreName })
      resolvedStoreId = createdStore.id
    }
  }

  if (!resolvedStoreId) {
    throw new Error("Could not resolve a store ID for test seeding")
  }

  logger.info(`[seed-test] Using store ${resolvedStoreId}`)

  const authInput = {
    url: "/auth/user/emailpass",
    protocol: "http",
    headers: {},
    query: {},
    body: {
      email: adminEmail,
      password: adminPassword,
    },
  }

  let authRes = (await authService.authenticate("emailpass", authInput)) as AuthResult
  if (!authRes.success || !authRes.authIdentity?.id) {
    authRes = (await authService.register("emailpass", authInput)) as AuthResult
  }

  if (!authRes.success || !authRes.authIdentity?.id) {
    const existing = await authService.listAuthIdentities(
      {
        provider_identities: {
          provider: "emailpass",
          entity_id: adminEmail,
        },
      },
      { take: 1 }
    )

    if (existing?.[0]?.id) {
      await authService.updateProvider("emailpass", {
        entity_id: adminEmail,
        password: adminPassword,
      })

      authRes = (await authService.authenticate("emailpass", authInput)) as AuthResult
      if (!authRes.success || !authRes.authIdentity?.id) {
        throw new Error(authRes.error || "Failed to authenticate existing emailpass identity")
      }

      authRes = {
        success: true,
        authIdentity: {
          id: authRes.authIdentity.id,
          app_metadata: authRes.authIdentity.app_metadata,
        },
      }
    } else {
      throw new Error(authRes.error || "Failed to create/retrieve emailpass auth identity")
    }
  }

  let userId = authRes.authIdentity.app_metadata?.user_id as string | undefined

  if (!userId) {
    const existingUsers = await userService.listUsers({ email: adminEmail }, { take: 1 })
    if (existingUsers[0]?.id) {
      userId = existingUsers[0].id
      await authService.updateAuthIdentities({
        id: authRes.authIdentity.id,
        app_metadata: {
          ...(authRes.authIdentity.app_metadata || {}),
          user_id: userId,
        },
      })
      logger.info(`[seed-test] Re-linked existing user ${userId} to auth identity`)
    } else {
      const created = await createUserAccountWorkflow(container).run({
        input: {
          authIdentityId: authRes.authIdentity.id,
          userData: {
            email: adminEmail,
            first_name: adminFirstName,
            last_name: adminLastName,
          },
        },
      })
      userId = created.result.id
      logger.info(`[seed-test] Created user ${userId} for ${adminEmail}`)
    }
  } else {
    const existingUser = await userService.retrieveUser(userId).catch(() => null)
    if (!existingUser) {
      const users = await userService.listUsers({ email: adminEmail }, { take: 1 })
      const fallback = users[0]
      if (!fallback?.id) {
        throw new Error(
          `Auth identity ${authRes.authIdentity.id} has user_id=${userId}, but no user row found`
        )
      }
      userId = fallback.id
    }
    logger.info(`[seed-test] Using existing user ${userId} for ${adminEmail}`)
  }

  const userStoreLinkModule = link.getLinkModule(
    Modules.USER,
    "user_id",
    Modules.STORE,
    "store_id"
  )

  if (!userStoreLinkModule) {
    throw new Error("User-store link module is not available")
  }

  const existingLinks = (await userStoreLinkModule.list(
    { user_id: userId },
    { select: ["user_id", "store_id"] }
  )) as Array<{ user_id: string; store_id: string }>

  const alreadyLinked = existingLinks.some((row) => row.store_id === resolvedStoreId)
  if (!alreadyLinked) {
    if (existingLinks.length) {
      await link.dismiss(
        existingLinks.map((item) => ({
          [Modules.USER]: { user_id: item.user_id },
          [Modules.STORE]: { store_id: item.store_id },
        }))
      )
    }

    await link.create({
      [Modules.USER]: { user_id: userId },
      [Modules.STORE]: { store_id: resolvedStoreId },
    })
    logger.info(`[seed-test] Linked user ${userId} -> store ${resolvedStoreId}`)
  } else {
    logger.info(`[seed-test] User ${userId} already linked to store ${resolvedStoreId}`)
  }

  logger.info("[seed-test] Test prerequisites ready")
}
