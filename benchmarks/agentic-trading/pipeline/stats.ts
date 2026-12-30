// Order statistics and intervals. Latencies may be Infinity (a run past its deadline), which sorts
// last and turns a percentile into "not measured" instead of dropping the slow runs.
const Z = 1.96;
const ascending = (values: number[]) => [...values].sort((a, b) => a - b);
const finite = (value: number | undefined) => (value !== undefined && Number.isFinite(value) ? value : null);

function at(sorted: number[], position: number) {
  const low = Math.floor(position);
  const high = Math.min(low + 1, sorted.length - 1);
  const a = sorted[low] as number;
  const b = sorted[high] as number;
  return a === b || !Number.isFinite(b) ? (position > low ? b : a) : a + (b - a) * (position - low);
}
export function quantile(values: number[], q: number) {
  const sorted = ascending(values);
  return sorted.length ? finite(at(sorted, (sorted.length - 1) * q)) : null;
}
// Distribution-free 95% interval for a quantile, from the binomial spread of its rank.
export function quantileInterval(values: number[], q: number): [number | null, number | null] {
  const sorted = ascending(values);
  const n = sorted.length;
  if (!n) return [null, null];
  const spread = Z * Math.sqrt(n * q * (1 - q));
  const rank = (position: number) => finite(sorted[Math.min(n - 1, Math.max(0, position))]);
  return [rank(Math.floor(n * q - spread)), rank(Math.ceil(n * q + spread) - 1)];
}
// Wilson 95% interval for a share, in percent.
export function shareInterval(hits: number, n: number): [number | null, number | null] {
  if (!n) return [null, null];
  const p = hits / n;
  const center = p + (Z * Z) / (2 * n);
  const half = Z * Math.sqrt((p * (1 - p)) / n + (Z * Z) / (4 * n * n));
  const scale = 100 / (1 + (Z * Z) / n);
  return [Math.max(0, (center - half) * scale), Math.min(100, (center + half) * scale)];
}
export const percent = (hits: number, n: number) => (n ? (100 * hits) / n : null);
