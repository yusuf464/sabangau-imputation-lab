import React from 'react';
import { Award, CheckCircle2, Download, Info } from 'lucide-react';

export default function EvaluationTable({
  variableMeta,
  evaluation,
  selectedForecastMethod,
  onApplyBestToForecast,
  onExportEvaluation,
}) {
  const best = evaluation.best;
  const isRainfall = variableMeta.key === 'rainfall';

  return (
    <div className="bg-surface border border-border rounded-md p-4 flex flex-col justify-between gap-4">
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-ink">
              Evaluasi Masking Acak 10% (W3)
            </h2>
            <p className="text-xs text-muted">
              <span className="font-mono tabular-nums">{evaluation.maskedCount}</span> titik valid
              disembunyikan (seed <span className="font-mono">{evaluation.seed}</span>), lalu diimputasi ulang.
            </p>
          </div>
          <button
            type="button"
            onClick={onExportEvaluation}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium bg-paper hover:bg-forest-soft text-ink border border-border rounded-md self-start sm:self-auto"
          >
            <Download className="w-3.5 h-3.5" strokeWidth={1.75} />
            <span>Ekspor Laporan CSV</span>
          </button>
        </div>

        {/* Auto-Recommendation Banner (Konsep NIM 4) */}
        <div className="bg-forest-soft border border-forest/20 rounded-md p-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <Award className="w-4 h-4 text-forest shrink-0 mt-0.5" strokeWidth={2} />
            <div className="text-xs leading-relaxed">
              <p className="font-semibold text-forest">
                Rekomendasi Otomatis: {best.name}
              </p>
              <p className="text-ink/80 mt-0.5">
                Menghasilkan RMSE terendah{' '}
                <span className="font-mono font-semibold tabular-nums">
                  {best.rmse.toFixed(variableMeta.decimals)} {variableMeta.unit}
                </span>{' '}
                (lebih rendah{' '}
                <span className="font-mono font-semibold tabular-nums">
                  {evaluation.improvementPct.toFixed(1)}%
                </span>{' '}
                dibanding {evaluation.worst.shortName}).
              </p>
            </div>
          </div>

          {variableMeta.key === 'waterTable' && (
            <button
              type="button"
              onClick={() => onApplyBestToForecast(best.key)}
              disabled={selectedForecastMethod === best.key}
              className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium border transition-colors ${
                selectedForecastMethod === best.key
                  ? 'bg-surface text-forest border-forest/30 cursor-default'
                  : 'bg-forest text-white border-forest hover:bg-forest-hover'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>
                {selectedForecastMethod === best.key
                  ? 'Aktif di Proyeksi'
                  : 'Pakai untuk Proyeksi'}
              </span>
            </button>
          )}
        </div>

        {/* Tabel Perbandingan Error */}
        <div className="overflow-x-auto border border-border rounded-md">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-paper border-b border-border text-[11px] uppercase tracking-wider text-muted">
                <th className="py-2 px-3 font-medium sticky left-0 bg-paper">Peringkat &amp; Metode</th>
                <th className="py-2 px-3 font-medium text-right">RMSE ({variableMeta.unit})</th>
                <th className="py-2 px-3 font-medium text-right">MAE</th>
                <th className="py-2 px-3 font-medium text-right">MAPE (%)</th>
                <th className="py-2 px-3 font-medium text-right">vs Terbaik</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border font-mono tabular-nums">
              {evaluation.ranked.map((row) => (
                <tr
                  key={row.key}
                  className={row.isBest ? 'bg-forest-soft/45' : 'bg-surface hover:bg-paper/60'}
                >
                  <td className="py-2.5 px-3 font-sans sticky left-0 bg-inherit">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px] text-muted w-4">#{row.rank}</span>
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: row.color }}
                      />
                      <span className="font-medium text-ink">{row.name}</span>
                      {row.isBest && (
                        <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-forest text-white">
                          Terbaik
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="py-2.5 px-3 text-right font-semibold text-ink">
                    {row.rmse.toFixed(Math.max(4, variableMeta.decimals))}
                  </td>
                  <td className="py-2.5 px-3 text-right text-muted">
                    {row.mae.toFixed(Math.max(4, variableMeta.decimals))}
                  </td>
                  <td className="py-2.5 px-3 text-right text-ink">
                    {row.mape !== null ? `${row.mape.toFixed(2)}%` : 'N/A'}
                  </td>
                  <td className="py-2.5 px-3 text-right text-muted">
                    {row.isBest ? '0,0%' : `+${row.deltaVsBestPct.toFixed(1)}%`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Catatan Metrik */}
      <div className="flex items-start gap-2 text-[11px] text-muted bg-paper border border-border rounded-md p-2.5 leading-relaxed">
        <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-muted" />
        <div>
          Pemeringkatan otomatis menggunakan <strong>RMSE</strong> sebagai kriteria utama. MAPE
          dihitung hanya pada sampel uji dengan nilai aktual tak-nol (
          <span className="font-mono">
            n&gt;0 = {best.nonZeroCount}/{best.maskedCount}
          </span>
          ).
          {isRainfall && (
            <span>
              {' '}
              Pada curah hujan yang didominasi hari kering (0 mm) dan hujan mikro (&lt;0,001),
              MAPE dapat membesar tajam sehingga RMSE jauh lebih andal sebagai acuan.
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
