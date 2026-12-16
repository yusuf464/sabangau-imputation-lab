export const RISK_CLASSES = {
  Rendah: {
    key: 'Rendah',
    range: '0 – 25',
    color: '#15803D',
    bgClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    dotColor: '#15803D',
    action:
      'Lakukan pemantauan rutin sensor harian serta pemeriksaan berkala kondisi sekat kanal untuk mempertahankan tinggi muka air.',
  },
  Sedang: {
    key: 'Sedang',
    range: '26 – 50',
    color: '#B45309',
    bgClass: 'bg-amber-50 text-amber-800 border-amber-200',
    dotColor: '#B45309',
    action:
      'Tingkatkan frekuensi patroli darat di blok gambut yang melampaui ambang -0,4 m dan verifikasi kesiapan sumber air serta pompa portabel.',
  },
  Tinggi: {
    key: 'Tinggi',
    range: '51 – 75',
    color: '#C2410C',
    bgClass: 'bg-orange-50 text-orange-800 border-orange-200',
    dotColor: '#C2410C',
    action:
      'Aktifkan siaga patroli terpadu, perketat larangan pembukaan lahan dengan api, dan tempatkan peralatan pemadaman di zona kering prioritas.',
  },
  Ekstrem: {
    key: 'Ekstrem',
    range: '76 – 100',
    color: '#B91C1C',
    bgClass: 'bg-red-50 text-red-800 border-red-200',
    dotColor: '#B91C1C',
    action:
      'Status darurat siaga kebakaran: kerahkan regu pemadam ke titik rawan, lakukan pembasahan gambut prioritas, dan segera koordinasikan laporan ke posko BPBD/Manggala Agni.',
  },
};

export const RISK_RULE_TABLE = [
  {
    factor: 'Muka Air Tanah (WT)',
    maxPoints: 60,
    basis: 'Berbasis ambang regulasi PP No. 57 Tahun 2016 (-0,40 m)',
    tiers: [
      { condition: 'WT >= -0,40 m (Patuh regulasi)', points: 0 },
      { condition: '-0,60 m <= WT < -0,40 m', points: 20 },
      { condition: '-0,80 m <= WT < -0,60 m', points: 35 },
      { condition: '-1,00 m <= WT < -0,80 m', points: 50 },
      { condition: 'WT < -1,00 m (Kering sangat dalam)', points: 60 },
    ],
  },
  {
    factor: 'Kelembapan Tanah (SM)',
    maxPoints: 25,
    basis: 'Kadar air lapisan permukaan gambut',
    tiers: [
      { condition: 'SM >= 55%', points: 0 },
      { condition: '45% <= SM < 55%', points: 10 },
      { condition: '30% <= SM < 45%', points: 18 },
      { condition: 'SM < 30%', points: 25 },
    ],
  },
  {
    factor: 'Curah Hujan (Rf)',
    maxPoints: 15,
    basis: 'Keberadaan hujan pembasah harian',
    tiers: [
      { condition: 'Rf > 0,02', points: 0 },
      { condition: '0 < Rf <= 0,02', points: 7 },
      { condition: 'Rf = 0 (Tanpa hujan)', points: 15 },
    ],
  },
];

/**
 * Klasifikasi Risiko Transparan (W5) — Skor 0 s.d. 100
 */
export function classifyPeatRisk(wt, sm, rf) {
  let wtPts = 0;
  if (wt === null || !Number.isFinite(wt)) {
    wtPts = 0;
  } else if (wt >= -0.4) {
    wtPts = 0;
  } else if (wt >= -0.6) {
    wtPts = 20;
  } else if (wt >= -0.8) {
    wtPts = 35;
  } else if (wt >= -1.0) {
    wtPts = 50;
  } else {
    wtPts = 60;
  }

  let smPts = 0;
  if (sm !== null && Number.isFinite(sm)) {
    if (sm >= 55) smPts = 0;
    else if (sm >= 45) smPts = 10;
    else if (sm >= 30) smPts = 18;
    else smPts = 25;
  }

  let rfPts = 0;
  if (rf !== null && Number.isFinite(rf)) {
    if (rf > 0.02) rfPts = 0;
    else if (rf > 0) rfPts = 7;
    else rfPts = 15;
  }

  const score = wtPts + smPts + rfPts;
  let level = 'Rendah';
  if (score <= 25) level = 'Rendah';
  else if (score <= 50) level = 'Sedang';
  else if (score <= 75) level = 'Tinggi';
  else level = 'Ekstrem';

  return {
    score,
    level,
    meta: RISK_CLASSES[level],
    breakdown: { wtPts, smPts, rfPts },
    belowThreshold: wt !== null && wt < -0.4,
  };
}

export function summarizeRiskSeries(wtSeries, smSeries, rfSeries) {
  const counts = { Rendah: 0, Sedang: 0, Tinggi: 0, Ekstrem: 0 };
  let belowThresholdDays = 0;
  const daily = [];

  for (let i = 0; i < wtSeries.length; i++) {
    const res = classifyPeatRisk(wtSeries[i], smSeries[i], rfSeries[i]);
    counts[res.level]++;
    if (res.belowThreshold) belowThresholdDays++;
    daily.push(res);
  }

  return {
    counts,
    totalDays: wtSeries.length,
    belowThresholdDays,
    belowThresholdPct: wtSeries.length ? (belowThresholdDays / wtSeries.length) * 100 : 0,
    daily,
  };
}
