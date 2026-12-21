"""Mengekspor hasil analisis Python (selaras .ipynb) dan dataset bersih kompak ke web/public/data/."""

import json
import os
import sys
import time
import tracemalloc
from typing import Any, Callable, Dict, List, Tuple

import numpy as np
import pandas as pd

ROOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CSV_PATH = os.path.join(ROOT_DIR, "hotel_bookings.csv")
OUT_DIR = os.path.join(ROOT_DIR, "web", "public", "data")
os.makedirs(OUT_DIR, exist_ok=True)

MONTH_MAP = {
    "January": 1, "February": 2, "March": 3, "April": 4,
    "May": 5, "June": 6, "July": 7, "August": 8,
    "September": 9, "October": 10, "November": 11, "December": 12,
}


def clean_and_prepare(df_raw: pd.DataFrame):
    missing_audit = pd.DataFrame({
        "kolom": df_raw.columns.astype(str),
        "tipe_data": df_raw.dtypes.astype(str).values,
        "missing_count": df_raw.isna().sum().astype(int).values,
        "missing_pct": (df_raw.isna().mean() * 100).round(3).values,
        "unique_values": df_raw.nunique(dropna=True).astype(int).values,
    })

    audit_log: List[Dict[str, Any]] = []
    df = df_raw.copy()
    raw_rows = len(df)
    audit_log.append({"tahap": "0. Data Mentah Awal", "sisa_baris": raw_rows, "dihapus": 0})

    df["children"] = df["children"].fillna(0).astype(int) if "children" in df.columns else 0
    if "country" in df.columns:
        df["country"] = df["country"].fillna("Unknown")
    if "agent" in df.columns:
        df["is_via_agent"] = df["agent"].notna().astype(int)
        df["agent"] = df["agent"].fillna(0).astype(int)
    if "company" in df.columns:
        df["company"] = df["company"].fillna(0).astype(int)

    df["arrival_month_num"] = df["arrival_date_month"].map(MONTH_MAP)
    before = len(df)
    df = df.dropna(subset=["arrival_date_year", "arrival_month_num", "arrival_date_day_of_month", "lead_time"]).copy()
    audit_log.append({"tahap": "1. Drop kunci tanggal/lead_time kosong", "sisa_baris": len(df), "dihapus": before - len(df)})

    df["arrival_date_year"] = df["arrival_date_year"].astype(int)
    df["arrival_month_num"] = df["arrival_month_num"].astype(int)
    df["arrival_date_day_of_month"] = df["arrival_date_day_of_month"].astype(int)
    df["lead_time"] = df["lead_time"].astype(int)

    for col in ["adults", "babies", "stays_in_weekend_nights", "stays_in_week_nights"]:
        df[col] = df[col].fillna(0).astype(int) if col in df.columns else (0 if col != "adults" else 1)

    df["total_guests"] = df["adults"] + df["children"] + df["babies"]
    df["total_nights"] = df["stays_in_weekend_nights"] + df["stays_in_week_nights"]
    df["est_revenue"] = df["adr"] * df["total_nights"]
    df["arrival_date_int"] = df["arrival_date_year"] * 10000 + df["arrival_month_num"] * 100 + df["arrival_date_day_of_month"]
    df["arrival_date"] = (
        df["arrival_date_year"].astype(str) + "-"
        + df["arrival_month_num"].astype(str).str.zfill(2) + "-"
        + df["arrival_date_day_of_month"].astype(str).str.zfill(2)
    )

    for label, mask in [
        ("2. Hapus anomali total_guests == 0", df["total_guests"] > 0),
        ("3. Hapus anomali total_nights <= 0", df["total_nights"] > 0),
        ("4. Hapus anomali adr (< 0 atau > 5000)", (df["adr"] >= 0) & (df["adr"] <= 5000)),
        ("5. Hapus anomali lead_time < 0", df["lead_time"] >= 0),
    ]:
        before = len(df)
        df = df[mask.loc[df.index]].copy()
        audit_log.append({"tahap": label, "sisa_baris": len(df), "dihapus": before - len(df)})

    before = len(df)
    df = df.drop_duplicates().reset_index(drop=True)
    audit_log.append({"tahap": "6. Hapus baris duplikat eksak", "sisa_baris": len(df), "dihapus": before - len(df)})

    for row in audit_log:
        row["retensi_pct"] = round(row["sisa_baris"] / max(raw_rows, 1) * 100, 2)

    t0 = time.perf_counter()
    df_by_date = df.sort_values("arrival_date_int", kind="mergesort").reset_index(drop=True)
    sort_date_ms = round((time.perf_counter() - t0) * 1000.0, 2)

    t0 = time.perf_counter()
    df_by_lead = df.sort_values("lead_time", kind="mergesort").reset_index(drop=True)
    sort_lead_ms = round((time.perf_counter() - t0) * 1000.0, 2)

    meta = {
        "raw_rows": raw_rows,
        "clean_rows": len(df),
        "sort_date_ms": sort_date_ms,
        "sort_lead_ms": sort_lead_ms,
        "min_date": str(df_by_date["arrival_date"].iloc[0]),
        "max_date": str(df_by_date["arrival_date"].iloc[-1]),
        "min_lead": int(df_by_lead["lead_time"].iloc[0]),
        "max_lead": int(df_by_lead["lead_time"].iloc[-1]),
    }
    return df, df_by_date, df_by_lead, audit_log, missing_audit[missing_audit["missing_count"] > 0].to_dict(orient="records"), meta


