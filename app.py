"""Aplikasi Web Streamlit Tugas Besar AKA: Binary Search Iteratif vs Rekursif pada Hotel Booking Demand."""

from __future__ import annotations

import datetime
from io import BytesIO
import os
import time
import tracemalloc
from typing import Callable, Dict, List, Optional, Tuple

import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
import streamlit as st

st.set_page_config(
    page_title="AKA: Binary Search Hotel Booking Demand",
    page_icon="🏨",
    layout="wide",
)

MONTH_MAP: Dict[str, int] = {
    "January": 1,
    "February": 2,
    "March": 3,
    "April": 4,
    "May": 5,
    "June": 6,
    "July": 7,
    "August": 8,
    "September": 9,
    "October": 10,
    "November": 11,
    "December": 12,
}


# ==============================================================================
# 1. DATA AUDITING, CLEANING & PREPROCESSING
# ==============================================================================


def audit_missing_values(df_raw: pd.DataFrame) -> pd.DataFrame:
    """Mengembalikan ringkasan kolom, tipe data, dan nilai hilang dari dataset mentah."""
    return pd.DataFrame(
        {
            "Tipe_Data": df_raw.dtypes.astype(str),
            "Missing_Count": df_raw.isna().sum(),
            "Missing_Pct": (df_raw.isna().mean() * 100).round(3),
            "Unique_Values": df_raw.nunique(dropna=True),
        }
    )


def clean_and_prepare(
    df_raw: pd.DataFrame,
) -> Tuple[pd.DataFrame, pd.DataFrame, pd.DataFrame, pd.DataFrame, Dict[str, float]]:
    """Membersihkan dataset Hotel Booking Demand dan mengurutkannya untuk Binary Search."""
    required_cols = {
        "arrival_date_year",
        "arrival_date_month",
        "arrival_date_day_of_month",
        "lead_time",
        "adr",
    }
    missing_req = required_cols - set(df_raw.columns)
    if missing_req:
        raise ValueError(
            f"Kolom wajib dataset tidak ditemukan: {', '.join(sorted(missing_req))}"
        )

    audit_log: List[Tuple[str, int, int]] = []
    df = df_raw.copy()
    raw_rows = len(df)
    audit_log.append(("0. Data Mentah Awal", raw_rows, 0))

    if "children" in df.columns:
        df["children"] = df["children"].fillna(0).astype(int)
    else:
        df["children"] = 0

    if "country" in df.columns:
        df["country"] = df["country"].fillna("Unknown")

    if "agent" in df.columns:
        df["is_via_agent"] = df["agent"].notna().astype(int)
        df["agent"] = df["agent"].fillna(0).astype(int)

    if "company" in df.columns:
        df["company"] = df["company"].fillna(0).astype(int)

    df["arrival_month_num"] = df["arrival_date_month"].map(MONTH_MAP)
    before = len(df)
    df = df.dropna(
        subset=["arrival_date_year", "arrival_month_num", "arrival_date_day_of_month", "lead_time"]
    ).copy()
    audit_log.append(("1. Drop kunci tanggal/lead_time kosong", len(df), before - len(df)))

    df["arrival_date_year"] = df["arrival_date_year"].astype(int)
    df["arrival_month_num"] = df["arrival_month_num"].astype(int)
    df["arrival_date_day_of_month"] = df["arrival_date_day_of_month"].astype(int)
    df["lead_time"] = df["lead_time"].astype(int)

    for col in ["adults", "babies", "stays_in_weekend_nights", "stays_in_week_nights"]:
        if col in df.columns:
            df[col] = df[col].fillna(0).astype(int)
        else:
            df[col] = 0 if col != "adults" else 1

    df["total_guests"] = df["adults"] + df["children"] + df["babies"]
    df["total_nights"] = df["stays_in_weekend_nights"] + df["stays_in_week_nights"]
    df["est_revenue"] = df["adr"] * df["total_nights"]
    df["arrival_date_int"] = (
        df["arrival_date_year"] * 10000
        + df["arrival_month_num"] * 100
        + df["arrival_date_day_of_month"]
    )
    df["arrival_date"] = (
        df["arrival_date_year"].astype(str)
        + "-"
        + df["arrival_month_num"].astype(str).str.zfill(2)
        + "-"
        + df["arrival_date_day_of_month"].astype(str).str.zfill(2)
    )

    before = len(df)
    df = df[df["total_guests"] > 0].copy()
    audit_log.append(("2. Hapus anomali total_guests == 0", len(df), before - len(df)))

    before = len(df)
    df = df[df["total_nights"] > 0].copy()
    audit_log.append(("3. Hapus anomali total_nights <= 0", len(df), before - len(df)))

    before = len(df)
    df = df[(df["adr"] >= 0) & (df["adr"] <= 5000)].copy()
    audit_log.append(("4. Hapus anomali adr (< 0 atau > 5000)", len(df), before - len(df)))

    before = len(df)
    df = df[df["lead_time"] >= 0].copy()
    audit_log.append(("5. Hapus anomali lead_time < 0", len(df), before - len(df)))

    before = len(df)
    df = df.drop_duplicates().reset_index(drop=True)
    audit_log.append(("6. Hapus baris duplikat eksak", len(df), before - len(df)))

    cleaning_report = pd.DataFrame(audit_log, columns=["Tahap_Cleaning", "Sisa_Baris", "Dihapus"])
    cleaning_report["Retensi_Pct"] = (
        cleaning_report["Sisa_Baris"] / max(raw_rows, 1) * 100
    ).round(2)

    t0 = time.perf_counter()
    df_by_date = df.sort_values("arrival_date_int", kind="mergesort").reset_index(drop=True)
    sort_date_ms = (time.perf_counter() - t0) * 1000.0

    t0 = time.perf_counter()
    df_by_lead = df.sort_values("lead_time", kind="mergesort").reset_index(drop=True)
    sort_lead_ms = (time.perf_counter() - t0) * 1000.0

    meta = {
        "raw_rows": float(raw_rows),
        "clean_rows": float(len(df)),
        "sort_date_ms": round(sort_date_ms, 2),
        "sort_lead_ms": round(sort_lead_ms, 2),
    }
    return df, df_by_date, df_by_lead, cleaning_report, meta


