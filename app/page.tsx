'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';
import { HeaderToolbar } from '@/components/HeaderToolbar';
import { KpiSummaryCards } from '@/components/KpiSummaryCards';
import { DropzoneZone } from '@/components/DropzoneZone';
import { VirtualReconTable } from '@/components/VirtualReconTable';
import { SideBySideInspector } from '@/components/SideBySideInspector';
import { WhatsAppModal } from '@/components/WhatsAppModal';
import { Drc01cLegalModal } from '@/components/Drc01cLegalModal';
import { ExportToolbar } from '@/components/ExportToolbar';
import { GuidedTourModal } from '@/components/GuidedTourModal';
import { ReconciliationResultSet, ReconResult, ImsActionState } from '@/types/recon';
import { generateSampleReconDataset } from '@/lib/sample-data';
import { parseGstr2bJson } from '@/lib/parser-gstr2b';
import { parseErpSheet } from '@/lib/parser-tally';
import { ReconciliationEngine } from '@/lib/matching-engine';
import { buildGstr1aPayloadForSupplier, downloadGstr1aJson } from '@/lib/gstr1a-generator';
import { exportCaAuditExcel } from '@/lib/excel-export';

const MAX_UPLOAD_BYTES = 25 * 1024 * 1024; // 25 MB client-side guard

