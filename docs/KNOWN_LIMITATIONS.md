# Known Limitations

This document transparently lists verified technical, statutory, and environmental limitations of ReconcileGST v2.4.1.

## Engine & Performance

- **No C++/WASM binary bundled:** Fuzzy string matching uses pure TypeScript (`BigInt` Myers 64-bit bit-parallel Levenshtein) rather than compiled C++/RapidFuzz WebAssembly.
- **Main-thread execution:** `ReconciliationEngine.run()` executes synchronously on the browser main thread after yielding one animation frame. Very large uploads (approaching the 25 MB limit) may briefly pause UI interaction. A standalone `public/workers/recon-worker.ts` file exists but is not bundled or wired into Next.js.
- **GSTIN-strict blocking:** Records are grouped strictly by exact normalized 15-character GSTIN; cross-branch PAN-level mismatches are not automatically paired.
- **Fuzzy similarity ceiling:** Default Pass 3 threshold is `0.85`. On short invoice numbers (e.g. 12–13 chars), two simultaneous character edits (such as digit transposition `9081` vs `9018`) score `0.846` and intentionally remain unmatched unless the user lowers the threshold.

## Data Parsing & Statutory Scope

- **Date interpretation:** Slash/dash dates like `05/08/2026` are parsed as `DD/MM/YYYY` (Indian convention). Impossible calendar dates (e.g. `2026-02-30`) are flagged rather than fuzzy-matched.
- **GSTIN check-digit math:** `isValidGSTIN()` verifies the statutory 15-character regex structure, not the weighted mod-36 check digit algorithm.
- **Credit Notes:** Credit note amounts are normalized to positive magnitudes in parsers and subtracted by `documentType === 'CRN'` / `invoiceType === 'CRN'` during aggregate tax-head and Rule 88D summaries.
- **No persistence or backend:** Refreshing the browser clears the session. IMS actions (`ACC`, `REJ`, `PND`) are session-only and not synced to the GSTN portal.
- **Not legal or tax advice:** DRC-01C Part B replies, Section 50(3) interest estimates, and GSTR-1A JSON drafts must be reviewed by a qualified Chartered Accountant before submission to tax authorities.

## Environment & Legacy Files

- **Legacy standalone HTML prototypes:** `index.html` and `public/index.html` remain in the repository from earlier iterations and load external CDN scripts (Tailwind, Lucide, SheetJS `0.18.5`) if opened directly. Use the primary Next.js application (`/`).
- **Docker daemon unavailable locally:** Docker artifacts (`Dockerfile`, `docker-compose.yml`, `.dockerignore`) are updated and validated statically, but live `docker build` could not run in this environment because the Docker daemon was stopped.
- **No live deployment URL yet:** Public hosting (recommended: Vercel) has not been executed because external account authorization is required.
- **CSP relaxation:** `next.config.mjs` permits `'unsafe-inline'` and `'unsafe-eval'` inside `script-src` for Next.js compatibility.
