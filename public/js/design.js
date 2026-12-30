// 내 시험 설계: 질문 → 밭과 배치 → 재배 → 거두기 → 통계 → 같은 설계 400번
import { QUEST, ASSUME, N, plots, assign, grow, anova, rng, many, maxReps, check, goodWay, fert } from './trial.js'
import { QUEST2, MAIN, MAXR, plots2, assign2, grow2, anova2, many2 } from './split.js'
import { QUEST3, season, plan3, one, pool, call, many3 } from './years.js'
import { METHODS, CITE, TRIALS } from './studies.js'
import { cite, quote } from './lab.js'
import { pts } from './copy.js'
import { Sim, newBed, CROPS } from './sim.js'
import { G, idx, cx, clamp } from './land.js'
const X0 = 6, Y0 = 9, KEY = 'heuksum-exp', TAG = ['가', '나', '다', '라'], COL = ['#1f6b3c', '#a8431a', '#2458a8', '#74399a'], PLAN = { rcbd: '난괴법', crd: '완전임의', group: '모아 심기' }
const f1 = v => v >= 50 ? Math.round(v).toString() : v.toFixed(1), pt = p => p < 0.001 ? '0.001보다 작음' : p.toFixed(3)
// 해 볼 거리. r = 시험 하나의 기록
const GOALS = [
  ['first', '난괴법 3반복 이상 시험 완료', r => r.plan === 'rcbd' && r.reps >= 3],
  ['way', '비옥도에 맞춘 블록 방향 설정', r => r.plan === 'rcbd' && r.tilt && r.good],
  ['blank', '동일 처리 두 밭의 비교', r => r.id === 'blank'],
  ['fake', '모아 심기에 의한 거짓 차이 확인', r => r.id === 'blank' && r.plan === 'group' && r.rate > 20],
  ['power', '차이 검출 비율 80% 이상 달성', r => r.id !== 'blank' && r.rate >= 80],
  ['small', '6반복에서도 검출이 어려운 작은 차이 확인', r => r.id === 'awd' && r.reps >= 6 && r.rate < 50],
  ['two', '두 요인의 상호작용 검출', r => r.two && r.ab],
  ['years', '3회 이상 시험 후 연구와 같은 결론 도출', r => r.multi && r.right && r.k >= 3]]
