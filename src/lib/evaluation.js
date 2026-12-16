import { runAllImputations } from './imputation';
import { METHOD_LIST } from './constants';

/**
 * PRNG deterministik Mulberry32 agar hasil evaluasi masking 10%
 * konsisten dan dapat direproduksi menggunakan seed yang sama.
 */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Evaluasi Imputasi (W3):
 * Menyembunyikan secara acak ~10% titik valid interior [1, n-2],
 * menjalankan seluruh metode imputasi, menghitung RMSE dan MAPE,
 * lalu menobatkan metode terbaik otomatis berdasarkan RMSE terkecil.
 */
export function evaluateImputationMethods(
  series,
  days,
  { seed = 42, k = 4, radius = 3, clampMin = null, maskFraction = 0.1 } = {}
) {
  const n = series.length;
  const interiorValid = [];
  for (let i = 1; i < n - 1; i++) {
    if (series[i] !== null && Number.isFinite(series[i])) {
      interiorValid.push(i);
    }
  }

  const rng = mulberry32(Number(seed) || 42);
  const pool = [...interiorValid];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  const maskCount = Math.max(1, Math.round(maskFraction * interiorValid.length));
  const maskedIndices = pool.slice(0, maskCount).sort((a, b) => a - b);

  const maskedSeries = [...series];
  for (const idx of maskedIndices) {
    maskedSeries[idx] = null;
  }

  const imputed = runAllImputations(maskedSeries, { k, radius, clampMin });

  const metrics = METHOD_LIST.map((method) => {
    const preds = imputed[method.key];
    let sqErrSum = 0;
    let absErrSum = 0;
    let absPctErrSum = 0;
    let nonZeroCount = 0;
    const points = [];

    for (const idx of maskedIndices) {
      const actual = series[idx];
      const predicted = preds[idx];
      const error = predicted - actual;
      sqErrSum += error * error;
      absErrSum += Math.abs(error);

      if (Math.abs(actual) > 1e-12) {
        absPctErrSum += Math.abs(error / actual) * 100;
        nonZeroCount++;
      }

      points.push({
        index: idx,
        day: days[idx],
        actual,
        predicted,
        error,
      });
    }

    const rmse = Math.sqrt(sqErrSum / maskedIndices.length);
    const mae = absErrSum / maskedIndices.length;
    const mape = nonZeroCount > 0 ? absPctErrSum / nonZeroCount : null;

    return {
      key: method.key,
      name: method.name,
      shortName: method.shortName,
      color: method.color,
      required: method.required,
      rmse,
      mae,
      mape,
      nonZeroCount,
      maskedCount: maskedIndices.length,
      points,
    };
  });

  // Urutkan berdasarkan RMSE terkecil
  const ranked = [...metrics].sort((a, b) => a.rmse - b.rmse);
  const best = ranked[0];
  const worst = ranked[ranked.length - 1];
  const improvementPct =
    worst.rmse > 0 ? ((worst.rmse - best.rmse) / worst.rmse) * 100 : 0;

  const rankedWithMeta = ranked.map((item, idx) => ({
    ...item,
    rank: idx + 1,
    isBest: idx === 0,
    deltaVsBestPct: best.rmse > 0 ? ((item.rmse - best.rmse) / best.rmse) * 100 : 0,
  }));

  return {
    seed: Number(seed) || 42,
    maskedCount: maskedIndices.length,
    maskedIndices,
    maskedDays: maskedIndices.map((i) => days[i]),
    ranked: rankedWithMeta,
    best: rankedWithMeta[0],
    worst: rankedWithMeta[rankedWithMeta.length - 1],
    improvementPct,
  };
}
