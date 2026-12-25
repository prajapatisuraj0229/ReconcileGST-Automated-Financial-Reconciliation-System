import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { parseGstr2bJson } from '@/lib/parser-gstr2b';
import { parseErpSheet } from '@/lib/parser-tally';
import { ReconciliationEngine } from '@/lib/matching-engine';
import { sanitizeCellForFormulaInjection, generateCAAuditWorkbook } from '@/lib/excel-exporter';
import {
  buildGstr1aPayloadForSupplier,
  validateGstr1aPayload,
} from '@/lib/gstr1a-generator';
import {
  sanitizeIndianPhoneNumber,
  generateWhatsAppDeepLink,
} from '@/lib/whatsapp-generator';
import { ImsStateMachine } from '@/lib/ims-triage';

const sampleDir = path.resolve(process.cwd(), 'sample_data');

describe('Parsers (GSTR-2B JSON & ERP CSV)', () => {
  it('parses sample_data/gstr2b_real_dataset.json including itms/igst/cgst/sgst schema', () => {
    const raw = fs.readFileSync(path.join(sampleDir, 'gstr2b_real_dataset.json'), 'utf-8');
    const parsed = parseGstr2bJson(raw);
    expect(parsed.totalRecords).toBeGreaterThan(0);
    expect(parsed.totalTaxPaise).toBeGreaterThan(0n);
    expect(parsed.records[0].cgstPaise).toBe(900000n);
    expect(parsed.records[0].sgstPaise).toBe(900000n);
  });

  it('parses nested items[].itm_det schema as well', () => {
    const payload = JSON.stringify({
      gstin: '07AAAAA0000A1Z5',
      fp: '082026',
      data: {
        docdata: {
          b2b: [
            {
              ctin: '27AAACT2727Q1ZW',
              trdnm: 'Tata Steel Ltd',
              cfs: 'Y',
              inv: [
                {
                  inum: 'TS/26-27/101',
                  idt: '10-08-2026',
                  val: 118000,
                  pos: '07',
                  rchrg: 'N',
                  itcavl: 'Y',
                  items: [{ num: 1, itm_det: { txval: 100000, iamt: 18000, camt: 0, samt: 0, csamt: 0 } }],
                },
              ],
            },
          ],
        },
      },
    });
    const parsed = parseGstr2bJson(payload);
    expect(parsed.totalRecords).toBe(1);
    expect(parsed.records[0].taxableValuePaise).toBe(10000000n);
    expect(parsed.records[0].igstPaise).toBe(1800000n);
  });

  it('throws ERR_PARSE_001 on malformed JSON and ERR_PARSE_007 on empty buffer', () => {
    expect(() => parseGstr2bJson('{bad json')).toThrow(/Corrupted/);
    expect(() => parseGstr2bJson(new Uint8Array(0))).toThrow(/empty/);
  });

  it('parses purchase_register_real.csv and reconciles cleanly against gstr2b_real_dataset.json', () => {
    const erpCsv = fs.readFileSync(path.join(sampleDir, 'purchase_register_real.csv'), 'utf-8');
    const g2bJson = fs.readFileSync(path.join(sampleDir, 'gstr2b_real_dataset.json'), 'utf-8');

    const erp = parseErpSheet(erpCsv);
    const g2b = parseGstr2bJson(g2bJson);

    expect(erp.invoices.length).toBe(11);
    expect(g2b.records.length).toBeGreaterThan(0);

    const recon = ReconciliationEngine.run({
      erpInvoices: erp.invoices,
      gstr2bRecords: g2b.records,
      clientGstin: g2b.recipientGstin,
      filingPeriod: g2b.filingPeriod,
    });
    expect(recon.summary.totalErpInvoices).toBe(11);
    expect(recon.summary.matchedCount).toBeGreaterThan(0);
  });

  it('maps Zoho CSV "Item Total" header properly', () => {
    const zohoCsv = [
      'Vendor GSTIN,Vendor Name,Bill#,Bill Date,Item Total,IGST Amount,CGST Amount,SGST Amount,Cess,Bill Total,Destination State,Doc Type',
      '27AAACT2727Q1ZW,Tata Steel,INV-1,2026-08-05,1000.00,180.00,0.00,0.00,0.00,1180.00,27,INV',
    ].join('\n');
    const parsed = parseErpSheet(zohoCsv);
    expect(parsed.invoices).toHaveLength(1);
    expect(parsed.invoices[0].taxableValuePaise).toBe(100000n);
    expect(parsed.invoices[0].igstPaise).toBe(18000n);
  });
});

