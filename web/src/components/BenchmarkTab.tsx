"use client";

import React, { useState } from "react";
import {
  BarController,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Filler,
  Legend,
  LinearScale,
  LineController,
  LineElement,
  LogarithmicScale,
  PointElement,
  ScatterController,
  Tooltip,
} from "chart.js";
import { Bar, Chart, Line } from "react-chartjs-2";
import type { AnalysisData } from "@/lib/types";

ChartJS.register(
  BarController,
  LineController,
  ScatterController,
  CategoryScale,
  LinearScale,
  LogarithmicScale,
  PointElement,
  LineElement,
  BarElement,
  Filler,
  Tooltip,
  Legend
);

interface Props {
  analysis: AnalysisData;
}

export default function BenchmarkTab({ analysis }: Props) {
  const [selectedKey, setSelectedKey] = useState<"arrival_date_int" | "lead_time">("arrival_date_int");
  const [splitMonthlyHotel, setSplitMonthlyHotel] = useState<boolean>(false);

  const benchDate = analysis.benchmark.arrival_date_int.records;
  const benchLead = analysis.benchmark.lead_time.records;
  const activeBench = analysis.benchmark[selectedKey];
  const recs = activeBench.records;

  const lastRec = recs[recs.length - 1];
  const wItUs = lastRec.worst_it_ns / 1000;
  const wRecUs = lastRec.worst_rec_ns / 1000;
  const rgItUs = lastRec.range_it_ns / 1000;
  const rgRecUs = lastRec.range_rec_ns / 1000;
  const linUs = lastRec.linear_ns / 1000;

  // Grafik 1A: Best vs Worst + IQR (arrival_date_int)
  const g1LeftData = {
    datasets: [
      {
        label: "IQR Q25 Iteratif",
        data: benchDate.map((r) => ({ x: r.n, y: +(r.worst_it_q25_ns / 1000).toFixed(4) })),
        borderColor: "transparent",
        backgroundColor: "rgba(15, 118, 110, 0.14)",
        pointRadius: 0,
        fill: "+1",
      },
      {
        label: "IQR Q75 Iteratif",
        data: benchDate.map((r) => ({ x: r.n, y: +(r.worst_it_q75_ns / 1000).toFixed(4) })),
        borderColor: "transparent",
        backgroundColor: "rgba(15, 118, 110, 0.14)",
        pointRadius: 0,
        fill: false,
      },
      {
        label: "Worst Case Iteratif (Median)",
        data: benchDate.map((r) => ({ x: r.n, y: +(r.worst_it_ns / 1000).toFixed(4) })),
        borderColor: "#0f766e",
        backgroundColor: "#0f766e",
        borderWidth: 2.5,
        tension: 0.15,
      },
      {
        label: "IQR Q25 Rekursif",
        data: benchDate.map((r) => ({ x: r.n, y: +(r.worst_rec_q25_ns / 1000).toFixed(4) })),
        borderColor: "transparent",
        backgroundColor: "rgba(220, 38, 38, 0.12)",
        pointRadius: 0,
        fill: "+1",
      },
      {
        label: "IQR Q75 Rekursif",
        data: benchDate.map((r) => ({ x: r.n, y: +(r.worst_rec_q75_ns / 1000).toFixed(4) })),
        borderColor: "transparent",
        backgroundColor: "rgba(220, 38, 38, 0.12)",
        pointRadius: 0,
        fill: false,
      },
      {
        label: "Worst Case Rekursif (Median)",
        data: benchDate.map((r) => ({ x: r.n, y: +(r.worst_rec_ns / 1000).toFixed(4) })),
        borderColor: "#dc2626",
        backgroundColor: "#dc2626",
        borderWidth: 2.5,
        tension: 0.15,
      },
      {
        label: "Best Case Iteratif",
        data: benchDate.map((r) => ({ x: r.n, y: +(r.best_it_ns / 1000).toFixed(4) })),
        borderColor: "#0284c7",
        backgroundColor: "#0284c7",
        borderDash: [5, 4],
        borderWidth: 1.8,
      },
      {
        label: "Best Case Rekursif",
        data: benchDate.map((r) => ({ x: r.n, y: +(r.best_rec_ns / 1000).toFixed(4) })),
        borderColor: "#9333ea",
        backgroundColor: "#9333ea",
        borderDash: [5, 4],
        borderWidth: 1.8,
      },
    ],
  };

  // Grafik 1B: Average & Range Search (lead_time)
  const g1RightData = {
    datasets: [
      {
        label: "Average Iteratif",
        data: benchLead.map((r) => ({ x: r.n, y: +(r.avg_it_ns / 1000).toFixed(4) })),
        borderColor: "#0284c7",
        backgroundColor: "#0284c7",
        borderDash: [5, 4],
        borderWidth: 1.8,
      },
      {
        label: "Average Rekursif",
        data: benchLead.map((r) => ({ x: r.n, y: +(r.avg_rec_ns / 1000).toFixed(4) })),
        borderColor: "#9333ea",
        backgroundColor: "#9333ea",
        borderDash: [5, 4],
        borderWidth: 1.8,
      },
      {
        label: "Range Search Iteratif",
        data: benchLead.map((r) => ({ x: r.n, y: +(r.range_it_ns / 1000).toFixed(4) })),
        borderColor: "#0f766e",
        backgroundColor: "#0f766e",
        borderWidth: 2.5,
      },
      {
        label: "Range Search Rekursif",
        data: benchLead.map((r) => ({ x: r.n, y: +(r.range_rec_ns / 1000).toFixed(4) })),
        borderColor: "#dc2626",
        backgroundColor: "#dc2626",
        borderWidth: 2.5,
      },
    ],
  };

  // Grafik 2A: Fit O(log n)
  const g2FitData = {
    datasets: [
      {
        type: "scatter" as const,
        label: "Empiris Iteratif",
        data: recs.map((r) => ({ x: r.n, y: +(r.worst_it_ns / 1000).toFixed(4) })),
        backgroundColor: "#0f766e",
        pointRadius: 4,
      },
      {
        type: "line" as const,
        label: `Fit O(log n) It (R²=${activeBench.fit_it.r2.toFixed(3)})`,
        data: recs.map((r, i) => ({ x: r.n, y: activeBench.fit_it.pred_us[i] })),
        borderColor: "#0f766e",
        borderWidth: 2,
        pointRadius: 0,
      },
      {
        type: "scatter" as const,
        label: "Empiris Rekursif",
        data: recs.map((r) => ({ x: r.n, y: +(r.worst_rec_ns / 1000).toFixed(4) })),
        backgroundColor: "#dc2626",
        pointRadius: 4,
      },
      {
        type: "line" as const,
        label: `Fit O(log n) Rec (R²=${activeBench.fit_rec.r2.toFixed(3)})`,
        data: recs.map((r, i) => ({ x: r.n, y: activeBench.fit_rec.pred_us[i] })),
        borderColor: "#dc2626",
        borderWidth: 2,
        pointRadius: 0,
      },
    ],
  };

  // Grafik 2B: Binary vs Linear (Log-Log)
  const g2VsLinearData = {
    datasets: [
      {
        label: "Linear Search O(n)",
        data: recs.map((r) => ({ x: r.n, y: +(r.linear_ns / 1000).toFixed(4) })),
        borderColor: "#64748b",
        backgroundColor: "#64748b",
        borderWidth: 2,
      },
      {
        label: "Binary Rekursif O(log n)",
        data: recs.map((r) => ({ x: r.n, y: +(r.worst_rec_ns / 1000).toFixed(4) })),
        borderColor: "#dc2626",
        backgroundColor: "#dc2626",
        borderWidth: 2,
      },
      {
        label: "Binary Iteratif O(log n)",
        data: recs.map((r) => ({ x: r.n, y: +(r.worst_it_ns / 1000).toFixed(4) })),
        borderColor: "#0f766e",
        backgroundColor: "#0f766e",
        borderWidth: 2.5,
      },
    ],
  };

  // Grafik 2C: Peak Memory
  const g2MemData = {
    datasets: [
      {
        label: "Iteratif O(1) (Bytes)",
        data: recs.map((r) => ({ x: r.n, y: r.mem_it_bytes })),
        borderColor: "#0f766e",
        backgroundColor: "#0f766e",
        borderWidth: 2.5,
      },
      {
        label: "Rekursif O(log n) (Bytes)",
        data: recs.map((r) => ({ x: r.n, y: r.mem_rec_bytes })),
        borderColor: "#dc2626",
        backgroundColor: "#dc2626",
        borderWidth: 2.5,
      },
    ],
  };

  // Grafik 0: Cleaning & EDA
  const cleanChartData = {
    labels: analysis.cleaning_report.map((r) => r.tahap),
    datasets: [
      {
        label: "Sisa Baris Valid",
        data: analysis.cleaning_report.map((r) => r.sisa_baris),
        backgroundColor: "#0f766e",
        borderRadius: 4,
      },
    ],
  };

  const monthLabels = analysis.eda.monthly_total.map((m) => m.ym);
  const monthlyChartData = splitMonthlyHotel
    ? {
        labels: monthLabels,
        datasets: [
          {
            label: "City Hotel",
            data: monthLabels.map(
              (ym) =>
                analysis.eda.monthly_by_hotel.find((x) => x.ym === ym && x.hotel === "City Hotel")
                  ?.jumlah ?? 0
            ),
            borderColor: "#0f766e",
            backgroundColor: "#0f766e",
            tension: 0.2,
          },
          {
            label: "Resort Hotel",
            data: monthLabels.map(
              (ym) =>
                analysis.eda.monthly_by_hotel.find((x) => x.ym === ym && x.hotel === "Resort Hotel")
                  ?.jumlah ?? 0
            ),
            borderColor: "#0284c7",
            backgroundColor: "#0284c7",
            tension: 0.2,
          },
        ],
      }
    : {
        labels: monthLabels,
        datasets: [
          {
            label: "Total Booking per Bulan",
            data: analysis.eda.monthly_total.map((m) => m.jumlah),
            borderColor: "#1d4ed8",
            backgroundColor: "#1d4ed8",
            tension: 0.2,
          },
        ],
      };

  const leadHistData = {
    labels: analysis.eda.lead_hist.map((h) => h.range),
    datasets: [
      {
        label: "Tidak Cancel (0)",
        data: analysis.eda.lead_hist.map((h) => h.tidak_cancel),
        backgroundColor: "rgba(15, 118, 110, 0.72)",
      },
      {
        label: "Canceled (1)",
        data: analysis.eda.lead_hist.map((h) => h.canceled),
        backgroundColor: "rgba(220, 38, 38, 0.65)",
      },
    ],
  };

  return (
    <div className="space-y-6">
      {/* Banner + Key Switcher */}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
            Pengukuran Python (time.perf_counter_ns &amp; tracemalloc — 15 Batch x 300 Repetisi)
          </p>
          <h2 className="mt-0.5 text-lg font-bold text-slate-900">
            Hasil Benchmark Empiris &amp; Eksplorasi Data (Selaras .ipynb)
          </h2>
          <p className="text-xs text-slate-500">
            Seluruh grafik di bawah menggunakan angka hasil pengukuran langsung di Python agar presisi nanodetik dan memori konsisten 100% dengan notebook.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-slate-600">Kunci Grafik 2 &amp; Tabel:</span>
          <select
            value={selectedKey}
            onChange={(e) => setSelectedKey(e.target.value as "arrival_date_int" | "lead_time")}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800"
          >
            <option value="arrival_date_int">arrival_date_int</option>
            <option value="lead_time">lead_time</option>
          </select>
        </div>
      </section>

      {/* Top Metrics */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="text-xs text-slate-500">Regresi O(log n) Iteratif</div>
          <div className="mt-1 text-xl font-bold text-teal-700">
            R² = {activeBench.fit_it.r2.toFixed(4)}
          </div>
          <div className="mt-0.5 font-mono text-[11px] text-slate-500">
            Slope {activeBench.fit_it.slope.toFixed(3)} µs/bit
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="text-xs text-slate-500">Regresi O(log n) Rekursif</div>
          <div className="mt-1 text-xl font-bold text-rose-700">
            R² = {activeBench.fit_rec.r2.toFixed(4)}
          </div>
          <div className="mt-0.5 font-mono text-[11px] text-slate-500">
            Slope {activeBench.fit_rec.slope.toFixed(3)} µs/bit
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="text-xs text-slate-500">Percepatan vs Pencarian Biasa</div>
          <div className="mt-1 text-xl font-bold text-slate-900">
            {lastRec.speedup.toLocaleString("id-ID")}x lebih cepat
          </div>
          <div className="mt-0.5 text-[11px] text-slate-500">
            Pada skala penuh n = {lastRec.n.toLocaleString("id-ID")}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="text-xs text-slate-500">Memori Puncak (n = {lastRec.n.toLocaleString("id-ID")})</div>
          <div className="mt-1 text-xl font-bold text-slate-900">
            {lastRec.mem_it_bytes} B vs {lastRec.mem_rec_bytes} B
          </div>
          <div className="mt-0.5 text-[11px] text-slate-500">Iteratif konstan vs Rekursif</div>
        </div>
      </div>

      {/* GRAFIK 1 */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="text-base font-bold text-slate-900">
          Grafik 1 — Perbandingan Best, Average, Worst (Median &amp; Pita IQR) &amp; Range Search
        </h3>
        <div className="mt-4 grid gap-6 lg:grid-cols-2">
          <div>
            <h4 className="mb-2 text-xs font-bold text-slate-700">
              Best Case vs Worst Case — Median &amp; Pita IQR (arrival_date_int)
            </h4>
            <div className="h-72">
              <Line
                data={g1LeftData}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: {
                    legend: {
                      position: "bottom",
                      labels: {
                        filter: (item) => !item.text.startsWith("IQR"),
                        boxWidth: 14,
                        font: { size: 11 },
                      },
                    },
                  },
                  scales: {
                    x: { type: "logarithmic", title: { display: true, text: "Jumlah Data n (skala log)" } },
                    y: { beginAtZero: true, title: { display: true, text: "Waktu (µs)" } },
                  },
                }}
              />
            </div>
            <p className="mt-2 rounded-lg bg-slate-50 p-2.5 text-xs text-slate-600">
              <strong>Cara membaca untuk pemula:</strong> Garis putus-putus datar karena target langsung ketemu di tengah. Garis tegas (kasus terburuk) naik sangat landai meskipun data membengkak ke 86.637 baris.
            </p>
          </div>

          <div>
            <h4 className="mb-2 text-xs font-bold text-slate-700">
              Average Case &amp; Range Search (lead_time)
            </h4>
            <div className="h-72">
              <Line
                data={g1RightData}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: {
                    legend: { position: "bottom", labels: { boxWidth: 14, font: { size: 11 } } },
                  },
                  scales: {
                    x: { type: "logarithmic", title: { display: true, text: "Jumlah Data n (skala log)" } },
                    y: { beginAtZero: true, title: { display: true, text: "Waktu (µs)" } },
                  },
                }}
              />
            </div>
            <p className="mt-2 rounded-lg bg-slate-50 p-2.5 text-xs text-slate-600">
              <strong>Cara membaca untuk pemula:</strong> Menguji pencarian acak dan pencarian rentang nilai. Garis Iteratif selalu berada di bawah Rekursif karena lebih ringan dijalankan.
            </p>
          </div>
        </div>
      </section>

      {/* GRAFIK 2 */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="text-base font-bold text-slate-900">
          Grafik 2 — Pembuktian Kurva O(log n), Perbandingan vs Linear O(n), &amp; Memori Puncak ({selectedKey})
        </h3>
        <div className="mt-4 grid gap-6 lg:grid-cols-3">
          <div>
            <h4 className="mb-2 text-xs font-bold text-slate-700">Verifikasi Empiris Kurva O(log n)</h4>
            <div className="h-64">
              <Chart
                type="line"
                data={g2FitData}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: { legend: { position: "bottom", labels: { boxWidth: 12, font: { size: 10 } } } },
                  scales: {
                    x: { type: "linear", title: { display: true, text: "Ukuran Input n" } },
                    y: { beginAtZero: true, title: { display: true, text: "Waktu (µs)" } },
                  },
                }}
              />
            </div>
            <p className="mt-2 rounded-lg bg-slate-50 p-2 text-[11px] text-slate-600">
              Titik ukur nyata mengikuti garis teori logaritmik dengan baik (R² mendekati 1).
            </p>
          </div>

          <div>
            <h4 className="mb-2 text-xs font-bold text-slate-700">Binary O(log n) vs Linear O(n) (Log-Log)</h4>
            <div className="h-64">
              <Line
                data={g2VsLinearData}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: { legend: { position: "bottom", labels: { boxWidth: 12, font: { size: 10 } } } },
                  scales: {
                    x: { type: "logarithmic", title: { display: true, text: "Ukuran Input n (log)" } },
                    y: { type: "logarithmic", title: { display: true, text: "Waktu (µs, log)" } },
                  },
                }}
              />
            </div>
            <p className="mt-2 rounded-lg bg-slate-50 p-2 text-[11px] text-slate-600">
              Pencarian biasa (abu-abu) melonjak hingga ribuan µs, sementara Binary Search tetap di bawah ~5 µs.
            </p>
          </div>

          <div>
            <h4 className="mb-2 text-xs font-bold text-slate-700">Pemakaian Memori Puncak (tracemalloc)</h4>
            <div className="h-64">
              <Line
                data={g2MemData}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: { legend: { position: "bottom", labels: { boxWidth: 12, font: { size: 10 } } } },
                  scales: {
                    x: { type: "logarithmic", title: { display: true, text: "Ukuran Input n (log)" } },
                    y: { beginAtZero: true, title: { display: true, text: "Memori (Bytes)" } },
                  },
                }}
              />
            </div>
            <p className="mt-2 rounded-lg bg-slate-50 p-2 text-[11px] text-slate-600">
              Memori Iteratif datar konstan ({lastRec.mem_it_bytes} B), sedangkan Rekursif naik hingga {lastRec.mem_rec_bytes} B.
            </p>
          </div>
        </div>

        {/* Dynamic Interpretation matching ipynb */}
        <div className="mt-5 rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs leading-relaxed text-slate-700">
          <strong className="block text-sm text-slate-900">Ringkasan Analisis Empiris ({selectedKey}):</strong>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>
              <strong>Jumlah Langkah Identik:</strong> Baik Iteratif maupun Rekursif selalu melakukan jumlah pembandingan yang sama persis (1 langkah di n=1 hingga <strong>{lastRec.comps_iter} langkah</strong> di n={lastRec.n.toLocaleString("id-ID")}).
            </li>
            <li>
              <strong>Iteratif Lebih Cepat:</strong> Pada skala penuh, Iteratif mencatat Worst Case <strong>{wItUs.toFixed(2)} µs</strong> &amp; Range Search <strong>{rgItUs.toFixed(2)} µs</strong> dibanding Rekursif ({wRecUs.toFixed(2)} µs &amp; {rgRecUs.toFixed(2)} µs) karena bebas biaya stack frame rekursi.
            </li>
            <li>
              <strong>Percepatan Ribuan Kali:</strong> Dibanding Linear Search ({linUs.toLocaleString("id-ID", { maximumFractionDigits: 1 })} µs), Binary Search Iteratif lebih cepat <strong>{lastRec.speedup.toLocaleString("id-ID")}x</strong>.
            </li>
          </ul>
        </div>
      </section>

      {/* GRAFIK 0: Cleaning & EDA */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Grafik 0 — Pipeline Pembersihan Data &amp; Eksplorasi Data Hotel
            </h3>
            <p className="text-xs text-slate-500">
              Menyaring {analysis.meta.raw_rows.toLocaleString("id-ID")} baris mentah menjadi{" "}
              {analysis.meta.clean_rows.toLocaleString("id-ID")} baris bersih agar pengujian algoritma valid.
            </p>
          </div>
          <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
            <input
              type="checkbox"
              checked={splitMonthlyHotel}
              onChange={(e) => setSplitMonthlyHotel(e.target.checked)}
              className="accent-teal-700"
            />
            Pisahkan garis per Jenis Hotel
          </label>
        </div>

        <div className="mt-4 grid gap-6 lg:grid-cols-3">
          <div>
            <h4 className="mb-2 text-xs font-bold text-slate-700">1. Retensi Data per Tahap Cleaning</h4>
            <div className="h-60">
              <Bar
                data={cleanChartData}
                options={{
                  indexAxis: "y",
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: { legend: { display: false } },
                  scales: {
                    x: { title: { display: true, text: "Jumlah Baris" } },
                    y: { ticks: { font: { size: 10 } } },
                  },
                }}
              />
            </div>
          </div>

          <div>
            <h4 className="mb-2 text-xs font-bold text-slate-700">2. Volume Booking Bulanan</h4>
            <div className="h-60">
              <Line
                data={monthlyChartData}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: { legend: { position: "bottom", labels: { boxWidth: 12, font: { size: 10 } } } },
                  scales: {
                    x: { ticks: { maxRotation: 45, font: { size: 9 } } },
                    y: { beginAtZero: true, title: { display: true, text: "Booking" } },
                  },
                }}
              />
            </div>
          </div>

          <div>
            <h4 className="mb-2 text-xs font-bold text-slate-700">3. Distribusi Lead Time (Cancel vs Tidak)</h4>
            <div className="h-60">
              <Bar
                data={leadHistData}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: { legend: { position: "bottom", labels: { boxWidth: 12, font: { size: 10 } } } },
                  scales: {
                    x: { ticks: { maxTicksLimit: 8, font: { size: 9 } }, title: { display: true, text: "Lead Time (hari)" } },
                    y: { beginAtZero: true, title: { display: true, text: "Frekuensi" } },
                  },
                }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Full Benchmark Table */}
      <details className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <summary className="cursor-pointer text-sm font-bold text-slate-900">
          Lihat Tabel Benchmark Lengkap ({selectedKey}) &amp; Audit Data Cleaning
        </summary>
        <div className="mt-4 space-y-6">
          <div className="overflow-x-auto rounded-lg border border-slate-200">
            <table className="w-full text-right font-mono text-xs">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-3 py-2">n</th>
                  <th className="px-3 py-2">Cek</th>
                  <th className="px-3 py-2">Best It (ns)</th>
                  <th className="px-3 py-2">Worst It (ns)</th>
                  <th className="px-3 py-2">Worst Rec (ns)</th>
                  <th className="px-3 py-2">Range It (ns)</th>
                  <th className="px-3 py-2">Linear (ns)</th>
                  <th className="px-3 py-2">Speedup</th>
                  <th className="px-3 py-2">Mem It (B)</th>
                  <th className="px-3 py-2">Mem Rec (B)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {recs.map((r) => (
                  <tr key={r.n} className="hover:bg-slate-50">
                    <td className="px-3 py-1.5 font-bold">{r.n.toLocaleString("id-ID")}</td>
                    <td className="px-3 py-1.5">{r.comps_iter}</td>
                    <td className="px-3 py-1.5">{r.best_it_ns.toLocaleString("id-ID")}</td>
                    <td className="px-3 py-1.5 font-semibold text-teal-800">{r.worst_it_ns.toLocaleString("id-ID")}</td>
                    <td className="px-3 py-1.5 text-rose-700">{r.worst_rec_ns.toLocaleString("id-ID")}</td>
                    <td className="px-3 py-1.5">{r.range_it_ns.toLocaleString("id-ID")}</td>
                    <td className="px-3 py-1.5">{r.linear_ns.toLocaleString("id-ID")}</td>
                    <td className="px-3 py-1.5 font-bold">{r.speedup.toLocaleString("id-ID")}x</td>
                    <td className="px-3 py-1.5">{r.mem_it_bytes}</td>
                    <td className="px-3 py-1.5">{r.mem_rec_bytes}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="overflow-x-auto rounded-lg border border-slate-200">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 font-bold text-slate-600">
                  <tr>
                    <th className="px-3 py-2">Tahap Cleaning</th>
                    <th className="px-3 py-2 text-right">Sisa Baris</th>
                    <th className="px-3 py-2 text-right">Dihapus</th>
                    <th className="px-3 py-2 text-right">Retensi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {analysis.cleaning_report.map((c) => (
                    <tr key={c.tahap}>
                      <td className="px-3 py-1.5">{c.tahap}</td>
                      <td className="px-3 py-1.5 text-right font-mono">{c.sisa_baris.toLocaleString("id-ID")}</td>
                      <td className="px-3 py-1.5 text-right font-mono">{c.dihapus.toLocaleString("id-ID")}</td>
                      <td className="px-3 py-1.5 text-right font-mono">{c.retensi_pct}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="overflow-x-auto rounded-lg border border-slate-200">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 font-bold text-slate-600">
                  <tr>
                    <th className="px-3 py-2">Kolom Missing (Mentah)</th>
                    <th className="px-3 py-2 text-right">Jumlah</th>
                    <th className="px-3 py-2 text-right">Persen</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {analysis.missing_values.map((m) => (
                    <tr key={m.kolom}>
                      <td className="px-3 py-1.5 font-mono">{m.kolom}</td>
                      <td className="px-3 py-1.5 text-right font-mono">{m.missing_count.toLocaleString("id-ID")}</td>
                      <td className="px-3 py-1.5 text-right font-mono">{m.missing_pct}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </details>
    </div>
  );
}
