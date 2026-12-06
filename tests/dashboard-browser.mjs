import assert from 'node:assert/strict'
import test from 'node:test'
import { chromium } from 'playwright'
import AxeBuilder from '@axe-core/playwright'

const base = 'http://127.0.0.1:3118'
const expectedSource = process.env.CLOCK_TEST_EXPECT_CONFIGURATION === '1' ? 'host-resolved' : 'clock-defaults'

test('independent Clock diagnostic sample uses the real host endpoint', async () => {
  const response = await fetch(base + '/api/clock-sample', { signal: AbortSignal.timeout(10000) })
  assert.equal(response.status, 200)
  assert.match(response.headers.get('cache-control') ?? '', /no-store/)
  const sample = await response.json()
  assert.match(sample.instant, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,9})?Z$/)
  assert.equal(sample.source, 'server-system-clock')
  assert.equal(sample.assurance, 'not-verified')
  assert.equal(sample.preferenceSource, expectedSource)
  assert.equal(sample.rules.evidence, 'runtime-reported')
  assert.ok(sample.rules.nodeVersion)
  assert.ok(sample.zones.includes('Asia/Tokyo'))
  assert.ok(sample.zones.includes('Europe/London'))
  if (expectedSource === 'host-resolved') assert.equal(sample.preferences.timeZone, 'Europe/London')
  else {
    const acceptance = await fetch(base + '/api/clock-acceptance')
    assert.equal(acceptance.status, 503, 'dashboard mode cannot pass live acceptance')
  }
  const utc = await fetch(base + '/api/utc-evidence')
  assert.equal(utc.status, 200)
  assert.match(utc.headers.get('cache-control') ?? '', /no-store/)
  const published = await utc.json()
  assert.ok(['not-configured', 'unavailable', 'not-currently-trusted', 'publisher-reports-trusted'].includes(published.status))
  if (process.env.CLOCK_TEST_EXPECT_UTC_EVIDENCE === '1') {
    assert.ok(published.evidence, 'requires actual readable Infrastructure consumer evidence')
    assert.ok(['synchronised','degraded','holdover','unavailable'].includes(published.evidence.state))
    assert.ok(!('hostIdentity' in published.evidence))
  }
})

