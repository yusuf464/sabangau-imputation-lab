import React, { useMemo } from 'react';
import { Line } from 'react-chartjs-2';
import { METHOD_LIST } from '../../lib/constants';

export default function TimeSeriesChart({
  variableMeta,
  rows,
  rawSeries,
  imputedByMethod,
  enabledMethods,
  missingIndices,
  zoomToGap,
}) {
  const { startIdx, endIdx } = useMemo(() => {
    if (!zoomToGap || missingIndices.length === 0) {
      return { startIdx: 0, endIdx: rows.length - 1 };
    }
    const minGap = Math.min(...missingIndices);
    const maxGap = Math.max(...missingIndices);
    return {
      startIdx: Math.max(0, minGap - 6),
      endIdx: Math.min(rows.length - 1, maxGap + 6),
    };
  }, [zoomToGap, missingIndices, rows.length]);

  const sliceRows = useMemo(
    () => rows.slice(startIdx, endIdx + 1),
    [rows, startIdx, endIdx]
  );

  const missingSet = useMemo(() => new Set(missingIndices), [missingIndices]);

  const chartData = useMemo(() => {
    const labels = sliceRows.map((r) => `H-${r.day}`);
    const observedSlice = rawSeries.slice(startIdx, endIdx + 1);

    const datasets = [
      {
        label: 'Data Observasi Asli',
        data: observedSlice,
        borderColor: '#181A18',
        backgroundColor: '#181A18',
        borderWidth: zoomToGap ? 2 : 1.5,
        pointRadius: zoomToGap ? 3.5 : 0,
        pointHoverRadius: 4,
        spanGaps: false,
        tension: 0.08,
        order: 10,
      },
    ];

    // Tambahkan overlay tiap metode imputasi hanya pada area sekitar gap (termasuk 1 titik jangkar kiri-kanan)
    for (const m of METHOD_LIST) {
      if (!enabledMethods[m.key]) continue;
      const fullImputed = imputedByMethod[m.key];
      const gapOnlySeries = sliceRows.map((_, localIdx) => {
        const globalIdx = startIdx + localIdx;
        const isGap = missingSet.has(globalIdx);
        const touchesGap =
          missingSet.has(globalIdx - 1) || missingSet.has(globalIdx + 1);
        if (isGap || touchesGap) {
          return fullImputed[globalIdx];
        }
        return null;
      });

      datasets.push({
        label: `Imputasi: ${m.shortName}`,
        data: gapOnlySeries,
        borderColor: m.color,
        backgroundColor: m.color,
        borderWidth: 2,
        borderDash: [4, 3],
        pointRadius: (ctx) => {
          const globalIdx = startIdx + ctx.dataIndex;
          return missingSet.has(globalIdx) ? (zoomToGap ? 5.5 : 4.5) : 0;
        },
        pointHoverRadius: 6,
        spanGaps: false,
        tension: 0.15,
        order: 1,
      });
    }

    return { labels, datasets };
  }, [sliceRows, rawSeries, startIdx, endIdx, enabledMethods, imputedByMethod, missingSet, zoomToGap]);

  const annotations = useMemo(() => {
    const ann = {};

    // Kelompokkan indeks gap berurutan menjadi pita vertikal
    const visibleGaps = missingIndices.filter((i) => i >= startIdx && i <= endIdx);
    const groups = [];
    for (const idx of visibleGaps) {
      if (groups.length === 0 || idx !== groups[groups.length - 1].end + 1) {
        groups.push({ start: idx, end: idx });
      } else {
        groups[groups.length - 1].end = idx;
      }
    }

    groups.forEach((g, gIdx) => {
      const xMin = g.start - startIdx - 0.45;
      const xMax = g.end - startIdx + 0.45;
      const dayLabel =
        g.start === g.end
          ? `Gap H-${rows[g.start].day}`
          : `Gap H-${rows[g.start].day}–${rows[g.end].day}`;

      ann[`gapBox_${gIdx}`] = {
        type: 'box',
        xMin,
        xMax,
        backgroundColor: 'rgba(185, 28, 28, 0.08)',
        borderColor: 'rgba(185, 28, 28, 0.35)',
        borderWidth: 1,
        borderDash: [3, 3],
        label: {
          display: true,
          content: dayLabel,
          position: { x: 'center', y: 'start' },
          color: '#991B1B',
          backgroundColor: 'rgba(254, 242, 242, 0.92)',
          font: { size: 10, family: '"IBM Plex Mono", monospace', weight: '600' },
          padding: { x: 5, y: 2 },
        },
      };
    });

    if (variableMeta.threshold !== null && variableMeta.threshold !== undefined) {
      ann.thresholdLine = {
        type: 'line',
        yMin: variableMeta.threshold,
        yMax: variableMeta.threshold,
        borderColor: '#B91C1C',
        borderWidth: 1.5,
        borderDash: [6, 4],
        label: {
          display: true,
          content: variableMeta.thresholdLabel,
          position: 'end',
          backgroundColor: 'rgba(255, 255, 255, 0.9)',
          color: '#B91C1C',
          font: { size: 10, family: '"IBM Plex Mono", monospace', weight: '500' },
          padding: { x: 6, y: 2 },
        },
      };
    }

    return ann;
  }, [missingIndices, startIdx, endIdx, rows, variableMeta]);

  const options = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: {
          position: 'top',
          align: 'start',
          labels: {
            boxWidth: 12,
            boxHeight: 2,
            padding: 14,
            font: { size: 11 },
            usePointStyle: false,
          },
        },
        tooltip: {
          backgroundColor: '#181A18',
          titleFont: { family: '"IBM Plex Mono", monospace', size: 11 },
          bodyFont: { family: '"IBM Plex Mono", monospace', size: 11 },
          padding: 10,
          callbacks: {
            label: (ctx) => {
              const val = ctx.parsed.y;
              if (val === null || val === undefined) return null;
              return `${ctx.dataset.label}: ${val.toFixed(variableMeta.decimals)} ${variableMeta.unit}`;
            },
          },
        },
        annotation: { annotations },
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: {
            maxTicksLimit: zoomToGap ? 15 : 12,
            font: { family: '"IBM Plex Mono", monospace', size: 10 },
          },
        },
        y: {
          grid: { color: '#ECEEE9' },
          title: {
            display: true,
            text: `${variableMeta.label} (${variableMeta.unit})`,
            font: { size: 11, weight: '500' },
          },
          ticks: {
            font: { family: '"IBM Plex Mono", monospace', size: 10 },
          },
        },
      },
    }),
    [annotations, variableMeta, zoomToGap]
  );

  return (
    <div className="bg-surface border border-border rounded-md p-4">
      <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1 mb-3">
        <div>
          <h2 className="text-sm font-semibold text-ink">
            Deret Waktu &amp; Overlay Imputasi — {variableMeta.label} ({variableMeta.shortLabel})
          </h2>
          <p className="text-xs text-muted mt-0.5">{variableMeta.description}</p>
        </div>
        <span className="text-[11px] font-mono text-muted shrink-0">
          Rentang: Hari {rows[startIdx].day}–{rows[endIdx].day}
        </span>
      </div>

      <div className="h-[320px] sm:h-[360px] w-full">
        <Line data={chartData} options={options} />
      </div>
    </div>
  );
}
