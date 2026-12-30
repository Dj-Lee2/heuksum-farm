import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'
import { src, need } from './src.mjs'
import { CITE, TRIALS, READS, METHODS } from '../public/js/studies.js'
const SRC = src('sources.json'), flat = s => s.replace(/[’‘]/g, "'").replace(/\s+/g, '')
for (const s of [...TRIALS, ...READS, ...METHODS]) test(`${s.name}: 인용문과 수치가 원문에 있다`, need(SRC), () => {
  const c = CITE[s.id], T = flat(SRC[s.id].text); assert.ok(c && /^https:/.test(c.url)); for (const q of [s.quote, s.quote2].filter(Boolean)) assert.ok(T.includes(flat(q)), '인용문이 원문과 다름: ' + q)
  for (const [n, v, src] of s.bars || []) { if (src) { assert.ok(T.includes(flat(src)), `${n} ${src} 원문에 없음`); const x = parseFloat(src.match(/[\d.]+/)[0]); assert.ok([x, 100 + x, 100 - x].some(y => Math.abs(y - v) < 0.01), `${n}: 막대 ${v}, 원문 ${src}`) } else assert.equal(v, 100) }
  if (SRC[s.id].year) assert.ok(Math.abs(SRC[s.id].year - c.y) <= 1, `${c.y} ${SRC[s.id].year}`); if (s.pick) { assert.equal(s.pick.length, 3); assert.ok(s.pick[s.ans]) }
})
test('게임이 쓰는 근거 이름은 모두 자료에 있다', () => { const sim = readFileSync(new URL('../public/js/sim.js', import.meta.url), 'utf8'); for (const m of sim.matchAll(/id = '(\w+)'|, '(\w+)'\)\n|id: '(\w+)' }\)/g)) { const k = m[1] || m[2] || m[3]; assert.ok(CITE[k], k) } })
