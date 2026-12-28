"use client";

import React, { useEffect, useMemo, useState } from "react";
import TheoryTab from "./TheoryTab";
import NumericInput from "./NumericInput";

function generateSortedArray(size: number): number[] {
  const arr: number[] = [];
  let v = 12;
  for (let i = 0; i < size; i++) {
    v += 5 + ((i * 7) % 9);
    arr.push(v);
  }
  return arr;
}

interface StepFrame {
  linearIdx: number;
  linearChecks: number;
  linearStatus: string;
  linearFound: boolean;
  linearDone: boolean;
  binLow: number;
  binHigh: number;
  binMid: number;
  binChecks: number;
  binStatus: string;
  binFound: boolean;
  binDone: boolean;
  callStack: { low: number; high: number; mid: number }[];
}

function buildSteps(arr: number[], target: number): StepFrame[] {
  const n = arr.length;
  const frames: StepFrame[] = [
    {
      linearIdx: -1,
      linearChecks: 0,
      linearStatus: "Belum mulai.",
      linearFound: false,
      linearDone: false,
      binLow: 0,
      binHigh: n - 1,
      binMid: -1,
      binChecks: 0,
      binStatus: "Belum mulai.",
      binFound: false,
      binDone: false,
      callStack: [],
    },
  ];

  let lIdx = 0;
  let lChecks = 0;
  let lFound = false;
  let lDone = false;
  let lStatus = "Belum mulai.";

  let low = 0;
  let high = n - 1;
  let bChecks = 0;
  let bFound = false;
  let bDone = false;
  let bStatus = "Belum mulai.";
  const stack: { low: number; high: number; mid: number }[] = [];

  while (!lDone || !bDone) {
    // Advance Linear 1 step
    if (!lDone) {
      lChecks += 1;
      if (arr[lIdx] === target) {
        lFound = true;
        lDone = true;
        lStatus = `Ketemu di indeks ${lIdx} (${arr[lIdx]}).`;
      } else if (arr[lIdx] > target || lIdx >= n - 1) {
        lDone = true;
        lStatus = `Tidak ketemu (berhenti di indeks ${lIdx}).`;
      } else {
        lStatus = `Cek indeks ${lIdx} (${arr[lIdx]}) != ${target}.`;
      }
    }

    // Advance Binary 1 step
    let mid = -1;
    if (!bDone) {
      if (low <= high) {
        mid = (low + high) >> 1;
        bChecks += 1;
        stack.push({ low, high, mid });
        if (arr[mid] === target) {
          bFound = true;
          bDone = true;
          bStatus = `Ketemu di indeks ${mid} (${arr[mid]}).`;
        } else if (arr[mid] < target) {
          bStatus = `Tengah ${arr[mid]} < ${target}, geser ke kanan.`;
        } else {
          bStatus = `Tengah ${arr[mid]} > ${target}, geser ke kiri.`;
        }
      } else {
        bDone = true;
        bStatus = `Tidak ketemu (ruang habis).`;
      }
    }

    frames.push({
      linearIdx: lIdx,
      linearChecks: lChecks,
      linearStatus: lStatus,
      linearFound: lFound,
      linearDone: lDone,
      binLow: low,
      binHigh: high,
      binMid: mid,
      binChecks: bChecks,
      binStatus: bStatus,
      binFound: bFound,
      binDone: bDone,
      callStack: [...stack],
    });

    if (!lDone) lIdx += 1;
    if (!bDone && mid >= 0) {
      if (arr[mid] < target) low = mid + 1;
      else if (arr[mid] > target) high = mid - 1;
    }
    if (frames.length > n + 2) break;
  }

  return frames;
}

