/**
 * SheetJS 6-Tab CA Audit Workbook Exporter
 * Governed by stage_4_documents/adrs/ADR-005-SheetJS-6-Tab-Dynamic-SUMIFS-Excel-Exporter.md
 */

import * as XLSX from 'xlsx';
import { ReconciliationResultSet } from '@/types/recon';
import { paiseToFloat, formatDate } from './formatters';
import { sanitizeCellForFormulaInjection } from './excel-exporter';

const safe = (v: unknown) => sanitizeCellForFormulaInjection(v);

export function exportCaAuditExcel(resultSet: ReconciliationResultSet): void {
  const wb = XLSX.utils.book_new();
  const records = resultSet.records;
  const summary = resultSet.summary;
  const th = summary.taxHeadBreakdown;

  // -------------------------------------------------------------
  // TAB 1: EXECUTIVE AUDIT SUMMARY
  // -------------------------------------------------------------
  const summaryData = [
    ['RECONCILEGST — STATUTORY CA AUDIT DOSSIER', ''],
    ['Client Legal Name', safe(resultSet.clientTradeName)],
    ['Client GSTIN', safe(resultSet.clientGstin)],
    ['Tax Period', safe(resultSet.filingPeriod)],
    ['Reconciliation Generated On', new Date().toLocaleString('en-IN')],
    ['Processing Mode', 'Client-Side Browser Memory (No Server Upload)'],
    ['', ''],
    ['STATUTORY RECONCILIATION SUMMARY METRICS', ''],
    ['Total ERP Purchase Register Invoices', summary.totalErpInvoices],
    ['Total GSTR-2B Portal Records', summary.totalGstr2bRecords],
    ['Total Verified Matched Invoices (Safe ITC)', summary.matchedCount],
    ['Total Probable Fuzzy Matches (Manual Review)', summary.probableMatchCount ?? 0],
    ['Total Value Mismatches (> ±₹1.00 or Blocked)', summary.mismatchedCount],
    ['Total Missing in GSTR-2B (Defaulters)', summary.missingIn2bCount],
    ['Total Tax Head / POS Mismatches', summary.taxHeadMismatchCount],
    ['Total Duplicate Invoice Flags', summary.duplicateCount ?? 0],
    ['Total Section 170 Tolerance Invoices (±₹1.00)', summary.section170ToleranceCount ?? 0],
    ['Total Blocked ITC Invoices (Sec 17(5))', summary.blocked17_5Count ?? 0],
    ['', ''],
    ['FINANCIAL & STATUTORY EXPOSURE (INR)', ''],
    ['Total Safe ITC Claimable in GSTR-3B', paiseToFloat(summary.totalClaimableItcPaise)],
    ['Total Probable Match ITC (Pending Review)', paiseToFloat(summary.totalProbableItcPaise ?? 0n)],
    ['Total Blocked / Disputed Inward ITC', paiseToFloat(summary.totalBlockedItcPaise)],
    ['Total Unclaimed Portal Credit', paiseToFloat(summary.totalUnclaimedItcPaise)],
    ['Estimated Sec 50(3) 18% Simple Interest', paiseToFloat(summary.totalSection50InterestPaise)],
    ['', ''],
    ['RULE 88D DRC-01C STATUTORY SENTINEL', ''],
    ['Excess ITC Claimed vs GSTR-2B', paiseToFloat(summary.rule88DRisk.excessItcPaise)],
    ['Excess Percentage vs Available', `${summary.rule88DRisk.excessPercentage.toFixed(2)}%`],
    ['DRC-01C Demand Notice Triggered', summary.rule88DRisk.isDrc01cTriggered ? 'YES (CRITICAL HAZARD)' : 'NO (WITHIN DUAL THRESHOLD)'],
    ['Statutory Assessment', safe(summary.rule88DRisk.statutoryWarningText)],
  ];

  const wsSummary = XLSX.utils.aoa_to_sheet(summaryData);
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Executive Summary');

  // -------------------------------------------------------------
  // TAB 2: MATCHED INVOICES (SAFE ITC)
  // -------------------------------------------------------------
  const matchedRows = records
    .filter((r) => r.status === 'MATCHED')
    .map((r, idx) => ({
      'Sr No': idx + 1,
      'Match Pass': safe(r.subCategory),
      'Supplier GSTIN': safe(r.erpInvoice?.gstin || r.gstr2bRecord?.supplierGstin || ''),
      'Supplier Trade Name': safe(r.erpInvoice?.supplierName || r.gstr2bRecord?.supplierTradeName || ''),
      'ERP Invoice No': safe(r.erpInvoice?.invoiceNumber || ''),
      'GSTR-2B Invoice No': safe(r.gstr2bRecord?.invoiceNumber || ''),
      'Invoice Date': formatDate(r.erpInvoice?.invoiceDate || r.gstr2bRecord?.invoiceDate),
      'Taxable Value (₹)': paiseToFloat(r.erpInvoice?.taxableValuePaise),
      'IGST (₹)': paiseToFloat(r.erpInvoice?.igstPaise),
      'CGST (₹)': paiseToFloat(r.erpInvoice?.cgstPaise),
      'SGST (₹)': paiseToFloat(r.erpInvoice?.sgstPaise),
      'Total ITC (₹)': paiseToFloat(r.erpInvoice ? (r.erpInvoice.igstPaise + r.erpInvoice.cgstPaise + r.erpInvoice.sgstPaise + r.erpInvoice.cessPaise) : 0n),
      'IMS Status': safe(r.imsActionState),
    }));

  const wsMatched = XLSX.utils.json_to_sheet(matchedRows);
  XLSX.utils.book_append_sheet(wb, wsMatched, 'Matched Invoices');

  // -------------------------------------------------------------
  // TAB 3: MISSING IN GSTR-2B (SUPPLIER DEFAULTERS)
  // -------------------------------------------------------------
  const missing2bRows = records
    .filter((r) => r.status === 'MISSING_IN_GSTR2B')
    .map((r, idx) => ({
      'Sr No': idx + 1,
      'Supplier GSTIN': safe(r.erpInvoice?.gstin || ''),
      'Supplier Name': safe(r.erpInvoice?.supplierName || ''),
      'ERP Invoice No': safe(r.erpInvoice?.invoiceNumber || ''),
      'Invoice Date': formatDate(r.erpInvoice?.invoiceDate),
      'Taxable Value (₹)': paiseToFloat(r.erpInvoice?.taxableValuePaise),
      'Blocked IGST (₹)': paiseToFloat(r.erpInvoice?.igstPaise),
      'Blocked CGST (₹)': paiseToFloat(r.erpInvoice?.cgstPaise),
      'Blocked SGST (₹)': paiseToFloat(r.erpInvoice?.sgstPaise),
      'Total Blocked ITC (₹)': paiseToFloat(r.erpInvoice ? (r.erpInvoice.igstPaise + r.erpInvoice.cgstPaise + r.erpInvoice.sgstPaise + r.erpInvoice.cessPaise) : 0n),
      'Days Overdue': r.daysOverdue,
      'Rule 37A Aging Bucket': safe(r.agingBucket),
      'Sec 50(3) 18% Interest (₹)': paiseToFloat(r.potentialInterestPaise),
      'Statutory Action': 'Place Payment on Hold & Issue WhatsApp / GSTR-1A Notice',
    }));

  const wsMissing2b = XLSX.utils.json_to_sheet(missing2bRows);
  XLSX.utils.book_append_sheet(wb, wsMissing2b, 'Missing in GSTR-2B');

  // -------------------------------------------------------------
  // TAB 4: TAX HEAD, VALUE & PROBABLE REVIEW
  // -------------------------------------------------------------
  const taxHeadRows = records
    .filter((r) => r.status === 'TAX_HEAD_MISMATCH' || r.status === 'MISMATCHED_VALUE' || r.status === 'PROBABLE_MATCH')
    .map((r, idx) => ({
      'Sr No': idx + 1,
      'Status': safe(r.status),
      'Supplier GSTIN': safe(r.erpInvoice?.gstin || r.gstr2bRecord?.supplierGstin || ''),
      'Supplier Name': safe(r.erpInvoice?.supplierName || r.gstr2bRecord?.supplierTradeName || ''),
      'ERP Invoice No': safe(r.erpInvoice?.invoiceNumber || ''),
      '2B Invoice No': safe(r.gstr2bRecord?.invoiceNumber || ''),
      'Similarity Score': `${(r.similarityScore * 100).toFixed(1)}%`,
      'ERP Taxable (₹)': paiseToFloat(r.erpInvoice?.taxableValuePaise),
      'ERP IGST (₹)': paiseToFloat(r.erpInvoice?.igstPaise),
      'ERP CGST+SGST (₹)': paiseToFloat((r.erpInvoice?.cgstPaise || 0n) + (r.erpInvoice?.sgstPaise || 0n)),
      '2B Taxable (₹)': paiseToFloat(r.gstr2bRecord?.taxableValuePaise),
      '2B IGST (₹)': paiseToFloat(r.gstr2bRecord?.igstPaise),
      '2B CGST+SGST (₹)': paiseToFloat((r.gstr2bRecord?.cgstPaise || 0n) + (r.gstr2bRecord?.sgstPaise || 0n)),
      'Explanation': safe(r.discrepancyExplanation),
    }));

  const wsTaxHead = XLSX.utils.json_to_sheet(taxHeadRows);
  XLSX.utils.book_append_sheet(wb, wsTaxHead, 'Review & Mismatches');

  // -------------------------------------------------------------
  // TAB 5: SECTION 170 ROUNDING TOLERANCES
  // -------------------------------------------------------------
  const sec170Rows = records
    .filter((r) => r.subCategory === 'SECTION_170_ROUNDING_PASS_2')
    .map((r, idx) => ({
      'Sr No': idx + 1,
      'Supplier GSTIN': safe(r.erpInvoice?.gstin || ''),
      'Invoice No': safe(r.erpInvoice?.invoiceNumber || ''),
      'ERP Total (₹)': paiseToFloat(r.erpInvoice?.totalValuePaise),
      'GSTR-2B Total (₹)': paiseToFloat(r.gstr2bRecord?.totalValuePaise),
      'Tolerance Delta (₹)': paiseToFloat(r.taxDifferencePaise),
      'Section 170 Status': 'Statutory Permissible (Delta <= ±1.00 INR)',
    }));

  const wsSec170 = XLSX.utils.json_to_sheet(sec170Rows);
  XLSX.utils.book_append_sheet(wb, wsSec170, 'Section 170 Tolerance');

  // -------------------------------------------------------------
  // TAB 6: DRC-01C STATUTORY SENTINEL (ACTUAL TAX HEAD TOTALS)
  // -------------------------------------------------------------
  const erpIgst = th ? th.erpIgstPaise : 0n;
  const erpCgst = th ? th.erpCgstPaise : 0n;
  const erpSgst = th ? th.erpSgstPaise : 0n;
  const erpCess = th ? th.erpCessPaise : 0n;
  const g2bIgst = th ? th.gstr2bIgstPaise : 0n;
  const g2bCgst = th ? th.gstr2bCgstPaise : 0n;
  const g2bSgst = th ? th.gstr2bSgstPaise : 0n;
  const g2bCess = th ? th.gstr2bCessPaise : 0n;

  const drc01cData = [
    ['FORM GST DRC-01C RULE 88D SCHEDULE OF VARIANCE', ''],
    ['Tax Period', safe(resultSet.filingPeriod)],
    ['Recipient GSTIN', safe(resultSet.clientGstin)],
    ['', ''],
    ['Tax Head', 'ERP Books (₹)', 'GSTR-2B Eligible (₹)', 'Variance (ERP - 2B) (₹)'],
    ['Integrated Tax (IGST)', paiseToFloat(erpIgst), paiseToFloat(g2bIgst), paiseToFloat(erpIgst - g2bIgst)],
    ['Central Tax (CGST)', paiseToFloat(erpCgst), paiseToFloat(g2bCgst), paiseToFloat(erpCgst - g2bCgst)],
    ['State Tax (SGST)', paiseToFloat(erpSgst), paiseToFloat(g2bSgst), paiseToFloat(erpSgst - g2bSgst)],
    ['Compensation Cess', paiseToFloat(erpCess), paiseToFloat(g2bCess), paiseToFloat(erpCess - g2bCess)],
    ['Blocked / Disputed Variance (Unmatched)', paiseToFloat(summary.totalBlockedItcPaise), 0, paiseToFloat(summary.totalBlockedItcPaise)],
    ['', ''],
    ['Statutory Defense Precedents:', '1. D.Y. Beathel (Madras HC) - No recovery without examining seller'],
    ['', '2. Suncraft Energy (Calcutta HC) - Technical mismatches protected'],
    ['', '3. Saji S. (Kerala HC) - Tax head classification adjustments permitted'],
  ];

  const wsDrc01c = XLSX.utils.aoa_to_sheet(drc01cData);
  XLSX.utils.book_append_sheet(wb, wsDrc01c, 'DRC-01C Sentinel');

  // Write and trigger download
  const dateStr = new Date().toISOString().slice(0, 10);
  const safeGstin = (resultSet.clientGstin || 'GSTIN').replace(/[^A-Z0-9]/gi, '');
  const filename = `ReconcileGST_Audit_Report_${safeGstin}_${dateStr}.xlsx`;
  XLSX.writeFile(wb, filename);
}