test('Clock dashboard: interactive, appearance, responsive and automated accessibility', async () => {
  const browser = await chromium.launch()
  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, timezoneId: 'America/New_York', locale: 'en-GB' })
    const page = await context.newPage()
    const faults = []
    page.on('pageerror', error => faults.push(error.message))
    page.on('console', message => { if (/hydration/i.test(message.text()) && ['error','warning'].includes(message.type())) faults.push(message.text()) })
    const navigation = await page.goto(base, { waitUntil: 'domcontentloaded' })
    assert.equal(navigation?.status(), 200, 'Clock dashboard index route must return HTTP 200')
    const panel = page.getByRole('region', { name: 'Clock diagnostics' })
    await panel.getByRole('heading', { name: 'Clock verification' }).waitFor()
    const utc = panel.locator('time[datetime]').first()
    await utc.waitFor()
    assert.match(await utc.getAttribute('datetime') ?? '', /Z$/)
    await page.waitForFunction(() => /\d{2}\/\d{2}\/\d{4} \d{2}:\d{2}:\d{2}/.test(document.querySelector('.clock-result strong')?.textContent ?? ''))
    const zones = panel.getByRole('combobox', { name: 'Time zone', exact: true })
    await panel.getByLabel('Search time zones').fill('Tokyo')
    await zones.selectOption('Asia/Tokyo')
    assert.equal(await zones.inputValue(), 'Asia/Tokyo')
    await panel.getByLabel('Date and time pattern', { exact: true }).fill('yyyy-MM-dd HH:mm:ss')
    await page.waitForFunction(() => /\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}/.test(document.querySelector('.clock-result strong')?.textContent ?? ''))
    await panel.getByLabel('Date and time pattern', { exact: true }).fill('qqqq')
    await panel.getByText('CLOCK_INVALID_PATTERN', { exact: true }).waitFor()
    await panel.getByRole('button', { name: 'Reset to server values' }).click()
    assert.equal(await zones.inputValue(), expectedSource === 'host-resolved' ? 'Europe/London' : 'UTC')
    assert.equal(await panel.getByLabel('Local date and time').inputValue(), '2026-10-25T03:30:00')
    await panel.getByText('2026-10-25T03:30:00+00:00[Europe/London] → 2026-10-25T03:30:00Z', { exact: true }).waitFor()
    await panel.getByRole('complementary', { name: 'Infrastructure UTC evidence' }).waitFor()
    await panel.getByRole('button', { name: 'Autumn overlap' }).click()
    await panel.getByText('This local time occurs twice.', { exact: false }).waitFor()
    await panel.getByText('CLOCK_AMBIGUOUS_LOCAL_TIME', { exact: true }).waitFor()
    await panel.getByLabel('Disambiguation').selectOption('later')
    await panel.getByText('2026-10-25T01:30:00+00:00[Europe/London] → 2026-10-25T01:30:00Z', { exact: true }).waitFor()
    await panel.getByRole('button', { name: 'Spring gap' }).click()
    await panel.getByText('This local time does not exist', { exact: false }).waitFor()
    await panel.getByText('CLOCK_NONEXISTENT_LOCAL_TIME', { exact: true }).waitFor()
    await panel.getByText('2026-02-28', { exact: true }).waitFor()
    await panel.getByText('23 hours', { exact: true }).waitFor()
    await panel.getByLabel('Protocol format').selectOption('numericDate')
    await panel.getByText('2026-11-08T17:00:00Z → 1794157200', { exact: true }).waitFor()
    await panel.getByRole('button', { name: 'Simulate provider failure' }).click()
    await panel.getByText('CLOCK_PROVIDER_UNAVAILABLE', { exact: true }).waitFor()
    await panel.getByText('2026-11-30T12:00:00Z', { exact: true }).waitFor()
    await panel.getByRole('button', { name: 'Restore simulated provider' }).click()
    await panel.getByText('CLOCK_PROVIDER_UNAVAILABLE', { exact: true }).waitFor({ state: 'hidden' })

    for (const mode of ['light', 'dark']) {
      await page.getByRole('button', { name: mode, exact: true }).click()
      await page.waitForFunction(dark => document.documentElement.classList.contains('dark') === dark, mode === 'dark')
      const theme = await panel.locator('.clock-panel').first().evaluate(el => getComputedStyle(el).backgroundColor)
      assert.notEqual(theme, 'rgba(0, 0, 0, 0)', 'Theme Manager panel utility must resolve')
      const results = await new AxeBuilder({ page }).include('main').withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze()
      assert.deepEqual(results.violations.map(v => ({ id: v.id, nodes: v.nodes.map(n => n.target) })), [], mode + ' accessibility')
    }
    for (const width of [320, 390, 768, 1024, 1440, 1920]) {
      await page.setViewportSize({ width, height: 900 })
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), `Clock must reflow at ${width}px`)
      await panel.getByRole('navigation', { name: 'Clock sections' }).waitFor()
      assert.ok(await panel.getByRole('link', { name: 'Assurance' }).isVisible())
    }
    await page.setViewportSize({ width: 390, height: 844 })
    await panel.getByRole('button', { name: 'Spring gap' }).focus()
    assert.ok(await panel.getByRole('button', { name: 'Spring gap' }).evaluate(el => el === document.activeElement), 'keyboard focus')
    await page.route('**/api/clock-sample', route => route.fulfill({ status: 503, contentType: 'application/json', body: '{"statusMessage":"Unavailable"}' }))
    await panel.getByRole('button', { name: 'Refresh server sample' }).click()
    await panel.getByRole('alert').filter({ hasText: 'Server sample unavailable' }).waitFor()
    assert.equal(await panel.locator('#clock-overview time').count(), 0, 'stale time must not be displayed as current')
    await page.unroute('**/api/clock-sample')
    await panel.getByRole('button', { name: 'Refresh server sample' }).click()
    await panel.getByRole('alert').filter({ hasText: 'Server sample unavailable' }).waitFor({ state: 'hidden' })
    assert.deepEqual(faults, [])
  } finally { await browser.close() }
})
