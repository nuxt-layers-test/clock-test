import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { z } from 'zod'

// Read only selected fields from Infrastructure's published consumer record.
// This is diagnostic evidence, not an authorization decision or trust adapter.
const evidence = z.object({
  schemaVersion: z.literal(1),
  environment: z.literal('docker-desktop-development'),
  desiredPolicyRevision: z.string().min(1),
  appliedPolicyRevision: z.string().nullable(),
  state: z.enum(['synchronised', 'degraded', 'holdover', 'unavailable']),
  observedAt: z.iso.datetime({ offset: true }),
  validUntil: z.iso.datetime({ offset: true }).nullable(),
  appliedSource: z.string().nullable(),
  witnessSource: z.string().nullable(),
  witnessAuthentication: z.enum(['unverified', 'nts']),
  nativeAuthentication: z.literal('unverified'),
  offsetMilliseconds: z.number().nullable(),
  containerOffsetMilliseconds: z.number().nullable(),
  uncertaintyMilliseconds: z.number().nonnegative().nullable(),
  trusted: z.boolean(),
})

export default defineEventHandler(async event => {
  setResponseHeader(event, 'Cache-Control', 'no-store')
  const root = process.env.ProgramData
  const path = process.env.CLOCK_TEST_UTC_EVIDENCE_FILE ||
    (root ? join(root, 'NuxtLayers-UTC', 'consumer', 'status.json') : undefined)
  if (!path) return { status: 'not-configured' as const, evidence: null }
  try {
    const value = evidence.parse(JSON.parse(await readFile(path, 'utf8')))
    const now = Date.now()
    const observed = Date.parse(value.observedAt)
    const expiry = value.validUntil ? Date.parse(value.validUntil) : NaN
    const fresh = Number.isFinite(observed) && observed <= now && Number.isFinite(expiry) && now < expiry && expiry > observed
    const consistent = value.state === 'synchronised' && value.trusted &&
      value.desiredPolicyRevision === value.appliedPolicyRevision &&
      value.witnessAuthentication === 'nts' && Boolean(value.appliedSource && value.witnessSource) &&
      value.offsetMilliseconds !== null && value.containerOffsetMilliseconds !== null && value.uncertaintyMilliseconds !== null
    // Never upgrade the Clock sample to authoritative time or claim a domain threshold.
    return { status: fresh && consistent ? 'publisher-reports-trusted' as const : 'not-currently-trusted' as const,
      evidence: { ...value, trusted: undefined } }
  } catch {
    return { status: 'unavailable' as const, evidence: null }
  }
})
