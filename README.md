# Analisis Kompleksitas Algoritma: Binary Search Iteratif vs Rekursif pada *Hotel Booking Demand*

Implementasi, audit pembersihan data, serta evaluasi empiris efisiensi waktu dan kompleksitas ruang algoritma **Binary Search Iteratif** dan **Rekursif** pada dataset reservasi hotel historis.

**Live Web App (Vercel):** [https://hotel-booking-binary-search.vercel.app/](https://hotel-booking-binary-search.vercel.app/)

Aplikasi web interaktif menyediakan tiga menu utama untuk audiens umum maupun kebutuhan analisis:
1. **Simulasi** — Perbandingan langkah *Linear Search* vs *Binary Search* (mode Iteratif dan Rekursif lengkap dengan visualisasi *Call Stack*).
2. **Data Hotel** — Pencarian langsung dan *trace* langkah demi langkah (`lower_bound`, `upper_bound`, dan *exact match*) pada **86.637 baris** data bersih reservasi hotel lengkap dengan cuplikan data nyata (`LOW`, `MID`, `HIGH`), filter hasil, dan ekspor CSV.
3. **Uji Kecepatan & Analisis** — Grafik benchmark Python (`time.perf_counter_ns`), kurva kecocokan $O(\log n)$, perbandingan memori `tracemalloc`, serta ringkasan cleaning dan pola data.

---

## 1. Deskripsi Masalah & Sumber Dataset

Dataset [**Hotel Booking Demand**](https://www.kaggle.com/datasets/jessemostipak/hotel-booking-demand) (`hotel_bookings.csv`) berisi **119.390 baris** dan **32 kolom** catatan reservasi *Resort Hotel* dan *City Hotel* (periode kedatangan `2015-07-01` s.d. `2017-08-31`).

Dalam operasional analisis perhotelan, pencarian daftar booking pada **tanggal kedatangan tertentu**, **rentang tanggal**, maupun **rentang *lead time*** akan memakan waktu linear $O(n)$ apabila dilakukan dengan pemindaian berurutan (*Linear Search*). Dengan melakukan pra-pemrosesan pengurutan data terlebih dahulu ($O(n \log n)$), algoritma **Binary Search** dapat menemukan posisi data maupun batas rentang (`lower_bound` dan `upper_bound`) dalam waktu logaritmik **$O(\log n)$**.

Proyek ini membandingkan dua implementasi **Binary Search** secara teoretis dan empiris:
1. **Binary Search Iteratif**
2. **Binary Search Rekursif**

---

## 2. Audit Data, Cleaning Pipeline & Exploratory Data Analysis (EDA)

Sebelum diuji, data mentah melewati **6 tahap pembersihan terukur** untuk menghilangkan nilai kosong, anomali domain, dan duplikasi eksak:

| Tahap Cleaning | Sisa Baris | Baris Dihapus | Retensi (%) |
| :--- | ---: | ---: | ---: |
| 0. Data Mentah Awal | 119.390 | 0 | 100,00% |
| 1. Drop kunci tanggal / `lead_time` kosong | 119.390 | 0 | 100,00% |
| 2. Hapus anomali tamu nol (`total_guests == 0`) | 119.210 | 180 | 99,85% |
| 3. Hapus anomali durasi menginap nol (`total_nights <= 0`) | 118.565 | 645 | 99,31% |
| 4. Hapus anomali tarif (`adr < 0` atau `adr > 5000`) | 118.563 | 2 | 99,31% |
| 5. Hapus anomali `lead_time < 0` | 118.563 | 0 | 99,31% |
| 6. Hapus baris duplikat eksak | **86.637** | **31.926** | **72,57%** |

**Penanganan Missing Values & Rekayasa Fitur:**
- Kolom dengan nilai hilang pada data mentah: `company` (`112.593` / `94,31%`), `agent` (`16.340` / `13,69%`), `country` (`488` / `0,41%`), dan `children` (`4` / `0,003%`). Nilai `children`, `agent`, `company` diimputasi dengan `0` (disertai indikator `is_via_agent`), dan `country` diisi `'Unknown'`.
- Fitur tambahan yang dibentuk: `arrival_date` (`YYYY-MM-DD`), `arrival_date_int` (`YYYYMMDD` bertipe integer untuk perbandingan cepat), `total_guests`, `total_nights`, dan `est_revenue` (`adr × total_nights`).
- **Waktu Pra-pemrosesan Sorting (`mergesort`):** `59,00 ms` untuk `arrival_date_int` dan `57,14 ms` untuk `lead_time`.

![Audit Data Cleaning dan EDA](assets/grafik_0_eda_dan_cleaning.png)

**Temuan Utama EDA:**
- **Pola Musiman Kedatangan:** Volume reservasi menunjukkan pola musiman yang jelas—meningkat pada pertengahan tahun (sekitar Juli–Agustus 2016 dan Mei–Agustus 2017 di atas 4.000 booking/bulan) dan menurun pada musim dingin (November–Januari).
- **Distribusi *Lead Time* (`0–709` hari):** Sebagian besar pemesanan memiliki *lead time* pendek (0–60 hari), dan tingkat pembatalan (*Canceled = 1*) relatif lebih dominan pada pemesanan berjarak waktu jauh sebelum hari kedatangan.

---

## 3. Analisis Kompleksitas Teoretis

| Aspek | Binary Search Iteratif | Binary Search Rekursif |
| :--- | :--- | :--- |
| **Mekanisme** | Loop `while low <= high` memperbarui batas indeks secara langsung | Pemanggilan fungsi berulang untuk sub-array berukuran $\lfloor n/2 \rfloor$ |
| **Relasi Rekurensi** | Maksimal $\lfloor \log_2 n \rfloor + 1$ iterasi | $T(n) = T(n/2) + c \implies \Theta(\log n)$ (*Master Theorem*: $a=1, b=2, d=0$) |
| **Best Case** | $\Omega(1)$ (target tepat di indeks `mid` pertama) | $\Omega(1)$ (target ditemukan di pemanggilan ke-1) |
| **Average & Worst Case** | $\Theta(\log n)$ & $O(\log n)$ | $\Theta(\log n)$ & $O(\log n)$ |
| **Space Complexity** | **$O(1)$** (hanya variabel `low`, `high`, `mid`) | **$O(\log n)$** (*call stack frame* setiap rekursi) |
| **Range Search** | `lower_bound` + `upper_bound` dalam $O(\log n)$ | `lower_bound_rekursif` + `upper_bound_rekursif` dalam $O(\log n)$ |

---

## 4. Uji Kueri Operasional (Studi Kasus Nyata)

Hasil pengujian pada **86.637 baris** data bersih (diverifikasi hasil Iteratif dan Rekursif 100% identik):
1. **Pencarian Tanggal Tunggal (`2016-07-15`):** Ditemukan **`119` booking**, rata-rata ADR **`142,17`**, tingkat pembatalan **`26,1%`**.
2. **Pencarian Rentang Tanggal (`2016-07-01` s.d. `2016-07-07`):** Ditemukan **`848` booking**, estimasi total pendapatan **`432.869,41`**.
3. **Pencarian Rentang *Lead Time* (`30` s.d. `60` hari):** Ditemukan **`13.815` booking**, rata-rata ADR **`111,52`**.

---

## 5. Hasil Eksperimen & Analisis Perbandingan Empiris

Pengukuran dilakukan pada **12 titik ukuran input** ($n = 1$ hingga penuh $n = 86.637$) menggunakan `time.perf_counter_ns()` (**15 batch × 300 repetisi**, diambil **Median** dan **IQR $Q_{25}\text{--}Q_{75}$**), penghitung jumlah perbandingan, pengukuran memori puncak `tracemalloc`, serta perbandingan terhadap *baseline* **Linear Search ($O(n)$)**.

### A. Grafik Perbandingan *Best, Average, Worst (IQR), & Range Search*
![Best Case, Worst Case IQR, Average Case, dan Range Search](assets/grafik_1_best_worst_range_iqr.png)

### B. Verifikasi Kurva $O(\log n)$, *Speedup* vs $O(n)$, & Memori Puncak
![Verifikasi Empiris O(log n), Speedup vs Linear Search, dan Peak Memory](assets/grafik_2_fit_speedup_memori.png)

### C. Tabel Hasil Benchmark (Kunci: `arrival_date_int`)

| $n$ | Perbandingan (Iter = Rec) | Best Iter (ns) | Best Rec (ns) | Worst Iter (ns) | Worst Rec (ns) | Linear Search (ns) | Speedup vs Linear | Mem Iter (B) | Mem Rec (B) |
| ---: | :---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 1 | 236,8 | 213,9 | 299,4 | 302,5 | 363,8 | 1,22× | 88 | 88 |
| 10 | 3 | 231,6 | 212,8 | 600,0 | 654,0 | 317,2 | 0,53× | 88 | 88 |
| 50 | 5 | 231,5 | 212,6 | 924,8 | 1.071,9 | 321,9 | 0,35× | 88 | 88 |
| 100 | 6 | 231,9 | 211,9 | 1.125,6 | 1.291,5 | 3.921,6 | 3,48× | 88 | 88 |
| 500 | 8 | 283,8 | 235,9 | 1.491,7 | 1.629,8 | 34.598,8 | 23,19× | 104 | 104 |
| 1.000 | 9 | 291,3 | 246,6 | 1.820,9 | 3.095,2 | 141.347,6 | 77,62× | 136 | 168 |
| 5.000 | 12 | 607,1 | 526,7 | 3.252,6 | 4.284,1 | 811.317,1 | 249,44× | 168 | 360 |
| 10.000 | 13 | 536,8 | 475,5 | 3.563,4 | 5.192,3 | 1.677.460,6 | 470,74× | 168 | 424 |
| 25.000 | 14 | 637,7 | 533,2 | 4.386,2 | 5.625,8 | 4.317.763,2 | 984,40× | 168 | 488 |
| 50.000 | 15 | 629,5 | 525,2 | 4.364,6 | 5.903,8 | 8.285.844,0 | 1.898,43× | 168 | 552 |
| 80.000 | 16 | 587,9 | 494,1 | 4.465,5 | 6.685,6 | 6.901.836,9 | 1.545,60× | 168 | 616 |
| 86.637 | 16 | 312,7 | 252,0 | 2.905,9 | 3.362,6 | 7.446.203,2 | **2.562,40×** | **168** | **616** |

### D. Pembahasan Hasil Analisis
1. **Jumlah Langkah Perbandingan Identik:** Pada setiap ukuran $n$, baik Iteratif maupun Rekursif selalu melakukan jumlah perbandingan yang persis sama ($1$ langkah pada $n=1$ hingga **$16$ langkah** pada $n=86.637$, sesuai batas teoritis $\lfloor \log_2 n \rfloor + 1$). Ini membuktikan perbedaan kecepatan di antara keduanya bukan berasal dari jumlah iterasi/algoritma yang berbeda, melainkan dari cara eksekusinya.
2. **Iteratif Lebih Cepat di *Worst Case* & *Range Search*:** Pada *Best Case*, kurva cenderung datar di sekitar $0{,}2\text{--}0{,}6\ \mu\text{s}$ ($\Omega(1)$). Pada *Worst Case* ($n = 86.637$), **Iteratif (`2,91 µs`)** konsisten lebih cepat daripada **Rekursif (`3,36 µs`)** (begitu pula pada $n = 80.000$: `4,47 µs` vs `6,69 µs`). Penyebab utamanya adalah **overhead pemanggilan fungsi rekursif** (alokasi *stack frame*, pengoperan argumen `low, high`, dan *return* berulang) pada tiap langkah. *(Pada ukuran data sangat kecil seperti $n \le 50$, Linear Search tampak kompetitif karena bebas aritmetika indeks `mid`).*
3. **Pertumbuhan Logaritmik ($O(\log n)$) vs Linear ($O(n)$):** Ketika $n$ bertambah hampir $90\times$ dari `1.000` ke `86.637`, waktu Linear Search melonjak lebih dari $52\times$ (dari `141,3 µs` menjadi `7.446,2 µs` = `7,45 ms`), sedangkan Binary Search Iteratif hanya bertambah dari `1,82 µs` menjadi `2,91 µs` (`4,47 µs` di `80.000`) — menghasilkan percepatan hingga **`2.562,40×`** pada skala data penuh. Pencocokan regresi terhadap $\log_2(n)$ menghasilkan tren logaritmik dengan slope `0,267 µs/bit` (**$R^2 = 0,8592$ Iteratif**) dan `0,374 µs/bit` (**$R^2 = 0,8117$ Rekursif**).
4. **Bukti Empiris *Space Complexity* (`tracemalloc`):** Konsumsi memori puncak **Iteratif berhenti datar pada `168 bytes`** mulai $n = 5.000$ hingga $n = 86.637$ (**$O(1)$ konstan**), sedangkan **Rekursif terus naik** seiring bertambahnya kedalaman rekursi dari `88 bytes` hingga **`616 bytes`** pada $n = 86.637$ (**$O(\log n)$**).

---

## 6. Struktur Proyek & Cara Menjalankan

```text
hotel-booking-binary-search/
├── web/                                      # Aplikasi web edukasi & analisis Next.js + Tailwind (Vercel)
│   ├── src/
│   ├── public/data/                          # analysis.json & bookings_date.json (hasil ekspor Python)
│   └── package.json
├── scripts/
│   └── export_web_data.py                    # Mengekspor benchmark Python & data bersih ke web/public/data/
├── app.py                                    # Aplikasi web interaktif Streamlit (4 tab)
├── Tubes_AKA_BinarySearch_HotelBooking.ipynb # Notebook lengkap (Audit, EDA, Benchmark, Grafik)
├── hotel_bookings.csv                        # Dataset Kaggle Hotel Booking Demand (119.390 baris)
├── assets/                                   # Grafik hasil analisis untuk dokumentasi
│   ├── grafik_0_eda_dan_cleaning.png
│   ├── grafik_1_best_worst_range_iqr.png
│   └── grafik_2_fit_speedup_memori.png
├── requirements.txt
└── README.md
```

### Aplikasi Web & Menjalankan Lokal

- **Live Deployment (Vercel):** [https://hotel-booking-binary-search.vercel.app/](https://hotel-booking-binary-search.vercel.app/)

#### Menjalankan Web Next.js Secara Lokal
```bash
cd web
npm install
npm run dev
```
Untuk deploy ke **Vercel**, hubungkan repository **`Ayuve/hotel-booking-binary-search`** lalu atur **Root Directory** ke **`web`**.

### Menjalankan Aplikasi Streamlit (Opsional)
```bash
pip install -r requirements.txt
streamlit run app.py
```

### Deploy ke Streamlit Community Cloud
Buka [share.streamlit.io](https://share.streamlit.io), hubungkan repository **`Ayuve/hotel-booking-binary-search`** (branch `main`), dan atur **Main file path** ke **`app.py`**.
