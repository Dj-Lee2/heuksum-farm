import { Sim, CROPS, CODEX, SEASONS, DAYS, rotation } from './sim.js'
import { G, MASK, clamp, cx, height } from './land.js'
import { World } from './world.js'
import { I, PIC } from './icons.js'
import { wake, play, setSound } from './audio.js'
import { makeLab } from './lab.js'
import { makeExp } from './design.js'
import { makeGuide } from './guide.js'
import { makeBook } from './book.js'
import { makeMove } from './move.js'
import { makeFeed } from './feed.js'
import { makeTodo, todos } from './todo.js'
import { makeLog } from './log.js'
import { act, revert } from './undo.js'
import { pts, kv } from './copy.js'
const $ = s => document.querySelector(s), KEY = 'heuksum-1', DAY = 5
const ls = { get: k => { try { return localStorage.getItem(k) } catch { return null } }, set: (k, v) => { try { localStorage.setItem(k, v); return 1 } catch { return 0 } }, del: k => { try { localStorage.removeItem(k) } catch { } } }
let guide, book, todo, diary, feed, move, lab, exp, sim, world, speed = 1, clock = 0, tool = 'look', group = 'look', crop = 'bean', pickK = -1, soilKey = 'om', sound = ls.get('heuksum-snd') !== '0', saveBad = 0
const last = { land: 'till', sow: 'bean', care: 'compost' }
const GROUPS = [['look', '이동'], ['land', '만들기'], ['sow', '심기'], ['care', '돌보기'], ['harvest', '거두기']]
const TRAY = { land: [['till', '밭'], ['channel', '물길'], ['flower', '꽃띠'], ['clear', '지우기']], sow: Object.entries(CROPS).map(([k, c]) => [k, c.name]), care: [['compost', '퇴비'], ['mulch', '짚 덮기'], ['drain', '물떼기']] }
const SOIL = [['om', '유기물', ['#d9b98c', '#6b3f22']], ['nut', '양분', ['#e8dcc0', '#4f9a3f']], ['moist', '수분', ['#e7d3a8', '#2f7fc4']], ['bio', '생물', ['#dccdb8', '#c2457c']]]

// 지금 시험 밭에 있으면 그 진행을 맡은 쪽
let back = 1; const mode = () => lab && lab.on ? lab : exp && exp.on ? exp : null

// 화질: 저절로면 PC는 높음, 휴대폰은 보통에서 시작해 느리면 낮춘다
let qual = ls.get('heuksum-qual') || 'auto'; const setQual = () => world.quality(qual === 'auto' ? (world.mob ? 1 : 2) : +qual)
const LIGHTS = [['auto', '자동'], ['0', '아침'], ['1', '한낮'], ['2', '해질녘'], ['3', '달밤']], QUALS = [['auto', '자동'], ['2', '높음'], ['1', '보통'], ['0', '가볍게']]
const pickOne = (t, k, L, v) => `<h3>${t}</h3><div class="seg" role="group" aria-label="${t}">${L.map(([a, n]) => `<button data-m="${k}:${a}" aria-pressed="${a === v}">${n}</button>`).join('')}</div>`

