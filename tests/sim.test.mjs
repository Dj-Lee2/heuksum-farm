import test from 'node:test'; import assert from 'node:assert/strict'
import { Sim, CROPS, DAYS, rotation, effects, newBed } from '../public/js/sim.js'; import { MASK, G, idx } from '../public/js/land.js'
const beds = s => s.t.map((t, k) => t && t.k === 'bed' ? k : -1).filter(k => k >= 0)
const avg = (s, f) => beds(s).reduce((a, k) => a + s.t[k][f], 0) / beds(s).length
export function play(style, years, seed = 7) {
  const s = new Sim(seed).start(), B = beds(s), log = [], got = { 1: 0, 2: 0, 3: 0 }; let when = {}
  if (style === 'care') { const free = MASK.reduce((a, m, k) => (m === 1 && !s.t[k] && B.some(b => Math.max(Math.abs(b % G - k % G), Math.abs(Math.floor(b / G) - Math.floor(k / G))) === 1) ? [...a, k] : a), []); free.slice(0, 8).forEach(k => s.act('flower', k)) }
  for (let d = 0; d < years * 4 * DAYS; d++) {
    const se = s.season
    B.forEach((k, n) => {
      const t = s.t[k]; const h = t.crop && s.act('harvest', k).ok
      if (style === 'care') {
        if (t.crop && t.crop.s === 'rye' && !(se === 0 && d % DAYS > 4)) return
        if (!t.crop && t.nut < 45 && s.compost >= 1) s.act('compost', k)
        if (!t.crop) { const y = s.year; const c = se === 0 || se === 1 ? ['bean', 'cabbage', 'bean'][(n + y) % 3] : se === 2 && d % DAYS < 4 ? (n + y) % 2 ? 'rye' : 'cabbage' : 'rye'; s.act('sow', k, c) }
        if (t.mulch < 0.2 && s.straw >= 1 && se < 2) s.act('mulch', k)
      } else if (!t.crop) s.act('sow', k, 'cabbage')
    })
    const b0 = { ...s.basket }; s.tick(); for (const f of s.found) when[f] ??= s.day
    if (s.day % DAYS === 0) log.push([s.day / DAYS, +avg(s, 'om').toFixed(0), +avg(s, 'nut').toFixed(0), +avg(s, 'bio').toFixed(0), +avg(s, 'moist').toFixed(0), JSON.stringify(s.basket)].join(' '))
  }
  return { s, log, when }
}
test('돌본 흙은 살아나고, 배추만 이어 심은 흙은 지친다', () => { const a = play('care', 3).s, b = play('mono', 3).s; assert.ok(avg(a, 'om') > avg(b, 'om') + 12, `${avg(a, 'om')} ${avg(b, 'om')}`); assert.ok(avg(a, 'bio') > avg(b, 'bio') + 15) })
test('돌보면 3년 안에 도감 다섯이 다 나온다', () => { for (const sd of [3, 7, 99]) assert.equal(play('care', 3, sd).s.found.length, 5, JSON.stringify(play('care', 3, sd).when)) })
test('물길은 개울에 이어져야 물이 든다', () => { const s = new Sim(1); let k = -1; for (let i = 0; i < G * G - G; i++) if (MASK[i] === 2 && MASK[i + G] === 1 && MASK[i + 2 * G] === 1) { k = i + G; break } s.act('channel', k + G); assert.equal(s.t[k + G].wet, false); s.act('channel', k); assert.equal(s.t[k + G].wet, true); s.act('clear', k); assert.equal(s.t[k + G].wet, false) })
test('물가의 벼는 봄에 심어 가을 안에 익고, 마른 밭의 벼는 더디다', () => { const run = wet => { const s = new Sim(5), k = MASK.findIndex((m, q) => m === 1 && MASK[q - G] === 2); s.act('till', k); s.act('compost', k); if (!wet) s.level.fill(0); else s.flow(); s.act('sow', k, 'rice'); let d = 0; while (d < 35 && s.t[k].crop && s.t[k].crop.g < 1) { s.tick(); d++ } return s.t[k].crop?.g ?? 0 }; assert.equal(run(true), 1, String(run(true))); assert.ok(run(false) < 1) })
test('철이 아니면 심지 못하고, 겨울에 남은 콩은 흙으로 돌아간다', () => { const s = new Sim(2).start(), k = beds(s)[0]; assert.ok(s.act('sow', k, 'rye').why); assert.ok(s.act('sow', k, 'bean').ok); const om = s.t[k].om; while (s.season !== 3) s.tick(); assert.equal(s.t[k].crop, null); assert.ok(s.t[k].om > om - 3) })
test('꽃띠는 벌레 피해를 줄인다', () => { const run = f => { const s = new Sim(4).start(), k = beds(s)[5]; if (f) for (let m = 0; m < G * G; m++) if (MASK[m] === 1 && !s.t[m] && Math.abs(m % G - k % G) <= 3 && Math.abs(Math.floor(m / G) - Math.floor(k / G)) <= 3) s.act('flower', m); s.act('sow', k, 'cabbage'); let p = 0; for (let i = 0; i < 14; i++) { s.tick(); p = Math.max(p, s.t[k].crop.pest) } return p }; assert.ok(run(1) < run(0) * 0.7) })
// 같은 조건의 밭에서 앞 작물만 바꿔 자람과 벌레를 견준다
const grow = (s, hist, days, day0 = 0) => { const m = new Sim(9), k = MASK.findIndex((v, q) => v === 1 && q > 14 * G + 10); m.day = day0; m.t[k] = newBed({ om: 40, nut: 50, bio: 40, moist: 55, mulch: 1, hist }); assert.ok(m.act('sow', k, s).ok, s); let p = 0; for (let i = 0; i < days; i++) { m.tick(); if (!m.t[k].crop) break; p = Math.max(p, m.t[k].crop.pest) } return { g: m.t[k].crop?.g ?? 0, p } }
const E = (s, hist, o = {}) => effects({ ...newBed({ nut: 45, hist, ...o }), crop: { s, g: 1, n0: o.n0 ?? 45 } })
test('수확 지수는 연구 수치를 그대로 쓴다', () => {
  assert.equal(E('cabbage', ['cabbage']).index, 100); assert.equal(E('cabbage', ['potato']).index, 124); assert.equal(E('pepper', ['rice']).index, 115); assert.equal(E('rice', ['bean']).index, 120)
  assert.equal(E('rice', ['bean'], { n0: 20 }).index, 132); assert.equal(E('rice', ['bean'], { n0: 70 }).index, 107); assert.equal(E('cabbage', [], { fed: 1 }).index, 171); assert.equal(E('garlic', [], { fed: 1 }).index, 129); assert.equal(E('potato', ['rye']).index, 108)
})
test('감자와 고추를 번갈아 심는 것은 돌려짓기로 치지 않는다', () => { assert.equal(E('pepper', ['potato']).index, 100); assert.equal(rotation(['potato'], 'pepper').mark, -1); assert.equal(rotation(['rye', 'potato'], 'pepper').mark, 1); assert.match(E('pepper', ['rye', 'pepper']).notes[0].name, /30%/); assert.equal(rotation(['rice'], 'rice').mark, 0) })
test('물을 뗀 논은 메탄 기록이 남고 수량은 그대로다', () => { const s = new Sim(5), k = MASK.findIndex((m, q) => m === 1 && MASK[q - G] === 2); s.flow(); s.act('till', k); s.act('sow', k, 'rice'); assert.ok(s.act('drain', k).why); s.t[k].crop.g = 0.4; assert.ok(s.act('drain', k).ok); s.t[k].crop.g = 1; const r = s.act('harvest', k); assert.equal(r.E.index, 100); assert.match(r.E.notes[0].name, /메탄/) })
test('마늘은 가을에 심어 겨울을 나고 이듬해 여름 안에 익는다. 짚이 없으면 더디다', () => { const run = u => { const m = new Sim(3), k = MASK.findIndex((v, q) => v === 1 && q > 14 * G + 10); m.day = 24; m.t[k] = newBed({ om: 40, nut: 45, bio: 40 }); assert.ok(m.act('sow', k, 'garlic').ok); let d = 0; while (d < 34 && m.t[k].crop.g < 1) { if (u) m.t[k].mulch = 1; m.tick(); d++ } return d }; const a = run(1), b = run(0); assert.ok(a < 30, String(a)); assert.ok(b > a, `${a} ${b}`) })
test('감자는 봄에 심어 여름에, 고추는 가을 안에 익는다', () => { assert.equal(grow('potato', [], 23).g, 1); assert.equal(grow('pepper', [], 34).g, 1) })
test('예전 저장도 열린다', () => { const s = new Sim(7).start(), o = JSON.parse(s.save()); o.basket = { rice: 2, bean: 1, cabbage: 0 }; for (const [, x] of o.t) { delete x.hist; x.last = 'cabbage' } const n = Sim.load(JSON.stringify(o)); assert.equal(n.basket.rice, 2); assert.equal(n.basket.garlic, 0); assert.deepEqual(n.beds()[0].hist, ['cabbage']); n.tick() })
test('저장하고 불러오면 그대로 이어진다', () => { const a = play('care', 1).s, b = Sim.load(a.save()); for (let i = 0; i < 20; i++) { a.tick(); b.tick() } assert.equal(a.save(), b.save()) })
test('모든 값은 0~100 안에 있다', () => { for (const st of ['care', 'mono']) for (const t of play(st, 5).s.beds()) for (const f of ['om', 'nut', 'moist', 'bio']) assert.ok(t[f] >= 0 && t[f] <= 100 && Number.isFinite(t[f])) })
if (process.env.LOG) for (const st of ['care', 'mono']) { const r = play(st, 4); console.log(st, '\n' + r.log.join('\n'), JSON.stringify(r.when), r.s.great) }
