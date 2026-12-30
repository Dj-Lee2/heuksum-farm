// 연구 시험: 읽고 → 예상하고 → 시험 밭에서 해 보고 → 연구 수치로 확인한다
import { TRIALS, READS, CITE, forTool } from './studies.js'
import { pts } from './copy.js'
import { Sim, newBed, CROPS } from './sim.js'
import { G, idx, clamp } from './land.js'
const ROWS = [13, 14], PLOT = { A: [8, 9, 10], B: [12, 13, 14] }, KEY = 'heuksum-lab'
export const plotOf = k => { const i = k % G, j = (k - i) / G; if (j === 12 || j === 15) return PLOT.B.includes(i) ? 'E' : ''; return ROWS.includes(j) ? PLOT.A.includes(i) ? 'A' : PLOT.B.includes(i) ? 'B' : '' : '' }
const cells = p => [...(p.includes('A') ? PLOT.A : []), ...(p.includes('B') ? PLOT.B : [])].flatMap(i => ROWS.map(j => idx(i, j))).concat(p.includes('E') ? PLOT.B.flatMap(i => [idx(i, 12), idx(i, 15)]) : [])
const DO = { sow: c => `${CROPS[c].name} 심기`, compost: () => '퇴비 주기', mulch: () => '짚 덮기', drain: () => '논물 떼기', flower: () => '꽃띠 심기', cut: () => '호밀 베어 덮기', harvest: () => '거두기' }
export const cite = id => { const c = CITE[id]; return `<p class="cite"><b>${c.au} (${c.y})</b> ${c.t}. ${c.j}. <a href="${c.url}" target="_blank" rel="noopener noreferrer">원문 열기</a><br><span>${c.kr ? '국내' : '해외'} 자료 · ${c.read} 확인</span></p>` }
const clean = q => q.replace(/\$/g, '').replace(/\\;/g, ' ').replace(/\^\{-1\}/g, '⁻¹')
export const quote = s => `<blockquote>${clean(s.quote)}</blockquote>`
export function makeLab(X) { // X: main.js가 넘겨주는 도구들
  const { $, I, ls, open, close, toast, world, play, burst, begin, setSpeed } = X; let done = {}; try { done = JSON.parse(ls.get(KEY)) || {} } catch { done = {} }
  const L = { on: 0 }, put = () => { ls.set(KEY, JSON.stringify(done)); $('#lN').textContent = `${Object.keys(done).length}/${TRIALS.length}` }; put()
  const bars = s => { const m = Math.max(...s.bars.map(b => b[1])); return `<div class="bars" role="list"><p>${s.unit}</p>${s.bars.map(([n, v], i) => `<div role="listitem" class="${s.all || (s.flat ? i % 2 : i === (s.hi ?? 1)) ? 'on' : ''}"><span>${n}</span><i><u style="width:${(v / m * 100).toFixed(1)}%"></u></i><b>${v}</b></div>`).join('')}</div>` }
  const go = f => { $('#dBody').onclick = e => { const b = e.target.closest('[data-l]'); if (b) f(b.dataset.l, b) } }
  L.list = () => { const T = [...TRIALS].sort((a, b) => !!CITE[b.id].kr - !!CITE[a.id].kr); open(`<h2>연구 시험</h2><div class="two"><button class="btn main" data-l="exp">시험 직접 설계</button><button class="btn main" data-l="book">작물별 재배 기술</button></div><button class="btn" data-l="feed">거름 계산</button><ul class="lst">${T.map(s => `<li><button data-l="t:${s.id}"><b>${s.name}</b><span>${CITE[s.id].kr ? '국내' : '해외'} · ${CITE[s.id].y}</span>${done[s.id] ? `<em>${done[s.id].ok ? '적중' : '완료'}</em>` : ''}</button></li>`).join('')}</ul><h3>참고 연구</h3><ul class="lst">${READS.map(s => `<li><button data-l="r:${s.id}"><b>${s.name}</b><span>${CITE[s.id].kr ? '국내' : '해외'} · ${CITE[s.id].y}</span></button></li>`).join('')}</ul>`); go(show) }
  const show = v => { if (v === 'list') return L.list(); if (v === 'book') { if (L.on) leave(); return X.book() } if (v === 'feed') { if (L.on) leave(); return X.feed() } if (v === 'exp') { if (L.on) leave(); return X.exp() } const [t, id] = v.split(':'); if (t === 'go') return start(id); if (t === 'p') return pick(id, +v.split(':')[2]); if (t === 'res') return result(TRIALS.find(s => s.id === id)); if (t === 'end') return leave(); L.read(id) }
  L.read = id => {
    const s = TRIALS.find(q => q.id === id), r = READS.find(q => q.id === id)
    if (r && !s) { open(`<h2>${r.name}</h2>${pts(r.out)}<h3>원문</h3>${quote(r)}${cite(id)}<button class="btn" data-l="list">연구 목록</button>`); return go(show) }
    open(`<h2>${s.name}</h2>${pts([['비교', `${s.A} / ${s.B}`], ...s.where])}${L.on && !L.fin ? '' : `<h3>결과 예상</h3><p>${s.ask}</p>${s.pick.map((p, i) => `<button class="btn" data-l="p:${id}:${i}">${p}</button>`).join('')}`}${cite(id)}${done[id] && (!L.on || L.fin) ? `<button class="btn" data-l="res:${id}">지난 결과 보기</button>` : ''}${L.on && !L.fin ? '' : '<button class="btn" data-l="list">연구 목록</button>'}`); go(show)
  }
  const pick = (id, i) => { L.pick = i; start(id) }
  function start(id) {
    const s = TRIALS.find(q => q.id === id); if (!L.on) L.home = X.sim(); Object.assign(L, { on: 1, fin: 0, s, i: -1, left: null, lapse: null }); close(); document.body.classList.add('lab')
    const m = new Sim(5); m.day = 13; m.life = 30; for (const k of cells('AB')) m.t[k] = newBed({ om: 24, nut: 40, moist: id === 'awd' || id === 'long' ? 80 : 50, bio: 30, side: plotOf(k) }); if (id === 'legume') m.t.forEach(t => { if (t) t.moist = 80 }); m.flow(); begin(m); setSpeed(0)
    Object.assign(world.view, { x: -0.5, z: innerWidth < innerHeight ? 2.6 : 2.3, yaw: 0, pitch: 0.8, dist: innerWidth < innerHeight ? 14.6 * Math.max(1, 0.476 / (innerWidth / innerHeight)) : 14.5 }); next()
  }
  const text = (st, n) => `${st[1] === 'AB' ? '두 밭' : st[1] === 'E' ? '처리 밭 둘레' : st[1] === 'A' ? '대조 밭' : '처리 밭'}: ${DO[st[0]](st[2])}`
  const target = st => cells(st[1]).filter(k => { const t = X.sim().t[k]; return st[0] === 'harvest' || st[0] === 'cut' ? t && t.crop : st[0] === 'flower' ? !t : true })
  function panel() {
    const st = L.s.steps[L.i], el = $('#labp'), N = L.s.steps.length; el.hidden = false; const grow = L.lapse
    el.innerHTML = `<div class="ln"><b>${L.s.name}</b><button data-q="read">연구 보기</button><button data-q="quit">그만두기</button></div><div class="now"><span>${L.i + 1}/${N}</span><strong>${grow ? grow.label : text(st)}</strong>${grow ? '' : `<em>${L.total - L.left.size}/${L.total}칸</em>`}</div><i class="track"><i style="width:${grow ? 0 : (1 - L.left.size / L.total) * 100}%"></i></i>${grow ? '' : '<button class="btn" data-q="all">남은 칸 모두 처리</button>'}`
    el.onclick = e => { const q = e.target.dataset?.q; if (q === 'read') L.read(L.s.id); if (q === 'quit') leave(); if (q === 'all') [...L.left].forEach(k => L.apply(k)) }
  }
  function next() {
    L.i++; const st = L.s.steps[L.i]; if (!st) { L.left = null; $('#labp').hidden = true; return setTimeout(() => L.on && result(L.s), 900) }
    if (st[0] === 'grow' || st[0] === 'years') { const o = st[2] || {}, m = X.sim(); L.left = null; L.lapse = { t: 0, dur: st[0] === 'years' ? 7 : 4.5, label: st[1], o, years: st[0] === 'years', from: m.t.map(t => t && t.crop ? t.crop.g : t && t.k === 'flower' ? t.g : 0) }; m.rain = o.rain ? 1 : 0; const last = !L.s.steps.slice(L.i + 1).some(q => q[0] === 'grow' || q[0] === 'years'); if (last) size(m) } else { L.lapse = null; const T = target(st); L.left = new Set(T); L.total = T.length; if (!T.length) return next() }
    panel()
  }
  // 마지막 작물의 크기에 연구 결과를 비춘다(차이가 눈에 보이도록)
  const size = m => { const b = L.s.bars, r = { rotcab: 1.24, legume: 1.2, compost: 1.71, cutrye: 1.9, ricepep: 1.154, garlic: 1.14 }[L.s.id] || 1; if (!b) return; m.t.forEach(t => { if (t && t.k === 'bed') t.vis = t.side === 'B' ? Math.min(1.3, Math.sqrt(r) * (r > 1.5 ? 0.95 : 1)) : r > 1.5 ? 0.8 : 1 }) }
  L.apply = k => {
    if (!L.left) return; const st = L.s.steps[L.i], m = X.sim(); if (!L.left.has(k)) { const p = plotOf(k); if (p && !st[1].includes(p) && p !== 'E') toast(st[1] === 'E' ? '꽃띠 위치: 처리 밭 위아래 풀밭' : p === 'A' ? '대조 밭: 처리 없이 유지' : '현재 순서: 대조 밭'); return }
    L.left.delete(k); const t = m.t[k]; let key = st[0]
    if (key === 'sow') t.crop = { s: st[2], g: 0.02, q: 0, n: 0, pest: 0 }; if (key === 'compost') { t.om += 5; t.bio += 5 } if (key === 'mulch') t.mulch = 1; if (key === 'drain') t.crop.dry = 1; if (key === 'flower') m.t[k] = { k: 'flower', g: 0.1 }
    if (key === 'cut') { t.crop = null; t.mulch = 1; key = 'rye' } if (key === 'harvest') { key = t.crop.s; t.crop = null; t.vis = 0 } if (st[0] === 'harvest' || st[0] === 'cut') world.vg[k] = 0
    burst(k, key); play(st[0] === 'cut' ? 'rye' : st[0] === 'drain' ? 'channel' : st[0]); world.walkTo(k, 1); if (st[0] === 'flower') world.refresh(0); world.dirty = 1; panel(); if (!L.left.size) { L.left = null; setTimeout(() => L.on && next(), 650) }
  }
  L.frame = dt => {
    if (!L.on) return; const S = $('#signs'); if (!S.firstChild) S.innerHTML = '<b></b><b></b>'; [['A', 9], ['B', 13]].forEach(([p, i], n) => { const [x, y] = world.screen(idx(i, L.s.id === 'flower' ? 16 : 15)); const tx = `${p === 'A' ? '대조' : '처리'}\n${L.s[p]}`; if (S.children[n].textContent !== tx) S.children[n].textContent = tx; S.children[n].style.transform = `translate(${x}px,${y}px) translate(-50%,0)` })
    const p = L.lapse; if (!p) return; p.t += dt; const q = clamp(p.t / p.dur), m = X.sim(), to = p.o.to || 1
    m.t.forEach((t, k) => { if (!t) return; if (t.k === 'flower') { t.g = Math.max(t.g, q); world.vg[k] = t.g; return } if (p.years) { const u = 0.35 + 0.65 * Math.abs(Math.sin(p.t * 3)); t.crop.g = q < 1 ? u : 1; t.om = t.side === 'B' ? 24 + 34 * q : 24 + 3 * q } else if (t.crop) t.crop.g = Math.max(t.crop.g, p.from[k] + (to - p.from[k]) * q); if (t.crop) world.vg[k] = t.crop.g; if (t.mulch) t.mulch = Math.max(0.45, 1 - q * 0.4); if (p.o.wilt && q > 0.7 && t.crop) { const L6 = cells(t.side), n = L6.indexOf(k); t.crop.wilt = n < Math.round(p.o.wilt[t.side] * 6) ? 1 : 0 } })
    world.dirty = 1; const el = $('#labp .track i'); if (el) el.style.width = q * 100 + '%'; if (p.years) { const b = $('#labp strong'); if (b) b.textContent = `${Math.floor(p.o.from + p.o.n * q)}년` }
    if (q >= 1) { m.rain = 0; L.lapse = null; next() }
  }
  function result(s) {
    if (L.on) L.fin = 1; const mine = L.on && L.s === s ? L.pick : done[s.id]?.pick, ok = mine === s.ans; if (L.on && L.s === s && L.pick !== undefined) { done[s.id] = { pick: mine, ok }; put(); play('found') }
    open(`<h2>${s.name}</h2><p class="mark ${ok ? 'ok' : ''}">${ok ? '예상 적중' : '예상과 다름'}: ${s.pick[s.ans]}</p>${mine !== undefined && !ok ? `<p>내 예상: ${s.pick[mine]}</p>` : ''}${bars(s)}<h3>연구 결과</h3>${pts(s.out)}<h3>원문</h3>${quote(s)}${cite(s.id)}<button class="btn main" data-l="list">다른 연구</button><button class="btn" data-l="p:${s.id}:${mine ?? s.ans}">재시험</button>${L.on ? '<button class="btn" data-l="end">내 농장으로 이동</button>' : ''}`); go(show)
  }
  const leave = () => { if (!L.on) return close(); L.on = L.fin = 0; L.lapse = L.left = null; L.pick = undefined; document.body.classList.remove('lab'); $('#labp').hidden = true; $('#signs').textContent = ''; close(); begin(L.home); X.home() }
  L.leave = leave; $('#dlg').addEventListener('close', () => { if (L.on && L.fin) leave() }) // 결과를 닫으면 내 농장으로
  L.count = (tool, crop) => forTool(tool, crop).length
  L.about = (tool, crop, name) => { const T = forTool(tool, crop); open(`<h2>${name} 연구</h2><ul class="lst">${T.map(s => `<li><button data-l="${s.pick ? 't' : 'r'}:${s.id}"><b>${s.name}</b><span>${CITE[s.id].kr ? '국내' : '해외'} · ${CITE[s.id].y}${s.pick ? ' · 시험 가능' : ''}</span></button></li>`).join('')}</ul>${tool === 'compost' || tool === 'harvest' ? '<button class="btn main" data-l="feed">거름 계산</button>' : ''}`); go(show) }
  L.busy = () => L.on
  return L
}