/* ---------- 화면 틀 ---------- */
$('#dock').innerHTML = GROUPS.map(([k, n], i) => `<button data-g="${k}" aria-pressed="false" aria-keyshortcuts="${i + 1}">${I[k === 'look' ? 'walk' : k]}<span>${n}</span></button>`).join('')
$('#ramp').innerHTML = SOIL.map(([k, n, c]) => `<button data-r="${k}"><i style="background:linear-gradient(90deg,${c})"></i>${n}</button>`).join('')
document.querySelectorAll('[data-sp]').forEach(b => { b.innerHTML = I['p' + b.dataset.sp] })
$('#bSoil span').innerHTML = I.soil; $('#bCodex span').innerHTML = I.codex; $('#bLab span').innerHTML = I.lab; $('#bExp span').innerHTML = I.exp; $('#bMenu span').innerHTML = I.menu; $('#undo span').innerHTML = I.undo; $('#lIcon').innerHTML = I.breath
const press = (sel, f) => document.querySelectorAll(sel).forEach(b => b.setAttribute('aria-pressed', f(b)))
let toastT; const toast = t => { if (!t) return; const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 2200) }
// 지금 고른 농법에 딸린 글: 도구 줄 끝에 붙는다
const about = () => { const n = lab ? lab.count(tool, crop) : 0, nm = tool === 'sow' ? CROPS[crop].name : { compost: '퇴비', mulch: '짚 덮기', drain: '물떼기', flower: '꽃띠', harvest: '풋거름·거두기' }[tool]; return n && nm ? { n, nm } : null }
// 할 일: 개수는 계절 표시에, 고른 할 일의 밭에는 화살표
let task = ''
function chores() {
  if (!world || mode()) return; const L = todos(sim), t = L.find(x => x.id === task); if (!t) task = ''; world.todo = t && t.id !== 'sow' ? new Set(t.cells) : null; world.dirty = 1
  $('#sN').hidden = !L.length; $('#sN').textContent = L.length; $('#bSeason').setAttribute('aria-label', `${sim.year}년째 ${SEASONS[sim.season]}, 할 일 ${L.length}개`)
}
function toTask(t) {
  play('click'); if (t.go[0] === 'ask') return book.ask(sim.t[t.cells[0]].crop.s, 1); if (world.soil) soilView(null); const [g, v] = t.go; if (g === 'sow') last.sow = v; else if (v) last[g] = v; setGroup(g); task = t.id; chores()
  // 화면 밖이거나 단추에 가린 밭이면 그쪽으로 옮긴다
  const H = $('#top').getBoundingClientRect().bottom, B = $('#bottom').getBoundingClientRect().top; if (t.cells.some(k => { const [x, y] = world.screen(k); return x < 10 || x > innerWidth - 10 || y < H || y > B })) { const n = t.cells.length; world.view.x = t.cells.reduce((a, k) => a + cx(k % G), 0) / n; world.view.z = t.cells.reduce((a, k) => a + cx(Math.floor(k / G)), 0) / n + 0.6 }
  toast(`${t.name}: ${t.text}`)
}
function tray() {
  chores(); working()
  const L = TRAY[group] || [], a = about(), el = $('#tray'); el.hidden = !L.length && !a
  el.innerHTML = L.map(([k, n]) => { const off = group === 'sow' && !CROPS[k].sow.includes(sim.season), num = k === 'compost' ? Math.floor(sim.compost) : k === 'mulch' ? sim.straw : null; return `<button data-t="${k}" class="${off ? 'off' : ''}" aria-pressed="${k === (group === 'sow' ? crop : tool)}">${I[k]}<span>${n}</span>${off ? `<small>${CROPS[k].sow.map(s => SEASONS[s]).join('·')}</small>` : ''}${num === null ? '' : `<b>${num}</b>`}</button>` }).join('') + (a ? `<button id="note" aria-label="${a.nm} ${tool === 'sow' ? '재배 기술' : `연구 ${a.n}편`}">${I.note}<span>${tool === 'sow' ? '재배 기술' : `연구 ${a.n}편`}</span></button>` : '')
}
// 작업 중 표시: 무엇을 어디에 하는지와 끝내는 단추. 할 수 있는 칸은 밭 위에 보인다
const HOWTO = { till: ['밭 만들기', '풀밭 칸'], channel: ['물길 만들기', '개울에서 이어지는 칸'], flower: ['꽃띠 만들기', '풀밭 칸'], clear: ['지우기', '없앨 칸'], compost: ['퇴비 주기', '밭 칸'], mulch: ['짚 덮기', '밭 칸'], drain: ['물떼기', '벼논 칸'], harvest: ['거두기', '다 자란 칸'] }
function working() {
  const on = group !== 'look' && !mode(); world.work = on ? [tool, crop] : null; world.dirty = 1; document.body.classList.toggle('working', on); $('#work').hidden = !on; if (!on) return
  const [n, w] = tool === 'sow' ? [`${CROPS[crop].name} 심기`, '빈 밭 칸'] : HOWTO[tool], any = sim.t.some((_, k) => !sim.can(tool, k, crop)); $('#work p').innerHTML = `<b>${n}</b><span>${any ? `${w} 누르기·끌기` : '지금 가능한 칸 없음'}</span>`
}
// 심기를 고른 동안 빈 밭에 돌려짓기 표시를 띄운다
const plan = () => { world.plan = group === 'sow' ? crop : null; world.dirty = 1; document.body.classList.toggle('sowing', group === 'sow') }
function setGroup(g) { task = ''; group = g; if (g === 'sow') { tool = 'sow'; crop = last.sow; if (!CROPS[crop].sow.includes(sim.season)) crop = Object.keys(CROPS).find(k => CROPS[k].sow.includes(sim.season)) || crop } else tool = last[g] || g; press('#dock button', b => b.dataset.g === g); plan(); tray(); if (g !== 'look') card(-1); world.mark(-1); document.body.classList.toggle('looking', g === 'look'); if (g !== 'look' && !mode()) aside() }
// 아래 단추가 캐릭터를 가리면 그만큼 화면을 올린다
function aside() { const f = world.farm, y = world.at(f.x, f.z)[1], B = $('#bottom').getBoundingClientRect().top - 24; if (y > B && y < innerHeight + 200) pan(0, B - y) }
function hud() {
  const s = sim.season; if (hud.s !== s) { hud.s = s; $('#sIcon').innerHTML = I['s' + s]; if (group === 'sow') setGroup('sow') } $('#sName').textContent = `${sim.year}년째 ${SEASONS[s]}`; $('#life').textContent = Math.round(sim.life); $('#cN').textContent = `${sim.found.length}/5`; tray(); if (pickK >= 0) card(pickK)
}
function setSpeed(v) { speed = v; press('[data-sp]', b => +b.dataset.sp === v) }
function soilView(v) { world.soil = v; world.dirty = 1; $('#ramp').hidden = !v; $('#bSoil').setAttribute('aria-pressed', !!v); press('#ramp button', b => b.dataset.r === v); if (v) soilKey = v }

