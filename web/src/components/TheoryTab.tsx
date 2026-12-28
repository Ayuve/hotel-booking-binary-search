"use client";

import React, { useState } from "react";

const PY_CODE = `def binary_search_iteratif(arr, target):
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
    return binary_search_rekursif(arr, low, mid - 1, target)

def lower_bound_iteratif(arr, target):
    low, high = 0, len(arr)
    while low < high:
        mid = (low + high) // 2
        if arr[mid] < target:
            low = mid + 1
        else:
            high = mid
    return low

def upper_bound_iteratif(arr, target):
    low, high = 0, len(arr)
    while low < high:
        mid = (low + high) // 2
        if arr[mid] <= target:
            low = mid + 1
        else:
            high = mid
    return low`;

const JS_CODE = `function binarySearchIteratif(arr, target) {
  let low = 0, high = arr.length - 1;
  while (low <= high) {
    const mid = (low + high) >> 1;
    if (arr[mid] === target) return mid;
    if (arr[mid] < target) low = mid + 1;
    else high = mid - 1;
  }
  return -1;
}

function binarySearchRekursif(arr, low, high, target) {
  if (low > high) return -1;
  const mid = (low + high) >> 1;
  if (arr[mid] === target) return mid;
  if (arr[mid] < target) {
    return binarySearchRekursif(arr, mid + 1, high, target);
  }
  return binarySearchRekursif(arr, low, mid - 1, target);
}

function lowerBoundIteratif(arr, target) {
  let low = 0, high = arr.length;
  while (low < high) {
    const mid = (low + high) >> 1;
    if (arr[mid] < target) low = mid + 1;
    else high = mid;
  }
  return low;
}`;

