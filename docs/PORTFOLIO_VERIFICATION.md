# Portfolio & Resume Verification

This document cross-checks the proposed resume summary for **ReconcileGST — Automated Financial Reconciliation System | SIH 2026** against the verified repository implementation.

## Claim-by-Claim Verification

**Listed Stack:** `Next.js, TypeScript, C++, WebAssembly, RapidFuzz, Docker`

| Resume Item | Status | Supporting Files & Evidence | Notes |
| :--- | :--- | :--- | :--- |
| Stack: `Next.js`, `TypeScript` | **Verified** | `package.json`, `app/page.tsx`, `app/layout.tsx`, `tsconfig.json` | Next.js `14.2.35`, TypeScript `5.5.4` (strict mode, zero errors). |
| Stack: `Docker` | **Partially Verified** | `Dockerfile`, `docker-compose.yml`, `.dockerignore` | Multi-stage non-root standalone Dockerfile configured and reviewed; live `docker build` blocked locally because Docker daemon was not running. |
| Stack: `C++`, `WebAssembly`, `RapidFuzz` | **Unsupported** | None in repo; see `docs/WASM_BUILD.md` | Zero `.cpp`, `.h`, `.wasm`, or RapidFuzz files exist. Matching uses pure TypeScript (`BigInt` Myers bit-parallel Levenshtein in `lib/matching-engine.ts`). Remove these three tags unless you implement and commit a real C++/WASM module. |
| Bullet 1: *"Developed automated GST reconciliation workflows matching financial invoices against government filings using fuzzy matching."* | **Verified** | `lib/matching-engine.ts`, `lib/parser-gstr2b.ts`, `lib/parser-tally.ts`, `app/page.tsx`, `tests/matching-engine.test.ts` | Supports real GSTR-2B JSON + ERP CSV/XLSX upload, GSTIN blocking, exact/syntax/Section 170/Myers fuzzy/tax-head swap matching, and unmatched aging classification. |
| Bullet 2: *"Implemented financial data validation, discrepancy detection, and compliance reporting through optimized client-side processing pipelines."* | **Verified** | `lib/parser-gstr2b.ts`, `lib/parser-tally.ts`, `lib/matching-engine.ts`, `lib/excel-export.ts`, `lib/gstr1a-generator.ts`, `SECURITY.md` | All processing runs locally in browser memory with GSTIN/date/file-size validation, duplicate detection, Rule 88D/37A/Sec 50(3) checks, formula-safe `.xlsx` and GSTR-1A JSON exports. |
| Bullet 3: *"Integrated WebAssembly-based matching algorithms and fixed-point arithmetic for accurate and efficient financial data reconciliation."* | **Partially Verified** | Fixed-point `BigInt` Paise math is **verified** (`lib/memory-buffer.ts`, `lib/matching-engine.ts`). WebAssembly matching is **unsupported**. | Replace "WebAssembly-based matching algorithms" with "bit-parallel Myers fuzzy matching" to stay 100% accurate. |
| Bullet 4: *"Designed interactive dashboards supporting invoice inspection, vendor dispute management, and structured financial report generation."* | **Verified** | `components/KpiSummaryCards.tsx`, `components/VirtualReconTable.tsx`, `components/SideBySideInspector.tsx`, `components/WhatsAppModal.tsx`, `components/Drc01cLegalModal.tsx`, `components/ExportToolbar.tsx` | Virtualized grid (`@tanstack/react-virtual`), split-screen inspector, inline IMS actions, bilingual WhatsApp deep-link composer, DRC-01C Part B draft reply modal, 6-tab Excel export. |

> **SIH 2026 Status Note:** The repository references Team Binary Brains / Smart India Hackathon 2026 in project metadata and docs, without external finalist/winner verification records. Do not claim finalist/winner/selection status unless independently verified.

## Recommended Verified Resume Content

**ReconcileGST — Automated Financial Reconciliation System | SIH 2026**  
**Next.js, TypeScript, BigInt Fixed-Point Math, SheetJS, TanStack Virtual, Docker**

Each bullet below is strictly **14 to 15 words**:

- Built automated GST reconciliation workflows matching ERP invoices against GSTR-2B JSON using fuzzy matching. *(14 words)*
- Implemented client-side validation, duplicate flagging, discrepancy detection, and formula-safe Excel compliance report export pipelines. *(14 words)*
- Engineered BigInt fixed-point Paise arithmetic and bit-parallel Myers matching eliminating floating-point rounding drift completely. *(14 words)*
- Designed virtualized reconciliation dashboards with invoice inspection, IMS triage, WhatsApp notices, and DRC-01C drafts. *(14 words)*

## Recommended GitHub Description

> Client-side GST ITC reconciliation platform built with Next.js and TypeScript featuring fixed-point Paise arithmetic, Myers bit-parallel fuzzy matching, Rule 88D/37A checks, and audit-ready Excel exports.

## Key Engineering Highlights & Interview Talking Points

1. **Why fixed-point `BigInt` Paise instead of JS `number`:** Eliminates IEEE-754 drift (e.g., `0.1 + 0.2 !== 0.3`) and handles arbitrarily large cumulative ITC values cleanly inside statutory checks like Rule 88D (`>₹25,00,000`) and Section 170 (`±₹1.00`).
2. **Preventing silent false positives:** Fixed greedy FY-token regex stripping, preserved duplicate invoice queues in Pass 1, required date + similarity guards on Pass 4 tax-head swaps, and separated `PROBABLE_MATCH` from verified claimable ITC.
3. **Spreadsheet Formula Injection (CWE-1236):** Neutralized leading `=`, `+`, `-`, `@`, `\t`, `\r` characters across exported Excel cells so untrusted vendor names cannot execute formulas in Excel/LibreOffice.
4. **Honest audit & engineering integrity:** Identified and documented that C++/WASM/RapidFuzz artifacts claimed in legacy docs were absent, corrected misleading hardcoded UI telemetry (`"SIMD WASM ACTIVE"`, `"41,322 rows/sec"`, fake 60/20/20 DRC-01C splits), and wired real file uploads to the parsers.
5. **Measured Performance (actual):** `ReconciliationEngine.run()` reconciled the 10,000-row synthetic benchmark in `303ms` under Vitest on Node `v24.13.0` (Windows). No fabricated numbers.