/* ---------- 흙 단면 카드 ---------- */
const NEXT = { rice: '벼 앞그루: 고추 수량 15.4% 증가', bean: '콩 앞그루: 다음 작물 수량 평균 20% 증가', cabbage: '배추 앞그루: 다른 작물로 돌려짓기 권장', potato: '감자 앞그루: 배추 수량 약 24% 증가', pepper: '고추 앞그루: 감자·고추 외 작물로 2년 이상 돌려짓기 권장', garlic: '마늘 앞그루: 마늘-고추 5년 반복 시 장해 심화', rye: '호밀 앞그루: 배추·감자·고추 재배에 유리' }
function say(t) {
  const c = t.crop, R = c && rotation(t.hist, c.s); if (c && c.s === 'rice' && t.moist < 55) return '물 부족: 물길 옆 재배 필요'
  if (c && c.dry) return '물떼기: 메탄 60.5% 감소'
  if (R && R.mark < 0) return R.why
  if (t.moist < 26) return '건조: 물길 또는 짚 덮기 필요'
  if (c && c.pest > 0.35) return '해충 증가: 꽃띠로 천적 유인'
  if (t.nut > 80) return '양분 과다: 퇴비 중단 시 해충 감소'
  if (c && t.nut < CROPS[c.s].need * 0.6) return '양분 부족: 생육 지연'
  if (c && c.s === 'garlic' && sim.season === 3 && t.mulch < 0.1) return '저온: 짚 덮기로 겨울 생육 유지'
  if (R && R.why) return R.why
  if (!c && t.hist[0]) return NEXT[t.hist[0]]
  if (t.bio > 55) return '토양 생물: 풍부'
  if (t.om < 24) return '유기물 부족: 단단한 흙'
  if (!c && t.mulch < 0.1) return '맨흙: 비에 의한 양분 유실'
  return '토양 상태: 회복 중'
}
function section(cv, t) {
  const w = cv.clientWidth || 260, h = cv.clientHeight || 118, d = Math.min(2, devicePixelRatio || 1); cv.width = w * d; cv.height = h * d; const x = cv.getContext('2d'); x.scale(d, d); let sd = 9; const R = () => (sd = sd * 16807 % 2147483647) / 2147483647, mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), rgb = a => `rgb(${a.map(Math.round)})`
  const y0 = h * 0.4, k = clamp((t.om - 5) / 62), topc = mix([184, 146, 102], [62, 38, 24], k), low = mix([204, 170, 124], [120, 80, 50], k * 0.8); x.fillStyle = '#dff0f2'; x.fillRect(0, 0, w, h); const g = x.createLinearGradient(0, y0, 0, h); g.addColorStop(0, rgb(topc)); g.addColorStop(0.3 + k * 0.45, rgb(topc)); g.addColorStop(1, rgb(low)); x.fillStyle = g; x.beginPath(); x.moveTo(0, h); x.lineTo(0, y0); for (let i = 0; i <= w; i += 4) x.lineTo(i, y0 + Math.sin(i * 0.09) * 1.6); x.lineTo(w, h); x.fill()
  for (let i = 0; i < 70; i++) { const px = R() * w, py = y0 + 6 + R() * (h - y0), s = 1 + R() * 2.4; x.fillStyle = R() < k ? 'rgba(30,18,10,.55)' : 'rgba(255,238,206,.32)'; x.beginPath(); x.ellipse(px, py, s * 1.4, s, R() * 3, 0, 7); x.fill() }
  if (t.moist > 30) { x.fillStyle = 'rgba(120,190,230,.75)'; for (let i = 0; i < (t.moist - 25) / 5; i++) { x.beginPath(); x.arc(R() * w, y0 + 10 + R() * (h - y0 - 12), 1.8, 0, 7); x.fill() } }
  const c = t.crop, n = 3; if (c) for (let i = 0; i < n; i++) { const px = w * (i + 0.5) / n, gr = Math.min(1, c.g), L = 8 + gr * (h - y0) * 0.62; x.strokeStyle = '#f1e2c2'; x.lineCap = 'round'; for (let r = 0; r < 5; r++) { x.lineWidth = r === 2 ? 2.2 : 1.3; x.beginPath(); x.moveTo(px, y0); const e = px + (r - 2) * (4 + gr * 9); x.quadraticCurveTo(px + (r - 2) * 3, y0 + L * 0.5, e, y0 + L * (1 - Math.abs(r - 2) * 0.17)); x.stroke(); if (c.s === 'potato' && gr > 0.45 && r !== 2) { x.fillStyle = '#e0b878'; x.beginPath(); x.ellipse(e, y0 + L * 0.62, 3 + gr * 4, 2.4 + gr * 3, r, 0, 7); x.fill() } if (c.s === 'bean' && gr > 0.35 && t.bio > 20 && r !== 2) { x.fillStyle = '#f0909e'; x.beginPath(); x.arc((px + e) / 2, y0 + L * 0.5, 2.6, 0, 7); x.fill() } if (t.bio > 54 && c.s !== 'cabbage') { x.strokeStyle = 'rgba(255,255,255,.8)'; x.lineWidth = 0.8; x.beginPath(); x.moveTo(e, y0 + L * 0.8); x.lineTo(e + (r - 2) * 7, y0 + L * 0.95 + 5); x.stroke(); x.strokeStyle = '#f1e2c2' } } if (c.s === 'garlic' && gr > 0.4) { x.fillStyle = '#fbf2ec'; x.beginPath(); x.ellipse(px, y0 + 6, 4 + gr * 5, 3 + gr * 5, 0, 0, 7); x.fill() } const H = 6 + gr * y0 * 0.72, col = gr > 0.95 && c.s !== 'cabbage' && c.s !== 'pepper' ? '#d9ae43' : '#5da647'; x.strokeStyle = col; x.fillStyle = col; if (c.s === 'cabbage') { x.beginPath(); x.ellipse(px, y0 - H * 0.42, H * 0.5, H * 0.48, 0, 0, 7); x.fill(); x.fillStyle = '#d3eaa4'; x.beginPath(); x.ellipse(px, y0 - H * 0.42, H * 0.28, H * 0.38, 0, 0, 7); x.fill() } else { x.lineWidth = 2; for (const q of [-1, 0, 1]) { x.beginPath(); x.moveTo(px, y0); x.quadraticCurveTo(px + q * 2, y0 - H * 0.6, px + q * H * 0.36, y0 - H * (1 - Math.abs(q) * 0.2)); x.stroke(); if (c.s === 'bean') { x.beginPath(); x.ellipse(px + q * H * 0.32, y0 - H * (0.9 - Math.abs(q) * 0.3), 5 * gr + 2, 3 * gr + 1.4, q, 0, 7); x.fill() } if (c.s === 'pepper' && gr > 0.62) { x.fillStyle = gr > 0.88 ? '#de3524' : '#5f9f3c'; x.beginPath(); x.ellipse(px + q * H * 0.3 + 3, y0 - H * (0.66 - Math.abs(q) * 0.2), 2.4, 7, 0.2, 0, 7); x.fill() } } } }
  if (t.mulch > 0.08) { x.strokeStyle = '#d9b25a'; x.lineWidth = 2; for (let i = 0; i < 34 * t.mulch; i++) { const px = R() * w, a = (R() - 0.5) * 0.5; x.beginPath(); x.moveTo(px, y0 - R() * 4); x.lineTo(px + 14, y0 - R() * 4 + a * 8); x.stroke() } }
  const m = t.bio > 30 && t.om > 26 ? Math.min(4, Math.floor((t.bio - 18) / 12)) : 0; for (let i = 0; i < m; i++) { const px = w * (0.14 + i * 0.25), py = y0 + (h - y0) * (0.45 + 0.32 * (i % 2)); x.strokeStyle = '#e8a08f'; x.lineWidth = 4; x.beginPath(); x.moveTo(px, py); x.bezierCurveTo(px + 7, py - 9, px + 12, py + 9, px + 22, py - 2); x.stroke() }
}
function card(k) {
  const t = k >= 0 && sim.t[k], el = $('#card'); if (!t || t.k !== 'bed') { pickK = -1; el.hidden = true; if (world) world.mark(-1); return } pickK = k; const c = t.crop
  if (el.hidden || !el.firstChild) { el.innerHTML = `<canvas></canvas><button class="x" aria-label="닫기">${I.x}</button><h2></h2><p></p><div class="hist"></div><dl>${SOIL.map(([q, n, col]) => `<dt>${n}</dt><div class="bar"><i data-b="${q}" style="background:${col[1]}"></i></div><dd data-v="${q}"></dd>`).join('')}</dl><button class="go" hidden></button>`; el.hidden = false; el.querySelector('.x').onclick = () => card(-1) }
  const go = el.querySelector('.go'), sick = c && c.pest > 0.35 && c.s !== 'rye'; go.hidden = !c; if (c) { go.textContent = sick ? '병해충 진단' : `${CROPS[c.s].name} 재배 기술`; go.classList.toggle('sick', !!sick); go.onclick = () => sick ? book.ask(c.s, 1) : book.open(c.s, 'cal') }
  el.querySelector('h2').textContent = c ? `${CROPS[c.s].name} · ${`생육 ${Math.floor(Math.min(1, c.g) * 100)}%`}` : '빈 밭'; el.querySelector('p').innerHTML = kv(say(t)); el.querySelector('.hist').textContent = t.hist.length ? '앞 작물 ' + [...t.hist].reverse().map(h => CROPS[h].name).join(' → ') : '앞 작물 없음'; for (const [q] of SOIL) { el.querySelector(`[data-b=${q}]`).style.width = t[q] + '%'; el.querySelector(`[data-v=${q}]`).textContent = Math.round(t[q]) } section(el.querySelector('canvas'), t); world.mark(k)
}