# ==============================================================================
# 2. BINARY SEARCH ITERATIF & REKURSIF (EXACT & RANGE BOUNDARIES)
# ==============================================================================


def binary_search_iteratif(arr: List[int], target: int) -> int:
    """Mencari satu indeks kemunculan target secara iteratif (Space O(1))."""
    low, high = 0, len(arr) - 1
    while low <= high:
        mid = (low + high) // 2
        val = arr[mid]
        if val == target:
            return mid
        if val < target:
            low = mid + 1
        else:
            high = mid - 1
    return -1


def binary_search_rekursif(arr: List[int], low: int, high: int, target: int) -> int:
    """Mencari satu indeks kemunculan target secara rekursif (Space O(log n))."""
    if low > high:
        return -1
    mid = (low + high) // 2
    val = arr[mid]
    if val == target:
        return mid
    if val < target:
        return binary_search_rekursif(arr, mid + 1, high, target)
    return binary_search_rekursif(arr, low, mid - 1, target)


def lower_bound_iteratif(arr: List[int], target: int) -> int:
    low, high = 0, len(arr)
    while low < high:
        mid = (low + high) // 2
        if arr[mid] < target:
            low = mid + 1
        else:
            high = mid
    return low


def upper_bound_iteratif(arr: List[int], target: int) -> int:
    low, high = 0, len(arr)
    while low < high:
        mid = (low + high) // 2
        if arr[mid] <= target:
            low = mid + 1
        else:
            high = mid
    return low


def lower_bound_rekursif(arr: List[int], low: int, high: int, target: int) -> int:
    if low >= high:
        return low
    mid = (low + high) // 2
    if arr[mid] < target:
        return lower_bound_rekursif(arr, mid + 1, high, target)
    return lower_bound_rekursif(arr, low, mid, target)


def upper_bound_rekursif(arr: List[int], low: int, high: int, target: int) -> int:
    if low >= high:
        return low
    mid = (low + high) // 2
    if arr[mid] <= target:
        return upper_bound_rekursif(arr, mid + 1, high, target)
    return upper_bound_rekursif(arr, low, mid, target)


def cari_rentang_iteratif(arr: List[int], start_val: int, end_val: int) -> Tuple[int, int]:
    return lower_bound_iteratif(arr, start_val), upper_bound_iteratif(arr, end_val)


def cari_rentang_rekursif(arr: List[int], start_val: int, end_val: int) -> Tuple[int, int]:
    n = len(arr)
    return lower_bound_rekursif(arr, 0, n, start_val), upper_bound_rekursif(arr, 0, n, end_val)


def linear_search_exact(arr: List[int], target: int) -> int:
    """Baseline pencarian linear O(n) pada array terurut untuk hitung speedup."""
    for idx, val in enumerate(arr):
        if val == target:
            return idx
        if val > target:
            return -1
    return -1


