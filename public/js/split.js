// 두 요인 시험(분할구배치)의 설계와 통계. 화면 없이 돈다
import { ASSUME, N, rng, fert, pF } from './trial.js'
export const MAIN = 0.08 // 큰 구역마다 따로 생기는 흔들림(물 깊이·갈이 상태). 게임의 가정
// A 큰 구역에 두는 요인, B 그 안을 나누는 요인, M 조사 항목(v[A][B]는 논문 표의 값)
export const QUEST2 = [
  { id: 'waterfert', name: '물 관리와 거름의 상호작용', crop: 'rice', A: ['계속 물 대기', '물 걸러대기'], B: ['인산·칼리', '질소 추가', '질소·볏짚 추가'], an: '물 관리', bn: '거름', why: '작은 시험구별 물 조절이 어려운 요인',
    M: [{ k: 'yield', n: '벼 수량', unit: 'kg/ha', v: [[4605, 5525, 6276], [4646, 5694, 6312]] }, { k: 'ch4', n: '메탄', unit: 'kg/ha', v: [[192.0, 321.7, 622.2], [90.7, 181.7, 300.9]] }],
    out: [['벼 수량', '거름에 따른 차이만 있음'], ['메탄', '물 관리와 거름 모두 차이 있음, 상호작용 있음'], ['원 시험 배치', '논을 둘로 나눠 물 관리 구분, 물 관리의 반복은 미기재']] },
  { id: 'tillgreen', name: '갈이 깊이와 풋거름의 상호작용', crop: 'rice', A: ['10cm 갈이', '20cm 갈이'], B: ['화학비료', '헤어리베치', '녹비보리'], an: '갈이 깊이', bn: '거름', why: '작은 시험구별 트랙터 작업이 어려운 요인',
    M: [{ k: 'yield', n: '벼 수량', unit: 't/ha', v: [[4.98, 5.69, 4.37], [4.98, 5.76, 4.45]] }],
    out: [['벼 수량', '풋거름에 따른 차이 있음, 갈이 깊이에 따른 차이 없음'], ['최다 수량', '헤어리베치'], ['배치', '분할구(게임 설정)']] }
]
const shuffle = (a, u) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(u() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a }
export const MAXR = 4
// 블록 한 줄에 큰 구역 둘, 큰 구역마다 20㎡ 시험구 셋
export function plots2({ reps, way }) {
  const b0 = Math.floor((N - (reps * 3 - 1)) / 2), out = []
  for (let b = 0; b < reps; b++) for (let m = 0; m < 2; m++) for (let s = 0; s < 3; s++) { const u = m * 6 + s * 2, v = b0 + b * 3, cells = [[u, v], [u, v + 1]].map(([x, y]) => way === 'col' ? [y, x] : [x, y]); out.push({ block: b, main: b * 2 + m, cells, x: (cells[0][0] + cells[1][0]) / 2, y: (cells[0][1] + cells[1][1]) / 2 }) }
  return out
}
// 제비를 두 번 뽑는다: 블록 안에서 큰 구역을, 큰 구역 안에서 작은 구역을. 값 = A*3+B
export const assign2 = ({ reps }, u) => Array.from({ length: reps }, () => shuffle([0, 1], u).flatMap(a => shuffle([0, 1, 2], u).map(b => a * 3 + b))).flat()
export function grow2(v, field, P, A, u) { const W = {}; return P.map((p, i) => { const w = W[p.main] ??= 1 + MAIN * u.norm(); return Math.max(0, v[Math.floor(A[i] / 3)][A[i] % 3] * (1 + fert(field, p.x, p.y)) * w * (1 + ASSUME.cv * u.norm())) }) }
// 오차가 둘: 큰 구역의 오차로 A를, 작은 구역의 오차로 B와 A×B를 잰다. p1 = 오차를 하나로 뭉뚱그린 잘못된 분석에서 A의 p
export function anova2(y, A, P, reps) {
  const a = 2, b = 3, n = y.length, G = y.reduce((s, v) => s + v, 0) / n, M = Array.from({ length: a }, () => Array(b).fill(0)), mp = Array(reps * a).fill(0), bl = Array(reps).fill(0), sq = L => L.reduce((s, v) => s + v * v, 0)
  y.forEach((v, i) => { M[Math.floor(A[i] / 3)][A[i] % 3] += v / reps; mp[P[i].main] += v / b; bl[P[i].block] += v / (a * b) })
  const ma = M.map(r => r.reduce((s, v) => s + v, 0) / b), mb = [0, 1, 2].map(k => (M[0][k] + M[1][k]) / a), SS = sq(y.map(v => v - G)), SR = a * b * sq(bl.map(v => v - G)), SA = reps * b * sq(ma.map(v => v - G)), SM = b * sq(mp.map(v => v - G)), SEa = Math.max(0, SM - SR - SA), SB = reps * a * sq(mb.map(v => v - G)), SAB = Math.max(0, reps * sq(M.flat().map(v => v - G)) - SA - SB), SEb = Math.max(0, SS - SM - SB - SAB)
  const dEa = (reps - 1) * (a - 1), dEb = a * (reps - 1) * (b - 1), out = { G, M, ma, mb, SS, SR, SA, SEa, SB, SAB, SEb, dR: reps - 1, dA: a - 1, dEa, dB: b - 1, dAB: (a - 1) * (b - 1), dEb }
  if (reps < 2) return { ...out, pA: null, pB: null, pAB: null, p1: null }
  const Ea = SEa / dEa, Eb = SEb / dEb, E1 = (SEa + SEb) / (dEa + dEb), FA = SA / out.dA / Ea, FB = SB / out.dB / Eb, FAB = SAB / out.dAB / Eb
  return { ...out, Ea, Eb, FA, FB, FAB, pA: pF(FA, out.dA, dEa), pB: pF(FB, out.dB, dEb), pAB: pF(FAB, out.dAB, dEb), p1: pF(SA / out.dA / E1, out.dA, dEa + dEb), cva: Math.sqrt(Ea) / G * 100, cvb: Math.sqrt(Eb) / G * 100 }
}
export function many2(d, v, field, n = 400, seed = 11) { const u = rng(seed), P = plots2(d), c = { A: 0, B: 0, AB: 0, one: 0 }; for (let i = 0; i < n; i++) { const A = assign2(d, u), R = anova2(grow2(v, field, P, A, u), A, P, d.reps); if (R.pA === null) continue; if (R.pA < 0.05) c.A++; if (R.pB < 0.05) c.B++; if (R.pAB < 0.05) c.AB++; if (R.p1 < 0.05) c.one++ } for (const k in c) c[k] = c[k] / n * 100; return { ...c, n } }
