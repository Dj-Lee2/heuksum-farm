// 포장 시험 설계와 통계(화면 없이 돈다). 참값은 studies.js의 연구 수치, 밭의 흔들림은 아래 가정값이다
export const ASSUME = { cv: 0.12, smith: 0.5, slope: 0.6, border: 1.08 } // 20㎡ 시험구의 흔들림 12%, 넓이 법칙 b 0.5, 기름진 쪽과 메마른 쪽 차이 60%, 벼 가장자리 두 줄 +8%
export const N = 11 // 시험 포장 11×11칸, 한 칸 10㎡
export const QUEST = [
  { id: 'rotcab', name: '감자 앞그루와 배추 수량', crop: 'cabbage', T: [['이어짓기', 100], ['감자 앞그루', 124]] },
  { id: 'ricepep', name: '여름 물가꾸기와 고추 수량', crop: 'pepper', T: [['비워 둠', 100], ['벼', 115.4], ['공심채', 110.2], ['물냉이류', 114]] },
  { id: 'cutrye', name: '호밀 피복 방법과 콩 수량', crop: 'bean', unit: 't/ha', T: [['맨땅', 2.0], ['베어 덮기', 3.8], ['살려 두기', 0.3]] },
  { id: 'compost', name: '퇴비 시용과 배추 수량', crop: 'cabbage', T: [['무비료', 100], ['퇴비', 171]] },
  { id: 'garlic', name: '덮개 종류와 마늘 수량', crop: 'garlic', unit: 't/ha', T: [['덮지 않음', 15.26], ['짚·왕겨', 17.42], ['투명 비닐', 18.46], ['검정 비닐', 13.73]], weak: 1 },
  { id: 'awd', name: '논물 떼기와 벼 수량', crop: 'rice', T: [['계속 물 대기', 100], ['물떼기', 94.2]], weak: 1 },
  { id: 'greenpot', lit: 1, name: '풋거름 종류와 감자 수량', crop: 'potato', unit: 'kg/10a', T: [['무처리', 2007], ['호밀', 3242], ['헤어리베치', 3369], ['수단그라스', 2337]], out: [['장소', '더뎅이병이 심한 감자밭'], ['더뎅이병', '발병도 무처리 37.8%, 풋거름 뒤 23.5~29.7%'], ['통계 판정', '호밀·헤어리베치만 무처리보다 증가'], ['수량 기준', '더뎅이병이 거의 없는 상품 감자']] },
  { id: 'strawpep', lit: 1, name: '볏짚 퇴비와 고추 수량', crop: 'pepper', unit: 'kg/10a', T: [['관행', 247.6], ['퇴비 1.5톤', 253.2], ['퇴비 3톤', 285.6]], out: [['장소', '고추 역병이 잦은 밭'], ['역병 발생률', '관행 37.3%, 퇴비 1.5톤 43.0%, 퇴비 3톤 15.6%'], ['통계 판정', '퇴비 3톤만 수량 증가, 역병 감소'], ['퇴비', '잘 썩은 볏짚 퇴비, 10a 기준']] },
  { id: 'bonebean', lit: 1, name: '골분 시용량과 콩 수량', crop: 'bean', unit: 'kg/10a', T: [['무처리', 196], ['기준의 절반', 221], ['기준량', 235], ['기준의 1.5배', 240]], out: [['장소', '풋거름을 섞어 심은 콩밭'], ['품종', '풍산나물콩'], ['기준량', '토양검정으로 정한 인산 시비량']] },
  { id: 'blank', name: '동일 처리 두 밭의 비교', crop: 'bean', T: [['가 밭', 100], ['나 밭', 100]], blank: 1 }
]
export const rng = seed => { let r = (seed % 2147483646) + 1; const u = () => (r = r * 16807 % 2147483647) / 2147483647; u.norm = () => Math.sqrt(-2 * Math.log(u())) * Math.cos(6.283185307 * u()); return u }
const shuffle = (a, u) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(u() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a }
const SIZE = { 10: [1, 1], 20: [2, 1], 40: [2, 2] }
export const maxReps = size => Math.min(6, Math.floor((N + 1) / (SIZE[size][1] + 1)))
// 시험구 자리. 블록 하나 = 한 줄. way 'row'는 블록이 가로로, 'col'은 세로로 놓인다
export function plots({ nt, reps, size, way }) {
  const [w, h] = SIZE[size], W = nt * (w + 1) - 1, H = reps * (h + 1) - 1, a0 = Math.floor((N - W) / 2), b0 = Math.floor((N - H) / 2), out = []
  for (let b = 0; b < reps; b++) for (let p = 0; p < nt; p++) { const cells = []; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const u = a0 + p * (w + 1) + x, v = b0 + b * (h + 1) + y; cells.push(way === 'col' ? [v, u] : [u, v]) } out.push({ block: b, pos: p, cells, x: cells.reduce((s, c) => s + c[0], 0) / cells.length, y: cells.reduce((s, c) => s + c[1], 0) / cells.length }) }
  return out
}
// 처리 나누기. rcbd: 블록마다 모든 처리 한 번씩, crd: 밭 전체에서 제비뽑기, group: 처리끼리 모아 심기
export function assign({ nt, reps, plan }, u) { const all = Array.from({ length: nt }, (_, k) => k); if (plan === 'rcbd') return Array.from({ length: reps }, () => shuffle([...all], u)).flat(); const a = all.flatMap(k => Array(reps).fill(k)); return plan === 'crd' ? shuffle(a, u) : a }
export const fert = (field, x, y) => field.dir === 'none' ? 0 : ASSUME.slope * field.sign * ((field.dir === 'x' ? x : y) / (N - 1) - 0.5) // -0.3~+0.3
export function grow(d, field, P, A, u) { const sd = ASSUME.cv * (d.size / 20) ** (-ASSUME.smith / 2); return P.map((p, i) => Math.max(0, d.T[A[i]][1] * (1 + fert(field, p.x, p.y)) * (1 + sd * u.norm()) * (d.crop === 'rice' && !d.trim ? ASSUME.border : 1))) }

