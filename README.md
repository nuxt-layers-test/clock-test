# Clock independent acceptance

Local-only Nuxt consumer. Consume Clock and Configuration through their published contracts. No private package imports, substitute data store, or Clock-owned synchroniser.

## Candidate acceptance

Clock PR #31 candidate `47bbd66dcd975635d755693970cb47619fcf31db` is temporarily pinned. Configuration follows its accepted master. Do not merge this candidate pin. After Clock acceptance/merge, restore `github:nuxt-layers/clock#master`, refresh the lockfile and repeat affected acceptance.

From this repository on branch `change/clock-independent-acceptance` with Node 26.13.0 and pnpm 12.16.1:

```powershell
fnm use
pnpm install --no-frozen-lockfile
pnpm install --frozen-lockfile
pnpm test:core
pnpm typecheck
pnpm build
```

The first install is required because this new repository has no generated lockfile. Review and commit the generated lockfile; never fabricate it. Check the resolved Clock SHA before recording results.

## Real Configuration integration

Prerequisites: the accepted Docker Desktop development stack, a Configuration-owned migrated and accepted PostgreSQL schema, its scoped runtime connection file (see Infrastructure's `desktop/contracts/database-owner.schema.json`), and the six host-declared Clock settings registered in the Configuration acceptance host. Through the Configuration-governed change flow in the isolated development installation, persist the platform setting `clock.time-zone = Europe/London` and retain the default date pattern. The Configuration owner must complete DB-01; this consumer does not migrate, write directly to or claim ownership of its store. Do not provision another Clock database.

Set the following environment variable to the existing owner runtime connection file, outside source control:

```powershell
$env:CLOCK_TEST_CONFIGURATION_RUNTIME_FILE = '<absolute path to Configuration owner runtime.json>'
pnpm dev
```

Only loopback port 3118 is intended. Do not expose this local acceptance host publicly. In a separate terminal after the server is ready:

```powershell
pnpm test:integration
```

The endpoint accepts no caller-controlled scopes, keys, credentials or time provider. The startup plugin validates the actual scoped database identity and refuses missing or invalid connections. The test requires **platform** provenance for the persisted non-default zone; default/deployment values cannot pass this gate. It exercises actual Configuration resolution and Clock's public server interface with fixed test time, not upstream UTC assurance. Stop the development server when finished.

## Outstanding installation acceptance

Infrastructure's Docker Desktop manifest does not yet publish a UTC synchronisation/assurance consumer resource; APP-03 includes trusted time but remains deferred. No live source authentication, sync/freshness, uncertainty, loss/recovery, or holdover evidence is available from this test. The simulated provider is explicitly unverified. Complete the applicable infrastructure/host assurance contract, verify live operational state, and run final independent acceptance with accepted Clock and Configuration masters before integrating the test template. Preserve infrastructure ownership of NTP/NTS policy and Configuration ownership of presentation settings. No account-level locale or zone store is introduced.
