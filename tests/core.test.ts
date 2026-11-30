import { describe, expect, it } from 'vitest'
import { createClock, createRequiredClock, isValidTimeZone } from '@nuxt-layers/clock/core'
import { declarations, preferences } from '../shared/clock-preferences'

describe('independent public Clock consumer', () => {
  it('rejects a missing required provider and never silently substitutes system time', () => {
    expect(() => createRequiredClock(undefined)).toThrowError('CLOCK_INVALID_CONFIG')
    const failing = createRequiredClock({ now: () => { throw new Error('unavailable') } })
    expect(() => failing.now()).toThrowError('CLOCK_INVALID_INPUT')
    expect(failing.parse('date', '2026-11-30').value).toBe('2026-11-30')
    expect(failing.parseInterchange('rfc3339', '2026-11-30T18:33:00Z').value).toBe('2026-11-30T18:33:00Z')
    expect(failing.parseInterchange('numericDate', 0).value).toBe('1970-01-01T00:00:00Z')
    expect(failing.parseInterchange('httpDate', 'Sun, 06 Nov 1994 08:49:37 GMT').value).toBe('1994-11-06T08:49:37Z')
    expect(() => failing.parseInterchange('httpDate', 'Sunday, 06-Nov-94 08:49:37 GMT')).toThrowError('CLOCK_INVALID_INPUT')
  })
  it('retains explicit instant, zone, DST, patterns and precision', () => {
    const clock = createRequiredClock({ now: () => '2026-10-25T00:30:00.123456789Z' })
    expect(clock.now()).toBe('2026-10-25T00:30:00.123456789Z')
    expect(clock.toZone(clock.now(), 'Europe/London')).toBe('2026-10-25T01:30:00.123456789+01:00[Europe/London]')
    expect(() => clock.resolveLocal('2026-10-25T01:30:00', 'Europe/London')).toThrowError('CLOCK_AMBIGUOUS_LOCAL_TIME')
    expect(clock.formatPattern(clock.parse('date', '2026-11-30'), 'dd/MM/yyyy')).toBe('30/11/2026')
    expect(clock.formatInterchange(clock.parse('instant', clock.now()), 'epochMilliseconds')).toBe(1792888200123)
  })
  it('keeps host preference declarations semantic and non-personal', () => {
    const values = Object.fromEntries(declarations.map(s => [s.key, s.default]))
    const prefs = preferences({ ...values, 'clock.time-zone': 'Europe/London' })
    expect(isValidTimeZone(prefs.timeZone)).toBe(true)
    expect(createClock(prefs).formatPattern({kind: 'date', value: '2026-11-30'}, prefs.datePattern)).toBe('30/11/2026')
    expect(() => preferences({ ...values, 'clock.time-zone': '+01:00' })).toThrow()
    expect(() => preferences({ ...values, 'clock.date-pattern': 'qqqq' })).toThrow()
    expect(() => preferences({ ...values, 'clock.date-pattern': undefined })).toThrow()
    expect(declarations.every(d => !d.scopes.includes('account'))).toBe(true)
  })
})
