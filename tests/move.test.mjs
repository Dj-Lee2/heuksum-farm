import test from 'node:test'; import assert from 'node:assert/strict'
import { clean, encode, decode } from '../public/js/move.js'; import { Sim, CROPS } from '../public/js/sim.js'; import { G, MASK } from '../public/js/land.js'; import { LIT } from '../public/js/lit.js'; import { TRIALS } from '../public/js/studies.js'
// 물길, 꽃띠, 작물, 짚이 모두 있는 농장을 몇 해 돌린다
const grown = () => { const s = new Sim(5).start(), B = s.t.map((t, k) => t?.k === 'bed' ? k : -1).filter(k => k >= 0), free = [...MASK].map((m, k) => m === 1 && !s.t[k] ? k : -1).filter(k => k >= 0); s.act('flower', free[0]); s.act('channel', free[1]); for (let d = 0; d < 130; d++) { for (const k of B) { s.act('compost', k); s.act('mulch', k); for (const c of Object.keys(CROPS)) s.act('sow', k, c); s.act('drain', k); s.act('harvest', k) } s.tick() } return s }
const pack = (s, o = {}) => ({ app: 'heuksum', v: 1, isle: JSON.parse(s.save()), lab: {}, exp: {}, pest: {}, ...o })
// 빈 표시(fed: 0)와 적힌 차례는 뜻이 같다
const same = (a, b) => { const f = s => { const o = JSON.parse(s.save()); for (const [, x] of o.t) for (const q of ['fed', 'straw']) if (!x[q]) delete x[q]; return o }; assert.deepEqual(f(a), f(b)) }
test('내보낸 농장이 똑같이 돌아온다', async () => {
  const s = grown(), o = pack(s, { lab: { [TRIALS[0].id]: { pick: TRIALS[0].ans, ok: true } }, exp: { log: [{ id: 'rotcab', plan: 'rcbd', reps: 3, p: 0.03, good: true }], goal: ['rep3'] } }), text = await encode(o); assert.ok(text.startsWith('HS1.')); const back = await decode(text)
  const a = Sim.load(JSON.stringify(o.isle)), b = Sim.load(JSON.stringify(back.isle)); same(b, a); for (let i = 0; i < 60; i++) { a.tick(); b.tick() } same(b, a); assert.deepEqual(back.lab, o.lab); assert.deepEqual(back.exp, o.exp); assert.deepEqual((await decode(JSON.stringify(o))).isle, back.isle)
  console.log('글자 수', text.length, '원래', JSON.stringify(o).length)
})
test('모든 병해충 진단 기록이 옮겨진다', () => { const K = {}; for (const [c, L] of Object.entries(LIT)) for (const p of L.pests || []) K[`${c}:${p.name}`] = 1; assert.ok(Object.keys(K).length >= 20, '진단 ' + Object.keys(K).length); assert.deepEqual(clean(pack(new Sim(3).start(), { pest: K })).pest, K) })
test('엉뚱한 글자는 까닭을 말하고 거절한다', async () => { for (const [s, re] of [['', /내용 없음/], ['안녕', /파일 아님/], ['{}', /파일 아님/], ['HS1.abcd', /누락/], ['[1]', /파일 아님/], ['null', /파일 아님/], ['{"app":"heuksum","v":1}', /농장 자료 없음/], ['x'.repeat(1000001), /크기 초과/]]) await assert.rejects(decode(s), re, s.slice(0, 20)); const t = await encode(pack(grown())); await assert.rejects(decode(t.slice(0, t.length >> 1)), /누락/) })
test('나쁜 값은 들어오지 못한다', () => {
  const X = '<img src=x onerror=alert(1)>', s = grown(), o = pack(s, { lab: { [TRIALS[0].id]: { pick: X, ok: X }, [X]: { pick: 0 } }, exp: { log: [{ id: X }, { id: 'rotcab', plan: X, [X]: 1, reps: 3 }], goal: [X, 'a'] }, pest: { [X]: 1, 'bean:<b>': 1 } }); o.isle.found = [X, 'bee']; o.isle.basket = { rice: 3, [X]: 1 }; o.isle.t.push([-1, { k: 'bed' }], [G * G, {}], [[...MASK].indexOf(0), { k: X }]); o.isle.extra = X
  const c = clean(o); assert.ok(!JSON.stringify(c).includes('<')); assert.deepEqual(c.isle.found, ['bee']); assert.equal(c.isle.basket.rice, 3); Sim.load(JSON.stringify(c.isle)).tick()
  const each = (f, re = /오류/) => { const q = JSON.parse(JSON.stringify(pack(s))); const t = q.isle.t.find(e => e[1].k === 'bed')[1]; f(q.isle, t); assert.throws(() => clean(q), re) }
  each(a => { a.day = X }); each(a => { a.basket.rice = X }); each((a, t) => { t.om = null }); each((a, t) => { t.hist = ['constructor'] }); each((a, t) => { t.crop = { s: '__proto__' } }); each((a, t) => { t.k = 'cow' }); each(a => { a.t = X }, /농장 자료/)
  const big = pack(s); big.isle.compost = 1e9; big.isle.day = 1e99; const d = clean(big).isle; assert.equal(d.compost, 60); assert.equal(d.day, 1e6)
})
