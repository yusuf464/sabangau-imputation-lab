# Sabangau Imputation Lab — Sistem Informasi Peringatan Dini Kebakaran Lahan Gambut

Proyek UAS Mata Kuliah **Sistem Informasi Kehutanan**  
Program Studi Teknologi Rekayasa Perangkat Lunak, Politeknik Pertanian Negeri Samarinda  
**Konsep Tampilan (NIM Digit Terakhir `4`):** *Lab Perbandingan Imputasi* (Pengguna Sasaran: Analis Data)

- **Live Demo (Vercel):** `https://<isi-url-vercel-anda>.vercel.app` *(ganti setelah deploy ke Vercel)*
- **Repositori GitHub:** `https://github.com/<username>/sabangau-imputation-lab`

---

## Fitur Utama

- **W1 — Data & Grafik Deret Waktu:** Memuat 192 pengamatan harian lahan gambut Sabangau (`public/data/sabangau_sample.csv`), menandai celah data hilang secara visual (Hari 114–116 pada WT/SM/Rf dan Hari 145 pada Temp), serta menampilkan garis ambang kritis `-0,40 m` (PP No. 57 Tahun 2016).
- **W2 — Imputasi Multi-Metode (100% Pure JS):** Interpolasi Linier *(wajib)*, Natural Cubic Spline (Algoritma Thomas), Weighted Temporal k-NN (`k` dapat diatur), dan Centered Moving Average (`±r` dapat diatur), lengkap dengan tombol **Zoom ke Area Gap**.
- **W3 — Evaluasi Masking Acak 10%:** Masking deterministik ber-seed (*Mulberry32*, default `seed = 42`), perhitungan RMSE, MAE, dan MAPE (dengan perlindungan pembagian nol untuk curah hujan), grafik perbandingan RMSE & scatter Aktual vs Prediksi, serta **Rekomendasi Metode Terbaik Otomatis**.
- **W4 — Proyeksi Sederhana (`h = 4`):** Proyeksi Muka Air Tanah untuk Hari 193–196 menggunakan Regresi Linier Lokal (OLS pada `N` hari terakhir) dengan pembanding *Holt's Linear Exponential Smoothing*.
- **W5 — Klasifikasi Risiko Transparan:** Empat kelas risiko (`Rendah`, `Sedang`, `Tinggi`, `Ekstrem`) berbasis skor komposit 0–100 yang berakar pada ambang `-0,40 m` PP No. 57/2016 + kelembapan tanah + curah hujan, lengkap dengan rekomendasi tindakan lapangan per kelas.
- **W6 — Halaman Metodologi & Keterbatasan:** Menjelaskan sumber data, algoritma, asumsi, sitasi baseline `peatfr` dan modul Syam'ani (2025), serta penyangkalan bahwa aplikasi bukan alat peringatan dini resmi.
- **Fitur Bonus:** Unggah CSV kustom secara lokal di browser dan ekspor hasil imputasi (`sabangau_imputed_results.csv`) maupun laporan evaluasi (`imputation_evaluation_report.csv`).

---

## Cara Menjalankan di Lokal (VS Code)

Pastikan **Node.js (v18 atau lebih baru)** sudah terpasang.

```bash
# 1. Masuk ke folder proyek
cd sabangau-imputation-lab

# 2. Instal dependensi
npm install

# 3. Jalankan server pengembangan lokal
npm run dev
```

Buka URL lokal yang tampil di terminal (umumnya `http://localhost:5173`).

Untuk membuat build produksi statis:

```bash
npm run build
npm run preview
```

## Cara Deploy ke Vercel (Paket Hobby)

