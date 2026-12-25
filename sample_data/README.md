# Sample Datasets (Synthetic)

All files in this directory are **synthetic** demonstration fixtures containing no confidential company data or real tax returns.

## Files

| File | Description | Records | Format |
| :--- | :--- | ---: | :--- |
| `gstr2b_real_dataset.json` | Small GSTR-2B JSON using `itms` / `igst` / `cgst` / `sgst` keys | 11+ | JSON |
| `purchase_register_real.csv` | Small ERP CSV matching `gstr2b_real_dataset.json` (includes prefix difference `LT/26-27/00457` vs `00457`) | 11 | CSV |
| `gstr2b_august_2026.json` | Large synthetic GSTR-2B JSON (`items` / `iamt` / `camt` / `samt` keys) | ~10,000 | JSON |
| `tally_purchase_register_august_2026.csv` | Large Tally-style purchase register (`Voucher No`, `Taxable Amount`, `Integrated Tax Amount`, etc.) | 10,000 | CSV |
| `zoho_purchase_register_august_2026.csv` | Large Zoho-style purchase register (`Bill#`, `Item Total`, `IGST Amount`, etc.) | 10,000 | CSV |

## How to Load

1. Start the app (`npm run dev` or `npm start`).
2. Either click **Load 10,000 Sample Records** (`Ctrl + D`) for the in-memory synthetic generator (`lib/sample-data.ts`), **or**
3. Upload a pair from this folder:
   - Small walkthrough: `gstr2b_real_dataset.json` + `purchase_register_real.csv`
   - Large Tally test: `gstr2b_august_2026.json` + `tally_purchase_register_august_2026.csv`
   - Large Zoho test: `gstr2b_august_2026.json` + `zoho_purchase_register_august_2026.csv`

## Expected Scenario Coverage (In-Memory 10,000 Demo)

- **7,000 rows:** Exact composite matches (Pass 1)
- **1,500 rows:** Canonical prefix/delimiter normalization + Section 170 rounding within ±₹1.00 (Pass 2)
- **500 rows:** Typographical / OCR invoice-number variations (Pass 3 — flagged as `PROBABLE_MATCH` or unmatched if below `0.85` threshold)
- **500 rows:** Place of Supply / Tax Head swaps (`IGST` vs `CGST+SGST`) (Pass 4 — `TAX_HEAD_MISMATCH`)
- **500 rows:** Missing in GSTR-2B with Rule 37A aging buckets (Pass 5 — `MISSING_IN_GSTR2B`)
