import { describe, it, expect } from 'vitest';
import {
  normalizeInvoiceSyntax,
  parseSafeDateMs,
  myersBitParallelSimilarity,
  computeStringSimilarity,
  evaluateRule88DThreat,
  calculateSection50PenalInterest,
  ReconciliationEngine,
  SECTION_170_TOLERANCE_PAISE,
  DRC01C_STATUTORY_THRESHOLD_PAISE,
  DRC01C_STATUTORY_PERCENTAGE_THRESHOLD,
} from '@/lib/matching-engine';
import { toPaise, formatINR, formatPaiseToWords } from '@/lib/memory-buffer';
import { generateSyntheticBenchmarkDataset } from '@/lib/sample-data';
import { isValidGSTIN, InwardInvoice, Gstr2bRecord } from '@/types/recon';

function makeErp(overrides: Partial<InwardInvoice> = {}): InwardInvoice {
  const invoiceNumber = overrides.invoiceNumber ?? 'INV/26-27/0042';
  const taxable = overrides.taxableValuePaise ?? 10000000n;
  const igst = overrides.igstPaise ?? 1800000n;
  const cgst = overrides.cgstPaise ?? 0n;
  const sgst = overrides.sgstPaise ?? 0n;
  const cess = overrides.cessPaise ?? 0n;
  return {
    internalId: overrides.internalId ?? 'erp-1',
    gstin: overrides.gstin ?? '27AAACT2727Q1ZW',
    supplierName: overrides.supplierName ?? 'Test Supplier Pvt Ltd',
    invoiceNumber,
    normalizedInvoiceNumber: normalizeInvoiceSyntax(invoiceNumber),
    invoiceDate: overrides.invoiceDate ?? '2026-08-10',
    taxableValuePaise: taxable,
    igstPaise: igst,
    cgstPaise: cgst,
    sgstPaise: sgst,
    cessPaise: cess,
    totalValuePaise: overrides.totalValuePaise ?? taxable + igst + cgst + sgst + cess,
    pos: overrides.pos ?? '27',
    isReverseCharge: overrides.isReverseCharge ?? false,
    sourceErp: overrides.sourceErp ?? 'TALLY',
    rawRowIndex: overrides.rawRowIndex ?? 0,
    documentType: overrides.documentType ?? 'INV',
  };
}

function make2b(overrides: Partial<Gstr2bRecord> = {}): Gstr2bRecord {
  const invoiceNumber = overrides.invoiceNumber ?? 'INV/26-27/0042';
  const taxable = overrides.taxableValuePaise ?? 10000000n;
  const igst = overrides.igstPaise ?? 1800000n;
  const cgst = overrides.cgstPaise ?? 0n;
  const sgst = overrides.sgstPaise ?? 0n;
  const cess = overrides.cessPaise ?? 0n;
  return {
    gstr2bId: overrides.gstr2bId ?? 'g2b-1',
    supplierGstin: overrides.supplierGstin ?? '27AAACT2727Q1ZW',
    supplierTradeName: overrides.supplierTradeName ?? 'Test Supplier Pvt Ltd',
    invoiceNumber,
    normalizedInvoiceNumber: normalizeInvoiceSyntax(invoiceNumber),
    invoiceDate: overrides.invoiceDate ?? '2026-08-10',
    invoiceType: overrides.invoiceType ?? 'R',
    taxableValuePaise: taxable,
    igstPaise: igst,
    cgstPaise: cgst,
    sgstPaise: sgst,
    cessPaise: cess,
    totalValuePaise: overrides.totalValuePaise ?? taxable + igst + cgst + sgst + cess,
    placeOfSupply: overrides.placeOfSupply ?? '27',
    reverseCharge: overrides.reverseCharge ?? false,
    itcAvailability: overrides.itcAvailability ?? 'Y',
    filingPeriod: overrides.filingPeriod ?? '082026',
    filingDate: overrides.filingDate ?? '2026-08-11',
    supplierGstr3bFiled: overrides.supplierGstr3bFiled ?? true,
  };
}

