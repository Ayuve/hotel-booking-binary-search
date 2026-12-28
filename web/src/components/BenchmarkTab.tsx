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

type BenchView = "speed" | "fit" | "eda";

export default function BenchmarkTab({ analysis }: Props) {
  const [view, setView] = useState<BenchView>("speed");
  const [selectedKey, setSelectedKey] = useState<"arrival_date_int" | "lead_time">("arrival_date_int");
  const [splitMonthlyHotel, setSplitMonthlyHotel] = useState<boolean>(false);

  const benchDate = analysis.benchmark.arrival_date_int.records;
  const benchLead = analysis.benchmark.lead_time.records;
  const activeBench = analysis.benchmark[selectedKey];
  const recs = activeBench.records;
  const lastRec = recs[recs.length - 1];

  const g1LeftData = {
    datasets: [
      {
        label: "IQR Q25 Iteratif",
        data: benchDate.map((r) => ({ x: r.n, y: +(r.worst_it_q25_ns / 1000).toFixed(4) })),
        borderColor: "transparent",
        backgroundColor: "rgba(26, 58, 47, 0.14)",
        pointRadius: 0,
        fill: "+1",
      },
      {
        label: "IQR Q75 Iteratif",
        data: benchDate.map((r) => ({ x: r.n, y: +(r.worst_it_q75_ns / 1000).toFixed(4) })),
        borderColor: "transparent",
        backgroundColor: "rgba(26, 58, 47, 0.14)",
        pointRadius: 0,
        fill: false,
      },
      {
        label: "Worst Iteratif",
        data: benchDate.map((r) => ({ x: r.n, y: +(r.worst_it_ns / 1000).toFixed(4) })),
        borderColor: "#1a3a2f",
        backgroundColor: "#1a3a2f",
        borderWidth: 2.5,
        tension: 0.15,
      },
      {
        label: "IQR Q25 Rekursif",
        data: benchDate.map((r) => ({ x: r.n, y: +(r.worst_rec_q25_ns / 1000).toFixed(4) })),
        borderColor: "transparent",
        backgroundColor: "rgba(185, 56, 41, 0.12)",
        pointRadius: 0,
        fill: "+1",
      },
      {
        label: "IQR Q75 Rekursif",
        data: benchDate.map((r) => ({ x: r.n, y: +(r.worst_rec_q75_ns / 1000).toFixed(4) })),
        borderColor: "transparent",
        backgroundColor: "rgba(185, 56, 41, 0.12)",
        pointRadius: 0,
        fill: false,
      },
      {
        label: "Worst Rekursif",
        data: benchDate.map((r) => ({ x: r.n, y: +(r.worst_rec_ns / 1000).toFixed(4) })),
        borderColor: "#b93829",
        backgroundColor: "#b93829",
        borderWidth: 2.5,
        tension: 0.15,
      },
      {
        label: "Best Iteratif",
        data: benchDate.map((r) => ({ x: r.n, y: +(r.best_it_ns / 1000).toFixed(4) })),
        borderColor: "#4f7a65",
        backgroundColor: "#4f7a65",
        borderDash: [5, 4],
        borderWidth: 1.8,
      },
      {
        label: "Best Rekursif",
        data: benchDate.map((r) => ({ x: r.n, y: +(r.best_rec_ns / 1000).toFixed(4) })),
        borderColor: "#c28445",
        backgroundColor: "#c28445",
        borderDash: [5, 4],
        borderWidth: 1.8,
      },
    ],
  };

  const g1RightData = {
    datasets: [
      {
        label: "Average Iteratif",
        data: benchLead.map((r) => ({ x: r.n, y: +(r.avg_it_ns / 1000).toFixed(4) })),
        borderColor: "#4f7a65",
        backgroundColor: "#4f7a65",
        borderDash: [5, 4],
        borderWidth: 1.8,
      },
      {
        label: "Average Rekursif",
        data: benchLead.map((r) => ({ x: r.n, y: +(r.avg_rec_ns / 1000).toFixed(4) })),
        borderColor: "#c28445",
        backgroundColor: "#c28445",
        borderDash: [5, 4],
        borderWidth: 1.8,
      },
      {
        label: "Range Iteratif",
        data: benchLead.map((r) => ({ x: r.n, y: +(r.range_it_ns / 1000).toFixed(4) })),
        borderColor: "#1a3a2f",
        backgroundColor: "#1a3a2f",
        borderWidth: 2.5,
      },
      {
        label: "Range Rekursif",
        data: benchLead.map((r) => ({ x: r.n, y: +(r.range_rec_ns / 1000).toFixed(4) })),
        borderColor: "#b93829",
        backgroundColor: "#b93829",
        borderWidth: 2.5,
      },
    ],
  };

  const g2FitData = {
    datasets: [
      {
        type: "scatter" as const,
        label: "Uji Iteratif",
        data: recs.map((r) => ({ x: r.n, y: +(r.worst_it_ns / 1000).toFixed(4) })),
        backgroundColor: "#1a3a2f",
        pointRadius: 4,
      },
      {
        type: "line" as const,
        label: `Fit It (R²=${activeBench.fit_it.r2.toFixed(3)})`,
        data: recs.map((r, i) => ({ x: r.n, y: activeBench.fit_it.pred_us[i] })),
        borderColor: "#1a3a2f",
        borderWidth: 2,
        pointRadius: 0,
      },
      {
        type: "scatter" as const,
        label: "Uji Rekursif",
        data: recs.map((r) => ({ x: r.n, y: +(r.worst_rec_ns / 1000).toFixed(4) })),
        backgroundColor: "#b93829",
        pointRadius: 4,
      },
      {
        type: "line" as const,
        label: `Fit Rec (R²=${activeBench.fit_rec.r2.toFixed(3)})`,
        data: recs.map((r, i) => ({ x: r.n, y: activeBench.fit_rec.pred_us[i] })),
        borderColor: "#b93829",
        borderWidth: 2,
        pointRadius: 0,
      },
    ],
  };

  const g2VsLinearData = {
    datasets: [
      {
        label: "Linear O(n)",
        data: recs.map((r) => ({ x: r.n, y: +(r.linear_ns / 1000).toFixed(4) })),
        borderColor: "#6d7a72",
        backgroundColor: "#6d7a72",
        borderWidth: 2,
      },
      {
        label: "Binary Rekursif",
        data: recs.map((r) => ({ x: r.n, y: +(r.worst_rec_ns / 1000).toFixed(4) })),
        borderColor: "#b93829",
        backgroundColor: "#b93829",
        borderWidth: 2,
      },
      {
        label: "Binary Iteratif",
        data: recs.map((r) => ({ x: r.n, y: +(r.worst_it_ns / 1000).toFixed(4) })),
        borderColor: "#1a3a2f",
        backgroundColor: "#1a3a2f",
        borderWidth: 2.5,
      },
    ],
  };

  const g2MemData = {
    datasets: [
      {
        label: "Iteratif O(1)",
        data: recs.map((r) => ({ x: r.n, y: r.mem_it_bytes })),
        borderColor: "#1a3a2f",
        backgroundColor: "#1a3a2f",
        borderWidth: 2.5,
      },
      {
        label: "Rekursif O(log n)",
        data: recs.map((r) => ({ x: r.n, y: r.mem_rec_bytes })),
        borderColor: "#b93829",
        backgroundColor: "#b93829",
        borderWidth: 2.5,
      },
    ],
  };

  const cleanChartData = {
    labels: analysis.cleaning_report.map((r) => r.tahap),
    datasets: [
      {
        label: "Sisa Baris Valid",
        data: analysis.cleaning_report.map((r) => r.sisa_baris),
        backgroundColor: "#1a3a2f",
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
            borderColor: "#1a3a2f",
            backgroundColor: "#1a3a2f",
            tension: 0.2,
          },
          {
            label: "Resort Hotel",
            data: monthLabels.map(
              (ym) =>
                analysis.eda.monthly_by_hotel.find((x) => x.ym === ym && x.hotel === "Resort Hotel")
                  ?.jumlah ?? 0
            ),
            borderColor: "#c28445",
            backgroundColor: "#c28445",
            tension: 0.2,
          },
        ],
      }
    : {
        labels: monthLabels,
        datasets: [
          {
            label: "Total Booking",
            data: analysis.eda.monthly_total.map((m) => m.jumlah),
            borderColor: "#1a3a2f",
            backgroundColor: "#1a3a2f",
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
        backgroundColor: "rgba(26, 58, 47, 0.80)",
      },
      {
        label: "Canceled (1)",
        data: analysis.eda.lead_hist.map((h) => h.canceled),
        backgroundColor: "rgba(185, 56, 41, 0.72)",
      },
    ],
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-serif text-2xl font-semibold tracking-tight text-[#18231c] sm:text-3xl">
          Analisis Empiris &amp; Benchmark Kecepatan
        </h1>
        <p className="mt-1 text-xs text-[#5c665d]">
          Pengukuran waktu presisi Python (time.perf_counter_ns) dan profil memori puncak tracemalloc dari notebook.
        </p>
      </div>

      {/* Compact Key Summary Row */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-xl border border-[#dcd6c8] bg-[#fbfaf6] px-4 py-3.5">
          <div className="text-xs text-[#5c665d]">Kurva O(log n) Iteratif</div>
          <div className="mt-0.5 font-serif text-2xl font-bold text-[#1e3326]">R² = {activeBench.fit_it.r2.toFixed(4)}</div>
          <div className="text-[11px] text-[#667067]">Slope {activeBench.fit_it.slope.toFixed(3)} µs/bit</div>
        </div>
        <div className="rounded-xl border border-[#dcd6c8] bg-[#fbfaf6] px-4 py-3.5">
          <div className="text-xs text-[#5c665d]">Kurva O(log n) Rekursif</div>
          <div className="mt-0.5 font-serif text-2xl font-bold text-[#9e5241]">R² = {activeBench.fit_rec.r2.toFixed(4)}</div>
          <div className="text-[11px] text-[#667067]">Slope {activeBench.fit_rec.slope.toFixed(3)} µs/bit</div>
        </div>
        <div className="rounded-xl border border-[#dcd6c8] bg-[#fbfaf6] px-4 py-3.5">
          <div className="text-xs text-[#5c665d]">Percepatan vs Linear</div>
          <div className="mt-0.5 font-serif text-2xl font-bold text-[#18231c]">
            {lastRec.speedup.toLocaleString("id-ID")}x
          </div>
          <div className="text-[11px] text-[#667067]">Pada n = {lastRec.n.toLocaleString("id-ID")}</div>
        </div>
        <div className="rounded-xl border border-[#dcd6c8] bg-[#fbfaf6] px-4 py-3.5">
          <div className="text-xs text-[#5c665d]">Memori Puncak</div>
          <div className="mt-0.5 font-serif text-2xl font-bold text-[#18231c]">
            {lastRec.mem_it_bytes} B vs {lastRec.mem_rec_bytes} B
          </div>
          <div className="text-[11px] text-[#667067]">Iteratif konstan vs Rekursif</div>
        </div>
      </div>

      {/* View Switcher + Key Picker */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-lg border border-[#dcd6c8] bg-[#eae5da] p-1 text-xs">
          {[
            { id: "speed", label: "1. Kecepatan & IQR" },
            { id: "fit", label: "2. Kurva O(log n) & Memori" },
            { id: "eda", label: "3. Cleaning & Pola Data" },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setView(item.id as BenchView)}
              className={`rounded-md px-3 py-1.5 font-semibold transition ${
                view === item.id
                  ? "bg-white text-[#16221c] shadow-sm"
                  : "text-[#5d6a62] hover:text-[#16221c]"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <label className="flex items-center gap-2 text-xs text-[#5d6a62]">
          Kunci uji:
          <select
            value={selectedKey}
            onChange={(e) => setSelectedKey(e.target.value as "arrival_date_int" | "lead_time")}
            className="rounded-lg border border-[#d4cec0] bg-white px-2.5 py-1.5 font-semibold text-[#16221c]"
          >
            <option value="arrival_date_int">arrival_date_int</option>
            <option value="lead_time">lead_time</option>
          </select>
        </label>
      </div>

      {/* View 1: Speed & IQR */}
      {view === "speed" && (
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="rounded-xl border border-[#dcd6c8] bg-white p-5">
            <h3 className="text-sm font-bold text-[#16221c]">Best vs Worst Case (arrival_date_int)</h3>
            <p className="mt-0.5 text-xs text-[#5d6a62]">
              Garis putus-putus datar saat target langsung ketemu di tengah; bayangan menunjukkan rentang kestabilan (IQR).
            </p>
            <div className="mt-4 h-72">
              <Line
                data={g1LeftData}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: {
                    legend: {
                      position: "bottom",
                      labels: { filter: (i) => !i.text.startsWith("IQR"), boxWidth: 12, font: { size: 11 } },
                    },
                  },
                  scales: {
                    x: { type: "logarithmic", title: { display: true, text: "Jumlah data n (log)" } },
                    y: { beginAtZero: true, title: { display: true, text: "Waktu (µs)" } },
                  },
                }}
              />
            </div>
          </div>

          <div className="rounded-xl border border-[#dcd6c8] bg-white p-5">
            <h3 className="text-sm font-bold text-[#16221c]">Average &amp; Range Search (lead_time)</h3>
            <p className="mt-0.5 text-xs text-[#5d6a62]">
              Waktu pencarian acak dan pencarian rentang nilai. Iteratif konsisten lebih rendah (lebih cepat).
            </p>
            <div className="mt-4 h-72">
              <Line
                data={g1RightData}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: {
                    legend: { position: "bottom", labels: { boxWidth: 12, font: { size: 11 } } },
                  },
                  scales: {
                    x: { type: "logarithmic", title: { display: true, text: "Jumlah data n (log)" } },
                    y: { beginAtZero: true, title: { display: true, text: "Waktu (µs)" } },
                  },
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* View 2: Fit, Linear vs Binary, Memory */}
      {view === "fit" && (
        <div className="grid gap-5 lg:grid-cols-3">
          <div className="rounded-xl border border-[#dcd6c8] bg-white p-5">
            <h3 className="text-sm font-bold text-[#16221c]">Bukti Kurva O(log n)</h3>
            <p className="mt-0.5 text-xs text-[#5d6a62]">
              Titik hasil uji mengikuti garis teori logaritmik.
            </p>
            <div className="mt-3 h-64">
              <Chart
                type="line"
                data={g2FitData}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: { legend: { position: "bottom", labels: { boxWidth: 10, font: { size: 10 } } } },
                  scales: {
                    x: { type: "linear", title: { display: true, text: "Ukuran data n" } },
                    y: { beginAtZero: true, title: { display: true, text: "Waktu (µs)" } },
                  },
                }}
              />
            </div>
          </div>

          <div className="rounded-xl border border-[#dcd6c8] bg-white p-5">
            <h3 className="text-sm font-bold text-[#16221c]">Binary O(log n) vs Linear O(n)</h3>
            <p className="mt-0.5 text-xs text-[#5d6a62]">
              Pencarian biasa (abu-abu) melonjak ribuan µs, Binary tetap cepat.
            </p>
            <div className="mt-3 h-64">
              <Line
                data={g2VsLinearData}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: { legend: { position: "bottom", labels: { boxWidth: 10, font: { size: 10 } } } },
                  scales: {
                    x: { type: "logarithmic", title: { display: true, text: "Jumlah data n (log)" } },
                    y: { type: "logarithmic", title: { display: true, text: "Waktu (µs, log)" } },
                  },
                }}
              />
            </div>
          </div>

          <div className="rounded-xl border border-[#dcd6c8] bg-white p-5">
            <h3 className="text-sm font-bold text-[#16221c]">Memori Puncak (tracemalloc)</h3>
            <p className="mt-0.5 text-xs text-[#5d6a62]">
              Iteratif mendatar ({lastRec.mem_it_bytes} B), Rekursif naik ({lastRec.mem_rec_bytes} B).
            </p>
            <div className="mt-3 h-64">
              <Line
                data={g2MemData}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: { legend: { position: "bottom", labels: { boxWidth: 10, font: { size: 10 } } } },
                  scales: {
                    x: { type: "logarithmic", title: { display: true, text: "Jumlah data n (log)" } },
                    y: { beginAtZero: true, title: { display: true, text: "Memori (Bytes)" } },
                  },
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* View 3: Cleaning & EDA */}
      {view === "eda" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-[#5d6a62]">
              Menyaring {analysis.meta.raw_rows.toLocaleString("id-ID")} baris mentah menjadi{" "}
              {analysis.meta.clean_rows.toLocaleString("id-ID")} baris valid.
            </p>
            <label className="flex items-center gap-2 text-xs text-[#35423b]">
              <input
                type="checkbox"
                checked={splitMonthlyHotel}
                onChange={(e) => setSplitMonthlyHotel(e.target.checked)}
                className="accent-[#1a3a2f]"
              />
              Pisahkan per hotel
            </label>
          </div>

          <div className="grid gap-5 lg:grid-cols-3">
            <div className="rounded-xl border border-[#dcd6c8] bg-white p-5">
              <h3 className="text-sm font-bold text-[#16221c]">1. Retensi Cleaning</h3>
              <div className="mt-3 h-60">
                <Bar
                  data={cleanChartData}
                  options={{
                    indexAxis: "y",
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: { legend: { display: false } },
                    scales: { x: { title: { display: true, text: "Baris" } }, y: { ticks: { font: { size: 9 } } } },
                  }}
                />
              </div>
            </div>

            <div className="rounded-xl border border-[#dcd6c8] bg-white p-5">
              <h3 className="text-sm font-bold text-[#16221c]">2. Volume Bulanan</h3>
              <div className="mt-3 h-60">
                <Line
                  data={monthlyChartData}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: { legend: { position: "bottom", labels: { boxWidth: 10, font: { size: 10 } } } },
                    scales: { x: { ticks: { maxRotation: 45, font: { size: 9 } } }, y: { beginAtZero: true } },
                  }}
                />
              </div>
            </div>

            <div className="rounded-xl border border-[#dcd6c8] bg-white p-5">
              <h3 className="text-sm font-bold text-[#16221c]">3. Distribusi Lead Time</h3>
              <div className="mt-3 h-60">
                <Bar
                  data={leadHistData}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: { legend: { position: "bottom", labels: { boxWidth: 10, font: { size: 10 } } } },
                    scales: { x: { ticks: { maxTicksLimit: 7, font: { size: 9 } } }, y: { beginAtZero: true } },
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Visual 6-Stage Cleaning Pipeline Step Chain matching StaySearch Lab Panel 4 */}
      <section className="rounded-xl border border-[#dcd6c8] bg-[#fbfaf6] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-[#18231c]">
            6-Stage Cleaning Pipeline ({analysis.meta.raw_rows.toLocaleString("id-ID")} &rarr;{" "}
            {analysis.meta.clean_rows.toLocaleString("id-ID")})
          </h3>
          <span className="font-mono text-xs text-[#5c665d]">
            Pra-sort Merge Sort: {analysis.meta.sort_date_ms} ms / {analysis.meta.sort_lead_ms} ms
          </span>
        </div>
        <div className="mt-3 grid gap-2 sm:grid-cols-4 lg:grid-cols-7">
          {analysis.cleaning_report.map((c, idx) => (
            <div
              key={c.tahap}
              className={`rounded-lg border p-2.5 text-xs ${
                idx === analysis.cleaning_report.length - 1
                  ? "border-[#1e3326] bg-[#e6efe7]"
                  : "border-[#dcd6c8] bg-white"
              }`}
            >
              <div className="font-mono text-sm font-bold text-[#18231c]">
                {c.sisa_baris.toLocaleString("id-ID")}
              </div>
              <div className="mt-0.5 text-[10px] leading-snug text-[#5c665d]">{c.tahap}</div>
              <div className="mt-1 font-mono text-[10px] font-semibold text-[#1e3326]">{c.retensi_pct}%</div>
            </div>
          ))}
        </div>
      </section>

      {/* Collapsible Full Table */}
      <details className="rounded-xl border border-[#dcd6c8] bg-[#fbfaf6] px-4 py-3">
        <summary className="cursor-pointer text-xs font-semibold text-[#16221c]">
          Lihat tabel angka benchmark lengkap ({selectedKey}) &amp; audit cleaning (.ipynb)
        </summary>
        <div className="mt-4 space-y-5">
          <div className="overflow-x-auto rounded-lg border border-[#dcd6c8]">
            <table className="w-full text-right font-mono text-xs">
              <thead className="bg-[#f4f1ea] text-[#46534b]">
                <tr>
                  <th className="px-3 py-2">n</th>
                  <th className="px-3 py-2">Cek</th>
                  <th className="px-3 py-2">Best It (ns)</th>
                  <th className="px-3 py-2">Worst It (ns)</th>
                  <th className="px-3 py-2">Worst Rec (ns)</th>
                  <th className="px-3 py-2">Linear (ns)</th>
                  <th className="px-3 py-2">Speedup</th>
                  <th className="px-3 py-2">Mem It (B)</th>
                  <th className="px-3 py-2">Mem Rec (B)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ece7dc] text-[#35423b]">
                {recs.map((r) => (
                  <tr key={r.n}>
                    <td className="px-3 py-1.5 font-bold">{r.n.toLocaleString("id-ID")}</td>
                    <td className="px-3 py-1.5">{r.comps_iter}</td>
                    <td className="px-3 py-1.5">{r.best_it_ns.toLocaleString("id-ID")}</td>
                    <td className="px-3 py-1.5 font-semibold text-[#1a3a2f]">{r.worst_it_ns.toLocaleString("id-ID")}</td>
                    <td className="px-3 py-1.5 text-[#b93829]">{r.worst_rec_ns.toLocaleString("id-ID")}</td>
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
            <div className="overflow-x-auto rounded-lg border border-[#dcd6c8]">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#f4f1ea] font-bold text-[#46534b]">
                  <tr>
                    <th className="px-3 py-2">Tahap Cleaning</th>
                    <th className="px-3 py-2 text-right">Sisa Baris</th>
                    <th className="px-3 py-2 text-right">Retensi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ece7dc] text-[#35423b]">
                  {analysis.cleaning_report.map((c) => (
                    <tr key={c.tahap}>
                      <td className="px-3 py-1.5">{c.tahap}</td>
                      <td className="px-3 py-1.5 text-right font-mono">{c.sisa_baris.toLocaleString("id-ID")}</td>
                      <td className="px-3 py-1.5 text-right font-mono">{c.retensi_pct}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="overflow-x-auto rounded-lg border border-[#dcd6c8]">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#f4f1ea] font-bold text-[#46534b]">
                  <tr>
                    <th className="px-3 py-2">Kolom Missing (Mentah)</th>
                    <th className="px-3 py-2 text-right">Jumlah</th>
                    <th className="px-3 py-2 text-right">Persen</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ece7dc] text-[#35423b]">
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
