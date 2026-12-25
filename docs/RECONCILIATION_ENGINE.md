# Reconciliation Engine Methodology

This document describes the exact reconciliation logic implemented in `lib/matching-engine.ts`, `lib/memory-buffer.ts`, `lib/parser-gstr2b.ts`, and `lib/parser-tally.ts`.

## 1. Input Data Model

- **ERP Purchase Register (`InwardInvoice`):** Normalized supplier GSTIN, supplier name, invoice number, ISO date (`YYYY-MM-DD`), taxable value, IGST, CGST, SGST, Cess, total value (all integer `Paise` as `bigint`), Place of Supply (2-digit state code), reverse-charge flag, detected ERP source, and document type (`INV`, `CRN`, `DBN`).
- **GSTR-2B Portal Data (`Gstr2bRecord`):** Supplier GSTIN, trade name, invoice number, ISO date, invoice type (`R`, `SEZWP`, `SEZWOP`, `DE`, `CBW`, `CRN`, `DBN`), monetary amounts in integer `Paise`, Place of Supply, reverse-charge flag, `itcAvailability` (`'Y'` or `'N'`), filing period, and filing date.

## 2. Monetary Precision Strategy

All monetary values are represented as exact integer **Paise** (`1 INR = 100 Paise`) using JavaScript `BigInt`.

- String-to-Paise parsing (`toPaise()` in `lib/memory-buffer.ts`) strips currency symbols, Indian commas, whitespace, and accounting parentheses/`CR` markers, then parses integer and decimal digits directly as `BigInt` (with round-half-up on the 3rd decimal digit).
- Numbers passed to `parseToPaise()` / `cellToPaise()` are formatted with `.toFixed(2)` before calling `toPaise()`.
- Rule 88D excess percentages use integer basis-point scaling: `(excessItcPaise * 10000n) / availableItcPaise`.
- Credit Notes (`documentType === 'CRN'` / `invoiceType === 'CRN'`) are subtracted when computing net IGST, CGST, SGST, Cess, claimable ITC, and Rule 88D aggregates.
- Section 50(3) daily simple interest is computed using exact integer floor division: `(principalPaise * 18n * BigInt(days)) / 36500n`.

## 3. Normalization Pipeline

`normalizeInvoiceSyntax(invNo)` in `lib/matching-engine.ts`:

