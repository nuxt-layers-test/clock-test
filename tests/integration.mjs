import assert from 'node:assert/strict'
import test from 'node:test'

test('real Configuration platform preference through independent Nitro Clock consumer', async () => {
  const response = await fetch('http://127.0.0.1:3118/api/clock-acceptance', { signal: AbortSignal.timeout(10000) })
  assert.equal(response.status, 200)
  assert.match(response.headers.get('cache-control') ?? '', /no-store/)
  const actual = await response.json()
  // This value must already have been persisted through Configuration's
  // approved change flow. Neither defaults nor deployment overrides qualify.
  assert.equal(actual.timeZone, 'Europe/London')
  assert.equal(actual.preferenceSource, 'platform')
  assert.equal(actual.instant, '2026-10-25T00:30:00.123456789Z')
  assert.equal(actual.zoned, '2026-10-25T01:30:00.123456789+01:00[Europe/London]')
  assert.equal(actual.formattedDate, '30/11/2026')
  assert.equal(actual.provenance.instant, '2026-10-25T01:30:00Z')
  assert.equal(actual.provenance.disambiguation, 'later')
  assert.equal(actual.provenance.rules.evidence, 'runtime-reported')
  assert.equal(actual.sourceMode, 'isolated-simulation')
  assert.equal(actual.trustedTimeAssurance, 'not-verified')
})

test('real Configuration values are delivered through Clock-owned diagnostics', async () => {
  const response = await fetch('http://127.0.0.1:3118/api/clock-sample', { signal: AbortSignal.timeout(10000) })
  assert.equal(response.status, 200)
  assert.match(response.headers.get('cache-control') ?? '', /no-store/)
  const sample = await response.json()
  assert.equal(sample.preferenceSource, 'host-resolved')
  assert.equal(sample.preferences.timeZone, 'Europe/London')
  assert.equal(sample.preferences.datePattern, 'dd/MM/yyyy')
  assert.equal(sample.source, 'server-system-clock')
  assert.equal(sample.assurance, 'not-verified')
  assert.equal(sample.rules.evidence, 'runtime-reported')
})
