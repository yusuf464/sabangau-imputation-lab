import React, { useEffect, useMemo, useState } from 'react';
import Header from './components/layout/Header';
import MetricStrip from './components/layout/MetricStrip';
import LabControls from './components/lab/LabControls';
import TimeSeriesChart from './components/lab/TimeSeriesChart';
import EvaluationTable from './components/lab/EvaluationTable';
import ResidualChart from './components/lab/ResidualChart';
import GapInspectorTable from './components/lab/GapInspectorTable';
import ForecastSection from './components/forecast/ForecastSection';
import RiskPanel from './components/forecast/RiskPanel';
import CsvToolbar from './components/data/CsvToolbar';
import DataTableView from './components/data/DataTableView';
import MethodologyView from './components/methodology/MethodologyView';

import { VARIABLES, VARIABLE_LIST, IMPUTATION_METHODS } from './lib/constants';
import { parseSensorCsv } from './lib/csvParser';
import { runAllImputations } from './lib/imputation';
import { evaluateImputationMethods } from './lib/evaluation';
import { forecastWaterTable } from './lib/forecast';
import { summarizeRiskSeries } from './lib/risk';
import { exportImputedDatasetCsv, exportEvaluationReportCsv } from './lib/exportCsv';

export default function App() {
  const [activeTab, setActiveTab] = useState('lab');
  const [dataset, setDataset] = useState(null);
  const [isCustomDataset, setIsCustomDataset] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [uploadError, setUploadError] = useState(null);

  // State eksperimen Lab Imputasi (Konsep NIM 4)
  const [activeVar, setActiveVar] = useState('waterTable');
  const [enabledMethods, setEnabledMethods] = useState({
    linear: true,
    spline: true,
    knn: true,
    movingAvg: true,
  });
  const [knnK, setKnnK] = useState(4);
  const [maRadius, setMaRadius] = useState(3);
  const [seed, setSeed] = useState(42);
  const [zoomToGap, setZoomToGap] = useState(false);

  // State Proyeksi W4
  const [windowN, setWindowN] = useState(14);
  const [forecastMethodKey, setForecastMethodKey] = useState(null);

  const loadDefaultDataset = async () => {
    setLoading(true);
    setLoadError(null);
    setUploadError(null);
    try {
      const resp = await fetch('/data/sabangau_sample.csv');
      if (!resp.ok) throw new Error(`HTTP ${resp.status} saat memuat sabangau_sample.csv`);
      const text = await resp.text();
      const parsed = parseSensorCsv(text, 'sabangau_sample.csv');
      setDataset(parsed);
      setIsCustomDataset(false);
      setForecastMethodKey(null);
    } catch (err) {
      setLoadError(err.message || 'Gagal memuat dataset default.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDefaultDataset();
  }, []);

  const handleUploadFile = (file) => {
    setUploadError(null);
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = parseSensorCsv(String(reader.result || ''), file.name);
        setDataset(parsed);
        setIsCustomDataset(true);
        setZoomToGap(false);
        setForecastMethodKey(null);
      } catch (err) {
        setUploadError(err.message || 'Format CSV tidak sesuai.');
      }
    };
    reader.onerror = () => setUploadError('Gagal membaca file dari perangkat.');
    reader.readAsText(file);
  };

  const days = useMemo(() => (dataset ? dataset.rows.map((r) => r.day) : []), [dataset]);

  // Jalankan imputasi semua metode untuk semua 4 variabel
  const allImputations = useMemo(() => {
    if (!dataset) return null;
    const result = {};
    for (const v of VARIABLE_LIST) {
      const raw = dataset.rows.map((r) => r[v.key]);
      result[v.key] = runAllImputations(raw, {
        k: knnK,
        radius: maRadius,
        clampMin: v.clampMin,
      });
    }
    return result;
  }, [dataset, knnK, maRadius]);

  // Jalankan evaluasi masking 10% untuk variabel aktif dan untuk Water Table (penentuan default proyeksi)
  const activeEvaluation = useMemo(() => {
    if (!dataset) return null;
    const v = VARIABLES[activeVar];
    const raw = dataset.rows.map((r) => r[v.key]);
    return evaluateImputationMethods(raw, days, {
      seed,
      k: knnK,
      radius: maRadius,
      clampMin: v.clampMin,
    });
  }, [dataset, activeVar, days, seed, knnK, maRadius]);

  const wtEvaluation = useMemo(() => {
    if (!dataset) return null;
    const v = VARIABLES.waterTable;
    const raw = dataset.rows.map((r) => r.waterTable);
    return evaluateImputationMethods(raw, days, {
      seed,
      k: knnK,
      radius: maRadius,
      clampMin: v.clampMin,
    });
  }, [dataset, days, seed, knnK, maRadius]);

  const effectiveForecastMethod = forecastMethodKey || wtEvaluation?.best?.key || 'linear';

  // Seri terimputasi yang dipakai untuk Proyeksi, Risiko, dan Tabel Data
  const selectedImputedSeriesByVar = useMemo(() => {
    if (!allImputations) return null;
    return {
      waterTable: allImputations.waterTable[effectiveForecastMethod],
      soilMoisture: allImputations.soilMoisture[effectiveForecastMethod],
      temperature: allImputations.temperature[effectiveForecastMethod],
      rainfall: allImputations.rainfall[effectiveForecastMethod],
    };
  }, [allImputations, effectiveForecastMethod]);

  const forecast = useMemo(() => {
    if (!selectedImputedSeriesByVar || days.length === 0) return null;
    return forecastWaterTable(selectedImputedSeriesByVar.waterTable, days, {
      windowN,
      horizon: 4,
    });
  }, [selectedImputedSeriesByVar, days, windowN]);

  const riskSummary = useMemo(() => {
    if (!selectedImputedSeriesByVar) return null;
    return summarizeRiskSeries(
      selectedImputedSeriesByVar.waterTable,
      selectedImputedSeriesByVar.soilMoisture,
      selectedImputedSeriesByVar.rainfall
    );
  }, [selectedImputedSeriesByVar]);

  const missingCountByVar = useMemo(() => {
    if (!dataset) return {};
    const out = {};
    for (const v of VARIABLE_LIST) {
      out[v.key] = dataset.stats[v.key].missingCount;
    }
    return out;
  }, [dataset]);

  const handleToggleMethod = (key) => {
    setEnabledMethods((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      // Pastikan minimal 1 metode tetap aktif di grafik
      if (!Object.values(next).some(Boolean)) return prev;
      return next;
    });
  };

  const handleRandomizeSeed = () => {
    const nextSeed = Math.floor(Math.random() * 9000) + 100;
    setSeed(nextSeed);
  };

  const handleVarChange = (varKey) => {
    setActiveVar(varKey);
    if (dataset && dataset.stats[varKey].missingCount === 0) {
      setZoomToGap(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-paper flex items-center justify-center p-6">
        <div className="bg-surface border border-border rounded-md px-5 py-4 text-sm text-muted font-mono">
          Memuat dataset sabangau_sample.csv ...
        </div>
      </div>
    );
  }

  if (loadError || !dataset || !activeEvaluation || !allImputations || !forecast || !riskSummary) {
    return (
      <div className="min-h-screen bg-paper flex items-center justify-center p-6">
        <div className="bg-surface border border-red-200 rounded-md p-5 max-w-md space-y-2">
          <h1 className="text-sm font-semibold text-red-800">Gagal Memuat Aplikasi</h1>
          <p className="text-xs text-muted">{loadError || 'Terjadi kesalahan inisialisasi data.'}</p>
        </div>
      </div>
    );
  }

  const activeVarMeta = VARIABLES[activeVar];
  const activeVarStats = dataset.stats[activeVar];
  const activeRawSeries = dataset.rows.map((r) => r[activeVar]);

  const metricStripItems = [
    {
      label: `Data Hilang (${activeVarMeta.shortLabel})`,
      value: `${activeVarStats.missingCount}`,
      unit: `/ ${activeVarStats.total} hari`,
      note:
        activeVarStats.missingDays.length > 0
          ? `Hari: ${activeVarStats.missingDays.join(', ')} (${activeVarStats.missingPct.toFixed(2)}%)`
          : 'Tidak ada gap alami',
    },
    {
      label: 'Metode Terbaik (Auto)',
      value: activeEvaluation.best.shortName,
      accentClass: 'text-forest',
      note: `Peringkat #1 dari 4 metode (seed ${activeEvaluation.seed})`,
    },
    {
      label: 'RMSE Terbaik',
      value: activeEvaluation.best.rmse.toFixed(Math.max(4, activeVarMeta.decimals)),
      unit: activeVarMeta.unit,
      note: `Lebih rendah ${activeEvaluation.improvementPct.toFixed(1)}% vs ${activeEvaluation.worst.shortName}`,
    },
    {
      label: 'MAPE Terbaik',
      value:
        activeEvaluation.best.mape !== null
          ? `${activeEvaluation.best.mape.toFixed(2)}%`
          : 'N/A',
      note: `Sampel aktual tak-nol: ${activeEvaluation.best.nonZeroCount}/${activeEvaluation.maskedCount}`,
    },
  ];

  return (
    <div className="min-h-screen bg-paper flex flex-col">
      <Header
        activeTab={activeTab}
        onTabChange={setActiveTab}
        sourceName={dataset.sourceName}
        totalRows={dataset.rows.length}
        isCustomDataset={isCustomDataset}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-5 space-y-4">
        {activeTab === 'lab' && (
          <>
            <LabControls
              activeVar={activeVar}
              onVarChange={handleVarChange}
              enabledMethods={enabledMethods}
              onToggleMethod={handleToggleMethod}
              knnK={knnK}
              onKnnKChange={setKnnK}
              maRadius={maRadius}
              onMaRadiusChange={setMaRadius}
              seed={seed}
              onSeedChange={setSeed}
              onRandomizeSeed={handleRandomizeSeed}
              zoomToGap={zoomToGap}
              onToggleZoom={() => setZoomToGap((z) => !z)}
              hasGaps={activeVarStats.missingCount > 0}
              missingCountByVar={missingCountByVar}
            />

            <MetricStrip items={metricStripItems} />

            <TimeSeriesChart
              variableMeta={activeVarMeta}
              rows={dataset.rows}
              rawSeries={activeRawSeries}
              imputedByMethod={allImputations[activeVar]}
              enabledMethods={enabledMethods}
              missingIndices={activeVarStats.missingIndices}
              zoomToGap={zoomToGap}
            />

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <EvaluationTable
                variableMeta={activeVarMeta}
                evaluation={activeEvaluation}
                selectedForecastMethod={effectiveForecastMethod}
                onApplyBestToForecast={(methodKey) => {
                  setForecastMethodKey(methodKey);
                  setActiveTab('forecast');
                }}
                onExportEvaluation={() =>
                  exportEvaluationReportCsv(activeVarMeta.label, activeEvaluation)
                }
              />
              <ResidualChart variableMeta={activeVarMeta} evaluation={activeEvaluation} />
            </div>

            <GapInspectorTable
              variableMeta={activeVarMeta}
              rows={dataset.rows}
              missingIndices={activeVarStats.missingIndices}
              imputedByMethod={allImputations[activeVar]}
              bestMethodKey={activeEvaluation.best.key}
            />
          </>
        )}

        {activeTab === 'forecast' && (
          <>
            <ForecastSection
              rows={dataset.rows}
              imputedWT={selectedImputedSeriesByVar.waterTable}
              imputedSM={selectedImputedSeriesByVar.soilMoisture}
              imputedRf={selectedImputedSeriesByVar.rainfall}
              forecast={forecast}
              windowN={windowN}
              onWindowNChange={setWindowN}
              forecastMethodKey={effectiveForecastMethod}
              onForecastMethodChange={setForecastMethodKey}
              bestWTMethodKey={wtEvaluation.best.key}
            />
            <RiskPanel riskSummary={riskSummary} />
          </>
        )}

        {activeTab === 'data' && (
          <>
            <CsvToolbar
              sourceName={dataset.sourceName}
              isCustomDataset={isCustomDataset}
              uploadError={uploadError}
              onUploadFile={handleUploadFile}
              onResetDefault={loadDefaultDataset}
              onExportImputed={() =>
                exportImputedDatasetCsv(
                  dataset.rows,
                  selectedImputedSeriesByVar,
                  riskSummary.daily,
                  IMPUTATION_METHODS[effectiveForecastMethod]?.name || effectiveForecastMethod
                )
              }
            />
            <DataTableView
              rows={dataset.rows}
              imputedByVar={selectedImputedSeriesByVar}
              riskDaily={riskSummary.daily}
              activeMethodKey={effectiveForecastMethod}
            />
          </>
        )}

        {activeTab === 'methodology' && <MethodologyView />}
      </main>

      <footer className="border-t border-border bg-surface mt-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 text-[11px] text-muted">
          <span>
            Sabangau Imputation Lab &middot; UAS Sistem Informasi Kehutanan (TRPL, Politani
            Samarinda)
          </span>
          <span>
            Alat bantu analisis akademik &mdash; bukan sistem peringatan dini kebakaran resmi.
          </span>
        </div>
      </footer>
    </div>
  );
}
