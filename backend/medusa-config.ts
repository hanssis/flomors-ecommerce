import { loadEnv, defineConfig } from '@medusajs/framework/utils'

loadEnv(process.env.NODE_ENV || 'development', process.cwd())

const REDIS_URL = process.env.REDIS_URL
const IS_PROD = process.env.NODE_ENV === 'production'

const modules: { resolve: string; options?: Record<string, unknown> }[] = []

// Uploaded product photos. On the VPS they live outside the build folder
// (FILE_UPLOAD_DIR) so a redeploy never deletes them; Nginx serves them at /static.
if (process.env.FILE_UPLOAD_DIR) {
  modules.push({
    resolve: '@medusajs/medusa/file',
    options: {
      providers: [
        {
          resolve: '@medusajs/medusa/file-local',
          id: 'local',
          options: {
            upload_dir: process.env.FILE_UPLOAD_DIR,
            private_upload_dir: process.env.FILE_PRIVATE_UPLOAD_DIR ?? `${process.env.FILE_UPLOAD_DIR}/private`,
            backend_url: process.env.FILE_BACKEND_URL,
          },
        },
      ],
    },
  })
}

// Production: Redis-backed events, workflows and locks (survive restarts,
// safe with more than one process).
if (IS_PROD && REDIS_URL) {
  modules.push(
    { resolve: '@medusajs/medusa/event-bus-redis', options: { redisUrl: REDIS_URL } },
    { resolve: '@medusajs/medusa/workflow-engine-redis', options: { redis: { redisUrl: REDIS_URL } } },
    {
      resolve: '@medusajs/medusa/locking',
      options: {
        providers: [
          { resolve: '@medusajs/medusa/locking-redis', id: 'locking-redis', is_default: true, options: { redisUrl: REDIS_URL } },
        ],
      },
    },
  )
}

module.exports = defineConfig({
  projectConfig: {
    databaseUrl: process.env.DATABASE_URL,
    redisUrl: REDIS_URL,
    http: {
      storeCors: process.env.STORE_CORS!,
      adminCors: process.env.ADMIN_CORS!,
      authCors: process.env.AUTH_CORS!,
      jwtSecret: process.env.JWT_SECRET,
      cookieSecret: process.env.COOKIE_SECRET,
    },
  },
  admin: {
    // Baked into the Admin at build time: the public URL of this backend.
    backendUrl: process.env.MEDUSA_BACKEND_URL,
  },
  modules,
})
