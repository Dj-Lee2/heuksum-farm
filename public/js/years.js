// 여러 해·여러 곳에서 되풀이하는 시험의 자료와 통계. 화면 없이 돈다
import { ASSUME, rng, plots, assign, grow, anova, t975, pF } from './trial.js'
const r2 = v => Math.round(v * 100) / 100
// 양파: 논문의 해 평균·지역 평균·퇴비 평균(t/ha). 곳마다의 값은 이 평균으로 셈한다
export const ONION = { y: { '2012/13': 43.96, '2013/14': 54.17 }, l: { 함양: 52.92, 상주: 45.21 }, b: [45.45, 52.68] }
const onion = () => { const g = (ONION.b[0] + ONION.b[1]) / 2; return Object.entries(ONION.y).flatMap(([y, a]) => Object.entries(ONION.l).map(([l, c]) => ({ n: `${l} ${y}`, v: ONION.b.map(b => r2(a * c / g * b / g)) }))) }
// ans: up 늘어난다 · down 줄어든다 · mix 해마다 다르다. sd: 해마다 달라지는 폭(로그)
export const QUEST3 = [
  { id: 'conflict', name: '풋거름 효과의 해별 차이', crop: 'cabbage', unit: 't/ha', T: ['비료만', '비료+풋거름'], E: [{ n: '2023년', v: [35, 48] }, { n: '2024년', v: [38, 30] }], max: 6, ans: 'mix', next: '다음 해',
    out: [['2023년', '35t에서 48t으로 증가'], ['2024년', '38t에서 30t으로 감소'], ['추정 원인', '2024년 풋거름의 늦은 분해']], note: [['3년째 이후', '가상 자료(두 해의 차이 폭으로 생성)']] },
  { id: 'onion', name: '유기 양파밭의 퇴비 효과', crop: 'garlic', unit: 't/ha', T: ['퇴비 없음', '퇴비 30t'], E: onion(), max: 4, ans: 'up', next: '다음 밭',
    out: [['장소', '함양·상주 유기 양파 농가, 2년'], ['상품 수량', '45.45t에서 52.68t으로 증가'], ['해·지역 영향', '퇴비 효과의 차이 없음']], note: [['밭별 수량', '논문의 해·지역·퇴비 평균으로 계산'], ['화면 작물', '마늘(양파 대체)']] }
]
const L = q => q.E.map(e => Math.log(e.v[1] / e.v[0])), avg = a => a.reduce((s, v) => s + v, 0) / a.length
export const spread = q => { const l = L(q), m = avg(l); return { m, sd: q.ans === 'mix' ? Math.sqrt(l.reduce((s, v) => s + (v - m) ** 2, 0) / (l.length - 1)) : 0 } }
// i번째 해. 논문에 있으면 그 값, 없으면 가상의 해
export function season(q, i, u) { if (q.E[i]) return q.E[i]; const { m, sd } = spread(q), a = avg(q.E.map(e => e.v[0])), d = m + sd * u.norm(); return { n: `가상 ${i + 1}년째`, v: [r2(a), r2(a * Math.exp(d))], made: 1 } }
export const plan3 = (reps, way = 'row') => ({ nt: 2, reps, size: 20, plan: 'rcbd', way, trim: 1 })
// 한 해의 결과: 대조보다 몇 % 많은가와 95% 구간
export function one(y, A, P, reps) { const R = anova(y, A, P.map(p => p.block), 2, reps, true), d = R.m[1] / R.m[0] - 1; return { R, d: d * 100, ci: R.lsd === undefined ? null : R.lsd / R.m[0] * 100, p: R.p } }
// 여러 해를 모은다. 해마다의 차이를 반복으로 삼아 평균과 구간을 구하고, 해에 따라 효과가 달랐는지도 잰다
export function pool(S) {
  const k = S.length, d = S.map(s => s.d), m = avg(d); if (k < 2) return { k, m, ci: null, pTE: null }
  const sd = Math.sqrt(d.reduce((s, v) => s + (v - m) ** 2, 0) / (k - 1)), ci = t975(k - 1) * sd / Math.sqrt(k), use = S.filter(s => s.ci !== null), out = { k, m, sd, ci, pTE: null }
  if (use.length === k) { const r = S.map(s => s.R.de + 1), df = S.reduce((s, x) => s + x.R.de, 0), e = S.reduce((s, x) => s + x.R.de * 2 * x.R.MS / (x.R.de + 1) / x.R.m[0] ** 2 * 1e4, 0) / df; out.pTE = pF(sd * sd / e, k - 1, df); out.r = r } return out
}
export const call = (m, ci) => ci === null || Math.abs(m) <= ci ? '?' : m > 0 ? 'up' : 'down'
// 같은 설계로 k해 시험을 n번. 늘었다·줄었다·모른다의 비율
export function many3(q, reps, k, n = 400, seed = 5) { const u = rng(seed), d = plan3(reps), P = plots(d), f = { dir: 'none', sign: 1 }, { m, sd } = spread(q), c = { up: 0, down: 0, '?': 0 }; for (let i = 0; i < n; i++) { const S = []; for (let j = 0; j < k; j++) { const A = assign(d, u), t = Math.exp(m + sd * u.norm()); S.push(one(grow({ ...d, crop: q.crop, T: [['', 100], ['', 100 * t]] }, f, P, A, u), A, P, reps)) } const z = k === 1 ? S[0] : pool(S); c[call(k === 1 ? z.d : z.m, z.ci)]++ } for (const x in c) c[x] = c[x] / n * 100; return c }