/* ---------- 창 ---------- */
const dlg = $('#dlg'); let held = null
const open = h => { if (held === null) held = speed; setSpeed(0); $('#dBody').innerHTML = `<button class="x" aria-label="닫기">${I.x}</button>` + h; $('#dBody .x').onclick = () => dlg.close(); if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0 }
dlg.addEventListener('close', () => { if (held !== null) { setSpeed(held); held = null } }); dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close() })
// 도감 창은 두 쪽: 생물 도감과 재배 일지
const tabs = v => `<div class="seg" role="group" aria-label="도감 종류">${[['codex', '생물 도감'], ['log', '재배 일지']].map(([k, n]) => `<button data-tab="${k}" aria-pressed="${k === v}">${n}</button>`).join('')}</div>`, tabbed = () => { $('#dBody').onclick = e => { const t = e.target.dataset?.tab; if (t) { play('click'); t === 'log' ? diary.open() : codex() } } }
const codex = () => { open(`<h2>흙 생물 도감</h2>${tabs('codex')}<ul class="cx">${CODEX.map(c => { const y = sim.found.includes(c.id); return `<li class="${y ? '' : 'no'}">${PIC[c.id]}<div><b>${y ? c.name : '미발견'}</b>${pts(y ? c.text : [['조건', c.hint]], 'tiny')}</div></li>` }).join('')}</ul><div class="store">${Object.entries(sim.basket).map(([k, n]) => `<span><b>${n}</b>${CROPS[k].name}</span>`).join('')}<span><b>${sim.green}</b>풋거름</span></div>`); tabbed() }
const HELP = [
  ['농사', [['계절 할 일', '왼쪽 위 계절 표시를 눌러 확인'], ['이동', '빈 땅을 눌러 걷기, 밭을 눌러 흙 속 상태 확인'], ['작업', '만들기·심기·돌보기·거두기에서 흰 칸을 누르거나 끌기<br>끝나면 완료 단추로 이동 복귀'], ['만들기', '농로 안쪽 풀밭을 밭으로 전환, 물길은 개울이나 다른 물길에 연결'], ['심기', '봄·여름 벼·콩·고추<br>봄 감자<br>봄~가을 배추<br>가을 마늘<br>가을·겨울 호밀'], ['돌려짓기', '초록 잎은 적합한 자리, 붉은 가위표는 병 위험 자리'], ['돌보기', '퇴비로 양분·유기물 공급, 짚으로 수분 유지'], ['거두기', '다 자란 작물 수확, 호밀은 베어 풋거름으로 활용'], ['되돌리기', '방금 한 손질부터 차례로 20번까지 취소']]],
  ['화면 조작', [['걷기', '방향키·WASD, 휴대폰은 조이스틱<br>이동에서 땅을 누르면 그곳까지 이동'], ['한 손가락', '밭 구역 밖을 끌어 회전, 이동에서는 어디서나'], ['두 손가락', '이동, 확대·축소'], ['마우스', '오른쪽 버튼으로 회전, 휠로 확대·축소']]],
  ['학습', [['재배 일지', '계절마다 심은 것과 거둔 것, 흙 변화'], ['재배 기술', '작물별 재배력, 심는 간격, 병해충 방제'], ['병해충 진단', '증상으로 이름과 방제 방법 선택'], ['거름 계산', '연구 창에서 퇴비·풋거름의 양분을 시비량과 비교'], ['연구 시험', '결과 예상 후 시험 밭에서 확인'], ['시험 설계', '배치와 반복 수를 정해 모의시험 진행'], ['자리 변경', '시험구 두 곳을 차례로 선택']]],
  ['수치 기준', [['수확 지수', '연구 수치 적용, 여러 효과는 곱으로 계산'], ['흙·생육 속도', '게임 설정값']]],
  ['그림 출처', [['이삭이·새싹이', '농촌진흥청 캐릭터(rda.go.kr), 공공누리 제4유형<br>걷는 모습은 원본을 오려 게임용으로 편집']]]]
