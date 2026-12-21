"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  BarController,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  Tooltip,
} from "chart.js";
import { Bar } from "react-chartjs-2";
import {
  binarySearchIteratifCounted,
  binarySearchTrace,
  cariRentangIteratif,
  cariRentangRekursif,
  dateStrToInt,
  formatDateInt,
} from "@/lib/binarySearch";
import type { AnalysisData, BookingsPayload, CompactBookingTuple, TraceStep } from "@/lib/types";

ChartJS.register(BarController, CategoryScale, LinearScale, BarElement, Tooltip, Legend);

interface Props {
  analysis: AnalysisData;
}

interface SearchResult {
  simLabel: string;
  keyLbl: "arrival_date" | "lead_time";
  targetVal: number;
  totalN: number;
  lIt: number;
  rIt: number;
  compsSingle: number;
  rangeComps: number;
  steps: TraceStep[];
  rows: CompactBookingTuple[];
}

export default function SimulatorTab({ analysis }: Props) {
  const [bookings, setBookings] = useState<BookingsPayload | null>(null);
  const [loadErr, setLoadErr] = useState<string | null>(null);

  const [keyType, setKeyType] = useState<"arrival_date" | "lead_time">("arrival_date");
  const [mode, setMode] = useState<"range" | "single">("range");
  const [nSubset, setNSubset] = useState<number>(analysis.meta.clean_rows);

  const [dateStart, setDateStart] = useState<string>("2016-07-01");
  const [dateEnd, setDateEnd] = useState<string>("2016-07-07");
  const [dateSingle, setDateSingle] = useState<string>("2016-07-15");

  const [leadStart, setLeadStart] = useState<number>(30);
  const [leadEnd, setLeadEnd] = useState<number>(60);
  const [leadSingle, setLeadSingle] = useState<number>(30);

  const [result, setResult] = useState<SearchResult | null>(null);
  const [curStep, setCurStep] = useState<number>(0);
  const [playing, setPlaying] = useState<boolean>(false);
  const [speedMs, setSpeedMs] = useState<number>(650);

  const [selectedHotel, setSelectedHotel] = useState<string>("ALL");
  const [cancelFilter, setCancelFilter] = useState<"ALL" | "0" | "1">("ALL");

  useEffect(() => {
    let active = true;
    fetch("/data/bookings_date.json")
      .then((res) => {
        if (!res.ok) throw new Error(`Gagal memuat data (${res.status})`);
        return res.json();
      })
      .then((data: BookingsPayload) => {
        if (!active) return;
        setBookings(data);
        setNSubset(data.rows.length);
      })
      .catch((err) => {
        if (!active) return;
        setLoadErr(String(err));
      });
    return () => {
      active = false;
    };
  }, []);

  const prepared = useMemo(() => {
    if (!bookings) return null;
    const rows = bookings.rows;
    const arrDates = rows.map((r) => r[1]);
    const leadIdx = rows.map((_, i) => i).sort((a, b) => rows[a][2] - rows[b][2]);
    const arrLeads = leadIdx.map((i) => rows[i][2]);
    return { rows, arrDates, leadIdx, arrLeads };
  }, [bookings]);

  const executeSearch = (preset?: "best" | "worst" | "busy_day" | "week_range") => {
    if (!prepared || !bookings) return;
    setPlaying(false);

    const activeDateMode = preset === "busy_day" || preset === "week_range" ? true : keyType === "arrival_date";
    const subLen = Math.max(1, Math.min(nSubset, prepared.rows.length));

    const traceArr = activeDateMode
      ? prepared.arrDates.slice(0, subLen)
      : prepared.arrLeads.slice(0, subLen);
    const keyLbl: "arrival_date" | "lead_time" = activeDateMode ? "arrival_date" : "lead_time";

    let qStart = 0;
    let qEnd = 0;
    let simLabel = "";

    if (preset === "best") {
      qStart = qEnd = traceArr[(traceArr.length - 1) >> 1];
      const disp = activeDateMode ? formatDateInt(qStart) : `${qStart} hari`;
      simLabel = `Best Case — Target tepat berada di indeks tengah (${disp})`;
    } else if (preset === "worst") {
      qStart = qEnd = -1;
      simLabel = "Worst Case — Target (-1) tidak ditemukan hingga ruang pencarian habis";
    } else if (preset === "busy_day") {
      setKeyType("arrival_date");
      setMode("single");
      setDateSingle("2016-07-15");
      qStart = qEnd = 20160715;
      simLabel = "Studi Kasus 1: Pencarian Tanggal Tunggal 2016-07-15";
    } else if (preset === "week_range") {
      setKeyType("arrival_date");
      setMode("range");
      setDateStart("2016-07-01");
      setDateEnd("2016-07-07");
      qStart = 20160701;
      qEnd = 20160707;
      simLabel = "Studi Kasus 2: Pencarian Rentang Tanggal 2016-07-01 s.d. 2016-07-07";
    } else if (activeDateMode) {
      if (mode === "range") {
        qStart = dateStrToInt(dateStart <= dateEnd ? dateStart : dateEnd);
        qEnd = dateStrToInt(dateStart <= dateEnd ? dateEnd : dateStart);
        simLabel = `Kueri Rentang Tanggal: ${formatDateInt(qStart)} s.d. ${formatDateInt(qEnd)}`;
      } else {
        qStart = qEnd = dateStrToInt(dateSingle);
        simLabel = `Kueri Tanggal Tunggal: ${formatDateInt(qStart)}`;
      }
    } else {
      if (mode === "range") {
        qStart = Math.min(leadStart, leadEnd);
        qEnd = Math.max(leadStart, leadEnd);
        simLabel = `Kueri Rentang Lead Time: ${qStart} s.d. ${qEnd} hari`;
      } else {
        qStart = qEnd = leadSingle;
        simLabel = `Kueri Lead Time Tunggal: ${qStart} hari`;
      }
    }

    const itRes = cariRentangIteratif(traceArr, qStart, qEnd);
    const recRes = cariRentangRekursif(traceArr, qStart, qEnd);
    if (itRes.left !== recRes.left || itRes.right !== recRes.right) {
      throw new Error("Mismatch Iteratif vs Rekursif");
    }
    const exactSingle = binarySearchIteratifCounted(traceArr, qStart);
    const fmt = activeDateMode ? formatDateInt : (v: number) => `${v} hr`;
    const steps = binarySearchTrace(traceArr, qStart, fmt);

    const matchedRows: CompactBookingTuple[] = activeDateMode
      ? prepared.rows.slice(itRes.left, itRes.right)
      : prepared.leadIdx.slice(itRes.left, itRes.right).map((idx) => prepared.rows[idx]);

    setSelectedHotel("ALL");
    setCancelFilter("ALL");
    setResult({
      simLabel,
      keyLbl,
      targetVal: qStart,
      totalN: traceArr.length,
      lIt: itRes.left,
      rIt: itRes.right,
      compsSingle: exactSingle.comps,
      rangeComps: itRes.comps,
      steps,
      rows: matchedRows,
    });
    setCurStep(0);
  };

  useEffect(() => {
    if (prepared && !result) {
      executeSearch("week_range");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prepared]);

  useEffect(() => {
    if (!playing || !result) return;
    const id = setInterval(() => {
      setCurStep((prev) => {
        if (prev >= result.steps.length - 1) {
          setPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, speedMs);
    return () => clearInterval(id);
  }, [playing, speedMs, result]);

  const filteredRows = useMemo(() => {
    if (!result || !bookings) return [];
    return result.rows.filter((r) => {
      const hotelName = bookings.hotels[r[0]];
      if (selectedHotel !== "ALL" && hotelName !== selectedHotel) return false;
      if (cancelFilter === "0" && r[6] !== 0) return false;
      if (cancelFilter === "1" && r[6] !== 1) return false;
      return true;
    });
  }, [result, bookings, selectedHotel, cancelFilter]);

  const summaryStats = useMemo(() => {
    if (filteredRows.length === 0) return { count: 0, avgAdr: 0, estRevenue: 0 };
    let adrSum = 0;
    let revSum = 0;
    for (const r of filteredRows) {
      adrSum += r[5];
      revSum += r[5] * r[3];
    }
    return {
      count: filteredRows.length,
      avgAdr: adrSum / filteredRows.length,
      estRevenue: revSum,
    };
  }, [filteredRows]);

  const chartData = useMemo(() => {
    if (!result || !bookings || filteredRows.length === 0) return null;
    const map = new Map<string, { city: number; resort: number }>();
    for (const r of filteredRows) {
      const label = result.keyLbl === "arrival_date" ? formatDateInt(r[1]) : `${r[2]} hr`;
      const hotelName = bookings.hotels[r[0]];
      const entry = map.get(label) ?? { city: 0, resort: 0 };
      if (hotelName === "City Hotel") entry.city += 1;
      else entry.resort += 1;
      map.set(label, entry);
    }
    const labels = Array.from(map.keys()).slice(0, 40);
    return {
      labels,
      datasets: [
        {
          label: "City Hotel",
          data: labels.map((l) => map.get(l)?.city ?? 0),
          backgroundColor: "#0f766e",
          borderRadius: 4,
        },
        {
          label: "Resort Hotel",
          data: labels.map((l) => map.get(l)?.resort ?? 0),
          backgroundColor: "#0284c7",
          borderRadius: 4,
        },
      ],
    };
  }, [result, bookings, filteredRows]);

  const downloadCsv = () => {
    if (!bookings || filteredRows.length === 0) return;
    const header = "hotel,arrival_date,lead_time,total_nights,total_guests,adr,is_canceled,market_segment,reservation_status\n";
    const body = filteredRows
      .map((r) =>
        [
          bookings.hotels[r[0]],
          formatDateInt(r[1]),
          r[2],
          r[3],
          r[4],
          r[5].toFixed(2),
          r[6],
          bookings.segments[r[7]],
          bookings.statuses[r[8]],
        ].join(",")
      )
      .join("\n");
    const blob = new Blob([header + body], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "hasil_pencarian_binary_search.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loadErr) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-800">
        Gagal memuat dataset terindeks: {loadErr}
      </div>
    );
  }

  if (!bookings || !prepared) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600 shadow-sm">
        Memuat {analysis.meta.clean_rows.toLocaleString("id-ID")} baris data hotel terindeks...
      </div>
    );
  }

  const step = result ? result.steps[curStep] ?? result.steps[0] : null;
  const stackSlice = result ? result.steps.slice(0, curStep + 1) : [];
  const fmtTarget = (v: number) =>
    v < 0 ? String(v) : result?.keyLbl === "arrival_date" ? formatDateInt(v) : `${v} hari`;

  return (
    <div className="space-y-6">
      {/* Controls Card */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-bold text-slate-900">
          Simulasi Pencarian Langsung pada {bookings.rows.length.toLocaleString("id-ID")} Data Reservasi
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Pilih salah satu skenario contoh atau tentukan tanggal / lead time sendiri untuk melihat proses langkah Binary Search secara langsung.
        </p>

        {/* Presets */}
        <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <button
            onClick={() => executeSearch("best")}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 hover:border-teal-600 hover:bg-teal-50 hover:text-teal-900"
          >
            Best Case (Target di Tengah)
          </button>
          <button
            onClick={() => executeSearch("worst")}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 hover:border-rose-600 hover:bg-rose-50 hover:text-rose-900"
          >
            Worst Case (Target Tidak Ada)
          </button>
          <button
            onClick={() => executeSearch("busy_day")}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 hover:border-teal-600 hover:bg-teal-50 hover:text-teal-900"
          >
            Studi 1: Tanggal 2016-07-15
          </button>
          <button
            onClick={() => executeSearch("week_range")}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 hover:border-teal-600 hover:bg-teal-50 hover:text-teal-900"
          >
            Studi 2: Rentang 1–7 Jul 2016
          </button>
        </div>

        {/* Custom Controls */}
        <div className="mt-5 grid gap-4 border-t border-slate-100 pt-4 md:grid-cols-3">
          <div>
            <label className="block text-xs font-bold text-slate-700">1. Kunci Pencarian (Data Terurut)</label>
            <div className="mt-2 flex flex-col gap-1.5 text-xs">
              <label className="flex items-center gap-2 text-slate-700">
                <input
                  type="radio"
                  checked={keyType === "arrival_date"}
                  onChange={() => setKeyType("arrival_date")}
                  className="accent-teal-700"
                />
                Tanggal Kedatangan (arrival_date)
              </label>
              <label className="flex items-center gap-2 text-slate-700">
                <input
                  type="radio"
                  checked={keyType === "lead_time"}
                  onChange={() => setKeyType("lead_time")}
                  className="accent-teal-700"
                />
                Lead Time (jarak hari pemesanan)
              </label>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700">2. Mode Pencarian</label>
            <div className="mt-2 flex flex-col gap-1.5 text-xs">
              <label className="flex items-center gap-2 text-slate-700">
                <input
                  type="radio"
                  checked={mode === "range"}
                  onChange={() => setMode("range")}
                  className="accent-teal-700"
                />
                Rentang Nilai / Tanggal (Range Search)
              </label>
              <label className="flex items-center gap-2 text-slate-700">
                <input
                  type="radio"
                  checked={mode === "single"}
                  onChange={() => setMode("single")}
                  className="accent-teal-700"
                />
                Satu Nilai / Tanggal (Exact Bounds)
              </label>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs font-bold text-slate-700">
              <span>3. Ukuran Sub-Dataset (n)</span>
              <span className="font-mono text-teal-700">{nSubset.toLocaleString("id-ID")} baris</span>
            </div>
            <input
              type="range"
              min={100}
              max={bookings.rows.length}
              step={100}
              value={nSubset}
              onChange={(e) => setNSubset(Number(e.target.value))}
              className="mt-3 w-full accent-teal-700"
            />
          </div>
        </div>

        {/* Input Values */}
        <div className="mt-4 flex flex-wrap items-end gap-3">
          {keyType === "arrival_date" ? (
            mode === "range" ? (
              <>
                <div>
                  <label className="block text-xs font-semibold text-slate-600">Tanggal Awal</label>
                  <input
                    type="date"
                    min={analysis.meta.min_date}
                    max={analysis.meta.max_date}
                    value={dateStart}
                    onChange={(e) => setDateStart(e.target.value)}
                    className="mt-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600">Tanggal Akhir</label>
                  <input
                    type="date"
                    min={analysis.meta.min_date}
                    max={analysis.meta.max_date}
                    value={dateEnd}
                    onChange={(e) => setDateEnd(e.target.value)}
                    className="mt-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900"
                  />
                </div>
              </>
            ) : (
              <div>
                <label className="block text-xs font-semibold text-slate-600">Tanggal Target</label>
                <input
                  type="date"
                  min={analysis.meta.min_date}
                  max={analysis.meta.max_date}
                  value={dateSingle}
                  onChange={(e) => setDateSingle(e.target.value)}
                  className="mt-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900"
                />
              </div>
            )
          ) : mode === "range" ? (
            <>
              <div>
                <label className="block text-xs font-semibold text-slate-600">Lead Time Minimum (hari)</label>
                <input
                  type="number"
                  min={analysis.meta.min_lead}
                  max={analysis.meta.max_lead}
                  value={leadStart}
                  onChange={(e) => setLeadStart(Number(e.target.value))}
                  className="mt-1 w-36 rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600">Lead Time Maksimum (hari)</label>
                <input
                  type="number"
                  min={analysis.meta.min_lead}
                  max={analysis.meta.max_lead}
                  value={leadEnd}
                  onChange={(e) => setLeadEnd(Number(e.target.value))}
                  className="mt-1 w-36 rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900"
                />
              </div>
            </>
          ) : (
            <div>
              <label className="block text-xs font-semibold text-slate-600">Target Lead Time (hari)</label>
              <input
                type="number"
                min={analysis.meta.min_lead}
                max={analysis.meta.max_lead}
                value={leadSingle}
                onChange={(e) => setLeadSingle(Number(e.target.value))}
                className="mt-1 w-36 rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900"
              />
            </div>
          )}

          <button
            onClick={() => executeSearch()}
            className="rounded-lg bg-teal-700 px-5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-teal-800"
          >
            Jalankan Pencarian Binary Search
          </button>
        </div>
      </section>

      {result && step && (
        <>
          {/* Result Summary Strip */}
          <div className="rounded-lg border border-teal-200 bg-teal-50/70 px-4 py-2.5 text-xs font-semibold text-teal-900">
            {result.simLabel} — Terverifikasi identik: hasil Iteratif sama persis dengan Rekursif pada rentang indeks [{result.lIt.toLocaleString("id-ID")} : {result.rIt.toLocaleString("id-ID")}).
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="text-xs text-slate-500">Booking Ditemukan</div>
              <div className="mt-1 text-2xl font-bold text-slate-900">
                {result.rows.length.toLocaleString("id-ID")} baris
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="text-xs text-slate-500">Langkah Exact Search</div>
              <div className="mt-1 text-2xl font-bold text-teal-700">{result.compsSingle} langkah</div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="text-xs text-slate-500">Total Langkah Range Bounds</div>
              <div className="mt-1 text-2xl font-bold text-slate-900">{result.rangeComps} langkah</div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="text-xs text-slate-500">Ruang Data Diuji</div>
              <div className="mt-1 text-2xl font-bold text-slate-900">
                {result.totalN.toLocaleString("id-ID")}
              </div>
            </div>
          </div>

          {/* Step-by-Step Visualizer */}
          <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Visualisasi Langkah Binary Search (Iteratif vs Call Stack Rekursif)
                </h3>
                <p className="text-xs text-slate-500">
                  Area hijau pada bilah adalah sisa ruang pencarian aktif; setiap langkah membuang setengah area yang tidak cocok.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-slate-100 px-3 py-1 font-mono text-xs font-semibold text-slate-700">
                  Langkah {step.step} / {result.steps.length}
                </span>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-bold ${
                    step.status === "FOUND"
                      ? "bg-emerald-100 text-emerald-800"
                      : step.status === "NOT_FOUND"
                      ? "bg-rose-100 text-rose-800"
                      : "bg-sky-100 text-sky-800"
                  }`}
                >
                  {step.status}
                </span>
              </div>
            </div>

            {/* Playback Controls */}
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <button
                onClick={() => {
                  if (curStep >= result.steps.length - 1) setCurStep(0);
                  setPlaying((p) => !p);
                }}
                className="rounded-lg bg-teal-700 px-4 py-1.5 text-xs font-semibold text-white hover:bg-teal-800"
              >
                {playing ? "Jeda" : "Putar"}
              </button>
              <button
                onClick={() => {
                  setPlaying(false);
                  setCurStep(0);
                }}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Awal
              </button>
              <button
                onClick={() => {
                  setPlaying(false);
                  setCurStep((c) => Math.max(0, c - 1));
                }}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Sebelumnya
              </button>
              <button
                onClick={() => {
                  setPlaying(false);
                  setCurStep((c) => Math.min(result.steps.length - 1, c + 1));
                }}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Berikutnya
              </button>
              <button
                onClick={() => {
                  setPlaying(false);
                  setCurStep(result.steps.length - 1);
                }}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Akhir
              </button>
              <label className="ml-auto flex items-center gap-2 text-xs text-slate-600">
                Kecepatan:
                <input
                  type="range"
                  min={200}
                  max={1400}
                  step={100}
                  value={speedMs}
                  onChange={(e) => setSpeedMs(Number(e.target.value))}
                  className="w-24 accent-teal-700"
                />
              </label>
            </div>

            {/* Active Bar */}
            <div className="mt-4">
              <div className="relative h-9 overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
                {step.activeLen > 0 && (
                  <>
                    <div
                      className="absolute bottom-0 top-0 border-l-2 border-r-2 border-teal-700 bg-teal-500/20 transition-all duration-200"
                      style={{
                        left: `${(step.low / Math.max(result.totalN, 1)) * 100}%`,
                        width: `${Math.max(
                          (step.activeLen / Math.max(result.totalN, 1)) * 100,
                          0.8
                        )}%`,
                      }}
                    />
                    {step.mid >= 0 && (
                      <div
                        className="absolute bottom-0.5 top-0.5 w-1 bg-amber-500 transition-all duration-200"
                        style={{
                          left: `${(step.mid / Math.max(result.totalN, 1)) * 100}%`,
                        }}
                      />
                    )}
                  </>
                )}
              </div>
              <div className="mt-1.5 flex justify-between font-mono text-[11px] text-slate-500">
                <span>Indeks 0</span>
                <span>
                  Ruang aktif: {step.activeLen.toLocaleString("id-ID")} baris (
                  {((step.activeLen / Math.max(result.totalN, 1)) * 100).toFixed(2)}%)
                </span>
                <span>Indeks {(result.totalN - 1).toLocaleString("id-ID")}</span>
              </div>
            </div>

            {/* Iteratif vs Rekursif Panels */}
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-teal-800">
                  Iteratif (Space: O(1) — Variabel Tetap)
                </h4>
                <div className="mt-2 space-y-1.5 text-xs">
                  <div className="flex justify-between border-b border-slate-200/70 pb-1">
                    <span className="text-slate-600">Target ({result.keyLbl})</span>
                    <span className="font-mono font-bold text-slate-900">{fmtTarget(result.targetVal)}</span>
                  </div>
                  <div className="flex justify-between border-b border-slate-200/70 pb-1">
                    <span className="text-sky-700">low (batas kiri)</span>
                    <span className="font-mono font-semibold text-slate-900">
                      {step.low} {step.lowVal !== null ? `(${fmtTarget(step.lowVal)})` : ""}
                    </span>
                  </div>
                  <div className="flex justify-between border-b border-slate-200/70 pb-1">
                    <span className="text-amber-700">mid (titik tengah)</span>
                    <span className="font-mono font-semibold text-slate-900">
                      {step.mid >= 0 ? step.mid : "-"}
                    </span>
                  </div>
                  <div className="flex justify-between border-b border-slate-200/70 pb-1">
                    <span className="text-purple-700">high (batas kanan)</span>
                    <span className="font-mono font-semibold text-slate-900">
                      {step.high} {step.highVal !== null ? `(${fmtTarget(step.highVal)})` : ""}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Nilai arr[mid]</span>
                    <span className="font-mono font-bold text-slate-900">
                      {step.midVal !== null ? fmtTarget(step.midVal) : "-"}
                    </span>
                  </div>
                </div>
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-rose-800">
                  Rekursif (Space: O(log n) — Call Stack: {stackSlice.length} frame)
                </h4>
                <div className="mt-2 flex max-h-36 flex-col-reverse gap-1.5 overflow-y-auto pr-1">
                  {stackSlice.map((st, idx) => {
                    const isTop = idx === stackSlice.length - 1;
                    return (
                      <div
                        key={st.step}
                        className={`rounded border-l-4 px-2.5 py-1 font-mono text-[11px] ${
                          isTop
                            ? "border-amber-500 bg-amber-50 font-bold text-amber-950"
                            : "border-rose-400 bg-white text-slate-700"
                        }`}
                      >
                        #{st.step} bs(low={st.low}, high={st.high}) &rarr; mid={st.mid}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="mt-3 rounded-lg border border-slate-200 bg-slate-900 px-3.5 py-2.5 font-mono text-xs text-slate-100">
              {step.note}
            </div>
          </section>

          {/* Filtered Results + Chart + Table */}
          {result.rows.length > 0 && (
            <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-3">
                  <label className="text-xs font-semibold text-slate-700">
                    Filter Hotel:
                    <select
                      value={selectedHotel}
                      onChange={(e) => setSelectedHotel(e.target.value)}
                      className="ml-2 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs"
                    >
                      <option value="ALL">Semua Hotel</option>
                      {bookings.hotels.map((h) => (
                        <option key={h} value={h}>
                          {h}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="text-xs font-semibold text-slate-700">
                    Status Pembatalan:
                    <select
                      value={cancelFilter}
                      onChange={(e) => setCancelFilter(e.target.value as "ALL" | "0" | "1")}
                      className="ml-2 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs"
                    >
                      <option value="ALL">Semua</option>
                      <option value="0">Tidak Cancel (0)</option>
                      <option value="1">Canceled (1)</option>
                    </select>
                  </label>
                </div>

                <button
                  onClick={downloadCsv}
                  className="rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                >
                  Unduh Hasil CSV ({summaryStats.count.toLocaleString("id-ID")} baris)
                </button>
              </div>

              <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-medium text-emerald-900">
                Menampilkan <strong>{summaryStats.count.toLocaleString("id-ID")}</strong> baris | Rata-rata ADR:{" "}
                <strong>{summaryStats.avgAdr.toFixed(2)}</strong> | Estimasi Total Revenue:{" "}
                <strong>{summaryStats.estRevenue.toLocaleString("id-ID", { maximumFractionDigits: 2 })}</strong>
              </div>

              {chartData && (
                <div>
                  <h4 className="mb-2 text-sm font-bold text-slate-800">
                    Ringkasan Volume Booking Ditemukan (Maks. 40 Kelompok Pertama)
                  </h4>
                  <div className="h-64">
                    <Bar
                      data={chartData}
                      options={{
                        responsive: true,
                        maintainAspectRatio: false,
                        plugins: { legend: { position: "bottom" } },
                        scales: {
                          x: { stacked: true },
                          y: { stacked: true, beginAtZero: true, title: { display: true, text: "Jumlah Booking" } },
                        },
                      }}
                    />
                  </div>
                </div>
              )}

              <div className="overflow-x-auto rounded-lg border border-slate-200">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 font-bold text-slate-600">
                    <tr>
                      <th className="px-3 py-2">Hotel</th>
                      <th className="px-3 py-2">Tanggal Kedatangan</th>
                      <th className="px-3 py-2 text-right">Lead Time</th>
                      <th className="px-3 py-2 text-right">Malam</th>
                      <th className="px-3 py-2 text-right">Tamu</th>
                      <th className="px-3 py-2 text-right">ADR</th>
                      <th className="px-3 py-2">Status Cancel</th>
                      <th className="px-3 py-2">Segmen</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {filteredRows.slice(0, 100).map((r, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/80">
                        <td className="px-3 py-2 font-medium">{bookings.hotels[r[0]]}</td>
                        <td className="px-3 py-2 font-mono">{formatDateInt(r[1])}</td>
                        <td className="px-3 py-2 text-right font-mono">{r[2]}</td>
                        <td className="px-3 py-2 text-right font-mono">{r[3]}</td>
                        <td className="px-3 py-2 text-right font-mono">{r[4]}</td>
                        <td className="px-3 py-2 text-right font-mono">{r[5].toFixed(2)}</td>
                        <td className="px-3 py-2">
                          <span
                            className={`rounded px-1.5 py-0.5 text-[11px] font-semibold ${
                              r[6] === 1 ? "bg-rose-100 text-rose-800" : "bg-emerald-100 text-emerald-800"
                            }`}
                          >
                            {r[6] === 1 ? "Canceled (1)" : "Aktif (0)"}
                          </span>
                        </td>
                        <td className="px-3 py-2">{bookings.segments[r[7]]}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {filteredRows.length > 100 && (
                <p className="text-xs text-slate-500">
                  Menampilkan 100 baris pertama dari {filteredRows.length.toLocaleString("id-ID")} baris. Gunakan tombol Unduh CSV untuk mengambil seluruh data.
                </p>
              )}
            </section>
          )}
        </>
      )}
    </div>
  );
}
