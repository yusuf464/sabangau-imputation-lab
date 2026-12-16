import React, { useMemo, useState } from 'react';
import { Line } from 'react-chartjs-2';
import { METHOD_LIST } from '../../lib/constants';
import { classifyPeatRisk } from '../../lib/risk';

export default function ForecastSection({
  rows,
  imputedWT,
  imputedSM,
  imputedRf,
  forecast,
  windowN,
  onWindowNChange,
  forecastMethodKey,
  onForecastMethodChange,
  bestWTMethodKey,
}) {
  const [showHolt, setShowHolt] = useState(true);

  // Rata-rata 3 hari terakhir SM & Rf dipakai sebagai asumsi konservatif klasifikasi risiko proyeksi
  const baselineSM = useMemo(() => {
    const tail = imputedSM.slice(-3);
    return tail.reduce((a, b) => a + b, 0) / tail.length;
  }, [imputedSM]);

  const baselineRf = useMemo(() => {
    const tail = imputedRf.slice(-3);
    return tail.reduce((a, b) => a + b, 0) / tail.length;
  }, [imputedRf]);

  const projectedRows = useMemo(() => {
    return forecast.olsSteps.map((step, idx) => {
      const holtVal = forecast.holtSteps[idx]?.value ?? step.value;
      const risk = classifyPeatRisk(step.value, baselineSM, baselineRf);
      return {
        ...step,
        holtVal,
        risk,
      };
    });
  }, [forecast, baselineSM, baselineRf]);

  // Tampilkan 30 hari terakhir + 4 hari proyeksi agar tren jangka pendek terbaca tajam
  const chartData = useMemo(() => {
    const tailCount = Math.min(30, rows.length);
    const startIdx = rows.length - tailCount;
    const histRows = rows.slice(startIdx);
    const histWT = imputedWT.slice(startIdx);

    const labels = [
      ...histRows.map((r) => `H-${r.day}`),
      ...forecast.olsSteps.map((s) => `H-${s.day} (Proj)`),
    ];

    const histSeries = [...histWT, ...forecast.olsSteps.map(() => null)];

    // Garis regresi fitted pada N hari terakhir + sambung ke h=4 proyeksi
    const olsLine = new Array(labels.length).fill(null);
    const fitStartInChart = tailCount - forecast.windowN;
    forecast.olsFitted.forEach((pt, idx) => {
      const pos = fitStartInChart + idx;
      if (pos >= 0 && pos < tailCount) olsLine[pos] = pt.value;
    });
    forecast.olsSteps.forEach((s, idx) => {
      olsLine[tailCount + idx] = s.value;
    });

    const datasets = [
      {
        label: 'Muka Air Tanah (Historis Terimputasi)',
        data: histSeries,
        borderColor: '#181A18',
        backgroundColor: '#181A18',
        borderWidth: 2,
        pointRadius: 2.5,
        tension: 0.1,
      },
      {
        label: `Proyeksi OLS (N=${forecast.windowN} hari terakhir)`,
        data: olsLine,
        borderColor: '#0F766E',
        backgroundColor: '#0F766E',
        borderWidth: 2,
        borderDash: [5, 4],
        pointRadius: (ctx) => (ctx.dataIndex >= tailCount ? 5 : 0),
        pointHoverRadius: 6,
      },
    ];

    if (showHolt) {
      const holtLine = new Array(labels.length).fill(null);
      holtLine[tailCount - 1] = histWT[histWT.length - 1];
      forecast.holtSteps.forEach((s, idx) => {
        holtLine[tailCount + idx] = s.value;
      });
      datasets.push({
        label: 'Pembanding: Holt Exponential Smoothing',
        data: holtLine,
        borderColor: '#B45309',
        backgroundColor: '#B45309',
        borderWidth: 1.75,
        borderDash: [2, 3],
        pointRadius: (ctx) => (ctx.dataIndex >= tailCount ? 4.5 : 0),
        pointStyle: 'rectRot',
      });
    }

    return { labels, datasets, tailCount };
  }, [rows, imputedWT, forecast, showHolt]);

  const options = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: {
          position: 'top',
          align: 'start',
          labels: { boxWidth: 12, boxHeight: 2, padding: 14, font: { size: 11 } },
        },
        tooltip: {
          backgroundColor: '#181A18',
          titleFont: { family: '"IBM Plex Mono", monospace', size: 11 },
          bodyFont: { family: '"IBM Plex Mono", monospace', size: 11 },
          callbacks: {
            label: (ctx) =>
              ctx.parsed.y === null ? null : `${ctx.dataset.label}: ${ctx.parsed.y.toFixed(4)} m`,
          },
        },
        annotation: {
          annotations: {
            forecastZone: {
              type: 'box',
              xMin: chartData.tailCount - 0.5,
              xMax: chartData.labels.length - 0.5,
              backgroundColor: 'rgba(15, 118, 110, 0.06)',
              borderColor: 'rgba(15, 118, 110, 0.25)',
              borderWidth: 1,
              label: {
                display: true,
                content: 'Zona Proyeksi h=4',
                position: { x: 'center', y: 'start' },
                color: '#0F766E',
                backgroundColor: 'rgba(255,255,255,0.9)',
                font: { size: 10, family: '"IBM Plex Mono", monospace', weight: '600' },
                padding: { x: 5, y: 2 },
              },
            },
            thresholdLine: {
              type: 'line',
              yMin: -0.4,
              yMax: -0.4,
              borderColor: '#B91C1C',
              borderWidth: 1.5,
              borderDash: [6, 4],
              label: {
                display: true,
                content: 'Ambang PP 57/2016 (-0,40 m)',
                position: 'start',
                backgroundColor: 'rgba(255,255,255,0.9)',
                color: '#B91C1C',
                font: { size: 10, family: '"IBM Plex Mono", monospace' },
                padding: { x: 5, y: 2 },
              },
            },
          },
        },
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: {
            maxTicksLimit: 12,
            font: { family: '"IBM Plex Mono", monospace', size: 10 },
          },
        },
        y: {
          grid: { color: '#ECEEE9' },
          title: { display: true, text: 'Muka Air Tanah (m)', font: { size: 11 } },
          ticks: { font: { family: '"IBM Plex Mono", monospace', size: 10 } },
        },
      },
    }),
    [chartData]
  );

  return (
    <section className="space-y-4">
      {/* Kontrol Proyeksi */}
      <div className="bg-surface border border-border rounded-md p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h2 className="text-sm font-semibold text-ink">
            Proyeksi Muka Air Tanah h = 4 Langkah ke Depan (W4)
          </h2>
          <p className="text-xs text-muted mt-0.5">
            Regresi Linier Lokal (OLS) dari <span className="font-mono">{windowN}</span> hari terakhir
            dengan pembanding Holt&apos;s Exponential Smoothing.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <div className="flex items-center gap-1.5">
            <label htmlFor="wt-source-method" className="text-muted">
              Input Imputasi WT:
            </label>
            <select
              id="wt-source-method"
              value={forecastMethodKey}
              onChange={(e) => onForecastMethodChange(e.target.value)}
              className="px-2 py-1.5 bg-paper border border-border rounded-md text-xs font-medium focus:outline-none focus:border-forest"
            >
              {METHOD_LIST.map((m) => (
                <option key={m.key} value={m.key}>
                  {m.shortName}
                  {m.key === bestWTMethodKey ? ' (Terbaik W3)' : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5">
            <label htmlFor="window-n" className="text-muted">
              Jendela Tren (<span className="font-mono">N</span>):
            </label>
            <select
              id="window-n"
              value={windowN}
              onChange={(e) => onWindowNChange(Number(e.target.value))}
              className="px-2 py-1.5 font-mono bg-paper border border-border rounded-md text-xs focus:outline-none focus:border-forest"
            >
              {[7, 14, 21, 30].map((val) => (
                <option key={val} value={val}>
                  {val} hari terakhir
                </option>
              ))}
            </select>
          </div>

          <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-paper border border-border rounded-md cursor-pointer select-none">
            <input
              type="checkbox"
              checked={showHolt}
              onChange={(e) => setShowHolt(e.target.checked)}
              className="accent-forest"
            />
            <span>Tampilkan Pembanding Holt</span>
          </label>
        </div>
      </div>

      {/* Grafik + Kartu 4 Langkah */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-surface border border-border rounded-md p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3 text-xs">
            <span className="font-medium text-ink">
              Tren 30 Hari Terakhir &amp; Proyeksi Hari {forecast.lastDay + 1}–{forecast.lastDay + 4}
            </span>
            <span className="font-mono text-muted tabular-nums">
              Kemiringan OLS: {forecast.slope >= 0 ? '+' : ''}
              {forecast.slope.toFixed(5)} m/hari ({forecast.trendDirection})
            </span>
          </div>
          <div className="h-[300px] sm:h-[330px] w-full">
            <Line data={{ labels: chartData.labels, datasets: chartData.datasets }} options={options} />
          </div>
        </div>

        {/* Kartu Ringkas 4 Hari Proyeksi */}
        <div className="bg-surface border border-border rounded-md p-4 flex flex-col justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-ink">Hasil Proyeksi 4 Hari ke Depan</h3>
            <p className="text-[11px] text-muted mt-0.5 leading-relaxed">
              Status risiko proyeksi menggunakan WT hasil OLS serta rata-rata 3 hari terakhir SM (
              <span className="font-mono">{baselineSM.toFixed(1)}%</span>) dan Rf (
              <span className="font-mono">{baselineRf.toFixed(4)}</span>) sebagai asumsi konservatif.
            </p>
          </div>

          <div className="space-y-2">
            {projectedRows.map((item) => (
              <div
                key={item.day}
                className="border border-border rounded-md px-3 py-2 bg-paper/60 flex items-center justify-between gap-2"
              >
                <div>
                  <div className="text-xs font-semibold font-mono text-ink">
                    Hari {item.day}{' '}
                    <span className="text-muted font-normal">(t+{item.step})</span>
                  </div>
                  <div className="text-[11px] font-mono tabular-nums text-muted mt-0.5">
                    OLS: <strong className="text-ink">{item.value.toFixed(4)} m</strong>
                    {showHolt && (
                      <span> &middot; Holt: {item.holtVal.toFixed(4)} m</span>
                    )}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <span
                    className={`inline-block text-[11px] font-semibold px-2 py-0.5 rounded border ${item.risk.meta.bgClass}`}
                  >
                    {item.risk.level}
                  </span>
                  <div className="text-[10px] font-mono text-muted mt-0.5 tabular-nums">
                    Skor {item.risk.score}/100
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="text-[11px] text-muted bg-paper border border-border rounded-md p-2.5 leading-relaxed">
            <strong>Alasan Pemilihan Metode:</strong> Regresi Linier Lokal (OLS pada N titik
            terakhir) dipilih karena sederhana, transparan tanpa overfitting pada horizon pendek
            (<span className="font-mono">h=4</span>), serta langsung menampilkan laju pengeringan
            harian (<span className="font-mono">m/hari</span>) tanpa mengasumsikan siklus musiman
            panjang.
          </div>
        </div>
      </div>
    </section>
  );
}