const help = () => open(`<h2>게임 방법</h2>${HELP.map(([t, L]) => `<h3>${t}</h3>${pts(L)}`).join('')}`)
// 사진: 받은 그림을 파일로 내려받는다
async function photo() { try { const b = await world.photo(); if (!b) throw 0; const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `흙숨농장_${sim.year}년째_${SEASONS[sim.season]}.png`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 8000); toast('사진 저장 완료') } catch { toast('사진 저장 불가: 다른 브라우저 필요') } }
function menu() {
  open(`<h2>메뉴</h2><button class="btn" data-m="guide">처음 안내</button><button class="btn" data-m="help">게임 방법</button><button class="btn" data-m="log">재배 일지</button><button class="btn" data-m="photo">화면 사진 저장</button><button class="btn" data-m="move">농장 옮기기</button><button class="btn" data-m="snd">소리 ${sound ? '끄기' : '켜기'}</button>${pickOne('빛', 'li', LIGHTS, world.light)}${pickOne('화질', 'qu', QUALS, qual)}${pts([['현재 화면', `1초에 ${fps || '–'}장, ${['가볍게', '보통', '높음'][world.level]}`]], 'tiny')}<button class="btn warn" data-m="new">새 농장 시작</button>`)
  $('#dBody').onclick = e => { const m = e.target.dataset?.m; if (m === 'help') help(); if (m === 'log') diary.open(); if (m === 'move') move.open(); if (m === 'photo') { dlg.close(); photo() } if (m === 'guide') { dlg.close(); setGroup('look'); card(-1); guide.start() } if (m === 'snd') { sound = !sound; setSound(sound); ls.set('heuksum-snd', sound ? '1' : '0'); menu() } if (m?.startsWith('li:')) { world.light = m.slice(3); ls.set('heuksum-light', world.light); menu() } if (m?.startsWith('qu:')) { qual = m.slice(3); ls.set('heuksum-qual', qual); setQual(); menu() } if (m === 'new') open('<h2>새 농장 시작</h2><dl class="pt"><dt>현재 농장</dt><dd>이전 농장으로 보관, 농장 옮기기에서 되돌리기</dd></dl><button class="btn warn" data-m="yes">새 농장 시작</button><button class="btn" data-m="no">현재 농장 유지</button>'); if (m === 'no') dlg.close(); if (m === 'yes') { move.stash(); ls.del(KEY); begin(new Sim(1 + Math.random() * 1e6 | 0).start()); dlg.close() } }
}
let foundT; function found(id) { const c = CODEX.find(q => q.id === id), el = $('#found'); el.innerHTML = `${PIC[id]}<div><b>${c.name} 발견</b>${pts(c.text, 'tiny')}</div><button class="x" aria-label="닫기">${I.x}</button>`; el.hidden = false; el.querySelector('.x').onclick = () => { el.hidden = true }; clearTimeout(foundT); foundT = setTimeout(() => { el.hidden = true }, 9000); play('found') }

