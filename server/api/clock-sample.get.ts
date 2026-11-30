import { useServerClock, serverTimeRuleProvenance } from '@nuxt-layers/clock/server'
import { keys, preferences } from '../../shared/clock-preferences'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'no-store')
  const mode = process.env.CLOCK_TEST_MODE === 'dashboard' ? 'dashboard' : 'integration'
  const answer = mode === 'integration' ? await getConfiguration({ keys, visibility: 'server' }) : null
  if (mode === 'integration' && !answer) throw createError({ statusCode: 503, statusMessage: 'Configuration unavailable' })
  return {
    instant: useServerClock().now(),
    assurance: 'not-verified' as const,
    source: 'server-system-clock' as const,
    rules: serverTimeRuleProvenance(),
    configuration: answer ? { preferences: preferences(answer.values), provenance: Object.fromEntries(keys.map(key => [key, answer.provenance[key]?.source ?? 'unknown'])) } : null,
    mode,
  }
})
