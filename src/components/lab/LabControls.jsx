import React from 'react';
import { Shuffle, ZoomIn, ZoomOut } from 'lucide-react';
import { VARIABLE_LIST, METHOD_LIST } from '../../lib/constants';

export default function LabControls({
  activeVar,
  onVarChange,
  enabledMethods,
  onToggleMethod,
  knnK,
  onKnnKChange,
  maRadius,
  onMaRadiusChange,
  seed,
  onSeedChange,
  onRandomizeSeed,
  zoomToGap,
  onToggleZoom,
  hasGaps,
  missingCountByVar,
}) {
  return (
    <section className="bg-surface border border-border rounded-md p-4 space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 pb-3 border-b border-border">
        <div>
          <span className="block text-[11px] uppercase tracking-wider font-medium text-muted mb-1.5">
            1. Variabel Sensor Aktif
          </span>
          <div className="inline-flex flex-wrap gap-1.5">
            {VARIABLE_LIST.map((v) => {
              const active = activeVar === v.key;
              const gapCount = missingCountByVar[v.key] ?? 0;
              return (
                <button
                  key={v.key}
                  type="button"
                  onClick={() => onVarChange(v.key)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium border transition-colors flex items-center gap-1.5 ${
                    active
                      ? 'bg-forest text-white border-forest'
                      : 'bg-paper text-ink border-border hover:bg-surface'
                  }`}
                >
                  <span>{v.label}</span>
                  <span
                    className={`font-mono text-[10px] px-1 py-0.2 rounded ${
                      active ? 'bg-white/20 text-white' : 'bg-surface text-muted border border-border'
                    }`}
                  >
                    {v.shortLabel} &middot; {gapCount} gap
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-end gap-2">
          <div>
            <label
              htmlFor="eval-seed"
              className="block text-[11px] uppercase tracking-wider font-medium text-muted mb-1"
            >
              Seed Masking 10%
            </label>
            <div className="flex items-center gap-1.5">
              <input
                id="eval-seed"
                type="number"
                min={1}
                max={99999}
                value={seed}
                onChange={(e) => onSeedChange(Number(e.target.value) || 42)}
                className="w-20 px-2 py-1.5 text-xs font-mono tabular-nums bg-paper border border-border rounded-md focus:outline-none focus:border-forest"
              />
              <button
                type="button"
                onClick={onRandomizeSeed}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium bg-paper hover:bg-forest-soft text-ink border border-border rounded-md transition-colors"
                title="Acak ulang 10% titik valid untuk evaluasi RMSE/MAPE"
              >
                <Shuffle className="w-3.5 h-3.5" strokeWidth={1.75} />
                <span>Acak Ulang 10%</span>
              </button>
            </div>
          </div>

          {hasGaps && (
            <button
              type="button"
              onClick={onToggleZoom}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors ${
                zoomToGap
                  ? 'bg-forest text-white border-forest'
                  : 'bg-surface text-ink border-border hover:bg-paper'
              }`}
            >
              {zoomToGap ? (
                <>
                  <ZoomOut className="w-3.5 h-3.5" strokeWidth={1.75} />
                  <span>Tampilkan Semua Hari</span>
                </>
              ) : (
                <>
                  <ZoomIn className="w-3.5 h-3.5" strokeWidth={1.75} />
                  <span>Zoom ke Area Gap</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Baris 2: Metode Imputasi + Parameter */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div>
          <span className="block text-[11px] uppercase tracking-wider font-medium text-muted mb-1.5">
            2. Overlay Metode Imputasi pada Grafik
          </span>
          <div className="flex flex-wrap gap-2">
            {METHOD_LIST.map((m) => {
              const checked = enabledMethods[m.key];
              return (
                <label
                  key={m.key}
                  className={`inline-flex items-center gap-2 px-2.5 py-1 rounded-md border text-xs cursor-pointer select-none transition-colors ${
                    checked
                      ? 'bg-surface border-ink/30 text-ink font-medium'
                      : 'bg-paper border-border text-muted'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => onToggleMethod(m.key)}
                    className="rounded border-border accent-forest"
                  />
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: m.color }}
                  />
                  <span>{m.name}</span>
                  {m.required && (
                    <span className="text-[10px] font-mono text-muted">(Wajib)</span>
                  )}
                </label>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs">
          <div className="flex items-center gap-2">
            <label htmlFor="knn-k" className="text-muted whitespace-nowrap">
              k-NN (<span className="font-mono">k</span>):
            </label>
            <select
              id="knn-k"
              value={knnK}
              onChange={(e) => onKnnKChange(Number(e.target.value))}
              className="px-2 py-1 font-mono bg-paper border border-border rounded-md text-xs focus:outline-none focus:border-forest"
            >
              {[2, 3, 4, 5, 7].map((val) => (
                <option key={val} value={val}>
                  k = {val}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="ma-r" className="text-muted whitespace-nowrap">
              Moving Avg (<span className="font-mono">±r</span>):
            </label>
            <select
              id="ma-r"
              value={maRadius}
              onChange={(e) => onMaRadiusChange(Number(e.target.value))}
              className="px-2 py-1 font-mono bg-paper border border-border rounded-md text-xs focus:outline-none focus:border-forest"
            >
              {[2, 3, 5].map((val) => (
                <option key={val} value={val}>
                  ±{val} hari
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>
    </section>
  );
}
