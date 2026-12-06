# Clock independent acceptance

Local-only Nuxt host. Reuses Clock's optional diagnostic presentation and Theme Manager's public semantic vocabulary. No duplicate Clock GUI, private imports or direct provider control.

## Accepted baseline verification

Clock PR #32 was squash merged at `7b005378bb19b28d5c4dedc0227ffee2cef24b7b`. Consume `github:nuxt-layers/clock#master` and record its resolved revision in the generated lockfile.

From branch `change/clock-presentation-standard`, with Node 26.14.0 and pnpm 12.25.1:

```powershell
fnm use
pnpm install --no-frozen-lockfile
pnpm install --frozen-lockfile
pnpm test:core
pnpm typecheck
pnpm build
$env:PLAYWRIGHT_BROWSERS_PATH = '0'
pnpm exec playwright install chromium
```

The accepted Clock revision and Theme Manager/Playwright dependencies require local lockfile regeneration. Review and commit the generated lockfile; it is not fabricated here.

## Dashboard verification

In terminal 1:

```powershell
pnpm dev:dashboard
```

Open http://127.0.0.1:3118/. This explicitly selected mode reads actual server system time and runtime rule provenance and supplies Clock defaults. It does not connect to a Configuration store and the integration acceptance endpoint returns HTTP 503. No preference writes or fixture claim of authoritative UTC.

In terminal 2:

```powershell
$env:PLAYWRIGHT_BROWSERS_PATH = '0'
pnpm test:browser
```

Browser checks cover the real sample API, preferences, zone filtering, patterns, calendar and elapsed arithmetic, DST, protocol conversion, simulated outage/recovery, HTTP failure/recovery, semantic appearance, mobile width and automated axe checks. Automated accessibility checks are not a full WCAG audit.

## Real Configuration integration

Stop the dashboard server before starting integration mode. Requires the Docker Desktop development stack, accepted Configuration-owned migrated PostgreSQL schema and its existing runtime connection file. Register the six Clock preferences in the Configuration-owning host and persist `clock.time-zone = Europe/London` via the governed Configuration change flow; retain the default date pattern. Do not create a Clock database or write directly to Configuration tables.

Terminal 1 (the standard Configuration acceptance owner runtime file is discovered from LOCALAPPDATA). To explicitly provision the missing platform time zone in the dedicated configuration_test owner, use:

```powershell
$env:CLOCK_TEST_PROVISION_PLATFORM = '1'
pnpm dev
```

The opt-in startup operation uses separate synthetic requester and approver identities, the public Configuration change workflow and the actual runtime database. It is idempotent for an already persisted Europe/London platform value, rejects other database owners and refuses to proceed when existing platform changes need resolution. It registers no HTTP authentication resolver or mutation route. Stop the server once provisioned, remove the environment flag and restart normally:

```powershell
Remove-Item Env:CLOCK_TEST_PROVISION_PLATFORM -ErrorAction SilentlyContinue
pnpm dev
```

For a different approved Configuration owner, set `CLOCK_TEST_CONFIGURATION_RUNTIME_FILE` in a local, Git-ignored `.env` file. Do not store credentials in the repository. Dashboard mode remains explicitly separate; an unavailable database never selects dashboard mode automatically.

Terminal 2:

```powershell
$env:PLAYWRIGHT_BROWSERS_PATH = '0'
$env:CLOCK_TEST_EXPECT_CONFIGURATION = '1'
pnpm test:integration
pnpm test:browser
```

Both the persisted platform-provenance acceptance endpoint and the real Clock diagnostic sample are checked. No default fallback if Configuration is unavailable.

## Infrastructure UTC publisher evidence

Infrastructure's current `utc-assurance` resource publishes a read-only desktop consumer record at `%ProgramData%/NuxtLayers-UTC/consumer/status.json`. After the infrastructure owner has provisioned the publisher and approved reader ACL, the standard path is discovered automatically in either mode. An alternative approved path may be set using `CLOCK_TEST_UTC_EVIDENCE_FILE` in a local, Git-ignored `.env` file.

To require actual readable evidence during the independent browser suite, set in terminal 2:

```powershell
$env:CLOCK_TEST_EXPECT_UTC_EVIDENCE = '1'
pnpm test:browser
```

The host displays only selected published fields and distinguishes missing, unavailable, stale/inconsistent and publisher-reported trusted evidence. This is not a complete schema validator, a protected-operation assurance adapter or proof of live UTC acceptance. Clock still labels its own system reading unverified. Infrastructure remains responsible for synchronisation and source evidence; operational gates UTC-01/APP-03 and domain-specific thresholds remain separate.

Only loopback port 3118 is intended. Do not expose this development host publicly. Stop it when finished.
