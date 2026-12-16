import React, { useMemo, useState } from 'react';
import { Bar, Scatter } from 'react-chartjs-2';

export default function ResidualChart({ variableMeta, evaluation }) {
  const [chartView, setChartView] = useState('rmse'); // 'rmse' | 'scatter'

  const barData = useMemo(
    () => ({
      labels: evaluation.ranked.map((r) => r.shortName),
      datasets: [
        {
          label: `RMSE (${variableMeta.unit})`,
          data: evaluation.ranked.map((r) => r.rmse),
          backgroundColor: evaluation.ranked.map((r) => r.color),
          borderRadius: 4,
          barThickness: 28,
        },
      ],
    }),
    [evaluation, variableMeta]
  );

  const barOptions = useMemo(
    () => ({
      indexAxis: 'y',
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: '#181A18',
          bodyFont: { family: '"IBM Plex Mono", monospace', size: 11 },
          callbacks: {
            label: (ctx) =>
              `RMSE: ${ctx.parsed.x.toFixed(Math.max(4, variableMeta.decimals))} ${variableMeta.unit}`,
          },
        },
      },
      scales: {
        x: {
          beginAtZero: true,
          grid: { color: '#ECEEE9' },
          title: {
            display: true,
            text: `RMSE (${variableMeta.unit}) — makin kecil makin akurat`,
            font: { size: 11 },
          },
          ticks: { font: { family: '"IBM Plex Mono", monospace', size: 10 } },
        },
        y: {
          grid: { display: false },
          ticks: { font: { size: 11, weight: '500' } },
        },
      },
    }),
    [variableMeta]
  );

  // Scatter plot Aktual vs Prediksi untuk metode terbaik vs interpolasi linier
  const scatterBundle = useMemo(() => {
    const best = evaluation.best;
    const linear = evaluation.ranked.find((r) => r.key === 'linear');
    const allVals = [];
    best.points.forEach((p) => {
      allVals.push(p.actual, p.predicted);
    });
    const minVal = Math.min(...allVals);
    const maxVal = Math.max(...allVals);
    const pad = (maxVal - minVal) * 0.08 || 0.05;
    const lo = minVal - pad;
    const hi = maxVal + pad;

    const datasets = [
      {
        label: `Terbaik: ${best.shortName}`,
        data: best.points.map((p) => ({ x: p.actual, y: p.predicted, day: p.day })),
        backgroundColor: best.color,
        borderColor: best.color,
        pointRadius: 4.5,
      },
    ];

    if (linear && linear.key !== best.key) {
      datasets.push({
        label: 'Baseline: Linier',
        data: linear.points.map((p) => ({ x: p.actual, y: p.predicted, day: p.day })),
        backgroundColor: 'rgba(15, 118, 110, 0.35)',
        borderColor: '#0F766E',
        pointRadius: 4,
        pointStyle: 'triangle',
      });
    }

    const options = {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'top',
          align: 'start',
          labels: { boxWidth: 10, font: { size: 11 } },
        },
        tooltip: {
          backgroundColor: '#181A18',
          bodyFont: { family: '"IBM Plex Mono", monospace', size: 11 },
          callbacks: {
            label: (ctx) => {
              const pt = ctx.raw;
              return `H-${pt.day} | Aktual: ${pt.x.toFixed(variableMeta.decimals)}, Pred: ${pt.y.toFixed(variableMeta.decimals)}`;
            },
          },
        },
        annotation: {
          annotations: {
            identityLine: {
              type: 'line',
              xMin: lo,
              xMax: hi,
              yMin: lo,
              yMax: hi,
              borderColor: '#9CA3AF',
              borderWidth: 1,
              borderDash: [4, 4],
            },
          },
        },
      },
      scales: {
        x: {
          min: lo,
          max: hi,
          grid: { color: '#ECEEE9' },
          title: {
            display: true,
            text: `Nilai Aktual (${variableMeta.unit})`,
            font: { size: 11 },
          },
          ticks: { font: { family: '"IBM Plex Mono", monospace', size: 10 } },
        },
        y: {
          min: lo,
          max: hi,
          grid: { color: '#ECEEE9' },
          title: {
            display: true,
            text: `Nilai Prediksi Imputasi (${variableMeta.unit})`,
            font: { size: 11 },
          },
          ticks: { font: { family: '"IBM Plex Mono", monospace', size: 10 } },
        },
      },
    };

    return { data: { datasets }, options };
  }, [evaluation, variableMeta]);

  return (
    <div className="bg-surface border border-border rounded-md p-4 flex flex-col justify-between gap-3">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-ink">
            {chartView === 'rmse'
              ? 'Visualisasi Perbandingan Error (RMSE)'
              : 'Sebaran Aktual vs Prediksi (Titik Tersembunyi 10%)'}
          </h2>
          <p className="text-xs text-muted">
            {chartView === 'rmse'
              ? 'Perbandingan langsung besar kesalahan tiap metode imputasi.'
              : 'Garis putus-putus 1:1 menunjukkan prediksi sempurna tanpa error.'}
          </p>
        </div>

        <div className="inline-flex rounded-md border border-border bg-paper p-0.5 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setChartView('rmse')}
            className={`px-2.5 py-1 text-xs font-medium rounded transition-colors ${
              chartView === 'rmse' ? 'bg-surface text-ink border border-border' : 'text-muted'
            }`}
          >
            Bar RMSE
          </button>
          <button
            type="button"
            onClick={() => setChartView('scatter')}
            className={`px-2.5 py-1 text-xs font-medium rounded transition-colors ${
              chartView === 'scatter' ? 'bg-surface text-ink border border-border' : 'text-muted'
            }`}
          >
            Aktual vs Prediksi
          </button>
        </div>
      </div>

      <div className="h-[250px] sm:h-[270px] w-full">
        {chartView === 'rmse' ? (
          <Bar data={barData} options={barOptions} />
        ) : (
          <Scatter data={scatterBundle.data} options={scatterBundle.options} />
        )}
      </div>
    </div>
  );
}
