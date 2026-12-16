import React from 'react';
import { METHOD_LIST } from '../../lib/constants';

export default function GapInspectorTable({
  variableMeta,
  rows,
  missingIndices,
  imputedByMethod,
  bestMethodKey,
}) {
  if (missingIndices.length === 0) {
    return (
      <div className="bg-surface border border-border rounded-md p-4 text-xs text-muted">
        Tidak ditemukan kekosongan data asli pada variabel <strong>{variableMeta.label}</strong>.
        Evaluasi akurasi tetap berjalan menggunakan simulasi masking acak 10% di atas.
      </div>
    );
  }

  const dec = Math.max(4, variableMeta.decimals);

  return (
    <div className="bg-surface border border-border rounded-md p-4 space-y-3">
      <div>
        <h2 className="text-sm font-semibold text-ink">
          Inspeksi Nilai Imputasi pada Celah Data Asli ({missingIndices.length} Titik Hilang)
        </h2>
        <p className="text-xs text-muted mt-0.5">
          Perbandingan angka estimasi tiap metode pada hari di mana sensor {variableMeta.label}{' '}
          terputus.
        </p>
      </div>

      <div className="overflow-x-auto border border-border rounded-md">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-paper border-b border-border text-[11px] uppercase tracking-wider text-muted">
              <th className="py-2 px-3 font-medium sticky left-0 bg-paper">Hari Hilang</th>
              <th className="py-2 px-3 font-medium text-right">Nilai Asli</th>
              {METHOD_LIST.map((m) => (
                <th key={m.key} className="py-2 px-3 font-medium text-right whitespace-nowrap">
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: m.color }}
                    />
                    <span>{m.shortName}</span>
                    {m.key === bestMethodKey && (
                      <span className="text-[9px] font-mono px-1 py-0.2 rounded bg-forest text-white">
                        Best
                      </span>
                    )}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border font-mono tabular-nums">
            {missingIndices.map((idx) => (
              <tr key={idx} className="hover:bg-paper/60">
                <td className="py-2 px-3 font-semibold text-ink sticky left-0 bg-surface">
                  Hari {rows[idx].day}
                </td>
                <td className="py-2 px-3 text-right text-red-700 font-medium">MISSING</td>
                {METHOD_LIST.map((m) => (
                  <td
                    key={m.key}
                    className={`py-2 px-3 text-right ${
                      m.key === bestMethodKey ? 'font-semibold text-forest bg-forest-soft/35' : 'text-ink'
                    }`}
                  >
                    {imputedByMethod[m.key][idx].toFixed(dec)} {variableMeta.unit}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
