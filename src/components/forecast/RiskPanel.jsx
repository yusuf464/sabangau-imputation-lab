import React from 'react';
import { ShieldAlert } from 'lucide-react';
import { RISK_CLASSES, RISK_RULE_TABLE } from '../../lib/risk';

const ORDER = ['Rendah', 'Sedang', 'Tinggi', 'Ekstrem'];

export default function RiskPanel({ riskSummary }) {
  return (
    <section className="space-y-4">
      {/* Ringkasan Distribusi 4 Kelas (192 Hari) */}
      <div className="bg-surface border border-border rounded-md p-4 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-ink">
              Klasifikasi Risiko Kebakaran Gambut &amp; Rekomendasi Tindakan (W5)
            </h2>
            <p className="text-xs text-muted mt-0.5">
              Distribusi kelas risiko sepanjang{' '}
              <span className="font-mono">{riskSummary.totalDays}</span> hari pengamatan
              (menggunakan data hasil imputasi aktif).
            </p>
          </div>
          <div className="inline-flex items-center gap-1.5 text-xs font-mono bg-red-50 text-red-800 border border-red-200 px-2.5 py-1 rounded-md self-start sm:self-auto tabular-nums">
            <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
            <span>
              WT &lt; -0,40 m: {riskSummary.belowThresholdDays}/{riskSummary.totalDays} hari (
              {riskSummary.belowThresholdPct.toFixed(1)}%)
            </span>
          </div>
        </div>

        {/* Stacked Progress Bar Distribusi Risiko */}
        <div className="w-full h-3 rounded overflow-hidden flex bg-paper border border-border">
          {ORDER.map((level) => {
            const count = riskSummary.counts[level];
            const pct = riskSummary.totalDays ? (count / riskSummary.totalDays) * 100 : 0;
            if (pct <= 0) return null;
            return (
              <div
                key={level}
                style={{ width: `${pct}%`, backgroundColor: RISK_CLASSES[level].color }}
                title={`${level}: ${count} hari (${pct.toFixed(1)}%)`}
              />
            );
          })}
        </div>

        {/* 4 Kartu Kelas Risiko + Rekomendasi Tindakan */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {ORDER.map((level) => {
            const meta = RISK_CLASSES[level];
            const count = riskSummary.counts[level];
            const pct = riskSummary.totalDays ? (count / riskSummary.totalDays) * 100 : 0;
            return (
              <div
                key={level}
                className="border border-border rounded-md p-3.5 bg-paper/40 flex flex-col justify-between gap-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: meta.dotColor }}
                    />
                    <span className="text-sm font-semibold text-ink">{level}</span>
                    <span className="text-[11px] font-mono text-muted">Skor {meta.range}</span>
                  </div>
                  <span className="text-xs font-mono font-semibold tabular-nums text-ink">
                    {count} hari ({pct.toFixed(1)}%)
                  </span>
                </div>
                <p className="text-xs text-ink/85 leading-relaxed">
                  <span className="font-semibold text-ink">Rekomendasi:</span> {meta.action}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Tabel Aturan Transparan */}
      <div className="bg-surface border border-border rounded-md p-4 space-y-3">
        <div>
          <h3 className="text-sm font-semibold text-ink">
            Aturan Klasifikasi Risiko Transparan (Skor Komposit 0–100)
          </h3>
          <p className="text-xs text-muted mt-0.5">
            Total Skor = Skor Muka Air Tanah (maks. 60) + Skor Kelembapan Tanah (maks. 25) + Skor
            Curah Hujan (maks. 15). Seluruh aturan dapat diaudit langsung oleh analis.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
          {RISK_RULE_TABLE.map((group) => (
            <div key={group.factor} className="border border-border rounded-md overflow-hidden">
              <div className="bg-paper px-3 py-2 border-b border-border">
                <div className="flex items-center justify-between text-xs font-semibold text-ink">
                  <span>{group.factor}</span>
                  <span className="font-mono text-muted">Maks {group.maxPoints}</span>
                </div>
                <p className="text-[11px] text-muted mt-0.5">{group.basis}</p>
              </div>
              <table className="w-full text-xs border-collapse">
                <tbody className="divide-y divide-border font-mono tabular-nums">
                  {group.tiers.map((tier) => (
                    <tr key={tier.condition}>
                      <td className="py-1.5 px-3 font-sans text-ink/90">{tier.condition}</td>
                      <td className="py-1.5 px-3 text-right font-semibold text-ink whitespace-nowrap">
                        +{tier.points}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
