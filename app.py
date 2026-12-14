"""Aplikasi Web Streamlit Interaktif Tugas Besar AKA: Binary Search Iteratif vs Rekursif pada Hotel Booking Demand."""

from __future__ import annotations

import datetime
from io import BytesIO
import json
import math
import os
import time
import tracemalloc
from typing import Any, Callable, Dict, List, Optional, Tuple

import altair as alt
import numpy as np
import pandas as pd
import streamlit as st
import streamlit.components.v1 as components

st.set_page_config(
    page_title="AKA: Binary Search Hotel Booking Demand",
    page_icon="🏨",
    layout="wide",
)

# ==============================================================================
# 0. TEMA & STYLING RINGKAS
# ==============================================================================
st.markdown(
    """
<style>
  div[data-testid="stMetric"] {
    background: rgba(255, 255, 255, 0.04);
    border: 1px solid rgba(148, 163, 184, 0.25);
    border-radius: 10px;
    padding: 10px 14px;
  }
  .pill-badge {
    display: inline-block;
    padding: 3px 10px;
    border-radius: 999px;
    font-size: 0.78rem;
    font-weight: 600;
    background: rgba(15, 118, 110, 0.16);
    color: #2dd4bf;
    border: 1px solid rgba(45, 212, 191, 0.35);
    margin-right: 6px;
  }
</style>
""",
    unsafe_allow_html=True,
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
            "Kolom": df_raw.columns.astype(str),
            "Tipe_Data": df_raw.dtypes.astype(str).values,
            "Missing_Count": df_raw.isna().sum().values,
            "Missing_Pct": (df_raw.isna().mean() * 100).round(3).values,
            "Unique_Values": df_raw.nunique(dropna=True).values,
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
# 2. BINARY SEARCH ITERATIF & REKURSIF (EXACT, RANGE & STEP TRACE)
# ==============================================================================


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


def binary_search_trace(arr: List[int], target: int) -> List[Dict[str, Any]]:
    """Merekam jejak langkah Binary Search (low, mid, high, ruang aktif) untuk visualisasi interaktif."""
    steps: List[Dict[str, Any]] = []
    low, high = 0, len(arr) - 1
    step_no = 1
    while low <= high:
        mid = (low + high) // 2
        val = int(arr[mid])
        active_len = high - low + 1
        if val == target:
            status = "FOUND"
            note = f"arr[{mid}] == {target} -> Ditemukan!"
        elif val < target:
            status = "RIGHT"
            note = f"arr[{mid}] ({val}) < {target} -> Geser kiri: low = {mid + 1}"
        else:
            status = "LEFT"
            note = f"arr[{mid}] ({val}) > {target} -> Geser kanan: high = {mid - 1}"

        steps.append(
            {
                "step": step_no,
                "low": low,
                "mid": mid,
                "high": high,
                "low_val": int(arr[low]),
                "mid_val": val,
                "high_val": int(arr[high]),
                "active_len": active_len,
                "status": status,
                "note": note,
            }
        )
        if val == target:
            break
        if val < target:
            low = mid + 1
        else:
            high = mid - 1
        step_no += 1

    if not steps or steps[-1]["status"] != "FOUND":
        steps.append(
            {
                "step": step_no,
                "low": low,
                "mid": -1,
                "high": high,
                "low_val": int(arr[low]) if 0 <= low < len(arr) else None,
                "mid_val": None,
                "high_val": int(arr[high]) if 0 <= high < len(arr) else None,
                "active_len": 0,
                "status": "NOT_FOUND",
                "note": f"low ({low}) > high ({high}) -> Target {target} tidak ditemukan!",
            }
        )
    return steps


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
    fn: Callable[[], object], batches: int = 10, inner_repeats: int = 250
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


def render_step_visualizer(steps: List[Dict[str, Any]], total_n: int, target_val: int, key_label: str) -> None:
    """Merender simulator interaktif langkah-demi-langkah (Iteratif vs Call Stack Rekursif)."""
    payload = json.dumps({"steps": steps, "total_n": total_n, "target": target_val, "key_label": key_label})
    html_code = f"""
<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8"/>
<style>
  * {{ box-sizing: border-box; font-family: system-ui, -apple-system, sans-serif; }}
  body {{ margin: 0; padding: 4px; background: transparent; color: #e2e8f0; }}
  .card {{
    background: #0f172a; border: 1px solid #334155; border-radius: 12px;
    padding: 14px 16px;
  }}
  .top-row {{
    display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 10px;
    margin-bottom: 12px;
  }}
  .controls {{ display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }}
  button {{
    background: #1e293b; color: #f8fafc; border: 1px solid #475569; border-radius: 8px;
    padding: 6px 11px; font-size: 12.5px; font-weight: 600; cursor: pointer;
  }}
  button:hover {{ background: #334155; }}
  button.primary {{ background: #0f766e; border-color: #14b8a6; }}
  button.primary:hover {{ background: #0d9488; }}
  .badge {{
    padding: 4px 10px; border-radius: 999px; font-size: 12px; font-weight: 700;
    background: #1e293b; border: 1px solid #475569;
  }}
  .badge.found {{ background: #064e3b; color: #6ee7b7; border-color: #10b981; }}
  .badge.miss {{ background: #7f1d1d; color: #fca5a5; border-color: #ef4444; }}
  .bar-wrap {{
    position: relative; height: 38px; background: #1e293b; border-radius: 8px;
    border: 1px solid #334155; overflow: hidden; margin-bottom: 10px;
  }}
  .bar-active {{
    position: absolute; top: 0; bottom: 0; background: rgba(20, 184, 166, 0.28);
    border-left: 3px solid #38bdf8; border-right: 3px solid #a855f7;
    transition: left 0.25s ease, width 0.25s ease;
  }}
  .bar-mid {{
    position: absolute; top: 2px; bottom: 2px; width: 4px; background: #f59e0b;
    box-shadow: 0 0 8px #f59e0b; transition: left 0.25s ease;
  }}
  .bar-labels {{
    display: flex; justify-content: space-between; font-size: 11.5px; color: #94a3b8; margin-bottom: 10px;
  }}
  .grid-2 {{ display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }}
  @media (max-width: 720px) {{ .grid-2 {{ grid-template-columns: 1fr; }} }}
  .panel {{
    background: #1e293b; border: 1px solid #334155; border-radius: 10px; padding: 10px 12px;
  }}
  .panel h4 {{ margin: 0 0 8px 0; font-size: 12.5px; color: #5eead4; text-transform: uppercase; letter-spacing: 0.5px; }}
  .kv-row {{ display: flex; justify-content: space-between; font-size: 12.5px; padding: 3px 0; border-bottom: 1px dashed #334155; }}
  .stack-box {{ display: flex; flex-direction: column-reverse; gap: 4px; max-height: 140px; overflow-y: auto; }}
  .stack-frame {{
    background: #0f172a; border-left: 3px solid #f43f5e; padding: 4px 8px;
    border-radius: 5px; font-family: monospace; font-size: 11.5px; color: #fecdd3;
  }}
  .stack-frame.top {{ border-left-color: #f59e0b; color: #fde68a; font-weight: 700; }}
  .note {{
    margin-top: 10px; padding: 8px 10px; border-radius: 8px; background: #020617;
    border: 1px solid #334155; font-family: monospace; font-size: 12px; color: #e2e8f0;
  }}
</style>
</head>
<body>
<div class="card">
  <div class="top-row">
    <div class="controls">
      <button class="primary" id="btnPlay" onclick="togglePlay()">▶ Putar</button>
      <button onclick="goStep(0)">⏮ Awal</button>
      <button onclick="goStep(cur - 1)">◀ Prev</button>
      <button onclick="goStep(cur + 1)">Next ▶</button>
      <button onclick="goStep(DATA.steps.length - 1)">Akhir ⏭</button>
      <label style="font-size:12px; color:#94a3b8; margin-left:6px;">
        Kecepatan: <input id="spd" type="range" min="200" max="1400" value="700" step="100" style="width:80px; vertical-align:middle;"/>
      </label>
    </div>
    <div>
      <span id="stepBadge" class="badge">Langkah 1 / 1</span>
      <span id="statusBadge" class="badge">MENCARI</span>
    </div>
  </div>

  <div class="bar-wrap">
    <div id="barActive" class="bar-active"></div>
    <div id="barMid" class="bar-mid"></div>
  </div>
  <div class="bar-labels">
    <span>Indeks 0</span>
    <span id="lblActive">Ruang pencarian aktif: -</span>
    <span>Indeks {(total_n - 1):,}</span>
  </div>

  <div class="grid-2">
    <div class="panel">
      <h4>Iteratif (Space: O(1) — Variabel Tetap)</h4>
      <div class="kv-row"><span>Kunci Target ({key_label})</span><strong id="itTarget">-</strong></div>
      <div class="kv-row"><span style="color:#38bdf8;">low (batas kiri)</span><strong id="itLow">-</strong></div>
      <div class="kv-row"><span style="color:#f59e0b;">mid (titik tengah)</span><strong id="itMid">-</strong></div>
      <div class="kv-row"><span style="color:#c084fc;">high (batas kanan)</span><strong id="itHigh">-</strong></div>
      <div class="kv-row"><span>Nilai arr[mid]</span><strong id="itVal">-</strong></div>
    </div>
    <div class="panel">
      <h4>Rekursif (Space: O(log n) — Call Stack: <span id="stackDepth">0</span> frame)</h4>
      <div id="stackBox" class="stack-box"></div>
    </div>
  </div>

  <div id="stepNote" class="note">Siap menjalankan trace...</div>
</div>

<script>
const DATA = {payload};
let cur = 0;
let timer = null;

function render() {{
  const s = DATA.steps[cur];
  const n = Math.max(DATA.total_n, 1);
  document.getElementById("stepBadge").textContent = `Langkah ${{s.step}} / ${{DATA.steps.length}}`;
  const stEl = document.getElementById("statusBadge");
  stEl.textContent = s.status;
  stEl.className = "badge " + (s.status === "FOUND" ? "found" : s.status === "NOT_FOUND" ? "miss" : "");

  const barActive = document.getElementById("barActive");
  const barMid = document.getElementById("barMid");
  if (s.active_len > 0) {{
    const leftPct = (s.low / n) * 100;
    const widthPct = Math.max((s.active_len / n) * 100, 0.8);
    barActive.style.display = "block";
    barActive.style.left = leftPct + "%";
    barActive.style.width = Math.min(widthPct, 100 - leftPct) + "%";
    barMid.style.display = "block";
    barMid.style.left = ((s.mid / n) * 100) + "%";
  }} else {{
    barActive.style.display = "none";
    barMid.style.display = "none";
  }}

  document.getElementById("lblActive").textContent =
    `Ruang aktif: ${{s.active_len.toLocaleString()}} baris (${{((s.active_len / n) * 100).toFixed(2)}}%)`;
  document.getElementById("itTarget").textContent = DATA.target;
  document.getElementById("itLow").textContent = s.low + (s.low_val !== null ? ` (val: ${{s.low_val}})` : "");
  document.getElementById("itMid").textContent = s.mid >= 0 ? s.mid : "-";
  document.getElementById("itHigh").textContent = s.high + (s.high_val !== null ? ` (val: ${{s.high_val}})` : "");
  document.getElementById("itVal").textContent = s.mid_val !== null ? s.mid_val : "-";

  const stackSteps = DATA.steps.slice(0, cur + 1);
  document.getElementById("stackDepth").textContent = stackSteps.length;
  document.getElementById("stackBox").innerHTML = stackSteps.map((st, idx) => {{
    const cls = idx === stackSteps.length - 1 ? "stack-frame top" : "stack-frame";
    return `<div class="${{cls}}">#${{st.step}} bs(low=${{st.low}}, high=${{st.high}}) &rarr; mid=${{st.mid}}</div>`;
  }}).join("");

  document.getElementById("stepNote").textContent = s.note;
}}

function goStep(idx) {{
  cur = Math.max(0, Math.min(idx, DATA.steps.length - 1));
  render();
}}

function stopPlay() {{
  if (timer) {{ clearInterval(timer); timer = null; }}
  document.getElementById("btnPlay").textContent = "▶ Putar";
}}

function togglePlay() {{
  if (timer) {{ stopPlay(); return; }}
  if (cur >= DATA.steps.length - 1) cur = 0;
  document.getElementById("btnPlay").textContent = "⏸ Jeda";
  const delay = Number(document.getElementById("spd").value || 700);
  timer = setInterval(() => {{
    if (cur < DATA.steps.length - 1) {{
      cur++;
      render();
    }} else {{
      stopPlay();
    }}
  }}, delay);
}}

render();
</script>
</body>
</html>
"""
    components.html(html_code, height=405, scrolling=False)


# ==============================================================================
# 4. ANTARMUKA STREAMLIT INTERAKTIF
# ==============================================================================

st.title("Analisis Kompleksitas Algoritma: Binary Search Iteratif vs Rekursif")
st.markdown(
    '<span class="pill-badge">O(log n) Binary Search</span>'
    '<span class="pill-badge">Iteratif vs Rekursif</span>'
    '<span class="pill-badge">Hotel Booking Demand (Kaggle)</span>',
    unsafe_allow_html=True,
)
st.caption(
    "Kelompok: **Eky Ayu Veriska**, **Duta Sekar Alim**, **Dini Fajrina Uyun Nurjanainah** | "
    "S-1 Sains Data, Fakultas Informatika, Universitas Telkom"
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

    st.divider()
    st.header("2. Tautan Proyek")
    st.markdown("- [GitHub Repository](https://github.com/Ayuve/hotel-booking-binary-search)")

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
        "1. Simulator & Pencarian Live",
        "2. Benchmark & Eksplorasi Skala",
        "3. Cleaning & EDA Interaktif",
        "4. Teori, Kode & Tim",
    ]
)

