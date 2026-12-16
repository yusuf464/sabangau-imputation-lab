import React from 'react';

export default function MetricStrip({ items }) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      {items.map((item) => (
        <div
          key={item.label}
          className="bg-surface border border-border rounded-md px-3.5 py-3 flex flex-col justify-between"
        >
          <span className="text-[11px] uppercase tracking-wider font-medium text-muted">
            {item.label}
          </span>
          <div className="mt-1.5 flex items-baseline gap-1.5 flex-wrap">
            <span
              className={`text-lg sm:text-xl font-semibold font-mono tabular-nums ${
                item.accentClass || 'text-ink'
              }`}
            >
              {item.value}
            </span>
            {item.unit && <span className="text-xs text-muted font-mono">{item.unit}</span>}
          </div>
          {item.note && (
            <span className="text-[11px] text-muted mt-1 leading-snug">{item.note}</span>
          )}
        </div>
      ))}
    </div>
  );
}
