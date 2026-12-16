function applyClamp(values, clampMin) {
  if (clampMin === null || clampMin === undefined) return values;
  return values.map((v) => (v === null ? null : Math.max(clampMin, v)));
}

/**
 * 1. Interpolasi Linier (Wajib - W2)
 * Menghubungkan titik valid kiri dan kanan secara linier terhadap indeks waktu.
 */
export function imputeLinear(series, { clampMin = null } = {}) {
  const n = series.length;
  const out = [...series];
  const validIndices = [];
  for (let i = 0; i < n; i++) {
    if (series[i] !== null && Number.isFinite(series[i])) validIndices.push(i);
  }
  if (validIndices.length === 0) return out;

  for (let i = 0; i < n; i++) {
    if (out[i] === null || !Number.isFinite(out[i])) {
      let left = null;
      let right = null;
      for (const idx of validIndices) {
        if (idx < i) left = idx;
        else if (idx > i) {
          right = idx;
          break;
        }
      }
      if (left !== null && right !== null) {
        const ratio = (i - left) / (right - left);
        out[i] = series[left] + ratio * (series[right] - series[left]);
      } else if (left !== null) {
        out[i] = series[left];
      } else if (right !== null) {
        out[i] = series[right];
      }
    }
  }
  return applyClamp(out, clampMin);
}

/**
 * 2. Natural Cubic Spline
 * Menyelesaikan sistem tridiagonal (Algoritma Thomas) atas titik-titik valid
 * untuk membentuk kurva kubik C2 kontinu tanpa ketergantungan pustaka eksternal.
 */
export function imputeCubicSpline(series, { clampMin = null } = {}) {
  const n = series.length;
  const out = [...series];
  const xs = [];
  const ys = [];
  for (let i = 0; i < n; i++) {
    if (series[i] !== null && Number.isFinite(series[i])) {
      xs.push(i);
      ys.push(series[i]);
    }
  }
  const m = xs.length;
  if (m < 3) return imputeLinear(series, { clampMin });

  const h = new Array(m - 1);
  for (let i = 0; i < m - 1; i++) {
    h[i] = xs[i + 1] - xs[i];
  }

  const alpha = new Array(m).fill(0);
  for (let i = 1; i < m - 1; i++) {
    alpha[i] =
      (3 / h[i]) * (ys[i + 1] - ys[i]) -
      (3 / h[i - 1]) * (ys[i] - ys[i - 1]);
  }

  const l = new Array(m).fill(1);
  const mu = new Array(m).fill(0);
  const z = new Array(m).fill(0);
  for (let i = 1; i < m - 1; i++) {
    l[i] = 2 * (xs[i + 1] - xs[i - 1]) - h[i - 1] * mu[i - 1];
    mu[i] = h[i] / l[i];
    z[i] = (alpha[i] - h[i - 1] * z[i - 1]) / l[i];
  }

  const c = new Array(m).fill(0);
  const b = new Array(m - 1).fill(0);
  const d = new Array(m - 1).fill(0);
  for (let j = m - 2; j >= 0; j--) {
    c[j] = z[j] - mu[j] * c[j + 1];
    b[j] = (ys[j + 1] - ys[j]) / h[j] - (h[j] * (c[j + 1] + 2 * c[j])) / 3;
    d[j] = (c[j + 1] - c[j]) / (3 * h[j]);
  }

  for (let i = 0; i < n; i++) {
    if (out[i] === null || !Number.isFinite(out[i])) {
      if (i <= xs[0]) {
        out[i] = ys[0];
      } else if (i >= xs[m - 1]) {
        out[i] = ys[m - 1];
      } else {
        let seg = 0;
        for (let j = 0; j < m - 1; j++) {
          if (xs[j] <= i && i <= xs[j + 1]) {
            seg = j;
            break;
          }
        }
        const dx = i - xs[seg];
        out[i] = ys[seg] + b[seg] * dx + c[seg] * dx * dx + d[seg] * dx * dx * dx;
      }
    }
  }
  return applyClamp(out, clampMin);
}

/**
 * 3. Weighted Temporal k-NN (1D)
 * Mengambil k titik valid terdekat secara jarak waktu, lalu menghitung rata-rata
 * berbobot invers jarak (w_j = 1 / |t - t_j|).
 */
export function imputeTemporalKnn(series, { k = 4, clampMin = null } = {}) {
  const n = series.length;
  const out = [...series];
  const validIndices = [];
  for (let i = 0; i < n; i++) {
    if (series[i] !== null && Number.isFinite(series[i])) validIndices.push(i);
  }
  if (validIndices.length === 0) return out;

  const effK = Math.max(1, Math.min(k, validIndices.length));
  for (let i = 0; i < n; i++) {
    if (out[i] === null || !Number.isFinite(out[i])) {
      const neighbors = validIndices
        .map((idx) => ({ idx, dist: Math.abs(idx - i) }))
        .sort((a, b) => a.dist - b.dist || a.idx - b.idx)
        .slice(0, effK);

      let wSum = 0;
      let vSum = 0;
      for (const nb of neighbors) {
        const w = nb.dist > 0 ? 1 / nb.dist : 1e9;
        wSum += w;
        vSum += w * series[nb.idx];
      }
      out[i] = vSum / wSum;
    }
  }
  return applyClamp(out, clampMin);
}

/**
 * 4. Centered Moving Average
 * Rata-rata nilai valid dalam jendela [t - radius, t + radius].
 * Jika seluruh jendela kosong (celah panjang), radius diperluas otomatis.
 */
export function imputeMovingAverage(series, { radius = 3, clampMin = null } = {}) {
  const n = series.length;
  const out = [...series];
  const validIndices = [];
  for (let i = 0; i < n; i++) {
    if (series[i] !== null && Number.isFinite(series[i])) validIndices.push(i);
  }
  if (validIndices.length === 0) return out;

  for (let i = 0; i < n; i++) {
    if (out[i] === null || !Number.isFinite(out[i])) {
      let r = Math.max(1, radius);
      while (true) {
        let sum = 0;
        let count = 0;
        const start = Math.max(0, i - r);
        const end = Math.min(n - 1, i + r);
        for (let j = start; j <= end; j++) {
          if (j !== i && series[j] !== null && Number.isFinite(series[j])) {
            sum += series[j];
            count++;
          }
        }
        if (count > 0) {
          out[i] = sum / count;
          break;
        }
        if (r >= n) {
          out[i] = series[validIndices[0]];
          break;
        }
        r++;
      }
    }
  }
  return applyClamp(out, clampMin);
}

/**
 * Menjalankan seluruh metode imputasi pada satu seri variabel.
 */
export function runAllImputations(series, { k = 4, radius = 3, clampMin = null } = {}) {
  return {
    linear: imputeLinear(series, { clampMin }),
    spline: imputeCubicSpline(series, { clampMin }),
    knn: imputeTemporalKnn(series, { k, clampMin }),
    movingAvg: imputeMovingAverage(series, { radius, clampMin }),
  };
}
