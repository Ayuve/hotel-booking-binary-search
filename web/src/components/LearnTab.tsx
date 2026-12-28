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
      {/* Unified Control & Playback Panel */}
      <div className="space-y-4 rounded-xl border border-[#dcd6c8] bg-white p-5">
        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <label className="flex items-center gap-1.5 text-[#5d6a62]">
            Ukuran data
            <select
              value={size}
              onChange={(e) => handleSizeChange(Number(e.target.value))}
              className="rounded-lg border border-[#d4cec0] bg-[#faf8f3] px-2.5 py-1.5 font-semibold text-[#16221c]"
            >
              <option value={16}>16</option>
              <option value={32}>32</option>
              <option value={48}>48</option>
            </select>
          </label>

          <label className="flex items-center gap-1.5 text-[#5d6a62]">
            Target
            <NumericInput
              min={0}
              value={target}
              onChange={pickTarget}
              className="w-20 rounded-lg border border-[#d4cec0] bg-[#faf8f3] px-2.5 py-1.5 font-mono font-semibold text-[#16221c]"
            />
          </label>

          <button
            onClick={() => pickTarget(arr[Math.floor(Math.random() * arr.length)])}
            className="rounded-lg border border-[#d4cec0] bg-[#faf8f3] px-3 py-1.5 font-medium text-[#2d3b34] hover:border-[#1a3a2f]"
          >
            Acak (ada)
          </button>
          <button
            onClick={() => pickTarget(arr[Math.floor(arr.length / 2)] + 1)}
            className="rounded-lg border border-[#d4cec0] bg-[#faf8f3] px-3 py-1.5 font-medium text-[#2d3b34] hover:border-[#1a3a2f]"
          >
            Tidak ada
          </button>

          <label className="flex items-center gap-1.5 text-[#5d6a62] sm:ml-auto">
            Mode binary
            <select
              value={mode}
              onChange={(e) => setMode(e.target.value as "iteratif" | "rekursif")}
              className="rounded-lg border border-[#d4cec0] bg-[#faf8f3] px-2.5 py-1.5 font-semibold text-[#16221c]"
            >
              <option value="iteratif">Iteratif</option>
              <option value="rekursif">Rekursif</option>
            </select>
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-[#ece7dc] pt-3.5 text-xs">
          <button
            onClick={() => {
              if (stepIdx >= frames.length - 1) setStepIdx(0);
              setPlaying((p) => !p);
            }}
            className="rounded-lg bg-[#1a3a2f] px-4 py-1.5 font-semibold text-[#f4f1ea] hover:bg-[#234d3f]"
          >
            {playing ? "Jeda" : "Putar"}
          </button>
          <button
            onClick={() => {
              setPlaying(false);
              setStepIdx((s) => Math.max(0, s - 1));
            }}
            className="rounded-lg border border-[#d4cec0] bg-[#faf8f3] px-3 py-1.5 font-medium text-[#2d3b34] hover:border-[#1a3a2f]"
          >
            Sebelumnya
          </button>
          <button
            onClick={() => {
              setPlaying(false);
              setStepIdx((s) => Math.min(frames.length - 1, s + 1));
            }}
            className="rounded-lg border border-[#d4cec0] bg-[#faf8f3] px-3 py-1.5 font-medium text-[#2d3b34] hover:border-[#1a3a2f]"
          >
            Berikutnya
          </button>
          <button
            onClick={() => {
              setPlaying(false);
              setStepIdx(0);
            }}
            className="rounded-lg border border-[#d4cec0] bg-[#faf8f3] px-3 py-1.5 font-medium text-[#2d3b34] hover:border-[#1a3a2f]"
          >
            Ulang
          </button>

          <label className="ml-2 flex items-center gap-2 text-[#5d6a62]">
            Kecepatan
            <input
              type="range"
              min={200}
              max={1300}
              step={100}
              value={speedMs}
              onChange={(e) => setSpeedMs(Number(e.target.value))}
              className="w-24 accent-[#1a3a2f]"
            />
          </label>

          <span className="ml-auto font-mono text-xs text-[#5d6a62]">
            Langkah {stepIdx} dari {frames.length - 1}
          </span>
        </div>
      </div>

      {/* Side-by-Side Clean Comparison Cards */}
      <div className="grid gap-4 md:grid-cols-2">
        {/* Linear Card */}
        <div className="flex flex-col justify-between rounded-xl border border-[#dcd6c8] bg-white p-5">
          <div>
            <h2 className="text-sm font-bold text-[#16221c]">Linear search</h2>
            <p className="text-xs text-[#5d6a62]">Cek satu per satu dari awal.</p>

            <div className={`mt-4 grid gap-1.5 ${gridCols}`}>
              {arr.map((num, idx) => {
                const isCur = idx === cur.linearIdx;
                const passed = idx < cur.linearIdx;
                const matched = isCur && cur.linearFound;
                return (
                  <button
                    key={idx}
                    onClick={() => pickTarget(num)}
                    className={`rounded border py-1.5 text-center font-mono text-[11px] font-medium transition ${
                      matched
                        ? "border-[#15803d] bg-[#15803d] text-white"
                        : isCur
                        ? "border-[#b45309] bg-[#fef3c7] text-[#78350f]"
                        : passed
                        ? "border-[#ece7dc] bg-[#f8f6f0] text-[#b4bdb7]"
                        : "border-[#dcd6c8] bg-[#faf8f3] text-[#16221c] hover:border-[#1a3a2f]"
                    }`}
                  >
                    {num}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-5">
            <div className="text-lg font-bold text-[#16221c]">{cur.linearChecks} cek</div>
            <div className="text-xs text-[#5d6a62]">{cur.linearStatus}</div>
          </div>
        </div>

        {/* Binary Card */}
        <div className="flex flex-col justify-between rounded-xl border border-[#dcd6c8] border-t-2 border-t-[#1a3a2f] bg-white p-5">
          <div>
            <h2 className="text-sm font-bold text-[#16221c]">Binary search ({mode})</h2>
            <p className="text-xs text-[#5d6a62]">Cek tengah, buang separuh yang tidak cocok.</p>

            <div className={`mt-4 grid gap-1.5 ${gridCols}`}>
              {arr.map((num, idx) => {
                const active = !cur.binDone || cur.binFound ? idx >= cur.binLow && idx <= cur.binHigh : false;
                const isMid = idx === cur.binMid;
                const matched = isMid && cur.binFound;
                return (
                  <button
                    key={idx}
                    onClick={() => pickTarget(num)}
                    className={`rounded border py-1.5 text-center font-mono text-[11px] font-medium transition ${
                      matched
                        ? "border-[#15803d] bg-[#15803d] text-white"
                        : isMid
                        ? "border-[#1a3a2f] bg-[#1a3a2f] text-[#f4f1ea]"
                        : active
                        ? "border-[#b7cbbd] bg-[#edf4ef] text-[#16221c]"
                        : "border-[#ece7dc] bg-[#f8f6f0] text-[#b4bdb7]"
                    }`}
                  >
                    {num}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-5 space-y-3">
            <div>
              <div className="text-lg font-bold text-[#16221c]">{cur.binChecks} cek</div>
              <div className="text-xs text-[#5d6a62]">{cur.binStatus}</div>
            </div>

            {mode === "iteratif" ? (
              <div className="rounded-lg border border-[#dcd6c8] bg-[#faf8f3] px-3.5 py-2.5 text-xs">
                <div className="font-semibold text-[#16221c]">Memori: 3 variabel konstan O(1)</div>
                <div className="mt-0.5 font-mono text-[11px] text-[#5d6a62]">
                  low = {cur.binLow}, high = {cur.binHigh}, mid = {cur.binMid >= 0 ? cur.binMid : "-"}
                </div>
              </div>
            ) : (
              <div className="rounded-lg border border-[#e7c4bc] bg-[#fdf5f3] px-3.5 py-2.5 text-xs">
                <div className="font-semibold text-[#9f2d2d]">
                  Memori Call Stack: {cur.callStack.length} frame — O(log n)
                </div>
                <div className="mt-1 flex flex-wrap gap-1 font-mono text-[10px] text-[#9f2d2d]">
                  {cur.callStack.length === 0 ? (
                    <span className="text-[#5d6a62]">Tumpukan masih kosong.</span>
                  ) : (
                    cur.callStack.map((f, i) => (
                      <span key={i} className="rounded border border-[#e7c4bc] bg-white px-1.5 py-0.5">
                        bs({f.low},{f.high})→{f.mid}
                      </span>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <p className="text-xs text-[#5d6a62]">
        Kedua pencarian berjalan bersamaan, satu langkah dihitung satu kali cek. Pilih mode{" "}
        <strong>Rekursif</strong> untuk melihat tumpukan pemanggilan fungsi bertambah.
      </p>

      {/* Clean Collapsed Accordions */}
      <div className="space-y-2.5 pt-1">
        <details className="rounded-xl border border-[#dcd6c8] bg-white px-4 py-3">
          <summary className="cursor-pointer text-xs font-semibold text-[#16221c]">
            Istilah singkat
          </summary>
          <div className="mt-3 grid gap-2.5 text-xs text-[#46534b] sm:grid-cols-3">
            <div>
              <strong className="text-[#16221c]">O(log n):</strong> ukuran data naik 2x, langkah hanya bertambah 1.
            </div>
            <div>
              <strong className="text-[#16221c]">µs (mikrodetik):</strong> sepersejuta detik (1.000 µs = 1 ms).
            </div>
            <div>
              <strong className="text-[#16221c]">ADR &amp; Lead time:</strong> rata-rata tarif kamar/malam &amp; jarak hari pesan–kedatangan.
            </div>
          </div>
        </details>

        <details className="rounded-xl border border-[#dcd6c8] bg-white px-4 py-3">
          <summary className="cursor-pointer text-xs font-semibold text-[#16221c]">
            Ringkasan teori &amp; kode inti (Python / JavaScript)
          </summary>
          <div className="mt-4">
            <TheoryTab />
          </div>
        </details>
      </div>
    </div>
  );
}
