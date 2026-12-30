# @bithomp/xrpl-api

This TypeScript library supports XRPL and Xahau, **one active network at a time**.
Keep that design unless the task explicitly changes it.

## Network and client state

- `Client.setup()` configures the shared client in `src/client.ts`. All servers
  must target the same network and environment. Multiple connections provide
  routing, failover and load balancing. A `networkID` filter provides no isolation.
- Set `nativeCurrency` to `"XRP"` for XRPL or `"XAH"` for Xahau. Match endpoints,
  network IDs and binary definitions to the target mainnet or testnet. Some
  parsers read the shared currency even without a live connection.
- Run tests that change shared state sequentially. `Client.setup([], {})` clears
  the server list but retains the previous currency, fee cushion and fee limit.
  Restore changed settings and mocks in teardown or `finally`. Await
  `Client.disconnect()` before switching networks and close any subscriptions
  and timers the test creates.

## Local checks

Use a Node.js version satisfying `engines.node` in `package.json` and the locked
dependencies. Check `.circleci/config.yml` for the CI runtime. Use npm and the
committed `package-lock.json`. For a clean install, `npm ci` also builds via
`prepare`.

For code changes, build, lint and run the relevant isolated tests. This offline
example covers Xahau serialization, pagination, Batch fees, account settings
and MPT normalization. Adjust the file list to match the change.

```sh
npm run build
npm run lint
npm test -- --no-config --timeout 5000 \
  .test-build/test/app_loader_definitions.test.js \
  .test-build/test/ledger/account_namespace_pagination.test.js \
  .test-build/test/ledger/fee.batch.test.js \
  .test-build/test/models/account_info.test.js \
  .test-build/test/parse/mptoken_normalize.test.js
```

- `npm test` rebuilds `.test-build/` before running Mocha. Use `npm run build:test`
  to compile without running tests. For watch mode, run `npm run build:test -- --watch`
  alongside Mocha watching the compiled files.
- Keep `--no-config` for isolated runs. Otherwise `.mocharc.json` loads
  `.test-build/test/**/*.test.js` even with a file argument or `--grep`. Inspect imports and
  hooks before adding files. For example, `test/models/transaction.test.ts`
  connects to mainnet.
- Add a focused regression test for behavior changes. Prefer mocked connections
  and fixtures in `test/examples/` or `test/fixtures/`. Clone shared JSON before
  mutating it. Cover both networks for shared behavior and include failure cases.

## Live tests and credentials

**`npm test` can submit transactions and payments.** `test/index.test.ts` loads
`config/test.json` via `nconf` and connects to testnet in a root hook.
Individual suites can switch networks, including to mainnet.

- Run the full suite when the configuration and accounts are available and
  appropriate. Check the target of each write first. Use designated test networks
  and test accounts for writes. Never submit mainnet transactions for verification.
- Keep `config/test.json` local and ignored. CI supplies it separately. Never
  print or commit credentials, invent missing secrets or put real keys in
  fixtures. Use disposable keys for offline signing tests.

## Implementation and review

- Trace public APIs from `src/index.ts`. Ledger helpers reach `Client` through
  `src/ledger/index.ts` and `src/client.ts`. Update exports, types, examples and
  documentation together for API changes. Preserve signatures, response shapes,
  error behavior and `src/v1/` compatibility unless explicitly changing them.
- For RPCs, follow `src/connection.ts` and nearby `src/ledger/` helpers for
  routing, timeouts, retries and cleanup. Treat pagination markers as opaque.
  For `account_namespace`, pass the previous page's `ledger_index` as
  `ledgerIndex` with its marker.
- In `src/models/`, `src/parse/` and `src/types/`, preserve distinctions between
  missing, empty and zero values. For example, an omitted `signer_lists` leaves
  blackhole status unknown. An empty list means no signers were returned.
- Use strings, `BigNumber` and `src/common/` conversions for monetary values.
  Distinguish drops, native units, issued currencies and MPT amounts. Check
  units at each boundary, including helpers named for XRP. Preserve fee caps
  and rounding. `maxFee` is in native units and transaction `Fee` is in drops.
- Check feature support and upstream `xrpl` types for each network. Pass the
  selected definitions through encoding, decoding, signing, hashing, fees and
  nested or emitted transactions. `Wallet.getXahauDefinitions()` can return
  `undefined`. Verify changes to `config/xahau_definitions.json` against protocol
  sources and test field codes, round trips and compatibility with known bytes.

## Before finishing

- Edit source in `src/`. The build generates ES2020 CommonJS and declarations
  in the ignored `lib/` directory. Never edit generated files by hand.
- Follow `.prettierrc` and existing TypeScript style. Use the project's pinned
  Prettier with `./node_modules/.bin/prettier --write <file>` for changed files.
  Reserve `npm run format` for formatting all TypeScript and JavaScript in `src/`.
- Review `git status --short` and the diff. Run `git diff --check`. Preserve
  unrelated work and avoid incidental dependency or lockfile changes.
- Skip release commands unless requested. `npm version` runs scripts that
  format and stage source files, then push commits and tags.
- Report behavior changes, affected networks, checks run, failures and relevant
  checks skipped with reasons. For documentation alone, verify paths and
  commands and review the diff. Live tests are unnecessary.