def binary_search_iteratif(arr: List[int], target: int) -> int:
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
    for idx, val in enumerate(arr):
        if val == target:
            return idx
        if val > target:
            return -1
    return -1


def binary_search_iteratif_counted(arr: List[int], target: int) -> int:
    low, high = 0, len(arr) - 1
    comps = 0
    while low <= high:
        mid = (low + high) // 2
        comps += 1
        val = arr[mid]
        if val == target:
            return comps
        if val < target:
            low = mid + 1
        else:
            high = mid - 1
    return comps


def binary_search_rekursif_counted(arr: List[int], low: int, high: int, target: int, comps: int = 0) -> int:
    if low > high:
        return comps
    mid = (low + high) // 2
    comps += 1
    val = arr[mid]
    if val == target:
        return comps
    if val < target:
        return binary_search_rekursif_counted(arr, mid + 1, high, target, comps)
    return binary_search_rekursif_counted(arr, low, mid - 1, target, comps)


def bench_stats_ns(fn: Callable[[], object], batches: int = 15, inner_repeats: int = 300) -> Tuple[float, float, float]:
    for _ in range(30):
        fn()
    samples = []
    for _ in range(batches):
        t0 = time.perf_counter_ns()
        for _ in range(inner_repeats):
            fn()
        samples.append((time.perf_counter_ns() - t0) / inner_repeats)
    arr_s = np.array(samples, dtype=float)
    return float(np.median(arr_s)), float(np.percentile(arr_s, 25)), float(np.percentile(arr_s, 75))


def measure_peak_mem_bytes(fn: Callable[[], object], loops: int = 50) -> int:
    tracemalloc.start()
    tracemalloc.reset_peak()
    for _ in range(loops):
        fn()
    _, peak = tracemalloc.get_traced_memory()
    tracemalloc.stop()
    return int(peak)


