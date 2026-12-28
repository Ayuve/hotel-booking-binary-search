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
  { id: "home", label: "Beranda" },
  { id: "sim", label: "Simulasi" },
  { id: "hotel", label: "Data Hotel" },
  { id: "bench", label: "Uji Kecepatan & Analisis" },
] as const;

type TabId = (typeof TABS)[number]["id"];

export interface HeroPresetLaunch {
  key: "arrival_date" | "lead_time";
  value: string;
  nonce: number;
}

export default function AppShell({ analysis }: Props) {
  const [activeTab, setActiveTab] = useState<TabId>("home");
  const [heroKey, setHeroKey] = useState<"arrival_date" | "lead_time">("arrival_date");
  const [heroValue, setHeroValue] = useState<string>("2016-07-15");
  const [heroLaunch, setHeroLaunch] = useState<HeroPresetLaunch | undefined>(undefined);

  const retensi = ((analysis.meta.clean_rows / Math.max(analysis.meta.raw_rows, 1)) * 100).toFixed(1);
  const maxSteps = Math.floor(Math.log2(Math.max(analysis.meta.clean_rows, 1))) + 1;
  const arrivalRecs = analysis.benchmark.arrival_date_int.records;
  const fullSpeedup = arrivalRecs[arrivalRecs.length - 1]?.speedup ?? 2562.4;

  const navigateTo = (tab: TabId) => {
    setActiveTab(tab);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setHeroLaunch({ key: heroKey, value: heroValue, nonce: Date.now() });
    navigateTo("hotel");
  };

  return (
    <div className="min-h-screen bg-[#f3efe6] text-[#18231c]">
      {/* Clean Sticky Navigation matching StaySearch Lab layout */}
      <header className="sticky top-0 z-30 border-b border-[#dfd9cc] bg-[#faf8f4]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-8">
          <button
            type="button"
            onClick={() => navigateTo("home")}
            className="font-serif text-xl font-bold tracking-tight text-[#18231c]"
          >
            StaySearch Lab
          </button>

          <nav className="flex flex-wrap items-center gap-1 sm:gap-5 text-xs font-semibold" aria-label="Navigasi Utama">
            {TABS.map((t) => {
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => navigateTo(t.id)}
                  className={`border-b-2 px-1.5 py-1 transition ${
                    active
                      ? "border-[#1e3326] text-[#18231c]"
                      : "border-transparent text-[#667067] hover:text-[#18231c]"
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={() => navigateTo(activeTab === "sim" ? "hotel" : "sim")}
            className="rounded-lg bg-[#1e3326] px-4 py-2 text-xs font-semibold text-[#f5f2ea] transition hover:bg-[#14241a]"
          >
            {activeTab === "sim" ? "Buka Data Hotel" : "Buka Simulasi"}
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-14 pt-6 sm:px-8">
        {/* ==================== 01. BERANDA (HOMEPAGE) ==================== */}
        {activeTab === "home" && (
          <div className="space-y-8">
            {/* Hero Image Banner + Floating Search Pill */}
            <div>
              <div className="relative overflow-hidden rounded-2xl border border-[#d6d0c2] bg-[#1b2c22] px-6 pb-20 pt-14 text-center text-white shadow-sm sm:px-12 sm:pt-20 md:pb-24">
                <img
                  src="/images/cover_hotel_editorial.jpg"
                  alt="Arsitektur lobi hotel minimalis"
                  className="absolute inset-0 h-full w-full object-cover object-center opacity-70"
                />
                <div
                  className="absolute inset-0"
                  style={{
                    background:
                      "linear-gradient(180deg, rgba(20,34,25,0.45) 0%, rgba(18,31,23,0.78) 65%, rgba(16,28,20,0.88) 100%)",
                  }}
                />
                <div className="relative z-10 mx-auto max-w-3xl">
                  <h1 className="font-serif text-3xl font-semibold leading-[1.12] tracking-tight text-[#fbfaf6] sm:text-5xl">
                    Binary Search Iteratif vs Rekursif pada Dataset Hotel Booking Demand
                  </h1>
                  <p className="mx-auto mt-3.5 max-w-2xl text-xs leading-relaxed text-[#dce4dd] sm:text-sm">
                    Analisis Kompleksitas Algoritma Pencarian Booking Hotel &middot;{" "}
                    {analysis.meta.raw_rows.toLocaleString("id-ID")} ke{" "}
                    {analysis.meta.clean_rows.toLocaleString("id-ID")} Baris Data Terkurasi
                  </p>
                </div>
              </div>

              {/* Overlapping Floating Search Bar */}
              <form
                onSubmit={handleHeroSearch}
                className="relative z-20 mx-auto -mt-10 max-w-2xl rounded-xl border border-[#dcd6c8] bg-[#fbfaf6] p-3 shadow-md"
              >
                <div className="px-1 text-[11px] font-medium text-[#667067]">
                  Cari berdasarkan tanggal kedatangan atau lead time...
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-2 sm:flex-nowrap">
                  <select
                    value={heroKey}
                    onChange={(e) => {
                      const nextKey = e.target.value as "arrival_date" | "lead_time";
                      setHeroKey(nextKey);
                      setHeroValue(nextKey === "arrival_date" ? "2016-07-15" : "30");
                    }}
                    aria-label="Kunci pencarian"
                    className="rounded-lg border border-[#d6d0c2] bg-white px-3 py-2 font-mono text-xs font-semibold text-[#18231c]"
                  >
                    <option value="arrival_date">arrival_date_int</option>
                    <option value="lead_time">lead_time (hari)</option>
                  </select>

                  {heroKey === "arrival_date" ? (
                    <input
                      type="date"
                      min={analysis.meta.min_date}
                      max={analysis.meta.max_date}
                      value={heroValue}
                      onChange={(e) => setHeroValue(e.target.value)}
                      className="min-w-0 flex-1 rounded-lg border border-[#d6d0c2] bg-white px-3 py-2 font-mono text-xs font-semibold text-[#18231c]"
                    />
                  ) : (
                    <input
                      type="number"
                      min={analysis.meta.min_lead}
                      max={analysis.meta.max_lead}
                      value={heroValue}
                      onChange={(e) => setHeroValue(e.target.value)}
                      placeholder="Misal: 30"
                      className="min-w-0 flex-1 rounded-lg border border-[#d6d0c2] bg-white px-3 py-2 font-mono text-xs font-semibold text-[#18231c]"
                    />
                  )}

                  <button
                    type="submit"
                    className="w-full shrink-0 rounded-lg bg-[#1e3326] px-5 py-2 text-xs font-semibold text-[#f5f2ea] transition hover:bg-[#14241a] sm:w-auto"
                  >
                    Temukan Booking
                  </button>
                </div>
              </form>
            </div>

            {/* 3 Highlight KPI Cards */}
            <div className="grid gap-4 md:grid-cols-3">
              <div className="rounded-xl border border-[#dcd6c8] bg-[#fbfaf6] px-6 py-5 text-center">
                <div className="font-serif text-2xl font-bold tracking-tight text-[#18231c] sm:text-3xl">
                  {analysis.meta.raw_rows.toLocaleString("id-ID")} &rarr;{" "}
                  {analysis.meta.clean_rows.toLocaleString("id-ID")}
                </div>
                <div className="mt-1 text-xs text-[#667067]">
                  Baris Bersih (Retensi {retensi}% &middot; Merge Sort {analysis.meta.sort_date_ms} ms)
                </div>
              </div>
              <div className="rounded-xl border border-[#dcd6c8] bg-[#fbfaf6] px-6 py-5 text-center">
                <div className="font-serif text-2xl font-bold tracking-tight text-[#18231c] sm:text-3xl">
                  {maxSteps}
                </div>
                <div className="mt-1 text-xs text-[#667067]">
                  Maksimal Cek Langkah (vs {analysis.meta.clean_rows.toLocaleString("id-ID")} Linear)
                </div>
              </div>
              <div className="rounded-xl border border-[#dcd6c8] bg-[#fbfaf6] px-6 py-5 text-center">
                <div className="font-serif text-2xl font-bold tracking-tight text-[#18231c] sm:text-3xl">
                  {fullSpeedup.toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}x
                </div>
                <div className="mt-1 text-xs text-[#667067]">Speedup vs Linear Search</div>
              </div>
            </div>

            {/* 3 Numbered Route Cards */}
            <div className="grid gap-4 md:grid-cols-3">
              <button
                type="button"
                onClick={() => navigateTo("sim")}
                className="group rounded-xl border border-[#dcd6c8] bg-[#fbfaf6] p-6 text-left transition hover:border-[#1e3326]"
              >
                <div className="font-serif text-2xl font-semibold text-[#6f786e] group-hover:text-[#1e3326]">
                  01
                </div>
                <h2 className="mt-1.5 text-sm font-bold text-[#18231c]">Simulasi Interaktif</h2>
                <p className="mt-1.5 text-xs leading-relaxed text-[#5c665d]">
                  Visualisasi langkah demi langkah Linear Search O(n) vs Binary Search O(log n) lengkap dengan Call Stack.
                </p>
              </button>

              <button
                type="button"
                onClick={() => navigateTo("hotel")}
                className="group rounded-xl border border-[#dcd6c8] bg-[#fbfaf6] p-6 text-left transition hover:border-[#1e3326]"
              >
                <div className="font-serif text-2xl font-semibold text-[#6f786e] group-hover:text-[#1e3326]">
                  02
                </div>
                <h2 className="mt-1.5 text-sm font-bold text-[#18231c]">Eksplorasi Data</h2>
                <p className="mt-1.5 text-xs leading-relaxed text-[#5c665d]">
                  Pencarian langsung lower_bound &amp; upper_bound pada {analysis.meta.clean_rows.toLocaleString("id-ID")} reservasi hotel nyata plus ekspor CSV.
                </p>
              </button>

              <button
                type="button"
                onClick={() => navigateTo("bench")}
                className="group rounded-xl border border-[#dcd6c8] bg-[#fbfaf6] p-6 text-left transition hover:border-[#1e3326]"
              >
                <div className="font-serif text-2xl font-semibold text-[#6f786e] group-hover:text-[#1e3326]">
                  03
                </div>
                <h2 className="mt-1.5 text-sm font-bold text-[#18231c]">Benchmark Kecepatan</h2>
                <p className="mt-1.5 text-xs leading-relaxed text-[#5c665d]">
                  Uji empiris Python (time.perf_counter_ns &amp; tracemalloc): R&sup2;, kurva logaritmik, serta audit cleaning 6 tahap.
                </p>
              </button>
            </div>
          </div>
        )}

        {/* ==================== 02-04. ACTIVE WORKSPACE TABS ==================== */}
        {activeTab === "sim" && <LearnTab />}
        {activeTab === "hotel" && <SimulatorTab analysis={analysis} heroLaunch={heroLaunch} />}
        {activeTab === "bench" && <BenchmarkTab analysis={analysis} />}
      </main>

      <footer className="border-t border-[#dfd9cc] bg-[#faf8f4] px-4 py-5 text-xs text-[#667067] sm:px-8">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
          <span>StaySearch Lab &middot; Binary Search Iteratif vs Rekursif (Hotel Booking Demand)</span>
          <a
            href="https://github.com/Ayuve/hotel-booking-binary-search"
            target="_blank"
            rel="noreferrer"
            className="font-medium text-[#1e3326] hover:underline"
          >
            GitHub Repository
          </a>
        </div>
      </footer>
    </div>
  );
}
