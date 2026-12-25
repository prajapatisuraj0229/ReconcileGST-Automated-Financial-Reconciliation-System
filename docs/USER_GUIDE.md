# User Guide — ReconcileGST

## Two-Minute Quick Walkthrough

1. Open the app (`http://localhost:3000`).
2. Click **Load 10,000 Sample Records** (or press `Ctrl + D` / `Cmd + D`).
3. Review the four **KPI Summary Cards** at the top:
   - **Matched ITC (Safe):** Verified exact, canonical syntax, and Section 170 (±₹1.00) matches eligible for claim (excluding Section 17(5) blocked records).
   - **Rule 88D DRC-01C Risk:** Excess ITC amount and percentage relative to the dual statutory threshold (>20% **and** >₹25,00,000). Click to open the DRC-01C draft reply modal.
   - **Trapped ITC Risk:** Unmatched ERP invoices missing in GSTR-2B (plus Section 17(5) blocked count). Click to filter missing records.
   - **Sec 50(3) Interest:** Estimated simple 18% p.a. interest for overdue (>180 days) missing records.
4. Use the **filter tabs** (`All`, `Matched`, `Probable Review`, `Value Diff`, `Missing in 2B`, `Missing in PR`, `POS Swaps`) or press `/` to search by invoice number, GSTIN, or supplier name.
5. Click any row (or press `Enter`) to open the **Side-by-Side Inspector** comparing ERP vs GSTR-2B fields, update the inline **IMS Action** (`ACC`, `REJ`, `PND`), draft a bilingual **WhatsApp Notice**, or export a supplier-specific **GSTR-1A JSON** draft.
6. Use the bottom **Export Toolbar** to download:
   - **6-Tab CA Audit Excel (`.xlsx`)** (`Ctrl + E` / `Cmd + E`) with formula-injection protection and actual IGST/CGST/SGST/Cess breakdowns.
   - **GSTR-1A JSON** delta payload draft.
   - **DRC-01C Legal Defense** `.txt` draft reply.

## Uploading Your Own Files

1. Drop or browse a **Form GSTR-2B `.json`** file (supports `itm_det`, `items` flat/nested, and `itms` structures).
2. Drop or browse an **ERP Purchase Register** (`.xlsx`, `.xls`, `.csv`, `.tsv` — Tally, Zoho, Busy, Marg, SAP headers auto-detected).
3. Click **Run Reconciliation on Uploaded Files**.
   - Maximum file size: **25 MB per file**.
   - All parsing and matching happen locally in browser memory.

## Keyboard Shortcuts

| Shortcut | Action |
| :--- | :--- |
| `Ctrl+D` / `Cmd+D` | Load 10,000 synthetic benchmark records |
| `Ctrl+E` / `Cmd+E` | Export 6-tab Excel audit workbook |
| `/` | Focus table search box |
| `Enter` / `Space` | Open Side-by-Side Inspector for focused row or activate KPI card |
| `Esc` | Close active modal or inspector drawer |
| `W` | Open WhatsApp notice modal from inspector (for `MISSING_IN_GSTR2B` rows) |

## Sample Files Included

Synthetic files in `sample_data/` can be uploaded directly to test real file ingestion:

- `sample_data/gstr2b_real_dataset.json` + `sample_data/purchase_register_real.csv` (small 11-invoice walkthrough)
- `sample_data/gstr2b_august_2026.json` + `sample_data/tally_purchase_register_august_2026.csv` or `sample_data/zoho_purchase_register_august_2026.csv` (10,000-row realistic format test)

> Disclaimer: ReconcileGST is an engineering portfolio project to assist reconciliation workflows. It is not an official GSTN platform or a substitute for advice from a qualified Chartered Accountant.