def run_benchmark(arr_full: List[int], key_name: str) -> List[Dict[str, Any]]:
    candidates = [1, 10, 50, 100, 500, 1000, 5000, 10000, 25000, 50000, 80000, len(arr_full)]
    sizes = sorted(set(n for n in candidates if n <= len(arr_full)))
    rng = np.random.default_rng(2026)

    records = []
    for n in sizes:
        sub = arr_full[:n]
        mid_target = sub[(n - 1) // 2]
        miss_target = -1
        q_start, q_end = sub[n // 4], sub[(3 * n) // 4]
        rand_targets = [sub[i] for i in rng.integers(0, n, size=300)]

        b_it, _, _ = bench_stats_ns(lambda: binary_search_iteratif(sub, mid_target))
        b_rec, _, _ = bench_stats_ns(lambda: binary_search_rekursif(sub, 0, n - 1, mid_target))
        w_it, w_it_q25, w_it_q75 = bench_stats_ns(lambda: binary_search_iteratif(sub, miss_target))
        w_rec, w_rec_q25, w_rec_q75 = bench_stats_ns(lambda: binary_search_rekursif(sub, 0, n - 1, miss_target))

        avg_it_s, avg_rec_s = [], []
        for _ in range(15):
            t0 = time.perf_counter_ns()
            for t in rand_targets:
                binary_search_iteratif(sub, t)
            avg_it_s.append((time.perf_counter_ns() - t0) / len(rand_targets))

            t0 = time.perf_counter_ns()
            for t in rand_targets:
                binary_search_rekursif(sub, 0, n - 1, t)
            avg_rec_s.append((time.perf_counter_ns() - t0) / len(rand_targets))
        a_it = float(np.median(avg_it_s))
        a_rec = float(np.median(avg_rec_s))

        rg_it, _, _ = bench_stats_ns(lambda: cari_rentang_iteratif(sub, q_start, q_end))
        rg_rec, _, _ = bench_stats_ns(lambda: cari_rentang_rekursif(sub, q_start, q_end))

        end_target = sub[-1]
        lin_med, _, _ = bench_stats_ns(lambda: linear_search_exact(sub, end_target), batches=7, inner_repeats=20)

        cmp_it = binary_search_iteratif_counted(sub, miss_target)
        cmp_rec = binary_search_rekursif_counted(sub, 0, n - 1, miss_target)
        mem_it = measure_peak_mem_bytes(lambda: binary_search_iteratif(sub, miss_target))
        mem_rec = measure_peak_mem_bytes(lambda: binary_search_rekursif(sub, 0, n - 1, miss_target))

        records.append({
            "kunci": key_name,
            "n": n,
            "comps_iter": cmp_it,
            "comps_rec": cmp_rec,
            "best_it_ns": round(b_it, 1),
            "best_rec_ns": round(b_rec, 1),
            "worst_it_ns": round(w_it, 1),
            "worst_it_q25_ns": round(w_it_q25, 1),
            "worst_it_q75_ns": round(w_it_q75, 1),
            "worst_rec_ns": round(w_rec, 1),
            "worst_rec_q25_ns": round(w_rec_q25, 1),
            "worst_rec_q75_ns": round(w_rec_q75, 1),
            "avg_it_ns": round(a_it, 1),
            "avg_rec_ns": round(a_rec, 1),
            "range_it_ns": round(rg_it, 1),
            "range_rec_ns": round(rg_rec, 1),
            "linear_ns": round(lin_med, 1),
            "speedup": round(lin_med / w_it, 2) if w_it > 0 else 0.0,
            "mem_it_bytes": mem_it,
            "mem_rec_bytes": mem_rec,
        })
    return records


def fit_log2(records: List[Dict[str, Any]], field: str) -> Dict[str, Any]:
    x = np.log2(np.maximum([r["n"] for r in records], 1))
    y = np.array([r[field] for r in records], dtype=float) / 1000.0
    slope, intercept = np.polyfit(x, y, 1)
    y_pred = slope * x + intercept
    ss_res = float(np.sum((y - y_pred) ** 2))
    ss_tot = float(np.sum((y - np.mean(y)) ** 2))
    r2 = 1.0 - (ss_res / ss_tot) if ss_tot > 0 else 1.0
    return {
        "slope": round(float(slope), 4),
        "intercept": round(float(intercept), 4),
        "r2": round(float(r2), 4),
        "pred_us": [round(float(v), 4) for v in y_pred],
    }


def main():
    print("Membaca:", CSV_PATH)
    df_raw = pd.read_csv(CSV_PATH)
    df, df_by_date, df_by_lead, cleaning_report, missing_rows, meta = clean_and_prepare(df_raw)

    arr_dates = df_by_date["arrival_date_int"].tolist()
    arr_leads = df_by_lead["lead_time"].tolist()

    # Validasi 3 studi kasus operasional (.ipynb Cell 11)
    l1, r1 = cari_rentang_iteratif(arr_dates, 20160715, 20160715)
    sub1 = df_by_date.iloc[l1:r1]
    l2, r2 = cari_rentang_iteratif(arr_dates, 20160701, 20160707)
    sub2 = df_by_date.iloc[l2:r2]
    l3, r3 = cari_rentang_iteratif(arr_leads, 30, 60)
    sub3 = df_by_lead.iloc[l3:r3]

    print("Menjalankan benchmark arrival_date_int & lead_time (15 batch x 300 repetisi)...")
    bench_date = run_benchmark(arr_dates, "arrival_date_int")
    bench_lead = run_benchmark(arr_leads, "lead_time")

    # EDA bulanan & histogram lead time (Grafik 0)
    df["ym"] = df["arrival_date"].str.slice(0, 7)
    monthly_total = (
        df.groupby("ym", as_index=False)
        .agg(jumlah=("adr", "count"), rata_adr=("adr", "mean"))
        .sort_values("ym")
    )
    monthly_total["rata_adr"] = monthly_total["rata_adr"].round(2)

    monthly_by_hotel = (
        df.groupby(["ym", "hotel"], as_index=False)
        .agg(jumlah=("adr", "count"), rata_adr=("adr", "mean"))
        .sort_values(["ym", "hotel"])
    )
    monthly_by_hotel["rata_adr"] = monthly_by_hotel["rata_adr"].round(2)

    bins = np.linspace(0, max(int(df["lead_time"].max()), 700) + 1, 31)
    c0, _ = np.histogram(df[df["is_canceled"] == 0]["lead_time"], bins=bins)
    c1, _ = np.histogram(df[df["is_canceled"] == 1]["lead_time"], bins=bins)
    lead_hist = []
    for i in range(len(c0)):
        lead_hist.append({
            "range": f"{int(bins[i])}-{int(bins[i+1])}",
            "tidak_cancel": int(c0[i]),
            "canceled": int(c1[i]),
        })

    analysis_payload = {
        "meta": meta,
        "cleaning_report": cleaning_report,
        "missing_values": missing_rows,
        "case_studies": {
            "single_date": {
                "label": "2016-07-15",
                "count": len(sub1),
                "avg_adr": round(float(sub1["adr"].mean()), 2),
                "cancel_rate_pct": round(float(sub1["is_canceled"].mean() * 100), 1),
            },
            "date_range": {
                "label": "2016-07-01 s.d. 2016-07-07",
                "count": len(sub2),
                "est_revenue": round(float(sub2["est_revenue"].sum()), 2),
            },
            "lead_range": {
                "label": "30 s.d. 60 hari",
                "count": len(sub3),
                "avg_adr": round(float(sub3["adr"].mean()), 2),
            },
        },
        "eda": {
            "monthly_total": monthly_total.to_dict(orient="records"),
            "monthly_by_hotel": monthly_by_hotel.to_dict(orient="records"),
            "lead_hist": lead_hist,
        },
        "benchmark": {
            "arrival_date_int": {
                "records": bench_date,
                "fit_it": fit_log2(bench_date, "worst_it_ns"),
                "fit_rec": fit_log2(bench_date, "worst_rec_ns"),
            },
            "lead_time": {
                "records": bench_date if not bench_lead else bench_lead,
                "fit_it": fit_log2(bench_lead, "worst_it_ns"),
                "fit_rec": fit_log2(bench_lead, "worst_rec_ns"),
            },
        },
    }

    analysis_path = os.path.join(OUT_DIR, "analysis.json")
    with open(analysis_path, "w", encoding="utf-8") as f:
        json.dump(analysis_payload, f, separators=(",", ":"), ensure_ascii=False)

    # Ekspor dataset kompak (terurut arrival_date_int) untuk pencarian live di browser
    hotels = sorted(df_by_date["hotel"].astype(str).unique().tolist())
    segments = sorted(df_by_date["market_segment"].astype(str).unique().tolist())
    statuses = sorted(df_by_date["reservation_status"].astype(str).unique().tolist())
    h_idx = {v: i for i, v in enumerate(hotels)}
    s_idx = {v: i for i, v in enumerate(segments)}
    st_idx = {v: i for i, v in enumerate(statuses)}

    rows_compact = [
        [
            h_idx[str(r.hotel)],
            int(r.arrival_date_int),
            int(r.lead_time),
            int(r.total_nights),
            int(r.total_guests),
            round(float(r.adr), 2),
            int(r.is_canceled),
            s_idx[str(r.market_segment)],
            st_idx[str(r.reservation_status)],
        ]
        for r in df_by_date.itertuples(index=False)
    ]

    bookings_payload = {
        "hotels": hotels,
        "segments": segments,
        "statuses": statuses,
        "rows": rows_compact,
    }
    bookings_path = os.path.join(OUT_DIR, "bookings_date.json")
    with open(bookings_path, "w", encoding="utf-8") as f:
        json.dump(bookings_payload, f, separators=(",", ":"), ensure_ascii=False)

    print("SAVED:", analysis_path, os.path.getsize(analysis_path))
    print("SAVED:", bookings_path, os.path.getsize(bookings_path))


if __name__ == "__main__":
    main()
