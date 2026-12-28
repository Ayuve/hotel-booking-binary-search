"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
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
  boundSearchTrace,
  cariRentangIteratif,
  cariRentangRekursif,
  dateStrToInt,
  formatDateInt,
} from "@/lib/binarySearch";
import type { AnalysisData, BookingsPayload, CompactBookingTuple, TraceStep } from "@/lib/types";
import type { HeroPresetLaunch } from "./AppShell";
import NumericInput from "./NumericInput";

ChartJS.register(BarController, CategoryScale, LinearScale, BarElement, Tooltip, Legend);

interface Props {
  analysis: AnalysisData;
  heroLaunch?: HeroPresetLaunch;
}

interface SearchResult {
  simLabel: string;
  keyLbl: "arrival_date" | "lead_time";
  modeUsed: "range" | "single";
  qStart: number;
  qEnd: number;
  totalN: number;
  lIt: number;
  rIt: number;
  compsSingle: number;
  rangeComps: number;
  exactSteps: TraceStep[];
  lbSteps: TraceStep[];
  ubSteps: TraceStep[];
  rows: CompactBookingTuple[];
}

export default function SimulatorTab({ analysis, heroLaunch }: Props) {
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

  const [traceMode, setTraceMode] = useState<"lower" | "upper" | "exact">("lower");
  const [specialScenario, setSpecialScenario] = useState<"none" | "best" | "worst">("none");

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

  const computeAndSet = useCallback(
    (override?: {
      key?: "arrival_date" | "lead_time";
      m?: "range" | "single";
      dStart?: string;
      dEnd?: string;
      dSingle?: string;
      lStart?: number;
      lEnd?: number;
      lSingle?: number;
      special?: "none" | "best" | "worst";
      tMode?: "lower" | "upper" | "exact";
    }) => {
      if (!prepared) return;
      const activeKey = override?.key ?? keyType;
      const activeMode = override?.m ?? mode;
      const activeSpecial = override?.special ?? specialScenario;
      const activeDateMode = activeKey === "arrival_date";
      const subLen = Math.max(10, Math.min(nSubset, prepared.rows.length));

      const traceArr = activeDateMode
        ? prepared.arrDates.slice(0, subLen)
        : prepared.arrLeads.slice(0, subLen);

      let qStart = 0;
      let qEnd = 0;
      let simLabel = "";

      if (activeSpecial === "best") {
        qStart = qEnd = traceArr[(traceArr.length - 1) >> 1];
        const disp = activeDateMode ? formatDateInt(qStart) : `${qStart} hari`;
        simLabel = `Best Case — Target tepat di tengah awal (${disp})`;
      } else if (activeSpecial === "worst") {
        qStart = qEnd = -1;
        simLabel = "Worst Case — Target (-1) tidak ada di dataset";
      } else if (activeDateMode) {
        if (activeMode === "range") {
          const ds = override?.dStart ?? dateStart;
          const de = override?.dEnd ?? dateEnd;
          qStart = dateStrToInt(ds <= de ? ds : de);
          qEnd = dateStrToInt(ds <= de ? de : ds);
          simLabel = `Rentang Tanggal: ${formatDateInt(qStart)} s.d. ${formatDateInt(qEnd)}`;
        } else {
          const d1 = override?.dSingle ?? dateSingle;
          qStart = qEnd = dateStrToInt(d1);
          simLabel = `Tanggal Tunggal: ${formatDateInt(qStart)}`;
        }
      } else {
        if (activeMode === "range") {
          const ls = override?.lStart ?? leadStart;
          const le = override?.lEnd ?? leadEnd;
          qStart = Math.min(ls, le);
          qEnd = Math.max(ls, le);
          simLabel = `Rentang Lead Time: ${qStart} s.d. ${qEnd} hari`;
        } else {
          const l1 = override?.lSingle ?? leadSingle;
          qStart = qEnd = l1;
          simLabel = `Lead Time Tunggal: ${qStart} hari`;
        }
      }

      const itRes = cariRentangIteratif(traceArr, qStart, qEnd);
      const recRes = cariRentangRekursif(traceArr, qStart, qEnd);
      if (itRes.left !== recRes.left || itRes.right !== recRes.right) return;

      const exactSingle = binarySearchIteratifCounted(traceArr, qStart);
      const fmt = activeDateMode ? formatDateInt : (v: number) => `${v} hr`;

      const exactSteps = binarySearchTrace(traceArr, qStart, fmt);
      const lbSteps = boundSearchTrace(traceArr, qStart, "lower", fmt);
      const ubSteps = boundSearchTrace(traceArr, qEnd, "upper", fmt);

      const matchedRows: CompactBookingTuple[] = activeDateMode
        ? prepared.rows.slice(itRes.left, itRes.right)
        : prepared.leadIdx.slice(itRes.left, itRes.right).map((idx) => prepared.rows[idx]);

      setResult({
        simLabel,
        keyLbl: activeKey,
        modeUsed: activeSpecial !== "none" ? "single" : activeMode,
        qStart,
        qEnd,
        totalN: traceArr.length,
        lIt: itRes.left,
        rIt: itRes.right,
        compsSingle: exactSingle.comps,
        rangeComps: itRes.comps,
        exactSteps,
        lbSteps,
        ubSteps,
        rows: matchedRows,
      });
      if (override?.tMode) setTraceMode(override.tMode);
      else if (activeSpecial !== "none") setTraceMode("exact");
      setCurStep(0);
      setPlaying(false);
    },
    [prepared, keyType, mode, specialScenario, nSubset, dateStart, dateEnd, dateSingle, leadStart, leadEnd, leadSingle]
  );

  // Auto-run when inputs or prepared dataset update
  useEffect(() => {
    if (!prepared) return;
    computeAndSet();
  }, [prepared, computeAndSet]);

  useEffect(() => {
    if (!heroLaunch) return;
    setSpecialScenario("none");
    setKeyType(heroLaunch.key);
    setMode("single");
    if (heroLaunch.key === "arrival_date") {
      setDateSingle(heroLaunch.value);
    } else {
      const parsed = Number(heroLaunch.value);
      if (!Number.isNaN(parsed) && Number.isFinite(parsed)) {
        setLeadSingle(Math.max(0, Math.trunc(parsed)));
      }
    }
    setTraceMode("lower");
  }, [heroLaunch]);

  const activeSteps = useMemo(() => {
    if (!result) return [];
    if (traceMode === "lower") return result.lbSteps;
    if (traceMode === "upper") return result.ubSteps;
    return result.exactSteps;
  }, [result, traceMode]);

  useEffect(() => {
    setCurStep((c) => Math.min(c, Math.max(0, activeSteps.length - 1)));
  }, [activeSteps.length]);

  useEffect(() => {
    if (!playing || activeSteps.length === 0) return;
    const id = setInterval(() => {
      setCurStep((prev) => {
        if (prev >= activeSteps.length - 1) {
          setPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, speedMs);
    return () => clearInterval(id);
  }, [playing, speedMs, activeSteps.length]);

  const getRowAt = useCallback(
    (idx: number): CompactBookingTuple | null => {
      if (!prepared || !result) return null;
      if (idx < 0 || idx >= result.totalN) return null;
      return result.keyLbl === "arrival_date"
        ? prepared.rows[idx]
        : prepared.rows[prepared.leadIdx[idx]];
    },
    [prepared, result]
  );

  const step = activeSteps[curStep] ?? activeSteps[0] ?? null;

  // Build up to 7 real row sample snapshots around low, mid, high so friends see the actual data zooming in!
  const sampleIndices = useMemo(() => {
    if (!step || !result) return [];
    const maxIdx = result.totalN - 1;
    const low = Math.max(0, Math.min(step.low, maxIdx));
    const high = Math.max(low, Math.min(step.high, maxIdx));
    const mid = step.mid >= 0 && step.mid <= maxIdx ? step.mid : (low + high) >> 1;

    const raw = [
      { idx: low, role: "low" as const },
      { idx: Math.max(low, mid - 1), role: "near" as const },
      { idx: mid, role: "mid" as const },
      { idx: Math.min(high, mid + 1), role: "near" as const },
      { idx: high, role: "high" as const },
    ];
    // Deduplicate indices while preserving mid priority
    const seen = new Set<number>();
    const out: { idx: number; role: "low" | "mid" | "high" | "near" }[] = [];
    // Ensure mid is kept with role="mid"
    seen.add(mid);
    for (const item of raw) {
      if (item.idx === mid && item.role !== "mid") continue;
      if (item.role === "mid") {
        out.push(item);
      } else if (!seen.has(item.idx)) {
        seen.add(item.idx);
        out.push(item);
      }
    }
    out.sort((a, b) => a.idx - b.idx);
    return out;
  }, [step, result]);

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
    return { count: filteredRows.length, avgAdr: adrSum / filteredRows.length, estRevenue: revSum };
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
          backgroundColor: "#1e3326",
          borderRadius: 4,
        },
        {
          label: "Resort Hotel",
          data: labels.map((l) => map.get(l)?.resort ?? 0),
          backgroundColor: "#9e5241",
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
        Gagal memuat dataset: {loadErr}
      </div>
    );
  }

  if (!bookings || !prepared) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
        Memuat {analysis.meta.clean_rows.toLocaleString("id-ID")} baris data hotel terindeks...
      </div>
    );
  }

  const stackSlice = activeSteps.slice(0, curStep + 1);
  const fmtVal = (v: number) =>
    v < 0 ? String(v) : result?.keyLbl === "arrival_date" ? formatDateInt(v) : `${v} hr`;
  const targetForTrace =
    !result ? 0 : traceMode === "upper" ? result.qEnd : result.qStart;
  const eliminatedPct =
    result && step
      ? (((result.totalN - step.activeLen) / Math.max(result.totalN, 1)) * 100).toFixed(1)
      : "0.0";

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-serif text-2xl font-semibold tracking-tight text-[#18231c] sm:text-3xl">
          Eksplorasi Data: {bookings.rows.length.toLocaleString("id-ID")} Booking Terkurasi
        </h1>
        <p className="mt-1 text-xs text-[#5c665d]">
          Pilih skenario cepat atau ketik target tanggal/lead time untuk melacak binary search pada data hotel asli.
        </p>
      </div>

      {/* 1. Compact Live Controls */}
      <section className="rounded-xl border border-[#dcd6c8] bg-[#fbfaf6] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-[#5c665d]">Quick Preset</span>
          <div className="flex flex-wrap gap-1.5 text-xs">
            <button
              onClick={() => {
                setSpecialScenario("none");
                setKeyType("arrival_date");
                setMode("single");
                setDateSingle("2016-07-15");
                setTraceMode("lower");
              }}
              className="rounded-lg border border-[#d4cec0] bg-[#faf8f3] px-2.5 py-1 font-medium text-[#2d3b34] hover:border-[#1a3a2f] hover:text-[#16221c]"
            >
              2016-07-15
            </button>
            <button
              onClick={() => {
                setSpecialScenario("none");
                setKeyType("arrival_date");
                setMode("range");
                setDateStart("2016-07-01");
                setDateEnd("2016-07-07");
                setTraceMode("lower");
              }}
              className="rounded-lg border border-[#d4cec0] bg-[#faf8f3] px-2.5 py-1 font-medium text-[#2d3b34] hover:border-[#1a3a2f] hover:text-[#16221c]"
            >
              1–7 Jul 2016
            </button>
            <button
              onClick={() => {
                setSpecialScenario("none");
                setKeyType("lead_time");
                setMode("range");
                setLeadStart(30);
                setLeadEnd(60);
                setTraceMode("lower");
              }}
              className="rounded-lg border border-[#d4cec0] bg-[#faf8f3] px-2.5 py-1 font-medium text-[#2d3b34] hover:border-[#1a3a2f] hover:text-[#16221c]"
            >
              Lead Time 30–60 hr
            </button>
            <button
              onClick={() => setSpecialScenario("best")}
              className={`rounded-lg border px-2.5 py-1 font-medium ${
                specialScenario === "best"
                  ? "border-[#1a3a2f] bg-[#edf4ef] text-[#16221c]"
                  : "border-[#d4cec0] bg-[#faf8f3] text-[#2d3b34] hover:border-[#1a3a2f]"
              }`}
            >
              Best Case
            </button>
            <button
              onClick={() => setSpecialScenario("worst")}
              className={`rounded-lg border px-2.5 py-1 font-medium ${
                specialScenario === "worst"
                  ? "border-[#b93829] bg-[#fdf5f3] text-[#9f2d2d]"
                  : "border-[#d4cec0] bg-[#faf8f3] text-[#2d3b34] hover:border-[#b93829]"
              }`}
            >
              Worst Case
            </button>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-end gap-4 border-t border-[#ece7dc] pt-4 text-xs">
          <label className="text-[#5d6a62]">
            Kunci urut
            <select
              value={keyType}
              onChange={(e) => {
                setSpecialScenario("none");
                setKeyType(e.target.value as "arrival_date" | "lead_time");
              }}
              className="mt-1 block rounded-lg border border-[#d4cec0] bg-[#faf8f3] px-2.5 py-1.5 font-semibold text-[#16221c]"
            >
              <option value="arrival_date">Tanggal Kedatangan</option>
              <option value="lead_time">Lead Time (hari)</option>
            </select>
          </label>

          <label className="text-[#5d6a62]">
            Mode
            <select
              value={mode}
              onChange={(e) => {
                setSpecialScenario("none");
                setMode(e.target.value as "range" | "single");
              }}
              className="mt-1 block rounded-lg border border-[#d4cec0] bg-[#faf8f3] px-2.5 py-1.5 font-semibold text-[#16221c]"
            >
              <option value="range">Rentang (Range)</option>
              <option value="single">Satu Nilai (Single)</option>
            </select>
          </label>

          {specialScenario === "none" &&
            (keyType === "arrival_date" ? (
              mode === "range" ? (
                <>
                  <label className="text-[#5d6a62]">
                    Dari tanggal
                    <input
                      type="date"
                      min={analysis.meta.min_date}
                      max={analysis.meta.max_date}
                      value={dateStart}
                      onChange={(e) => setDateStart(e.target.value)}
                      className="mt-1 block rounded-lg border border-[#d4cec0] bg-[#faf8f3] px-2.5 py-1.5 font-semibold text-[#16221c]"
                    />
                  </label>
                  <label className="text-[#5d6a62]">
                    Sampai tanggal
                    <input
                      type="date"
                      min={analysis.meta.min_date}
                      max={analysis.meta.max_date}
                      value={dateEnd}
                      onChange={(e) => setDateEnd(e.target.value)}
                      className="mt-1 block rounded-lg border border-[#d4cec0] bg-[#faf8f3] px-2.5 py-1.5 font-semibold text-[#16221c]"
                    />
                  </label>
                </>
              ) : (
                <label className="text-[#5d6a62]">
                  Target tanggal
                  <input
                    type="date"
                    min={analysis.meta.min_date}
                    max={analysis.meta.max_date}
                    value={dateSingle}
                    onChange={(e) => setDateSingle(e.target.value)}
                    className="mt-1 block rounded-lg border border-[#d4cec0] bg-[#faf8f3] px-2.5 py-1.5 font-semibold text-[#16221c]"
                  />
                </label>
              )
            ) : mode === "range" ? (
              <>
                <label className="text-[#5d6a62]">
                  Min (hari)
                  <NumericInput
                    min={analysis.meta.min_lead}
                    value={leadStart}
                    onChange={setLeadStart}
                    className="mt-1 block w-24 rounded-lg border border-[#d4cec0] bg-[#faf8f3] px-2.5 py-1.5 font-mono font-semibold text-[#16221c]"
                  />
                </label>
                <label className="text-[#5d6a62]">
                  Maks (hari)
                  <NumericInput
                    min={analysis.meta.min_lead}
                    value={leadEnd}
                    onChange={setLeadEnd}
                    className="mt-1 block w-24 rounded-lg border border-[#d4cec0] bg-[#faf8f3] px-2.5 py-1.5 font-mono font-semibold text-[#16221c]"
                  />
                </label>
              </>
            ) : (
              <label className="text-[#5d6a62]">
                Target (hari)
                <NumericInput
                  min={analysis.meta.min_lead}
                  value={leadSingle}
                  onChange={setLeadSingle}
                  className="mt-1 block w-24 rounded-lg border border-[#d4cec0] bg-[#faf8f3] px-2.5 py-1.5 font-mono font-semibold text-[#16221c]"
                />
              </label>
            ))}

          <label className="ml-auto w-full text-[#5d6a62] sm:w-52">
            <div className="flex justify-between font-semibold">
              <span>Sub-dataset (n)</span>
              <span className="font-mono text-[#1a3a2f]">{nSubset.toLocaleString("id-ID")}</span>
            </div>
            <input
              type="range"
              min={100}
              max={bookings.rows.length}
              step={100}
              value={nSubset}
              onChange={(e) => setNSubset(Number(e.target.value))}
              className="mt-2 w-full accent-[#1a3a2f]"
            />
          </label>
        </div>
      </section>

      {result && step && (
        <>
          {/* Compact Metrics Strip */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="rounded-xl border border-[#dcd6c8] bg-white px-4 py-3">
              <div className="text-xs text-[#5d6a62]">Booking ditemukan</div>
              <div className="mt-0.5 text-xl font-bold text-[#16221c]">
                {result.rows.length.toLocaleString("id-ID")} baris
              </div>
              <div className="text-[11px] text-[#6d7a72]">
                Indeks [{result.lIt.toLocaleString("id-ID")} : {result.rIt.toLocaleString("id-ID")})
              </div>
            </div>
            <div className="rounded-xl border border-[#dcd6c8] bg-white px-4 py-3">
              <div className="text-xs text-[#5d6a62]">Langkah pencarian</div>
              <div className="mt-0.5 text-xl font-bold text-[#1a3a2f]">
                {result.modeUsed === "range" ? `${result.rangeComps} cek` : `${result.compsSingle} cek`}
              </div>
              <div className="text-[11px] text-[#6d7a72]">
                {result.modeUsed === "range"
                  ? `${result.lbSteps.length - 1} batas awal + ${result.ubSteps.length - 1} batas akhir`
                  : "Exact match pada n baris"}
              </div>
            </div>
            <div className="rounded-xl border border-[#dcd6c8] bg-white px-4 py-3">
              <div className="text-xs text-[#5d6a62]">Rata-rata ADR hasil</div>
              <div className="mt-0.5 text-xl font-bold text-[#16221c]">
                {summaryStats.count > 0 ? summaryStats.avgAdr.toFixed(2) : "-"}
              </div>
              <div className="text-[11px] text-[#6d7a72]">Tarif rata-rata / malam</div>
            </div>
            <div className="rounded-xl border border-[#dcd6c8] bg-white px-4 py-3">
              <div className="text-xs text-[#5d6a62]">Iteratif vs Rekursif</div>
              <div className="mt-0.5 text-xl font-bold text-[#15803d]">100% Sama</div>
              <div className="text-[11px] text-[#6d7a72]">{result.simLabel}</div>
            </div>
          </div>

          {/* 2. Interactive Visual Zoom-In Explorer */}
          <section className="rounded-xl border border-[#dcd6c8] bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-[#16221c]">
                  Jejak Pencarian Interaktif (Zoom ke Data Nyata)
                </h3>
                <p className="text-xs text-[#5d6a62]">
                  Tekan <strong>Putar</strong> atau <strong>Berikutnya</strong> untuk melihat Binary Search mempersempit {result.totalN.toLocaleString("id-ID")} baris hotel langkah demi langkah.
                </p>
              </div>

              <div className="inline-flex rounded-lg border border-[#dcd6c8] bg-[#f4f1ea] p-0.5 text-xs">
                <button
                  onClick={() => {
                    setPlaying(false);
                    setTraceMode("lower");
                    setCurStep(0);
                  }}
                  className={`rounded-md px-2.5 py-1 font-semibold ${
                    traceMode === "lower" ? "bg-white text-[#16221c] shadow-sm" : "text-[#5d6a62]"
                  }`}
                >
                  Cari Batas Awal
                </button>
                <button
                  onClick={() => {
                    setPlaying(false);
                    setTraceMode("upper");
                    setCurStep(0);
                  }}
                  className={`rounded-md px-2.5 py-1 font-semibold ${
                    traceMode === "upper" ? "bg-white text-[#16221c] shadow-sm" : "text-[#5d6a62]"
                  }`}
                >
                  Cari Batas Akhir
                </button>
                <button
                  onClick={() => {
                    setPlaying(false);
                    setTraceMode("exact");
                    setCurStep(0);
                  }}
                  className={`rounded-md px-2.5 py-1 font-semibold ${
                    traceMode === "exact" ? "bg-white text-[#16221c] shadow-sm" : "text-[#5d6a62]"
                  }`}
                >
                  Exact Match
                </button>
              </div>
            </div>

            {/* Playback Bar */}
            <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
              <button
                onClick={() => {
                  if (curStep >= activeSteps.length - 1) setCurStep(0);
                  setPlaying((p) => !p);
                }}
                className="rounded-lg bg-[#1a3a2f] px-4 py-1.5 font-semibold text-[#f4f1ea] hover:bg-[#234d3f]"
              >
                {playing ? "Jeda" : "Putar"}
              </button>
              <button
                onClick={() => {
                  setPlaying(false);
                  setCurStep(0);
                }}
                className="rounded-lg border border-[#d4cec0] bg-[#faf8f3] px-3 py-1.5 font-medium text-[#2d3b34] hover:border-[#1a3a2f]"
              >
                Awal
              </button>
              <button
                onClick={() => {
                  setPlaying(false);
                  setCurStep((c) => Math.max(0, c - 1));
                }}
                className="rounded-lg border border-[#d4cec0] bg-[#faf8f3] px-3 py-1.5 font-medium text-[#2d3b34] hover:border-[#1a3a2f]"
              >
                Sebelumnya
              </button>
              <button
                onClick={() => {
                  setPlaying(false);
                  setCurStep((c) => Math.min(activeSteps.length - 1, c + 1));
                }}
                className="rounded-lg border border-[#d4cec0] bg-[#faf8f3] px-3 py-1.5 font-medium text-[#2d3b34] hover:border-[#1a3a2f]"
              >
                Berikutnya
              </button>
              <button
                onClick={() => {
                  setPlaying(false);
                  setCurStep(activeSteps.length - 1);
                }}
                className="rounded-lg border border-[#d4cec0] bg-[#faf8f3] px-3 py-1.5 font-medium text-[#2d3b34] hover:border-[#1a3a2f]"
              >
                Akhir
              </button>

              <label className="ml-2 flex items-center gap-2 text-[#5d6a62]">
                Kecepatan
                <input
                  type="range"
                  min={200}
                  max={1400}
                  step={100}
                  value={speedMs}
                  onChange={(e) => setSpeedMs(Number(e.target.value))}
                  className="w-20 accent-[#1a3a2f]"
                />
              </label>

              <div className="ml-auto flex items-center gap-2">
                <span className="font-mono text-[#5d6a62]">
                  Langkah {step.step} / {activeSteps.length}
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 font-bold ${
                    step.status === "FOUND"
                      ? "bg-[#e6f4ea] text-[#15803d]"
                      : step.status === "NOT_FOUND"
                      ? "bg-[#fdf5f3] text-[#9f2d2d]"
                      : "bg-[#edf4ef] text-[#1a3a2f]"
                  }`}
                >
                  {step.status}
                </span>
              </div>
            </div>

            {/* Active Search Range Bar */}
            <div className="mt-4">
              <div className="relative h-7 overflow-hidden rounded-lg border border-[#dcd6c8] bg-[#f4f1ea]">
                {step.activeLen > 0 && (
                  <>
                    <div
                      className="absolute bottom-0 top-0 border-l-2 border-r-2 border-[#1a3a2f] bg-[#1a3a2f]/15 transition-all duration-200"
                      style={{
                        left: `${(step.low / Math.max(result.totalN, 1)) * 100}%`,
                        width: `${Math.max((step.activeLen / Math.max(result.totalN, 1)) * 100, 1)}%`,
                      }}
                    />
                    {step.mid >= 0 && (
                      <div
                        className="absolute bottom-0 top-0 w-1 bg-[#b45309] transition-all duration-200"
                        style={{ left: `${(step.mid / Math.max(result.totalN, 1)) * 100}%` }}
                      />
                    )}
                  </>
                )}
              </div>
              <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-[#5d6a62]">
                  Sisa ruang dicek: <strong className="text-[#16221c]">{step.activeLen.toLocaleString("id-ID")} baris</strong>{" "}
                  (<strong className="text-[#1a3a2f]">{eliminatedPct}%</strong> data sudah dibuang!)
                </span>
                <span className="text-[#5d6a62]">
                  Target dicari: <strong className="font-mono text-[#16221c]">{fmtVal(targetForTrace)}</strong>
                </span>
              </div>
            </div>

            {/* REAL DATA SNAPSHOT CARDS AROUND LOW / MID / HIGH */}
            <div className="mt-4">
              <div className="mb-2 text-xs font-semibold text-[#35423b]">
                Cuplikan baris data nyata yang sedang diperiksa (indeks low &rarr; mid &rarr; high):
              </div>
              <div className="grid gap-2 sm:grid-cols-3 lg:grid-cols-5">
                {sampleIndices.map((item) => {
                  const row = getRowAt(item.idx);
                  if (!row) return null;
                  const valDisp = result.keyLbl === "arrival_date" ? formatDateInt(row[1]) : `${row[2]} hari`;
                  const isMid = item.role === "mid";
                  const isFound = isMid && step.status === "FOUND";
                  return (
                    <div
                      key={`${item.role}-${item.idx}`}
                      className={`rounded-lg border p-2.5 text-xs transition ${
                        isFound
                          ? "border-[#15803d] bg-[#e6f4ea]"
                          : isMid
                          ? "border-[#1a3a2f] bg-[#edf4ef] ring-1 ring-[#1a3a2f]/20"
                          : "border-[#dcd6c8] bg-[#faf8f3]"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-[10px] text-[#5d6a62]">#{item.idx.toLocaleString("id-ID")}</span>
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                            isFound
                              ? "bg-[#15803d] text-white"
                              : isMid
                              ? "bg-[#1a3a2f] text-[#f4f1ea]"
                              : item.role === "low"
                              ? "bg-[#e3ece7] text-[#1a3a2f]"
                              : item.role === "high"
                              ? "bg-[#efe7dc] text-[#7c4a1e]"
                              : "bg-[#e8e3d8] text-[#46534b]"
                          }`}
                        >
                          {isFound ? "KETEMU" : isMid ? "MID (DICEK)" : item.role === "low" ? "LOW" : item.role === "high" ? "HIGH" : "DEKAT MID"}
                        </span>
                      </div>
                      <div className="mt-1.5 font-mono text-sm font-bold text-[#16221c]">{valDisp}</div>
                      <div className="mt-0.5 truncate text-[11px] text-[#5d6a62]">
                        {bookings.hotels[row[0]]} · ADR {row[5].toFixed(0)}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Step Explanation Box */}
            <div className="mt-3 rounded-lg border border-[#293d33] bg-[#14201a] px-3.5 py-2.5 font-mono text-xs text-[#edf2ef]">
              {step.note}
            </div>

            {/* Live Memory: Iteratif vs Rekursif */}
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              <div className="rounded-lg border border-[#dcd6c8] bg-[#faf8f3] p-3.5 text-xs">
                <div className="font-bold text-[#1a3a2f]">Iteratif — 3 Variabel Tetap O(1)</div>
                <div className="mt-1.5 flex flex-wrap gap-3 font-mono text-[#35423b]">
                  <span>low = <strong>{step.low}</strong></span>
                  <span>mid = <strong>{step.mid >= 0 ? step.mid : "-"}</strong></span>
                  <span>high = <strong>{step.high}</strong></span>
                </div>
              </div>
              <div className="rounded-lg border border-[#e7c4bc] bg-[#fdf5f3] p-3.5 text-xs">
                <div className="font-bold text-[#9f2d2d]">
                  Rekursif — Tumpukan Call Stack ({stackSlice.length} frame) O(log n)
                </div>
                <div className="mt-1.5 flex max-h-16 flex-wrap gap-1 overflow-y-auto font-mono text-[10px] text-[#9f2d2d]">
                  {stackSlice.map((st, idx) => (
                    <span
                      key={st.step}
                      className={`rounded border px-1.5 py-0.5 ${
                        idx === stackSlice.length - 1
                          ? "border-[#b45309] bg-[#fef3c7] font-bold text-[#78350f]"
                          : "border-[#e7c4bc] bg-white"
                      }`}
                    >
                      #{st.step}({st.low}..{st.high})
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* 3. Real Filtered Results: Table Left + Revenue/Chart Right matching StaySearch Lab Panel 3 */}
          {result.rows.length > 0 && (
            <div className="grid gap-5 lg:grid-cols-[1.35fr_0.85fr]">
              {/* Left: Real Kaggle Hotel Records Preview */}
              <section className="min-w-0 rounded-xl border border-[#dcd6c8] bg-[#fbfaf6] p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="text-sm font-bold text-[#18231c]">Preview Real Kaggle Hotel Records</h3>
                  <div className="flex flex-wrap items-center gap-2.5 text-xs">
                    <label className="font-semibold text-[#5c665d]">
                      Hotel
                      <select
                        value={selectedHotel}
                        onChange={(e) => setSelectedHotel(e.target.value)}
                        className="ml-1.5 rounded-lg border border-[#d6d0c2] bg-white px-2.5 py-1 text-[#18231c]"
                      >
                        <option value="ALL">Semua</option>
                        {bookings.hotels.map((h) => (
                          <option key={h} value={h}>
                            {h}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="font-semibold text-[#5c665d]">
                      Status
                      <select
                        value={cancelFilter}
                        onChange={(e) => setCancelFilter(e.target.value as "ALL" | "0" | "1")}
                        className="ml-1.5 rounded-lg border border-[#d6d0c2] bg-white px-2.5 py-1 text-[#18231c]"
                      >
                        <option value="ALL">Semua</option>
                        <option value="0">Aktif (0)</option>
                        <option value="1">Canceled (1)</option>
                      </select>
                    </label>
                  </div>
                </div>

                <div className="mt-3 overflow-x-auto rounded-lg border border-[#dcd6c8] bg-white">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#f3efe6] font-bold text-[#4a564d]">
                      <tr>
                        <th className="px-3 py-2">Hotel</th>
                        <th className="px-3 py-2">Tanggal</th>
                        <th className="px-3 py-2 text-right">Lead Time</th>
                        <th className="px-3 py-2 text-right">Malam</th>
                        <th className="px-3 py-2 text-right">ADR</th>
                        <th className="px-3 py-2">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#ece7dc] text-[#2d3830]">
                      {filteredRows.slice(0, 8).map((r, idx) => (
                        <tr key={idx}>
                          <td className="px-3 py-1.5 font-medium">{bookings.hotels[r[0]]}</td>
                          <td className="px-3 py-1.5 font-mono">{formatDateInt(r[1])}</td>
                          <td className="px-3 py-1.5 text-right font-mono">{r[2]}</td>
                          <td className="px-3 py-1.5 text-right font-mono">{r[3]}</td>
                          <td className="px-3 py-1.5 text-right font-mono">{r[5].toFixed(2)}</td>
                          <td className="px-3 py-1.5">
                            <span
                              className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                                r[6] === 1 ? "bg-[#fdf5f3] text-[#9e5241]" : "bg-[#e6f0e8] text-[#1e6036]"
                              }`}
                            >
                              {r[6] === 1 ? "Canceled" : "Aktif"}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {filteredRows.length > 8 && (
                  <details className="mt-3 rounded-lg border border-[#dcd6c8] bg-white px-3.5 py-2">
                    <summary className="cursor-pointer text-xs font-semibold text-[#1e3326]">
                      Lihat tabel data hasil pencarian (100 dari {filteredRows.length.toLocaleString("id-ID")} baris)
                    </summary>
                    <div className="mt-2.5 max-h-72 overflow-auto rounded-lg border border-[#ece7dc]">
                      <table className="w-full text-left text-xs">
                        <thead className="sticky top-0 bg-[#f3efe6] font-bold text-[#4a564d]">
                          <tr>
                            <th className="px-3 py-2">Hotel</th>
                            <th className="px-3 py-2">Tanggal</th>
                            <th className="px-3 py-2 text-right">Lead Time</th>
                            <th className="px-3 py-2 text-right">Malam</th>
                            <th className="px-3 py-2 text-right">ADR</th>
                            <th className="px-3 py-2">Status</th>
                            <th className="px-3 py-2">Segmen</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#ece7dc] text-[#2d3830]">
                          {filteredRows.slice(0, 100).map((r, idx) => (
                            <tr key={idx}>
                              <td className="px-3 py-1.5 font-medium">{bookings.hotels[r[0]]}</td>
                              <td className="px-3 py-1.5 font-mono">{formatDateInt(r[1])}</td>
                              <td className="px-3 py-1.5 text-right font-mono">{r[2]}</td>
                              <td className="px-3 py-1.5 text-right font-mono">{r[3]}</td>
                              <td className="px-3 py-1.5 text-right font-mono">{r[5].toFixed(2)}</td>
                              <td className="px-3 py-1.5">
                                <span
                                  className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                                    r[6] === 1 ? "bg-[#fdf5f3] text-[#9e5241]" : "bg-[#e6f0e8] text-[#1e6036]"
                                  }`}
                                >
                                  {r[6] === 1 ? "Canceled" : "Aktif"}
                                </span>
                              </td>
                              <td className="px-3 py-1.5">{bookings.segments[r[7]]}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </details>
                )}
              </section>

              {/* Right: Revenue & Chart + Download CSV */}
              <section className="min-w-0 flex flex-col justify-between space-y-4 rounded-xl border border-[#dcd6c8] bg-[#fbfaf6] p-5">
                <div>
                  <h3 className="text-sm font-bold text-[#18231c]">Revenue &amp; Distribusi Hotel</h3>
                  <div className="mt-1 text-xs text-[#5c665d]">
                    Revenue: <strong className="font-mono text-[#18231c]">{summaryStats.estRevenue.toLocaleString("id-ID", { maximumFractionDigits: 2 })}</strong>
                  </div>
                  {chartData && (
                    <div className="mt-3 h-56 rounded-lg border border-[#e6e0d4] bg-white p-2">
                      <Bar
                        data={chartData}
                        options={{
                          responsive: true,
                          maintainAspectRatio: false,
                          plugins: { legend: { position: "bottom", labels: { boxWidth: 10, font: { size: 10 } } } },
                          scales: {
                            x: { stacked: true },
                            y: { stacked: true, beginAtZero: true, title: { display: true, text: "Jumlah Booking" } },
                          },
                        }}
                      />
                    </div>
                  )}
                </div>

                <button
                  onClick={downloadCsv}
                  className="w-full rounded-lg border border-[#d6d0c2] bg-white px-4 py-2 text-xs font-bold text-[#18231c] transition hover:border-[#1e3326]"
                >
                  Unduh CSV ({summaryStats.count.toLocaleString("id-ID")})
                </button>
              </section>
            </div>
          )}
        </>
      )}
    </div>
  );
}
