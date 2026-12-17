/**
 * Set an admin's password, or create the admin if the email is new.
 * Reads ADMIN_EMAIL and ADMIN_PASSWORD from the environment so the password
 * never appears in shell history or the process list.
 *
 *   ADMIN_EMAIL=you@example.com ADMIN_PASSWORD=... npx medusa exec ./src/scripts/admin-password.js
 *   (on the VPS: medusa-admin-password)
 */
import type { ExecArgs } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { createUserAccountWorkflow } from "@medusajs/medusa/core-flows"

export default async function adminPassword({ container }: ExecArgs) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const auth = container.resolve(Modules.AUTH)
  const email = (process.env.ADMIN_EMAIL ?? "").trim().toLowerCase()
  const password = process.env.ADMIN_PASSWORD ?? ""

  if (!email || password.length < 8) {
    logger.error("Set ADMIN_EMAIL and an ADMIN_PASSWORD of at least 8 characters.")
    process.exitCode = 1
    return
  }

  const existing = await auth.listProviderIdentities({ provider: "emailpass", entity_id: email })
  if (existing.length) {
    const res = await auth.updateProvider("emailpass", { entity_id: email, password })
    if (!res.success) {
      logger.error(`Could not update the password: ${res.error}`)
      process.exitCode = 1
      return
    }
    logger.info(`Password updated for ${email}.`)
    return
  }

  const { success, authIdentity, error } = await auth.register("emailpass", {
    body: { email, password },
  } as never)
  if (!success || !authIdentity) {
    logger.error(`Could not create login: ${error}`)
    process.exitCode = 1
    return
  }
  await createUserAccountWorkflow(container).run({
    input: { userData: { email }, authIdentityId: authIdentity.id },
  })
  logger.info(`Admin ${email} created.`)
}