export default function LearnTab() {
  const [size, setSize] = useState<number>(16);
  const arr = useMemo(() => generateSortedArray(size), [size]);

  const [target, setTarget] = useState<number>(() => generateSortedArray(16)[10]);
  const [mode, setMode] = useState<"iteratif" | "rekursif">("iteratif");
  const [stepIdx, setStepIdx] = useState<number>(0);
  const [playing, setPlaying] = useState<boolean>(false);
  const [speedMs, setSpeedMs] = useState<number>(650);

  const frames = useMemo(() => buildSteps(arr, target), [arr, target]);
  const cur = frames[stepIdx] ?? frames[0];

  const handleSizeChange = (newSize: number) => {
    setPlaying(false);
    setSize(newSize);
    const nextArr = generateSortedArray(newSize);
    setTarget(nextArr[Math.floor(newSize * 0.65)]);
    setStepIdx(0);
  };

  const pickTarget = (val: number) => {
    setPlaying(false);
    setTarget(val);
    setStepIdx(0);
  };

  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => {
      setStepIdx((prev) => {
        if (prev >= frames.length - 1) {
          setPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, speedMs);
    return () => clearInterval(id);
  }, [playing, speedMs, frames.length]);

  const gridCols = size <= 16 ? "grid-cols-8" : size <= 32 ? "grid-cols-8" : "grid-cols-8 sm:grid-cols-12";

  return (
    <div className="space-y-5">
      {/* Page Serif Title */}
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="font-serif text-2xl font-semibold tracking-tight text-[#18231c] sm:text-3xl">
            Simulasi Algoritma: Iteratif vs Rekursif
          </h1>
          <p className="mt-1 text-xs text-[#5c665d]">
            Amati pemindaian berurutan Linear Search O(n) melawan pemotongan ruang separuh Binary Search O(log n).
          </p>
        </div>
        <span className="font-mono text-xs text-[#5c665d]">
          Langkah {stepIdx} dari {frames.length - 1}
        </span>
      </div>

      {/* Unified Control & Playback Bar */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[#dcd6c8] bg-[#fbfaf6] px-4 py-3 text-xs">
        <label className="flex items-center gap-1.5 text-[#5c665d]">
          Ukuran
          <select
            value={size}
            onChange={(e) => handleSizeChange(Number(e.target.value))}
            className="rounded-lg border border-[#d6d0c2] bg-white px-2.5 py-1.5 font-semibold text-[#18231c]"
          >
            <option value={16}>16</option>
            <option value={32}>32</option>
            <option value={48}>48</option>
          </select>
        </label>

        <label className="flex items-center gap-1.5 text-[#5c665d]">
          Target
          <NumericInput
            min={0}
            value={target}
            onChange={pickTarget}
            className="w-16 rounded-lg border border-[#d6d0c2] bg-white px-2.5 py-1.5 font-mono font-semibold text-[#18231c]"
          />
        </label>

        <button
          onClick={() => pickTarget(arr[Math.floor(Math.random() * arr.length)])}
          className="rounded-lg border border-[#d6d0c2] bg-white px-3 py-1.5 font-medium text-[#2d3b34] hover:border-[#1e3326]"
        >
          Acak (ada)
        </button>
        <button
          onClick={() => pickTarget(arr[Math.floor(arr.length / 2)] + 1)}
          className="rounded-lg border border-[#d6d0c2] bg-white px-3 py-1.5 font-medium text-[#2d3b34] hover:border-[#1e3326]"
        >
          Tidak ada
        </button>

        <label className="flex items-center gap-1.5 text-[#5c665d]">
          Mode
          <select
            value={mode}
            onChange={(e) => setMode(e.target.value as "iteratif" | "rekursif")}
            className="rounded-lg border border-[#d6d0c2] bg-white px-2.5 py-1.5 font-semibold text-[#18231c]"
          >
            <option value="iteratif">Iteratif</option>
            <option value="rekursif">Rekursif</option>
          </select>
        </label>

        <label className="flex items-center gap-2 text-[#5c665d]">
          Kecepatan
          <input
            type="range"
            min={200}
            max={1300}
            step={100}
            value={speedMs}
            onChange={(e) => setSpeedMs(Number(e.target.value))}
            className="w-20 accent-[#1e3326]"
          />
        </label>

        <div className="flex flex-wrap items-center gap-1.5 sm:ml-auto">
          <button
            onClick={() => {
              if (stepIdx >= frames.length - 1) setStepIdx(0);
              setPlaying((p) => !p);
            }}
            className="rounded-lg bg-[#1e3326] px-3.5 py-1.5 font-semibold text-[#f5f2ea] hover:bg-[#14241a]"
          >
            {playing ? "Jeda" : "Putar"}
          </button>
          <button
            onClick={() => {
              setPlaying(false);
              setStepIdx((s) => Math.max(0, s - 1));
            }}
            className="rounded-lg border border-[#d6d0c2] bg-white px-2.5 py-1.5 font-medium text-[#2d3b34] hover:border-[#1e3326]"
          >
            Sebelumnya
          </button>
          <button
            onClick={() => {
              setPlaying(false);
              setStepIdx((s) => Math.min(frames.length - 1, s + 1));
            }}
            className="rounded-lg border border-[#d6d0c2] bg-white px-2.5 py-1.5 font-medium text-[#2d3b34] hover:border-[#1e3326]"
          >
            Berikutnya
          </button>
          <button
            onClick={() => {
              setPlaying(false);
              setStepIdx(0);
            }}
            className="rounded-lg border border-[#d6d0c2] bg-white px-2.5 py-1.5 font-medium text-[#2d3b34] hover:border-[#1e3326]"
          >
            Ulang
          </button>
        </div>
      </div>

      {/* Side-by-Side Comparison: Terracotta Linear vs Forest Olive Binary */}
      <div className="grid gap-4 md:grid-cols-2">
        {/* Linear Card */}
        <div className="flex flex-col justify-between rounded-xl border border-[#dcd6c8] bg-[#fbfaf6] p-5">
          <div>
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#18231c]">Linear Search O(n)</h2>
              <span className="font-mono text-xs font-bold text-[#9e5241]">{cur.linearChecks} cek</span>
            </div>
            <p className="mt-0.5 text-xs text-[#667067]">Cek satu per satu dari awal.</p>

            <div className={`mt-4 grid gap-1.5 ${gridCols}`}>
              {arr.map((num, idx) => {
                const isCur = idx === cur.linearIdx;
                const passed = idx < cur.linearIdx;
                const matched = isCur && cur.linearFound;
                return (
                  <button
                    key={idx}
                    onClick={() => pickTarget(num)}
                    className={`rounded border py-1.5 text-center font-mono text-[11px] font-semibold transition ${
                      matched
                        ? "border-[#1e6036] bg-[#1e6036] text-white"
                        : isCur
                        ? "border-[#9e5241] bg-[#9e5241] text-white"
                        : passed
                        ? "border-[#e6ddd7] bg-[#efe7e2] text-[#b49d96]"
                        : "border-[#d8c0ba] bg-[#e9d5cf] text-[#5e2f24] hover:border-[#9e5241]"
                    }`}
                  >
                    {num}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-[#e8e3d8] pt-3 text-xs text-[#5c665d]">
            <span>{cur.linearStatus}</span>
            <span className="font-mono text-[11px]">indeks: {cur.linearIdx >= 0 ? cur.linearIdx : "-"}</span>
          </div>
        </div>

        {/* Binary Card */}
        <div className="flex flex-col justify-between rounded-xl border border-[#c6d3c7] border-t-2 border-t-[#1e3326] bg-[#fbfaf6] p-5">
          <div>
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#18231c]">Binary Search ({mode}) O(log n)</h2>
              <span className="font-mono text-xs font-bold text-[#1e3326]">{cur.binChecks} cek</span>
            </div>
            <p className="mt-0.5 text-xs text-[#667067]">Cek tengah (mid), buang separuh ruang tidak cocok.</p>

            <div className={`mt-4 grid gap-1.5 ${gridCols}`}>
              {arr.map((num, idx) => {
                const active = !cur.binDone || cur.binFound ? idx >= cur.binLow && idx <= cur.binHigh : false;
                const isMid = idx === cur.binMid;
                const matched = isMid && cur.binFound;
                return (
                  <button
                    key={idx}
                    onClick={() => pickTarget(num)}
                    className={`rounded border py-1.5 text-center font-mono text-[11px] font-semibold transition ${
                      matched
                        ? "border-[#1e6036] bg-[#1e6036] text-white"
                        : isMid
                        ? "border-[#1e3326] bg-[#1e3326] text-[#f5f2ea]"
                        : active
                        ? "border-[#6e907a] bg-[#dbe6dd] text-[#18231c]"
                        : "border-[#e4e1d8] bg-[#eeece6] text-[#b2b8b3]"
                    }`}
                  >
                    {num}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-[#e8e3d8] pt-3 text-xs text-[#5c665d]">
            <span>{cur.binStatus}</span>
            <span className="font-mono text-[11px]">
              low={cur.binLow} mid={cur.binMid >= 0 ? cur.binMid : "-"} high={cur.binHigh}
            </span>
          </div>
        </div>
      </div>

      {/* Live Memory Profiler Card matching StaySearch Lab Panel 2 */}
      <div className="rounded-xl border border-[#dcd6c8] bg-[#fbfaf6] p-5">
        <h3 className="text-sm font-bold text-[#18231c]">Live Memory Profiler</h3>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          <div className={`rounded-lg border p-3.5 text-xs ${mode === "iteratif" ? "border-[#1e3326] bg-white" : "border-[#dcd6c8] bg-white/70"}`}>
            <div className="font-bold text-[#1e3326]">Iteratif: O(1)</div>
            <div className="mt-1 font-mono text-[11px] text-[#5c665d]">
              Variabel Tetap: low = {cur.binLow}, mid = {cur.binMid >= 0 ? cur.binMid : "-"}, high = {cur.binHigh}, target = {target}
            </div>
          </div>
          <div className={`rounded-lg border p-3.5 text-xs ${mode === "rekursif" ? "border-[#9e5241] bg-[#fdf6f4]" : "border-[#dcd6c8] bg-white/70"}`}>
            <div className="font-bold text-[#9e5241]">
              Rekursif: Call Stack O(log n) &middot; {cur.callStack.length} frame
            </div>
            <div className="mt-1.5 flex flex-wrap gap-1 font-mono text-[10px] text-[#7c3b2d]">
              {cur.callStack.length === 0 ? (
                <span className="text-[#667067]">Tumpukan masih kosong (pilih Mode Rekursif &rarr; Putar).</span>
              ) : (
                cur.callStack.map((f, i) => (
                  <span key={i} className="rounded border border-[#e3c3bc] bg-white px-1.5 py-0.5">
                    bs({f.low},{f.high})&rarr;{f.mid}
                  </span>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Code & Theory Drawer */}
      <div className="space-y-2.5">
        <details className="rounded-xl border border-[#dcd6c8] bg-[#fbfaf6] px-5 py-3.5">
          <summary className="cursor-pointer text-xs font-bold text-[#18231c]">
            Istilah Singkat (O(log n), &micro;s, ADR &amp; Lead Time)
          </summary>
          <div className="mt-3 grid gap-3 text-xs text-[#4a564d] sm:grid-cols-3">
            <div>
              <strong className="text-[#18231c]">O(log n):</strong> ukuran data naik 2x, langkah hanya bertambah 1.
            </div>
            <div>
              <strong className="text-[#18231c]">&micro;s (mikrodetik):</strong> sepersejuta detik (1.000 &micro;s = 1 ms).
            </div>
            <div>
              <strong className="text-[#18231c]">ADR &amp; Lead time:</strong> rata-rata tarif kamar/malam &amp; jarak hari pesan–kedatangan.
            </div>
          </div>
        </details>

        <details open className="rounded-xl border border-[#dcd6c8] bg-[#fbfaf6] px-5 py-4">
          <summary className="cursor-pointer text-xs font-bold text-[#18231c]">
            Code &amp; Theory Drawer (Python .ipynb &amp; JavaScript Web)
          </summary>
          <div className="mt-4">
            <TheoryTab />
          </div>
        </details>
      </div>
    </div>
  );
}
