"use client";

import React, { useState } from "react";
import type { AnalysisData } from "@/lib/types";
import LearnTab from "./LearnTab";
import SimulatorTab from "./SimulatorTab";
import BenchmarkTab from "./BenchmarkTab";
import TheoryTab from "./TheoryTab";

interface Props {
  analysis: AnalysisData;
}

const TABS = [
  { id: "learn", label: "1. Belajar Konsep", hint: "Untuk pemula" },
  { id: "sim", label: "2. Simulasi Data Hotel", hint: "Pencarian live" },
  { id: "bench", label: "3. Hasil Uji & Grafik", hint: "Selaras .ipynb" },
  { id: "theory", label: "4. Teori & Kode", hint: "Referensi" },
] as const;

type TabId = (typeof TABS)[number]["id"];

export default function AppShell({ analysis }: Props) {
  const [activeTab, setActiveTab] = useState<TabId>("learn");
  const retensi = ((analysis.meta.clean_rows / Math.max(analysis.meta.raw_rows, 1)) * 100).toFixed(1);
  const maxSteps = Math.floor(Math.log2(Math.max(analysis.meta.clean_rows, 1))) + 1;

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Top Bar */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-3xl">
              <div className="flex flex-wrap gap-2">
                <span className="rounded-full border border-teal-200 bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-800">
                  O(log n) Binary Search
                </span>
                <span className="rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                  Iteratif vs Rekursif
                </span>
                <span className="rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                  Hotel Booking Demand
                </span>
              </div>
              <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                Analisis Kompleksitas Algoritma: Binary Search Iteratif vs Rekursif
              </h1>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                Platform edukasi interaktif dan evaluasi empiris efisiensi waktu serta memori pada{" "}
                <strong>{analysis.meta.clean_rows.toLocaleString("id-ID")}</strong> data reservasi hotel.
              </p>
            </div>
            <a
              href="https://github.com/Ayuve/hotel-booking-binary-search"
              target="_blank"
              rel="noreferrer"
              className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
            >
              Repository GitHub
            </a>
          </div>

          {/* 4 KPI Strip */}
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5">
              <div className="text-xs font-medium text-slate-500">Baris Mentah Dataset</div>
              <div className="mt-1 text-xl font-bold text-slate-900">
                {analysis.meta.raw_rows.toLocaleString("id-ID")}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5">
              <div className="text-xs font-medium text-slate-500">Baris Bersih Siap Uji</div>
              <div className="mt-1 text-xl font-bold text-teal-800">
                {analysis.meta.clean_rows.toLocaleString("id-ID")}{" "}
                <span className="text-xs font-semibold text-slate-500">({retensi}% retensi)</span>
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5">
              <div className="text-xs font-medium text-slate-500">Batas Maks. Langkah</div>
              <div className="mt-1 text-xl font-bold text-slate-900">
                {maxSteps} langkah{" "}
                <span className="text-xs font-semibold text-slate-500">vs {analysis.meta.clean_rows.toLocaleString("id-ID")} linear</span>
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5">
              <div className="text-xs font-medium text-slate-500">Pra-Sorting Mergesort</div>
              <div className="mt-1 text-xl font-bold text-slate-900">
                {analysis.meta.sort_date_ms} ms{" "}
                <span className="text-xs font-semibold text-slate-500">({analysis.meta.sort_lead_ms} ms lead time)</span>
              </div>
            </div>
          </div>

          {/* Navigation Tabs */}
          <nav className="mt-6 flex flex-wrap gap-2" aria-label="Navigasi Modul">
            {TABS.map((t) => {
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => setActiveTab(t.id)}
                  className={`flex items-center gap-2 rounded-lg border px-4 py-2 text-xs font-bold transition ${
                    active
                      ? "border-teal-700 bg-teal-700 text-white shadow-sm"
                      : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                  }`}
                >
                  <span>{t.label}</span>
                  <span
                    className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                      active ? "bg-teal-600 text-teal-50" : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    {t.hint}
                  </span>
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        {activeTab === "learn" && <LearnTab />}
        {activeTab === "sim" && <SimulatorTab analysis={analysis} />}
        {activeTab === "bench" && <BenchmarkTab analysis={analysis} />}
        {activeTab === "theory" && <TheoryTab />}
      </main>

      <footer className="border-t border-slate-200 bg-white py-5 text-center text-xs text-slate-500">
        Analisis Kompleksitas Algoritma · Binary Search Iteratif vs Rekursif pada Dataset Hotel Booking Demand
      </footer>
    </div>
  );
}
