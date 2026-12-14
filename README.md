# Analisis Kompleksitas Algoritma: Binary Search Iteratif vs Rekursif pada *Hotel Booking Demand*

Proyek Tugas Besar Mata Kuliah **Analisis Kompleksitas Algoritma** — Program Studi S-1 Sains Data, Fakultas Informatika, Universitas Telkom.

**Anggota Kelompok:**
- **Eky Ayu Veriska**
- **Duta Sekar Alim**
- **Dini Fajrina Uyun Nurjanainah**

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
- **Waktu Pra-pemrosesan Sorting (`mergesort`):** `121,40 ms` untuk `arrival_date_int` dan `144,08 ms` untuk `lead_time`.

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

| $n$ | Perbandingan (Iter = Rec) | Best Iter (ns) | Best Rec (ns) | Worst Iter (ns) | Worst Rec (ns) | Range Iter (ns) | Range Rec (ns) | Linear Search (ns) | Speedup vs Linear | Mem Iter (B) | Mem Rec (B) |
| ---: | :---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 1 | 426,0 | 194,3 | 246,3 | 262,0 | 441,0 | 510,0 | 286,7 | 1,16× | 80 | 80 |
| 10 | 3 | 190,3 | 182,7 | 433,7 | 542,3 | 1.309,0 | 1.715,3 | 460,0 | 1,06× | 80 | 80 |
| 50 | 5 | 272,3 | 247,0 | 836,3 | 1.025,3 | 1.758,0 | 2.271,3 | 520,0 | 0,62× | 80 | 80 |
| 100 | 6 | 286,0 | 274,0 | 1.191,7 | 1.491,7 | 2.109,7 | 2.181,3 | 4.766,7 | 4,00× | 80 | 80 |
| 500 | 8 | 366,0 | 314,3 | 1.350,3 | 1.643,7 | 2.856,7 | 3.705,7 | 37.473,3 | 27,75× | 96 | 96 |
| 1.000 | 9 | 375,3 | 328,7 | 1.495,7 | 2.455,3 | 3.153,0 | 3.551,0 | 97.773,3 | 65,37× | 128 | 160 |
| 5.000 | 12 | 361,7 | 349,0 | 2.048,0 | 2.204,7 | 4.541,3 | 6.337,0 | 915.753,3 | 447,15× | 160 | 352 |
| 10.000 | 13 | 389,3 | 443,7 | 3.721,3 | 5.495,7 | 6.571,7 | 7.012,0 | 1.503.826,7 | 404,11× | 160 | 416 |
| 25.000 | 14 | 481,0 | 446,7 | 3.122,0 | 3.806,7 | 7.554,0 | 8.202,7 | 3.451.440,0 | 1.105,52× | 160 | 480 |
| 50.000 | 15 | 281,7 | 246,0 | 2.121,0 | 3.204,7 | 5.757,3 | 5.807,7 | 6.776.093,3 | 3.194,76× | 160 | 544 |
| 80.000 | 16 | 558,0 | 245,0 | 2.307,3 | 3.266,0 | 6.426,3 | 8.693,0 | 12.111.880,0 | 5.249,30× | 160 | 608 |
| 86.637 | 16 | 419,3 | 358,0 | 3.261,0 | 4.491,3 | 6.903,3 | 10.082,0 | 12.249.000,0 | **3.756,21×** | **160** | **608** |

### D. Pembahasan Hasil Analisis
1. **Jumlah Langkah Perbandingan Identik:** Pada setiap ukuran $n$, baik Iteratif maupun Rekursif selalu melakukan jumlah perbandingan yang persis sama ($1$ langkah pada $n=1$ hingga **$16$ langkah** pada $n=86.637$, sesuai batas teoritis $\lfloor \log_2 n \rfloor + 1$). Ini membuktikan perbedaan kecepatan di antara keduanya bukan berasal dari jumlah iterasi/algoritma yang berbeda, melainkan dari cara eksekusinya.
2. **Iteratif Lebih Cepat di *Worst Case* & *Range Search*:** Pada *Best Case*, kurva cenderung datar di sekitar $0{,}2\text{--}0{,}5\ \mu\text{s}$ ($\Omega(1)$). Pada *Worst Case* ($n = 86.637$), **Iteratif (`3,26 µs`)** lebih cepat daripada **Rekursif (`4,49 µs`)**, dan pada *Range Search* Iteratif (`6,90 µs`) unggul atas Rekursif (`10,08 µs`). Penyebab utamanya adalah **overhead pemanggilan fungsi rekursif** (alokasi *stack frame*, pengoperan argumen `low, high`, dan *return* berulang) pada tiap langkah. *(Pada ukuran data sangat kecil seperti $n \le 50$, Linear Search terkadang tampak kompetitif karena bebas aritmetika indeks `mid`, dan fluktuasi kecil di $n = 10.000$ berasal dari variasi cache CPU/penjadwalan OS pada skala mikrodetik).*
3. **Pertumbuhan Logaritmik ($O(\log n)$) vs Linear ($O(n)$):** Ketika $n$ bertambah hampir $90\times$ dari `1.000` ke `86.637`, waktu Linear Search melonjak lebih dari $125\times$ (dari `97,8 µs` menjadi `12.249 µs` = `12,25 ms`), sedangkan Binary Search Iteratif hanya bertambah dari `1,50 µs` menjadi `3,26 µs` — menghasilkan percepatan hingga **`3.756×`–`5.249×`** pada skala data penuh. Pencocokan regresi terhadap $\log_2(n)$ menghasilkan tren logaritmik dengan slope `0,181 µs/bit` ($R^2 = 0,7635$ Iteratif) dan `0,256 µs/bit` ($R^2 = 0,7409$ Rekursif).
4. **Bukti Empiris *Space Complexity* (`tracemalloc`):** Konsumsi memori puncak **Iteratif berhenti datar pada `160 bytes`** mulai $n = 5.000$ hingga $n = 86.637$ (**$O(1)$ konstan**), sedangkan **Rekursif terus naik** seiring bertambahnya kedalaman rekursi dari `80 bytes` hingga **`608 bytes`** pada $n = 86.637$ (**$O(\log n)$**).

---

## 6. Struktur Proyek & Cara Menjalankan

```text
hotel-booking-binary-search/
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

### Menjalankan Aplikasi Web (Lokal)
```bash
pip install -r requirements.txt
streamlit run app.py
```

### Deploy ke Streamlit Community Cloud
Buka [share.streamlit.io](https://share.streamlit.io), hubungkan repository **`Ayuve/hotel-booking-binary-search`** (branch `main`), dan atur **Main file path** ke **`app.py`**.
