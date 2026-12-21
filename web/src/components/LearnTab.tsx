"use client";

import React, { useEffect, useState } from "react";

const SAMPLE_SORTED = [10, 14, 19, 23, 28, 33, 39, 44, 51, 57, 63, 68, 74, 81, 88, 95];

interface MiniStep {
  linearIdx: number;
  linearFound: boolean;
  linearDone: boolean;
  binLow: number;
  binHigh: number;
  binMid: number;
  binFound: boolean;
  binDone: boolean;
  binMsg: string;
}

function buildRaceSteps(target: number): MiniStep[] {
  const n = SAMPLE_SORTED.length;
  const steps: MiniStep[] = [];

  let lIdx = 0;
  let lFound = false;
  let lDone = false;

  let low = 0;
  let high = n - 1;
  let bFound = false;
  let bDone = false;

  while (!lDone || !bDone) {
    // Advance Linear 1 step
    if (!lDone) {
      if (SAMPLE_SORTED[lIdx] === target) {
        lFound = true;
        lDone = true;
      } else if (SAMPLE_SORTED[lIdx] > target || lIdx >= n - 1) {
        lDone = true;
      }
    }

    // Advance Binary 1 step
    let mid = -1;
    let bMsg = "Binary Search selesai.";
    if (!bDone) {
      if (low <= high) {
        mid = (low + high) >> 1;
        const val = SAMPLE_SORTED[mid];
        if (val === target) {
          bFound = true;
          bDone = true;
          bMsg = `Cek tengah indeks ${mid} (${val}) -> Cocok! Selesai dalam ${steps.length + 1} langkah.`;
        } else if (val < target) {
          bMsg = `Cek tengah indeks ${mid} (${val}) < ${target} -> Buang separuh kiri (geser low = ${mid + 1}).`;
        } else {
          bMsg = `Cek tengah indeks ${mid} (${val}) > ${target} -> Buang separuh kanan (geser high = ${mid - 1}).`;
        }
      } else {
        bDone = true;
        bMsg = `Ruang pencarian habis (low > high) -> Target ${target} tidak ada.`;
      }
    } else if (bFound) {
      bMsg = `Binary Search sudah menemukan ${target} lebih dulu!`;
    }

    steps.push({
      linearIdx: lIdx,
      linearFound: lFound,
      linearDone: lDone,
      binLow: low,
      binHigh: high,
      binMid: mid,
      binFound: bFound,
      binDone: bDone,
      binMsg: bMsg,
    });

    if (!lDone) lIdx += 1;
    if (!bDone && mid >= 0) {
      if (SAMPLE_SORTED[mid] < target) low = mid + 1;
      else if (SAMPLE_SORTED[mid] > target) high = mid - 1;
      if (low > high && !bFound) {
        // Let next iteration record end
      }
    }
    if (steps.length > 20) break;
  }

  return steps;
}

const GLOSSARY = [
  {
    term: "O(log n) — Logaritmik",
    desc: "Setiap kali ukuran data berlipat 2x, jumlah langkah pencarian hanya bertambah 1 langkah. Untuk 86.637 baris data, cukup maksimal 17 langkah.",
  },
  {
    term: "µs (Mikrodetik)",
    desc: "Sepersejuta detik (1.000 µs = 1 milidetik). Dipakai mengukur kecepatan Binary Search karena eksekusinya sangat singkat.",
  },
  {
    term: "ADR (Average Daily Rate)",
    desc: "Rata-rata tarif kamar hotel per malam pada dataset Hotel Booking Demand.",
  },
  {
    term: "Lead Time",
    desc: "Selisih hari antara tanggal tamu melakukan pemesanan dan tanggal rencana kedatangan (check-in).",
  },
  {
    term: "Call Stack (Tumpukan Rekursi)",
    desc: "Area memori sementara untuk menyimpan pemanggilan fungsi yang belum selesai saat algoritma Rekursif memanggil dirinya sendiri.",
  },
  {
    term: "Pita IQR (Interquartile Range)",
    desc: "Rentang kuartil 25%–75% dari seluruh percobaan. Pita yang sempit menandakan waktu eksekusi sangat stabil.",
  },
];