/* ---------- 손질 ---------- */
const FX = { till: ['#8a5f3c', '#a97b50'], channel: ['#7fd0ea', '#8a5f3c'], flower: ['#ff9fb8', '#ffd35c', '#b79bf2'], clear: ['#b9c9a0'], sow: ['#c9ec8a', '#8a5f3c'], compost: ['#4a3222', '#7a5233'], drain: ['#7fd0ea', '#cfeefa'], mulch: ['#e6c878', '#f0d994'], rice: ['#eec04c', '#d8b449'], bean: ['#b98d4c', '#8fb84c'], potato: ['#d9ae6c', '#8a5f3c'], pepper: ['#e0301e', '#4c9a44'], garlic: ['#fbf4ea', '#ecd9e2'], cabbage: ['#cfe89f', '#7dbb55'], rye: ['#9bd36c', '#d9c178'] }
let stroke = null
// 되돌리기: 한 번 끌어 한 손질을 한 묶음으로 스무 번까지
const past = [], WORK = { till: '밭 만들기', channel: '물길', flower: '꽃띠', clear: '지우기', compost: '퇴비', mulch: '짚 덮기', drain: '물떼기', harvest: '거두기' }, undoable = () => { $('#undo').disabled = !past.length }
function undo() {
  if (mode() || stroke || !past.length) return; const h = past.pop(), r = revert(sim, h); undoable(); if (!r.n) { play('click'); return toast(`되돌리기 불가: ${h.name} 뒤 밭 상태 변화`) }
  for (const { k } of h.L) { const t = sim.t[k]; world.vg[k] = t ? t.k === 'flower' ? t.g : t.crop ? t.crop.g : 0 : 0 } $('#harv').hidden = true; if (r.geo) world.refresh(r.water); else world.dirty = 1; play('click'); toast(`되돌리기: ${h.name} ${r.n}칸`); hud(); save()
}
// 거둔 뒤: 어떤 연구 때문에 이만큼인지 보여 준다
let harvT; function harvest(H) {
  const el = $('#harv'), by = {}; for (const h of H) (by[h.crop] ??= []).push(h); const [c, A] = Object.entries(by).sort((a, b) => b[1].length - a[1].length)[0], avg = Math.round(A.reduce((a, h) => a + h.E.index, 0) / A.length), m = new Map(); for (const h of A) { for (const e of h.E.out) m.set(e.id + e.m, [e.name, (e.m > 1 ? '+' : '') + Math.round((e.m - 1) * 100) + '%', e.id]); for (const e of h.E.notes) m.set(e.name, [e.name, '', e.id]) }
  el.innerHTML = `<button class="x" aria-label="닫기">${I.x}</button><h2>${CROPS[c].name} ${A.length}칸 · 수확 지수 ${avg}</h2><button class="open">자세히</button><p><b>기준</b> 거름 없이 이어 지은 밭 = 100</p><ul>${m.size ? [...m.values()].map(([n, v, id]) => `<li><button data-id="${id}"><span>${n}</span><b>${v}</b><em>연구</em></button></li>`).join('') : '<li class="none">적용된 증수 농법 없음</li>'}</ul>`
  // 폰에서는 밭을 가리지 않게 한 줄로 접어 둔다
  el.classList.toggle('mini', innerWidth <= 760); el.hidden = false; el.onclick = e => { if (e.target.closest('.x')) el.hidden = true; if (e.target.closest('.open')) { el.classList.remove('mini'); clearTimeout(harvT) } const b = e.target.closest('[data-id]'); if (b) lab.read(b.dataset.id) }; clearTimeout(harvT); harvT = setTimeout(() => { el.hidden = true }, 14000)
}
function apply(k) {
  if (k < 0 || !stroke || stroke.seen.has(k)) return; stroke.seen.add(k); const M = mode(); if (M) return M.apply(k); const t0 = sim.t[k], step = stroke.step ??= { L: [], name: tool === 'sow' ? `${CROPS[crop].name} 심기` : WORK[tool] }, r = act(sim, step, tool, k, crop); if (!r.ok) { if (r.why && !stroke.n && !stroke.said) { stroke.said = 1; toast(r.why) } return }
  if (r.E) (stroke.h ??= []).push(r); if (!stroke.n++) { past.push(step); if (past.length > 20) past.shift(); undoable() } const x = cx(k % G), z = cx(Math.floor(k / G)), key = r.crop || tool; world.burst(x, height(x, z) + 0.25, z, FX[key], r.crop ? 18 : 11, r.crop ? 2.8 : 2); if (stroke.n % 2 === 1) play(r.crop ? (r.crop === 'rye' ? 'rye' : 'harvest') : tool); world.walkTo(k, 1); if (r.why && !stroke.said) { stroke.said = 1; toast(r.why) } if (r.much) toast('양분 과다: 퇴비 중단 필요'); if (tool === 'harvest') world.vg[k] = 0
  const shape = tool === 'channel' || (tool === 'clear' && t0 && t0.k === 'channel'), geo = ['till', 'flower', 'channel', 'clear'].includes(tool); if (geo) world.refresh(shape); else world.dirty = 1; tray(); save()
}
const save = () => { if (mode()) return; if (!ls.set(KEY, sim.save()) && !saveBad) { saveBad = 1; toast('저장 불가: 브라우저 저장 공간 확인 필요') } }