describe('Normalization & Validation', () => {
  it('strips prefixes, consecutive FY tokens, delimiters, and leading zeros without eating serials', () => {
    expect(normalizeInvoiceSyntax('INV/2026/00045')).toBe('202600045');
    expect(normalizeInvoiceSyntax('INV/2026-27/00045')).toBe('45');
    expect(normalizeInvoiceSyntax('LT/26-27/00456')).toBe('LT00456');
    expect(normalizeInvoiceSyntax('BILL-AUG-099')).toBe('AUG099');
    expect(normalizeInvoiceSyntax('UTCL/MUM/00456')).toBe('UTCLMUM00456');
    expect(normalizeInvoiceSyntax('  inv / 24-25 / 00007  ')).toBe('7');
    expect(normalizeInvoiceSyntax('00000')).toBe('00000');
    expect(normalizeInvoiceSyntax('')).toBe('');
  });

  it('distinguishes consecutive FY tokens from unrelated serial numbers', () => {
    expect(normalizeInvoiceSyntax('INV/2026/00045')).not.toBe(
      normalizeInvoiceSyntax('INV/2026/00046')
    );
    expect(normalizeInvoiceSyntax('TAX/12-19/005')).toBe('1219005');
  });

  it('validates GSTIN format accurately', () => {
    expect(isValidGSTIN('07AAACL0303P1ZH')).toBe(true);
    expect(isValidGSTIN('27AAACT2727Q1ZW')).toBe(true);
    expect(isValidGSTIN('INVALID')).toBe(false);
    expect(isValidGSTIN('27AAACT2727Q1X1')).toBe(false);
    expect(isValidGSTIN('')).toBe(false);
  });

  it('rejects impossible calendar dates', () => {
    expect(Number.isNaN(parseSafeDateMs('2026-08-15'))).toBe(false);
    expect(Number.isNaN(parseSafeDateMs('2026-02-30'))).toBe(true);
    expect(Number.isNaN(parseSafeDateMs('not-a-date'))).toBe(true);
    expect(Number.isNaN(parseSafeDateMs(''))).toBe(true);
  });
});

describe('Fixed-Point Paise Arithmetic', () => {
  it('eliminates IEEE-754 drift on decimal addition', () => {
    const sum = toPaise('10.10') + toPaise('20.20') + toPaise('30.30');
    expect(sum).toBe(6060n);
  });

  it('parses Indian commas, currency symbols, negative brackets, CR/DR, and 3rd decimal rounding', () => {
    expect(toPaise('₹ 1,45,200.50')).toBe(14520050n);
    expect(toPaise('(1,234.50)')).toBe(-123450n);
    expect(toPaise('500.25 CR')).toBe(-50025n);
    expect(toPaise('10.758')).toBe(1076n);
    expect(toPaise(null)).toBe(0n);
    expect(toPaise('')).toBe(0n);
  });

  it('handles very large BigInt values without precision loss', () => {
    const large = toPaise('99999999999999.99');
    expect(large).toBe(9999999999999999n);
    expect(formatINR(large)).toBe('₹ 9,99,99,99,99,99,999.99');
  });

  it('formats Indian Rupee words correctly', () => {
    expect(formatPaiseToWords(14520050n)).toContain('One Lakh Forty-Five Thousand Two Hundred');
    expect(formatPaiseToWords(0n)).toBe('Rupees Zero Only');
  });
});

describe('Myers Bit-Parallel Fuzzy Matching', () => {
  it('scores identical strings as 1.0 and empty strings as 0.0', () => {
    expect(myersBitParallelSimilarity('INV-2026-1001', 'INV-2026-1001')).toBe(1.0);
    expect(myersBitParallelSimilarity('', 'INV-1')).toBe(0.0);
  });

  it('catches single-character typos and transposed digits', () => {
    const score = computeStringSimilarity('INV-2026-9081', 'INV-2026-9018');
    expect(score).toBeGreaterThanOrEqual(0.84);
  });
});

