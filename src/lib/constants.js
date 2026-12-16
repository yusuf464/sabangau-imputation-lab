export const VARIABLES = {
  waterTable: {
    key: 'waterTable',
    csvHeaders: ['Water Table', 'water_table', 'WT', 'wt'],
    label: 'Muka Air Tanah',
    shortLabel: 'WT',
    unit: 'm',
    decimals: 4,
    clampMin: null,
    threshold: -0.4,
    thresholdLabel: 'Ambang Kritis PP 57/2016 (-0,40 m)',
    description: 'Kedalaman muka air tanah gambut terhadap permukaan (meter). Nilai lebih negatif menandakan gambut semakin kering.',
  },
  soilMoisture: {
    key: 'soilMoisture',
    csvHeaders: ['Soil Moisture', 'soil_moisture', 'SM', 'sm'],
    label: 'Kelembapan Tanah',
    shortLabel: 'SM',
    unit: '%',
    decimals: 2,
    clampMin: 0,
    threshold: null,
    description: 'Persentase kadar air pada lapisan permukaan gambut.',
  },
  temperature: {
    key: 'temperature',
    csvHeaders: ['Temperature', 'temperature', 'Temp', 'temp'],
    label: 'Suhu Permukaan',
    shortLabel: 'Temp',
    unit: '°C',
    decimals: 2,
    clampMin: null,
    threshold: null,
    description: 'Suhu permukaan harian di lokasi sensor lahan gambut (°C).',
  },
  rainfall: {
    key: 'rainfall',
    csvHeaders: ['Rainfall', 'rainfall', 'Rf', 'rf'],
    label: 'Curah Hujan',
    shortLabel: 'Rf',
    unit: 'mm',
    decimals: 4,
    clampMin: 0,
    threshold: null,
    description: 'Intensitas curah hujan harian tercatat pada stasiun pengamatan (dibatasi non-negatif >= 0).',
  },
};

export const VARIABLE_LIST = Object.values(VARIABLES);

export const IMPUTATION_METHODS = {
  linear: {
    key: 'linear',
    name: 'Interpolasi Linier',
    shortName: 'Linier',
    color: '#0F766E',
    required: true,
    summary: 'Menghubungkan titik valid sebelum dan sesudah celah secara garis lurus proporsional terhadap waktu.',
  },
  spline: {
    key: 'spline',
    name: 'Natural Cubic Spline',
    shortName: 'Cubic Spline',
    color: '#B45309',
    required: false,
    summary: 'Polinomial kubik berkesinambungan (C2) yang menyelesaikan sistem tridiagonal untuk kurva halus.',
  },
  knn: {
    key: 'knn',
    name: 'Weighted Temporal k-NN',
    shortName: 'k-NN Temporal',
    color: '#1D4ED8',
    required: false,
    summary: 'Rata-rata berbobot invers jarak waktu (1/d) dari k pengamatan valid terdekat.',
  },
  movingAvg: {
    key: 'movingAvg',
    name: 'Centered Moving Average',
    shortName: 'Moving Avg',
    color: '#7E22CE',
    required: false,
    summary: 'Rata-rata nilai valid dalam jendela simetris [t - r, t + r] di sekitar celah data.',
  },
};

export const METHOD_LIST = Object.values(IMPUTATION_METHODS);
