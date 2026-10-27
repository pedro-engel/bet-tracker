# Docker Hardening & Settlement Integrity Implementation Plan

**Goal:** Close the defects surfaced while reviewing the just-merged containerization: (1) unvalidated bet/selection result values that get force-cast into the DB and silently corrupt bankroll capital, and (2) a Docker setup that exposes a no-auth API on the network and silently runs a stale database after schema changes.

**Spec:** Grilling review conversation — 2026-10-27 (no written spec doc; this plan is the authority, rulings are provisional).

**Tech Stack:** CAP (`@sap/cds`) + TypeScript, `@cap-js/sqlite`, Docker Compose v2, Nginx.

## Global Constraints

- Backend CAP layered architecture is mandatory (see project CLAUDE.md): routes → handler → business-rules → repositories. A business rule throws `BusinessError` subclasses and never imports the HTTP layer; a repository contains no domain logic.
- All user-facing strings live in `common/response-messages.ts` as named constants — never inline literals.
- Error classes extend `BusinessError`, use `axios` `HttpStatusCode` (never raw numbers), one file per error.
- Repositories use typed entities from `#cds-models` and `db.run(...)`.
- `BetResult` enum values (verbatim): `PENDING`, `WIN`, `LOSS`, `VOID`, `HALF_WIN`, `HALF_LOSS`, `CANCELLED`. Settlement-valid = all except `PENDING`.
- `@cds-models` is NOT generated in the local checkout (built only inside Docker). Any runtime check of valid results MUST use a hardcoded constant set of the seven strings above — do not rely on a runtime object from `#cds-models`.
- CDS model (`db/schema.cds`) is NOT changed by this plan. When touching the `cds` CLI or CAP config, consult CAP docs (cds-mcp if available, else official CAP docs) before changing behavior.
- Tests: Jest + ts-jest. Unit business-rule tests import the rule directly, no mocks, fixed data.

---

## Task 1: Validate result values at the settlement boundary; remove unsafe casts

**Problem:** `BetSettlementValidation` only rejects `PENDING`; any other arbitrary string in a selection payload passes validation, flows through `BetResultComputation.compute` (which for a SINGLE bet returns `selections[0].result` verbatim), is force-cast `as BetResult` in the repositories, and is written to the DB. `CapitalComputation.computeDelta` then hits `default: return 0`, so a genuinely winning bet can be recorded with zero capital impact. The casts (`result as BetResult` in both repos, `(bet as any).betType` in the handler) were added to silence the Docker strict build; they hide this gap.

