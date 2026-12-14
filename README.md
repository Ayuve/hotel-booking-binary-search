# Analisis Kompleksitas Algoritma: Binary Search Iteratif vs Rekursif (*Hotel Booking Demand*)

Aplikasi web interaktif berbasis **Streamlit** dalam **1 file Python (`app.py`)** untuk membandingkan efisiensi algoritma **Binary Search Iteratif** dan **Binary Search Rekursif** pada dataset *Hotel Booking Demand* (Kaggle).

**Anggota Kelompok:**
- Eky Ayu Veriska
- Duta Sekar Alim
- Dini Fajrina Uyun Nurjanainah

## Cara Menjalankan di Lokal
1. Salin file `hotel_bookings.csv` dari Kaggle ke folder ini (opsional — bisa juga diunggah langsung lewat sidebar di aplikasi).
2. Pasang dependensi dan jalankan:
```bash
pip install -r requirements.txt
streamlit run app.py
```

## Cara Deploy ke Streamlit Community Cloud
1. Buat repository GitHub publik berisi **`app.py`**, **`requirements.txt`**, **`README.md`**, serta **`hotel_bookings.csv`** (±16 MB, aman di bawah batas 100 MB GitHub agar web langsung bisa dipakai tanpa unggah manual).
2. Buka [share.streamlit.io](https://share.streamlit.io), pilih repository tersebut, dan atur **Main file path** ke `app.py`.
