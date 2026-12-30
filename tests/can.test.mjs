import test from 'node:test'; import assert from 'node:assert/strict'
import { Sim, CROPS } from '../public/js/sim.js'
import { G, MASK } from '../public/js/land.js'
// 화면에 보이는 '할 수 있는 칸'이 실제 손질과 어긋나면 안 된다
test('can은 act가 되는 칸과 늘 같다', () => {
  const T = ['till', 'channel', 'flower', 'clear', 'sow', 'compost', 'mulch', 'drain', 'harvest'], C = Object.keys(CROPS), seen = {}
  let r = 7; const R = n => (r = r * 16807 % 2147483647) % n
  for (let run = 0; run < 6; run++) {
    const s = new Sim(run + 1).start(), K = []; for (let k = 0; k < G * G; k++) if (MASK[k] === 1) K.push(k); const near = K.slice(200, 260)
    for (let i = 0; i < 5000; i++) {
      if (i % 40 === 0) s.tick(); if (i % 900 === 0) { s.compost += 5; s.straw += 3 }
      const tool = T[R(T.length)], crop = C[R(C.length)], k = i % 50 ? near[R(near.length)] : R(G * G), why = s.can(tool, k, crop), ok = !!s.act(tool, k, crop).ok
      assert.equal(!why, ok, `${tool} ${crop} ${k}: ${why}`); if (ok) seen[tool] = 1; else assert.match(why, /^[^:]+(: .+)?$/)
    }
  }
  assert.deepEqual(Object.keys(seen).sort(), [...T].sort())
})
test('can은 아무것도 바꾸지 않는다', () => { const s = new Sim(3).start(), a = s.save(); for (let k = 0; k < G * G; k++) for (const t of ['till', 'channel', 'clear', 'sow', 'compost', 'mulch', 'harvest']) s.can(t, k, 'bean'); assert.equal(s.save(), a) })
