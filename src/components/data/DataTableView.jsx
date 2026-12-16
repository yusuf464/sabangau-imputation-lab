import React, { useMemo, useState } from 'react';
import { IMPUTATION_METHODS } from '../../lib/constants';

export default function DataTableView({
  rows,
  imputedByVar,
  riskDaily,
  activeMethodKey,
}) {
  const [filterMode, setFilterMode] = useState('all'); // 'all' | 'missing' | 'extreme'
  const [page, setPage] = useState(1);
  const pageSize = 25;

  const filteredRows = useMemo(() => {
    return rows
      .map((row, idx) => {
        const hasMissing =
          row.waterTable === null ||
          row.soilMoisture === null ||
          row.temperature === null ||
          row.rainfall === null;
        return {
          row,
          idx,
          hasMissing,
          risk: riskDaily[idx],
        };
      })
      .filter((item) => {
        if (filterMode === 'missing') return item.hasMissing;
        if (filterMode === 'extreme') return item.risk?.level === 'Ekstrem';
        return true;
      });
  }, [rows, riskDaily, filterMode]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedRows = filteredRows.slice((safePage - 1) * pageSize, safePage * pageSize);

  const methodName = IMPUTATION_METHODS[activeMethodKey]?.name || 'Terpilih';

  const handleFilterChange = (mode) => {
    setFilterMode(mode);
    setPage(1);
  };

  const renderCell = (rawVal, impVal, decimals, unit) => {
    if (rawVal === null) {
      return (
        <div className="inline-flex flex-col items-end">
          <span className="font-semibold text-forest">
            {impVal !== null ? impVal.toFixed(decimals) : '—'} {unit}
          </span>
          <span className="text-[9px] uppercase tracking-wider px-1 rounded bg-red-50 text-red-700 border border-red-200">
            Imputed (Gap)
          </span>
        </div>
      );
    }
    return (
      <span>
        {rawVal.toFixed(decimals)} {unit}
      </span>
    );
  };

  return (
    <div className="bg-surface border border-border rounded-md p-4 space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-ink">
            Tabel Pengamatan Harian &amp; Status Imputasi (W1)
          </h2>
          <p className="text-xs text-muted mt-0.5">
            Sel berlabel <span className="font-mono text-red-700">Imputed (Gap)</span> menampilkan
            nilai hasil metode <strong>{methodName}</strong>.
          </p>
        </div>

        <div className="inline-flex rounded-md border border-border bg-paper p-0.5 self-start sm:self-auto">
          {[
            { id: 'all', label: `Semua (${rows.length})` },
            {
              id: 'missing',
              label: `Baris Gap (${
                rows.filter(
                  (r) =>
                    r.waterTable === null ||
                    r.soilMoisture === null ||
                    r.temperature === null ||
                    r.rainfall === null
                ).length
              })`,
            },
            {
              id: 'extreme',
              label: `Risiko Ekstrem (${riskDaily.filter((d) => d.level === 'Ekstrem').length})`,
            },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => handleFilterChange(opt.id)}
              className={`px-2.5 py-1 text-xs font-medium rounded transition-colors ${
                filterMode === opt.id
                  ? 'bg-surface text-ink border border-border'
                  : 'text-muted hover:text-ink'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto border border-border rounded-md">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-paper border-b border-border text-[11px] uppercase tracking-wider text-muted">
              <th className="py-2 px-3 font-medium sticky left-0 bg-paper">Hari</th>
              <th className="py-2 px-3 font-medium text-right">Water Table (m)</th>
              <th className="py-2 px-3 font-medium text-right">Soil Moisture (%)</th>
              <th className="py-2 px-3 font-medium text-right">Temperature (°C)</th>
              <th className="py-2 px-3 font-medium text-right">Rainfall (mm)</th>
              <th className="py-2 px-3 font-medium text-right">Skor</th>
              <th className="py-2 px-3 font-medium text-center">Kelas Risiko</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border font-mono tabular-nums">
            {pagedRows.map(({ row, idx, hasMissing, risk }) => (
              <tr
                key={row.day}
                className={hasMissing ? 'bg-red-50/35' : 'bg-surface hover:bg-paper/60'}
              >
                <td className="py-2 px-3 font-semibold text-ink sticky left-0 bg-inherit">
                  H-{row.day}
                </td>
                <td className="py-2 px-3 text-right">
                  {renderCell(row.waterTable, imputedByVar.waterTable[idx], 4, '')}
                </td>
                <td className="py-2 px-3 text-right">
                  {renderCell(row.soilMoisture, imputedByVar.soilMoisture[idx], 2, '')}
                </td>
                <td className="py-2 px-3 text-right">
                  {renderCell(row.temperature, imputedByVar.temperature[idx], 1, '')}
                </td>
                <td className="py-2 px-3 text-right">
                  {renderCell(row.rainfall, imputedByVar.rainfall[idx], 4, '')}
                </td>
                <td className="py-2 px-3 text-right text-ink">{risk.score}</td>
                <td className="py-2 px-3 text-center font-sans">
                  <span
                    className={`inline-block text-[11px] font-medium px-2 py-0.5 rounded border ${risk.meta.bgClass}`}
                  >
                    {risk.level}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-muted pt-1">
          <span className="font-mono tabular-nums">
            Halaman {safePage} dari {totalPages} ({filteredRows.length} baris)
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-2.5 py-1 border border-border rounded-md bg-paper text-ink disabled:opacity-40"
            >
              Sebelumnya
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="px-2.5 py-1 border border-border rounded-md bg-paper text-ink disabled:opacity-40"
            >
              Berikutnya
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
