'use client';

import React, { useState, useRef } from 'react';
import { FileSpreadsheet, FileJson, Zap, ArrowRight, FileCheck, AlertCircle, X } from 'lucide-react';

const MAX_FILE_BYTES = 25 * 1024 * 1024;
const ALLOWED_ERP_EXTENSIONS = ['.xlsx', '.xls', '.csv', '.tsv'];

interface DropzoneZoneProps {
  onFilesSelected: (gstr2bFile: File | null, erpFile: File | null) => void;
  onLoadSampleDemo: () => void;
  isLoading: boolean;
}

export const DropzoneZone: React.FC<DropzoneZoneProps> = ({
  onFilesSelected,
  onLoadSampleDemo,
  isLoading,
}) => {
  const [gstr2bFile, setGstr2bFile] = useState<File | null>(null);
  const [erpFile, setErpFile] = useState<File | null>(null);
  const [isG2bHovered, setIsG2bHovered] = useState(false);
  const [isErpHovered, setIsErpHovered] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);

  const gstr2bInputRef = useRef<HTMLInputElement>(null);
  const erpInputRef = useRef<HTMLInputElement>(null);

  const validateAndSetG2b = (file: File) => {
    setFileError(null);
    if (!file.name.toLowerCase().endsWith('.json')) {
      setFileError(`Invalid GSTR-2B file "${file.name}". Please upload a .json file.`);
      return;
    }
    if (file.size === 0) {
      setFileError(`File "${file.name}" is empty (0 bytes).`);
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setFileError(`File "${file.name}" exceeds the 25 MB client-side limit.`);
      return;
    }
    setGstr2bFile(file);
  };

  const validateAndSetErp = (file: File) => {
    setFileError(null);
    const lower = file.name.toLowerCase();
    if (!ALLOWED_ERP_EXTENSIONS.some((ext) => lower.endsWith(ext))) {
      setFileError(`Invalid ERP file "${file.name}". Supported formats: .xlsx, .xls, .csv, .tsv.`);
      return;
    }
    if (file.size === 0) {
      setFileError(`File "${file.name}" is empty (0 bytes).`);
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setFileError(`File "${file.name}" exceeds the 25 MB client-side limit.`);
      return;
    }
    setErpFile(file);
  };

  const handleG2bDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsG2bHovered(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      validateAndSetG2b(e.dataTransfer.files[0]);
    }
  };

  const handleErpDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsErpHovered(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      validateAndSetErp(e.dataTransfer.files[0]);
    }
  };

  const handleExecuteRecon = () => {
    if (gstr2bFile || erpFile) {
      onFilesSelected(gstr2bFile, erpFile);
    } else {
      onLoadSampleDemo();
    }
  };

  return (
    <div className="flex-1 overflow-y-auto p-4 md:p-8 flex flex-col items-center justify-center max-w-6xl mx-auto w-full">
      {/* -------------------------------------------------------------
          HERO BANNER & ZERO-CLOUD VALUE PROPOSITION
          ------------------------------------------------------------- */}
      <div className="text-center mb-8 space-y-3">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-recon-brand-surface border border-recon-brand-border text-recon-brand-text text-xs font-semibold">
          <Zap className="w-3.5 h-3.5" />
          <span>Client-Side BigInt Paise Engine • Local Browser Processing</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
          GST ITC Reconciliation Workstation
        </h1>
        <p className="text-sm text-slate-400 max-w-2xl mx-auto leading-relaxed">
          Reconcile Tally, Zoho, Busy, or SAP purchase registers against Form GSTR-2B JSON directly in browser memory, with Section 170 rounding, Myers bit-parallel fuzzy matching, Rule 88D/37A checks, and Excel audit exports.
        </p>
      </div>

      {fileError && (
        <div
          role="alert"
          className="w-full mb-4 flex items-center justify-between gap-2 rounded-lg border border-recon-crimson-border bg-recon-crimson-surface px-4 py-2.5 text-xs text-red-100"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-recon-crimson-text shrink-0" />
            <span>{fileError}</span>
          </div>
          <button
            type="button"
            onClick={() => setFileError(null)}
            aria-label="Dismiss file error"
            className="text-red-300 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* -------------------------------------------------------------
          1-CLICK BENCHMARK DEMO HERO TRIGGER
          ------------------------------------------------------------- */}
      <div className="w-full mb-8 bg-terminal-surface1 border border-border-strong hover:border-recon-brand-border rounded-xl p-5 sm:p-6 shadow-terminal-card transition-all">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="space-y-1.5 text-left">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold font-mono uppercase tracking-wider text-recon-brand-text bg-recon-brand-surface px-2 py-0.5 rounded border border-recon-brand-border">
                Synthetic Benchmark Dataset
              </span>
              <span className="text-xs text-slate-400">10,000 Generated B2B Records</span>
            </div>
            <h2 className="text-lg font-bold text-white">
              Try the Interactive Reconciliation Demo
            </h2>
            <p className="text-xs sm:text-sm text-slate-300">
              Loads synthetic Indian B2B invoices covering exact matches, prefix/FY differences, Section 170 ±₹1.00 rounding, OCR typos, tax-head swaps, and missing GSTR-2B filings.
            </p>
          </div>

          <button
            type="button"
            onClick={onLoadSampleDemo}
            disabled={isLoading}
            className="w-full md:w-auto px-5 py-3 rounded-lg bg-recon-brand hover:bg-amber-600 text-black font-sans font-bold text-sm shadow-glow-brand transition-all active:scale-95 flex items-center justify-center gap-2 shrink-0 disabled:opacity-50"
          >
            <Zap className="w-4 h-4 fill-black" />
            <span>{isLoading ? 'Running Reconciliation...' : 'Load 10,000 Sample Records'}</span>
          </button>
        </div>
      </div>

      <div className="flex items-center justify-center gap-4 w-full my-3">
        <div className="h-px bg-slate-800 flex-1" />
        <span className="text-xs font-mono uppercase tracking-widest text-slate-500 font-bold">— OR INGEST OFFICIAL DATASETS —</span>
        <div className="h-px bg-slate-800 flex-1" />
      </div>

      {/* -------------------------------------------------------------
          DUAL DROPZONE ARCHITECTURE
          ------------------------------------------------------------- */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full mb-6">
        {/* Dropzone 1: GSTR-2B JSON Payload */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsG2bHovered(true);
          }}
          onDragLeave={() => setIsG2bHovered(false)}
          onDrop={handleG2bDrop}
          onClick={() => gstr2bInputRef.current?.click()}
          className={`border-2 border-dashed rounded-xl p-6 flex flex-col items-center justify-center text-center cursor-pointer transition-all duration-150 ${
            isG2bHovered
              ? 'border-cyan-400 bg-cyan-950/20'
              : gstr2bFile
              ? 'border-emerald-500/60 bg-emerald-950/10'
              : 'border-slate-800 bg-slate-900/40 hover:border-slate-700 hover:bg-slate-900/60'
          }`}
        >
          <input
            ref={gstr2bInputRef}
            type="file"
            accept=".json"
            className="hidden"
            onChange={(e) => {
              if (e.target.files && e.target.files[0]) {
                validateAndSetG2b(e.target.files[0]);
              }
            }}
          />

          <div className="w-12 h-12 rounded-lg bg-cyan-950/60 border border-cyan-500/30 flex items-center justify-center mb-3 text-cyan-400">
            {gstr2bFile ? <FileCheck className="w-6 h-6 text-emerald-400" /> : <FileJson className="w-6 h-6" />}
          </div>

          <h3 className="font-bold text-sm text-white mb-1">
            {gstr2bFile ? gstr2bFile.name : 'GSTN Form GSTR-2B JSON Payload'}
          </h3>
          <p className="text-xs text-slate-400 mb-3">
            {gstr2bFile
              ? `${(gstr2bFile.size / 1024).toFixed(1)} KB • Ready for Ingestion`
              : 'Drag & Drop official government GSTR-2B JSON return file'}
          </p>

          <span className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-mono bg-slate-800 text-slate-300 rounded border border-slate-700">
            Schema: GSTN v1.0 (b2b, cdnr, sezwp)
          </span>
        </div>

        {/* Dropzone 2: ERP Purchase Register */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsErpHovered(true);
          }}
          onDragLeave={() => setIsErpHovered(false)}
          onDrop={handleErpDrop}
          onClick={() => erpInputRef.current?.click()}
          className={`border-2 border-dashed rounded-xl p-6 flex flex-col items-center justify-center text-center cursor-pointer transition-all duration-150 ${
            isErpHovered
              ? 'border-emerald-400 bg-emerald-950/20'
              : erpFile
              ? 'border-emerald-500/60 bg-emerald-950/10'
              : 'border-slate-800 bg-slate-900/40 hover:border-slate-700 hover:bg-slate-900/60'
          }`}
        >
          <input
            ref={erpInputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            className="hidden"
            onChange={(e) => {
              if (e.target.files && e.target.files[0]) {
                validateAndSetErp(e.target.files[0]);
              }
            }}
          />

          <div className="w-12 h-12 rounded-lg bg-emerald-950/60 border border-emerald-500/30 flex items-center justify-center mb-3 text-emerald-400">
            {erpFile ? <FileCheck className="w-6 h-6 text-emerald-400" /> : <FileSpreadsheet className="w-6 h-6" />}
          </div>

          <h3 className="font-bold text-sm text-white mb-1">
            {erpFile ? erpFile.name : 'ERP Inward Purchase Register'}
          </h3>
          <p className="text-xs text-slate-400 mb-3">
            {erpFile
              ? `${(erpFile.size / 1024).toFixed(1)} KB • Ready for Ingestion`
              : 'Support Tally Prime, Zoho Books, Busy, SAP, Marg (.xlsx / .csv)'}
          </p>

          <span className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-mono bg-slate-800 text-slate-300 rounded border border-slate-700">
            Auto-Detect: Tally • Zoho • Busy • SAP
          </span>
        </div>
      </div>

      {/* -------------------------------------------------------------
          ERP COLUMN AUTO-MAPPER PREVIEW STRIP
          ------------------------------------------------------------- */}
      <div className="w-full bg-slate-900/80 border border-slate-800 rounded-lg p-3.5 mb-6">
        <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
          <span className="font-semibold text-slate-300">⚙️ Universal ERP Column Auto-Mapper Preview</span>
          <span className="font-mono text-[11px] text-emerald-400">Fuzzy Alias Engine: Active</span>
        </div>
        <div className="flex flex-wrap gap-2 text-[11px] font-mono">
          <span className="px-2 py-0.5 rounded bg-slate-950 border border-slate-800 text-slate-300">
            Vendor GSTIN ➔ <span className="text-cyan-400">supplier_gstin (100%)</span>
          </span>
          <span className="px-2 py-0.5 rounded bg-slate-950 border border-slate-800 text-slate-300">
            Invoice Ref ➔ <span className="text-cyan-400">invoice_number (98%)</span>
          </span>
          <span className="px-2 py-0.5 rounded bg-slate-950 border border-slate-800 text-slate-300">
            Voucher Date ➔ <span className="text-cyan-400">invoice_date (100%)</span>
          </span>
          <span className="px-2 py-0.5 rounded bg-slate-950 border border-slate-800 text-slate-300">
            Taxable Value ➔ <span className="text-cyan-400">taxable_value (100%)</span>
          </span>
          <span className="px-2 py-0.5 rounded bg-slate-950 border border-slate-800 text-slate-300">
            IGST / CGST / SGST ➔ <span className="text-cyan-400">tax_heads (100%)</span>
          </span>
        </div>
      </div>

      {/* -------------------------------------------------------------
          EXECUTION CTA IF CUSTOM FILES ARE SELECTED
          ------------------------------------------------------------- */}
      {(gstr2bFile || erpFile) && (
        <button
          type="button"
          onClick={handleExecuteRecon}
          disabled={isLoading}
          className="px-8 py-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-sans font-bold text-sm shadow-glow-emerald transition-all flex items-center gap-2"
        >
          <span>Run Reconciliation on Uploaded Files</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      )}
    </div>
  );
};