/* ---------- 입력 ---------- */
const cv = $('#gl'), P = new Map(); let gest = null
const turn = (dx, dy) => { world.view.yaw -= dx * 0.006; world.view.pitch += dy * 0.004 }, pan = (dx, dy) => { const V = world.view, s = V.dist * world.fit * 0.00115 * (700 / innerHeight), c = Math.cos(V.yaw), n = Math.sin(V.yaw), b = dy / Math.max(0.45, Math.sin(V.pitch)); V.x -= (dx * c + b * n) * s; V.z -= (-dx * n + b * c) * s }
const startTool = p => { p.mode = 'paint'; stroke = { seen: new Set(), n: 0 }; const h = world.pick(p.sx, p.sy); if (h) { spot(h.k); apply(h.k) } }
// 가리킨 칸: 되면 흰 테두리, 안 되면 붉은 가위표
const spot = k => mode() ? world.mark(MASK[k] === 1 ? k : -1) : world.mark(k, !sim.can(tool, k, crop))
cv.addEventListener('pointerdown', e => {
  wake(); try { cv.setPointerCapture(e.pointerId) } catch { } const p = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, mv: 0, mode: 'tap' }; P.set(e.pointerId, p)
  if (P.size === 2) { for (const q of P.values()) { clearTimeout(q.tm); q.mode = 'two' } stroke = null; world.mark(pickK); const [a, b] = [...P.values()]; gest = { d: Math.hypot(a.x - b.x, a.y - b.y), a: Math.atan2(b.y - a.y, b.x - a.x), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; return }
  if (P.size > 2) return; if (e.button === 2) { p.mode = 'turn'; return } if (e.button === 1 || e.shiftKey) { p.mode = 'pan'; return }
  if (tool === 'look' && !mode()) return; const h = world.pick(p.x, p.y); if (!h || h.k < 0) { p.mode = 'turn'; return } if (!mode()) spot(h.k); if (e.pointerType === 'touch') { p.mode = 'wait'; p.tm = setTimeout(() => { if (p.mode === 'wait') startTool(p) }, 110) } else startTool(p)
})
cv.addEventListener('pointermove', e => {
  const p = P.get(e.pointerId); if (!p) { if (e.pointerType === 'mouse' && (tool !== 'look' || mode())) { const h = world.pick(e.clientX, e.clientY); h ? spot(h.k) : world.mark(-1) } return }
  const dx = e.clientX - p.x, dy = e.clientY - p.y, ox = p.x, oy = p.y; p.x = e.clientX; p.y = e.clientY; p.mv += Math.abs(dx) + Math.abs(dy)
  if (p.mode === 'two' && gest && P.size === 2) { const [a, b] = [...P.values()], d = Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)), an = Math.atan2(b.y - a.y, b.x - a.x), x = (a.x + b.x) / 2, y = (a.y + b.y) / 2, da = Math.atan2(Math.sin(an - gest.a), Math.cos(an - gest.a)); world.view.dist *= gest.d / d; world.view.yaw += da; pan(x - gest.x, y - gest.y); gest = { d, a: an, x, y }; world.farm.follow = 0; return }
  if (p.mode === 'tap' && p.mv > 8) p.mode = 'turn'; if (p.mode === 'wait' && p.mv > 10) { clearTimeout(p.tm); startTool(p) }
  if (p.mode === 'turn') turn(dx, dy); else if (p.mode === 'pan') pan(dx, dy); else if (p.mode === 'paint' && stroke) { const n = Math.ceil(Math.hypot(dx, dy) / 8); for (let i = 1; i <= n; i++) { const h = world.pick(ox + dx * i / n, oy + dy * i / n); if (h) { if (i === n) { const no = !mode() && !stroke.seen.has(h.k) && sim.can(tool, h.k, crop); world.mark(MASK[h.k] === 1 ? h.k : -1, !no) } apply(h.k) } } }
})
const up = e => { const p = P.get(e.pointerId); P.delete(e.pointerId); if (!p) return; if (P.size < 2) gest = null; clearTimeout(p.tm); if (e.type === 'pointercancel') { stroke = null; return } if (p.mode === 'wait') startTool(p); if (p.mode === 'tap') { const h = world.pick(p.x, p.y); if (h && sim.t[h.k]?.k === 'bed') { card(h.k); world.walkTo(h.k); play('click') } else { card(-1); if (h && !mode()) { const q = world.goTo(h.x, h.z); play('click'); if (!q || Math.hypot(q[0] - h.x, q[1] - h.z) > 0.9) toast('갈 수 없는 곳: 가까운 자리까지 이동') } } } if (p.mode === 'paint' || p.mode === 'wait') { if (stroke && stroke.h) { harvest(stroke.h); world.farm.joy = 2.4 } if (stroke && !mode() && !stroke.n && !stroke.said) { const h = world.pick(p.x, p.y); if (h) toast(sim.can(tool, h.k, crop)) } if (tool === 'channel' && !mode() && stroke && stroke.n && [...stroke.seen].every(k => !sim.t[k]?.wet)) toast('물 없음: 개울까지 물길 연결 필요'); stroke = null; if (e.pointerType !== 'mouse') world.mark(-1) } }
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('contextmenu', e => e.preventDefault())
cv.addEventListener('wheel', e => { e.preventDefault(); world.view.dist *= Math.exp(clamp(e.deltaY * (e.deltaMode ? 30 : 1), -160, 160) * 0.0012) }, { passive: false })
$('#dock').onclick = e => { const b = e.target.closest('button'); if (b) { wake(); play('click'); setGroup(b.dataset.g) } }
$('#tray').onclick = e => { const b = e.target.closest('button'); if (!b) return; const k = b.dataset.t; play('click'); if (!k) return tool === 'sow' ? book.open(crop, 'cal') : lab.about(tool, crop, about().nm); if (group === 'sow') { crop = k; last.sow = k; plan() } else { tool = k; last[group] = k } tray() }
$('#ramp').onclick = e => { const b = e.target.closest('button'); if (b) soilView(b.dataset.r) }
document.querySelectorAll('[data-sp]').forEach(b => { b.onclick = () => setSpeed(+b.dataset.sp) })
$('#undo').onclick = undo; $('#work button').onclick = () => { play('click'); setGroup('look') }; $('#bSoil').onclick = () => soilView(world.soil ? null : soilKey); $('#bCodex').onclick = codex; $('#bSeason').onclick = () => todo.open(); $('#bLab').onclick = () => lab.list(); $('#bExp').onclick = () => exp.home(); $('#bMenu').onclick = menu
// 걷기: 방향키·WASD와 휴대폰 조이스틱
const KEYS = { ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1] }, downs = new Set(), stick = $('#stick'); let push = [0, 0]
const drive = () => { if (dlg.open || mode() || document.body.classList.contains('titled')) { downs.clear(); push = [0, 0] } let [a, b] = push; for (const k of downs) { a += KEYS[k][0]; b += KEYS[k][1] } const n = Math.max(1, Math.hypot(a, b)); world.steer(a / n, b / n) }
const nub = (a, b) => { push = [a, b]; stick.firstElementChild.style.translate = `${a * 30}px ${b * 30}px` }
const tilt = e => { const r = stick.getBoundingClientRect(), a = (e.clientX - r.x - r.width / 2) / 38, b = (e.clientY - r.y - r.height / 2) / 38, n = Math.hypot(a, b); n < 0.18 ? nub(0, 0) : nub(a / Math.max(1, n), b / Math.max(1, n)) }
stick.addEventListener('pointerdown', e => { wake(); stick.setPointerCapture(e.pointerId); stick.dataset.on = 1; card(-1); tilt(e) }); stick.addEventListener('pointermove', e => { if (stick.dataset.on) tilt(e) }); for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) stick.addEventListener(k, () => { delete stick.dataset.on; nub(0, 0) })
addEventListener('keyup', e => downs.delete(e.code)); addEventListener('blur', () => { downs.clear(); nub(0, 0) })
addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.code === 'KeyZ' && !dlg.open && !document.body.classList.contains('titled')) { e.preventDefault(); return undo() } if (dlg.open || mode() || document.body.classList.contains('titled') || e.ctrlKey || e.metaKey) return; const n = +e.key; if (n >= 1 && n <= 5) setGroup(GROUPS[n - 1][0]); else if (e.key === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); setSpeed(speed ? 0 : 1) } else if (e.key === 'Escape') { card(-1); setGroup('look') } else if (KEYS[e.code]) { e.preventDefault(); downs.add(e.code) } })
addEventListener('resize', () => world && world.resize()); addEventListener('pagehide', () => sim && !document.body.classList.contains('titled') && save())