# ==============================================================================
# 3. INSTRUMENTASI PERBANDINGAN, BENCHMARK & MEMORI
# ==============================================================================


def binary_search_iteratif_counted(arr: List[int], target: int) -> Tuple[int, int]:
    low, high = 0, len(arr) - 1
    comps = 0
    while low <= high:
        mid = (low + high) // 2
        comps += 1
        val = arr[mid]
        if val == target:
            return mid, comps
        if val < target:
            low = mid + 1
        else:
            high = mid - 1
    return -1, comps


def binary_search_rekursif_counted(
    arr: List[int], low: int, high: int, target: int, comps: int = 0
) -> Tuple[int, int]:
    if low > high:
        return -1, comps
    mid = (low + high) // 2
    comps += 1
    val = arr[mid]
    if val == target:
        return mid, comps
    if val < target:
        return binary_search_rekursif_counted(arr, mid + 1, high, target, comps)
    return binary_search_rekursif_counted(arr, low, mid - 1, target, comps)


def cari_rentang_iteratif_counted(
    arr: List[int], start_val: int, end_val: int
) -> Tuple[int, int, int]:
    comps = 0
    low, high = 0, len(arr)
    while low < high:
        mid = (low + high) // 2
        comps += 1
        if arr[mid] < start_val:
            low = mid + 1
        else:
            high = mid
    left = low

    low, high = 0, len(arr)
    while low < high:
        mid = (low + high) // 2
        comps += 1
        if arr[mid] <= end_val:
            low = mid + 1
        else:
            high = mid
    right = low
    return left, right, comps


def _bench_stats_ns(
    fn: Callable[[], object], batches: int = 10, inner_repeats: int = 300
) -> Tuple[float, float, float]:
    for _ in range(20):
        fn()
    samples: List[float] = []
    for _ in range(batches):
        t0 = time.perf_counter_ns()
        for _ in range(inner_repeats):
            fn()
        samples.append((time.perf_counter_ns() - t0) / inner_repeats)
    arr_s = np.array(samples, dtype=float)
    return (
        float(np.median(arr_s)),
        float(np.percentile(arr_s, 25)),
        float(np.percentile(arr_s, 75)),
    )


def _measure_peak_mem_bytes(fn: Callable[[], object], loops: int = 40) -> int:
    tracemalloc.start()
    tracemalloc.reset_peak()
    for _ in range(loops):
        fn()
    _, peak = tracemalloc.get_traced_memory()
    tracemalloc.stop()
    return int(peak)


