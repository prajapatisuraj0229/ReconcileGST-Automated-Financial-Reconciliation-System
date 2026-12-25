# ReconcileGST — Automated Financial Reconciliation System

Client-side GST Input Tax Credit (ITC) reconciliation workstation built with Next.js 14 and TypeScript. Match ERP purchase registers against official Form GSTR-2B JSON payloads directly in browser memory using exact `BigInt` fixed-point Paise arithmetic, multi-stage fuzzy matching, statutory exposure checks, and formula-safe Excel audit exports.

![Next.js](https://img.shields.io/badge/Next.js-14.2.35-black?style=flat-square&logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-5.5.4-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-2.1.9-6E9F18?style=flat-square&logo=vitest&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-ready-2496ED?style=flat-square&logo=docker&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-green?style=flat-square)

> **SIH 2026 Project** — Built by Team Binary Brains.  
> *Disclaimer: ReconcileGST is an independent engineering project to assist reconciliation workflows. It is not an official government GSTN platform or a substitute for professional tax advice.*

---

## Project Overview

Indian businesses reconciling inward GST Input Tax Credit between GSTR-2B auto-drafted statements and internal ERP purchase registers (Tally, Zoho Books, Busy, Marg, SAP) routinely encounter:

- Inconsistent invoice numbering (prefixes like `INV/`, `TAX-`, financial-year tokens, leading zeros, delimiters).
- Rounding variances within Section 170 tolerances (`±₹1.00`) vs material tax discrepancies.
- Typographical / OCR discrepancies requiring review before claiming ITC.
- Tax-head swaps (`IGST` vs `CGST + SGST`) and Section 17(5) blocked credits (`itcAvailability = 'N'`).
- Duplicate invoice entries and missing supplier GSTR-1 filings triggering Rule 88D (Form GST DRC-01C) or Rule 37A / Section 50(3) risk.
- Sensitive ledger privacy concerns when uploading financial records to third-party SaaS tools.

ReconcileGST performs ingestion, normalization, matching, discrepancy classification, and export generation **locally in browser memory** with no backend API, no database, and no server-side file upload.

---

## Core Features (Verified)

- **Real Client-Side File Ingestion:** Drag-and-drop or browse GSTR-2B `.json` (`itm_det`, flat/nested `items`, and `itms` schemas) and ERP `.xlsx`, `.xls`, `.csv`, `.tsv` registers (with a 25 MB client-side size limit and extension validation).
- **Fixed-Point Monetary Arithmetic (`BigInt` Paise):** Eliminates IEEE-754 floating-point drift by representing all values as integer Paise (`1 INR = 100 Paise`) via `lib/memory-buffer.ts`.
- **5-Stage Matching Waterfall:**
  1. Duplicate detection & Pass 1 exact composite match (preserves duplicate queues, defers tax-head swaps, isolates Section 17(5) blocked credits).
  2. Pass 2 canonical syntax normalization, date-window guard, Section 170 `±₹1.00` (`100n` Paise) tolerance, and explicit `MISMATCHED_VALUE` flagging.
  3. Pass 3 Myers 64-bit bit-parallel fuzzy matching (pure TypeScript `BigInt`) — uncertain matches stay in `PROBABLE_MATCH` (`reviewRequired: true`, excluded from verified claimable ITC).
  4. Pass 4 Place of Supply / tax-head swap (`IGST` vs `CGST+SGST`) detection guarded by date window and invoice-number similarity (`>= 0.80`).
  5. Pass 5 unmatched classification (`MISSING_IN_GSTR2B` with Rule 37A aging buckets & Section 50(3) simple interest estimate, and `MISSING_IN_PR`).
- **Rule 88D (DRC-01C) Exposure Check:** Implements the dual threshold (`>20%` **and** `>₹25,00,000`) using exact integer scaling and real IGST/CGST/SGST/Cess aggregates.
- **Interactive Dashboard & Inspection:** Virtualized table (`@tanstack/react-virtual`), KPI summary cards wired to filters, status/IMS tabs, search (`/`), keyboard navigation, and a side-by-side ERP vs GSTR-2B inspector drawer.
- **Vendor Recovery & Compliance Drafts:** Inline IMS triage states (`ACCEPT`, `REJECT`, `PENDING`), bilingual English/Hinglish `wa.me` WhatsApp deep-link composer, Form GST DRC-01C Part B draft reply generator, and Form GSTR-1A delta JSON builder/validator.
- **Formula-Safe Audit Export:** 6-tab `.xlsx` workbook via SheetJS `0.20.3` with real tax-head breakdowns and spreadsheet formula-injection neutralization (CWE-1236).
- **1-Click Synthetic Demo:** Loads 10,000 synthetic Indian B2B records (`Ctrl + D`) for immediate evaluation without confidential data.

---

## System Architecture

```mermaid
flowchart TD
  User["User / CA / Finance Team"] --> UI["Next.js 14 App Router UI<br/>(app/page.tsx)"]
  UI --> Drop["DropzoneZone<br/>Extension + 25 MB Guard"]
  UI --> Demo["Synthetic 10k Generator<br/>(lib/sample-data.ts)"]

  Drop --> G2B["GSTR-2B JSON Parser<br/>(lib/parser-gstr2b.ts)"]
  Drop --> ERP["ERP Sheet Parser<br/>(lib/parser-tally.ts)"]

  G2B --> Paise["BigInt Paise Converter<br/>(lib/memory-buffer.ts)"]
  ERP --> Paise
  Paise --> Engine["ReconciliationEngine<br/>(lib/matching-engine.ts)"]
  Demo --> Engine

  Engine --> Blocks["InvertedHashBlocker<br/>GSTIN Buckets O(N+M)"]
  Blocks --> Passes["5-Stage Matching Waterfall"]
  Passes --> Sentinel["Rule 88D / Sec 50(3) / Rule 37A"]
  Sentinel --> View["KPI Cards, VirtualReconTable,<br/>SideBySideInspector"]
  View --> Export["6-Tab Excel, GSTR-1A JSON,<br/>WhatsApp & DRC-01C Drafts"]
```

---

## Reconciliation Workflow

```mermaid
flowchart LR
  A["Upload GSTR-2B JSON<br/>& ERP CSV/XLSX"] --> B["Parse & Normalize<br/>to BigInt Paise"]
  B --> C["Group by GSTIN"]
  C --> D["Pass 1: Exact Match<br/>(Preserve Duplicates)"]
  D --> E["Pass 2: Syntax &<br/>Sec 170 (±₹1.00)"]
  E --> F["Pass 3: Myers Fuzzy<br/>(Manual Review)"]
  F --> G["Pass 4: Tax-Head Swap<br/>(IGST vs CGST+SGST)"]
  G --> H["Pass 5: Unmatched &<br/>Rule 37A Aging"]
  H --> I["Inspect, Triage IMS,<br/>& Export Audit Files"]
```

---

## Technology Stack

| Technology | Version / Spec | Purpose |
| :--- | :--- | :--- |
| **Next.js** | `14.2.35` | App Router framework, security headers, standalone Docker builds |
| **TypeScript** | `5.5.4` | Strict domain contracts, reconciliation engine, parsers |
| **React** | `18.3.1` | Interactive UI, modals, side-by-side inspector |
| **Tailwind CSS** | `3.4.10` | Responsive institutional dark theme |
| **@tanstack/react-virtual** | `3.10.8` | Virtualized scrolling for 10,000+ rows |
| **SheetJS (`xlsx`)** | `0.20.3` (official tarball) | `.xlsx` ingestion and 6-tab workbook export |
| **Vitest** | `2.1.9` | Automated unit & integration tests |
| **Docker** | Multi-stage Alpine | Optional non-root standalone container deployment |

> **Transparency Note on C++ / WebAssembly / RapidFuzz:** Earlier planning docs referenced C++/WASM/RapidFuzz acceleration. Audit of this repository confirmed no `.cpp`, `.wasm`, or RapidFuzz source/binary artifacts exist. Fuzzy matching currently runs in pure TypeScript using Myers' 64-bit bit-parallel Levenshtein algorithm (`BigInt`). See [docs/WASM_BUILD.md](docs/WASM_BUILD.md).

---

## Getting Started

### Prerequisites

- Node.js `20` LTS or newer
- `npm`

### Local Development

```bash
git clone https://github.com/prajapatisuraj0229/ReconcileGST-Automated-Financial-Reconciliation-System.git
cd ReconcileGST-Automated-Financial-Reconciliation-System

npm ci
npm run dev
```

Open `http://localhost:3000`. Click **Load 10,000 Sample Records** (or press `Ctrl + D`), or upload synthetic sample pairs from `sample_data/`.

### Production Build

```bash
npm run typecheck
npm run lint
npm test
npm run build
npm start
```

No environment variables or API keys are required (see `.env.example`).

---

## Docker Setup

```bash
docker build -t reconcile-gst:2.4.1 .
docker run --rm -p 3000:3000 reconcile-gst:2.4.1
```

Or with Docker Compose:

```bash
docker compose up --build -d
```

The container runs as non-root user `nextjs` (UID 1001) on port `3000` with a built-in health check. See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

---

## Example Usage

1. Load the 10,000-row synthetic demo (`Ctrl + D`) or upload `sample_data/gstr2b_real_dataset.json` + `sample_data/purchase_register_real.csv`.
2. Review KPI cards (**Matched ITC**, **Rule 88D DRC-01C Risk**, **Trapped ITC**, **Sec 50(3) Interest**).
3. Filter rows (`Matched`, `Probable Review`, `Value Diff`, `Missing in 2B`, `Missing in PR`, `POS Swaps`) or search with `/`.
4. Click a row to open the **Side-by-Side Inspector**, toggle IMS state (`ACC` / `REJ` / `PND`), draft a bilingual WhatsApp notice, or download supplier-specific GSTR-1A JSON.
5. Export the 6-tab CA audit workbook (`Ctrl + E`) or draft Form GST DRC-01C Part B reply.

---

## Project Structure

```text
ReconcileGST-main/
├── app/                     # Next.js 14 App Router (layout, page, global CSS)
├── components/              # Dashboard, KPI cards, virtual table, modals, inspector
├── lib/                     # Engine, parsers, BigInt math, exporters, statutory helpers
├── types/                   # Re-exported canonical TypeScript contracts
├── tests/                   # Vitest unit & integration test suite
├── sample_data/             # Synthetic GSTR-2B JSON & ERP CSV fixtures
├── docs/                    # Audit, architecture, engine, WASM status, testing, deployment
├── .github/                 # CI workflow, Dependabot, issue & PR templates
├── Dockerfile               # Multi-stage non-root standalone container
├── docker-compose.yml       # Local container orchestration
├── next.config.mjs          # Security headers & conditional standalone output
└── vitest.config.ts         # Test runner configuration
```

*(Earlier SIH documentation archives are preserved in `stage_*_*/` directories.)*

---

## Testing

```bash
npm run typecheck    # Strict TypeScript check
npm run lint         # Next.js ESLint check
npm test             # 31 Vitest unit & integration tests
```

Measured run (2026-12-26, Node `v24.13.0`, Windows):
- `typecheck`: **0 errors**
- `lint`: **0 warnings, 0 errors**
- `test`: **2 files, 31/31 tests passed** (`ReconciliationEngine.run()` processed the 10,000-row synthetic benchmark in **303ms** in Vitest).

See [docs/TESTING.md](docs/TESTING.md) for coverage details.

---

## Security & Privacy

- All uploaded files are parsed and reconciled in browser memory with no backend storage or upload endpoints.
- HTTP security headers (`CSP`, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`) are configured in `next.config.mjs`.
- Exported spreadsheet strings neutralize formula injection prefixes (`=`, `+`, `-`, `@`, `\t`, `\r`).
- Never commit or upload real financial records to public repositories.

See [SECURITY.md](SECURITY.md) for full details and limitations.

---

## Documentation Index

- [Project Audit](docs/PROJECT_AUDIT.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Reconciliation Engine Methodology](docs/RECONCILIATION_ENGINE.md)
- [WASM / C++ / RapidFuzz Status](docs/WASM_BUILD.md)
- [Testing & QA](docs/TESTING.md)
- [Deployment Guide](docs/DEPLOYMENT.md)
- [User Guide](docs/USER_GUIDE.md)
- [Known Limitations](docs/KNOWN_LIMITATIONS.md)
- [Portfolio & Resume Verification](docs/PORTFOLIO_VERIFICATION.md)
- [Production Readiness Report](docs/PRODUCTION_READINESS_REPORT.md)

---

## Limitations & Future Improvements

- Fuzzy matching runs in pure TypeScript on the main thread (no C++/WASM binary or active bundled Web Worker yet).
- GSTIN validation checks structural regex only, not weighted mod-36 check digits.
- Cross-GSTIN (PAN-level) invoice matching, persistent local storage (IndexedDB), and Playwright E2E tests are not yet implemented.
- Live visual browser screenshots were blocked in this environment because Chrome remote debugging (`DevToolsActivePort`) was unavailable; see [docs/PRODUCTION_READINESS_REPORT.md](docs/PRODUCTION_READINESS_REPORT.md).

---

## Contributing & License

Contributions are welcome — see [CONTRIBUTING.md](CONTRIBUTING.md) and [CHANGELOG.md](CHANGELOG.md).

Licensed under the MIT License — see [LICENSE](LICENSE). Original copyright notices and contributor attributions (Shivam Kansal & Team Binary Brains, Smart India Hackathon 2026) are preserved intact.
