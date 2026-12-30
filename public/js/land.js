// 들판 모양. 화면과 계산부가 같은 식을 쓴다(three 없음)
export const G = 24, HALF = G / 2, WATER = 0.72
export const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v
export const lerp = (a, b, t) => a + (b - a) * t
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t) }
export const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s) }
export function noise(x, y) { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return lerp(lerp(hash(i, j), hash(i + 1, j), u), lerp(hash(i, j + 1), hash(i + 1, j + 1), u), v) }
export const STREAM = [[-7.4, -4.6], [-5.2, -4.3], [-2.2, -4.0], [0.8, -4.7], [3.8, -5.0], [6.6, -4.2], [9.4, -3.4], [12.4, -3.6], [17, -4.2], [40, -5.2], [120, -9], [340, -15]]
export const POND = [-7.8, -4.7, 2.0, 1.55]
export const HOUSE = [5.2, -8.6], BIN = [9.7, -0.6], BRIDGE = [3.4, -4.98]
export const PATH = [[5.2, -6.9], [4.2, -6.0], [3.4, -4.9], [3.3, -3.4]]
export function segDist(x, z, P) { let m = 1e9; for (let k = 0; k < P.length - 1; k++) { const [ax, az] = P[k], dx = P[k + 1][0] - ax, dz = P[k + 1][1] - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)); m = Math.min(m, Math.hypot(x - ax - dx * t, z - az - dz * t)) } return m }
export const streamDist = (x, z) => Math.min(segDist(x, z, STREAM) - 0.62, (Math.hypot((x - POND[0]) / POND[2], (z - POND[1]) / POND[3]) - 1) * 1.6)
// 밭자리(24×24칸)를 벗어난 거리. 안쪽은 음수
export const beyond = (x, z) => Math.max(Math.abs(x), Math.abs(z)) - HALF
// 물길을 파기 전의 땅 높이(m). 평지라 밭자리에서만 손가락 마디만큼 울퉁불퉁하다
export function height(x, z) {
  let y = 0.95; const b = beyond(x, z); if (b < 4) y += (noise(x * 0.35 + 9, z * 0.35 + 4) - 0.5) * 0.07 * smooth(4, 0, b)
  const s = streamDist(x, z); if (s < 0.9) y = Math.min(y, lerp(WATER - 0.42, y, smooth(-0.35, 0.75, s)))
  return y
}
export const idx = (i, j) => j * G + i
export const cx = i => i - HALF + 0.5
export const tileAt = (x, z) => { const i = Math.floor(x + HALF), j = Math.floor(z + HALF); return i < 0 || j < 0 || i >= G || j >= G ? -1 : idx(i, j) }
// 0 못 씀 · 1 쓸 수 있는 땅 · 2 개울·둠벙
export const MASK = (() => {
  const m = new Uint8Array(G * G)
  for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) {
    const x = cx(i), z = cx(j), s = streamDist(x, z)
    if (s < 0.25) { m[idx(i, j)] = 2; continue }
    if (Math.hypot(x - HOUSE[0], z - HOUSE[1]) < 3.4 || Math.hypot(x - BIN[0], z - BIN[1]) < 1.5 || segDist(x, z, PATH) < 0.75) continue
    m[idx(i, j)] = 1
  }
  return m
})()