/* ---------- 통계 ---------- */
const lg = z => { const c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.001208650973866179, -0.000005395239384953]; let y = z, t = z + 5.5; t -= (z + 0.5) * Math.log(t); let s = 1.000000000190015; for (const k of c) s += k / ++y; return -t + Math.log(2.5066282746310005 * s / z) }
function beta(x, a, b) { // 불완전 베타 비
  if (x <= 0) return 0; if (x >= 1) return 1; if (x > (a + 1) / (a + b + 2)) return 1 - beta(1 - x, b, a)
  let c = 1, d = 1 - (a + b) * x / (a + 1); d = 1 / (Math.abs(d) < 1e-30 ? 1e-30 : d); let h = d
  for (let m = 1; m < 300; m++) { let n = m * (b - m) * x / ((a + 2 * m - 1) * (a + 2 * m)); d = 1 / (1 + n * d); c = 1 + n / c; h *= d * c; n = -(a + m) * (a + b + m) * x / ((a + 2 * m) * (a + 2 * m + 1)); d = 1 / (1 + n * d); c = 1 + n / c; const e = d * c; h *= e; if (Math.abs(e - 1) < 1e-12) break }
  return Math.exp(lg(a + b) - lg(a) - lg(b) + a * Math.log(x) + b * Math.log(1 - x)) * h / a
}
export const pF = (F, a, b) => beta(b / (b + a * F), b / 2, a / 2)
export const t975 = v => { let lo = 0, hi = 700; for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; if (pF(m * m, 1, v) > 0.05) lo = m; else hi = m } return (lo + hi) / 2 }
// 분산분석. 난괴법이면 블록 몫을 따로 뗀다. 반복이 하나면 오차를 잴 수 없다
export function anova(y, A, B, nt, reps, blocked) {
  const n = y.length, G = y.reduce((a, b) => a + b, 0) / n, m = Array(nt).fill(0), bm = Array(reps).fill(0); y.forEach((v, i) => { m[A[i]] += v / reps; bm[B[i]] += v / nt }); const sq = a => a.reduce((s, v) => s + v * v, 0)
  const SS = sq(y.map(v => v - G)), ST = reps * sq(m.map(v => v - G)), SB = blocked ? nt * sq(bm.map(v => v - G)) : 0, SE = Math.max(0, SS - ST - SB), dt = nt - 1, db = blocked ? reps - 1 : 0, de = n - 1 - dt - db, out = { mean: G, m, SS, ST, SB, SE, dt, db, de }
  if (de < 1) return { ...out, F: null, p: null }; const MS = SE / de, F = ST / dt / MS, lsd = t975(de) * Math.sqrt(2 * MS / reps); return { ...out, MS, F, p: pF(F, dt, de), lsd, cv: Math.sqrt(MS) / G * 100, let: letters(m, lsd) }
}
// 최소유의차 안에 있는 처리끼리 같은 글자
export function letters(m, lsd) { const o = m.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0]), out = Array(m.length).fill(''); let last = -1, c = 0; o.forEach(([v], i) => { let j = i; while (j + 1 < o.length && v - o[j + 1][0] < lsd) j++; if (j > last) { for (let k = i; k <= j; k++) out[o[k][1]] += 'abcdefgh'[c]; c++; last = j } }); return out }
export function run(d, field, u, A0) { const P = plots(d), A = A0 || assign(d, u), y = grow(d, field, P, A, u); return { P, A, y, R: anova(y, A, P.map(p => p.block), d.nt, d.reps, d.plan === 'rcbd') } }
// 같은 설계를 여러 번. 매번 제비를 새로 뽑고 날씨·흙의 흔들림도 새로 준다
export function many(d, field, n = 400, seed = 11) { const u = rng(seed), diff = []; let hit = 0; for (let i = 0; i < n; i++) { const { R } = run(d, field, u); if (R.p !== null && R.p < 0.05) hit++; diff.push((R.m[1] / R.m[0] - 1) * 100) } return { rate: hit / n * 100, diff, n } }
export const goodWay = field => field.dir === 'none' ? null : field.dir === 'x' ? 'col' : 'row' // 블록 안이 고르려면 기름진 방향과 엇갈려 놓는다
// 설계 점검. [이름, 됐는지, 설명, 근거]
export function check(d, field) {
  const g = goodWay(field), L = [
    ['3반복 이상', d.reps >= 3, `현재 ${d.reps}반복${d.reps < 2 ? ', 오차 계산 불가' : ''}`, 'std'],
    ['임의배치', d.plan !== 'group' && !d.hand, d.plan === 'group' ? '땅 차이와 처리 차이의 구분 불가' : d.hand ? '손으로 바꾼 자리 있음' : '무작위 추첨 완료', 'cao'],
    ['시험구 20~50㎡', d.size >= 20, `현재 ${d.size}㎡${d.size < 20 ? ', 수량 변동 증가' : ''}`, 'std']]
  if (g) L.push(['비옥도에 맞춘 블록', d.plan === 'rcbd' && d.way === g, d.plan !== 'rcbd' ? '난괴법 적용 필요' : d.way === g ? '블록 안 비옥도 균일' : '블록 안 비옥도 불균일, 방향 변경 필요', 'power'])
  if (d.crop === 'rice') L.push(['가장자리 2줄 제외', !!d.trim, d.trim ? '가운데만 수확' : '벼 수량 8% 과대', 'border'])
  return L
}
