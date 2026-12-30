// 모든 모양을 코드로 만든다(외부 모델·그림 파일 없음)
import * as T from '../vendor/three.min.js'
import { hash } from './land.js'
export const C = h => new T.Color(h)
export const U = { t: { value: 0 }, wind: { value: 1 }, snow: { value: 0 }, grassA: { value: C('#8fc262') }, grassB: { value: C('#5f9c46') }, fieldA: { value: C('#a9cf72') }, fieldB: { value: C('#6fa650') }, sun: { value: new T.Vector3(0.5, 0.8, 0.4) }, cloud: { value: 1 }, night: { value: 0 }, sunC: { value: C('#fff0d6') }, fog: { value: C('#cfe6ea') } }
let seed = 1; const R = (a = 1, b) => { seed = (seed * 16807) % 2147483647; const v = seed / 2147483647; return b === undefined ? v * a : a + (b - a) * v }
export const reseed = s => { seed = s }
// 여러 도형을 색을 입혀 하나로 합친다
export function merge(parts) {
  let n = 0, m = 0; const L = parts.map(([g, col, mat]) => { const q = g.index ? g : g.clone(); if (mat) { q.applyMatrix4(mat) } n += q.attributes.position.count; m += q.index ? q.index.count : q.attributes.position.count; return [q, C(col)] })
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), K = new Float32Array(n * 3), I = new Uint32Array(m); let v = 0, w = 0
  for (const [g, c] of L) { const p = g.attributes.position, cnt = p.count, own = g.attributes.color; P.set(p.array.subarray(0, cnt * 3), v * 3); N.set(g.attributes.normal.array.subarray(0, cnt * 3), v * 3); for (let i = 0; i < cnt; i++) { K[(v + i) * 3] = c.r * (own ? own.getX(i) : 1); K[(v + i) * 3 + 1] = c.g * (own ? own.getY(i) : 1); K[(v + i) * 3 + 2] = c.b * (own ? own.getZ(i) : 1) } if (g.index) for (let i = 0; i < g.index.count; i++) I[w++] = g.index.getX(i) + v; else for (let i = 0; i < cnt; i++) I[w++] = i + v; v += cnt }
  const o = new T.BufferGeometry(); o.setAttribute('position', new T.BufferAttribute(P, 3)); o.setAttribute('normal', new T.BufferAttribute(N, 3)); o.setAttribute('color', new T.BufferAttribute(K, 3)); o.setIndex(new T.BufferAttribute(I, 1)); return o
}
export const M = (x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) => new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, 'YXZ')), new T.Vector3(sx, sy, sz))
const oct = () => weld(new T.OctahedronGeometry(1)), box = () => new T.BoxGeometry(1, 1, 1), sph = (d = 1) => { const g = new T.IcosahedronGeometry(1, d); return weld(g) }, cyl = (a, b, h, s = 8) => new T.CylinderGeometry(a, b, h, s)
function weld(g) { const p = g.attributes.position, map = new Map(), P = [], I = []; for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map(v => v.toFixed(4)).join(); if (!map.has(k)) { map.set(k, P.length / 3); P.push(p.getX(i), p.getY(i), p.getZ(i)) } I.push(map.get(k)) } const o = new T.BufferGeometry(); o.setAttribute('position', new T.Float32BufferAttribute(P, 3)); o.setIndex(I); o.computeVertexNormals(); return o }
// 살짝 휘어 늘어지는 잎. 밑동이 원점
function blade(h, w, bend, yaw, seg = 4, x = 0, z = 0, droop = 1) {
  const P = [], K = [], I = [], c = Math.cos(yaw), s = Math.sin(yaw)
  for (let i = 0; i <= seg; i++) { const t = i / seg, y = h * (t - bend * droop * 0.45 * t * t), o = bend * h * t * t, q = w * (1 - t * t * 0.96) * (0.55 + 0.9 * Math.min(1, t * 3)) * 0.6; for (const e of [-1, 1]) { P.push(x + s * o + c * q * e, y, z + c * o - s * q * e); const k = 0.62 + 0.45 * t; K.push(k, k, k) } }
  for (let i = 0; i < seg; i++) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(K, 3)); g.setIndex(I); g.computeVertexNormals(); const n = g.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, n.getX(i) * 0.4, 0.9, n.getZ(i) * 0.4); return g
}
function leafCup(w, h, curl, yaw, tilt) { // 배추 잎
  const P = [], K = [], I = [], n = 5, m = 4; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const u = i / n * 2 - 1, v = j / m, ww = w * Math.sin(Math.min(1, v * 1.25 + 0.2) * 1.7), rip = Math.sin(i * 2.6 + j * 1.7) * 0.05 * v; const x = u * ww, y = h * v, z = curl * (1 - u * u * 0.9) * Math.sin(v * 2.3) + rip; const mid = Math.abs(u) < 0.25, rib = mid ? 1.12 : 0.8 + 0.25 * v; P.push(x, y, z); K.push(rib, rib, rib * (mid ? 1.25 : 1)) }
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i; I.push(a, a + 1, a + n + 1, a + 1, a + n + 2, a + n + 1) }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(K, 3)); g.setIndex(I); g.computeVertexNormals(); g.applyMatrix4(M(0, 0, 0, 1, 1, 1, tilt, yaw, 0)); return g
}
export function cropGeos() {
  reseed(11); const w = '#ffffff', o = {}
  const tuft = (n, h, wd, b, sp) => merge(Array.from({ length: n }, (_, i) => [blade(h * R(0.75, 1.1), wd, b * R(0.4, 1.3), i / n * 6.283 + R(0.6), 4, R(-sp, sp), R(-sp, sp)), w]))
  o.rice = tuft(11, 1, 0.045, 0.42, 0.05)
  o.riceEar = merge(Array.from({ length: 6 }, (_, i) => { const a = i / 6 * 6.283 + R(0.5), L = []; for (let k = 0; k < 6; k++) { const t = k / 5, x = 0.08 + t * 0.26; L.push([oct(), w, M(Math.sin(a) * x + R(-0.015, 0.015), 0.93 + 0.13 * Math.sin(t * 2.4) - t * t * 0.3, Math.cos(a) * x, 0.032, 0.05, 0.032)]) } return L }).flat())
  o.rye = tuft(9, 1.05, 0.036, 0.2, 0.06)
  o.ryeEar = merge(Array.from({ length: 5 }, (_, i) => { const a = i / 5 * 6.283 + 0.4, x = Math.sin(a) * 0.12, z = Math.cos(a) * 0.12, L = [[cyl(0.008, 0.011, 1.1, 4), '#cfdca0', M(x * 0.6, 0.55, z * 0.6, 1, 1, 1, 0.1 * Math.cos(a), 0, -0.1 * Math.sin(a))]]; for (let k = 0; k < 5; k++) L.push([oct(), w, M(x + (k % 2 ? 0.012 : -0.012), 1.05 + k * 0.042, z, 0.03, 0.046, 0.03)]); for (let k = 0; k < 4; k++) L.push([blade(0.16, 0.006, 0.25, k * 1.6, 2, x, z), w, M(0, 1.14, 0)]); return L }).flat())
  const leaf = () => new T.SphereGeometry(1, 6, 3), B = [[cyl(0.014, 0.022, 0.8, 5), '#b9c98e', M(0, 0.4, 0)]]
  for (let i = 0; i < 9; i++) { const a = i * 2.4, y = 0.2 + i * 0.075, r = 0.2 - i * 0.008; B.push([cyl(0.007, 0.009, r, 4), '#b9c98e', M(Math.sin(a) * r / 2, y + 0.04, Math.cos(a) * r / 2, 1, 1, 1, 1.15, a, 0)]); for (const s of [-1, 0, 1]) { const b = a + s * 0.62, q = r + (s ? 0.02 : 0.075); B.push([leaf(), s ? '#e6f3d6' : w, M(Math.sin(b) * q, y + 0.1 - Math.abs(s) * 0.015, Math.cos(b) * q, 0.062, 0.012, 0.092, 0.25, b, 0)]) } }
  o.bean = merge(B)
  o.beanPod = merge(Array.from({ length: 9 }, (_, i) => { const a = i * 2.1, y = 0.18 + i * 0.05; return [0, 1, 2].map(k => [oct(), w, M(Math.sin(a) * (0.05 + k * 0.012), y - k * 0.04, Math.cos(a) * (0.05 + k * 0.012), 0.028, 0.036, 0.024)]) }).flat())
  { // 감자: 낮고 둥근 포기, 보랏빛 꽃, 두둑에 드러난 알
    const L = []; for (let i = 0; i < 13; i++) { const a = i * 2.4, r = 0.05 + (i % 4) * 0.055, y = 0.16 + (i % 5) * 0.075; L.push([cyl(0.008, 0.012, y + 0.05, 4), '#a9c486', M(Math.sin(a) * r * 0.6, y / 2, Math.cos(a) * r * 0.6)]); for (const s of [-1, 0, 1]) { const b = a + s * 0.75, q = r + (s ? 0.045 : 0.1); L.push([leaf(), s ? '#dcebcf' : w, M(Math.sin(b) * q, y + 0.06, Math.cos(b) * q, 0.056, 0.014, 0.075, 0.3, b, 0)]) } }
    o.potato = merge(L); o.potatoFlower = merge([0, 1, 2, 3].map(i => { const a = i * 1.7 + 0.5, x = Math.sin(a) * 0.1, z = Math.cos(a) * 0.1; return [[oct(), w, M(x, 0.6, z, 0.045, 0.016, 0.045)], [oct(), '#ffd65a', M(x, 0.615, z, 0.016, 0.02, 0.016)]] }).flat())
    o.potatoTuber = merge([0, 1, 2, 3, 4].map(i => { const a = i * 1.3; return [sph(1), i % 2 ? '#e3bf83' : '#d3aa6b', M(Math.sin(a) * 0.17, 0.02, Math.cos(a) * 0.12, 0.062, 0.045, 0.05, 0, a, 0)] }))
  }
  { // 고추: 곧은 줄기에 갸름한 잎, 매달린 열매
    const L = [[cyl(0.014, 0.024, 0.5, 5), '#a7bf7d', M(0, 0.25, 0)]], F = []; for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 0.09 + (i % 3) * 0.055, y = 0.36 + (i % 6) * 0.085; L.push([leaf(), i % 2 ? '#d9ead0' : w, M(Math.sin(a) * r, y, Math.cos(a) * r, 0.036, 0.01, 0.092, 0.55, a, 0)]); if (i % 4 === 0) L.push([cyl(0.007, 0.01, 0.34, 4), '#a7bf7d', M(Math.sin(a) * 0.06, 0.55, Math.cos(a) * 0.06, 1, 1, 1, 0.4, a, 0)]) }
    for (let i = 0; i < 9; i++) { const a = i * 2.4 + 0.8, r = 0.13 + (i % 3) * 0.03, y = 0.34 + (i % 5) * 0.07; F.push([new T.ConeGeometry(0.021, 0.15, 5), w, M(Math.sin(a) * r, y, Math.cos(a) * r, 1, 1, 1, Math.PI + 0.12, a, 0)], [oct(), '#6f9a45', M(Math.sin(a) * r, y + 0.078, Math.cos(a) * r, 0.018, 0.02, 0.018)]) } o.pepper = merge(L); o.pepperPod = merge(F)
  }
  // 마늘: 납작한 잎 몇 장, 밑동의 흰 알
  o.garlic = merge(Array.from({ length: 7 }, (_, i) => [blade(0.8 + (i % 3) * 0.12, 0.062, 0.5 + (i % 2) * 0.3, i * 3.05 + 0.2, 4, 0, 0), w]))
  o.garlicBulb = merge([[sph(1), '#fbf4ea', M(0, 0.05, 0, 0.075, 0.066, 0.075)], [cyl(0.018, 0.045, 0.12, 6), '#f1ead8', M(0, 0.13, 0)], ...[0, 1, 2, 3].map(i => [sph(0), i % 2 ? '#ecd9e2' : '#fffaf2', M(Math.sin(i * 1.57) * 0.045, 0.045, Math.cos(i * 1.57) * 0.045, 0.04, 0.06, 0.04)])])
  // 돌려짓기 표시: 잘 맞음은 위로 솟은 잎, 이어짓기는 가위표
  o.good = merge([[sph(1), w, M(0.09, 0.1, 0, 0.13, 0.035, 0.075, 0, 0, 0.75)], [sph(1), w, M(-0.09, 0.1, 0, 0.13, 0.035, 0.075, 0, 0, -0.75)], [cyl(0.02, 0.02, 0.16, 5), w, M(0, -0.02, 0)]])
  o.todo = merge([[cyl(0.18, 0.001, 0.2, 10), w, M(0, 0.1, 0)], [box(), w, M(0, 0.3, 0, 0.11, 0.22, 0.11)]])
  o.bad = merge([[box(), w, M(0, 0.08, 0, 0.36, 0.07, 0.07, 0, 0, 0.785)], [box(), w, M(0, 0.08, 0, 0.36, 0.07, 0.07, 0, 0, -0.785)]])
  o.cabbage = merge([...Array.from({ length: 8 }, (_, i) => [leafCup(0.21, 0.4, -0.09, i * 2.4, 0.95 - (i > 4 ? 0.35 : 0)), i > 4 ? '#f2ffd8' : w])])
  o.cabbageHead = merge([[sph(2), '#f6fbdc', M(0, 0.18, 0, 0.19, 0.23, 0.19)], ...Array.from({ length: 5 }, (_, i) => [leafCup(0.17, 0.36, -0.12, i * 1.257 + 0.3, 0.3), i % 2 ? '#fbffe6' : '#eef8cc', M(0, 0.02, 0)])])
  o.sprout = merge([[cyl(0.012, 0.014, 0.14, 5), '#d8ecb4', M(0, 0.07, 0)], [leaf(), w, M(0.05, 0.15, 0, 0.06, 0.012, 0.034, 0, 0, 0.45)], [leaf(), w, M(-0.05, 0.15, 0, 0.06, 0.012, 0.034, 0, 0, -0.45)]])
  o.stem = merge([[cyl(0.009, 0.013, 0.42, 5), '#6fa04a', M(0, 0.21, 0)], ...[0, 1, 2, 3].map(i => [blade(0.24, 0.032, 0.7, i * 1.7), '#79ad50', M(0, 0.02 + i * 0.03, 0)])])
  o.bloom = merge([...Array.from({ length: 7 }, (_, i) => { const a = i / 7 * 6.283; return [leaf(), w, M(Math.sin(a) * 0.062, 0.435, Math.cos(a) * 0.062, 0.03, 0.009, 0.05, -0.22, a, 0)] }), [sph(1), '#ffd24a', M(0, 0.442, 0, 0.032, 0.02, 0.032)]])
  o.straw = merge(Array.from({ length: 46 }, () => [box(), ['#e6c878', '#d5b45f', '#f0d994', '#c9a653'][R(4) | 0], M(R(-0.46, 0.46), 0.1 + R(0.07), R(-0.46, 0.46), R(0.18, 0.4), 0.014, 0.02, R(-0.12, 0.12), R(6.28), R(-0.16, 0.16))]))
  o.grass = merge(Array.from({ length: 5 }, (_, i) => [blade(R(0.14, 0.26), 0.02, R(0.3, 0.8), i * 1.3 + R(0.5), 2, R(-0.05, 0.05), R(-0.05, 0.05)), w]))
  { // 두둑 두 줄
    const n = 12, P = [], I = []; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const x = i / n - 0.5, z = j / n - 0.5, e = Math.min(0.5 - Math.abs(x), 0.5 - Math.abs(z)), k = Math.min(1, e / 0.09); P.push(x * 0.98, k * (0.055 + 0.085 * Math.pow(Math.abs(Math.sin((z + 0.5) * Math.PI * 2)), 0.8) + (hash(i + 3, j) - 0.5) * 0.028) - 0.05, z * 0.98) }
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i; I.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2) } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); o.bed = merge([[g, w]])
  }
  return o
}
export function critterGeos() {
  const o = {}, w = '#ffffff'
  o.bee = merge([[sph(1), '#f4b92f', M(0, 0, 0, 0.05, 0.045, 0.07)], [sph(1), '#3a2c20', M(0, 0, -0.018, 0.0515, 0.046, 0.016)], [sph(1), '#3a2c20', M(0, 0.004, 0.062, 0.034, 0.034, 0.03)], [sph(1), '#eef8ff', M(0.05, 0.045, -0.01, 0.045, 0.006, 0.026, 0, 0.4, 0.4)], [sph(1), '#eef8ff', M(-0.05, 0.045, -0.01, 0.045, 0.006, 0.026, 0, -0.4, -0.4)]])
  o.lady = merge([[sph(1), '#df3b2c', M(0, 0.03, 0, 0.055, 0.045, 0.062)], [sph(1), '#26201e', M(0, 0.024, 0.055, 0.03, 0.026, 0.024)], ...[[-0.025, 0.02], [0.025, 0.02], [-0.03, -0.022], [0.03, -0.022]].map(p => [sph(0), '#26201e', M(p[0], 0.062, p[1], 0.013, 0.009, 0.013)])])
  o.worm = merge([[sph(1), w]])
  o.egret = merge([[sph(1), '#ffffff', M(0, 0, 0, 0.09, 0.08, 0.24)], [box(), '#eef2f4', M(0.3, 0.05, 0, 0.55, 0.015, 0.14, 0, -0.2, 0.25)], [box(), '#eef2f4', M(-0.3, 0.05, 0, 0.55, 0.015, 0.14, 0, 0.2, -0.25)], [sph(0), '#e8b43c', M(0, 0, 0.28, 0.016, 0.016, 0.09)], [box(), '#3a3a3a', M(0, -0.02, -0.32, 0.03, 0.015, 0.22)]])
  return o
}
export function houseGeo() { // 초가집
  reseed(5); const P = [], wood = '#8a5a36', wall = '#f3e6cd'
  P.push([box(), '#b9ab97', M(0, 0.14, 0, 4.5, 0.32, 3.2)], [box(), '#9c6b42', M(0, 0.4, 1.12, 3.9, 0.14, 0.9)], [box(), wall, M(0, 1.1, -0.2, 3.7, 1.5, 2.0)])
  for (const x of [-1.86, -0.62, 0.62, 1.86]) { P.push([cyl(0.075, 0.085, 1.7, 7), wood, M(x, 1.15, 1.45)], [box(), wood, M(x, 1.1, 0.82, 0.13, 1.5, 0.08)]) }
  P.push([box(), wood, M(0, 1.86, 1.45, 4.1, 0.13, 0.13)], [box(), wood, M(0, 1.8, 0.82, 3.8, 0.12, 0.09)])
  for (const x of [-1.24, 0, 1.24]) { P.push([box(), '#fbf6e6', M(x, 1.05, 0.83, 0.82, 1.1, 0.05)]); for (const k of [-0.27, 0, 0.27]) P.push([box(), wood, M(x + k, 1.05, 0.862, 0.025, 1.1, 0.02)]); for (const k of [-0.36, 0, 0.36]) P.push([box(), wood, M(x, 1.05 + k, 0.862, 0.82, 0.025, 0.02)]) }
  { const g = new T.SphereGeometry(1, 28, 12, 0, 6.2832, 0, 1.62), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), q = Math.pow(Math.abs(x), 0.62) * Math.sign(x), r = Math.pow(Math.abs(z), 0.72) * Math.sign(z); p.setXYZ(i, q, Math.pow(Math.max(0, y), 0.8) + (y < 0 ? y * 1.4 : 0), r) } g.computeVertexNormals(); P.push([g, '#dcb463', M(0, 1.86, 0.12, 2.62, 1.25, 2.12)]) }
  for (let k = 0; k < 7; k++) { const x = -2 + k * 0.667, L = Math.sqrt(1 - Math.pow(Math.abs(x) / 2.62, 3.2)); for (let i = 0; i < 9; i++) { const t = (i / 8 * 2 - 1) * 0.94, r2 = Math.min(1, Math.pow(Math.abs(x / 2.62), 1.61) ** 2 + Math.pow(Math.abs(t), 1.39) ** 2); P.push([box(), '#b88d43', M(x, 1.9 + 1.25 * Math.pow(Math.sqrt(1 - r2), 0.8), 0.12 + t * 2.1 * L, 0.035, 0.035, 0.42, Math.sin(t) * 0.75, 0, 0)]) } }
  P.push([cyl(0.18, 0.22, 1.5, 7), '#a98b6c', M(-2.25, 0.9, -0.7)], [cyl(0.24, 0.24, 0.12, 7), '#8d7258', M(-2.25, 1.68, -0.7)])
  return merge(P)
}
const jar = (s, c) => { const g = new T.LatheGeometry([[0, 0], [0.2, 0], [0.31, 0.2], [0.33, 0.38], [0.24, 0.58], [0.21, 0.62], [0.25, 0.65]].map(p => new T.Vector2(...p)), 12); return [[g, c, M(0, 0, 0, s)], [new T.SphereGeometry(1, 12, 5, 0, 6.3, 0, 1.57), '#7a4a30', M(0, 0.64 * s, 0, 0.27 * s, 0.11 * s, 0.27 * s)]] }
export function yardGeo() { const P = []; [[0, 0, 1, '#6d3f28'], [0.72, 0.1, 0.85, '#7a4930'], [-0.62, 0.22, 0.75, '#5f3623'], [0.3, 0.65, 0.6, '#84513a'], [-0.32, 0.72, 0.5, '#6d3f28']].forEach(([x, z, s, c]) => jar(s, c).forEach(([g, k, m]) => P.push([g, k, new T.Matrix4().makeTranslation(x, 0.12, z).multiply(m)]))); P.push([cyl(1.15, 1.25, 0.14, 9), '#a9a296', M(0.05, 0.05, 0.3)]); return merge(P) }
export function binGeo() { const P = [], c = ['#a5764a', '#946840', '#b28354']; for (let k = 0; k < 4; k++) for (const s of [-1, 1]) { P.push([box(), c[k % 3], M(0, 0.16 + k * 0.2, s * 0.7, 1.5, 0.15, 0.06)], [box(), c[(k + 1) % 3], M(s * 0.72, 0.16 + k * 0.2, 0, 0.06, 0.15, 1.4)]) } for (const a of [-1, 1]) for (const b of [-1, 1]) P.push([box(), '#7d5533', M(a * 0.72, 0.45, b * 0.7, 0.12, 0.95, 0.12)]); return merge(P) }
export function heapGeo() { reseed(21); const g = sph(3), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + (R() - 0.5) * 0.12); g.computeVertexNormals(); return merge([[g, '#4a3222', M(0, 0, 0, 0.64, 0.5, 0.62)], ...Array.from({ length: 16 }, () => { const a = R(6.28), r = R(0.45); return [box(), ['#c99b4a', '#7fa14c', '#b5653a'][R(3) | 0], M(Math.sin(a) * r, 0.5 * Math.sqrt(1 - r * r * 2.2) , Math.cos(a) * r, 0.12, 0.02, 0.06, R(1), R(6), R(1))] })]) }
export function bridgeGeo() { const P = []; for (let k = 0; k < 9; k++) { const t = k / 8 * 2 - 1; P.push([box(), k % 2 ? '#a97a4c' : '#b98a59', M(0, 0.32 * (1 - t * t), t * 1.25, 1.1, 0.07, 0.27, t * 0.5, 0, 0)]) } for (const s of [-1, 1]) { for (const t of [-0.85, 0, 0.85]) P.push([cyl(0.045, 0.05, 0.55, 6), '#85603c', M(s * 0.54, 0.32 * (1 - t * t) + 0.24, t * 1.25)]); P.push([box(), '#96693f', M(s * 0.54, 0.55, 0.55, 0.05, 0.06, 1.2, 0.2, 0, 0)], [box(), '#96693f', M(s * 0.54, 0.55, -0.55, 0.05, 0.06, 1.2, -0.2, 0, 0)]) } return merge(P) }
export function scareGeo() { return merge([[cyl(0.035, 0.045, 1.5, 6), '#8a6238', M(0, 0.75, 0)], [cyl(0.03, 0.03, 1.15, 6), '#8a6238', M(0, 1.08, 0, 1, 1, 1, 0, 0, 1.57)], [box(), '#d9694c', M(0, 0.98, 0, 0.42, 0.5, 0.2)], [box(), '#d9694c', M(0.36, 1.08, 0, 0.36, 0.17, 0.16)], [box(), '#d9694c', M(-0.36, 1.08, 0, 0.36, 0.17, 0.16)], [box(), '#f1cf73', M(0.6, 1.07, 0, 0.14, 0.1, 0.1)], [box(), '#f1cf73', M(-0.6, 1.07, 0, 0.14, 0.1, 0.1)], [sph(2), '#f3dfb4', M(0, 1.44, 0, 0.17)], [sph(0), '#3b2d22', M(0.06, 1.47, 0.155, 0.018)], [sph(0), '#3b2d22', M(-0.06, 1.47, 0.155, 0.018)], [cyl(0.36, 0.38, 0.03, 14), '#e2bd62', M(0, 1.55, 0)], [cyl(0.03, 0.2, 0.2, 12), '#e2bd62', M(0, 1.65, 0)]]) }
export function treeGeos() {
  reseed(31); const o = {}, bark = '#7c5a41', L = []
  L.push([cyl(0.11, 0.2, 1.4, 8), bark, M(0, 0.7, 0)]); const tips = []
  for (let i = 0; i < 6; i++) { const a = i * 1.05 + R(0.3), len = R(0.75, 1.1), t = 0.65 + R(0.3), y = 1.05 + i * 0.09; L.push([cyl(0.03, 0.075, len, 6), bark, M(Math.sin(a) * Math.sin(t) * len / 2, y + Math.cos(t) * len / 2, Math.cos(a) * Math.sin(t) * len / 2, 1, 1, 1, t, a, 0)]); tips.push([Math.sin(a) * Math.sin(t) * len, y + Math.cos(t) * len, Math.cos(a) * Math.sin(t) * len]); for (const s of [-1, 1]) { const b = a + s * 0.7; L.push([cyl(0.012, 0.03, 0.55, 5), bark, M(Math.sin(a) * Math.sin(t) * len + Math.sin(b) * 0.17, y + Math.cos(t) * len + 0.17, Math.cos(a) * Math.sin(t) * len + Math.cos(b) * 0.17, 1, 1, 1, 0.75, b, 0)]) } }
  o.trunk = merge(L); o.tips = [...tips, [0, 2.15, 0], [0.45, 1.75, 0.45], [-0.45, 1.9, -0.2]]
  { const g = sph(3), p = g.attributes.position, K = []; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.13 * Math.sin(x * 7 + y * 3) * Math.sin(z * 8 + 1) + 0.09 * Math.sin(y * 11 + x * 5) + (R() - 0.5) * 0.07; p.setXYZ(i, x * k, y * k * 0.85, z * k); const c = 0.72 + 0.3 * (y * 0.5 + 0.5) + (R() - 0.5) * 0.16; K.push(c, c, c) } g.setAttribute('color', new T.Float32BufferAttribute(K, 3)); g.computeVertexNormals(); o.puff = merge([[g, '#ffffff']]) }
  // 멀리 보이는 이웃 초가집. 몇십 미터 밖이라 덩어리만
  o.hut = merge([[box(), '#f3e6cd', M(0, 0.95, 0, 3.8, 1.7, 2.3)], [box(), '#8a5a36', M(0, 0.85, 1.17, 0.8, 1.3, 0.06)], [sph(2), '#dcb463', M(0, 1.8, 0, 2.6, 1.15, 1.95)]])
  // 멀리 보이는 나무 무리. 가까이 갈 수 없으니 성글게
  o.grove = merge([[cyl(0.12, 0.18, 1.2, 5), '#7c5a41', M(0, 0.6, 0)], [sph(1), '#ffffff', M(0, 1.9, 0, 1.15, 0.95, 1.1)], [sph(1), '#e4e4e4', M(0.7, 1.5, 0.3, 0.8, 0.68, 0.8)], [sph(1), '#d8d8d8', M(-0.65, 1.55, -0.25, 0.82, 0.7, 0.8)]])
  const pine = [[cyl(0.09, 0.16, 1.1, 7), '#6f4f3a', M(0, 0.5, 0)]]; for (let k = 0; k < 4; k++) { const g = new T.ConeGeometry(0.95 - k * 0.2, 0.95, 11, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) { const s = 1 + (i % 2 ? 0.1 : -0.07); p.setXYZ(i, p.getX(i) * s, p.getY(i) - (i % 2 ? 0.08 : 0), p.getZ(i) * s) } g.computeVertexNormals(); pine.push([g, ['#3f7150', '#477c56', '#50875c', '#5b9364'][k], M(0, 1.1 + k * 0.52, 0, 1, 1, 1, 0, k * 0.5, 0)]) } o.pine = merge(pine)
  { const g = sph(2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 0.82 + 0.3 * hash(Math.round(p.getX(i) * 9), Math.round(p.getZ(i) * 9 + p.getY(i) * 5)); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.72, p.getZ(i) * k) } g.computeVertexNormals(); o.rock = merge([[g, '#a9a69c']]) }
  o.fruit = merge([[sph(1), '#f0802c', M(0, 0, 0, 0.085, 0.075, 0.085)], [sph(0), '#6b8a3a', M(0, 0.07, 0, 0.045, 0.014, 0.045)]])
  return o
}
// 두둑이: 큰 앞발로 두둑을 짓는 두더지 농부. 청록 멜빵바지, 겨자색 목도리, 챙이 한쪽으로 기운 모자
export function farmerParts() {
  const fur = '#75506b', dark = '#5b3c54', face = '#f3dcc4', pink = '#f08f97', teal = '#1f9a94', must = '#f2b632', hat = '#f0d58c', ink = '#2a1b24'
  const body = merge([
    [sph(3), fur, M(0, 0.52, 0, 0.25, 0.28, 0.215)], [sph(3), teal, M(0, 0.42, 0, 0.268, 0.225, 0.235)], [box(), teal, M(0, 0.6, 0.198, 0.23, 0.17, 0.05, -0.16, 0, 0)], [box(), must, M(0, 0.59, 0.232, 0.1, 0.07, 0.02, -0.16, 0, 0)],
    ...[-1, 1].map(k => [cyl(0.02, 0.02, 0.34, 6), teal, M(k * 0.12, 0.7, 0.06, 1, 1, 1, 0.95, 0, 0)]), [sph(1), dark, M(0, 0.36, -0.25, 0.045, 0.045, 0.08)],
    [cyl(0.2, 0.225, 0.09, 16), must, M(0, 0.765, 0)], [box(), must, M(0.12, 0.67, 0.215, 0.085, 0.2, 0.035, -0.12, 0, 0.18)]
  ])
  const head = merge([
    [sph(3), fur, M(0, 0.19, 0, 0.265, 0.235, 0.24)], [sph(3), face, M(0, 0.13, 0.165, 0.165, 0.12, 0.13)], [sph(2), pink, M(0, 0.175, 0.3, 0.06, 0.048, 0.045)],
    ...[-1, 1].flatMap(k => [[sph(2), ink, M(k * 0.115, 0.245, 0.2, 0.033, 0.044, 0.024)], [sph(1), '#ffffff', M(k * 0.107, 0.262, 0.222, 0.011, 0.013, 0.007)], [sph(1), pink, M(k * 0.172, 0.155, 0.185, 0.036, 0.022, 0.02)], [sph(2), dark, M(k * 0.245, 0.24, -0.02, 0.04, 0.055, 0.035)]]),
    [cyl(0.31, 0.36, 0.035, 22), hat, M(0.02, 0.375, -0.02, 1, 1, 1, -0.06, 0, -0.14)], [sph(2), hat, M(0.035, 0.42, -0.02, 0.2, 0.15, 0.19, -0.06, 0, -0.14)], [cyl(0.2, 0.207, 0.05, 18), '#e5604d', M(0.025, 0.408, -0.02, 1, 1, 1, -0.06, 0, -0.14)]
  ])
  const leg = merge([[cyl(0.092, 0.085, 0.17, 10), teal, M(0, -0.06, 0)], [sph(2), pink, M(0, -0.17, 0.045, 0.085, 0.055, 0.13)]])
  const arm = merge([[cyl(0.06, 0.068, 0.2, 9), fur, M(0, -0.08, 0)], [sph(2), pink, M(0, -0.22, 0.01, 0.095, 0.1, 0.06)], ...[-1, 0, 1].map(k => [new T.ConeGeometry(0.017, 0.06, 6), '#fff4e6', M(k * 0.048, -0.325, 0.015, 1, 1, 1, Math.PI, 0, 0)])])
  const hoe = merge([[cyl(0.02, 0.02, 0.85, 7), '#a8733f', M(0, 0.05, 0)], [box(), '#9fb0ba', M(0, 0.45, 0.09, 0.15, 0.035, 0.2)]])
  return { body, head, leg, arm, hoe }
}