# ==============================================================================
# TAB 1: SIMULATOR STEP-BY-STEP & PENCARIAN LIVE
# ==============================================================================
with tab1:
    st.subheader("Simulasi Pencarian Booking & Visualisasi Langkah Binary Search")

    # Preset skenario cepat
    p_col1, p_col2, p_col3, p_col4 = st.columns(4)
    preset_clicked: Optional[str] = None
    if p_col1.button("⚡ Best Case (Target di Tengah)", use_container_width=True):
        preset_clicked = "best"
    if p_col2.button("💥 Worst Case (Tidak Ketemu)", use_container_width=True):
        preset_clicked = "worst"
    if p_col3.button("📅 Tanggal Sibuk (2016-07-15)", use_container_width=True):
        preset_clicked = "busy_day"
    if p_col4.button("🗓️ Rentang 1 Minggu (2016-07-15..21)", use_container_width=True):
        preset_clicked = "week_range"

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

    is_date = kunci.startswith("Tanggal")
    sub_df = (df_by_date if is_date else df_by_lead).iloc[:n_pakai]
    sub_arr = (arr_dates if is_date else arr_leads)[:n_pakai]

    if is_date:
        min_dt = datetime.date.fromisoformat(sub_df["arrival_date"].iloc[0])
        max_dt = datetime.date.fromisoformat(sub_df["arrival_date"].iloc[-1])
        default_dt = datetime.date(2016, 7, 15)
        if not (min_dt <= default_dt <= max_dt):
            default_dt = min_dt + (max_dt - min_dt) // 2

        if mode_cari.startswith("Rentang"):
            d_col1, d_col2 = st.columns(2)
            dt_start = d_col1.date_input("Tanggal Awal", value=default_dt, min_value=min_dt, max_value=max_dt)
            dt_end_def = min(max_dt, default_dt + datetime.timedelta(days=6))
            dt_end = d_col2.date_input("Tanggal Akhir", value=dt_end_def, min_value=min_dt, max_value=max_dt)
            if dt_start > dt_end:
                st.error("Tanggal Awal tidak boleh lebih besar dari Tanggal Akhir.")
                st.stop()
            val_start = int(dt_start.strftime("%Y%m%d"))
            val_end = int(dt_end.strftime("%Y%m%d"))
        else:
            dt_single = st.date_input("Pilih Tanggal Kedatangan", value=default_dt, min_value=min_dt, max_value=max_dt)
            val_start = val_end = int(dt_single.strftime("%Y%m%d"))
    else:
        min_lt = int(sub_arr[0])
        max_lt = int(sub_arr[-1])
        if mode_cari.startswith("Rentang"):
            l_col1, l_col2 = st.columns(2)
            val_start = int(l_col1.number_input("Lead Time Minimum (hari)", min_value=min_lt, max_value=max_lt, value=min(30, max_lt), step=1))
            val_end = int(l_col2.number_input("Lead Time Maksimum (hari)", min_value=min_lt, max_value=max_lt, value=min(60, max_lt), step=1))
            if val_start > val_end:
                st.error("Lead Time Minimum tidak boleh lebih besar dari Maksimum.")
                st.stop()
        else:
            val_start = val_end = int(
                st.number_input("Target Lead Time (hari)", min_value=min_lt, max_value=max_lt, value=min(30, max_lt), step=1)
            )

    run_manual = st.button("Jalankan Pencarian Binary Search", type="primary")

    if run_manual or preset_clicked is not None:
        trace_arr = sub_arr
        trace_df = sub_df
        trace_key_lbl = "arrival_date" if is_date else "lead_time"

        if preset_clicked == "best":
            q_start = q_end = int(trace_arr[(len(trace_arr) - 1) // 2])
            sim_label = f"⚡ Best Case (Target tepat di indeks tengah: {q_start})"
        elif preset_clicked == "worst":
            q_start = q_end = -1
            sim_label = "💥 Worst Case (Target = -1, tidak ada di dataset)"
        elif preset_clicked == "busy_day":
            trace_df = df_by_date.iloc[:n_pakai]
            trace_arr = arr_dates[:n_pakai]
            trace_key_lbl = "arrival_date"
            q_start = q_end = 20160715
            sim_label = "📅 Studi Kasus: Tanggal 2016-07-15"
        elif preset_clicked == "week_range":
            trace_df = df_by_date.iloc[:n_pakai]
            trace_arr = arr_dates[:n_pakai]
            trace_key_lbl = "arrival_date"
            q_start, q_end = 20160715, 20160721
            sim_label = "🗓️ Studi Kasus: Rentang 2016-07-15 s.d. 2016-07-21"
        else:
            q_start, q_end = int(val_start), int(val_end)
            sim_label = f"🔎 Kueri Kustom ({trace_key_lbl}: {q_start} s.d. {q_end})"

        reps = 200
        t0 = time.perf_counter_ns()
        for _ in range(reps):
            l_it, r_it = cari_rentang_iteratif(trace_arr, q_start, q_end)
        dt_it_ns = (time.perf_counter_ns() - t0) / reps

        t0 = time.perf_counter_ns()
        for _ in range(reps):
            l_rec, r_rec = cari_rentang_rekursif(trace_arr, q_start, q_end)
        dt_rec_ns = (time.perf_counter_ns() - t0) / reps

        _, _, range_comps = cari_rentang_iteratif_counted(trace_arr, q_start, q_end)
        _, comps_single = binary_search_iteratif_counted(trace_arr, q_start)
        assert (l_it, r_it) == (l_rec, r_rec)

        st.session_state["last_search"] = {
            "sim_label": sim_label,
            "trace_steps": binary_search_trace(trace_arr, q_start),
            "total_n": len(trace_arr),
            "target": q_start,
            "key_lbl": trace_key_lbl,
            "l_it": l_it,
            "r_it": r_it,
            "dt_it_ns": dt_it_ns,
            "dt_rec_ns": dt_rec_ns,
            "comps_single": comps_single,
            "range_comps": range_comps,
            "hasil_df": trace_df.iloc[l_it:r_it].copy(),
        }

    if "last_search" in st.session_state:
        res = st.session_state["last_search"]
        st.info(res["sim_label"])
        m1, m2, m3, m4 = st.columns(4)
        m1.metric("Booking Ditemukan", f"{len(res['hasil_df']):,} baris")
        m2.metric("Waktu Iteratif (Range)", f"{res['dt_it_ns'] / 1000:.3f} µs")
        m3.metric("Waktu Rekursif (Range)", f"{res['dt_rec_ns'] / 1000:.3f} µs")
        m4.metric("Langkah Exact / Range", f"{res['comps_single']} / {res['range_comps']} cmp")

        st.markdown("#### Simulator Langkah Binary Search (Play / Step / Call Stack)")
        render_step_visualizer(res["trace_steps"], res["total_n"], res["target"], res["key_lbl"])

        hasil = res["hasil_df"]
        if len(hasil) == 0:
            st.warning("Tidak ada baris booking yang cocok (sehingga algoritma menuntaskan pencarian penuh hingga batas habis).")
        else:
            # Filter interaktif pada hasil yang ditemukan
            f_col1, f_col2 = st.columns(2)
            hotel_opts = sorted(hasil["hotel"].dropna().unique().tolist()) if "hotel" in hasil.columns else []
            sel_hotels = f_col1.multiselect("Filter Jenis Hotel pada Hasil", hotel_opts, default=hotel_opts)
            cancel_opt = f_col2.radio("Status Pembatalan", ["Semua", "Tidak Cancel (0)", "Canceled (1)"], horizontal=True)

            filtered = hasil
            if sel_hotels and "hotel" in filtered.columns:
                filtered = filtered[filtered["hotel"].isin(sel_hotels)]
            if cancel_opt == "Tidak Cancel (0)":
                filtered = filtered[filtered["is_canceled"] == 0]
            elif cancel_opt == "Canceled (1)":
                filtered = filtered[filtered["is_canceled"] == 1]

            st.success(
                f"Terverifikasi identik (Iteratif == Rekursif) pada indeks [{res['l_it']:,} : {res['r_it']:,}). "
                f"Menampilkan {len(filtered):,} baris | Rata-rata ADR: {filtered['adr'].mean() if len(filtered) else 0:.2f} | "
                f"Estimasi Revenue: {filtered['est_revenue'].sum():,.2f}"
            )

            if len(filtered) > 0 and "hotel" in filtered.columns:
                grp_col = "arrival_date" if res["key_lbl"] == "arrival_date" else "lead_time"
                agg = (
                    filtered.groupby([grp_col, "hotel"], as_index=False)
                    .agg(Jumlah_Booking=("adr", "count"), Rata_ADR=("adr", "mean"))
                )
                ch = (
                    alt.Chart(agg)
                    .mark_bar()
                    .encode(
                        x=alt.X(f"{grp_col}:O" if grp_col == "arrival_date" else f"{grp_col}:Q", title=grp_col),
                        y=alt.Y("Jumlah_Booking:Q", title="Jumlah Booking"),
                        color=alt.Color("hotel:N", title="Hotel"),
                        tooltip=[grp_col, "hotel", "Jumlah_Booking", alt.Tooltip("Rata_ADR:Q", format=".2f")],
                    )
                    .properties(height=240, title="Ringkasan Interaktif Hasil Pencarian (Arahkan Kursor untuk Detail)")
                    .interactive()
                )
                st.altair_chart(ch, use_container_width=True)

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
            cols_avail = [c for c in cols_show if c in filtered.columns]
            st.dataframe(filtered[cols_avail].head(500), use_container_width=True)
            st.download_button(
                "Unduh Hasil Pencarian (CSV)",
                data=filtered[cols_avail].to_csv(index=False).encode("utf-8"),
                file_name="hasil_pencarian_binary_search.csv",
                mime="text/csv",
            )
    else:
        st.info("Klik salah satu tombol **Preset Skenario** atau **Jalankan Pencarian Binary Search** di atas untuk melihat animasi langkah & hasilnya.")

# ==============================================================================
# TAB 2: BENCHMARK & EKSPLORASI SKALA INTERAKTIF (ALTAIR)
# ==============================================================================
with tab2:
    st.subheader("Benchmark Interaktif (Hover Grafik, Pilih Kurva & Simulasi Skala Besar)")

    # Kalkulator skala interaktif langsung (selalu aktif tanpa harus tunggu benchmark)
    with st.expander("Kalkulator Perbandingan Langkah Teoretis: Binary Search O(log n) vs Linear Search O(n)", expanded=True):
        n_sim = st.select_slider(
            "Geser Ukuran Data (n baris)",
            options=[100, 1_000, 10_000, 86_637, 100_000, 1_000_000, 10_000_000, 100_000_000],
            value=86_637,
            format_func=lambda x: f"{x:,}",
        )
        bin_steps = int(math.floor(math.log2(n_sim))) + 1
        k1, k2, k3 = st.columns(3)
        k1.metric("Maks. Langkah Binary Search", f"{bin_steps} langkah")
        k2.metric("Maks. Langkah Linear Search", f"{n_sim:,} langkah")
        k3.metric("Rasio Penghematan Langkah", f"{n_sim / bin_steps:,.0f}x lebih sedikit")

    b_col1, b_col2 = st.columns([2, 1])
    kunci_bench = b_col1.selectbox("Pilih Kunci Uji Benchmark", ["arrival_date_int", "lead_time"])
    batches = b_col2.number_input("Jumlah Batch Median/IQR", min_value=5, max_value=20, value=10, step=1)

    if st.button("Jalankan Benchmark Multi-Ukuran n", type="primary"):
        target_arr = arr_dates if kunci_bench == "arrival_date_int" else arr_leads
        with st.spinner("Mengukur waktu eksekusi, pita IQR, memori puncak, dan kurva O(log n)..."):
            df_bench = run_benchmark(target_arr, key_name=kunci_bench, batches=int(batches), inner_repeats=250)
        st.session_state["df_bench"] = df_bench
        st.session_state["kunci_bench"] = kunci_bench

    if "df_bench" in st.session_state:
        df_b = st.session_state["df_bench"].copy()
        k_lbl = st.session_state["kunci_bench"]
        s_it, _, r2_it, _ = r2_log_fit(df_b["n"], df_b["Worst_It_ns"])
        s_rec, _, r2_rec, _ = r2_log_fit(df_b["n"], df_b["Worst_Rec_ns"])

        r_col1, r_col2, r_col3 = st.columns(3)
        r_col1.metric("Fit O(log₂ n) Iteratif", f"R² = {r2_it:.4f}", f"Slope {s_it:.3f} µs/bit")
        r_col2.metric("Fit O(log₂ n) Rekursif", f"R² = {r2_rec:.4f}", f"Slope {s_rec:.3f} µs/bit")
        max_spd = df_b["Speedup_It_vs_Linear"].iloc[-1]
        r_col3.metric(f"Speedup vs Linear (n={df_b['n'].iloc[-1]:,})", f"{max_spd:,.1f}x lebih cepat")

        opt_c1, opt_c2 = st.columns([3, 1])
        skala_x = opt_c2.radio("Skala Sumbu X", ["log", "linear"], horizontal=True)
        kurva_pilihan = opt_c1.multiselect(
            "Pilih Kurva Waktu yang Ditampilkan (Arahkan Kursor pada Grafik)",
            ["Best Iteratif", "Best Rekursif", "Worst Iteratif", "Worst Rekursif", "Average Iteratif", "Range Iteratif", "Linear O(n)"],
            default=["Best Iteratif", "Worst Iteratif", "Worst Rekursif", "Range Iteratif"],
        )

        col_map = {
            "Best Iteratif": "Best_It_ns",
            "Best Rekursif": "Best_Rec_ns",
            "Worst Iteratif": "Worst_It_ns",
            "Worst Rekursif": "Worst_Rec_ns",
            "Average Iteratif": "Avg_It_ns",
            "Range Iteratif": "Range_It_ns",
            "Linear O(n)": "Linear_Last_ns",
        }
        if kurva_pilihan:
            plot_df = df_b[["n", "Comps_Worst_Iter", "Speedup_It_vs_Linear"]].copy()
            for lbl in kurva_pilihan:
                plot_df[lbl] = (df_b[col_map[lbl]] / 1000.0).round(4)
            melted = plot_df.melt(
                id_vars=["n", "Comps_Worst_Iter", "Speedup_It_vs_Linear"],
                value_vars=kurva_pilihan,
                var_name="Algoritma",
                value_name="Waktu_us",
            )
            chart_time = (
                alt.Chart(melted)
                .mark_line(point=True)
                .encode(
                    x=alt.X("n:Q", scale=alt.Scale(type=skala_x), title=f"Ukuran Input n ({skala_x})"),
                    y=alt.Y("Waktu_us:Q", scale=alt.Scale(type="log" if "Linear O(n)" in kurva_pilihan else "linear"), title="Running Time (µs)"),
                    color=alt.Color("Algoritma:N"),
                    tooltip=[
                        alt.Tooltip("n:Q", format=","),
                        "Algoritma:N",
                        alt.Tooltip("Waktu_us:Q", title="Waktu (µs)", format=".4f"),
                        alt.Tooltip("Comps_Worst_Iter:Q", title="Perbandingan"),
                        alt.Tooltip("Speedup_It_vs_Linear:Q", title="Speedup vs O(n)"),
                    ],
                )
                .properties(height=360, title=f"Perbandingan Interaktif Running Time ({k_lbl})")
                .interactive()
            )
            st.altair_chart(chart_time, use_container_width=True)

        mem_df = pd.DataFrame(
            {
                "n": df_b["n"],
                "Iteratif O(1)": df_b["Mem_It_Bytes"],
                "Rekursif O(log n)": df_b["Mem_Rec_Bytes"],
            }
        ).melt(id_vars=["n"], var_name="Versi", value_name="Bytes")
        chart_mem = (
            alt.Chart(mem_df)
            .mark_line(point=True)
            .encode(
                x=alt.X("n:Q", scale=alt.Scale(type="log"), title="Ukuran Input n (log)"),
                y=alt.Y("Bytes:Q", title="Peak Traced Memory (Bytes)"),
                color="Versi:N",
                tooltip=[alt.Tooltip("n:Q", format=","), "Versi:N", "Bytes:Q"],
            )
            .properties(height=260, title="Pemakaian Memori Puncak Interaktif (tracemalloc)")
            .interactive()
        )
        st.altair_chart(chart_mem, use_container_width=True)

        with st.expander("Lihat Tabel Hasil Benchmark Lengkap & Unduh CSV"):
            st.dataframe(df_b, use_container_width=True)
            st.download_button(
                "Unduh Hasil Benchmark (CSV)",
                data=df_b.to_csv(index=False).encode("utf-8"),
                file_name=f"benchmark_binary_search_{k_lbl}.csv",
                mime="text/csv",
            )
    else:
        st.info("Klik tombol **Jalankan Benchmark Multi-Ukuran n** untuk melihat grafik hover interaktif dan tabel lengkap.")

# ==============================================================================
# TAB 3: AUDIT DATA CLEANING & EDA INTERAKTIF
# ==============================================================================
with tab3:
    st.subheader("Audit Data Cleaning & Eksplorasi Data Interaktif")
    e_col1, e_col2 = st.columns(2)
    h_opts = sorted(df_clean["hotel"].dropna().unique().tolist()) if "hotel" in df_clean.columns else []
    y_opts = sorted(df_clean["arrival_date_year"].unique().tolist())
    sel_h_eda = e_col1.multiselect("Filter Hotel", h_opts, default=h_opts, key="eda_h")
    sel_y_eda = e_col2.multiselect("Filter Tahun Kedatangan", y_opts, default=y_opts, key="eda_y")

    eda_df = df_clean[df_clean["arrival_date_year"].isin(sel_y_eda)] if sel_y_eda else df_clean
    if sel_h_eda and "hotel" in eda_df.columns:
        eda_df = eda_df[eda_df["hotel"].isin(sel_h_eda)]

    if len(eda_df) > 0:
        eda_ym = eda_df.assign(Bulan=eda_df["arrival_date"].str.slice(0, 7))
        grp_cols = ["Bulan", "hotel"] if "hotel" in eda_ym.columns else ["Bulan"]
        monthly_eda = eda_ym.groupby(grp_cols, as_index=False).agg(Jumlah=("adr", "count"), Rata_ADR=("adr", "mean"))
        ch_month = (
            alt.Chart(monthly_eda)
            .mark_line(point=True)
            .encode(
                x=alt.X("Bulan:O", title="Bulan Kedatangan"),
                y=alt.Y("Jumlah:Q", title="Jumlah Booking"),
                color="hotel:N" if "hotel" in monthly_eda.columns else alt.value("#0f766e"),
                tooltip=grp_cols + ["Jumlah", alt.Tooltip("Rata_ADR:Q", format=".2f")],
            )
            .properties(height=280, title="Tren Volume Booking Bulanan (Hover & Zoom)")
            .interactive()
        )
        st.altair_chart(ch_month, use_container_width=True)

        lt_bins = eda_df.assign(
            Status=eda_df["is_canceled"].map({0: "Tidak Cancel (0)", 1: "Canceled (1)"})
        )
        ch_lt = (
            alt.Chart(lt_bins)
            .mark_bar(opacity=0.65)
            .encode(
                x=alt.X("lead_time:Q", bin=alt.Bin(maxbins=35), title="Lead Time (hari)"),
                y=alt.Y("count():Q", stack=None, title="Frekuensi"),
                color="Status:N",
                tooltip=["Status:N", alt.Tooltip("count():Q", title="Jumlah Booking")],
            )
            .properties(height=260, title="Distribusi Lead Time Berdasarkan Status Pembatalan")
            .interactive()
        )
        st.altair_chart(ch_lt, use_container_width=True)
    else:
        st.warning("Tidak ada data sesuai filter tahun/hotel yang dipilih.")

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

# ==============================================================================
# TAB 4: ANALISIS TEORETIS, KODE & PROFIL KELOMPOK
# ==============================================================================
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
