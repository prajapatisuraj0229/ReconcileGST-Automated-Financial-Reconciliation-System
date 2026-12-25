# Changelog

All notable changes to ReconcileGST are documented in this file.

## [2.4.1] - 2026-12-26

### Fixed
- Wired real client-side file upload parsing (`parseGstr2bJson` + `parseErpSheet`) in `app/page.tsx` instead of falling back to synthetic demo data.
- Fixed `normalizeInvoiceSyntax` regex so standalone 4-digit serial/year tokens are not stripped into colliding fragments.
- Updated `WaterfallMatchingEngine` Pass 1 to preserve duplicate invoice queues and flag duplicates with `isDuplicate` and `reviewRequired`.
- Updated Pass 2 to enforce date-window checks and surface `MISMATCHED_VALUE` when invoice numbers match but tax/taxable deltas exceed ±₹1.00 (`100n` Paise).
- Kept uncertain Pass 3 fuzzy matches classified as `PROBABLE_MATCH` (`reviewRequired: true`, `imsActionState: 'PENDING'`) instead of counting them as verified safe ITC.
- Guarded Pass 4 tax-head swap detection with date-window and invoice-number similarity (`>= 0.80`) checks to prevent pairing unrelated same-amount invoices.
- Excluded GSTR-2B records marked `itcAvailability === 'N'` (Section 17(5)) from claimable ITC and populated `blocked17_5Count`.
- Computed real IGST/CGST/SGST/Cess breakdowns in `ReconciliationEngine`, `lib/excel-export.ts`, and `components/Drc01cLegalModal.tsx` instead of hardcoded 60/20/20 splits.
- Updated `lib/parser-gstr2b.ts` to support `itm_det`, `items` (flat and nested `itm_det`), and `itms` (`igst/cgst/sgst/cess`) schemas using exact decimal Paise parsing.
- Added `'item total'` alias to `lib/parser-tally.ts` for Zoho CSV imports and narrowed summary-row filtering.
- Removed hardcoded placeholder phone number default from `components/WhatsAppModal.tsx` and `lib/whatsapp-generator.ts`.
- Wired `KpiSummaryCards` clicks to filter the reconciliation table and `SideBySideInspector` GSTR-1A button to export supplier-specific delta JSON.
- Fixed responsive layout overflow in `app/layout.tsx` and `components/VirtualReconTable.tsx`, and enabled pinch-to-zoom accessibility.

### Security
- Added formula-injection sanitization (CWE-1236) to `lib/excel-export.ts`.
- Added HTTP security headers (`CSP`, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`) in `next.config.mjs`.
- Upgraded `next` from `14.2.5` to `14.2.35` to resolve critical Next.js advisories.
- Enforced 25 MB upload limit and extension validation in `components/DropzoneZone.tsx` and `app/page.tsx`.
- Hardened `Dockerfile` with standalone output, non-root execution, and `HEALTHCHECK`.

### Changed
- Removed bypassed build flags (`ignoreBuildErrors`, `ignoreDuringBuilds`) in `next.config.mjs`.
- Removed unused `canvas-confetti` dependencies from `package.json`.
- Updated UI labels, telemetry, and documentation to accurately reflect the pure TypeScript Myers bit-parallel matching engine (no unverified WASM/RapidFuzz runtime claims).

### Added
- Automated Vitest test suite covering normalization, fixed-point math, GSTIN/date validation, Rule 88D, Section 50(3), Pass 1–5 edge cases, parsers, formula sanitization, GSTR-1A, WhatsApp, and IMS state machine.
- ESLint configuration (`.eslintrc.json`), `.env.example`, `SECURITY.md`, `CONTRIBUTING.md`, `CHANGELOG.md`, Dependabot config, and GitHub issue/PR templates.
- Full technical documentation under `docs/`.

## [2.4.0]
- Initial SIH 2026 Next.js 14 application, synthetic sample datasets, and lifecycle planning artifacts.