export function makeExp(X) {
  const { $, ls, open, close, toast, world, play, burst, begin, setSpeed } = X; let note = { log: [], goal: [] }; try { note = { ...note, ...JSON.parse(ls.get(KEY)) } } catch { }
  const E = { on: 0 }, put = () => ls.set(KEY, JSON.stringify(note)), go = f => { $('#dBody').onclick = e => { const b = e.target.closest('[data-l]'); if (b) { const [a, ...r] = b.dataset.l.split(':'); f[a]?.(r.join(':')) } } }
  const unit = () => E.q.unit || '지수', name = i => E.d.T[i][0], K = (x, y) => idx(X0 + x, Y0 + y)
  /* ---------- 창 ---------- */
  const one1 = lit => QUEST.filter(q => !!q.lit === !!lit).map(q => { const n = note.log.filter(r => r.id === q.id).length; return `<li><button data-l="q:${q.id}"><b>${q.name}</b><span>${CROPS[q.crop].name} · 처리 ${q.T.length}</span>${n ? `<em>${n}번</em>` : ''}</button></li>` }).join('')
  E.home = () => {
    open(`<h2>시험 설계</h2><h3>한 요인 시험</h3><ul class="lst">${one1(0)}</ul><h3>유기농 매뉴얼의 포장시험</h3><ul class="lst">${one1(1)}</ul><h3>두 요인 시험</h3><ul class="lst">${QUEST2.map(q => { const n = note.log.filter(r => r.id === q.id).length; return `<li><button data-l="w:${q.id}"><b>${q.name}</b><span>벼 · 분할구</span>${n ? `<em>${n}번</em>` : ''}</button></li>` }).join('')}</ul><h3>여러 해 시험</h3><ul class="lst">${QUEST3.map(q => { const n = note.log.filter(r => r.multi && r.id === q.id).length; return `<li><button data-l="y:${q.id}"><b>${q.name}</b><span>${q.id === 'onion' ? '2년 · 2지역' : '최대 6년'}</span>${n ? `<em>${n}번</em>` : ''}</button></li>` }).join('')}</ul><h3>도전 과제</h3><ul class="goal">${GOALS.map(([k, t]) => `<li class="${note.goal.includes(k) ? 'ok' : ''}">${t}</li>`).join('')}</ul><button class="btn" data-l="guide">시험 설계 원칙</button>`)
    go({ q: start, w: start2, y: start3, guide: E.guide })
  }
  E.guide = back => { open(`<h2>시험 설계 원칙</h2>${METHODS.map(m => `<h3>${m.name}</h3>${pts(m.out)}<button class="more" data-l="m:${m.id}">근거 보기</button>`).join('')}<h3>모의시험 설정값</h3>${pts([['참값', '연구 수치'], ['시험구 변동', `20㎡ 기준 ${ASSUME.cv * 100}%`], ['비옥도 차이', `밭 양 끝 ${ASSUME.slope * 100}%`], ['큰 구역 변동', `${MAIN * 100}%`]])}${E.on ? '' : '<button class="btn" data-l="home">시험 고르기</button>'}`); go({ m: E.method, home: E.home }) }
  E.method = id => { const m = METHODS.find(x => x.id === id); open(`<h2>${m.name}</h2>${pts(m.out)}<h3>원문</h3>${quote(m)}${m.quote2 ? quote({ quote: m.quote2 }) : ''}${cite(id)}<button class="btn" data-l="guide">시험 설계 원칙</button>`); go({ guide: E.guide }) }
  /* ---------- 설계 ---------- */
  const tilt = () => { const u = Math.random(); return { dir: u < 0.5 ? 'x' : 'y', sign: Math.random() < 0.5 ? 1 : -1 } }
  function start(id) {
    const q = QUEST.find(x => x.id === id); if (!E.on) E.back = X.sim(); Object.assign(E, { on: 1, q, use: q.T.map(() => 1), field: tilt(), pickA: -1 }); E.d = { T: q.T, crop: q.crop, nt: q.T.length, reps: 3, size: 20, plan: 'rcbd', way: 'row', trim: 1 }
    enter(q)
  }
  function start2(id) { const q = QUEST2.find(x => x.id === id); if (!E.on) E.back = X.sim(); Object.assign(E, { on: 1, q, field: tilt(), pickA: -1, trait: 0 }); E.d = { two: 1, T: q.A.flatMap((a, i) => q.B.map((b, j) => [`${a} + ${b}`, q.M[0].v[i][j]])), crop: q.crop, nt: 6, reps: 3, size: 20, plan: 'split', way: 'row', trim: 1 }; enter(q) }
  function start3(id) { const q = QUEST3.find(x => x.id === id); if (!E.on) E.back = X.sim(); Object.assign(E, { on: 1, q, S: [], raw: [], env: 0, final: 0, d: { ...plan3(4), multi: 1, crop: q.crop } }); E.u = rng(Math.random() * 1e9 | 0); next3() }
  function next3() { E.now = season(E.q, E.env, E.u); E.d.T = E.q.T.map((n, i) => [n, E.now.v[i]]); E.field = tilt(); enter(E.q) }
  const tag = v => E.d.two ? TAG[Math.floor(v / 3)] + (v % 3 + 1) : TAG[v], col = v => COL[E.d.two ? v % 3 : v]
  function enter(q) {
    close(); document.body.classList.add('lab', 'exp'); const m = new Sim(5); m.day = q.crop === 'garlic' ? 1 : 13; m.life = 30; begin(m); setSpeed(0); draw()
  }
  const view = () => { // 조작판이 가리지 않는 자리에 시험구가 꽉 차게
    const P = innerWidth < innerHeight || innerWidth < 760, X1 = E.P.flatMap(p => p.cells.map(c => c[0])), Y1 = E.P.flatMap(p => p.cells.map(c => c[1])), a = Math.min(...X1), b = Math.max(...X1), c = Math.min(...Y1), e = Math.max(...Y1), r = $('#labp').getBoundingClientRect(), sn = Math.sin(0.96), top = 26
    const W = P ? innerWidth - 16 : r.left - 24, H = (P ? r.top : innerHeight - 20) - top, ppu = Math.min(W / (b - a + 2.6) / 1.1, H / ((e - c + 2.4) * sn * 1.06), innerHeight / 9), dist = clamp(innerHeight * 1.744 / ppu / world.fit, 10, 56)
    Object.assign(world.view, { yaw: 0, pitch: 0.96, dist, x: cx(X0) + (a + b) / 2 + (innerWidth - W) / 2 / ppu * (P ? 0 : 1), z: cx(Y0) + (c + e) / 2 + (innerHeight / 2 - top - H / 2) / ppu / sn, y: 0.9 })
  }
  function draw(keep) { // 제비를 뽑고 시험구를 땅에 놓는다
    const d = E.d, u = rng(Math.random() * 1e9 | 0); if (!d.two && !d.multi) { d.T = E.q.T.filter((_, i) => E.use[i]); d.nt = d.T.length; d.reps = Math.min(d.reps, maxReps(d.size)) } if (!keep) { d.hand = 0; E.A = (d.two ? assign2 : assign)(d, u) } E.P = (d.two ? plots2 : plots)(d); E.step = 'plan'; E.pickA = -1; E.y = E.cut = null; E.saved = 0; lay(); panel(); view()
  }
  function lay() {
    const m = X.sim(), d = E.d; m.t.fill(null); world.vg.fill(0)
    E.P.forEach((p, i) => p.cells.forEach(([x, y]) => { m.t[K(x, y)] = newBed({ om: clamp(35 + fert(E.field, x, y) * 95, 5, 66), nut: 40, moist: d.crop === 'rice' ? 80 : 42, bio: 20, plot: i }) }))
    const by = {}; if (d.plan === 'rcbd' || d.two) E.P.forEach(p => p.cells.forEach(([x, y]) => { const b = by[d.two ? p.main : p.block] ??= [99, 99, -1, -1]; b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y) })); world.frames = Object.values(by).map(([a, b, c, e]) => [cx(X0 + a) - 0.72, cx(Y0 + b) - 0.72, cx(X0 + c) + 0.72, cx(Y0 + e) + 0.72]); m.flow(); world.refresh(1); labels()
  }
  const place = () => { const S = $('#signs').children; E.P.forEach((p, i) => { if (!S[i]) return; const [x, y] = world.at(cx(X0) + p.x, cx(Y0) + p.y, E.step === 'plan' ? 0.25 : E.step === 'grow' ? 0.9 : 0.5); S[i].style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)` }) }
  function labels() { $('#signs').innerHTML = E.P.map((p, i) => `<b class="pl${E.pickA === i ? ' sel' : ''}" style="background:${col(E.A[i])}">${E.cut?.has(i) ? f1(E.y[i]) : tag(E.A[i])}</b>`).join(''); place() }
  const seg = (k, L, v) => `<div class="seg" role="group">${L.map(([a, t, off]) => `<button data-s="${k}:${a}" aria-pressed="${String(a) === String(v)}" ${off ? 'disabled' : ''}>${t}</button>`).join('')}</div>`
  function panel() {
    const d = E.d, el = $('#labp'), F = E.field.dir === 'none'; el.hidden = false; const leg = d.two ? `<div class="leg">${E.q.A.map((n, i) => `<span><i class="a">${TAG[i]}</i>${n}</span>`).join('')}</div><div class="leg">${E.q.B.map((n, i) => `<span><i style="background:${COL[i]}">${i + 1}</i>${n}</span>`).join('')}</div>` : `<div class="leg">${d.T.map(([n], i) => `<span><i style="background:${COL[i]}">${TAG[i]}</i>${n}</span>`).join('')}</div>`, head = `<div class="ln"><b>${E.q.name}</b><button data-q="list">주제 변경</button><button data-q="quit">나가기</button></div>`
    const sc = el.querySelector('.set')?.scrollTop || 0
    if (E.step === 'plan') {
      const bad = look(d).filter(c => !c[1]).length, act = `<div class="act"><button class="btn" data-q="again">재추첨</button><button class="btn" data-q="check">설계 점검${bad ? ` <em>${bad}</em>` : ''}</button><button class="btn main" data-q="go">시험 시작</button></div>`, land = `<span>밭</span>${seg('field', [['tilt', '비옥도 차이'], ['none', '균일']], F ? 'none' : 'tilt')}`
      if (d.two) el.innerHTML = head + leg + `<div class="set">${land}<span>블록</span>${seg('way', [['row', '가로줄'], ['col', '세로줄']], d.way)}<span>반복</span>${seg('reps', [1, 2, 3, 4].map(r => [r, r]), d.reps)}</div><p class="hintl"><b>흰 끈</b> ${E.q.an}를 구분한 큰 구역</p>` + act
      else if (d.multi) el.innerHTML = head + `<div class="now"><strong>${E.now.n}</strong><em>${E.env + 1}번째 시험</em></div>` + leg + `<div class="set"><span>블록</span>${seg('way', [['row', '가로줄'], ['col', '세로줄']], d.way)}<span>반복</span>${seg('reps', [1, 2, 3, 4, 5, 6].map(r => [r, r]), d.reps)}</div>` + act
      else el.innerHTML = head + leg + `<div class="set"><span>밭</span>${seg('field', [['tilt', '비옥도 차이'], ['none', '균일']], F ? 'none' : 'tilt')}<span>배치</span>${seg('plan', Object.entries(PLAN), d.plan)}${d.plan === 'crd' ? '' : `<span>${d.plan === 'rcbd' ? '블록' : '줄'}</span>${seg('way', [['row', '가로줄'], ['col', '세로줄']], d.way)}`}<span>반복</span>${seg('reps', [1, 2, 3, 4, 5, 6].map(r => [r, r, r > maxReps(d.size)]), d.reps)}<span>시험구</span>${seg('size', [[10, '10㎡'], [20, '20㎡'], [40, '40㎡']], d.size)}${E.q.T.length > 2 ? `<span>처리</span><div class="seg" role="group">${E.q.T.map(([n], i) => `<button data-s="use:${i}" aria-pressed="${!!E.use[i]}" ${i ? '' : 'disabled'}>${n}</button>`).join('')}</div>` : ''}${d.crop === 'rice' ? `<span>수확</span>${seg('trim', [[1, '가장자리 제외'], [0, '전체']], d.trim)}` : ''}</div><div class="act"><button class="btn" data-q="again">재추첨</button><button class="btn" data-q="check">설계 점검${bad ? ` <em>${bad}</em>` : ''}</button><button class="btn main" data-q="go">시험 시작</button></div>`
    } else el.innerHTML = head + leg + `<div class="now"><strong>${E.step === 'grow' ? '재배 중' : E.step === 'done' ? '결론 선택 대기' : '시험구별 수확'}</strong>${E.step === 'cut' ? `<em>${E.cut.size}/${E.P.length}구</em>` : ''}</div><i class="track"><i style="width:${E.step === 'cut' ? E.cut.size / E.P.length * 100 : E.step === 'done' ? 100 : 0}%"></i></i>${E.step === 'cut' ? '<button class="btn" data-q="all">남은 시험구 모두 수확</button>' : E.step === 'done' ? '<button class="btn main" data-q="res">결과 보기</button>' : ''}`
    if (sc && el.querySelector('.set')) el.querySelector('.set').scrollTop = sc
    el.onclick = e => {
      const b = e.target.closest('button'); if (!b) return; const { q, s } = b.dataset; if (s) { const [k, v] = s.split(':'); play('click'); if (k === 'field') E.field = v === 'none' ? { dir: 'none', sign: 1 } : tilt(); else if (d.two || d.multi) d[k] = isNaN(v) ? v : +v; else if (k === 'use') { if (E.use[v] && E.use.filter(Boolean).length < 3) return toast('처리 수: 2개 이상 필요'); E.use[v] = E.use[v] ? 0 : 1 } else d[k] = isNaN(v) ? v : +v; return draw() }
      if (q === 'list') { leave(); E.home() } if (q === 'quit') leave(); if (q === 'again') { play('click'); draw() } if (q === 'check') checks(); if (q === 'go') plant(); if (q === 'res') done(); if (q === 'all') E.P.forEach((_, i) => reap(i))
    }
  }
  // 두 요인 시험의 점검
  const look = d => { if (!d.two) return check(d, E.field); const g = goodWay(E.field), L = [['3반복 이상', d.reps >= 3, `현재 ${d.reps}반복${d.reps < 2 ? ', 오차 계산 불가' : ''}`, 'std'], [`${E.q.an}의 큰 구역 배치`, true, E.q.why, 'spd'], ['임의배치', !d.hand, d.hand ? '손으로 바꾼 자리 있음' : '큰 구역과 작은 구역을 각각 추첨', 'cao']]; if (g) L.push(['비옥도에 맞춘 블록', d.way === g, d.way === g ? '블록 안 비옥도 균일' : '블록 안 비옥도 불균일, 방향 변경 필요', 'power']); return L }
  const list = d => `<ul class="chk">${look(d).map(([n, ok, t, id]) => `<li class="${ok ? 'ok' : ''}"><b>${n}</b><p>${t}</p><button class="more" data-l="m:${id}">근거 보기</button></li>`).join('')}</ul>`
  function checks() { const none = E.field.dir === 'none'; open(`<h2>설계 점검</h2>${pts([['비옥도', none ? '균일' : '짙은 흙일수록 높음'], ['시험구', `${E.P.length}개, 총 ${E.P.length * E.d.size}㎡`]])}${list(E.d)}<button class="btn" data-l="guide">시험 설계 원칙</button>`); go({ m: E.method, guide: E.guide }) }
  const done = () => E.d.multi ? result3() : E.d.two ? result2() : result()
  /* ---------- 재배와 거두기 ---------- */
  function plant() {
    const m = X.sim(), d = E.d; const u = rng(Math.random() * 1e9 | 0); if (d.two) { E.ys = E.q.M.map(m => grow2(m.v, E.field, E.P, E.A, u)); E.y = E.ys[0] } else E.y = grow(d, E.field, E.P, E.A, u); const base = d.T[0][1]
    E.P.forEach((p, i) => p.cells.forEach(([x, y]) => { const t = m.t[K(x, y)], n = d.T[E.A[i]][0]; t.crop = { s: d.crop, g: 0.02, q: 0, n: 0, pest: 0, dry: n === '물떼기' || n.startsWith('물 걸러대기') ? 1 : 0 }; t.vis = clamp(Math.sqrt(E.y[i] / base), 0.42, 1.32); if (n === '짚·왕겨' || n === '베어 덮기') t.mulch = 1 })); play('sow'); E.step = 'grow'; E.t = 0; E.cut = null; if (d.multi) E.raw = [...E.raw.filter(r => r[0] !== E.now.n), ...E.P.map((p, i) => [E.now.n, i + 1, p.block + 1, d.T[E.A[i]][0], E.y[i].toFixed(3)])]; world.dirty = 1; panel()
  }
  function reap(i) { if (E.step !== 'cut' || E.cut.has(i)) return; const m = X.sim(); E.cut.add(i); E.P[i].cells.forEach(([x, y], n) => { const k = K(x, y), t = m.t[k]; t.crop = null; t.mulch = 0; world.vg[k] = 0; if (!n) { burst(k, E.d.crop); world.walkTo(k, 1) } }); if (E.cut.size % 2) play('harvest'); world.dirty = 1; labels(); panel(); if (E.cut.size === E.P.length) { E.step = 'done'; setTimeout(() => E.on && E.step === 'done' && done(), 1300) } }
  E.apply = k => {
    const t = X.sim().t[k], i = t ? t.plot : -1; if (!(i >= 0)) return; if (E.step === 'cut') return reap(i); if (E.step !== 'plan') return; const now = performance.now(); if (now - (E.tap || 0) < 260) return; E.tap = now
    if (E.pickA < 0) E.pickA = i; else { const a = E.pickA; E.pickA = -1; if (a !== i) { if (E.d.two && E.P[a].main !== E.P[i].main) toast('자리 변경: 같은 큰 구역 안에서만 가능'); else if (E.d.plan === 'rcbd' && E.P[a].block !== E.P[i].block) toast('자리 변경: 같은 블록 안에서만 가능'); else if (E.A[a] !== E.A[i]) { [E.A[a], E.A[i]] = [E.A[i], E.A[a]]; E.d.hand = 1; play('click'); panel() } } } labels()
  }
  E.frame = dt => {
    if (!E.on) return; place()
    if (E.step !== 'grow') return; E.t += dt; const q = clamp(E.t / 4.2), m = X.sim(); for (const [k, t] of m.t.entries()) if (t && t.crop) { t.crop.g = Math.max(0.02, q); world.vg[k] = t.crop.g } world.dirty = 1; const el = $('#labp .track i'); if (el) el.style.width = q * 100 + '%'; if (q >= 1) { E.step = 'cut'; E.cut = new Set(); panel() }
  }
  /* ---------- 결과 ---------- */
  function verdict(R) {
    const m = R.m, hi = m.indexOf(Math.max(...m)), lo = m.indexOf(Math.min(...m)), same = E.q.blank; if (R.p === null) return ['판정 불가', [['원인', '반복 1회로 오차 계산 불가']], 0]
    if (R.p < 0.05) return same ? ['통계적 차이 있음(잘못된 결론)', [['실제 조건', '두 밭 동일'], ['원인', '배치 또는 우연에 의한 거짓 차이']], 0] : ['통계적 차이 있음', [['최대 차이', `${name(hi)}: ${name(lo)}보다 ${Math.round((m[hi] / m[lo] - 1) * 100)}% 많음`], ['유의확률', '5% 미만']], 1]
    return same ? ['통계적 차이 없음(올바른 결론)', [['실제 조건', '두 밭 동일']], 1] : ['통계적 차이 없음', [['가능한 원인', '작은 차이, 반복 부족, 큰 변동']], 0]
  }
  const hist = (M, truth) => { const lo = -60, hi = 100, n = 32, H = Array(n).fill(0); for (const v of M.diff) H[clamp(Math.floor((v - lo) / (hi - lo) * n), 0, n - 1)]++; const mx = Math.max(...H), sx = v => (v - lo) / (hi - lo) * 320; return `<svg class="hist" viewBox="0 0 320 118" role="img" aria-label="되풀이한 시험의 차이 분포">${H.map((h, i) => `<rect x="${i * 10 + 1}" y="${92 - h / mx * 80}" width="8" height="${h / mx * 80}" rx="1.500"/>`).join('')}<path d="M0 92.500h320"/><path class="t" d="M${sx(clamp(truth, lo, hi))} 4v88"/>${[-50, 0, 50].map(v => `<text x="${sx(v)}" y="110">${v > 0 ? '+' : ''}${v}%</text>`).join('')}</svg>` }
  function result() {
    const d = E.d, R = anova(E.y, E.A, E.P.map(p => p.block), d.nt, d.reps, d.plan === 'rcbd'), M = many(d, E.field, 400, Math.random() * 1e6 | 0), V = verdict(R), truth = d.T.map(t => t[1]), mx = Math.max(...R.m, ...truth), good = goodWay(E.field), rec = { id: E.q.id, plan: d.plan, reps: d.reps, size: d.size, way: d.way, tilt: !!good, good: d.way === good, hand: d.hand, nt: d.nt, rate: Math.round(M.rate), p: R.p }
    if (!E.saved) { E.saved = 1; note.log = [rec, ...note.log].slice(0, 40); const got = GOALS.filter(([k, , f]) => !note.goal.includes(k) && f(rec)); note.goal.push(...got.map(g => g[0])); put(); E.got = got; play('found') } const same = note.log.filter(r => r.id === E.q.id && r.nt === d.nt).slice(0, 6), T1 = (truth[1] / truth[0] - 1) * 100, C = CITE[E.q.id]
    open(`<h2>${E.q.name}</h2><p class="mark ${V[2] ? 'ok' : ''}">${V[0]}</p>${pts(V[1])}${E.got.length ? `<p class="got">달성: ${E.got.map(g => g[1]).join(', ')}</p>` : ''}
<div class="bars mean"><p>처리 평균 수량(${E.q.unit || name(0) + ' 참값 = 100'})</p>${R.m.map((v, i) => `<div class="on"><span>${name(i)}</span><i><u style="width:${v / mx * 100}%;background:${COL[i]}"></u><s style="left:calc(${truth[i] / mx * 100}% - 2px)"></s></i><b>${f1(v)}${R.let ? ` ${R.let[i]}` : ''}</b></div>`).join('')}</div>${pts([['검은 줄', '연구의 참값'], ...(R.let ? [['같은 글자', '통계적 차이 없음(최소유의차 5%)']] : [])], 'tiny')}
<h3>동일 설계 ${M.n}회 모의시험</h3>${pts(d.reps < 2 ? [['판정', '반복 1회로 불가']] : E.q.blank ? [['거짓 차이 비율', `<b>${Math.round(M.rate)}%</b>`], ['적정 수준', '5% 안팎']] : [['차이 검출 비율', `<b>${Math.round(M.rate)}%</b>`], ['목표', '80% 이상']])}${hist(M, T1)}${pts([['가로축', `${name(0)} 대비 ${name(1)}의 수량 차이`], ['세로줄', '참값']], 'tiny')}
${same.length > 1 ? `<h3>지난 시험 기록</h3><ul class="log">${same.map(r => `<li><span>${PLAN[r.plan]}${r.plan === 'rcbd' && r.tilt ? (r.good ? '' : '(방향 불일치)') : ''} · ${r.reps}반복 · ${r.size}㎡ · ${r.tilt ? '비옥도 차이' : '균일'}</span><b>${r.rate}%</b></li>`).join('')}</ul>` : ''}
<h3>설계 점검</h3>${list(d)}
<details><summary>분산분석표</summary>${table(R, d)}</details>
${E.q.blank ? '' : `<h3>${E.q.out ? '원 시험 결과' : '참값 출처'}</h3>${E.q.out ? pts(E.q.out) : ''}${E.q.weak ? pts([['원 연구 판정', '통계적 차이 없음'], ['참값', '원 연구의 평균']]) : ''}${cite(E.q.id)}`}
${pts([['수확량', '모의 자료(연구 평균 + 비옥도 차이 + 변동)']], 'tiny')}
<button class="btn main" data-l="again">설계 변경 후 재시험</button><div class="two"><button class="btn" data-l="csv">자료 내려받기</button><button class="btn" data-l="copy">설계서 복사</button></div><button class="btn" data-l="home">다른 주제</button><button class="btn" data-l="end">내 농장으로 이동</button>`)
    go({ m: id => { E.method(id); const b = $('#dBody [data-l=guide]'); b.textContent = '결과 보기'; b.dataset.l = 'res'; go({ res: result }) }, again: () => { E.saved = 0; close(); draw() }, csv: () => csv(R), copy, home: () => { leave(); E.home() }, end: leave })
  }
  /* ---------- 두 요인 결과 ---------- */
  const num = (v, m) => m.unit === 'kg/ha' ? Math.round(v).toLocaleString('ko-KR') : v.toFixed(2)
  // 선 둘이 나란하면 따로, 벌어지거나 만나면 얽힌 것
  function cross(R, m) {
    const mx = Math.max(...R.M.flat(), ...m.v.flat()) * 1.12, X = i => 62 + i * 108, Y = v => 128 - v / mx * 112, L = (r, c) => `<path class="${c}" d="M${r.map((v, i) => `${X(i)} ${Y(v)}`).join('L')}"/>`
    return `<svg class="cross" viewBox="0 0 340 168" role="img" aria-label="${E.q.bn}에 따른 ${m.n}">${[0, 0.5, 1].map(k => `<path class="g" d="M40 ${128 - k * 100}h284"/><text class="y" x="36" y="${132 - k * 100}">${num(mx * k * 100 / 112, m)}</text>`).join('')}${R.M.map((r, a) => L(m.v[a], 'd') + L(r, 'l' + a) + r.map((v, i) => a ? `<rect class="p1" x="${X(i) - 5}" y="${Y(v) - 5}" width="10" height="10"/>` : `<circle class="p0" cx="${X(i)}" cy="${Y(v)}" r="5.500"/>`).join('')).join('')}${E.q.B.map((n, i) => `<text x="${X(i)}" y="148">${n}</text>`).join('')}</svg><div class="leg"><span><i class="k0"></i>${E.q.A[0]}</span><span><i class="k1"></i>${E.q.A[1]}</span><span><i class="kd"></i>참값</span></div>`
  }
  function result2() {
    const d = E.d, q = E.q, m = q.M[E.trait], RS = q.M.map((_, i) => anova2(E.ys[i], E.A, E.P, d.reps)), R = RS[E.trait], N2 = many2(d, m.v, E.field, 400, 77), good = goodWay(E.field), pc = v => Math.round(v) + '%', yes = p => p !== null && p < 0.05
    if (!E.saved) { E.saved = 1; const rec = { two: 1, id: q.id, plan: 'split', reps: d.reps, size: 20, way: d.way, tilt: !!good, good: d.way === good, hand: d.hand, nt: 6, rate: Math.round(N2.AB), p: R.pAB, ab: q.id === 'waterfert' && yes(RS[1].pAB) ? 1 : 0 }; note.log = [rec, ...note.log].slice(0, 40); const got = GOALS.filter(([k, , f]) => !note.goal.includes(k) && f(rec)); note.goal.push(...got.map(g => g[0])); put(); E.got = got; play('found') }
    const drop = q.B.map((n, i) => `${n} ${num(Math.abs(R.M[1][i] - R.M[0][i]), m)}`).join(', '), say = R.pA === null ? `<p class="mark">판정 불가</p>${pts([['원인', '반복 1회로 오차 계산 불가']])}` : `<ul class="say"><li class="${yes(R.pA) ? 'ok' : ''}"><b>${q.an}</b>통계적 차이 ${yes(R.pA) ? '있음' : '없음'}</li><li class="${yes(R.pB) ? 'ok' : ''}"><b>${q.bn}</b>통계적 차이 ${yes(R.pB) ? '있음' : '없음'}</li><li class="${yes(R.pAB) ? 'ok' : ''}"><b>상호작용</b>${yes(R.pAB) ? '있음' : '확인되지 않음'}</li></ul>${pts(yes(R.pAB) ? [['해석', `${q.bn}에 따라 달라지는 ${q.an} 효과`], [`${q.an} 간 차이`, `${drop}(${m.unit})`]] : [['해석', '두 요인의 효과를 따로 판단']])}`
    const row = (n, df, ss, F, p) => `<tr><th>${n}</th><td>${df}</td><td>${df ? (ss / df).toPrecision(3) * 1 : '–'}</td><td>${F === undefined ? '' : F.toFixed(2)}</td><td>${p === undefined || p === null ? '' : p < 0.001 ? '&lt;.001' : p.toFixed(3)}</td></tr>`
    open(`<h2>${q.name}</h2>${q.M.length > 1 ? `<div class="seg" role="group" aria-label="조사 항목">${q.M.map((x, i) => `<button data-l="t:${i}" aria-pressed="${i === E.trait}">${x.n}</button>`).join('')}</div>` : ''}${say}${E.got.length ? `<p class="got">달성: ${E.got.map(g => g[1]).join(', ')}</p>` : ''}
<h3>${m.n} (${m.unit})</h3>${cross(R, m)}
<h3>동일 설계 ${N2.n}회 모의시험</h3>${d.reps < 2 ? pts([['판정', '반복 1회로 불가']]) : `<table><tr><th>검출 대상</th><th>비율</th></tr><tr><th>${q.an} 차이</th><td>${pc(N2.A)}</td></tr><tr><th>${q.bn} 차이</th><td>${pc(N2.B)}</td></tr><tr><th>상호작용</th><td>${pc(N2.AB)}</td></tr></table>${N2.one > N2.A + 2 ? pts([['잘못된 분석', `오차를 합치면 ${q.an} 차이 검출이 ${pc(N2.one)}로 과대`], ['원인', `큰 구역 ${d.reps * 2}개 대신 시험구 ${d.reps * 6}개를 반복으로 계산`]]) : ''}`}
<h3>연구 결과</h3>${pts(q.out)}${cite(q.id)}<h3>설계 점검</h3>${list(d)}
${d.reps < 2 ? '' : `<details><summary>분산분석표</summary><table><tr><th>요인</th><th>자유도</th><th>평균제곱</th><th>F</th><th>p</th></tr>${row('블록', R.dR, R.SR)}${row(q.an, R.dA, R.SA, R.FA, R.pA)}${row('큰 구역 오차', R.dEa, R.SEa)}${row(q.bn, R.dB, R.SB, R.FB, R.pB)}${row('상호작용', R.dAB, R.SAB, R.FAB, R.pAB)}${row('작은 구역 오차', R.dEb, R.SEb)}</table><p class="tiny">변이계수 큰 구역 ${R.cva.toFixed(1)}%, 작은 구역 ${R.cvb.toFixed(1)}%</p></details>`}
${pts([['측정값', '모의 자료(논문 평균 + 비옥도 차이 + 변동)']], 'tiny')}
<button class="btn main" data-l="again">설계 변경 후 재시험</button><div class="two"><button class="btn" data-l="csv">자료 내려받기</button><button class="btn" data-l="copy">설계서 복사</button></div><button class="btn" data-l="home">다른 주제</button><button class="btn" data-l="end">내 농장으로 이동</button>`)
    go({ t: i => { E.trait = +i; result2() }, m: id => { E.method(id); const b = $('#dBody [data-l=guide]'); b.textContent = '결과 보기'; b.dataset.l = 'res'; go({ res: result2 }) }, again: () => { E.saved = 0; close(); draw() }, csv: () => csv(R), copy, home: () => { leave(); E.home() }, end: leave })
  }
  /* ---------- 여러 해 시험 ---------- */
  const SAY = { up: '증가', down: '감소', mix: '해마다 다름' }, pct = v => `${v > 0 ? '+' : ''}${Math.round(v)}%`, range = (d, ci) => ci === null ? '구간 계산 불가' : `${pct(d - ci)} ~ ${pct(d + ci)}`
  // 해마다의 차이와 95% 구간. 0에 걸치면 늘었다고도 줄었다고도 할 수 없다
  function forest(S, Z) {
    const R = [...S.map(s => [s.n, s.d, s.ci]), ...(Z && Z.ci !== null ? [['통합 평균', Z.m, Z.ci, 1]] : [])], lo = -100, hi = 120, X = v => 96 + (clamp(v, lo, hi) - lo) / (hi - lo) * 236, H = R.length * 30 + 30
    return `<svg class="forest" viewBox="0 0 340 ${H}" role="img" aria-label="해마다의 차이">${[-50, 0, 50, 100].map(v => `<path class="${v ? 'g' : 'z'}" d="M${X(v)} 4V${H - 22}"/><text x="${X(v)}" y="${H - 6}">${v > 0 ? '+' : ''}${v}%</text>`).join('')}${R.map(([n, d, ci, all], i) => { const y = 20 + i * 30; return `<text class="n" x="4" y="${y + 4}">${n}</text>${ci === null ? '' : `<path class="${all ? 'a' : 'c'}" d="M${X(d - ci)} ${y}H${X(d + ci)}"/>`}${all ? `<path class="dia" d="M${X(d)} ${y - 8}l8 8-8 8-8-8z"/>` : `<rect x="${X(d) - 5}" y="${y - 5}" width="10" height="10"/>`}` }).join('')}</svg>`
  }
  function result3() {
    const q = E.q, d = E.d; if (E.S.length <= E.env) { const s = { ...one(E.y, E.A, E.P, d.reps), n: E.now.n, made: E.now.made, reps: d.reps, good: goodWay(E.field) === d.way }; E.S.push(s); play('found') }
    const s = E.S[E.env], Z = pool(E.S), k = E.S.length, more = k < q.max, cl = call(s.d, s.ci); E.final = 0
    open(`<h2>${s.n} 시험 결과</h2>${pts([['수량 차이', `${q.T[1]}: ${q.T[0]}보다 ${Math.abs(Math.round(s.d))}% ${s.d >= 0 ? '많음' : '적음'}`], ['판정', s.ci === null ? '반복 1회로 판정 불가' : cl === '?' ? '통계적 차이 없음(구간에 0 포함)' : '통계적 차이 있음(구간에 0 미포함)']])}${forest(E.S, Z)}${pts([['네모', '시험별 수량 차이'], ['가로줄', '95% 구간'], ...(Z.ci !== null ? [['마름모', `${k}회 통합 평균 ${pct(Z.m)}, 구간 ${range(Z.m, Z.ci)}`]] : []), ...(s.made ? q.note : [])], 'tiny')}
<h3>결론 선택</h3><p>${q.T[1]}의 수량 변화</p><div class="three">${Object.entries(SAY).map(([v, t]) => `<button class="btn" data-l="say:${v}">${t}</button>`).join('')}</div>${more ? `<button class="btn main" data-l="more">추가 시험(${q.next})</button>` : ''}<button class="btn" data-l="csv">자료 내려받기</button>`)
    go({ say: v => final3(v), more: () => { E.env++; E.saved = 0; close(); next3() }, csv: () => csv() })
  }
  function final3(v) {
    const q = E.q, k = E.S.length, ok = v === q.ans, reps = E.d.reps, Z = pool(E.S), rows = [1, 3, q.max].map(n => [n, many3(q, reps, n)]), pc = x => Math.round(x) + '%', real = E.S.some(s => s.made); E.final = 1
    if (!E.saved) { E.saved = 1; const rec = { multi: 1, id: q.id, plan: 'rcbd', reps, size: 20, nt: 2, tilt: true, good: E.S.every(s => s.good), rate: 0, k, say: v, right: ok ? 1 : 0 }; note.log = [rec, ...note.log].slice(0, 40); const got = GOALS.filter(([g, , f]) => !note.goal.includes(g) && f(rec)); note.goal.push(...got.map(g => g[0])); put(); E.got = got; play('found') }
    const why = ok ? k < 2 ? [['시험 횟수', '1회'], ['신뢰도', '낮음, 추가 시험 필요']] : [['시험 횟수', `${k}회`]] : q.ans === 'mix' ? [['연구 결론', '해마다 다름'], ['보완 방법', '여러 해 반복 시험']] : v === 'mix' ? [['연구 결론', '증가'], ['시험별 차이', '우연한 변동'], ['보완 방법', '시험 횟수 추가']] : [['연구 결론', '증가'], ['오류 원인', '우연한 변동'], ['보완 방법', '시험 횟수 추가']]
    open(`<h2>${q.name}</h2><p class="mark ${ok ? 'ok' : ''}">${ok ? '연구와 같은 결론' : '연구와 다른 결론'}</p>${pts(why)}${E.got.length ? `<p class="got">달성: ${E.got.map(g => g[1]).join(', ')}</p>` : ''}${forest(E.S, Z)}
<h3>연구 결과</h3>${pts([...q.out, ...(q.ans === 'mix' && !real ? [] : q.note)])}${cite(q.id)}
<h3>시험 횟수와 결론의 신뢰도</h3><p>${reps}반복 시험의 400회 모의 결과</p><table><tr><th>시험 횟수</th><th>증가</th><th>감소</th><th>차이 없음</th></tr>${rows.map(([n, c]) => `<tr><th>${n}회</th><td>${pc(c.up)}</td><td>${pc(c.down)}</td><td>${pc(c['?'])}</td></tr>`).join('')}</table>${pts(q.ans === 'mix' ? [['1회 시험', '증가와 감소 결론이 모두 빈번'], ['해별 변동', '논문의 두 해 차이로 추정한 설정값']] : [['일정한 효과', '시험 횟수가 많을수록 검출 비율 증가']])}
<h3>근거</h3><button class="more" data-l="m:twice">시기·지역을 바꾼 반복 시험</button> <button class="more" data-l="m:comb">여러 해 시험의 통합 분석</button>
<button class="btn main" data-l="again">처음부터 재시험</button><button class="btn" data-l="csv">자료 내려받기</button><button class="btn" data-l="home">다른 주제</button><button class="btn" data-l="end">내 농장으로 이동</button>`)
    go({ m: id => { E.method(id); const b = $('#dBody [data-l=guide]'); b.textContent = '결과 보기'; b.dataset.l = 'res'; go({ res: () => final3(v) }) }, again: () => { const id = q.id; close(); start3(id) }, csv: () => csv(), home: () => { leave(); E.home() }, end: leave })
  }
  const table = (R, d) => { const row = (n, df, ss, ms, F, p) => `<tr><th>${n}</th><td>${df}</td><td>${ss}</td><td>${ms ?? ''}</td><td>${F ?? ''}</td><td>${p ?? ''}</td></tr>`, s = v => v >= 100 ? v.toFixed(0) : v.toFixed(2); return `<table><tr><th>요인</th><th>자유도</th><th>제곱합</th><th>평균제곱</th><th>F</th><th>p</th></tr>${row('처리', R.dt, s(R.ST), s(R.ST / R.dt), R.F === null ? '–' : R.F.toFixed(2), R.p === null ? '–' : R.p < 0.001 ? '&lt;.001' : R.p.toFixed(3))}${d.plan === 'rcbd' && R.db ? row('블록', R.db, s(R.SB), s(R.SB / R.db)) : ''}${row('오차', R.de, s(R.SE), R.MS === undefined ? '–' : s(R.MS))}</table><p class="tiny">${R.cv === undefined ? '오차 계산 불가(반복 1회)' : `변이계수 ${R.cv.toFixed(1)}%, 최소유의차(5%) ${f1(R.lsd)}`}</p>` }
  const spec = () => { const d = E.d, w = Array.from({ length: N }, () => Array(N).fill(d.two ? '··' : '·')); E.P.forEach((p, i) => p.cells.forEach(([x, y]) => { w[y][x] = tag(E.A[i]) })); return `[시험 설계서] ${E.q.name}\n작물: ${CROPS[d.crop].name}\n처리: ${d.two ? `큰 구역(${E.q.an}) ${E.q.A.map((n, i) => `${TAG[i]} ${n}`).join(', ')} / 작은 구역(${E.q.bn}) ${E.q.B.map((n, i) => `${i + 1} ${n}`).join(', ')}` : d.T.map((t, i) => `${TAG[i]} ${t[0]}`).join(', ')}\n배치: ${d.two ? '분할구배치' : PLAN[d.plan]} ${d.reps}반복${d.hand ? ' (손으로 바꾼 자리 있음)' : ''}\n시험구: ${d.size}㎡ × ${E.P.length}개\n비옥도: ${E.field.dir === 'none' ? '균일' : `${E.field.dir === 'x' ? '좌우' : '상하'} 차이`}\n분석: ${d.two ? '분할구 분산분석(오차 둘), 5%' : '분산분석, 최소유의차 5%'}\n\n${w.filter(r => r.some(c => c[0] !== '·')).map(r => r.join(' ')).join('\n')}\n\n근거: 농촌진흥청 고시 「비료의 품질검사방법 및 시료채취기준」 재배시험 기준과 방법\n흙숨 농장 모의시험 자료` }
  function csv(R) { const d = E.d, L = d.multi ? [['시험', '시험구', '블록', '처리', `수량(${E.q.unit})`], ...E.raw] : d.two ? [['시험구', '블록', '큰구역', E.q.an, E.q.bn, ...E.q.M.map(m => `${m.n}(${m.unit})`)], ...E.P.map((p, i) => [i + 1, p.block + 1, p.main + 1, E.q.A[Math.floor(E.A[i] / 3)], E.q.B[E.A[i] % 3], ...E.ys.map(y => y[i].toFixed(3))])] : [['시험구', d.plan === 'rcbd' ? '블록' : '줄', '처리', '가로칸', '세로칸', `수량(${unit()})`], ...E.P.map((p, i) => [i + 1, p.block + 1, d.T[E.A[i]][0], p.x + 1, p.y + 1, E.y[i].toFixed(3)])], a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + L.map(r => r.join(',')).join('\r\n') + '\r\n'], { type: 'text/csv' })); a.download = `흙숨농장_모의시험_${E.q.id}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000) }
  async function copy() { const t = spec(), b = $('#dBody [data-l=copy]'); try { await navigator.clipboard.writeText(t) } catch { const a = document.createElement('textarea'); a.value = t; $('#dBody').append(a); a.select(); document.execCommand('copy'); a.remove() } b.textContent = '복사 완료' }
  function leave() { if (!E.on) return close(); E.on = 0; E.saved = 0; E.step = ''; document.body.classList.remove('lab', 'exp'); $('#labp').hidden = true; $('#signs').textContent = ''; world.frames = null; close(); begin(E.back); X.home() }
  E.leave = leave; E.spec = spec; $('#dlg').addEventListener('close', () => { if (E.on && E.step === 'done') setTimeout(() => { if (!E.on || E.step !== 'done' || $('#dlg').open) return; if (E.d.multi && !E.final) panel(); else leave() }) })
  addEventListener('resize', () => E.on && view()); return E
}