1. Push folder proyek ini ke repositori GitHub **publik**.
2. Masuk ke [vercel.com](https://vercel.com), pilih **Add New → Project**, lalu impor repositori GitHub tersebut.
3. Framework preset otomatis terdeteksi sebagai **Vite** (`Build Command: npm run build`, `Output Directory: dist`).
4. Klik **Deploy**. Uji URL hasil deploy di jendela *Incognito* untuk memastikan dapat diakses publik tanpa login Vercel.

---

## Tangkapan Layar

> Simpan tangkapan layar tampilan desktop & mobile Anda ke folder `docs/screenshots/`, lalu tautkan di sini sebelum pengumpulan:
> - `docs/screenshots/lab-imputasi-desktop.png`
> - `docs/screenshots/proyeksi-risiko-desktop.png`
> - `docs/screenshots/tampilan-mobile.png`

---

## Ringkasan Satu Halaman (Hasil Evaluasi, Aturan Risiko & Keterbatasan)

### 1. Metode Imputasi Terbaik (Masking Acak 10%, `seed = 42`, `k = 4`, `r = ±3`)

| Variabel | Jumlah Uji (`10%`) | Metode Terbaik (Auto) | RMSE Terbaik | MAPE Terbaik (`n>0`) | Perbandingan Metode Lain (RMSE) |
| :--- | :---: | :--- | :---: | :---: | :--- |
| **Water Table (m)** | 19 titik | **Natural Cubic Spline** | `0,0163 m` | `1,80%` (19/19) | Linier `0,0190`, k-NN `0,0231`, Moving Avg `0,0279` |
| **Soil Moisture (%)** | 19 titik | **Centered Moving Avg** | `1,6065 %` | `2,34%` (19/19) | k-NN `2,5338`, Linier `2,6843`, Spline `2,7691` |
| **Temperature (°C)** | 19 titik | **Centered Moving Avg** | `1,4330 °C` | `3,24%` (19/19) | k-NN `1,4624`, Linier `1,5976`, Spline `1,9854` |
| **Rainfall (mm)** | 19 titik | **Centered Moving Avg** | `0,0196 mm` | *Lihat catatan* | k-NN `0,0201`, Linier `0,0217`, Spline `0,0237` |

**Analisis Singkat:** Untuk variabel utama **Muka Air Tanah (Water Table)**, **Natural Cubic Spline** unggul dengan RMSE terendah (`0,0163 m`, lebih akurat `41,4%` dibanding Moving Average) karena dinamika muka air gambut berubah secara halus dan kontinu. Sebaliknya, pada kelembapan tanah, suhu, dan curah hujan yang memiliki fluktuasi harian lebih acak, **Centered Moving Average** menghasilkan RMSE terkecil. Pada curah hujan (138 hari bernilai `0`), MAPE pada 6 sampel hujan mikro (`<0,001`) membesar secara ekstrem (`>1000%`), sehingga **RMSE** digunakan sebagai penentu utama yang andal.

### 2. Aturan Klasifikasi Risiko (Skor Komposit 0–100)

- **Muka Air Tanah (maks. 60 poin — mengacu PP No. 57/2016 ambang `-0,40 m`):** `>= -0,40 m` (+0), `-0,60 s.d. -0,40 m` (+20), `-0,80 s.d. -0,60 m` (+35), `-1,00 s.d. -0,80 m` (+50), `< -1,00 m` (+60).
- **Kelembapan Tanah (maks. 25 poin):** `>= 55%` (+0), `45–55%` (+10), `30–45%` (+18), `< 30%` (+25).
- **Curah Hujan (maks. 15 poin):** `> 0,02` (+0), `0 < Rf <= 0,02` (+7), `Rf = 0` (+15).
- **Pemetaan Kelas:** **Rendah** (`0–25`), **Sedang** (`26–50`), **Tinggi** (`51–75`), **Ekstrem** (`76–100`). Pada 192 hari pengamatan Sabangau, seluruh pengamatan berada di bawah `-0,40 m` dengan distribusi: 4 hari Rendah, 59 hari Sedang, 76 hari Tinggi, dan 53 hari Ekstrem. Proyeksi `h = 4` (OLS 14 hari terakhir, laju `-0,00214 m/hari`) memperkirakan muka air berada di kisaran `-1,055 m` hingga `-1,061 m` (skor `77/100`, kelas **Ekstrem**).

### 3. Keterbatasan

1. Aplikasi ini adalah purwarupa akademik dan **bukan sistem peringatan dini kebakaran resmi** pengganti BMKG, BRGM, Manggala Agni, atau BPBD.
2. Imputasi bersifat univariat (belum memanfaatkan korelasi lintas sensor seperti lonjakan muka air akibat hujan) dan proyeksi OLS `h = 4` belum menyertakan prakiraan cuaca eksternal.
3. Klasifikasi risiko 4 hari proyeksi mengasumsikan kelembapan tanah dan curah hujan mengikuti rata-rata 3 hari terakhir secara konservatif.

---

## Daftar Sumber & Pustaka

- Mahdiyasa, A. W., et al. (2025). *Ecological Informatics*, doi:10.1016/j.ecoinf.2025.103532.
- Taufik, M., et al. (2022). *Agricultural and Forest Meteorology*.
- Baseline alur 3 tahap `peatfr`: `github.com/mellygsln/peatfr` (seluruh algoritma dan antarmuka ditulis mandiri).
- Syam'ani (2025). *Pemrosesan Citra Penginderaan Jauh Berbasis Python dan Google Earth Engine, Vol. 1: Fundamentals*. ULM Press (Bab II.E–F, III.D, III.H, III.J).
- Peraturan Pemerintah Republik Indonesia No. 57 Tahun 2016 tentang Perlindungan dan Pengelolaan Ekosistem Gambut.
- Pustaka Open-Source: React 18, Vite 5, Tailwind CSS 3, Chart.js 4, `react-chartjs-2`, `chartjs-plugin-annotation`, PapaParse, Lucide React.
