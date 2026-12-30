import test from 'node:test'; import assert from 'node:assert/strict'
import { route, free, clear, slide, onBridge, EDGE } from '../public/js/walk.js'
import { MASK, G, cx, BRIDGE, HOUSE, streamDist } from '../public/js/land.js'
const walk = (a, b) => { let [x, z] = a; for (const [u, v] of route(...a, ...b)) { assert.ok(clear(x, z, u, v), `${x},${z} → ${u},${v}`); [x, z] = [u, v] } return [x, z] }
test('트인 곳은 곧장 간다', () => assert.deepEqual(route(0, 3, 5, 8), [[5, 8]]))
test('개울 건너편은 다리로 돌아간다', () => { const R = route(-2, 0, -2, -9); assert.ok(R.length > 1); assert.deepEqual(walk([-2, 0], [-2, -9]), [-2, -9]); let x = -2, z = 0, on = 0; for (const [u, v] of R) { for (let i = 0; i <= 80; i++) { const p = x + (u - x) * i / 80, q = z + (v - z) * i / 80; if (streamDist(p, q) < 0) { on++; assert.ok(onBridge(p, q)) } } [x, z] = [u, v] } assert.ok(on > 0) })
test('쓸 수 있는 밭은 모두 걸어갈 수 있다', () => { let n = 0; for (let k = 0; k < G * G; k += 3) if (MASK[k] === 1) { const x = cx(k % G), z = cx(Math.floor(k / G)), [u, v] = walk([-0.5, 2.6], [x, z]); assert.ok(Math.hypot(u - x, v - z) < 0.8, `${x},${z}`); n++ } assert.ok(n > 100) })
test('집과 물속을 고르면 가까운 자리에 선다', () => { for (const p of [HOUSE, [-7.8, -4.7], [9.7, -0.6], [99, 99]]) { const q = walk([0, 3], p); assert.ok(free(...q)) } })
test('밀어도 물과 집에 들어가지 않는다', () => { for (let a = 0; a < 40; a++) { let x = 0, z = 2; for (let i = 0; i < 900; i++) { [x, z] = slide(x, z, Math.cos(a / 40 * 6.283) * 0.06, Math.sin(a / 40 * 6.283) * 0.06); assert.ok(free(x, z)) } assert.ok(Math.abs(x) <= EDGE && Math.abs(z) <= EDGE) } })
test('길찾기는 빠르다', () => { const t = performance.now(); for (let i = 0; i < 50; i++) route(-12, 10, -12 + i * 0.3, -11); assert.ok((performance.now() - t) / 50 < 25) })
test('다리 위는 걸을 수 있다', () => assert.ok(free(...BRIDGE)))
