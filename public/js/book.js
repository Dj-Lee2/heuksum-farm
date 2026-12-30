// 작물별 재배 기술(ORFA 유기농업 문헌)과 병해충 진단
import { LIT, BOOKS, page } from './lit.js'
import { CROPS } from './sim.js'
import { CITE, forTool } from './studies.js'
import { pts } from './copy.js'
const KEY = 'heuksum-pest', TABS = [['cal', '재배력'], ['how', '기술'], ['pest', '병해충'], ['lab', '연구']]
// 틀린 보기로 쓰는 수단. 병에는 해충 전용 수단을, 해충에는 병 전용 수단을 보인다
const ONLY = { bug: ['비티(Bt)', '페로몬 트랩', '유인 트랩', '배추나비 고치벌', '기피 테이프'], sick: ['접목 재배', '유황 산도 조절', '온탕 소독'] }
const POOL = Object.entries(LIT).flatMap(([c, g]) => g.pests.flatMap(p => p.ctrl.map(x => ({ c, bug: p.bug, pest: p.name, k: x[0] }))))
const mix = (a, u) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(u() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a }
// 진단 문제 하나: 이름 보기(같은 작물의 병해충)와 방제 보기(맞는 것 하나, 아닌 것 둘)
export function quiz(crop, i, u = Math.random) {
  const P = LIT[crop].pests, p = P[i], own = p.ctrl.map(x => x[0]), other = mix(POOL.filter(x => x.bug !== p.bug && (p.bug ? ONLY.sick : ONLY.bug).includes(x.k) && !own.includes(x.k) && !(crop === 'garlic' && x.k === '온탕 소독')), u), wrong = []
  for (const x of other) if (wrong.length < 2 && !wrong.some(w => w.k === x.k)) wrong.push({ k: x.k, of: `${CROPS[x.c].name} ${x.pest}` })
  return { p, names: mix(P.map(x => x.name), u), means: mix([{ k: own[Math.floor(u() * own.length)], ok: 1 }, ...wrong], u) }
}
// 달을 소수로 적은 값을 '9월 상순~중순'으로
export function when(a, b) { const t = v => [Math.floor(v + 1e-6), Math.min(2, Math.floor((v % 1 + 0.02) * 3))], N = ['상순', '중순', '하순'], [m, i] = t(a), [n, j] = t(b - 0.05); return i === 0 && j === 2 ? m === n ? `${m}월` : `${m}~${n}월` : m === n ? i === j ? `${m}월 ${N[i]}` : `${m}월 ${N[i]}~${N[j]}` : `${m}월 ${N[i]}~${n}월 ${N[j]}` }
export function makeBook(X) { // X: main.js가 넘겨주는 도구들
  const { $, ls, open, close, play } = X, B = { crop: 'bean', tab: 'cal' }; let done = {}; try { done = JSON.parse(ls.get(KEY)) || {} } catch { done = {} }
  const src = (b, p) => `<a class="src" href="${page(b, p)}" target="_blank" rel="noopener noreferrer">${BOOKS[b][1]}(${BOOKS[b][2]}) PDF ${p}쪽</a>`, rows = L => pts(L.map(([k, v, b, p]) => [k, `${v}${src(b, p)}`])), key = (c, i) => `${c}:${LIT[c].pests[i].name}`
  const seg = (k, L, v, n) => `<div class="seg" role="group" aria-label="${n}">${L.map(([a, t]) => `<button data-b="${k}:${a}" aria-pressed="${a === v}">${t}</button>`).join('')}</div>`
  const bar = (a, b) => `<i style="left:${(a - 1) / 12 * 100}%;width:${(b - a) / 12 * 100}%"></i>`
  const BODY = {
    cal: g => `<div class="cal"><div class="mon"><b></b><span>${Array.from({ length: 12 }, (_, i) => `<em>${i + 1}</em>`).join('')}</span></div>${g.cal.map(([n, a, b, t]) => `<div><b>${n}</b><span>${b > a ? bar(a, b) : bar(a, 13) + bar(1, b)}</span></div>`).join('')}</div>${pts(g.cal.map(([n, a, b, t, k, p]) => [n, `${when(a, b)}, ${t}${src(k, p)}`]))}`,
    how: g => g.facts.map(([s, L]) => `<h3>${s}</h3>${rows(L)}`).join(''),
    pest: (g, c) => g.pests.length ? `<button class="btn main" data-b="quiz:">병해충 진단 연습</button>${g.pests.map((p, i) => `<details><summary>${p.name}<em class="kind">${p.bug ? '해충' : '병'}</em>${done[key(c, i)] ? '<em class="did">진단 완료</em>' : ''}</summary>${rows([['증상', ...p.sign], ['발생 조건', ...p.when]])}<h3>방제 방법</h3>${rows(p.ctrl)}</details>`).join('')}` : pts([['자료', '유기농업 문헌에 병해충 항목 없음']]),
    lab: (g, c) => `<ul class="lst">${forTool('sow', c).map(s => `<li><button data-b="read:${s.id}"><b>${s.name}</b><span>${CITE[s.id].kr ? '국내' : '해외'} · ${CITE[s.id].y}${s.pick ? ' · 시험 가능' : ''}</span></button></li>`).join('')}</ul>`
  }
  B.open = (c = B.crop, tab = B.tab) => {
    B.crop = c; B.tab = tab; const g = LIT[c]; open(`<h2>${CROPS[c].name} 유기재배 기술</h2>${seg('crop', Object.keys(LIT).map(k => [k, CROPS[k].name]), c, '작물')}${seg('tab', TABS, tab, '내용')}<div class="book">${BODY[tab](g, c)}</div>`); bind()
  }
  const bind = () => { $('#dBody').onclick = e => { const b = e.target.closest('[data-b]'); if (!b) return; const [k, v] = b.dataset.b.split(':'); if (k === 'crop') { play('click'); B.open(v) } if (k === 'tab') { play('click'); B.open(B.crop, v) } if (k === 'read') X.read(v); if (k === 'quiz') B.ask(B.crop); if (k === 'name') named(v); if (k === 'mean') meant(+v); if (k === 'book') B.open(B.Q.c, 'pest'); if (k === 'end') close() } }
  /* ---------- 진단 ---------- */
  // field = 내 농장의 밭에서 시작. 맞히면 그 작물의 병해충 피해가 사라진다
  B.ask = (c, field = 0) => { const P = LIT[c].pests; if (!P.length) return B.open(c, 'how'); const left = P.map((_, i) => i).filter(i => !done[key(c, i)]), L = (left.length ? left : P.map((_, i) => i)).filter(i => P.length < 2 || !B.Q || B.Q.c !== c || B.Q.i !== i), F = L.length ? L : left, i = F[Math.floor(Math.random() * F.length)]; B.Q = { c, i, field, ...quiz(c, i) }; step1() }
  const head = () => `<h2>${CROPS[B.Q.c].name} 병해충 진단</h2>${pts([['증상', B.Q.p.sign[0]], ['발생 조건', B.Q.p.when[0]]])}`
  const step1 = () => { open(`${head()}<h3>1. 병해충 이름 선택</h3>${B.Q.names.map(n => `<button class="btn" data-b="name:${n}">${n}</button>`).join('')}`); bind() }
  const step2 = () => { open(`${head()}<p class="mark ${B.Q.hit ? 'ok' : ''}">${B.Q.hit ? '진단 정답' : '진단 오답'}: ${B.Q.p.name}</p><h3>2. 방제 방법 선택</h3>${B.Q.means.map((m, i) => `<button class="btn" data-b="mean:${i}">${m.k}</button>`).join('')}`); bind() }
  const named = n => { B.Q.hit = n === B.Q.p.name; play(B.Q.hit ? 'found' : 'click'); step2() }
  const meant = i => {
    const Q = B.Q, m = Q.means[i], ok = Q.hit && m.ok; if (ok) { done[key(Q.c, Q.i)] = 1; ls.set(KEY, JSON.stringify(done)); play('found'); if (Q.field) X.cure(Q.c) }
    open(`<h2>${Q.p.name} 방제</h2><p class="mark ${ok ? 'ok' : ''}">${ok ? '진단과 방제 정답' : Q.hit ? '방제 오답' : m.ok ? '방제 정답, 진단 오답' : '진단과 방제 오답'}</p>${pts([['선택', m.ok ? m.k : `${m.k}(${m.of} 방제법)`], ...(Q.field ? [['내 농장', ok ? `${CROPS[Q.c].name}밭 병해충 피해 제거` : '피해 지속, 다시 진단 필요']] : [])])}<h3>증상과 발생 조건</h3>${rows([['증상', ...Q.p.sign], ['발생 조건', ...Q.p.when]])}<h3>방제 방법</h3>${rows(Q.p.ctrl)}<button class="btn main" data-b="${Q.field && ok ? 'end:' : 'again:'}">${Q.field && ok ? '내 농장으로 이동' : '다른 병해충 진단'}</button><button class="btn" data-b="book:">${CROPS[Q.c].name} 병해충 목록</button>`); bind(); const a = $('#dBody [data-b="again:"]'); if (a) a.onclick = () => B.ask(Q.c, Q.field)
  }
  B.done = () => Object.keys(done).length; return B
}