export default function MasterDashboardPage() {
  const [resultSet, setResultSet] = useState<ReconciliationResultSet | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [noticeMessage, setNoticeMessage] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [selectedRecord, setSelectedRecord] = useState<ReconResult | null>(null);
  const [isDiffDrawerOpen, setIsDiffDrawerOpen] = useState(false);
  const [isWhatsAppModalOpen, setIsWhatsAppModalOpen] = useState(false);
  const [whatsAppTargetRecord, setWhatsAppTargetRecord] = useState<ReconResult | null>(null);
  const [isDrc01cModalOpen, setIsDrc01cModalOpen] = useState(false);
  const [isTourOpen, setIsTourOpen] = useState(false);

  // Trigger 1-Click 10k Synthetic Benchmark Demo
  const handleLoadSampleDemo = useCallback(() => {
    setIsLoading(true);
    setErrorMessage(null);
    setNoticeMessage(null);
    setStatusFilter('ALL');

    // Yield one frame so the loading state renders before synchronous engine execution
    requestAnimationFrame(() => {
      try {
        const data = generateSampleReconDataset(10000);
        setResultSet(data);
        setNoticeMessage(
          `Loaded synthetic 10,000-invoice dataset and completed reconciliation in ${data.summary.telemetry.totalExecutionTimeMs.toFixed(1)}ms.`
        );
      } catch (err) {
        setErrorMessage(
          err instanceof Error ? err.message : 'Failed to generate synthetic demo dataset.'
        );
      } finally {
        setIsLoading(false);
      }
    });
  }, []);

  // Parse and reconcile user-uploaded files 100% locally in browser memory
  const handleFilesSelected = useCallback(
    async (gstr2bFile: File | null, erpFile: File | null) => {
      if (!gstr2bFile && !erpFile) {
        setErrorMessage('Please select at least one file (GSTR-2B JSON or ERP CSV/Excel) to reconcile.');
        return;
      }

      if (gstr2bFile && gstr2bFile.size > MAX_UPLOAD_BYTES) {
        setErrorMessage(
          `GSTR-2B file "${gstr2bFile.name}" exceeds the 25 MB client-side safety limit.`
        );
        return;
      }
      if (erpFile && erpFile.size > MAX_UPLOAD_BYTES) {
        setErrorMessage(
          `ERP file "${erpFile.name}" exceeds the 25 MB client-side safety limit.`
        );
        return;
      }

      setIsLoading(true);
      setErrorMessage(null);
      setNoticeMessage(null);
      setStatusFilter('ALL');

      try {
        const tParseStart = performance.now();
        const parsed2b = gstr2bFile
          ? parseGstr2bJson(await gstr2bFile.arrayBuffer())
          : null;
        const parsedErp = erpFile
          ? parseErpSheet(await erpFile.arrayBuffer())
          : null;
        const parsingDurationMs = performance.now() - tParseStart;

        const erpInvoices = parsedErp?.invoices ?? [];
        const gstr2bRecords = parsed2b?.records ?? [];

        if (erpInvoices.length === 0 && gstr2bRecords.length === 0) {
          throw new Error(
            'No invoice records could be extracted from the uploaded file(s). Please verify column headers and JSON structure.'
          );
        }

        const rawResult = ReconciliationEngine.run({
          erpInvoices,
          gstr2bRecords,
          clientGstin: parsed2b?.recipientGstin || '07AAAAA0000A1Z5',
          clientTradeName: parsed2b?.tradeName || parsed2b?.legalName || 'Uploaded Entity',
          filingPeriod: parsed2b?.filingPeriod || 'Uploaded Period',
        });

        const resultWithParseTiming: ReconciliationResultSet = {
          ...rawResult,
          summary: {
            ...rawResult.summary,
            telemetry: {
              ...rawResult.summary.telemetry,
              parsingDurationMs,
            },
          },
        };

        setResultSet(resultWithParseTiming);

        const warningCount = (parsed2b?.warnings.length ?? 0) + (parsedErp?.warnings.length ?? 0);
        const partialNote =
          !parsed2b || !parsedErp
            ? ' Only one dataset was uploaded; all rows are classified as unmatched against the missing counterpart.'
            : '';
        const warningNote = warningCount > 0 ? ` (${warningCount} parser warning(s) recorded.)` : '';

        setNoticeMessage(
          `Reconciled ${erpInvoices.length.toLocaleString('en-IN')} ERP record(s) against ${gstr2bRecords.length.toLocaleString('en-IN')} GSTR-2B record(s) in ${(parsingDurationMs + rawResult.summary.telemetry.totalExecutionTimeMs).toFixed(1)}ms.${partialNote}${warningNote}`
        );
      } catch (err) {
        setErrorMessage(
          err instanceof Error
            ? err.message
            : 'Unable to parse uploaded files. Verify that files are valid GSTR-2B JSON or ERP CSV/XLSX exports.'
        );
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  // Reset Session
  const handleResetSession = useCallback(() => {
    setResultSet(null);
    setSelectedRecord(null);
    setStatusFilter('ALL');
    setErrorMessage(null);
    setNoticeMessage(null);
    setIsDiffDrawerOpen(false);
    setIsWhatsAppModalOpen(false);
    setWhatsAppTargetRecord(null);
    setIsDrc01cModalOpen(false);
  }, []);

  // Global Keyboard Shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && (e.key === 'd' || e.key === 'D')) {
        e.preventDefault();
        handleLoadSampleDemo();
      }

      if ((e.ctrlKey || e.metaKey) && (e.key === 'e' || e.key === 'E')) {
        e.preventDefault();
        if (resultSet) {
          exportCaAuditExcel(resultSet);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [resultSet, handleLoadSampleDemo]);

  // Record Inspection Selection
  const handleSelectRecord = (record: ReconResult) => {
    setSelectedRecord(record);
    setIsDiffDrawerOpen(true);
  };

  // WhatsApp Intimation Trigger
  const handleOpenWhatsAppModal = (record: ReconResult) => {
    setWhatsAppTargetRecord(record);
    setIsWhatsAppModalOpen(true);
  };

  // Supplier-specific GSTR-1A delta download from Inspector drawer
  const handleExportSupplierGstr1a = useCallback(
    (record: ReconResult) => {
      if (!resultSet) return;
      const supplierGstin =
        record.erpInvoice?.gstin || record.gstr2bRecord?.supplierGstin;
      if (!supplierGstin) return;

      const supplierMissing = resultSet.records
        .filter(
          (r) =>
            r.status === 'MISSING_IN_GSTR2B' &&
            r.erpInvoice &&
            r.erpInvoice.gstin === supplierGstin
        )
        .map((r) => ({
          invoiceNumber: r.erpInvoice!.invoiceNumber,
          invoiceDate: r.erpInvoice!.invoiceDate,
          taxableValuePaise: r.erpInvoice!.taxableValuePaise,
          igstPaise: r.erpInvoice!.igstPaise,
          cgstPaise: r.erpInvoice!.cgstPaise,
          sgstPaise: r.erpInvoice!.sgstPaise,
          cessPaise: r.erpInvoice!.cessPaise,
          totalValuePaise: r.erpInvoice!.totalValuePaise,
          pos: r.erpInvoice!.pos,
        }));

      const fallbackInvoice = record.erpInvoice
        ? [
            {
              invoiceNumber: record.erpInvoice.invoiceNumber,
              invoiceDate: record.erpInvoice.invoiceDate,
              taxableValuePaise: record.erpInvoice.taxableValuePaise,
              igstPaise: record.erpInvoice.igstPaise,
              cgstPaise: record.erpInvoice.cgstPaise,
              sgstPaise: record.erpInvoice.sgstPaise,
              cessPaise: record.erpInvoice.cessPaise,
              totalValuePaise: record.erpInvoice.totalValuePaise,
              pos: record.erpInvoice.pos,
            },
          ]
        : [];

      const rawFp = (resultSet.filingPeriod || '').replace(/[^0-9]/g, '');
      const validFp = /^(0[1-9]|1[0-2])20\d{2}$/.test(rawFp) ? rawFp : '082026';

      const payload = buildGstr1aPayloadForSupplier({
        supplierGstin,
        recipientGstin: resultSet.clientGstin || '07AAAAA0000A1Z5',
        filingPeriod: validFp,
        invoices: supplierMissing.length > 0 ? supplierMissing : fallbackInvoice,
      });
      const safeGstin = supplierGstin.replace(/[^A-Z0-9]/gi, '');
      downloadGstr1aJson(payload, `GSTR1A_Delta_${safeGstin}_${validFp}.json`);
    },
    [resultSet]
  );

  // KPI Card Click Handler
  const handleSelectTriageTab = (tab: string) => {
    if (tab === 'DRC01C') {
      setIsDrc01cModalOpen(true);
      return;
    }
    if (tab === 'SEC50_INTEREST') {
      setStatusFilter('MISSING_IN_GSTR2B');
      return;
    }
    setStatusFilter(tab);
  };

  // In-Place IMS Action Update
  const handleUpdateImsAction = (matchId: string, action: ImsActionState) => {
    if (!resultSet) return;

    setResultSet((prev) => {
      if (!prev) return prev;
      const updatedRecords = prev.records.map((r) => {
        if (r.matchId === matchId) {
          return { ...r, imsAction: action, imsActionState: action };
        }
        return r;
      });
      return { ...prev, records: updatedRecords };
    });

    if (selectedRecord && selectedRecord.matchId === matchId) {
      setSelectedRecord((prev) =>
        prev ? { ...prev, imsAction: action, imsActionState: action } : null
      );
    }
  };

  return (
    <main className="min-h-screen w-full flex flex-col bg-terminal-void text-slate-100">
      <HeaderToolbar
        clientName={resultSet?.clientTradeName || 'Bharat Manufacturing & Engineering Ltd'}
        clientGstin={resultSet?.clientGstin || '07AAAAA0000A1Z5'}
        filingPeriod={resultSet?.filingPeriod || 'August 2026 (082026)'}
        isLoaded={!!resultSet}
        isLoading={isLoading}
        telemetry={resultSet?.summary.telemetry}
        summary={resultSet?.summary}
        onLoadSampleDemo={handleLoadSampleDemo}
        onResetSession={handleResetSession}
        onOpenGuidedTour={() => setIsTourOpen(true)}
      />

      {/* Global Error / Status Banners */}
      {errorMessage && (
        <div
          role="alert"
          className="mx-4 sm:mx-6 mt-3 flex items-start justify-between gap-3 rounded-lg border border-recon-crimson-border bg-recon-crimson-surface px-4 py-2.5 text-xs text-red-100"
        >
          <div className="flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-recon-crimson-text shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setErrorMessage(null)}
            aria-label="Dismiss error"
            className="text-red-300 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {noticeMessage && !errorMessage && (
        <div
          role="status"
          className="mx-4 sm:mx-6 mt-3 flex items-start justify-between gap-3 rounded-lg border border-recon-emerald-border bg-recon-emerald-surface px-4 py-2 text-xs text-emerald-100"
        >
          <div className="flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-recon-emerald-text shrink-0 mt-0.5" />
            <span>{noticeMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setNoticeMessage(null)}
            aria-label="Dismiss notice"
            className="text-emerald-300 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {!resultSet ? (
        <div className="flex-1 flex flex-col justify-center px-4 py-8">
          <DropzoneZone
            onFilesSelected={handleFilesSelected}
            onLoadSampleDemo={handleLoadSampleDemo}
            isLoading={isLoading}
          />
        </div>
      ) : (
        <div className="flex-1 flex flex-col min-h-0">
          <KpiSummaryCards
            matchedCount={resultSet.summary.matchedCount}
            probableMatchCount={resultSet.summary.probableMatchCount ?? 0}
            mismatchedCount={resultSet.summary.mismatchedCount}
            missingIn2bCount={resultSet.summary.missingIn2bCount}
            missingInPrCount={resultSet.summary.missingInPrCount}
            taxHeadMismatchCount={resultSet.summary.taxHeadMismatchCount}
            blocked17_5Count={resultSet.summary.blocked17_5Count ?? 0}
            totalClaimableItcPaise={resultSet.summary.totalClaimableItcPaise}
            totalBlockedItcPaise={resultSet.summary.totalBlockedItcPaise}
            totalUnclaimedItcPaise={resultSet.summary.totalUnclaimedItcPaise}
            totalSection50InterestPaise={resultSet.summary.totalSection50InterestPaise}
            rule88DRisk={resultSet.summary.rule88DRisk}
            totalInvoices={resultSet.summary.totalErpInvoices}
            onSelectTriageTab={handleSelectTriageTab}
          />

          <div className="flex-1 px-4 sm:px-6 pb-2 min-h-[500px]">
            <VirtualReconTable
              resultSet={resultSet}
              selectedRecord={selectedRecord}
              activeStatusFilter={statusFilter}
              onStatusFilterChange={setStatusFilter}
              onSelectRecord={handleSelectRecord}
              onOpenDiffDrawer={() => setIsDiffDrawerOpen(true)}
              onOpenWhatsAppModal={handleOpenWhatsAppModal}
              onUpdateImsStatus={handleUpdateImsAction}
            />
          </div>

          <div className="px-4 sm:px-6 pb-4">
            <ExportToolbar
              resultSet={resultSet}
              onOpenDrc01cModal={() => setIsDrc01cModalOpen(true)}
            />
          </div>
        </div>
      )}

      <SideBySideInspector
        isOpen={isDiffDrawerOpen}
        record={selectedRecord}
        onClose={() => setIsDiffDrawerOpen(false)}
        onOpenWhatsAppModal={handleOpenWhatsAppModal}
        onOpenGstr1aModal={handleExportSupplierGstr1a}
        onUpdateImsAction={handleUpdateImsAction}
      />

      <WhatsAppModal
        isOpen={isWhatsAppModalOpen}
        record={whatsAppTargetRecord}
        onClose={() => {
          setIsWhatsAppModalOpen(false);
          setWhatsAppTargetRecord(null);
        }}
      />

      <Drc01cLegalModal
        isOpen={isDrc01cModalOpen}
        resultSet={resultSet}
        onClose={() => setIsDrc01cModalOpen(false)}
      />

      <GuidedTourModal
        isOpen={isTourOpen}
        onClose={() => setIsTourOpen(false)}
        onRunDemo={handleLoadSampleDemo}
      />
    </main>
  );
}
