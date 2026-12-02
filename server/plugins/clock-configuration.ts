import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { Pool } from 'pg'
import { z } from 'zod'
import { declarations } from '../../shared/clock-preferences'

const connectionSchema = z.object({
  schema: z.string().regex(/^[a-z][a-z0-9_]{0,30}$/),
  host: z.literal('127.0.0.1'),
  port: z.literal(5432),
  database: z.literal('nuxt_layers'),
  user: z.string().regex(/^nl_[a-z][a-z0-9_]{0,30}_runtime$/),
  password: z.string().regex(/^[a-f0-9]{64}$/),
}).strict().refine(c => c.user === 'nl_' + c.schema + '_runtime')

export default defineNitroPlugin(async (nitro) => {
  if (process.env.CLOCK_TEST_MODE === 'dashboard') return // Explicit demonstration only; never acceptance.
  const root = process.env.LOCALAPPDATA
  const path = process.env.CLOCK_TEST_CONFIGURATION_RUNTIME_FILE ||
    (root ? join(root, 'NuxtLayers', 'development', 'owners', 'configuration_test', 'runtime.json') : undefined)
  if (!path) throw new Error('Clock acceptance requires the Configuration owner runtime connection file')
  let connection: z.infer<typeof connectionSchema>
  try { connection = connectionSchema.parse(JSON.parse(await readFile(path, 'utf8'))) }
  catch { throw new Error('Configuration owner runtime connection file unavailable or invalid') }
  const { schema, ...credentials } = connection
  const pool = new Pool({ ...credentials, max: 2, connectionTimeoutMillis: 5000 })
  pool.on('error', () => { console.error('Clock acceptance: Configuration database connection lost') })
  try {
    const { rows } = await pool.query('select current_user as runtime_role, current_database() as database_name')
    if (rows[0]?.runtime_role !== connection.user || rows[0]?.database_name !== connection.database) {
      throw new Error('Unexpected database identity')
    }
    provideConfigurationDatabase({ dialect: 'postgres', pool, schema, runtimeRole: connection.user })
    provideConfigurationCatalogue(declarations)
    provideConfigurationDeployment({})
  } catch {
    await pool.end()
    throw new Error('Configuration database unavailable or incompatible; no fixture fallback')
  }
  nitro.hooks.hook('close', async () => { await pool.end() })
})
