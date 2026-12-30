// 걷기: 갈 수 있는 자리와 돌아가는 길. three 없이 계산만 한다
import { HOUSE, BIN, BRIDGE, streamDist, clamp } from './land.js'
// 걸을 수 있는 끝(농로까지)과 길찾기 눈금
export const EDGE = 16.5, STEP = 0.5
const N = Math.round(EDGE * 2 / STEP) + 1, at = i => i * STEP - EDGE, near = v => clamp(Math.round((v + EDGE) / STEP), 0, N - 1)
// 다리는 개울을 건너는 하나뿐인 길
export const onBridge = (x, z) => Math.abs(x - BRIDGE[0]) < 0.5 && Math.abs(z - BRIDGE[1]) < 1.6
export function free(x, z) {
  if (Math.abs(x) > EDGE || Math.abs(z) > EDGE) return false
  if (onBridge(x, z)) return true
  if (streamDist(x, z) < 0.3) return false
  if (Math.abs(x - HOUSE[0]) < 2.6 && Math.abs(z - HOUSE[1] - 0.1) < 1.95) return false
  return Math.hypot(x - BIN[0], z - BIN[1]) > 1.05
}
// 두 점 사이가 트였는지
export function clear(x0, z0, x1, z1) { const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.12); for (let i = 1; i <= n; i++) if (!free(x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n)) return false; return true }
const OK = (() => { const a = new Uint8Array(N * N); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) a[j * N + i] = free(at(i), at(j)) ? 1 : 0; return a })()
// 가장 가까운 걸을 수 있는 눈금
function snap(x, z) { const a = near(x), b = near(z); let best = -1, d = 1e9; for (let r = 0; r < 12 && best < 0; r++) for (let j = Math.max(0, b - r); j <= Math.min(N - 1, b + r); j++) for (let i = Math.max(0, a - r); i <= Math.min(N - 1, a + r); i++) if (OK[j * N + i]) { const q = Math.hypot(at(i) - x, at(j) - z); if (q < d) { d = q; best = j * N + i } } return best }
// 걸을 자리들. 막힌 곳을 고르면 가장 가까운 자리까지 간다
export function route(x0, z0, x1, z1) {
  x1 = clamp(x1, -EDGE, EDGE); z1 = clamp(z1, -EDGE, EDGE)
  if (!free(x1, z1)) { const k = snap(x1, z1); if (k < 0) return []; x1 = at(k % N); z1 = at(Math.floor(k / N)) }
  if (clear(x0, z0, x1, z1)) return [[x1, z1]]
  const s = snap(x0, z0), e = snap(x1, z1); if (s < 0 || e < 0) return []
  const G = new Float32Array(N * N).fill(1e9), F = new Int32Array(N * N).fill(-1), B = Array.from({ length: 400 }, () => []), ex = e % N, ey = Math.floor(e / N), h = k => Math.hypot(k % N - ex, Math.floor(k / N) - ey)
  // 비용이 작은 칸부터 꺼내는 통(값이 작고 고르므로 통 정렬로 충분하다)
  const put = (k, f) => B[Math.min(399, f | 0)].push(k); G[s] = 0; put(s, h(s)); const done = new Uint8Array(N * N)
  for (let b = 0; b < 400; b++) while (B[b].length) {
    const k = B[b].pop(); if (done[k]) continue; done[k] = 1; if (k === e) { b = 400; break } const i = k % N, j = Math.floor(k / N)
    for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) { if (!u && !v) continue; const p = i + u, q = j + v; if (p < 0 || q < 0 || p >= N || q >= N) continue; const m = q * N + p; if (!OK[m] || (u && v && (!OK[j * N + p] || !OK[q * N + i]))) continue; const g = G[k] + (u && v ? 1.4142 : 1); if (g < G[m] - 1e-4 && !done[m]) { G[m] = g; F[m] = k; put(m, Math.max(b, g + h(m))) } }
  }
  if (e !== s && F[e] < 0) return []
  const R = [[x1, z1]]; for (let k = e; k >= 0; k = F[k]) R.unshift([at(k % N), at(Math.floor(k / N))])
  // 곧게 갈 수 있는 구간은 하나로 줄인다
  const out = []; let x = x0, z = z0, i = 0; while (i < R.length) { let j = R.length - 1; while (j > i && !clear(x, z, ...R[j])) j--; out.push(R[j]);[x, z] = R[j]; i = j + 1 } return out
}
// 손잡이로 밀 때: 막히면 벽을 따라 미끄러진다
export function slide(x, z, dx, dz) { if (free(x + dx, z + dz)) return [x + dx, z + dz]; if (dx && free(x + dx, z)) return [x + dx, z]; if (dz && free(x, z + dz)) return [x, z + dz]; return [x, z] }
