import type { TraceStep } from "./types";

export function formatDateInt(dateInt: number): string {
  const s = String(dateInt);
  if (s.length !== 8) return s;
  return `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}`;
}

export function dateStrToInt(dateStr: string): number {
  return Number(dateStr.replaceAll("-", ""));
}

export function binarySearchIteratifCounted(arr: number[], target: number): { index: number; comps: number } {
  let low = 0;
  let high = arr.length - 1;
  let comps = 0;
  while (low <= high) {
    const mid = (low + high) >> 1;
    comps += 1;
    const val = arr[mid];
    if (val === target) return { index: mid, comps };
    if (val < target) low = mid + 1;
    else high = mid - 1;
  }
  return { index: -1, comps };
}

export function binarySearchRekursifCounted(
  arr: number[],
  low: number,
  high: number,
  target: number,
  comps = 0
): { index: number; comps: number } {
  if (low > high) return { index: -1, comps };
  const mid = (low + high) >> 1;
  comps += 1;
  const val = arr[mid];
  if (val === target) return { index: mid, comps };
  if (val < target) return binarySearchRekursifCounted(arr, mid + 1, high, target, comps);
  return binarySearchRekursifCounted(arr, low, mid - 1, target, comps);
}

export function lowerBoundIteratif(arr: number[], target: number): { pos: number; comps: number } {
  let low = 0;
  let high = arr.length;
  let comps = 0;
  while (low < high) {
    const mid = (low + high) >> 1;
    comps += 1;
    if (arr[mid] < target) low = mid + 1;
    else high = mid;
  }
  return { pos: low, comps };
}

export function upperBoundIteratif(arr: number[], target: number): { pos: number; comps: number } {
  let low = 0;
  let high = arr.length;
  let comps = 0;
  while (low < high) {
    const mid = (low + high) >> 1;
    comps += 1;
    if (arr[mid] <= target) low = mid + 1;
    else high = mid;
  }
  return { pos: low, comps };
}

export function lowerBoundRekursif(
  arr: number[],
  low: number,
  high: number,
  target: number
): number {
  if (low >= high) return low;
  const mid = (low + high) >> 1;
  if (arr[mid] < target) return lowerBoundRekursif(arr, mid + 1, high, target);
  return lowerBoundRekursif(arr, low, mid, target);
}

export function upperBoundRekursif(
  arr: number[],
  low: number,
  high: number,
  target: number
): number {
  if (low >= high) return low;
  const mid = (low + high) >> 1;
  if (arr[mid] <= target) return upperBoundRekursif(arr, mid + 1, high, target);
  return upperBoundRekursif(arr, low, mid, target);
}

export function cariRentangIteratif(
  arr: number[],
  startVal: number,
  endVal: number
): { left: number; right: number; comps: number } {
  const lb = lowerBoundIteratif(arr, startVal);
  const ub = upperBoundIteratif(arr, endVal);
  return { left: lb.pos, right: ub.pos, comps: lb.comps + ub.comps };
}

export function cariRentangRekursif(
  arr: number[],
  startVal: number,
  endVal: number
): { left: number; right: number } {
  const n = arr.length;
  return {
    left: lowerBoundRekursif(arr, 0, n, startVal),
    right: upperBoundRekursif(arr, 0, n, endVal),
  };
}

export function binarySearchTrace(
  arr: number[],
  target: number,
  formatVal: (v: number) => string = String
): TraceStep[] {
  const steps: TraceStep[] = [];
  let low = 0;
  let high = arr.length - 1;
  let stepNo = 1;

  while (low <= high) {
    const mid = (low + high) >> 1;
    const val = arr[mid];
    const activeLen = high - low + 1;
    let status: TraceStep["status"];
    let note: string;

    if (val === target) {
      status = "FOUND";
      note = `Nilai tengah arr[${mid}] (${formatVal(val)}) sama persis dengan target ${formatVal(target)} -> Ditemukan!`;
    } else if (val < target) {
      status = "RIGHT";
      note = `arr[${mid}] (${formatVal(val)}) < ${formatVal(target)} -> Buang separuh kiri, geser low = ${mid + 1}`;
    } else {
      status = "LEFT";
      note = `arr[${mid}] (${formatVal(val)}) > ${formatVal(target)} -> Buang separuh kanan, geser high = ${mid - 1}`;
    }

    steps.push({
      step: stepNo,
      low,
      mid,
      high,
      lowVal: arr[low] ?? null,
      midVal: val,
      highVal: arr[high] ?? null,
      activeLen,
      status,
      note,
    });

    if (val === target) break;
    if (val < target) low = mid + 1;
    else high = mid - 1;
    stepNo += 1;
  }

  if (steps.length === 0 || steps[steps.length - 1].status !== "FOUND") {
    steps.push({
      step: stepNo,
      low,
      mid: -1,
      high,
      lowVal: low >= 0 && low < arr.length ? arr[low] : null,
      midVal: null,
      highVal: high >= 0 && high < arr.length ? arr[high] : null,
      activeLen: 0,
      status: "NOT_FOUND",
      note: `low (${low}) melewati high (${high}) -> Target ${formatVal(target)} tidak ada di dataset.`,
    });
  }

  return steps;
}

export function boundSearchTrace(
  arr: number[],
  target: number,
  boundType: "lower" | "upper",
  formatVal: (v: number) => string = String
): TraceStep[] {
  const steps: TraceStep[] = [];
  let low = 0;
  let high = arr.length;
  let stepNo = 1;

  while (low < high) {
    const mid = (low + high) >> 1;
    const val = arr[mid];
    const activeLen = high - low;
    const goRight = boundType === "lower" ? val < target : val <= target;
    const cmpSymbol = boundType === "lower" ? "<" : "<=";
    const status: TraceStep["status"] = goRight ? "RIGHT" : "LEFT";
    const note = goRight
      ? `arr[${mid}] (${formatVal(val)}) ${cmpSymbol} ${formatVal(target)} -> Geser batas kiri: low = ${mid + 1}`
      : `arr[${mid}] (${formatVal(val)}) ${boundType === "lower" ? ">=" : ">"} ${formatVal(target)} -> Geser batas kanan: high = ${mid}`;

    steps.push({
      step: stepNo,
      low,
      mid,
      high: Math.min(high, arr.length - 1),
      lowVal: arr[low] ?? null,
      midVal: val,
      highVal: arr[Math.min(high, arr.length - 1)] ?? null,
      activeLen,
      status,
      note,
    });

    if (goRight) low = mid + 1;
    else high = mid;
    stepNo += 1;
  }

  steps.push({
    step: stepNo,
    low,
    mid: Math.min(low, arr.length - 1),
    high: low,
    lowVal: arr[low] ?? null,
    midVal: arr[low] ?? null,
    highVal: arr[low] ?? null,
    activeLen: 0,
    status: "FOUND",
    note:
      boundType === "lower"
        ? `Batas awal (lower_bound) terkunci di indeks ${low.toLocaleString("id-ID")}.`
        : `Batas akhir (upper_bound) terkunci di indeks ${low.toLocaleString("id-ID")}.`,
  });

  return steps;
}
