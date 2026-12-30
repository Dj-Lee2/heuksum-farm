// 손질 되돌리기. 시간이 흐른 뒤에도 그동안 변한 흙은 두고 그 손질의 몫만 뺀다
const SOIL = [['om', 100], ['nut', 100], ['bio', 100], ['mulch', 1]], copy = t => t ? structuredClone(t) : null, STOCK = { compost: 60, straw: 60, green: 1e9, great: 1e9 }
const stock = s => ({ compost: s.compost, straw: s.straw, green: s.green, great: s.great, basket: { ...s.basket } })
// 손질 하나를 하면서 앞뒤를 적는다. 안 된 손질은 적지 않는다
export function act(s, step, tool, k, crop) {
  const a = copy(s.t[k]), A = stock(s), r = s.act(tool, k, crop); if (!r.ok) return r
  const B = stock(s), d = { basket: {} }; for (const q of Object.keys(STOCK)) d[q] = B[q] - A[q]; for (const q of Object.keys(B.basket)) if (B.basket[q] !== A.basket[q]) d.basket[q] = B.basket[q] - A.basket[q]
  if (tool === 'sow') d.log = [s.q, 'sow', crop, 1, 0]; if (tool === 'harvest') d.log = [s.q, 'got', r.crop, 1, r.E ? r.E.index : 0]
  step.L.push({ k, a, b: copy(s.t[k]), d }); return r
}
// 그 칸이 손질한 뒤 그대로인가. 서리로 작물이 죽었거나 하면 아니다
const same = (now, b) => !now || !b ? !now && !b : now.k === b.k && (now.crop?.s ?? '') === (b.crop?.s ?? '')
export function revert(s, step) {
  let n = 0, water = 0, geo = 0
  for (const { k, a, b, d } of [...step.L].reverse()) {
    const now = s.t[k]; if (!same(now, b)) continue; let t = copy(a)
    if (a && b && a.k === 'bed' && b.k === 'bed') { for (const [q, hi] of SOIL) t[q] = Math.min(hi, Math.max(0, now[q] - (b[q] - a[q]))); t.moist = now.moist; if (a.crop && b.crop) { t.crop = now.crop; if (!a.crop.dry) delete t.crop.dry } } else geo = 1
    s.t[k] = t; if (a?.k === 'channel' || b?.k === 'channel') water = 1; n++
    for (const [q, hi] of Object.entries(STOCK)) s[q] = Math.min(hi, Math.max(0, s[q] - d[q])); if (d.log) { const [q, kind, c, n, v] = d.log; s.jot(q, kind, c, -n, -v) } for (const [q, v] of Object.entries(d.basket)) s.basket[q] = Math.max(0, s.basket[q] - v)
  }
  if (water) s.flow(); return { n, water, geo: geo || water }
}