/* ---------- 흐름 ---------- */
function events() { for (const e of sim.ev.splice(0)) { if (e.type === 'season') { world.setSeason(e.s); play('season') } if (e.type === 'found') found(e.id); if (e.type === 'frosted') toast('서리 피해: 시든 작물은 흙으로 환원') } }
function begin(s) { past.length = 0; undoable(); sim = s; if (world) { world.calm = !!mode(); world.sim = s; world.vg.fill(0); world.life = s.life; world.setSeason(s.season); world.refresh(1) } clock = 0; hud.s = -1; hud(); setGroup('look'); card(-1); $('#found').hidden = true }
let fps = 0, gT = 0, t0 = 0, slow = 0, cnt = 0
function loop(now) {
  requestAnimationFrame(loop); const raw = (now - t0) / 1000, dt = clamp(raw, 0.001, 0.1); t0 = now
  if (document.body.classList.contains('titled')) world.view.yaw += dt * 0.05
  else if (mode()) mode().frame(Math.min(raw, 0.5)); else if (speed) { clock += Math.min(raw, 0.5) * speed; let ch = 0; while (clock >= DAY) { clock -= DAY; sim.tick(); ch = 1 } if (ch) { events(); hud(); world.dirty = 1; save() } }
  if (!mode() && now - gT > 250) { gT = now; guide.tick() }
  $('#sBar').style.width = ((sim.day % DAYS + clock / DAY) / DAYS * 100).toFixed(1) + '%'; drive(); world.frame(dt)
  if (raw < 0.5) { slow += raw; if (++cnt === 60) { fps = Math.round(cnt / slow); if (slow / cnt > 0.03 && qual === 'auto' && world.level) world.quality(world.level - 1); else if (slow / cnt > 0.03 && world.ratio > 0.8) { world.ratio = Math.max(0.8, world.ratio * 0.8); world.r.setPixelRatio(world.ratio); world.resize() } slow = cnt = 0 } }
}
try {
  let old = null; const raw = ls.get(KEY); if (raw) try { old = Sim.load(raw) } catch { old = null }
  sim = old || new Sim(1 + Math.random() * 1e6 | 0).start(); sim.life = sim.beds().reduce((a, t) => a + t.bio, 0) / Math.max(1, sim.beds().length); setSound(sound); world = new World(cv, sim); world.light = ls.get('heuksum-light') || 'auto'; setQual(); setSpeed(1)
  const home = () => Object.assign(world.view, { yaw: 0.42, pitch: 0.74, dist: innerWidth < innerHeight ? 17 : 25, y: 0.9, x: 0, z: 0.6 })
  const tools = { $, I, ls, open, close: () => dlg.open && dlg.close(), toast, world, play, begin, sim: () => sim, home: () => { home(); lab.inside = exp.inside = 0; held = null; setSpeed(back) }, setSpeed: v => { if (!mode() || !mode().inside) { back = held ?? speed; if (mode()) mode().inside = 1 } held = null; setSpeed(v) }, book: () => book.open(), feed: () => feed.open(), read: id => lab.read(id), cure: s => { sim.cure(s); save(); hud() }, burst: (k, key) => { const x = cx(k % G), z = cx(Math.floor(k / G)); world.burst(x, height(x, z) + 0.25, z, FX[key], 12, 2.2) }, exp: () => exp.home() }; lab = makeLab(tools); exp = makeExp(tools); book = makeBook(tools); feed = makeFeed(tools); diary = makeLog({ ...tools, tabs, tabbed }); todo = makeTodo({ ...tools, go: toTask }); move = makeMove({ ...tools, load: s => { begin(Sim.load(s)); save() } }); guide = makeGuide({ $, sim: () => sim, group: () => group, tool: () => tool, crop: () => crop, speed: () => speed || held || 0, carding: () => pickK >= 0, opened: () => dlg.open && /시험 설계|연구 시험/.test($('#dBody h2')?.textContent || ''), step: () => play('found'), ended: ok => { ls.set('heuksum-guide', '1'); if (ok) toast('안내 완료') } }); hud(); setGroup('look')
  // 농촌진흥청 캐릭터 그림: 공개 저장소에는 파일이 없으므로 받아졌을 때만 보인다
  const isak = $('#isak img'); isak.onload = () => { $('#isak').hidden = false; document.body.classList.add('isak') }; isak.src = 'img/isak-farm.webp'
  $('#go').innerHTML = `<button class="btn main">${old ? '이어하기' : '시작하기'}</button>`; $('#go .btn').onclick = () => { wake(); play('season'); document.body.classList.remove('titled'); home(); if (!old && !ls.get('heuksum-guide')) guide.start() }
  globalThis.heuksum = { lab, exp, book, get sim() { return sim }, world, setSpeed, events, hud }
  requestAnimationFrame(n => { t0 = n; loop(n); setTimeout(() => $('#load').classList.add('off'), 250) })
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); $('#load').classList.remove('off'); $('#load').textContent = '화면 중단: 새로고침 필요' })
} catch (e) { console.error(e); $('#load').textContent = '3D 화면 실행 불가: 다른 브라우저 필요' }
