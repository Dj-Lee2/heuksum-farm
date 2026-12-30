// 재배 계산부. 화면 없이 돈다. 수치는 게임용이며 실제 재배 기준이 아니다
import { G, MASK, idx, clamp, smooth } from './land.js'
export const DAYS = 12, SEASONS = ['봄', '여름', '가을', '겨울']
// rate: 하루 자람, sr: 계절별 자람 배수, sow: 심을 수 있는 계절, feed: 다 자랄 때까지 먹는 양분
export const CROPS = {
  rice: { name: '벼', rate: 1 / 21, sr: [0.75, 1, 0.8, 0], sow: [0, 1], feed: 26, need: 24, pest: 0.012, om: 3, fam: 'grass' },
  bean: { name: '콩', rate: 1 / 15, sr: [0.75, 1, 0.75, 0], sow: [0, 1], feed: 8, need: 12, pest: 0.013, om: 5, fam: 'bean' },
  cabbage: { name: '배추', rate: 1 / 10, sr: [0.9, 0.5, 1, 0.15], sow: [0, 1, 2], feed: 40, need: 34, pest: 0.034, om: 1.5, fam: 'cabbage' },
  potato: { name: '감자', rate: 1 / 13, sr: [1, 0.7, 0.6, 0], sow: [0], feed: 26, need: 26, pest: 0.022, om: 2, fam: 'night' },
  pepper: { name: '고추', rate: 1 / 18, sr: [0.7, 1, 0.75, 0], sow: [0, 1], feed: 36, need: 32, pest: 0.026, om: 2, fam: 'night' },
  garlic: { name: '마늘', rate: 1 / 15, sr: [1, 0.6, 0.7, 0.25], sow: [2], feed: 24, need: 26, pest: 0.01, om: 1, fam: 'garlic' },
  rye: { name: '호밀', rate: 1 / 15, sr: [1, 0.5, 0.75, 0.25], sow: [2, 3], feed: 12, need: 12, pest: 0.004, om: 0, fam: 'grass' }
}
// 돌려짓기. hist = 그 자리에 앞서 자란 작물(가까운 것부터 둘). 숫자는 studies.js의 연구에서 왔다
const pre = hist => (hist || []).find(h => h !== 'rye')
export function rotation(hist, s) {
  const a = pre(hist), rye = (hist || [])[0] === 'rye', f = CROPS[s].fam, me = CROPS[s].name; let mark = 0, why = '', id = ''
  if (s !== 'rye' && a && f === 'night' && CROPS[a].fam === 'night') { if (rye && s === 'pepper') { mark = 1; id = 'ryepep'; why = '호밀 앞그루: 역병 발병률 70%에서 30%로 감소' } else { mark = -1; id = 'pepper2y'; why = a === s ? '이어짓기: 토양병 누적 위험' : '같은 가지과: 다른 과 작물로 2년 이상 돌려짓기 권장' } }
  else if (s !== 'rye' && s !== 'rice' && a === s) { mark = -1; id = s === 'cabbage' ? 'rotcab' : 'rotmeta'; why = s === 'cabbage' ? '이어짓기: 감자와 돌려짓기 시 수량 약 24% 증가' : '이어짓기: 돌려짓기 시 수량 평균 16~23% 증가' }
  else if (a === 'bean' && s !== 'rye') { mark = 1; id = 'legume'; why = '콩 앞그루: 다음 작물 수량 평균 20% 증가' }
  else if (s === 'cabbage' && a === 'potato') { mark = 1; id = 'rotcab'; why = '감자 앞그루: 배추 수량 약 24% 증가' }
  else if (s === 'pepper' && a === 'rice') { mark = 1; id = 'ricepep'; why = '벼 앞그루: 고추 수량 15.4% 증가' }
  else if (rye && (s === 'cabbage' || s === 'potato')) { mark = 1; id = 'ryecover'; why = `호밀 앞그루: ${me} 생산량 최대 8% 증가` }
  return { p: mark < 0 ? 1.8 : 1, mark, why, id }
}
// 거둘 때 수확 지수. 100 = 거름 없이 같은 작물을 이어 지은 밭. 효과를 서로 곱하는 것은 게임의 가정이다
export function effects(t) {
  const c = t.crop, s = c.s, a = pre(t.hist), out = [], notes = [], add = (name, m, id) => out.push({ name, m, id })
  if (a && a !== s && s !== 'rye' && !(CROPS[s].fam === 'night' && CROPS[a].fam === 'night')) {
    if (a === 'bean') add('콩 앞그루', c.n0 < 30 ? 1.32 : c.n0 > 60 ? 1.07 : 1.2, 'legume')
    else if (s === 'cabbage' && a === 'potato') add('감자 돌려짓기', 1.24, 'rotcab')
    else if (s === 'pepper' && a === 'rice') add('벼 앞그루', 1.154, 'ricepep')
    else add('돌려짓기', 1.16, 'rotmeta')
  }
  if (t.hist[0] === 'rye' && (s === 'cabbage' || s === 'potato')) add('겨울 호밀', 1.08, 'ryecover')
  if (t.fed) add('퇴비', s === 'cabbage' ? 1.71 : s === 'potato' || s === 'garlic' ? 1.29 : 1.43, 'compost')
  if (t.bio >= 34 && t.om >= 30 && t.nut < 60 && (t.straw || t.hist[0] === 'rye')) add('지렁이', 1.25, 'worm')
  if (s === 'rice' && c.dry) notes.push({ name: '메탄 60.5% 감소', id: 'awd' })
  if (s === 'pepper' && a && CROPS[a].fam === 'night') notes.push({ name: `역병 발병률 ${t.hist[0] === 'rye' ? 30 : 70}%`, id: 'ryepep' })
  if (t.straw) notes.push({ name: '흙 유실 95.9% 감소', id: 'mulch' })
  return { index: Math.round(100 * out.reduce((m, e) => m * e.m, 1)), out, notes }
}
export const CODEX = [
  { id: 'rhizo', name: '뿌리혹박테리아', hint: '콩 재배와 뿌리 활착', text: [['사는 곳', '콩 뿌리의 혹'], ['역할', '공기 속 질소를 콩의 양분으로 전환']] },
  { id: 'bee', name: '꿀벌', hint: '꽃 여섯 자리 이상 개화', text: [['먹이', '꽃가루와 꿀'], ['역할', '꽃가루받이']] },
  { id: 'lady', name: '무당벌레', hint: '꽃띠 근처 작물 재배', text: [['먹이', '진딧물'], ['쉼터', '꽃띠']] },
  { id: 'worm', name: '지렁이', hint: '유기물이 많고 촉촉한 밭 네 칸', text: [['먹이', '낙엽과 짚'], ['역할', '흙 속 통로로 물과 공기 순환']] },
  { id: 'myco', name: '균근균', hint: '토양 생물이 풍부한 밭 세 칸(배추 제외)', text: [['사는 곳', '작물 뿌리(배추 제외)'], ['역할', '먼 곳의 물과 인산 운반']] }
]
export const newBed = (o = {}) => ({ k: 'bed', om: 18, nut: 26, moist: 38, bio: 14, mulch: 0, crop: null, last: '', hist: [], ...o })
const EMPTY = () => ({ rice: 0, bean: 0, cabbage: 0, potato: 0, pepper: 0, garlic: 0 })
const leave = t => { t.last = t.crop.s; t.hist = [t.crop.s, ...t.hist].slice(0, 2); t.crop = null; t.fed = t.straw = 0 }
export class Sim {
  constructor(seed = 7) { this.r = seed; this.t = new Array(G * G).fill(null); this.day = 0; this.compost = 8; this.straw = 6; this.basket = EMPTY(); this.green = 0; this.great = 0; this.found = []; this.rain = 0; this.life = 0; this.log = []; this.ev = []; this.level = new Uint8Array(G * G) }
  rnd() { this.r = (this.r * 16807) % 2147483647; return this.r / 2147483647 }
  get season() { return Math.floor(this.day / DAYS) % 4 }
  get year() { return Math.floor(this.day / DAYS / 4) + 1 }
  cure(s) { for (const t of this.beds()) if (t.crop && t.crop.s === s) t.crop.pest = 0 } // 진단과 방제를 맞히면
  // 재배 일지. q = 몇 번째 계절, sow·got = { 작물: [칸 수, 수확 지수 합] }, soil = 계절이 끝난 때 밭 평균(유기물, 양분, 수분, 생물). 스무 해까지
  get q() { return Math.floor(this.day / DAYS) }
  page(q) { let e = this.log.find(x => x.q === q); if (!e) { this.log.push(e = { q, sow: {}, got: {}, frost: 0, soil: null }); if (this.log.length > 80) this.log.shift() } return e }
  jot(q, kind, c, n, v = 0) { const e = n > 0 ? this.page(q) : this.log.find(x => x.q === q); if (!e) return; const a = e[kind][c] ??= [0, 0]; a[0] += n; a[1] += v; if (a[0] <= 0) delete e[kind][c]; if (!e.soil && !e.frost && !Object.keys(e.sow).length && !Object.keys(e.got).length) this.log.splice(this.log.indexOf(e), 1) }
  soilMean() { const B = this.beds(); return B.length ? ['om', 'nut', 'moist', 'bio'].map(k => Math.round(B.reduce((a, t) => a + t[k], 0) / B.length * 10) / 10) : null }
  emit(type, k, o = {}) { this.ev.push({ type, k, ...o }) }
  beds() { return this.t.filter(t => t && t.k === 'bed') }
  near(k, r, f) { const i = k % G, j = (k - i) / G; let n = 0; for (let b = Math.max(0, j - r); b <= Math.min(G - 1, j + r); b++) for (let a = Math.max(0, i - r); a <= Math.min(G - 1, i + r); a++) { const m = idx(a, b); if (m !== k && f(m)) n++ } return n }
  // 개울·못에 이어진 물길에만 물이 든다. level = 물까지 가까운 정도(3 바로 옆, 0 멀다)
  flow() {
    const q = [], T = this.t; for (const t of T) if (t && t.k === 'channel') t.wet = false
    const nb = k => { const i = k % G, o = []; if (i) o.push(k - 1); if (i < G - 1) o.push(k + 1); if (k >= G) o.push(k - G); if (k < G * G - G) o.push(k + G); return o }
    T.forEach((t, k) => { if (t && t.k === 'channel' && nb(k).some(m => MASK[m] === 2)) { t.wet = true; q.push(k) } })
    while (q.length) for (const m of nb(q.shift())) if (T[m] && T[m].k === 'channel' && !T[m].wet) { T[m].wet = true; q.push(m) }
    this.level.fill(0)
    for (let k = 0; k < G * G; k++) if (MASK[k] === 2 || (T[k] && T[k].wet)) { const i = k % G, j = (k - i) / G; for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) { const d = Math.max(Math.abs(a), Math.abs(b)); if (i + a < 0 || j + b < 0 || i + a >= G || j + b >= G) continue; const m = idx(i + a, j + b), v = d <= 1 ? 3 : d === 2 ? 2 : 1; if (v > this.level[m]) this.level[m] = v } }
  }
  // 이 칸에 손질할 수 있는지: act와 같은 규칙으로 보기만 한다. 되면 '', 안 되면 까닭
  can(tool, k, crop) {
    if (k < 0 || MASK[k] !== 1) return MASK[k] === 2 ? '작업 위치: 개울 밖' : '작업 위치: 농로 안쪽'
    const t = this.t[k], bed = t && t.k === 'bed', c = bed && t.crop, name = t && { bed: '밭', channel: '물길', flower: '꽃띠' }[t.k]
    if (tool === 'till' || tool === 'flower') return t ? `이미 있는 자리: ${name}` : ''
    if (tool === 'channel') return c ? '재배 중인 밭: 물길 설치 불가' : t && !bed ? `이미 있는 자리: ${name}` : ''
    if (tool === 'clear') return t ? '' : '지울 것 없음: 풀밭'
    if (!bed) return '작업 위치: 밭'
    if (tool === 'sow') return c ? `재배 중인 밭: ${CROPS[c.s].name}` : CROPS[crop].sow.includes(this.season) ? '' : `${CROPS[crop].name} 심는 시기: ${CROPS[crop].sow.map(s => SEASONS[s]).join('·')}`
    if (tool === 'compost') return this.compost < 1 ? '퇴비 부족: 보유량 없음' : ''
    if (tool === 'mulch') return t.mulch > 0.6 ? '짚 덮은 밭: 추가 불필요' : this.straw < 1 ? '볏짚 부족: 벼 수확으로 확보' : ''
    if (tool === 'drain') return !c || c.s !== 'rice' ? '물떼기 위치: 벼를 심은 논' : c.dry ? '물떼기 완료: 벼논' : c.g < 0.2 || c.g > 0.85 ? '물떼기 시기: 뿌리내림 이후, 익기 전' : ''
    if (tool === 'harvest') return !c ? '거둘 것 없음: 빈 밭' : c.s === 'rye' ? c.g < 0.4 ? '호밀 베기: 생육 40% 이후' : '' : c.g < 1 ? `${CROPS[c.s].name} 수확: 생육 100% 도달 후` : ''
    return '작업 없음'
  }
  // 손질 하나. 되면 {ok:true}, 안 되면 {why}
  act(tool, k, crop) {
    if (k < 0 || MASK[k] !== 1) return { why: '' }
    const t = this.t[k], bed = t && t.k === 'bed'
    if (tool === 'till') { if (t) return { why: '' }; this.t[k] = newBed({ om: 14 + this.rnd() * 7, nut: 22 + this.rnd() * 8 }); return { ok: 1 } }
    if (tool === 'channel') { if (bed && t.crop) return { why: '재배 중인 밭: 물길 설치 불가' }; if (t && t.k !== 'bed') return { why: '' }; this.t[k] = { k: 'channel', wet: false }; this.flow(); return { ok: 1, wet: this.t[k].wet } }
    if (tool === 'flower') { if (t) return { why: bed ? '꽃띠 위치: 풀밭' : '' }; this.t[k] = { k: 'flower', g: 0 }; return { ok: 1 } }
    if (tool === 'clear') { if (!t) return { why: '' }; this.t[k] = null; this.flow(); return { ok: 1 } }
    if (!bed) return { why: tool === 'look' ? '' : '작업 위치: 밭' }
    if (tool === 'sow') {
      const C = CROPS[crop]; if (t.crop) return { why: '' }
      if (!C.sow.includes(this.season)) return { why: `${C.name} 심는 시기: ${C.sow.map(s => SEASONS[s]).join('·')}` }
      t.crop = { s: crop, g: 0.02, q: 0, n: 0, pest: 0, n0: t.nut }; this.jot(this.q, 'sow', crop, 1); const R = rotation(t.hist, crop); return { ok: 1, rot: R.mark, why: R.mark ? R.why : '', id: R.id }
    }
    if (tool === 'compost') { if (this.compost < 1) return { why: '퇴비 부족: 보유량 없음' }; this.compost--; t.fed = 1; t.om = Math.min(100, t.om + 9 * (1 - t.om / 130)); t.nut = Math.min(100, t.nut + 14); t.bio = Math.min(100, t.bio + 4); return { ok: 1, much: t.nut > 80 } }
    if (tool === 'mulch') { if (t.mulch > 0.6) return { why: '' }; if (this.straw < 1) return { why: '볏짚 부족: 벼 수확으로 확보' }; this.straw--; t.mulch = 1; t.straw = 1; return { ok: 1 } }
    if (tool === 'drain') { const c = t.crop; if (!c || c.s !== 'rice') return { why: '물떼기 위치: 벼를 심은 논' }; if (c.dry) return { why: '' }; if (c.g < 0.2 || c.g > 0.85) return { why: '물떼기 시기: 뿌리내림 이후, 익기 전' }; c.dry = 1; return { ok: 1 } }
    if (tool === 'harvest') {
      const c = t.crop; if (!c) return { why: '' }; const C = CROPS[c.s]
      if (c.s === 'rye') { if (c.g < 0.4) return { why: '호밀 베기: 생육 40% 이후' }; const g = Math.min(1, c.g); t.om = Math.min(100, t.om + 13 * g * (1 - t.om / 130)); t.nut = Math.min(100, t.nut + 14 * g); t.bio = Math.min(100, t.bio + 6); t.mulch = 1; leave(t); this.green++; this.jot(this.q, 'got', 'rye', 1); return { ok: 1, crop: 'rye' } }
      if (c.g < 1) return { why: `${C.name} 수확: 생육 100% 도달 후` }
      const E = effects(t), q = c.n ? c.q / c.n : 0, star = q > 0.8 ? 3 : q > 0.55 ? 2 : 1; this.basket[c.s]++; this.jot(this.q, 'got', c.s, 1, E.index); if (star === 3) this.great++
      t.om = Math.min(100, t.om + C.om); if (c.s === 'bean') t.nut = Math.min(100, t.nut + 8); if (c.s === 'rice') this.straw = Math.min(60, this.straw + 1); this.compost = Math.min(60, this.compost + 0.5); leave(t); return { ok: 1, crop: c.s, star, E }
    }
    return { why: '' }
  }
  // 물을 뗀 논은 젖은 흙만으로도 자란다(메타분석에서 수량 차이가 뚜렷하지 않았다)
  factors(t) { const c = t.crop, C = CROPS[c.s], m = t.moist; return { nut: clamp(t.nut / C.need, 0.35, 1), moist: c.s === 'rice' && c.dry ? 1 : c.s === 'rice' ? 0.25 + 0.75 * smooth(40, 74, m) : clamp(m / 32, 0.25, 1) * (m > 86 ? 0.8 : 1) } }
  tick() {
    const s0 = this.season; this.day++; const s = this.season, T = this.t, temp = [0.7, 1, 0.7, 0.12][s]
    if (s !== s0) { this.page(this.q - 1).soil = this.soilMean(); this.compost = Math.min(60, this.compost + 3); if (s === 3) this.straw = Math.min(60, this.straw + 4); this.emit('season', -1, { s }) }
    this.rain = this.rnd() < [0.24, 0.36, 0.17, 0.3][s] ? 1 : 0
    const bloom = k => T[k] && T[k].k === 'flower' && T[k].g >= 1 && s !== 3; let blooms = 0, frost = 0
    for (let k = 0; k < T.length; k++) {
      const t = T[k]; if (!t) continue
      if (t.k === 'flower') { t.g = s === 3 ? Math.max(0.25, t.g - 0.2) : Math.min(1, t.g + 0.2 * temp + 0.02); if (bloom(k)) blooms++; continue }
      if (t.k !== 'bed') continue
      const lv = this.level[k], want = [0, 52, 66, 90][lv]
      t.moist -= 6.4 * temp * (1 - t.mulch * 0.6) * (1 - t.om / 220); if (this.rain) t.moist += s === 3 ? 6 : 15; if (t.moist > 58 && want < t.moist) t.moist -= (t.moist - 58) * 0.3; if (want > t.moist) t.moist += (want - t.moist) * 0.45; t.moist = clamp(t.moist, 0, 100)
      t.nut += t.om * 0.042 * temp * (0.45 + t.bio / 100); t.om -= t.om * 0.0042 * temp
      if (t.mulch > 0) { const d = Math.min(t.mulch, 0.075 * (temp + 0.15)); t.mulch -= d; t.om += d * 7 * (1 - t.om / 130) }
      if (!t.crop && t.mulch < 0.1) { if (this.rain) { t.nut -= 2.2; t.om -= 0.22 } if (s === 3) t.nut -= 0.4 }
      const c = t.crop
      if (c) {
        const C = CROPS[c.s]
        if (s === 3 && C.sr[3] === 0) { t.om += 2 + 2 * Math.min(1, c.g); leave(t); t.mulch = Math.max(t.mulch, 0.35); frost++; this.emit('frost', k) } else {
          const f = this.factors(t), lim = Math.min(f.nut, f.moist), R = rotation(t.hist, c.s), cold = c.s === 'garlic' && s === 3 && t.mulch < 0.1 ? 0.3 : 1, d = C.rate * C.sr[s] * lim * cold * (1 - 0.6 * c.pest), was = c.g
          if (c.g < 1) { c.g = Math.min(1, c.g + d); t.nut -= C.feed * d; c.q += lim * (1 - c.pest); c.n++; if (c.s === 'bean' && c.g > 0.35 && t.bio > 22) t.nut += 0.9 * temp; if (was < 1 && c.g >= 1) this.emit('ripe', k) }
          const fl = Math.min(4, this.near(k, 3, bloom)), nb = this.near(k, 1, m => T[m] && T[m].k === 'bed' && T[m].crop && T[m].crop.s === c.s)
          c.pest = clamp(c.pest + C.pest * [0.8, 1.3, 1, 0][s] * R.p * (t.nut > 80 ? 1.8 : 1) * (nb >= 6 ? 1.4 : 1) - fl * 0.014 - t.bio * 0.00012)
        }
      }
      if (t.nut > 55) t.nut -= (t.nut - 55) * 0.09
      t.nut = clamp(t.nut, 0, 100); t.om = clamp(t.om, 0, 100)
      const goal = clamp(t.om * 0.95 + (t.moist > 34 ? 10 : -8) + t.mulch * 13 + (t.crop ? 9 : -5) + (t.last && t.crop && t.last !== t.crop.s ? 5 : 0) - (t.nut > 82 ? 14 : 0), 4, 100)
      t.bio += (goal - t.bio) * 0.075 * (temp + 0.15)
    }
    if (frost) this.page(this.q).frost += frost; if (frost) this.emit('frosted', -1, { n: frost })
    const B = this.beds(), n = f => B.filter(f).length; this.life = B.length ? B.reduce((a, t) => a + t.bio, 0) / B.length : 0
    const has = { rhizo: () => n(t => t.crop && t.crop.s === 'bean' && t.crop.g > 0.45 && t.bio > 20) >= 1, bee: () => blooms >= 6, lady: () => T.some((t, k) => t && t.k === 'bed' && t.crop && t.crop.g > 0.3 && this.near(k, 3, bloom) >= 3), worm: () => n(t => t.om >= 30 && t.bio >= 34 && t.moist >= 35) >= 4, myco: () => n(t => t.crop && t.crop.s !== 'cabbage' && t.crop.g > 0.35 && t.bio >= 54 && t.om >= 42) >= 3 }
    for (const c of CODEX) if (!this.found.includes(c.id) && has[c.id]()) { this.found.push(c.id); this.emit('found', -1, { id: c.id }) }
  }
  start() { // 처음 농장: 오래 묵어 지친 밭 12칸과 물길
    for (let j = 10; j < 13; j++) for (let i = 8; i < 12; i++) if (MASK[idx(i, j)] === 1) this.t[idx(i, j)] = newBed({ om: 13 + this.rnd() * 8, nut: 24 + this.rnd() * 10, bio: 10 + this.rnd() * 6 })
    this.flow(); return this
  }
  save() { const { r, t, day, compost, straw, basket, green, great, found, life } = this; return JSON.stringify({ v: 1, r, day, compost, straw, basket, green, great, found, life, log: this.log, t: t.map((x, k) => x ? [k, x] : 0).filter(Boolean) }) }
  static load(str) { const o = JSON.parse(str); if (o.v !== 1 || !Array.isArray(o.t)) throw new Error('저장 형식 불일치'); const s = new Sim(o.r); for (const k of ['day', 'compost', 'straw', 'basket', 'green', 'great', 'found', 'life']) s[k] = o[k]; for (const [k, x] of o.t) if (MASK[k] === 1) { if (x.k === 'bed' && !x.hist) x.hist = x.last ? [x.last] : []; s.t[k] = x } s.log = Array.isArray(o.log) ? o.log : []; s.basket = { ...EMPTY(), ...o.basket }; s.flow(); return s }
}
