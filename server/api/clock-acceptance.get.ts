import { useRequiredServerClock, resolveServerLocalWithProvenance } from '@nuxt-layers/clock/server'
import { keys, preferences } from '../../shared/clock-preferences'

// This local-only acceptance route reads only the six host-declared platform
// preferences. It accepts no caller-controlled scope, keys or time provider.
export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'no-store')
  if (process.env.CLOCK_TEST_MODE === 'dashboard') throw createError({ statusCode: 503, statusMessage: 'Integration acceptance disabled in dashboard mode' })
  const answer = await getConfiguration({ keys, visibility: 'server' })
  if (!answer) throw createError({ statusCode: 503, statusMessage: 'Configuration unavailable' })
  const prefs = preferences(answer.values)
  const simulation = '2026-10-25T00:30:00.123456789Z'
  const clock = useRequiredServerClock({ now: () => simulation }, prefs)
  const provenance = resolveServerLocalWithProvenance('2026-10-25T01:30:00', prefs.timeZone, 'later')
  return {
    timeZone: prefs.timeZone,
    preferenceSource: answer.provenance['clock.time-zone']?.source ?? null,
    instant: clock.now(),
    zoned: clock.toZone(clock.now(), prefs.timeZone),
    formattedDate: clock.formatPattern(clock.parse('date', '2026-11-30'), prefs.datePattern),
    provenance,
    sourceMode: 'isolated-simulation',
    trustedTimeAssurance: 'not-verified',
  }
})
