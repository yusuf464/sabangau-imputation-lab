import React, { useRef } from 'react';
import { Upload, Download, RotateCcw } from 'lucide-react';

export default function CsvToolbar({
  sourceName,
  isCustomDataset,
  uploadError,
  onUploadFile,
  onResetDefault,
  onExportImputed,
}) {
  const fileInputRef = useRef(null);

  const handleChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      onUploadFile(file);
    }
    e.target.value = '';
  };

  return (
    <div className="bg-surface border border-border rounded-md p-4 space-y-3">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-ink">
            Manajemen Dataset &amp; Ekspor Hasil (Fitur Analis)
          </h2>
          <p className="text-xs text-muted mt-0.5">
            Dataset aktif: <span className="font-mono text-ink">{sourceName}</span>. Anda dapat
            mengunggah file CSV sensor lain secara lokal di browser atau mengekspor hasil imputasi.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            onChange={handleChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-paper hover:bg-forest-soft text-ink border border-border rounded-md transition-colors"
          >
            <Upload className="w-3.5 h-3.5" strokeWidth={1.75} />
            <span>Unggah CSV Sendiri</span>
          </button>

          {isCustomDataset && (
            <button
              type="button"
              onClick={onResetDefault}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-paper hover:bg-red-50 text-red-800 border border-red-200 rounded-md transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>Reset ke Sabangau</span>
            </button>
          )}

          <button
            type="button"
            onClick={onExportImputed}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-forest hover:bg-forest-hover text-white border border-forest rounded-md transition-colors"
          >
            <Download className="w-3.5 h-3.5" strokeWidth={1.75} />
            <span>Ekspor Hasil Imputasi CSV</span>
          </button>
        </div>
      </div>

      {uploadError && (
        <div className="text-xs text-red-800 bg-red-50 border border-red-200 rounded-md px-3 py-2">
          Gagal membaca file CSV: {uploadError}
        </div>
      )}
    </div>
  );
}
