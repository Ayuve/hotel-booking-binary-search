"use client";

import React, { useState } from "react";
import type { AnalysisData } from "@/lib/types";
import LearnTab from "./LearnTab";
import SimulatorTab from "./SimulatorTab";
import BenchmarkTab from "./BenchmarkTab";

interface Props {
  analysis: AnalysisData;
}

const TABS = [
  { id: "sim", label: "Simulasi" },
  { id: "hotel", label: "Data Hotel" },
  { id: "bench", label: "Uji Kecepatan & Analisis" },
] as const;

type TabId = (typeof TABS)[number]["id"];

export default function AppShell({ analysis }: Props) {
  const [activeTab, setActiveTab] = useState<TabId>("sim");
  const retensi = ((analysis.meta.clean_rows / Math.max(analysis.meta.raw_rows, 1)) * 100).toFixed(1);
  const maxSteps = Math.floor(Math.log2(Math.max(analysis.meta.clean_rows, 1))) + 1;

  return (
    <div className="min-h-screen bg-white text-slate-900">
      <div className="mx-auto max-w-5xl px-4 pb-12 pt-7 sm:px-6">
        {/* Clean Minimal Header */}
        <header>
          <p className="text-xs font-medium text-slate-500">
            Hotel Booking Demand · {analysis.meta.clean_rows.toLocaleString("id-ID")} baris terurut
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Binary Search: Iteratif vs Rekursif
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-slate-600">
            Cari satu nilai di daftar reservasi yang sudah terurut. Jalankan simulasinya, uji di data hotel asli, lalu lihat hasil ukur Python dari notebook.
          </p>

          {/* 4 Minimal KPI Cards */}
          <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3">
              <div className="text-xs text-slate-500">Baris mentah</div>
              <div className="mt-0.5 text-xl font-bold tracking-tight text-slate-900">
                {analysis.meta.raw_rows.toLocaleString("id-ID")}
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500">Dataset Kaggle</div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3">
              <div className="text-xs text-slate-500">Baris bersih siap uji</div>
              <div className="mt-0.5 text-xl font-bold tracking-tight text-slate-900">
                {analysis.meta.clean_rows.toLocaleString("id-ID")}
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500">{retensi}% dipertahankan</div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3">
              <div className="text-xs text-slate-500">Cek terbanyak binary search</div>
              <div className="mt-0.5 text-xl font-bold tracking-tight text-slate-900">
                {maxSteps} cek
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500">
                dibanding {analysis.meta.clean_rows.toLocaleString("id-ID")} cek untuk linear
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3">
              <div className="text-xs text-slate-500">Pra-sorting (mergesort)</div>
              <div className="mt-0.5 text-xl font-bold tracking-tight text-slate-900">
                {analysis.meta.sort_date_ms} ms
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500">
                {analysis.meta.sort_lead_ms} ms untuk lead time
              </div>
            </div>
          </div>

          {/* Clean Underline Tabs */}
          <nav className="mt-6 flex gap-6 border-b border-slate-200" aria-label="Navigasi">
            {TABS.map((t) => {
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => setActiveTab(t.id)}
                  className={`-mb-px border-b-2 pb-2.5 text-sm font-semibold transition ${
                    active
                      ? "border-teal-700 text-teal-800"
                      : "border-transparent text-slate-500 hover:text-slate-800"
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </nav>
        </header>

        {/* Active View */}
        <main className="mt-6">
          {activeTab === "sim" && <LearnTab />}
          {activeTab === "hotel" && <SimulatorTab analysis={analysis} />}
          {activeTab === "bench" && <BenchmarkTab analysis={analysis} />}
        </main>

        <footer className="mt-12 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-5 text-xs text-slate-400">
          <span>Analisis Kompleksitas Algoritma · Binary Search Iteratif vs Rekursif</span>
          <a
            href="https://github.com/Ayuve/hotel-booking-binary-search"
            target="_blank"
            rel="noreferrer"
            className="text-slate-500 hover:text-slate-800"
          >
            GitHub Repository
          </a>
        </footer>
      </div>
    </div>
  );
}
