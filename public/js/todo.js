// 계절 할 일: 지금 밭에서 손이 필요한 것을 고른다. 기준값은 흙 카드의 한 줄 진단(main.js say)과 같다
import { CROPS, SEASONS, DAYS, rotation } from './sim.js'
import { pts } from './copy.js'
export const left = sim => DAYS - sim.day % DAYS
const tally = (sim, K) => { const m = {}; for (const k of K) { const s = sim.t[k].crop.s; m[s] = (m[s] || 0) + 1 } return Object.entries(m).sort((a, b) => b[1] - a[1]).map(([s, n]) => `${CROPS[s].name} ${n}칸`).join(', ') }
// 지금 심어 겨울 전에 다 자라는가(흙과 물이 넉넉할 때). 겨울을 나는 작물은 언제나 그렇다
export function ripens(sim, c) { const C = CROPS[c]; if (C.sr[3]) return true; let g = 0; for (let d = sim.day; Math.floor(d / DAYS) % 4 !== 3; d++) g += C.rate * C.sr[Math.floor(d / DAYS) % 4]; return g >= 1.1 }
// 빈 밭에 어울리는 작물: 앞그루 덕을 보는 칸이 많고 병 위험 칸이 적은 순서
export function best(sim, K) { const L = Object.keys(CROPS).filter(c => CROPS[c].sow.includes(sim.season) && ripens(sim, c)).map(c => { const F = c === 'rice' ? K.filter(k => sim.level[k] === 3) : K, m = F.map(k => rotation(sim.t[k].hist, c)); return { c, n: F.length, good: m.filter(r => r.mark > 0).length, bad: m.filter(r => r.mark < 0).length, why: m.find(r => r.mark > 0)?.why || '' } }).filter(x => x.n > x.bad); return L.sort((a, b) => (b.good - b.bad) - (a.good - a.bad) || (a.c === 'rye') - (b.c === 'rye') || b.n - a.n)[0] || null }
export function todos(sim) {
  const S = sim.season, by = f => { const K = []; sim.t.forEach((t, k) => { if (t && t.k === 'bed' && f(t, t.crop)) K.push(k) }); return K }, L = [], add = (id, name, K, text, go) => { if (K.length) L.push({ id, name, cells: K, text: text(K), go }) }, until = S === 2 ? `, 겨울까지 ${left(sim)}일` : ''
  add('ripe', '거두기', by((t, c) => c && c.s !== 'rye' && c.g >= 1), K => `다 자란 ${tally(sim, K)}${until}`, ['harvest'])
  add('pest', '병해충 진단', by((t, c) => c && c.pest > 0.35 && c.s !== 'rye'), K => `피해 증가: ${tally(sim, K)}`, ['ask'])
  add('paddy', '논물 대기', by((t, c) => c && c.s === 'rice' && !c.dry && c.g < 1 && t.moist < 55), K => `물 부족한 벼 ${K.length}칸, 물길 연결`, ['land', 'channel'])
  if (sim.straw >= 1) add('cold', '마늘 보온', by((t, c) => c && c.s === 'garlic' && S >= 2 && t.mulch < 0.1), K => `짚 없는 마늘밭 ${K.length}칸`, ['care', 'mulch'])
  add('dry', sim.straw >= 1 ? '짚 덮기' : '물길 잇기', by((t, c) => t.moist < 26 && t.mulch <= 0.6 && !(c && (c.s === 'rice' || (c.s === 'garlic' && S >= 2 && t.mulch < 0.1)))), K => `마른 밭 ${K.length}칸`, sim.straw >= 1 ? ['care', 'mulch'] : ['land', 'channel'])
  if (sim.compost >= 1) add('feed', '퇴비 주기', by((t, c) => c && c.g < 1 && t.nut < CROPS[c.s].need * 0.6), K => `양분 부족: ${tally(sim, K)}`, ['care', 'compost'])
  add('drain', '물떼기', by((t, c) => c && c.s === 'rice' && !c.dry && c.g >= 0.2 && c.g <= 0.85 && t.moist > 60), K => `벼 ${K.length}칸, 메탄 60.5% 감소`, ['care', 'drain'])
  add('cut', '호밀 베기', by((t, c) => c && c.s === 'rye' && (c.g >= 1 || (S === 0 && c.g >= 0.4))), K => `풋거름용 호밀 ${K.length}칸`, ['harvest'])
  const E = by((t, c) => !c), B = E.length ? best(sim, E) : null; if (B) add('sow', `${CROPS[B.c].name} 심기`, E, K => `빈 밭 ${K.length}칸${B.good ? `, ${B.why.split(':')[0]} ${B.good}칸` : ''}`, ['sow', B.c])
  return L
}
export function makeTodo(X) { // X: { $, open, close, sim(), go(할 일) }
  return { open() {
    const sim = X.sim(), L = todos(sim), S = sim.season, can = Object.keys(CROPS).filter(c => CROPS[c].sow.includes(S)).map(c => CROPS[c].name).join('·')
    X.open(`<h2>${SEASONS[S]} 할 일</h2>${pts([['남은 날', `${SEASONS[(S + 1) % 4]}까지 ${left(sim)}일`], ['심는 작물', can]])}${L.length ? `<ul class="lst todo">${L.map((t, i) => `<li><button data-n="${i}"><b>${t.name}</b><span>${t.text}</span></button></li>`).join('')}</ul>` : `<h3>밭 상태</h3>${pts([['할 일', sim.beds().length ? '없음, 생육 중' : '밭 만들기']])}`}`)
    // 진단은 같은 창에서 이어진다
    X.$('#dBody').onclick = e => { const b = e.target.closest('[data-n]'); if (b) { const t = L[+b.dataset.n]; if (t.go[0] !== 'ask') X.close(); X.go(t) } }
  } }
}
