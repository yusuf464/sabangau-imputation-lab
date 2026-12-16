import React from 'react';
import { AlertTriangle } from 'lucide-react';

export default function MethodologyView() {
  return (
    <article className="space-y-4 max-w-4xl">
      {/* Disclaimer Resmi (Wajib W6) */}
      <div className="bg-red-50 border border-red-200 rounded-md p-4 flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 text-red-700 shrink-0 mt-0.5" strokeWidth={1.75} />
        <div className="text-xs sm:text-sm text-red-900 leading-relaxed">
          <p className="font-semibold">
            Pernyataan Penyangkalan (Bukan Alat Peringatan Dini Resmi)
          </p>
          <p className="mt-1">
            Aplikasi web <strong>Sabangau Imputation Lab</strong> dikembangkan murni untuk keperluan
            akademik, eksplorasi metode imputasi data sensor, dan pembelajaran pada mata kuliah
            Sistem Informasi Kehutanan (Program Studi Teknologi Rekayasa Perangkat Lunak, Politeknik
            Pertanian Negeri Samarinda). Aplikasi ini <strong>bukan alat peringatan dini resmi</strong>{' '}
            dan tidak boleh digunakan sebagai satu-satunya dasar pengambilan keputusan operasional
            penanggulangan kebakaran lahan. Keputusan darurat lapangan wajib mengacu pada informasi
            resmi BMKG, BRGM, Manggala Agni (KLHK), dan BPBD setempat.
          </p>
        </div>
      </div>

      {/* Konten Metodologi */}
      <div className="bg-surface border border-border rounded-md p-5 sm:p-6 space-y-5 text-sm leading-relaxed text-ink/90">
        <section className="space-y-2">
          <h2 className="text-base font-semibold text-ink">1. Sumber Data &amp; Karakteristik Dataset</h2>
          <p>
            Analisis pada aplikasi ini menggunakan dataset bersama berjumlah{' '}
            <strong>192 pengamatan harian</strong> dari stasiun pemantauan lahan gambut Sabangau,
            Kalimantan Tengah (<code className="font-mono text-xs bg-paper px-1 py-0.5 rounded border border-border">sabangau_sample.csv</code>).
            Dataset memuat empat variabel hidro-meteorologi: muka air tanah (<em>Water Table</em>,
            satuan meter), kelembapan tanah (<em>Soil Moisture</em>, persen), suhu permukaan
            (<em>Temperature</em>, °C), dan curah hujan (<em>Rainfall</em>). Pada dataset asli
            terdapat kekosongan data alami akibat terputusnya perekaman sensor, yakni 3 hari
            berturut-turut pada Hari 114–116 untuk muka air tanah, kelembapan tanah, dan curah
            hujan, serta 1 hari pada Hari 145 untuk suhu permukaan. Seluruh perhitungan dijalankan
            secara lokal di peramban (<em>client-side JavaScript</em>) tanpa server maupun basis
            data eksternal.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-semibold text-ink">2. Metode Imputasi &amp; Evaluasi Masking 10%</h2>
          <p>
            Sesuai konsep tampilan NIM digit terakhir <strong>4 (Lab Perbandingan Imputasi)</strong>,
            aplikasi mengimplementasikan empat metode imputasi deret waktu dari nol dalam JavaScript
            murni: (a) <strong>Interpolasi Linier</strong> (wajib) yang menghubungkan nilai valid
            sebelum dan sesudah celah secara proporsional terhadap waktu; (b) <strong>Natural Cubic
            Spline</strong> yang menyelesaikan sistem persamaan tridiagonal (Algoritma Thomas) untuk
            membentuk kurva polinomial kubik kontinu; (c) <strong>Weighted Temporal k-NN</strong>{' '}
            yang menghitung rata-rata berbobot invers jarak waktu (<span className="font-mono text-xs">1/d</span>)
            dari <em>k</em> tetangga valid terdekat; serta (d) <strong>Centered Moving Average</strong>{' '}
            berbasis rata-rata jendela simetris di sekitar titik hilang. Khusus variabel curah hujan
            dan kelembapan tanah, diterapkan batasan fisik non-negatif (<span className="font-mono text-xs">&gt;= 0</span>)
            agar overshoot spline tidak menghasilkan nilai hujan negatif.
          </p>
          <p>
            Untuk mengevaluasi kinerja setiap metode secara objektif, sistem menerapkan protokol
            masking acak sekitar <strong>10%</strong> dari titik valid interior menggunakan generator
            angka acak deterministik (<em>Mulberry32</em> ber-seed), mengimputasi ulang titik
            tersembunyi tersebut, lalu menghitung <strong>RMSE</strong> (<em>Root Mean Square Error</em>)
            dan <strong>MAPE</strong> (<em>Mean Absolute Percentage Error</em>). Metode dengan RMSE
            terkecil direkomendasikan otomatis sebagai metode terbaik. Pada variabel curah hujan yang
            didominasi nilai nol (138 dari 189 hari valid), perhitungan MAPE dibatasi hanya pada
            sampel uji aktual tak-nol (<span className="font-mono text-xs">|y| &gt; 0</span>) untuk
            mencegah pembagian dengan nol, sementara RMSE tetap menjadi metrik pemeringkatan utama.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-semibold text-ink">3. Proyeksi Sederhana (h = 4) &amp; Klasifikasi Risiko</h2>
          <p>
            Proyeksi muka air tanah empat hari ke depan (<span className="font-mono text-xs">h = 4</span>,
            Hari 193–196) menggunakan <strong>Regresi Linier Lokal (OLS)</strong> terhadap{' '}
            <em>N</em> pengamatan terakhir (default 14 hari, dapat diubah oleh analis) dengan
            pembanding <em>Holt&apos;s Linear Exponential Smoothing</em>. Metode ini dipilih sebagai
            pendekatan ringan yang langsung menggambarkan arah laju penurunan atau pemulihan muka
            air jangka pendek tanpa memerlukan pelatihan model mendalam seperti ARIMA, LSTM, atau GRU.
          </p>
          <p>
            Klasifikasi risiko kebakaran gambut dibagi menjadi empat kelas (<strong>Rendah, Sedang,
            Tinggi, Ekstrem</strong>) berbasis sistem skor komposit transparan 0–100 yang berakar
            pada ambang regulasi muka air tanah kritis <strong>-0,40 m</strong> sesuai Peraturan
            Pemerintah No. 57 Tahun 2016 tentang Perlindungan dan Pengelolaan Ekosistem Gambut,
            dipadukan dengan kelembapan tanah dan curah hujan. Penyesuaian interval berbasis konteks
            lahan basah ini mengikuti catatan pada modul kuliah bahwa ambang klasifikasi standar
            perlu dikalibrasi terhadap karakter ekosistem gambut.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-semibold text-ink">4. Asumsi &amp; Keterbatasan</h2>
          <ul className="list-disc pl-5 space-y-1 text-ink/85">
            <li>
              <strong>Asumsi Tren Lokal:</strong> Proyeksi OLS mengasumsikan laju perubahan muka air
              tanah 4 hari ke depan mengikuti kecenderungan linier <em>N</em> hari terakhir dan belum
              memasukkan prakiraan cuaca hujan (<em>numerical weather prediction</em>).
            </li>
            <li>
              <strong>Asumsi Risiko Proyeksi:</strong> Karena hanya muka air tanah yang diproyeksikan,
              status risiko Hari 193–196 menggunakan rata-rata kelembapan tanah dan curah hujan 3 hari
              terakhir sebagai asumsi konservatif.
            </li>
            <li>
              <strong>Imputasi Univariat:</strong> Keempat metode imputasi bekerja secara univariat
              pada deret waktu masing-masing sensor dan belum memanfaatkan korelasi silang antar
              variabel (misalnya respons langsung muka air tanah terhadap kejadian hujan besar).
            </li>
            <li>
              <strong>Cakupan Spasial:</strong> Data berasal dari satu seri pengamatan di Sabangau
              sehingga tidak merepresentasikan variasi spasial seluruh kesatuan hidrologis gambut
              (KHG) di Kalimantan.
            </li>
          </ul>
        </section>

        <section className="space-y-2 pt-2 border-t border-border">
          <h2 className="text-base font-semibold text-ink">5. Rujukan Keilmuan, Modul &amp; Pustaka</h2>
          <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm text-ink/85">
            <li>
              Mahdiyasa, A. W., et al. (2025). <em>Peat fire vulnerability modeling and peatfr
              framework</em>. Ecological Informatics, doi:10.1016/j.ecoinf.2025.103532.
            </li>
            <li>
              Taufik, M., et al. (2022). <em>Hydrological control of peat fire risk</em>.
              Agricultural and Forest Meteorology.
            </li>
            <li>
              Baseline konsep alur 3 tahap (imputasi, peramalan, indeks risiko): repositori{' '}
              <span className="font-mono text-xs">github.com/mellygsln/peatfr</span> (seluruh kode
              algoritma dan antarmuka pada aplikasi ini ditulis ulang secara mandiri tanpa menyalin
              kode dari <em>peatfr-web</em> maupun <em>pfrsim</em>).
            </li>
            <li>
              Syam&apos;ani (2025). <em>Pemrosesan Citra Penginderaan Jauh Berbasis Python dan Google
              Earth Engine, Vol. 1: Fundamentals</em>. ULM Press — Bab III.H (interpolasi deret waktu
              &amp; kecenderungan linier), Bab III.D (uji akurasi RMSE/MAPE &amp; penyesuaian kelas
              lahan basah), serta Bab II.E–F &amp; III.J (visualisasi data).
            </li>
            <li>
              Peraturan Pemerintah Republik Indonesia No. 57 Tahun 2016 tentang Perubahan atas PP No.
              71 Tahun 2014 mengenai Perlindungan dan Pengelolaan Ekosistem Gambut (ambang muka air
              tanah -0,4 m).
            </li>
            <li>
              Pustaka perangkat lunak sumber terbuka: React 18, Vite 5, Tailwind CSS 3, Chart.js 4,
              react-chartjs-2, chartjs-plugin-annotation, PapaParse, dan Lucide React.
            </li>
          </ul>
        </section>
      </div>
    </article>
  );
}
