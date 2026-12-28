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
  const [showCover, setShowCover] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<TabId>("sim");
  const [guideOpen, setGuideOpen] = useState<boolean>(true);

  const retensi = ((analysis.meta.clean_rows / Math.max(analysis.meta.raw_rows, 1)) * 100).toFixed(1);
  const maxSteps = Math.floor(Math.log2(Math.max(analysis.meta.clean_rows, 1))) + 1;

  const enterApp = (tab: TabId) => {
    setActiveTab(tab);
    setShowCover(false);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  };

  if (showCover) {
    return (
      <div className="relative flex min-h-screen flex-col justify-between overflow-hidden bg-[#17261e] text-[#f3f1ea]">
        <img
          src="/images/cover_hotel_editorial.jpg"
          alt="Interior lobi hotel minimalis"
          className="absolute inset-0 h-full w-full object-cover object-center opacity-70"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(95deg, #17261e 0%, rgba(23,38,30,0.92) 42%, rgba(23,38,30,0.58) 72%, rgba(23,38,30,0.28) 100%)",
          }}
        />

        {/* Quiet Editorial Top Bar */}
        <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between px-6 pt-8 text-[11px] font-medium uppercase tracking-[0.22em] text-[#b4c2b9] sm:px-12">
          <span>Hotel Booking Demand</span>
          <span>Binary Search · O(log n)</span>
        </header>

        {/* Main Cover Lockup */}
        <main className="relative z-10 mx-auto my-auto w-full max-w-6xl px-6 py-12 sm:px-12">
          <div className="max-w-xl">
            <h1 className="text-4xl font-extrabold uppercase leading-[1.03] tracking-tight text-[#f7f5ef] sm:text-5xl md:text-6xl">
              Hotel Booking
              <br />
              Binary Search
            </h1>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-[#d4ddd7] sm:text-[15px]">
              Eksplorasi perbandingan algoritma pencarian Iteratif dan Rekursif pada{" "}
              {analysis.meta.clean_rows.toLocaleString("id-ID")} catatan reservasi hotel terurut.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-6">
              <button
                type="button"
                onClick={() => enterApp("sim")}
                className="rounded-full bg-[#c6da7d] px-7 py-3 text-xs font-extrabold uppercase tracking-[0.12em] text-[#15221b] transition hover:bg-[#d3e493]"
              >
                Mulai Eksplorasi
              </button>
              <button
                type="button"
                onClick={() => enterApp("hotel")}
                className="border-b border-[#8ca194] pb-0.5 text-xs font-medium tracking-wide text-[#dbe3de] transition hover:border-[#f3f1ea] hover:text-white"
              >
                Langsung ke Data Hotel
              </button>
              <button
                type="button"
                onClick={() => enterApp("bench")}
                className="border-b border-[#8ca194] pb-0.5 text-xs font-medium tracking-wide text-[#dbe3de] transition hover:border-[#f3f1ea] hover:text-white"
              >
                Uji Kecepatan
              </button>
            </div>
          </div>
        </main>

        {/* Quiet Editorial Footer */}
        <footer className="relative z-10 mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 border-t border-white/15 px-6 pb-8 pt-4 text-[11px] text-[#aebdb4] sm:px-12">
          <span>Analisis Kompleksitas Algoritma</span>
          <span>Simulasi · Data Hotel · Uji Kecepatan</span>
        </footer>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f4f1ea] text-[#17211c]">
      <div className="mx-auto max-w-5xl px-4 pb-12 pt-6 sm:px-6">
        {/* Minimal Editorial Inner Header */}
        <header>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-medium text-[#56635b]">
              Hotel Booking Demand · {analysis.meta.clean_rows.toLocaleString("id-ID")} baris terurut
            </p>
            <button
              type="button"
              onClick={() => setShowCover(true)}
              className="rounded-lg border border-[#d6d0c4] bg-[#faf8f3] px-3 py-1 text-xs font-semibold text-[#2d3b34] transition hover:border-[#1a3329] hover:text-[#17211c]"
            >
              ← Halaman Sampul
            </button>
          </div>

          <h1 className="mt-2 text-2xl font-bold tracking-tight text-[#16221c] sm:text-3xl">
            Binary Search: Iteratif vs Rekursif
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-[#4a574f]">
            Cari satu nilai di daftar reservasi yang sudah terurut. Jalankan simulasinya, uji di data hotel asli, lalu lihat hasil ukur Python dari notebook.
          </p>

          {/* 4 Minimal KPI Cards (unchanged calculations) */}
          <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="rounded-xl border border-[#dcd6c8] bg-white px-4 py-3">
              <div className="text-xs text-[#5d6a62]">Baris mentah</div>
              <div className="mt-0.5 text-xl font-bold tracking-tight text-[#16221c]">
                {analysis.meta.raw_rows.toLocaleString("id-ID")}
              </div>
              <div className="mt-0.5 text-[11px] text-[#6d7a72]">Dataset Kaggle</div>
            </div>
            <div className="rounded-xl border border-[#dcd6c8] bg-white px-4 py-3">
              <div className="text-xs text-[#5d6a62]">Baris bersih siap uji</div>
              <div className="mt-0.5 text-xl font-bold tracking-tight text-[#16221c]">
                {analysis.meta.clean_rows.toLocaleString("id-ID")}
              </div>
              <div className="mt-0.5 text-[11px] text-[#6d7a72]">{retensi}% dipertahankan</div>
            </div>
            <div className="rounded-xl border border-[#dcd6c8] bg-white px-4 py-3">
              <div className="text-xs text-[#5d6a62]">Cek terbanyak binary search</div>
              <div className="mt-0.5 text-xl font-bold tracking-tight text-[#16221c]">
                {maxSteps} cek
              </div>
              <div className="mt-0.5 text-[11px] text-[#6d7a72]">
                dibanding {analysis.meta.clean_rows.toLocaleString("id-ID")} cek untuk linear
              </div>
            </div>
            <div className="rounded-xl border border-[#dcd6c8] bg-white px-4 py-3">
              <div className="text-xs text-[#5d6a62]">Pra-sorting (mergesort)</div>
              <div className="mt-0.5 text-xl font-bold tracking-tight text-[#16221c]">
                {analysis.meta.sort_date_ms} ms
              </div>
              <div className="mt-0.5 text-[11px] text-[#6d7a72]">
                {analysis.meta.sort_lead_ms} ms untuk lead time
              </div>
            </div>
          </div>

          {/* Folder-Tab "Cara Pakai" Guide Strip (from reference 1, clean & collapsible) */}
          <div className="mt-5">
            <div className="flex items-end justify-between">
              <button
                type="button"
                onClick={() => setGuideOpen((o) => !o)}
                className="inline-flex items-center gap-2 rounded-t-xl border border-b-0 border-[#dcd6c8] bg-[#faf8f3] px-3.5 py-1.5 text-xs font-semibold text-[#1e2d25] hover:text-[#0f766e]"
              >
                <span>Cara Pakai</span>
                <span className="text-[10px] text-[#6d7a72]">{guideOpen ? "Tutup" : "Buka"}</span>
              </button>
            </div>
            {guideOpen && (
              <div className="grid gap-3 rounded-b-xl rounded-tr-xl border border-[#dcd6c8] bg-[#faf8f3] p-4 sm:grid-cols-3">
                <div className="flex items-start gap-2.5">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#e3ece7] text-[11px] font-bold text-[#1a3329]">
                    1
                  </span>
                  <p className="text-xs leading-snug text-[#46534b]">
                    Buka <strong>Simulasi</strong> untuk melihat perbedaan langkah Linear vs Binary dan Call Stack Rekursif.
                  </p>
                </div>
                <div className="flex items-start gap-2.5">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#e3ece7] text-[11px] font-bold text-[#1a3329]">
                    2
                  </span>
                  <p className="text-xs leading-snug text-[#46534b]">
                    Masuk ke <strong>Data Hotel</strong> lalu klik preset atau isi target untuk melacak{" "}
                    {analysis.meta.clean_rows.toLocaleString("id-ID")} baris asli.
                  </p>
                </div>
                <div className="flex items-start gap-2.5">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#e3ece7] text-[11px] font-bold text-[#1a3329]">
                    3
                  </span>
                  <p className="text-xs leading-snug text-[#46534b]">
                    Tinjau <strong>Uji Kecepatan &amp; Analisis</strong> untuk kurva O(log n), memori, dan audit cleaning.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Clean Underline Tabs */}
          <nav className="mt-6 flex gap-6 border-b border-[#dcd6c8]" aria-label="Navigasi">
            {TABS.map((t) => {
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => setActiveTab(t.id)}
                  className={`-mb-px border-b-2 pb-2.5 text-sm font-semibold transition ${
                    active
                      ? "border-[#0f766e] text-[#0f766e]"
                      : "border-transparent text-[#5d6a62] hover:text-[#16221c]"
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

        <footer className="mt-12 flex flex-wrap items-center justify-between gap-2 border-t border-[#dcd6c8] pt-5 text-xs text-[#6d7a72]">
          <span>Analisis Kompleksitas Algoritma · Binary Search Iteratif vs Rekursif</span>
          <a
            href="https://github.com/Ayuve/hotel-booking-binary-search"
            target="_blank"
            rel="noreferrer"
            className="text-[#4a574f] hover:text-[#16221c]"
          >
            GitHub Repository
          </a>
        </footer>
      </div>
    </div>
  );
}
