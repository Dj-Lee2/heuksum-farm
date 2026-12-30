import test from 'node:test'; import assert from 'node:assert/strict'
import { todos, best, ripens, left } from '../public/js/todo.js'; import { Sim, CROPS, newBed, DAYS } from '../public/js/sim.js'; import { MASK } from '../public/js/land.js'
const land = [...MASK].map((m, i) => m === 1 ? i : -1).filter(i => i >= 0), crop = (s, g, o = {}) => ({ s, g, q: 1, n: 1, pest: 0, n0: 40, ...o })
// 촉촉하고 기름진 밭 여러 칸만 있는 농장
const isle = (day, B, o = {}) => { const s = new Sim(3); s.day = day; Object.assign(s, o); B.forEach((b, i) => { s.t[land[i]] = newBed({ om: 40, nut: 50, moist: 50, bio: 30, mulch: 0.5, ...b }) }); s.flow(); return s }, ids = s => todos(s).map(t => t.id), get = (s, id) => todos(s).find(t => t.id === id)
test('손이 필요한 밭을 바르게 고른다', () => {
  assert.deepEqual(ids(isle(0, [{ crop: crop('bean', 0.4) }])), []); assert.deepEqual(ids(isle(0, [])), [])
  let t = get(isle(27, [{ crop: crop('cabbage', 1) }, { crop: crop('bean', 1) }, { crop: crop('cabbage', 1) }]), 'ripe'); assert.equal(t.text, '다 자란 배추 2칸, 콩 1칸, 겨울까지 9일'); assert.equal(t.cells.length, 3)
  assert.deepEqual(ids(isle(12, [{ crop: crop('pepper', 0.5, { pest: 0.5 }) }])), ['pest']); assert.deepEqual(ids(isle(12, [{ moist: 40, crop: crop('rice', 0.1) }])), ['paddy']); assert.deepEqual(ids(isle(12, [{ moist: 80, crop: crop('rice', 0.5) }])), ['drain']); assert.deepEqual(ids(isle(12, [{ moist: 80, crop: crop('rice', 0.5, { dry: 1 }) }])), [])
  assert.deepEqual(ids(isle(36, [{ mulch: 0, crop: crop('garlic', 0.3) }])), ['cold']); assert.deepEqual(ids(isle(12, [{ nut: 5, crop: crop('cabbage', 0.3) }])), ['feed']); assert.deepEqual(ids(isle(12, [{ nut: 5, crop: crop('cabbage', 0.3) }], { compost: 0 })), []); assert.deepEqual(ids(isle(0, [{ crop: crop('rye', 0.5) }])), ['cut']); assert.deepEqual(ids(isle(24, [{ crop: crop('rye', 0.5) }])), [])
  t = get(isle(12, [{ moist: 10, crop: crop('bean', 0.3) }]), 'dry'); assert.deepEqual(t.go, ['care', 'mulch']); assert.deepEqual(get(isle(12, [{ moist: 10, crop: crop('bean', 0.3) }], { straw: 0 }), 'dry').go, ['land', 'channel'])
})
test('추천 작물: 돌려짓기 덕을 보고, 심을 수 있고, 겨울 전에 자란다', () => {
  let s = isle(0, [{ hist: ['potato'] }, { hist: ['potato'] }]); let t = get(s, 'sow'); assert.equal(t.go[1], 'cabbage'); assert.match(t.text, /빈 밭 2칸, 감자 앞그루 2칸/)
  s = isle(0, [{ hist: ['pepper'] }]); assert.ok(!['pepper', 'potato'].includes(best(s, [land[0]]).c)); s = isle(38, [{}]); assert.equal(best(s, [land[0]]).c, 'rye'); assert.ok(ripens(isle(0, []), 'rice') && !ripens(isle(22, []), 'rice') && ripens(isle(30, []), 'garlic'))
  for (let d = 0; d < 48; d++) for (const h of [[], ['cabbage'], ['bean'], ['potato', 'rye'], ['pepper']]) { const s = isle(d, [{ hist: h }]), b = best(s, [land[0]]); if (!b) continue; assert.notEqual(b.c, 'rice', '물 없는 밭에 벼'); assert.ok(s.act('sow', land[0], b.c).ok, d + b.c); assert.ok(ripens(isle(d, []), b.c)) }
})
test('할 일대로만 해도 농장이 좋아지고, 고른 손질은 모두 된다', () => {
  const s = new Sim(6).start(), life0 = s.soilMean()[3]; let n = 0; for (let d = 0; d < 48 * 3; d++) { for (let g = 0; g < 4; g++) for (const t of todos(s)) { if (t.go[0] === 'ask') { s.cure(s.t[t.cells[0]].crop.s); continue } if (t.go[1] === 'channel') continue; for (const k of t.cells) { const r = s.act(t.go[0] === 'harvest' ? 'harvest' : t.go[0] === 'sow' ? 'sow' : t.go[1], k, t.go[1]); if (r.ok) n++; else assert.match(r.why, /부족/, t.id + r.why) } } s.tick() }
  assert.ok(n > 60, String(n)); assert.ok(Object.values(s.basket).reduce((a, b) => a + b) > 40); assert.ok(s.soilMean()[3] > life0 + 20); assert.ok(left(s) === DAYS); console.log('손질', n, '수확', JSON.stringify(s.basket), '생물', life0, '→', s.soilMean()[3])
})
