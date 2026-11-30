import { readClockDiagnosticSample } from '@nuxt-layers/clock/diagnostics-server'
import { keys, preferences } from '../../shared/clock-preferences'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'no-store')
  if (process.env.CLOCK_TEST_MODE === 'dashboard') return readClockDiagnosticSample()
  const answer = await getConfiguration({ keys, visibility: 'server' })
  if (!answer) throw createError({ statusCode: 503, statusMessage: 'Configuration unavailable' })
  return readClockDiagnosticSample({ preferences: preferences(answer.values) })
})