describe('Statutory Rules (Rule 88D & Section 50(3))', () => {
  it('enforces Rule 88D dual-condition trigger (>20% AND >Rs 25,00,000)', () => {
    expect(DRC01C_STATUTORY_THRESHOLD_PAISE).toBe(250_000_000n);
    expect(DRC01C_STATUTORY_PERCENTAGE_THRESHOLD).toBe(20.0);

    // 50% excess AND ₹50L excess -> CRITICAL & triggered
    const critical = evaluateRule88DThreat(1_500_000_000n, 1_000_000_000n);
    expect(critical.isDrc01cTriggered).toBe(true);
    expect(critical.threatLevel).toBe('CRITICAL');
    expect(critical.excessPercentage).toBe(50.0);
    expect(critical.legalActionDeadlineDays).toBe(7);

    // 50% excess BUT only ₹5L excess -> NOT triggered (MEDIUM)
    const pctOnly = evaluateRule88DThreat(150_000_000n, 100_000_000n);
    expect(pctOnly.isDrc01cTriggered).toBe(false);
    expect(pctOnly.threatLevel).toBe('MEDIUM');

    // 10% excess -> SAFE (LOW)
    const low = evaluateRule88DThreat(110_000_000n, 100_000_000n);
    expect(low.isDrc01cTriggered).toBe(false);
    expect(low.threatLevel).toBe('LOW');

    // Exact match -> COMPLIANT
    const ok = evaluateRule88DThreat(100_000_000n, 100_000_000n);
    expect(ok.isDrc01cTriggered).toBe(false);
    expect(ok.threatLevel).toBe('COMPLIANT');

    // Zero available ITC with positive claimed -> handles divide-by-zero safely
    const zeroAvail = evaluateRule88DThreat(300_000_000n, 0n);
    expect(zeroAvail.excessPercentage).toBe(100.0);
    expect(zeroAvail.isDrc01cTriggered).toBe(true);
  });

  it('computes Section 50(3) 18% p.a. simple daily interest in integer Paise', () => {
    const res = calculateSection50PenalInterest(100_000_000n, '2026-07-01', '2026-08-15');
    expect(res.daysElapsed).toBe(45);
    expect(res.accumulatedInterestPaise).toBe(2_219_178n); // floor(100000000 * 18 * 45 / 36500)
    expect(res.totalFinancialLiabilityPaise).toBe(102_219_178n);

    // Reversed date order clamps to 0 days
    const neg = calculateSection50PenalInterest(100_000_000n, '2026-08-15', '2026-07-01');
    expect(neg.daysElapsed).toBe(0);
    expect(neg.accumulatedInterestPaise).toBe(0n);
  });
});