export default function LearnTab() {
  const [target, setTarget] = useState<number>(74);
  const [steps, setSteps] = useState<MiniStep[]>(() => buildRaceSteps(74));
  const [stepIdx, setStepIdx] = useState<number>(0);
  const [playing, setPlaying] = useState<boolean>(false);

  const startRace = (newTarget: number) => {
    setPlaying(false);
    setTarget(newTarget);
    setSteps(buildRaceSteps(newTarget));
    setStepIdx(0);
  };

  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => {
      setStepIdx((prev) => {
        if (prev >= steps.length - 1) {
          setPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 750);
    return () => clearInterval(id);
  }, [playing, steps.length]);

  const cur = steps[stepIdx] ?? steps[0];

  return (
    <div className="space-y-6">
      {/* Intro Hero Concept */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="max-w-3xl space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
            Pengantar untuk Semua Pembaca
          </p>
          <h2 className="text-xl font-bold text-slate-900">
            Mengapa Binary Search Jauh Lebih Cepat dari Pencarian Biasa?
          </h2>
          <p className="text-sm leading-relaxed text-slate-600">
            Bayangkan kamu mencari satu tanggal kedatangan di antara{" "}
            <strong className="text-slate-900">86.637 catatan reservasi hotel</strong>. Cara biasa (
            <em>Linear Search</em>) mengecek baris demi baris dari nomor 1 sampai ketemu — paling
            buruk harus memeriksa 86.637 kali. Jika daftar sudah diurutkan lebih dulu,{" "}
            <strong className="text-teal-700">Binary Search</strong> cukup melompat ke nilai tengah,
            lalu membuang setengah bagian yang tidak cocok. Hasilnya: maksimal hanya{" "}
            <strong className="text-slate-900">17 langkah</strong>!
          </p>
        </div>
      </section>

      {/* Interactive Mini Race */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Simulasi Mini: Adu Cepat Linear Search vs Binary Search (16 Angka Terurut)
            </h3>
            <p className="text-xs text-slate-500">
              Klik angka target di bawah atau pilih skenario &ldquo;Tidak Ada (50)&rdquo;, lalu klik Putar Simulasi.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {[19, 44, 74, 95].map((v) => (
              <button
                key={v}
                onClick={() => startRace(v)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                  target === v
                    ? "border-teal-600 bg-teal-50 text-teal-800"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                Cari: {v}
              </button>
            ))}
            <button
              onClick={() => startRace(50)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                target === 50
                  ? "border-rose-600 bg-rose-50 text-rose-800"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              Target Absen: 50
            </button>
          </div>
        </div>

        {/* Controls */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => {
                if (stepIdx >= steps.length - 1) setStepIdx(0);
                setPlaying((p) => !p);
              }}
              className="rounded-lg bg-teal-700 px-4 py-1.5 text-xs font-semibold text-white hover:bg-teal-800"
            >
              {playing ? "Jeda" : "Putar Simulasi"}
            </button>
            <button
              onClick={() => {
                setPlaying(false);
                setStepIdx((i) => Math.max(0, i - 1));
              }}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Sebelumnya
            </button>
            <button
              onClick={() => {
                setPlaying(false);
                setStepIdx((i) => Math.min(steps.length - 1, i + 1));
              }}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Berikutnya
            </button>
            <button
              onClick={() => {
                setPlaying(false);
                setStepIdx(0);
              }}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Reset
            </button>
          </div>
          <span className="rounded-full bg-slate-100 px-3 py-1 font-mono text-xs font-semibold text-slate-700">
            Langkah {stepIdx + 1} / {steps.length} · Target = {target}
          </span>
        </div>

        {/* Race Visuals */}
        <div className="mt-5 grid gap-5 lg:grid-cols-2">
          {/* Linear */}
          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-sm font-bold text-slate-800">1. Linear Search O(n) — Cek Satu per Satu</span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                  cur.linearFound
                    ? "bg-emerald-100 text-emerald-800"
                    : cur.linearDone
                    ? "bg-rose-100 text-rose-800"
                    : "bg-slate-200 text-slate-700"
                }`}
              >
                {cur.linearFound
                  ? `Ketemu di indeks ${cur.linearIdx}`
                  : cur.linearDone
                  ? "Tidak ditemukan"
                  : `Memeriksa indeks ${cur.linearIdx}`}
              </span>
            </div>
            <div className="grid grid-cols-8 gap-1.5">
              {SAMPLE_SORTED.map((num, idx) => {
                const isCur = idx === cur.linearIdx;
                const passed = idx < cur.linearIdx;
                const matched = isCur && cur.linearFound;
                return (
                  <button
                    key={idx}
                    onClick={() => startRace(num)}
                    className={`rounded border py-2 text-center font-mono text-xs font-semibold transition ${
                      matched
                        ? "border-emerald-600 bg-emerald-600 text-white"
                        : isCur
                        ? "border-amber-500 bg-amber-100 text-amber-900"
                        : passed
                        ? "border-slate-200 bg-slate-200/70 text-slate-400 line-through"
                        : "border-slate-200 bg-white text-slate-700 hover:border-slate-400"
                    }`}
                  >
                    {num}
                  </button>
                );
              })}
            </div>
            <p className="mt-3 text-xs text-slate-600">
              Total cek sejauh ini: <strong>{cur.linearIdx + 1} kali</strong>. Semakin ke kanan posisi target, semakin lama pencariannya.
            </p>
          </div>

          {/* Binary */}
          <div className="rounded-lg border border-teal-200 bg-teal-50/40 p-4">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-sm font-bold text-teal-950">2. Binary Search O(log n) — Belah Dua</span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                  cur.binFound
                    ? "bg-emerald-100 text-emerald-800"
                    : cur.binDone
                    ? "bg-rose-100 text-rose-800"
                    : "bg-teal-100 text-teal-800"
                }`}
              >
                {cur.binFound
                  ? `Ketemu di indeks ${cur.binMid}`
                  : cur.binDone
                  ? "Tidak ditemukan"
                  : `Ruang aktif [${cur.binLow}..${cur.binHigh}]`}
              </span>
            </div>
            <div className="grid grid-cols-8 gap-1.5">
              {SAMPLE_SORTED.map((num, idx) => {
                const inRange = !cur.binDone || cur.binFound ? idx >= cur.binLow && idx <= cur.binHigh : false;
                const isMid = idx === cur.binMid;
                const matched = isMid && cur.binFound;
                return (
                  <button
                    key={idx}
                    onClick={() => startRace(num)}
                    className={`rounded border py-2 text-center font-mono text-xs font-semibold transition ${
                      matched
                        ? "border-emerald-600 bg-emerald-600 text-white"
                        : isMid
                        ? "border-teal-700 bg-teal-700 text-white"
                        : inRange
                        ? "border-teal-300 bg-white text-teal-900"
                        : "border-slate-200 bg-slate-100 text-slate-300 line-through"
                    }`}
                  >
                    {num}
                  </button>
                );
              })}
            </div>
            <p className="mt-3 text-xs font-medium text-teal-900">{cur.binMsg}</p>
          </div>
        </div>
      </section>

      {/* Iteratif vs Rekursif Analogy */}
      <section className="grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-2 inline-block rounded-md bg-teal-50 px-2.5 py-1 text-xs font-bold text-teal-800">
            Pendekatan 1: Binary Search Iteratif
          </div>
          <h3 className="text-base font-bold text-slate-900">Hemat Memori: O(1) Konstan</h3>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Bekerja memakai satu perulangan <code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-xs">while</code> yang langsung menggeser batas kiri (<code className="font-mono text-xs">low</code>) dan kanan (<code className="font-mono text-xs">high</code>). Ibarat mencari kata di kamus memakai dua pembatas jari: meja tetap rapi, hanya butuh 3 variabel saja berapa pun banyaknya halaman.
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-2 inline-block rounded-md bg-rose-50 px-2.5 py-1 text-xs font-bold text-rose-800">
            Pendekatan 2: Binary Search Rekursif
          </div>
          <h3 className="text-base font-bold text-slate-900">Butuh Tumpukan Memori: O(log n)</h3>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Bekerja dengan memanggil fungsinya sendiri untuk separuh bagian berikutnya. Setiap pemanggilan baru menumpuk catatan sementara di memori (<em>call stack frame</em>). Jumlah tebakannya sama persis dengan Iteratif, tetapi lebih lambat sedikit karena biaya membuat dan menutup tumpukan fungsi.
          </p>
        </div>
      </section>

      {/* Glossary */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="text-base font-bold text-slate-900">
          Glosarium Istilah Penting (Supaya Tidak Bingung Saat Membaca Grafik)
        </h3>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {GLOSSARY.map((item) => (
            <div key={item.term} className="rounded-lg border border-slate-200 bg-slate-50/60 p-3.5">
              <div className="text-xs font-bold text-slate-900">{item.term}</div>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