describe('Security & Export Utilities', () => {
  it('neutralizes spreadsheet formula injection prefixes', () => {
    expect(sanitizeCellForFormulaInjection('=cmd|"/C calc"!A0')).toBe("'=cmd|\"/C calc\"!A0");
    expect(sanitizeCellForFormulaInjection('+1+1')).toBe("'+1+1");
    expect(sanitizeCellForFormulaInjection('-100')).toBe("'-100");
    expect(sanitizeCellForFormulaInjection('@SUM(A1:A2)')).toBe("'@SUM(A1:A2)");
    expect(sanitizeCellForFormulaInjection('Safe Vendor')).toBe('Safe Vendor');
    expect(sanitizeCellForFormulaInjection(42)).toBe(42);
  });

  it('builds and validates Form GSTR-1A delta payload', () => {
    const payload = buildGstr1aPayloadForSupplier({
      supplierGstin: '27AAACT2727Q1ZW',
      recipientGstin: '07AAAAA0000A1Z5',
      filingPeriod: '082026',
      invoices: [
        {
          invoiceNumber: 'TS/26-27/001',
          invoiceDate: '2026-08-12',
          taxableValuePaise: 5000000n,
          igstPaise: 900000n,
          cgstPaise: 0n,
          sgstPaise: 0n,
          pos: '07',
        },
      ],
    });
    const validation = validateGstr1aPayload(payload);
    expect(validation.isValid).toBe(true);
    expect(payload.b2b[0].inv[0].idt).toBe('12-08-2026');
    expect(validation.summary.totalInvoiceValueInr).toBe(59000);
  });

  it('generates a non-empty Excel workbook buffer', () => {
    const bytes = generateCAAuditWorkbook({
      taxpayerGstin: '07AAAAA0000A1Z5',
      taxpayerLegalName: 'Test Entity',
      filingPeriod: '082026',
      matchedRecords: [],
      mismatchedRecords: [],
      missingIn2bRecords: [],
      missingInBooksRecords: [],
      rule37aAgingRecords: [],
      claimedItcPaise: 0n,
      availableItcPaise: 0n,
    });
    expect(bytes.byteLength).toBeGreaterThan(1000);
  });

  it('sanitizes Indian phone numbers and avoids hardcoded default recipient in WhatsApp link', () => {
    expect(sanitizeIndianPhoneNumber('9876543210')).toBe('919876543210');
    expect(sanitizeIndianPhoneNumber('+91 98765-43210')).toBe('919876543210');

    const linkNoPhone = generateWhatsAppDeepLink({
      supplierGstin: '27AAACT2727Q1ZW',
      supplierName: 'Test Vendor',
      invoiceNumber: 'INV-1',
      invoiceDate: '10-Aug-2026',
      taxAmountInr: '1,800.00',
      language: 'EN',
    });
    expect(linkNoPhone.startsWith('https://wa.me/?text=')).toBe(true);
    expect(linkNoPhone.length).toBeLessThan(2048);
  });

  it('blocks direct Credit Note rejection in IMS state machine without explicit override', () => {
    const cn = {
      invoiceId: 'cn-1',
      invoiceNumber: 'CN-001',
      documentType: 'CRN' as const,
      supplierGstin: '27AAACT2727Q1ZW',
      supplierName: 'Test Vendor',
      invoiceDate: '2026-08-10',
      taxableValuePaise: 1000000n,
      taxPaise: 180000n,
      igstPaise: 180000n,
      cgstPaise: 0n,
      sgstPaise: 0n,
      cessPaise: 0n,
      currentState: 'NONE' as const,
      updatedAt: Date.now(),
      auditHistory: [],
    };
    const blocked = ImsStateMachine.transition(cn, 'REJECT', false);
    expect(blocked.success).toBe(false);
    expect(blocked.requiresModalWarning).toBe(true);

    const confirmed = ImsStateMachine.transition(cn, 'REJECT', true, 'Verified goods not returned');
    expect(confirmed.success).toBe(true);
    expect(confirmed.newState.currentState).toBe('REJECT');
  });
});
