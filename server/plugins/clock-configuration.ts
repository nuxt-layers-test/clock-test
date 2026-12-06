import { randomUUID } from 'node:crypto'
import type { ConfigurationSubject } from '@nuxt-layers/configuration/contracts'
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

// Explicit local acceptance fixture only. No HTTP subject resolver or new route is installed.
async function provisionClockPreference(schema: string) {
  if (schema !== 'configuration_test') throw new Error('Clock fixture may only change the dedicated configuration_test owner')
  const key = 'clock.time-zone'
  const current = await getConfiguration({ keys: [key], visibility: 'server' })
  if (!current) throw new Error('Configuration unavailable for Clock fixture')
  if (current.values[key] === 'Europe/London' && current.provenance[key]?.source === 'platform') return

  const groupId = '01900000-0000-7000-8000-000000000101'
  const tenantId = '01900000-0000-7000-8000-000000000102'
  const requester = '01900000-0000-7000-8000-000000000103'
  const approver = '01900000-0000-7000-8000-000000000104'
  const actors = [requester, approver]
  const permission = 'configuration.platform-settings:manage'
  const group = { groupId, tenantId, kind: 'standard' as const, state: 'active' as const, lineage: [groupId] }
  provideConfigurationPlatformGroup(groupId)
  provideConfigurationDirectory({
    describeGroup: async id => id === groupId ? group : null,
    describeActor: async identityId => actors.includes(identityId) ? {
      identityId, kind: 'person', personalGroupId: null, memberships: [{ groupId, tenantId }],
    } : null,
  })
  provideConfigurationTenants({ describeTenant: async id => id === tenantId ? { tenantId, state: 'active' } : null })
  provideConfigurationGovernance({
    describeGroup: async input => input.groupId === groupId && actors.includes(input.identityId) ? {
      ...group, parentId: null, rootId: groupId,
      approvalsRequired: { low: 0, medium: 0, high: 1, critical: 1 },
      referenceRequired: false, safetyPeriods: { publishedDelayHighHours: 72, publishedDelayCriticalHours: 168, approvalExpiryDays: 7 },
      recoveryHoldEndsAt: null, controlledIdentityIds: [],
    } : null,
    isOwner: async () => false,
    countOwners: async () => 0,
  })
  provideConfigurationAccessDecision({
    allows: async input => input.groupId === groupId && input.permission === permission && actors.includes(input.identityId),
    countQualifying: async input => input.groupId === groupId && input.permission === permission ? actors.filter(id => !input.excluding.includes(id)).length : 0,
    riskOf: async () => 'critical',
  })
  const subject = (identityId: string): ConfigurationSubject => ({
    identityId, kind: 'person',
    assurance: { level: 'aal2', phishingResistant: true, authenticatedAt: new Date().toISOString() },
  })
  const changes = getConfigurationChanges()
  const target = { scope: 'platform' as const }
  const view = await changes.readScope({ subject: subject(requester), target })
  if (view.openChanges.length) throw new Error('Resolve existing platform changes before provisioning the Clock fixture')
  const requested = await changes.request({
    subject: subject(requester),
    request: { target, set: { [key]: 'Europe/London' }, expected: { [key]: view.digests[key] ?? null }, justification: { reasonCode: 'clock-acceptance' } },
    correlationId: randomUUID(),
  })
  if (requested.status !== 'awaiting') throw new Error('Clock platform fixture requires independent approval')
  const decided = await changes.decide({
    subject: subject(approver), changeId: requested.changeId, changeDigest: requested.digest,
    decision: 'approve', correlationId: randomUUID(),
  })
  if (decided.status !== 'applied') throw new Error('Clock platform fixture was not applied')
  const after = await getConfiguration({ keys: [key], visibility: 'server' })
  if (after?.values[key] !== 'Europe/London' || after.provenance[key]?.source !== 'platform') throw new Error('Clock platform fixture persistence not verified')
  console.info('Clock acceptance: persisted Europe/London through Configuration request and independent approval')
}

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
    if (process.env.CLOCK_TEST_PROVISION_PLATFORM === '1') await provisionClockPreference(schema)
  } catch (error) {
    await pool.end()
    if (process.env.CLOCK_TEST_PROVISION_PLATFORM === '1') throw error
    throw new Error('Configuration database unavailable or incompatible; no fixture fallback')
  }
  nitro.hooks.hook('close', async () => { await pool.end() })
})