def run_benchmark(
    arr_full: List[int],
    key_name: str = "arrival_date_int",
    batches: int = 10,
    inner_repeats: int = 250,
) -> pd.DataFrame:
    """Menjalankan benchmark Best/Avg/Worst/Range, linear baseline, dan memori pada berbagai n."""
    if not arr_full:
        raise ValueError("Array kunci kosong, tidak dapat menjalankan benchmark.")

    candidates = [1, 10, 50, 100, 500, 1000, 5000, 10000, 25000, 50000, 80000, len(arr_full)]
    sizes = sorted(set(n for n in candidates if n <= len(arr_full)))
    rng = np.random.default_rng(2026)

    records = []
    for n in sizes:
        sub = arr_full[:n]
        mid_target = sub[(n - 1) // 2]
        miss_target = -1
        q_start, q_end = sub[n // 4], sub[(3 * n) // 4]
        rand_targets = [sub[i] for i in rng.integers(0, n, size=200)]

        b_it, _, _ = _bench_stats_ns(
            lambda: binary_search_iteratif(sub, mid_target), batches, inner_repeats
        )
        b_rec, _, _ = _bench_stats_ns(
            lambda: binary_search_rekursif(sub, 0, n - 1, mid_target), batches, inner_repeats
        )

        w_it, w_it_q25, w_it_q75 = _bench_stats_ns(
            lambda: binary_search_iteratif(sub, miss_target), batches, inner_repeats
        )
        w_rec, w_rec_q25, w_rec_q75 = _bench_stats_ns(
            lambda: binary_search_rekursif(sub, 0, n - 1, miss_target), batches, inner_repeats
        )

        avg_it_samples, avg_rec_samples = [], []
        for _ in range(batches):
            t0 = time.perf_counter_ns()
            for t in rand_targets:
                binary_search_iteratif(sub, t)
            avg_it_samples.append((time.perf_counter_ns() - t0) / len(rand_targets))

            t0 = time.perf_counter_ns()
            for t in rand_targets:
                binary_search_rekursif(sub, 0, n - 1, t)
            avg_rec_samples.append((time.perf_counter_ns() - t0) / len(rand_targets))

        a_it = float(np.median(avg_it_samples))
        a_rec = float(np.median(avg_rec_samples))

        rg_it, _, _ = _bench_stats_ns(
            lambda: cari_rentang_iteratif(sub, q_start, q_end), batches, inner_repeats
        )
        rg_rec, _, _ = _bench_stats_ns(
            lambda: cari_rentang_rekursif(sub, q_start, q_end), batches, inner_repeats
        )

        end_target = sub[-1]
        lin_med, _, _ = _bench_stats_ns(
            lambda: linear_search_exact(sub, end_target), batches=5, inner_repeats=15
        )

        _, cmp_it = binary_search_iteratif_counted(sub, miss_target)
        _, cmp_rec = binary_search_rekursif_counted(sub, 0, n - 1, miss_target)

        mem_it = _measure_peak_mem_bytes(lambda: binary_search_iteratif(sub, miss_target))
        mem_rec = _measure_peak_mem_bytes(lambda: binary_search_rekursif(sub, 0, n - 1, miss_target))

        records.append(
            {
                "Kunci": key_name,
                "n": n,
                "Comps_Worst_Iter": cmp_it,
                "Comps_Worst_Rec": cmp_rec,
                "Best_It_ns": round(b_it, 1),
                "Best_Rec_ns": round(b_rec, 1),
                "Worst_It_ns": round(w_it, 1),
                "Worst_It_Q25_ns": round(w_it_q25, 1),
                "Worst_It_Q75_ns": round(w_it_q75, 1),
                "Worst_Rec_ns": round(w_rec, 1),
                "Worst_Rec_Q25_ns": round(w_rec_q25, 1),
                "Worst_Rec_Q75_ns": round(w_rec_q75, 1),
                "Avg_It_ns": round(a_it, 1),
                "Avg_Rec_ns": round(a_rec, 1),
                "Range_It_ns": round(rg_it, 1),
                "Range_Rec_ns": round(rg_rec, 1),
                "Linear_Last_ns": round(lin_med, 1),
                "Speedup_It_vs_Linear": round(lin_med / w_it, 2) if w_it > 0 else np.nan,
                "Mem_It_Bytes": mem_it,
                "Mem_Rec_Bytes": mem_rec,
            }
        )

    return pd.DataFrame(records)


def r2_log_fit(n_series: pd.Series, y_ns_series: pd.Series) -> Tuple[float, float, float, np.ndarray]:
    x = np.log2(np.maximum(n_series.values, 1))
    y = y_ns_series.values / 1000.0
    slope, intercept = np.polyfit(x, y, 1)
    y_pred = slope * x + intercept
    ss_res = float(np.sum((y - y_pred) ** 2))
    ss_tot = float(np.sum((y - np.mean(y)) ** 2))
    r2 = 1.0 - (ss_res / ss_tot) if ss_tot > 0 else 1.0
    return float(slope), float(intercept), float(r2), y_pred


# ==============================================================================
# 4. ANTARMUKA STREAMLIT
# ==============================================================================

st.title("Analisis Kompleksitas Algoritma: Binary Search Iteratif vs Rekursif")
st.caption(
    "Studi Kasus: Pencarian Data Pemesanan Hotel (*Hotel Booking Demand* - Kaggle) | "
    "Kelompok: Eky Ayu Veriska, Duta Sekar Alim, Dini Fajrina Uyun Nurjanainah | S-1 Sains Data, Universitas Telkom"
)


@st.cache_data(show_spinner="Memuat, membersihkan, dan mengurutkan dataset...")
def load_and_process(file_bytes: Optional[bytes], local_path: str):
    df_raw = pd.read_csv(BytesIO(file_bytes)) if file_bytes is not None else pd.read_csv(local_path)
    missing_df = audit_missing_values(df_raw)
    df_clean, df_by_date, df_by_lead, cleaning_report, meta = clean_and_prepare(df_raw)
    return df_raw, missing_df, df_clean, df_by_date, df_by_lead, cleaning_report, meta


with st.sidebar:
    st.header("1. Sumber Dataset")
    uploaded = st.file_uploader("Unggah `hotel_bookings.csv` (Kaggle)", type=["csv"])
    default_exists = os.path.exists("hotel_bookings.csv")

    if uploaded is None and not default_exists:
        st.warning(
            "File `hotel_bookings.csv` belum tersedia di folder repo. "
            "Silakan unggah file `hotel_bookings.csv` dari Kaggle di atas."
        )
        st.stop()

    file_bytes = uploaded.getvalue() if uploaded is not None else None
    source_label = uploaded.name if uploaded is not None else "hotel_bookings.csv (lokal/repo)"
    st.success(f"Aktif: {source_label}")

try:
    df_raw, missing_df, df_clean, df_by_date, df_by_lead, cleaning_report, meta = load_and_process(
        file_bytes, "hotel_bookings.csv"
    )
except Exception as exc:
    st.error(f"Gagal memproses dataset: {exc}")
    st.stop()

arr_dates = df_by_date["arrival_date_int"].tolist()
arr_leads = df_by_lead["lead_time"].tolist()

c1, c2, c3, c4 = st.columns(4)
c1.metric("Baris Mentah", f"{int(meta['raw_rows']):,}")
c2.metric("Baris Bersih Siap Uji", f"{int(meta['clean_rows']):,}")
retensi = (meta["clean_rows"] / max(meta["raw_rows"], 1.0)) * 100.0
c3.metric("Retensi Cleaning", f"{retensi:.1f}%")
c4.metric("Waktu Pra-Sorting", f"{meta['sort_date_ms']:.1f} ms")

tab1, tab2, tab3, tab4 = st.tabs(
    [
        "1. Pencarian Binary Search",
        "2. Benchmark & Grafik Kompleksitas",
        "3. Audit Data Cleaning & EDA",
        "4. Analisis Teoretis & Kelompok",
    ]
)

with tab1:
    st.subheader("Simulasi Pencarian Booking (Iteratif vs Rekursif)")
    col_opt1, col_opt2, col_opt3 = st.columns(3)
    with col_opt1:
        kunci = st.radio(
            "Kunci Pencarian (Data Terurut)",
            ["Tanggal Kedatangan (arrival_date)", "Lead Time (hari)"],
        )
    with col_opt2:
        mode_cari = st.radio(
            "Mode Pencarian",
            ["Rentang Nilai / Tanggal (Range Search)", "Satu Nilai / Tanggal (Exact Bounds)"],
        )
    with col_opt3:
        max_n = len(arr_dates)
        n_pakai = st.slider(
            "Ukuran Sub-Dataset (n)",
            min_value=min(100, max_n),
            max_value=max_n,
            value=max_n,
            step=max(1, max_n // 20),
        )

    if kunci.startswith("Tanggal"):
        sub_df = df_by_date.iloc[:n_pakai]
        sub_arr = arr_dates[:n_pakai]
        min_dt = datetime.date.fromisoformat(sub_df["arrival_date"].iloc[0])
        max_dt = datetime.date.fromisoformat(sub_df["arrival_date"].iloc[-1])
        default_dt = datetime.date(2016, 7, 15)
        if not (min_dt <= default_dt <= max_dt):
            default_dt = min_dt + (max_dt - min_dt) // 2

        if mode_cari.startswith("Rentang"):
            d_col1, d_col2 = st.columns(2)
            with d_col1:
                dt_start = st.date_input("Tanggal Awal", value=default_dt, min_value=min_dt, max_value=max_dt)
            with d_col2:
                dt_end_def = min(max_dt, default_dt + datetime.timedelta(days=6))
                dt_end = st.date_input("Tanggal Akhir", value=dt_end_def, min_value=min_dt, max_value=max_dt)
            if dt_start > dt_end:
                st.error("Tanggal Awal tidak boleh lebih besar dari Tanggal Akhir.")
                st.stop()
            val_start = int(dt_start.strftime("%Y%m%d"))
            val_end = int(dt_end.strftime("%Y%m%d"))
        else:
            dt_single = st.date_input("Pilih Tanggal Kedatangan", value=default_dt, min_value=min_dt, max_value=max_dt)
            val_start = val_end = int(dt_single.strftime("%Y%m%d"))
    else:
        sub_df = df_by_lead.iloc[:n_pakai]
        sub_arr = arr_leads[:n_pakai]
        min_lt = int(sub_arr[0])
        max_lt = int(sub_arr[-1])
        if mode_cari.startswith("Rentang"):
            l_col1, l_col2 = st.columns(2)
            with l_col1:
                val_start = st.number_input("Lead Time Minimum (hari)", min_value=min_lt, max_value=max_lt, value=min(30, max_lt), step=1)
            with l_col2:
                val_end = st.number_input("Lead Time Maksimum (hari)", min_value=min_lt, max_value=max_lt, value=min(60, max_lt), step=1)
            if val_start > val_end:
                st.error("Lead Time Minimum tidak boleh lebih besar dari Maksimum.")
                st.stop()
        else:
            val_start = val_end = st.number_input(
                "Target Lead Time (hari)", min_value=min_lt, max_value=max_lt, value=min(30, max_lt), step=1
            )

    if st.button("Jalankan Pencarian Binary Search", type="primary"):
        reps = 200
        t0 = time.perf_counter_ns()
        for _ in range(reps):
            l_it, r_it = cari_rentang_iteratif(sub_arr, int(val_start), int(val_end))
        dt_it_ns = (time.perf_counter_ns() - t0) / reps

        t0 = time.perf_counter_ns()
        for _ in range(reps):
            l_rec, r_rec = cari_rentang_rekursif(sub_arr, int(val_start), int(val_end))
        dt_rec_ns = (time.perf_counter_ns() - t0) / reps

        _, _, range_comps = cari_rentang_iteratif_counted(sub_arr, int(val_start), int(val_end))
        _, comps_single_it = binary_search_iteratif_counted(sub_arr, int(val_start))

        assert (l_it, r_it) == (l_rec, r_rec), "Ketidaksesuaian hasil Iteratif dan Rekursif!"
        hasil = sub_df.iloc[l_it:r_it]

        m1, m2, m3, m4 = st.columns(4)
        m1.metric("Booking Ditemukan", f"{len(hasil):,} baris")
        m2.metric("Waktu Iteratif (Range)", f"{dt_it_ns / 1000:.3f} µs")
        m3.metric("Waktu Rekursif (Range)", f"{dt_rec_ns / 1000:.3f} µs")
        m4.metric("Langkah Exact / Range", f"{comps_single_it} / {range_comps} cmp")

        if len(hasil) == 0:
            st.info("Tidak ada data booking pada nilai/rentang yang dicari.")
        else:
            st.success(
                f"Terverifikasi identik (Iteratif == Rekursif): indeks [{l_it:,} : {r_it:,}). "
                f"Rata-rata ADR: {hasil['adr'].mean():.2f} | "
                f"Rasio Cancel: {hasil['is_canceled'].mean() * 100:.1f}% | "
                f"Estimasi Revenue: {hasil['est_revenue'].sum():,.2f}"
            )
            cols_show = [
                "hotel",
                "arrival_date",
                "lead_time",
                "total_nights",
                "total_guests",
                "adr",
                "is_canceled",
                "market_segment",
                "reservation_status",
            ]
            cols_avail = [c for c in cols_show if c in hasil.columns]
            st.dataframe(hasil[cols_avail].head(500), use_container_width=True)
            st.download_button(
                "Unduh Hasil Pencarian (CSV)",
                data=hasil[cols_avail].to_csv(index=False).encode("utf-8"),
                file_name="hasil_pencarian_binary_search.csv",
                mime="text/csv",
            )

with tab2:
    st.subheader("Benchmark Perbandingan Efisiensi (Best, Average, Worst, Range, Memori & O(n) Baseline)")
    b_col1, b_col2 = st.columns([2, 1])
    with b_col1:
        kunci_bench = st.selectbox("Pilih Kunci Uji Benchmark", ["arrival_date_int", "lead_time"])
    with b_col2:
        batches = st.number_input("Jumlah Batch Median/IQR", min_value=5, max_value=20, value=10, step=1)

    if st.button("Jalankan Benchmark Multi-Ukuran n", type="primary"):
        target_arr = arr_dates if kunci_bench == "arrival_date_int" else arr_leads
        with st.spinner("Mengukur waktu eksekusi, pita IQR, memori puncak, dan kurva O(log n)..."):
            df_bench = run_benchmark(target_arr, key_name=kunci_bench, batches=int(batches), inner_repeats=250)
        st.session_state["df_bench"] = df_bench
        st.session_state["kunci_bench"] = kunci_bench

    if "df_bench" in st.session_state:
        df_b = st.session_state["df_bench"]
        k_lbl = st.session_state["kunci_bench"]
        s_it, _, r2_it, _ = r2_log_fit(df_b["n"], df_b["Worst_It_ns"])
        s_rec, _, r2_rec, _ = r2_log_fit(df_b["n"], df_b["Worst_Rec_ns"])

        r_col1, r_col2, r_col3 = st.columns(3)
        r_col1.metric("Fit O(log₂ n) Iteratif", f"R² = {r2_it:.4f}", f"Slope {s_it:.3f} µs/bit")
        r_col2.metric("Fit O(log₂ n) Rekursif", f"R² = {r2_rec:.4f}", f"Slope {s_rec:.3f} µs/bit")
        max_spd = df_b["Speedup_It_vs_Linear"].iloc[-1]
        r_col3.metric(f"Speedup vs Linear (n={df_b['n'].iloc[-1]:,})", f"{max_spd:,.1f}x lebih cepat")

        fig, axes = plt.subplots(1, 2, figsize=(13.5, 4.8))
        n_vals = df_b["n"]

        axes[0].plot(n_vals, df_b["Best_It_ns"] / 1000.0, "--o", markersize=4, label="Best Case - Iteratif")
        axes[0].plot(n_vals, df_b["Best_Rec_ns"] / 1000.0, "--s", markersize=4, label="Best Case - Rekursif")
        axes[0].plot(n_vals, df_b["Worst_It_ns"] / 1000.0, "-o", lw=2.2, color="#0f766e", label="Worst Case - Iteratif")
        axes[0].fill_between(
            n_vals, df_b["Worst_It_Q25_ns"] / 1000.0, df_b["Worst_It_Q75_ns"] / 1000.0, color="#0f766e", alpha=0.16
        )
        axes[0].plot(n_vals, df_b["Worst_Rec_ns"] / 1000.0, "-s", lw=2.2, color="#dc2626", label="Worst Case - Rekursif")
        axes[0].fill_between(
            n_vals, df_b["Worst_Rec_Q25_ns"] / 1000.0, df_b["Worst_Rec_Q75_ns"] / 1000.0, color="#dc2626", alpha=0.16
        )
        axes[0].set_xscale("log")
        axes[0].set_title(f"Best vs Worst Case + Pita IQR ({k_lbl})")
        axes[0].set_xlabel("Ukuran Input n (log)")
        axes[0].set_ylabel("Running Time (µs)")
        axes[0].legend(fontsize=8)

        axes[1].plot(n_vals, df_b["Linear_Last_ns"] / 1000.0, "-^", lw=2, color="#475569", label="Linear Search O(n)")
        axes[1].plot(n_vals, df_b["Worst_Rec_ns"] / 1000.0, "-s", lw=2, color="#dc2626", label="Binary Rekursif O(log n)")
        axes[1].plot(n_vals, df_b["Worst_It_ns"] / 1000.0, "-o", lw=2, color="#0f766e", label="Binary Iteratif O(log n)")
        axes[1].set_xscale("log")
        axes[1].set_yscale("log")
        axes[1].set_title("Perbandingan Skala Penuh: O(log n) vs O(n)")
        axes[1].set_xlabel("Ukuran Input n (log)")
        axes[1].set_ylabel("Running Time (µs, log)")
        axes[1].legend(fontsize=8)
        plt.tight_layout()
        st.pyplot(fig)

        fig2, axes2 = plt.subplots(1, 2, figsize=(13.5, 4.3))
        axes2[0].plot(n_vals, df_b["Range_It_ns"] / 1000.0, "-o", color="#0f766e", label="Range Search - Iteratif")
        axes2[0].plot(n_vals, df_b["Range_Rec_ns"] / 1000.0, "-s", color="#dc2626", label="Range Search - Rekursif")
        axes2[0].plot(n_vals, df_b["Avg_It_ns"] / 1000.0, "--o", markersize=4, label="Average Case - Iteratif")
        axes2[0].plot(n_vals, df_b["Avg_Rec_ns"] / 1000.0, "--s", markersize=4, label="Average Case - Rekursif")
        axes2[0].set_xscale("log")
        axes2[0].set_title("Average Case & Range Search")
        axes2[0].set_xlabel("Ukuran Input n (log)")
        axes2[0].set_ylabel("Running Time (µs)")
        axes2[0].legend(fontsize=8)

        axes2[1].plot(n_vals, df_b["Mem_It_Bytes"], "-o", color="#0f766e", label="Peak Memory Iteratif (O(1))")
        axes2[1].plot(n_vals, df_b["Mem_Rec_Bytes"], "-s", color="#dc2626", label="Peak Memory Rekursif (O(log n))")
        axes2[1].set_xscale("log")
        axes2[1].set_title("Pemakaian Memori Puncak (tracemalloc)")
        axes2[1].set_xlabel("Ukuran Input n (log)")
        axes2[1].set_ylabel("Bytes")
        axes2[1].legend(fontsize=8)
        plt.tight_layout()
        st.pyplot(fig2)

        st.markdown("#### Tabel Hasil Benchmark Lengkap")
        st.dataframe(df_b, use_container_width=True)
        st.download_button(
            "Unduh Hasil Benchmark (CSV)",
            data=df_b.to_csv(index=False).encode("utf-8"),
            file_name=f"benchmark_binary_search_{k_lbl}.csv",
            mime="text/csv",
        )
    else:
        st.info("Klik tombol **Jalankan Benchmark Multi-Ukuran n** di atas untuk melihat tabel dan grafik perbandingan.")

with tab3:
    st.subheader("Laporan Audit Data Cleaning & Exploratory Data Analysis")
    col_a, col_b = st.columns(2)
    with col_a:
        st.markdown("**Tahapan Data Cleaning**")
        st.dataframe(cleaning_report, use_container_width=True)
    with col_b:
        st.markdown("**Kolom dengan Missing Values (Data Mentah)**")
        miss_only = missing_df[missing_df["Missing_Count"] > 0]
        if miss_only.empty:
            st.info("Tidak ada missing values ditemukan pada data mentah.")
        else:
            st.dataframe(miss_only, use_container_width=True)

    fig_eda, axes_eda = plt.subplots(1, 2, figsize=(13, 4.2))
    df_clean_ym = df_clean["arrival_date"].str.slice(0, 7)
    monthly = df_clean.groupby(df_clean_ym).size()
    axes_eda[0].plot(range(len(monthly)), monthly.values, marker="o", markersize=3.5, color="#1d4ed8")
    step_t = max(1, len(monthly) // 6)
    axes_eda[0].set_xticks(range(0, len(monthly), step_t))
    axes_eda[0].set_xticklabels(monthly.index[::step_t], rotation=30, fontsize=8)
    axes_eda[0].set_title("Volume Booking per Bulan Kedatangan")
    axes_eda[0].set_ylabel("Jumlah Booking")

    for lbl_c, grp in df_clean.groupby("is_canceled"):
        axes_eda[1].hist(
            grp["lead_time"],
            bins=30,
            alpha=0.55,
            label="Canceled (1)" if lbl_c == 1 else "Tidak Cancel (0)",
        )
    axes_eda[1].set_title("Distribusi Lead Time (Hari)")
    axes_eda[1].set_xlabel("Lead Time (hari)")
    axes_eda[1].set_ylabel("Frekuensi")
    axes_eda[1].legend(fontsize=8)
    plt.tight_layout()
    st.pyplot(fig_eda)

with tab4:
    st.subheader("Analisis Kompleksitas Asimtotik & Anggota Kelompok")
    st.markdown(
        """
**Anggota Kelompok:**
- **Eky Ayu Veriska**
- **Duta Sekar Alim**
- **Dini Fajrina Uyun Nurjanainah**

**Perbandingan Kompleksitas Teoritis:**
- **Binary Search Iteratif:**
  - *Best Case:* $\\Omega(1)$ (target tepat berada di indeks tengah `mid` pada iterasi pertama).
  - *Average & Worst Case:* $\\Theta(\\log n)$ & $O(\\log n)$ (maksimal $\\lfloor \\log_2 n \\rfloor + 1$ langkah pembandingan).
  - *Space Complexity:* **$O(1)$** (hanya memakai variabel indeks `low`, `high`, `mid`).
- **Binary Search Rekursif:**
  - Relasi rekurensi: $T(n) = T(n/2) + c \\implies \\Theta(\\log n)$ (berdasarkan *Master Theorem* dengan $a=1, b=2, f(n)=\\Theta(1)$).
  - *Space Complexity:* **$O(\\log n)$** karena tiap pemanggilan fungsi menambah *stack frame* pada *call stack*.
- **Kesimpulan Praktis:** Walaupun sama-sama berkelas $O(\\log n)$, **Binary Search Iteratif** lebih cepat secara konstanta waktu dan lebih hemat memori ($O(1)$) dibanding versi Rekursif.
        """
    )
    with st.expander("Lihat Kode Inti Iteratif & Rekursif"):
        st.code(
            '''def binary_search_iteratif(arr, target):
    low, high = 0, len(arr) - 1
    while low <= high:
        mid = (low + high) // 2
        if arr[mid] == target:
            return mid
        elif arr[mid] < target:
            low = mid + 1
        else:
            high = mid - 1
    return -1

def binary_search_rekursif(arr, low, high, target):
    if low > high:
        return -1
    mid = (low + high) // 2
    if arr[mid] == target:
        return mid
    elif arr[mid] < target:
        return binary_search_rekursif(arr, mid + 1, high, target)
    return binary_search_rekursif(arr, low, mid - 1, target)''',
            language="python",
        )
