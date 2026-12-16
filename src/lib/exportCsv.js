function triggerCsvDownload(filename, csvContent) {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportImputedDatasetCsv(rows, imputedAllByVar, riskDaily, activeMethodName) {
  const headers = [
    'day',
    'wt_observed',
    'wt_imputed',
    'wt_status',
    'sm_observed',
    'sm_imputed',
    'temp_observed',
    'temp_imputed',
    'rf_observed',
    'rf_imputed',
    'risk_score',
    'risk_class',
    'imputation_method',
  ];

  const lines = [headers.join(',')];
  rows.forEach((r, i) => {
    const wtImp = imputedAllByVar.waterTable[i];
    const smImp = imputedAllByVar.soilMoisture[i];
    const tempImp = imputedAllByVar.temperature[i];
    const rfImp = imputedAllByVar.rainfall[i];
    const risk = riskDaily[i];

    const cols = [
      r.day,
      r.waterTable === null ? '' : r.waterTable.toFixed(6),
      wtImp === null ? '' : wtImp.toFixed(6),
      r.waterTable === null ? 'imputed' : 'observed',
      r.soilMoisture === null ? '' : r.soilMoisture.toFixed(4),
      smImp === null ? '' : smImp.toFixed(4),
      r.temperature === null ? '' : r.temperature.toFixed(2),
      tempImp === null ? '' : tempImp.toFixed(2),
      r.rainfall === null ? '' : r.rainfall.toFixed(6),
      rfImp === null ? '' : rfImp.toFixed(6),
      risk ? risk.score : '',
      risk ? risk.level : '',
      `"${activeMethodName}"`,
    ];
    lines.push(cols.join(','));
  });

  triggerCsvDownload('sabangau_imputed_results.csv', lines.join('\n'));
}

export function exportEvaluationReportCsv(variableLabel, evaluation) {
  const headers = [
    'variable',
    'seed',
    'masked_points',
    'rank',
    'method',
    'rmse',
    'mae',
    'mape_pct',
    'mape_nonzero_n',
    'delta_vs_best_pct',
  ];
  const lines = [headers.join(',')];
  for (const row of evaluation.ranked) {
    lines.push(
      [
        `"${variableLabel}"`,
        evaluation.seed,
        evaluation.maskedCount,
        row.rank,
        `"${row.name}"`,
        row.rmse.toFixed(6),
        row.mae.toFixed(6),
        row.mape === null ? 'N/A' : row.mape.toFixed(4),
        row.nonZeroCount,
        row.deltaVsBestPct.toFixed(2),
      ].join(',')
    );
  }
  triggerCsvDownload('imputation_evaluation_report.csv', lines.join('\n'));
}
