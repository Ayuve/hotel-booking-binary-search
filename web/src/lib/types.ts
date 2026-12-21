export interface CleaningRow {
  tahap: string;
  sisa_baris: number;
  dihapus: number;
  retensi_pct: number;
}

export interface MissingRow {
  kolom: string;
  tipe_data: string;
  missing_count: number;
  missing_pct: number;
  unique_values: number;
}

export interface BenchmarkRecord {
  kunci: string;
  n: number;
  comps_iter: number;
  comps_rec: number;
  best_it_ns: number;
  best_rec_ns: number;
  worst_it_ns: number;
  worst_it_q25_ns: number;
  worst_it_q75_ns: number;
  worst_rec_ns: number;
  worst_rec_q25_ns: number;
  worst_rec_q75_ns: number;
  avg_it_ns: number;
  avg_rec_ns: number;
  range_it_ns: number;
  range_rec_ns: number;
  linear_ns: number;
  speedup: number;
  mem_it_bytes: number;
  mem_rec_bytes: number;
}

export interface FitStats {
  slope: number;
  intercept: number;
  r2: number;
  pred_us: number[];
}

export interface AnalysisData {
  meta: {
    raw_rows: number;
    clean_rows: number;
    sort_date_ms: number;
    sort_lead_ms: number;
    min_date: string;
    max_date: string;
    min_lead: number;
    max_lead: number;
  };
  cleaning_report: CleaningRow[];
  missing_values: MissingRow[];
  case_studies: {
    single_date: { label: string; count: number; avg_adr: number; cancel_rate_pct: number };
    date_range: { label: string; count: number; est_revenue: number };
    lead_range: { label: string; count: number; avg_adr: number };
  };
  eda: {
    monthly_total: { ym: string; jumlah: number; rata_adr: number }[];
    monthly_by_hotel: { ym: string; hotel: string; jumlah: number; rata_adr: number }[];
    lead_hist: { range: string; tidak_cancel: number; canceled: number }[];
  };
  benchmark: {
    arrival_date_int: {
      records: BenchmarkRecord[];
      fit_it: FitStats;
      fit_rec: FitStats;
    };
    lead_time: {
      records: BenchmarkRecord[];
      fit_it: FitStats;
      fit_rec: FitStats;
    };
  };
}

// Compact tuple: [hotel_idx, arrival_date_int, lead_time, total_nights, total_guests, adr, is_canceled, seg_idx, status_idx]
export type CompactBookingTuple = [number, number, number, number, number, number, number, number, number];

export interface BookingsPayload {
  hotels: string[];
  segments: string[];
  statuses: string[];
  rows: CompactBookingTuple[];
}

export interface TraceStep {
  step: number;
  low: number;
  mid: number;
  high: number;
  lowVal: number | null;
  midVal: number | null;
  highVal: number | null;
  activeLen: number;
  status: "FOUND" | "RIGHT" | "LEFT" | "NOT_FOUND";
  note: string;
}
