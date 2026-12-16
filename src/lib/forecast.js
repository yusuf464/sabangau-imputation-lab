/**
 * Proyeksi Sederhana Muka Air Tanah h=4 Langkah ke Depan (W4)
 * Metode Utama: Regresi Linier Lokal (OLS) dari N titik terakhir.
 * Pembanding: Holt's Linear Exponential Smoothing (alpha, beta).
 */
export function forecastWaterTable(
  imputedWT,
  days,
  { windowN = 14, horizon = 4, alpha = 0.4, beta = 0.2 } = {}
) {
  const n = imputedWT.length;
  const effN = Math.max(3, Math.min(windowN, n));
  const sliceY = imputedWT.slice(n - effN);
  const sliceX = days.slice(n - effN);

  // 1. Ordinary Least Squares (OLS) pada N titik terakhir
  const meanX = sliceX.reduce((a, b) => a + b, 0) / effN;
  const meanY = sliceY.reduce((a, b) => a + b, 0) / effN;

  let num = 0;
  let den = 0;
  for (let i = 0; i < effN; i++) {
    const dx = sliceX[i] - meanX;
    num += dx * (sliceY[i] - meanY);
    den += dx * dx;
  }
  const slope = den !== 0 ? num / den : 0;
  const intercept = meanY - slope * meanX;

  const lastDay = days[n - 1];
  const olsSteps = [];
  for (let h = 1; h <= horizon; h++) {
    const targetDay = lastDay + h;
    olsSteps.push({
      step: h,
      day: targetDay,
      value: intercept + slope * targetDay,
    });
  }

  // Garis regresi fitted pada N titik terakhir untuk visualisasi
  const olsFitted = sliceX.map((d) => ({
    day: d,
    value: intercept + slope * d,
  }));

  // 2. Pembanding: Holt's Linear Exponential Smoothing
  let level = sliceY[0];
  let trend = sliceY.length > 1 ? sliceY[1] - sliceY[0] : 0;
  for (let i = 1; i < sliceY.length; i++) {
    const prevLevel = level;
    level = alpha * sliceY[i] + (1 - alpha) * (level + trend);
    trend = beta * (level - prevLevel) + (1 - beta) * trend;
  }

  const holtSteps = [];
  for (let h = 1; h <= horizon; h++) {
    holtSteps.push({
      step: h,
      day: lastDay + h,
      value: level + h * trend,
    });
  }

  const trendDirection =
    slope < -0.0005
      ? 'Menurun (Mengering)'
      : slope > 0.0005
      ? 'Meningkat (Membasah)'
      : 'Stabil';

  return {
    windowN: effN,
    horizon,
    lastDay,
    slope,
    intercept,
    trendDirection,
    olsSteps,
    olsFitted,
    holtSteps,
    holtParams: { alpha, beta, level, trend },
  };
}
