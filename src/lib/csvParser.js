import Papa from 'papaparse';
import { VARIABLE_LIST } from './constants';

/**
 * Mengonversi nilai string angka yang mungkin memakai desimal koma (mis. "-0,4335")
 * menjadi tipe Number yang valid, atau null jika kosong / tidak valid.
 */
export function parseLocaleNumber(raw) {
  if (raw === null || raw === undefined) return null;
  const trimmed = String(raw).trim();
  if (trimmed === '' || trimmed.toUpperCase() === 'NA' || trimmed.toUpperCase() === 'NAN') {
    return null;
  }
  const normalized = trimmed.replace(',', '.');
  const num = Number(normalized);
  return Number.isFinite(num) ? num : null;
}

function findColumnHeader(headers, candidates) {
  const lowered = headers.map((h) => ({ raw: h, norm: h.trim().toLowerCase() }));
  for (const cand of candidates) {
    const match = lowered.find((h) => h.norm === cand.toLowerCase());
    if (match) return match.raw;
  }
  return null;
}

/**
 * Mem-parsing teks CSV sensor lahan gambut (mendukung baris kosong selang-seling
 * dan desimal koma gaya Indonesia pada sabangau_sample.csv).
 */
export function parseSensorCsv(csvText, sourceName = 'sabangau_sample.csv') {
  const parsed = Papa.parse(csvText, {
    header: true,
    skipEmptyLines: 'greedy',
    dynamicTyping: false,
  });

  const headers = parsed.meta?.fields || [];
  if (headers.length === 0) {
    throw new Error('Header CSV tidak ditemukan. Pastikan file memiliki baris nama kolom.');
  }

  const dayHeader = findColumnHeader(headers, ['day-', 'day', 'hari', 't', 'index']);
  const colMap = {};
  for (const v of VARIABLE_LIST) {
    colMap[v.key] = findColumnHeader(headers, v.csvHeaders);
  }

  if (!colMap.waterTable) {
    throw new Error(
      'Kolom Muka Air Tanah ("Water Table") tidak ditemukan. Kolom yang dibutuhkan: day-, Temperature, Water Table, Soil Moisture, Rainfall.'
    );
  }

  const rows = [];
  parsed.data.forEach((rawRow, idx) => {
    const dayParsed = dayHeader ? parseLocaleNumber(rawRow[dayHeader]) : idx + 1;
    const day = dayParsed !== null ? Math.round(dayParsed) : idx + 1;

    const record = {
      index: idx,
      day,
      waterTable: colMap.waterTable ? parseLocaleNumber(rawRow[colMap.waterTable]) : null,
      soilMoisture: colMap.soilMoisture ? parseLocaleNumber(rawRow[colMap.soilMoisture]) : null,
      temperature: colMap.temperature ? parseLocaleNumber(rawRow[colMap.temperature]) : null,
      rainfall: colMap.rainfall ? parseLocaleNumber(rawRow[colMap.rainfall]) : null,
    };

    // Lewati baris yang seluruh variabelnya kosong
    const hasAnyData =
      record.waterTable !== null ||
      record.soilMoisture !== null ||
      record.temperature !== null ||
      record.rainfall !== null;
    if (hasAnyData || dayParsed !== null) {
      rows.push(record);
    }
  });

  if (rows.length < 10) {
    throw new Error('Jumlah baris data terlalu sedikit (minimal 10 pengamatan harian).');
  }

  // Hitung statistik ringkas & indeks missing per variabel
  const stats = {};
  for (const v of VARIABLE_LIST) {
    const series = rows.map((r) => r[v.key]);
    const missingIndices = [];
    const validValues = [];
    series.forEach((val, i) => {
      if (val === null) missingIndices.push(i);
      else validValues.push(val);
    });
    const sorted = [...validValues].sort((a, b) => a - b);
    const mean = validValues.length
      ? validValues.reduce((acc, x) => acc + x, 0) / validValues.length
      : null;
    const median = sorted.length
      ? sorted.length % 2 === 1
        ? sorted[(sorted.length - 1) / 2]
        : (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2
      : null;

    stats[v.key] = {
      total: rows.length,
      validCount: validValues.length,
      missingCount: missingIndices.length,
      missingPct: (missingIndices.length / rows.length) * 100,
      missingIndices,
      missingDays: missingIndices.map((i) => rows[i].day),
      min: sorted.length ? sorted[0] : null,
      max: sorted.length ? sorted[sorted.length - 1] : null,
      mean,
      median,
      zeroCount: validValues.filter((x) => x === 0).length,
    };
  }

  return {
    sourceName,
    rows,
    stats,
  };
}
