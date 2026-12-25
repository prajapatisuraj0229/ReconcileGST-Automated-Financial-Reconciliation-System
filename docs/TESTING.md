# Testing & Quality Assurance

## Test Stack

- **Runner:** Vitest (`v2.1.9`, Node environment, configured in `vitest.config.ts`)
- **Type Checking:** TypeScript strict mode (`tsc --noEmit`)
- **Linting:** ESLint (`eslint@8.57.1` + `eslint-config-next@14.2.35`, configured in `.eslintrc.json`)
- **Production Build:** `next build` (with `ignoreBuildErrors` and `ignoreDuringBuilds` removed)

## Commands

```bash
npm run typecheck     # Strict TypeScript compilation check
npm run lint          # Next.js ESLint check
npm test              # Run Vitest unit and integration suite once
npm run test:watch    # Run Vitest in watch mode
npm run build         # Full production build (standalone output)
```

## Coverage Areas

### `tests/matching-engine.test.ts` (21 tests)
- Invoice syntax normalization (prefixes, consecutive FY tokens, non-FY digits, delimiters, leading zeros, empty strings).
- GSTIN structural regex validation.
- Safe UTC calendar date parsing (rejects impossible dates like `2026-02-30`).
- Fixed-point `toPaise()` decimal parsing (zero IEEE-754 drift, Indian commas, currency symbols, accounting parentheses/`CR`, 3rd-decimal rounding, large `BigInt` values, INR words).
- Myers 64-bit bit-parallel similarity scoring.
- Rule 88D dual-condition trigger (`>20%` **and** `>₹25,00,000`), border cases, zero-available guard.
- Section 50(3) 18% p.a. simple daily interest integer calculation and reversed-date clamping.
- Empty dataset handling.
- Pass 1 exact match and Section 17(5) blocked ITC (`itcAvailability: 'N'`) exclusion.
- Pass 2 Section 170 `±100n` Paise tolerance and `>100n` `MISMATCHED_VALUE` classification.
- Pass 3 fuzzy matching kept strictly as `PROBABLE_MATCH` (`reviewRequired: true`, `imsActionState: 'PENDING'`, excluded from verified `totalClaimableItcPaise`).
- Duplicate invoice preservation and flagging (`isDuplicate: true`).
- Pass 4 tax-head swap detection (`IGST` vs `CGST+SGST`) without falsely pairing unrelated same-amount invoices.
- Credit Note subtraction in net tax-head breakdowns.
- Synthetic 10,000-record dataset end-to-end reconciliation check.

### `tests/parsers-and-exports.test.ts` (10 tests)
- Parsing `sample_data/gstr2b_real_dataset.json` (`itms` / `igst` / `cgst` / `sgst` schema).
- Parsing official nested `items[].itm_det` schema.
- Error handling for malformed JSON (`ERR_PARSE_001`) and empty files (`ERR_PARSE_007`).
- Parsing `sample_data/purchase_register_real.csv` and reconciling against `gstr2b_real_dataset.json`.
- Zoho CSV `Item Total` header auto-mapping.
- Spreadsheet formula-injection neutralization (CWE-1236) for `=`, `+`, `-`, `@`.
- Form GSTR-1A delta JSON generation and schema validation.
- Non-empty 6-tab Excel workbook binary generation.
- Indian phone number sanitization and empty-phone WhatsApp deep-link safety.
- IMS state machine blocking direct Credit Note rejection without explicit confirmation.

## Actual Execution Results (2026-12-26)

| Check | Command | Result | Evidence |
| :--- | :--- | :--- | :--- |
| Type checking | `npm run typecheck` | PASS | Exit code 0, zero TypeScript errors |
| Linting | `npm run lint` | PASS | `✔ No ESLint warnings or errors` |
| Unit & integration tests | `npm test` | PASS | `2 passed (2)`, `31 passed (31)` (10k synthetic test: 303ms in Vitest) |
| Production build | `npm run build` | Verified separately in final table | See `docs/PRODUCTION_READINESS_REPORT.md` |
| Browser E2E | Interactive Chromium walkthrough | Verified separately in final table | See `docs/screenshots/` |
| Docker build | `docker build` | BLOCKED | Docker daemon not running in local environment |

## Known Testing Limitations

- No automated Playwright/Cypress E2E suite is checked into `package.json`; UI verification was performed manually via browser inspection.
- Code coverage reporting (`@vitest/coverage-v8`) is not installed to keep dev dependencies minimal.
- Note that the 10k dataset execution time reported above (`303ms`) is the actual measured runtime of `ReconciliationEngine.run()` in Node `v24.13.0` on Windows under Vitest — it includes full JS object construction and not a synthetic C++/WASM benchmark.
