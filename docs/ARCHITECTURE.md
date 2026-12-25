# Architecture — ReconcileGST

## Overview

ReconcileGST is a stateless, client-side Next.js 14 (App Router) and TypeScript web application for reconciling Indian B2B inward supply invoices (ERP purchase registers) against GSTN Form GSTR-2B JSON payloads. There is no backend API, database, or server-side file storage.

## High-Level Component Architecture

```mermaid
flowchart TD
  User["User / Finance Team / CA"] --> UI["Next.js 14 App Router UI<br/>(app/page.tsx)"]
  UI --> Drop["DropzoneZone<br/>File validation (25 MB limit)"]
  UI --> Demo["Synthetic Benchmark Generator<br/>(lib/sample-data.ts)"]

  Drop --> G2B["GSTR-2B JSON Parser<br/>(lib/parser-gstr2b.ts)"]
  Drop --> ERP["ERP Sheet Parser<br/>(lib/parser-tally.ts)"]

  G2B --> Mem["Fixed-Point Paise Parsing<br/>(lib/memory-buffer.ts)"]
  ERP --> Mem
  Demo --> Engine

  Mem --> Engine["ReconciliationEngine<br/>(lib/matching-engine.ts)"]
  Engine --> Index["InvertedHashBlocker<br/>GSTIN-keyed O(N+M) buckets"]
  Index --> Waterfall["5-Stage Matching Waterfall<br/>Exact -> Syntax/Sec 170 -> Myers Fuzzy -> POS Swap -> Aging"]
  Waterfall --> Sentinel["Statutory Evaluators<br/>Rule 88D, Sec 50(3), Rule 37A"]

  Sentinel --> State["React Session State<br/>(ReconResultSet)"]
  State --> KPI["KpiSummaryCards"]
  State --> Grid["VirtualReconTable<br/>(@tanstack/react-virtual)"]
  State --> Drawer["SideBySideInspector<br/>+ IMS State Controls"]
  State --> WA["WhatsAppModal<br/>(lib/whatsapp-generator.ts)"]
  State --> DRC["Drc01cLegalModal<br/>(lib/drc01c-generator.ts)"]
  State --> Exports["ExportToolbar<br/>Excel (.xlsx) & GSTR-1A (.json)"]
```

## Module Responsibilities

| Path | Responsibility |
| :--- | :--- |
| `app/layout.tsx` | Root HTML shell, metadata, dark theme base, system font stack (no external font CDN calls). |
| `app/page.tsx` | Session orchestration, real file upload parsing, demo trigger, KPI filter wiring, modal state, error/status banners. |
| `components/HeaderToolbar.tsx` | Brand header, client metadata, tour/demo/reset controls, live telemetry strip populated from actual engine timings. |
| `components/DropzoneZone.tsx` | Dual drag-and-drop / file-picker ingestion with format and 25 MB size validation plus synthetic demo trigger. |
| `components/KpiSummaryCards.tsx` | Four interactive summary cards (Safe ITC, Rule 88D Risk, Trapped ITC, Sec 50(3) Interest) wired to filter/modal actions. |
| `components/VirtualReconTable.tsx` | Virtualized 9-column table (`@tanstack/react-virtual`) with horizontal mobile scroll, status/IMS tabs, search, sorting, keyboard access, and inline IMS controls. |
| `components/SideBySideInspector.tsx` | Slide-over ERP vs GSTR-2B field comparison, audit notes, IMS decision buttons, WhatsApp trigger, and supplier-specific GSTR-1A JSON export. |
| `components/WhatsAppModal.tsx` | Bilingual (English / Hinglish) `wa.me` notice composer with copy-to-clipboard and URI length guard. |
| `components/Drc01cLegalModal.tsx` | Draft Form GST DRC-01C Part B reply generator using actual IGST/CGST/SGST/Cess totals from the active session. |
| `components/ExportToolbar.tsx` | Bottom bar exporting 6-tab Excel workbook (`lib/excel-export.ts`) and Form GSTR-1A delta JSON (`lib/gstr1a-generator.ts`). |
| `components/GuidedTourModal.tsx` | Four-step walkthrough modal introducing GST reconciliation concepts and application workflows. |
| `lib/matching-engine.ts` | Canonical normalization, safe ISO date parsing, Myers 64-bit bit-parallel similarity, `InvertedHashBlocker`, `WaterfallMatchingEngine`, `evaluateRule88DThreat`, `calculateSection50PenalInterest`, `ReconciliationEngine`. |
| `lib/memory-buffer.ts` | Exact decimal-to-Paise (`BigInt`) parser `toPaise()`, `BigInt64Array` packed buffer utilities, Indian currency and words formatters. |
| `lib/parser-gstr2b.ts` | GSTR-2B JSON parser with UTF-8 BOM stripping and support for `itm_det`, `items` (flat or nested), and `itms` schemas. |
| `lib/parser-tally.ts` | SheetJS + CSV parser with delimiter detection, fuzzy column-alias auto-mapping (Tally, Zoho, Busy, Marg, SAP), and multi-rate continuation-line merging. |
| `lib/excel-export.ts` | Active UI 6-tab `.xlsx` report exporter with formula-injection neutralization and real tax-head breakdowns. |
| `lib/excel-exporter.ts` | Standalone formula-enabled 6-tab workbook builder (`=COUNTA`, `=SUM`) and canonical `sanitizeCellForFormulaInjection()`. |
| `lib/gstr1a-generator.ts` | Form GSTR-1A delta JSON builder and validator (`DD-MM-YYYY` dates, GSTIN regex, filing period format). |
| `lib/whatsapp-generator.ts` | Bilingual WhatsApp notice synthesizer, phone sanitizer, and safe URI-length `wa.me` link builder. |
| `lib/drc01c-generator.ts` | Form GST DRC-01C Part B text draft generator citing *D.Y. Beathel*, *Suncraft Energy*, and *Saji S.* |
| `lib/statutory-sentinel.ts` | Standalone statutory helpers (Rule 88D, Section 50(3), Rule 37A aging, HTML/Markdown DRC-01C builder). |
| `lib/ims-triage.ts` | IMS state machine and session store enforcing two-step confirmation before rejecting Credit Notes. |
| `lib/types.ts` / `types/recon.ts` | Shared TypeScript domain contracts, error codes, regex guards, and statutory constants. |

## Important Architectural Notes

- **Execution Thread:** The Next.js UI runs `ReconciliationEngine.run()` synchronously on the main browser thread after yielding one animation frame (`requestAnimationFrame`) so loading UI paints. A legacy raw TypeScript worker file remains at `public/workers/recon-worker.ts` for reference, but it is **not** currently bundled or invoked by `app/page.tsx`.
- **Legacy Prototypes:** `index.html` and `public/index.html` are standalone HTML prototypes from earlier iterations; the primary Next.js application is served from `app/page.tsx` at `/`.