1. Trims and uppercases the raw invoice identifier.
2. Strips a leading standard accounting prefix (`INVOICE`, `VOUCHER`, `BILL`, `TAX`, `VCH`, `PUR`, `EXP`, `GST`, `REF`, `MEMO`, `INV`, `CN`, `DN`) followed by delimiters.
3. Strips only valid consecutive financial-year tokens (e.g. `2024-25`, `24-25`, `2025-2026`, `26/27`) so standalone serial numbers and non-FY numeric pairs (e.g. `12-19`) are preserved.
4. Removes delimiters (`/`, `-`, `_`, `.`, `:`, `#`, `\`, whitespace).
5. Strips leading zeroes at the start of the resulting key (falls back to uppercase alphanumeric if stripping would yield an empty string).

## 4. Candidate Blocking & Matching Waterfall

`InvertedHashBlocker.partitionCandidates()` partitions both datasets into a `Map<GSTIN, CandidateBucket>` keyed by trimmed, uppercase 15-character GSTIN (`O(N + M)`). Within each bucket, `WaterfallMatchingEngine.executeWaterfall()` runs five passes:

1. **Duplicate Detection (Pre-pass):** Scans normalized `(documentType, normalizedInvoiceNumber)` keys inside each GSTIN bucket and flags colliding entries with `isDuplicate = true` and `reviewRequired = true`.
2. **Pass 1 — Deterministic Exact Composite Match:** Indexes GSTR-2B records into arrays (queues) keyed by `normNo|invoiceDate|totalValuePaise|taxableValuePaise`, ensuring duplicate rows are preserved. Records with swapped tax heads (IGST vs CGST+SGST) are deferred to Pass 2/4. Records marked `itcAvailability === 'N'` are classified as `MISMATCHED_VALUE` (`PASS_1_BLOCKED_17_5`).
3. **Pass 2 — Canonical Syntax, Section 170 Rounding & Value Mismatch:** Matches remaining records with equal normalized invoice numbers within `dateWindowDays` (default `31`).
   - If tax heads are swapped (`IGST` vs `CGST+SGST`) and deltas are within `±100n` Paise (`±₹1.00`), classifies as `TAX_HEAD_MISMATCH`.
   - If `|taxDelta| <= 100n` and `|taxableDelta| <= 100n`, classifies as `MATCHED` (`CANONICAL_SYNTAX_PASS_2` when delta is `0n`, otherwise `SECTION_170_ROUNDING_PASS_2`).
   - Otherwise classifies as `MISMATCHED_VALUE` (`DEF_VALUE_DISCREPANCY`, `reviewRequired: true`).
4. **Pass 3 — Myers 64-Bit Bit-Parallel Fuzzy Matching:** Pure TypeScript `BigInt` implementation of Myers' bit-parallel Levenshtein distance (with sorted-token fallback for strings >64 chars). Evaluates remaining candidates only when both dates are valid and within `dateWindowDays` AND `|totalValueDelta| <= 500n` (`±₹5.00`). Pairs scoring `>= fuzzyThreshold` (default `0.85`) are classified as `PROBABLE_MATCH` with `reviewRequired: true` and `imsActionState: 'PENDING'` — they are **never** silently included in verified `totalClaimableItcPaise`.
5. **Pass 4 — Place of Supply / Tax Head Swap Resolver:** Pairs remaining records within `dateWindowDays` whose invoice-number similarity is `>= 0.80`, total invoice value delta is `<= 100n` Paise, and tax head is transposed (`IGST` vs `CGST+SGST`). Classified as `TAX_HEAD_MISMATCH` (`reviewRequired: true`).
6. **Pass 5 — Unmatched Classification & Rule 37A Aging:**
   - Unmatched ERP invoices become `MISSING_IN_GSTR2B` (`imsActionState: 'REJECT'`), bucketed into `CURRENT_30_DAYS`, `WATCH_60_DAYS` (>30d), `WARNING_90_DAYS` (>90d), or `CRITICAL_180_DAYS_HOLD` (>180d). Potential Section 50(3) simple daily interest is computed for days beyond 180.
   - Unmatched GSTR-2B records become `MISSING_IN_PR` (`imsActionState: 'REJECT'` if ineligible, else `'PENDING'`).

## 5. Rule 88D (DRC-01C) Dual-Threshold Evaluation

`evaluateRule88DThreat(claimedItcPaise, availableItcPaise)`:

- `excessItcPaise = max(0n, claimed - available)`
- `excessPercentage = available > 0 ? floor((excess * 10000) / available) / 100 : (excess > 0 ? 100 : 0)`
- `isDrc01cTriggered = excessPercentage > 20.0 && excessItcPaise > 250_000_000n` (>₹25,00,000)
- Threat levels: `CRITICAL` (dual threshold breached), `MEDIUM` (>10% or >₹5,00,000), `LOW` (>0 Paise), `COMPLIANT` (0 Paise).

## 6. Known Limitations

- Matching operates strictly within matching GSTIN strings; cross-GSTIN (same-PAN branch) mismatches are not auto-paired.
- Fuzzy matching uses pure TypeScript (`BigInt` Myers bit-parallel); no C++/WASM binary is compiled or bundled.
- Date parsing relies on ISO `YYYY-MM-DD`, `DD-MM-YYYY`, `DD/MM/YYYY`, `DD-MMM-YYYY`, and Excel serials; ambiguous US `MM/DD/YYYY` strings are interpreted as `DD/MM/YYYY`.
- GSTN statutory rules and legal citations are provided for workflow assistance only and should be verified by a qualified Chartered Accountant prior to filing.