describe('ReconciliationEngine Waterfall & Edge Cases', () => {
  it('handles empty datasets cleanly', () => {
    const res = ReconciliationEngine.run({ erpInvoices: [], gstr2bRecords: [] });
    expect(res.records).toHaveLength(0);
    expect(res.summary.matchedCount).toBe(0);
    expect(res.summary.rule88DRisk.threatLevel).toBe('COMPLIANT');
  });

  it('matches exact records in Pass 1 and separates Section 17(5) blocked credits', () => {
    const res = ReconciliationEngine.run({
      erpInvoices: [
        makeErp({ internalId: 'e1', invoiceNumber: 'INV/26-27/001' }),
        makeErp({ internalId: 'e2', invoiceNumber: 'INV/26-27/002' }),
      ],
      gstr2bRecords: [
        make2b({ gstr2bId: 'g1', invoiceNumber: 'INV/26-27/001', itcAvailability: 'Y' }),
        make2b({ gstr2bId: 'g2', invoiceNumber: 'INV/26-27/002', itcAvailability: 'N' }),
      ],
    });
    expect(res.summary.matchedCount).toBe(1);
    expect(res.summary.blocked17_5Count).toBe(1);
    expect(res.summary.mismatchedCount).toBe(1);
    expect(res.summary.totalClaimableItcPaise).toBe(1800000n);
  });

  it('applies Section 170 ±100 Paise tolerance and flags >100 Paise as MISMATCHED_VALUE', () => {
    expect(SECTION_170_TOLERANCE_PAISE).toBe(100n);
    const res = ReconciliationEngine.run({
      erpInvoices: [
        makeErp({ internalId: 'e1', invoiceNumber: 'INV/26-27/010', igstPaise: 1800050n, totalValuePaise: 11800050n }),
        makeErp({ internalId: 'e2', invoiceNumber: 'INV/26-27/011', igstPaise: 1800500n, totalValuePaise: 11800500n }),
      ],
      gstr2bRecords: [
        make2b({ gstr2bId: 'g1', invoiceNumber: '010', igstPaise: 1800000n, totalValuePaise: 11800000n }),
        make2b({ gstr2bId: 'g2', invoiceNumber: '011', igstPaise: 1800000n, totalValuePaise: 11800000n }),
      ],
    });
    expect(res.summary.matchedCount).toBe(1);
    expect(res.summary.section170ToleranceCount).toBe(1);
    expect(res.summary.mismatchedCount).toBe(1);
  });

  it('flags uncertain fuzzy matches as PROBABLE_MATCH (manual review, not claimable)', () => {
    const res = ReconciliationEngine.run({
      erpInvoices: [makeErp({ internalId: 'e1', invoiceNumber: 'INV-2026-9081' })],
      gstr2bRecords: [make2b({ gstr2bId: 'g1', invoiceNumber: 'INV-2026-9O81' })],
    });
    expect(res.summary.matchedCount).toBe(0);
    expect(res.summary.probableMatchCount).toBe(1);
    expect(res.summary.totalClaimableItcPaise).toBe(0n);
    expect(res.summary.totalProbableItcPaise).toBe(1800000n);
    expect(res.records[0].reviewRequired).toBe(true);
    expect(res.records[0].imsActionState).toBe('PENDING');
  });

  it('preserves and flags duplicate invoices instead of dropping them silently', () => {
    const res = ReconciliationEngine.run({
      erpInvoices: [
        makeErp({ internalId: 'e1', invoiceNumber: 'DUP-1' }),
        makeErp({ internalId: 'e2', invoiceNumber: 'DUP-1' }),
      ],
      gstr2bRecords: [
        make2b({ gstr2bId: 'g1', invoiceNumber: 'DUP-1' }),
        make2b({ gstr2bId: 'g2', invoiceNumber: 'DUP-1' }),
      ],
    });
    expect(res.records).toHaveLength(2);
    expect(res.summary.duplicateCount).toBeGreaterThanOrEqual(2);
    expect(res.records.every((r) => r.isDuplicate && r.reviewRequired)).toBe(true);
  });

  it('does NOT falsely pair unrelated same-amount invoices as TAX_HEAD_MISMATCH', () => {
    const res = ReconciliationEngine.run({
      erpInvoices: [
        makeErp({
          internalId: 'e1',
          invoiceNumber: 'ALPHA-100',
          igstPaise: 1800000n,
          cgstPaise: 0n,
          sgstPaise: 0n,
        }),
      ],
      gstr2bRecords: [
        make2b({
          gstr2bId: 'g1',
          invoiceNumber: 'OMEGA-999',
          igstPaise: 0n,
          cgstPaise: 900000n,
          sgstPaise: 900000n,
        }),
      ],
    });
    expect(res.summary.taxHeadMismatchCount).toBe(0);
    expect(res.summary.missingIn2bCount).toBe(1);
    expect(res.summary.missingInPrCount).toBe(1);
  });

  it('detects genuine IGST vs CGST+SGST swaps on the same invoice number', () => {
    const res = ReconciliationEngine.run({
      erpInvoices: [
        makeErp({
          internalId: 'e1',
          invoiceNumber: 'POS-404',
          igstPaise: 1800000n,
          cgstPaise: 0n,
          sgstPaise: 0n,
        }),
      ],
      gstr2bRecords: [
        make2b({
          gstr2bId: 'g1',
          invoiceNumber: 'POS-404',
          igstPaise: 0n,
          cgstPaise: 900000n,
          sgstPaise: 900000n,
        }),
      ],
    });
    expect(res.summary.taxHeadMismatchCount).toBe(1);
    expect(res.records[0].status).toBe('TAX_HEAD_MISMATCH');
    expect(res.records[0].reviewRequired).toBe(true);
  });

  it('subtracts Credit Notes from net tax-head totals', () => {
    const res = ReconciliationEngine.run({
      erpInvoices: [
        makeErp({ internalId: 'e1', invoiceNumber: 'INV-1', documentType: 'INV', igstPaise: 1800000n }),
        makeErp({ internalId: 'e2', invoiceNumber: 'CN-1', documentType: 'CRN', igstPaise: 300000n }),
      ],
      gstr2bRecords: [
        make2b({ gstr2bId: 'g1', invoiceNumber: 'INV-1', invoiceType: 'R', igstPaise: 1800000n }),
        make2b({ gstr2bId: 'g2', invoiceNumber: 'CN-1', invoiceType: 'CRN', igstPaise: 300000n }),
      ],
    });
    expect(res.summary.taxHeadBreakdown?.erpIgstPaise).toBe(1500000n);
    expect(res.summary.taxHeadBreakdown?.gstr2bIgstPaise).toBe(1500000n);
  });

  it('reconciles the synthetic 10,000-record dataset accurately', () => {
    const benchmark = generateSyntheticBenchmarkDataset({ totalCount: 10000 });
    expect(benchmark.erpInvoices.length).toBe(10000);
    expect(benchmark.gstr2bRecords.length).toBe(9500);

    const result = ReconciliationEngine.run({
      erpInvoices: benchmark.erpInvoices,
      gstr2bRecords: benchmark.gstr2bRecords,
      referenceDate: '2026-08-21',
    });

    expect(result.summary.matchedCount).toBeGreaterThanOrEqual(8500);
    expect(result.summary.missingIn2bCount).toBeGreaterThanOrEqual(500);
    expect(result.summary.taxHeadMismatchCount).toBe(500);
    expect(result.summary.telemetry.rapidFuzzWasmAccelerated).toBe(false);
    expect(result.summary.telemetry.rowsPerSecond).toBeGreaterThan(0);
  });
});