**Files:**
- Modify: `bet-tracker/srv/services/bet-tracker-service/common/response-messages.ts`
- Create: `bet-tracker/srv/services/bet-tracker-service/common/errors/error-invalid-selection-result.ts`
- Modify: `bet-tracker/srv/services/bet-tracker-service/business-rules/bet-settlement-validation.ts`
- Modify: `bet-tracker/srv/services/bet-tracker-service/handler/on/update-bet-result.handler.ts`
- Modify: `bet-tracker/srv/services/bet-tracker-service/repositories/bet.repository.ts`
- Modify: `bet-tracker/srv/services/bet-tracker-service/repositories/selection.repository.ts`
- Create: `bet-tracker/test/unit/services/bet-tracker-service/business-rules/bet-settlement-validation.test.ts` (if a sibling unit test dir pattern already exists, match it; otherwise follow the project's `test/unit/...` convention)

**Steps:**

- [ ] **Step 1: Add the message constant.** In `response-messages.ts`, add to `BET_RESPONSE_MESSAGES`:
  `INVALID_SELECTION_RESULT: 'Selection result must be one of WIN, LOSS, VOID, HALF_WIN, HALF_LOSS, CANCELLED',`

- [ ] **Step 2: Create `ErrorInvalidSelectionResult`** mirroring `error-pending-selection-result.ts`: extends `BusinessError`, `HttpStatusCode.UnprocessableEntity`, message `BET_RESPONSE_MESSAGES.INVALID_SELECTION_RESULT`, one-line comment above the constructor.

- [ ] **Step 3: Add validation in `bet-settlement-validation.ts`.** Define a module-level `const VALID_SETTLEMENT_RESULTS = ['WIN', 'LOSS', 'VOID', 'HALF_WIN', 'HALF_LOSS', 'CANCELLED'] as const;`. Add `_validateResultsAreValid(payload)` that throws `ErrorInvalidSelectionResult` if any `payload[i].result` is not in that set. Call it from `validate(...)` BEFORE `_validateNoSelectionIsPending` so garbage → `ErrorInvalidSelectionResult` and `PENDING` → `ErrorPendingSelectionResult`. Keep one-line comments per method.

- [ ] **Step 4: Remove the unsafe casts.** The result values reaching the repositories are now validated at the boundary, so the scattered casts are no longer load-bearing:
  - `update-bet-result.handler.ts`: remove `(bet as any).betType` — give the local `bet` type (or the `BetWithSelections` type it uses) a `betType: string` field so `betType` is accessed without a cast.
  - `bet.repository.ts` `settleBet` and `selection.repository.ts` `updateSelectionResults`: eliminate the `result as BetResult` casts. Preferred: type the parameter so the value is typed correctly end-to-end. If `cds-typer`'s strict `UPDATE(...).set(...)` overload genuinely cannot accept the value without a cast, you may keep exactly ONE narrowing cast at that call site WITH a one-line comment stating the value is validated by `BetSettlementValidation`. Do not leave a bare `as any`.
  - `bet.repository.ts` `getBetWithSelections`: the `as any` here exists because the expand projection (`{ ref: ['selections'], expand: ['*'] }`) is not expressible in the typed `.columns` overload. This is a query-builder typing limitation, not a validation gap. Remove it if a typed form works; otherwise narrow it as tightly as possible and add a one-line comment explaining why the cast is required. Record what you chose in the report.

- [ ] **Step 5: Unit test the validation.** Add tests for `BetSettlementValidation` covering: a valid-results payload passes; a payload with an invalid result (e.g. `'Wle'`) throws `ErrorInvalidSelectionResult`; a payload containing `PENDING` throws `ErrorPendingSelectionResult`. Use fixed data, import the rule directly, no mocks. Follow the existing unit-test layout if one exists for this service.

- [ ] **Step 6: Run the test suite** (`npm test` from `bet-tracker/`) and confirm new tests pass and nothing regressed. Record the command and output in the report.

- [ ] **Step 7: Commit** with a `fix:` message describing the settlement validation + cast removal.

---

## Task 2: Docker persistence and network-exposure hardening

**Problem A (silent stale DB):** The backend `Dockerfile` runs `cds deploy` at build time and bakes `db/db.sqlite` into the image; `docker-compose.yml` then mounts named volume `sqlite_data` over `/app/db`. A named volume seeds from the image exactly once; every rebuild afterward the volume wins, so schema changes silently never reach the running container, with no error. **Problem B (exposure):** the API has no authorization (`auth: { "[production]": { "kind": "dummy" } }` bypasses nothing because there are zero `@requires`/`@restrict` annotations — the service is fully open). `docker-compose.yml` publishes `4004:4004` and `3000:80` on `0.0.0.0`, exposing a no-auth read/write API to any network the host joins. **Problem C:** nothing type-checks the backend before the Docker build, so type errors are only discovered at `docker compose up --build`.

**Files:**
- Modify: `bet-tracker/Dockerfile`
- Modify: `docker-compose.yml`
- Modify: `bet-tracker/package.json` (add a typecheck script only)

**Ruling (recorded, provisional — no spec):** Because there is no authentication, bind BOTH published ports to `127.0.0.1` so the app is laptop-local by default. Keep the backend port published (bound to localhost) for debugging rather than removing it. Exposing to a LAN/VPS is deferred until a real auth decision (single-user vs multi-user — open question the user has not answered). Cost if wrong: user wanting LAN access must flip `127.0.0.1` back to `0.0.0.0` knowingly. This is the safe default for a no-auth app.

**Steps:**

- [ ] **Step 1: Research the CAP-idiomatic persistence fix.** Before editing the Dockerfile, consult CAP docs (cds-mcp if available, else official `@sap/cds` / `@cap-js/sqlite` docs) to determine how to get schema changes into a persistent SQLite file across restarts WITHOUT wiping existing user data on every start. Decide between: (a) deploy-on-start only when the DB file is absent (preserves data, schema changes need manual migration), or (b) CAP automatic schema evolution if `@cap-js/sqlite` supports it for a file DB. Record the chosen approach and its tradeoff in the report.

- [ ] **Step 2: Fix persistence in `Dockerfile` + `docker-compose.yml`** per the Step 1 decision. Hard requirements regardless of approach: (i) a schema change in `db/schema.cds`, after `docker compose up --build`, must NOT silently run against the old schema — it either applies or fails loudly; (ii) existing `Bets`/`Bankrolls`/`Selections` rows must survive a normal restart (no re-seed clobbering user data). If you keep a named volume, it must not shadow the mechanism that applies schema changes. Prefer an explicit container entrypoint over relying on the once-only volume seed.

- [ ] **Step 3: Harden exposure in `docker-compose.yml`.** Bind both published ports to localhost: `"127.0.0.1:4004:4004"` and `"127.0.0.1:3000:80"`. Add a comment block above the services explaining: the API has NO authentication (dummy auth), so it is bound to localhost only; exposing to a network requires adding real auth first. (package.json is strict JSON and cannot hold comments — put the security note here.)

- [ ] **Step 4: Add a backend typecheck script** to `bet-tracker/package.json` `scripts` so type errors surface outside Docker. Determine the correct invocation for this CAP+TS project (e.g. `cds build` and/or `tsc --noEmit` against the backend `tsconfig.json`) by checking what the Docker build runs and what tsconfig exists. The script must fail on the type errors that the Docker build would catch. Record the exact script you added and the command you verified it with in the report.

- [ ] **Step 5: Verify.** Run the new typecheck script and confirm it passes on the current tree. If Docker is available, optionally validate `docker compose config` parses. Record commands and output in the report. (A full `docker compose up` is not required if Docker is unavailable in this environment — state that if so.)

- [ ] **Step 6: Commit** with a `fix:` message describing the persistence + exposure + typecheck-script changes.
