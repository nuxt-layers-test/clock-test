import { z } from 'zod'
import { defineConfigurationSetting, localeSchema } from '@nuxt-layers/configuration/contracts'
import { formatPattern, isValidTimeZone, parse, type PatternKind } from '@nuxt-layers/clock/core'

const samples = { date: '2026-11-30', time: '18:33:00', localDateTime: '2026-11-30T18:33:00' }
const pattern = (kind: PatternKind) => z.string().min(1).max(128).refine((value) => {
  try { formatPattern(parse(kind, samples[kind]), value); return true }
  catch { return false }
})
const setting = (key: string, schema: z.ZodType<string>, defaultValue: string) =>
  defineConfigurationSetting({ key, schema, default: defaultValue,
    scopes: ['platform', 'tenant', 'group'], visibility: 'members',
    sensitivity: 'organisational', risk: 'low' })

export const declarations = [
  setting('clock.locale', localeSchema, 'en-GB'),
  setting('clock.time-zone', z.string().refine(isValidTimeZone), 'UTC'),
  setting('clock.hour-cycle', z.enum(['h11', 'h12', 'h23', 'h24']), 'h23'),
  setting('clock.date-pattern', pattern('date'), 'dd/MM/yyyy'),
  setting('clock.time-pattern', pattern('time'), 'HH:mm:ss'),
  setting('clock.date-time-pattern', pattern('localDateTime'), 'dd/MM/yyyy HH:mm:ss'),
]
export const keys = declarations.map(({ key }) => key)
export function preferences(values: Record<string, unknown>) {
  const parsed = Object.fromEntries(declarations.map(s => [s.key, s.schema.parse(values[s.key])]))
  return {
    locale: parsed['clock.locale'] as string,
    timeZone: parsed['clock.time-zone'] as string,
    hourCycle: parsed['clock.hour-cycle'] as 'h11' | 'h12' | 'h23' | 'h24',
    datePattern: parsed['clock.date-pattern'] as string,
    timePattern: parsed['clock.time-pattern'] as string,
    dateTimePattern: parsed['clock.date-time-pattern'] as string,
  }
}
