import React from 'react';
import { FlaskConical, TrendingUp, Table2, BookOpen } from 'lucide-react';

const TABS = [
  { id: 'lab', label: 'Lab Imputasi', icon: FlaskConical },
  { id: 'forecast', label: 'Proyeksi & Risiko', icon: TrendingUp },
  { id: 'data', label: 'Tabel Data', icon: Table2 },
  { id: 'methodology', label: 'Metodologi', icon: BookOpen },
];

export default function Header({ activeTab, onTabChange, sourceName, totalRows, isCustomDataset }) {
  return (
    <header className="sticky top-0 z-30 bg-surface border-b border-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between py-3 gap-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-lg font-semibold tracking-tight text-ink">
                  Sabangau Imputation Lab
                </h1>
                <span className="hidden md:inline-block text-[11px] font-mono uppercase tracking-wider px-1.5 py-0.5 rounded bg-forest-soft text-forest border border-border">
                  NIM-4 Workbench
                </span>
              </div>
              <p className="text-xs text-muted mt-0.5">
                {sourceName} &middot;{' '}
                <span className="font-mono tabular-nums">{totalRows}</span> pengamatan harian
                {isCustomDataset ? ' (Unggahan Kustom)' : ' · Lahan Gambut Sabangau, Kalteng'}
              </p>
            </div>
          </div>

          <nav
            aria-label="Navigasi utama"
            className="flex items-center gap-1 overflow-x-auto pb-0.5 sm:pb-0 -mx-1 px-1"
          >
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onTabChange(tab.id)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs sm:text-sm font-medium whitespace-nowrap transition-colors border ${
                    active
                      ? 'bg-forest text-white border-forest'
                      : 'bg-transparent text-muted border-transparent hover:bg-paper hover:text-ink'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </div>
    </header>
  );
}