export default function TheoryTab() {
  const [lang, setLang] = useState<"python" | "javascript">("python");

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-[#bfd3c5] bg-[#edf4ef] p-5">
        <p className="text-xs font-bold uppercase tracking-wider text-[#1a3a2f]">
          Kesimpulan Praktis
        </p>
        <p className="mt-1 text-sm leading-relaxed text-[#16221c]">
          Jika data sudah diurutkan terlebih dahulu, gunakan <strong>Binary Search Iteratif</strong>{" "}
          (beserta <code className="font-mono text-xs">lower_bound</code> dan{" "}
          <code className="font-mono text-xs">upper_bound</code> untuk pencarian rentang). Jumlah
          langkah pembandingannya sama persis dengan versi Rekursif, tetapi versi Iteratif
          konsisten lebih cepat dan memakai memori tetap <strong>O(1)</strong>.
        </p>
      </div>

      {/* Asymptotic Table */}
      <section className="overflow-hidden rounded-xl border border-[#dcd6c8] bg-white">
        <div className="border-b border-[#dcd6c8] bg-[#faf8f3] px-6 py-4">
          <h3 className="text-base font-bold text-[#16221c]">
            Perbandingan Kompleksitas Teoretis (Iteratif vs Rekursif)
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#f4f1ea] text-xs font-bold uppercase text-[#46534b]">
              <tr>
                <th className="px-6 py-3">Aspek</th>
                <th className="px-6 py-3">Binary Search Iteratif</th>
                <th className="px-6 py-3">Binary Search Rekursif</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ece7dc] text-[#35423b]">
              <tr>
                <td className="px-6 py-3 font-semibold text-[#16221c]">Prinsip Kerja</td>
                <td className="px-6 py-3">
                  Loop <code className="font-mono text-xs">while low &lt;= high</code>, memperbarui indeks di tempat
                </td>
                <td className="px-6 py-3">
                  Memanggil fungsi berulang untuk sub-array berukuran ⌊n/2⌋
                </td>
              </tr>
              <tr>
                <td className="px-6 py-3 font-semibold text-[#16221c]">Relasi / Batas Langkah</td>
                <td className="px-6 py-3">Maksimal ⌊log₂ n⌋ + 1 iterasi</td>
                <td className="px-6 py-3">
                  T(n) = T(n/2) + c ⇒ Θ(log n) (Master Theorem: a=1, b=2, d=0)
                </td>
              </tr>
              <tr>
                <td className="px-6 py-3 font-semibold text-[#16221c]">Best Case</td>
                <td className="px-6 py-3">Ω(1) — target tepat di tengah awal</td>
                <td className="px-6 py-3">Ω(1) — target ditemukan di panggilan ke-1</td>
              </tr>
              <tr>
                <td className="px-6 py-3 font-semibold text-[#16221c]">Average &amp; Worst Case</td>
                <td className="px-6 py-3">Θ(log n) &amp; O(log n)</td>
                <td className="px-6 py-3">Θ(log n) &amp; O(log n)</td>
              </tr>
              <tr>
                <td className="px-6 py-3 font-semibold text-[#16221c]">Space Complexity</td>
                <td className="px-6 py-3 font-bold text-[#1a3a2f]">O(1) — Konstan</td>
                <td className="px-6 py-3 font-bold text-[#b93829]">O(log n) — Call stack frame</td>
              </tr>
              <tr>
                <td className="px-6 py-3 font-semibold text-[#16221c]">Overhead Praktis</td>
                <td className="px-6 py-3">Sangat rendah (hanya lompatan loop)</td>
                <td className="px-6 py-3">Lebih tinggi (alokasi stack &amp; return tiap langkah)</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Executive Summary matching ipynb Cell 16 */}
      <section className="rounded-xl border border-[#dcd6c8] bg-white p-6">
        <h3 className="text-base font-bold text-[#16221c]">
          Ringkasan Eksekutif &amp; Rekomendasi Implementasi
        </h3>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-relaxed text-[#35423b]">
          <li>
            <strong>Integritas Data (Data Hygiene):</strong> Pipeline cleaning menyaring baris anomali (tamu nol, tarif ADR tidak wajar, lama inap 0 malam, dan duplikasi eksak) dari 119.390 menjadi 86.637 baris operasional valid.
          </li>
          <li>
            <strong>Validasi Kesamaan Jumlah Langkah:</strong> Untuk seluruh ukuran n, jumlah perbandingan antara Iteratif dan Rekursif terbukti 100% identik (≤ ⌊log₂ n⌋ + 1, maksimal 16–17 langkah).
          </li>
          <li>
            <strong>Bukti Empiris Kelas O(log n) &amp; Keunggulan Iteratif:</strong> Pencocokan kurva menunjukkan korelasi kuat terhadap pertumbuhan log₂(n) dan percepatan ribuan kali dibanding Linear Search O(n), dengan Iteratif unggul di kecepatan maupun memori (O(1) vs O(log n)).
          </li>
          <li>
            <strong>Rekomendasi Produksi:</strong> Terapkan Binary Search Iteratif (bersama <code className="font-mono text-xs">lower_bound_iteratif</code> dan <code className="font-mono text-xs">upper_bound_iteratif</code>) untuk kueri rentang pada backend pencarian reservasi hotel.
          </li>
        </ol>
      </section>

      {/* Code Viewer */}
      <section className="overflow-hidden rounded-xl border border-[#dcd6c8] bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#dcd6c8] bg-[#faf8f3] px-6 py-3.5">
          <div>
            <h3 className="text-base font-bold text-[#16221c]">Implementasi Kode Inti</h3>
            <p className="text-xs text-[#5d6a62]">
              Logika Python (notebook &amp; benchmark) identik dengan logika JavaScript (simulator web).
            </p>
          </div>
          <div className="inline-flex rounded-lg border border-[#dcd6c8] bg-[#f4f1ea] p-0.5">
            <button
              onClick={() => setLang("python")}
              className={`rounded-md px-3 py-1 text-xs font-semibold transition ${
                lang === "python" ? "bg-white text-[#16221c] shadow-sm" : "text-[#5d6a62] hover:text-[#16221c]"
              }`}
            >
              Python (.ipynb)
            </button>
            <button
              onClick={() => setLang("javascript")}
              className={`rounded-md px-3 py-1 text-xs font-semibold transition ${
                lang === "javascript" ? "bg-white text-[#16221c] shadow-sm" : "text-[#5d6a62] hover:text-[#16221c]"
              }`}
            >
              JavaScript (Web)
            </button>
          </div>
        </div>
        <pre className="overflow-x-auto bg-[#14201a] p-5 font-mono text-xs leading-relaxed text-[#edf2ef]">
          <code>{lang === "python" ? PY_CODE : JS_CODE}</code>
        </pre>
      </section>
    </div>
  );
}
