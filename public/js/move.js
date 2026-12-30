// 농장 옮기기: 농장과 학습 기록을 파일이나 글자로 내보내고 다시 가져온다.
// 가져오는 자료는 믿지 않는다. clean()이 아는 값만 새로 만들어 담으므로 모르는 글자는 화면에 닿지 않는다
import { CROPS, CODEX, SEASONS, DAYS } from './sim.js'
import { G, MASK } from './land.js'
import { TRIALS } from './studies.js'
import { LIT } from './lit.js'
import { pts } from './copy.js'
const MAX = 1e6, PRE = 'HS1.', bad = why => { throw new Error(why) }
const num = (v, lo, hi) => typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : bad('숫자 오류'), int = (v, lo, hi) => Math.round(num(v, lo, hi)), has = (o, k) => typeof k === 'string' && Object.hasOwn(o, k), obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {}
const WORD = /^[a-z0-9_-]{0,20}$/i, kind = s => has(CROPS, s) ? s : bad('작물 오류')
function tile(x) {
  if (x.k === 'channel') return { k: 'channel', wet: false }
  if (x.k === 'flower') return { k: 'flower', g: num(x.g, 0, 1) }
  if (x.k !== 'bed') bad('칸 오류')
  const t = { k: 'bed' }; for (const q of ['om', 'nut', 'moist', 'bio']) t[q] = num(x[q], 0, 100)
  t.mulch = num(x.mulch, 0, 1); t.last = x.last ? kind(x.last) : ''; t.hist = Array.isArray(x.hist) ? x.hist.slice(0, 2).map(kind) : t.last ? [t.last] : []; if (x.fed) t.fed = 1; if (x.straw) t.straw = 1
  const c = x.crop; t.crop = c ? { s: kind(c.s), g: num(c.g, 0, 1), q: num(c.q, 0, 1e5), n: int(c.n, 0, 1e5), pest: num(c.pest, 0, 1), n0: num(c.n0 ?? t.nut, 0, 100), ...(c.dry ? { dry: 1 } : {}) } : null; return t
}
export function clean(o) {
  if (!o || o.app !== 'heuksum' || o.v !== 1) bad('흙숨 농장 파일 아님')
  const a = obj(o.isle); if (a.v !== 1 || !Array.isArray(a.t)) bad('농장 자료 없음')
  const seen = new Set(), t = []; for (const e of a.t) { if (!Array.isArray(e)) bad('칸 오류'); const [k, x] = e; if (!Number.isInteger(k) || k < 0 || k >= G * G || MASK[k] !== 1 || seen.has(k)) continue; seen.add(k); t.push([k, tile(obj(x))]) }
  const B = obj(a.basket), basket = {}; for (const k of Object.keys(CROPS)) if (k !== 'rye') basket[k] = int(B[k] ?? 0, 0, 1e7)
  const tally = o => Object.fromEntries(Object.keys(CROPS).filter(c => Array.isArray(obj(o)[c])).map(c => [c, [int(o[c][0], 1, 1e6), int(o[c][1], 0, 1e9)]])), log = []
  for (const e of (Array.isArray(a.log) ? a.log : []).slice(-80).map(obj)) { const q = int(e.q, 0, 1e5); if (log.length && q <= log.at(-1).q) continue; log.push({ q, sow: tally(e.sow), got: tally(e.got), frost: int(e.frost ?? 0, 0, 1e6), soil: Array.isArray(e.soil) && e.soil.length === 4 ? e.soil.map(v => num(v, 0, 100)) : null }) }
  const isle = { v: 1, r: int(a.r, 1, 2147483646), day: int(a.day, 0, 1e6), compost: num(a.compost, 0, 60), straw: num(a.straw, 0, 60), basket, green: int(a.green ?? 0, 0, 1e7), great: int(a.great ?? 0, 0, 1e7), found: CODEX.map(c => c.id).filter(id => Array.isArray(a.found) && a.found.includes(id)), life: num(a.life ?? 0, 0, 100), log, t }
  const lab = {}; for (const s of TRIALS) { const d = obj(o.lab)[s.id]; if (d && Number.isInteger(d.pick) && d.pick >= 0 && d.pick < s.pick.length) lab[s.id] = { pick: d.pick, ok: d.pick === s.ans } }
  const E = obj(o.exp), val = v => typeof v === 'number' ? Number.isFinite(v) : v === null || typeof v === 'boolean' || (typeof v === 'string' && WORD.test(v))
  const exp = { log: (Array.isArray(E.log) ? E.log : []).slice(0, 40).map(obj).filter(r => WORD.test(r.id || '!')).map(r => Object.fromEntries(Object.entries(r).slice(0, 24).filter(([k, v]) => WORD.test(k) && val(v)))), goal: [...new Set((Array.isArray(E.goal) ? E.goal : []).filter(g => typeof g === 'string' && WORD.test(g)))].slice(0, 40) }
  const pest = {}, P = obj(o.pest); for (const [c, L] of Object.entries(LIT)) for (const q of L.pests || []) if (P[`${c}:${q.name}`] === 1) pest[`${c}:${q.name}`] = 1
  return { app: 'heuksum', v: 1, isle, lab, exp, pest }
}
const pipe = async (b, S) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(S)).arrayBuffer())
// 글자로 옮길 때는 줄여서 담는다. 줄이기를 못 하는 브라우저는 그대로 담는다
export async function encode(o) { const s = JSON.stringify(o); if (!globalThis.CompressionStream) return s; const b = await pipe(new TextEncoder().encode(s), new CompressionStream('deflate')); let t = ''; for (let i = 0; i < b.length; i += 8192) t += String.fromCharCode(...b.subarray(i, i + 8192)); return PRE + btoa(t) }
export async function decode(s) {
  s = String(s).trim(); if (!s) bad('내용 없음'); if (s.length > MAX) bad('크기 초과'); let j = s
  if (s.startsWith(PRE)) try { const b = Uint8Array.from(atob(s.slice(PRE.length).replace(/\s/g, '')), c => c.charCodeAt(0)), r = new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate')).getReader(), P = []; let n = 0; for (;;) { const { done, value } = await r.read(); if (done) break; n += value.length; if (n > MAX * 4) bad('크기 초과'); P.push(value) } j = await new Blob(P).text() } catch { bad('글자 일부 누락') }
  let o; try { o = JSON.parse(j) } catch { bad('흙숨 농장 파일 아님') } return clean(o)
}
const KEYS = { lab: 'heuksum-lab', exp: 'heuksum-exp', pest: 'heuksum-pest' }, PREV = 'heuksum-prev'
// X: { $, ls, open, close, toast, sim(), load(글자) }
export function makeMove(X) {
  const { $, ls, open, close, toast } = X, read = k => { try { return JSON.parse(ls.get(k)) || {} } catch { return {} } }, bundle = () => ({ app: 'heuksum', v: 1, isle: JSON.parse(X.sim().save()), ...Object.fromEntries(Object.entries(KEYS).map(([n, k]) => [n, read(k)])) })
  const when = a => `${Math.floor(a.day / DAYS / 4) + 1}년째 ${SEASONS[Math.floor(a.day / DAYS) % 4]}`, about = o => [['농장', `${when(o.isle)}, 밭 ${o.isle.t.filter(t => t[1].k === 'bed').length}칸`], ['학습 기록', `연구 ${Object.keys(o.lab).length}개, 모의시험 ${o.exp.log.length}번, 진단 ${Object.keys(o.pest).length}개`]]
  const M = { stash: () => ls.set(PREV, JSON.stringify(bundle())) }, prev = () => { try { return clean(JSON.parse(ls.get(PREV))) } catch { return null } }
  function take(o) { M.stash(); for (const [n, k] of Object.entries(KEYS)) ls.set(k, JSON.stringify(o[n])); ls.set('heuksum-guide', '1'); X.load(JSON.stringify(o.isle)); location.reload() }
  function ask(o, back) { open(`<h2>${back ? '이전 농장 되돌리기' : '농장 가져오기'}</h2>${pts([...about(o), ['현재 농장', '이전 농장으로 보관']])}<button class="btn main" data-v="ok">이 농장으로 교체</button><button class="btn" data-v="no">현재 농장 유지</button>`); $('#dBody').onclick = e => { const v = e.target.dataset?.v; if (v === 'ok') take(o); if (v === 'no') close() } }
  async function bring(s) { try { ask(await decode(s)) } catch (e) { toast(''); $('#mvWhy').textContent = '가져오기 불가: ' + (/^[가-힣 ]+$/.test(e.message) ? e.message : '자료 오류') } }
  M.open = () => {
    const p = prev(); open(`<h2>농장 옮기기</h2><h3>내보내기</h3>${pts(about(clean(bundle())))}<div class="two"><button class="btn main" data-v="file">파일 저장</button><button class="btn" data-v="copy">글자 복사</button></div><h3>가져오기</h3><textarea id="mvTxt" rows="3" aria-label="복사한 글자" placeholder="복사한 글자 붙여넣기" autocomplete="off" spellcheck="false"></textarea><p id="mvWhy" class="mark" role="status"></p><div class="two"><button class="btn" data-v="text">글자로 가져오기</button><button class="btn" data-v="pick">파일 선택</button></div><input id="mvFile" type="file" accept=".json,application/json,text/plain" hidden>${p ? `<h3>이전 농장</h3>${pts(about(p))}<button class="btn" data-v="prev">이전 농장 되돌리기</button>` : ''}`)
    $('#mvFile').onchange = async e => { const f = e.target.files[0]; if (!f) return; if (f.size > MAX) { $('#mvWhy').textContent = '가져오기 불가: 크기 초과'; return } bring(await f.text()) }
    $('#dBody').onclick = async e => {
      const v = e.target.dataset?.v; if (v === 'text') bring($('#mvTxt').value); if (v === 'pick') $('#mvFile').click(); if (v === 'prev') ask(p, 1)
      if (v === 'file') { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(bundle())], { type: 'application/json' })); a.download = `흙숨농장_${when(X.sim()).replace(' ', '_')}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 8000); e.target.textContent = '파일 저장 요청됨' }
      if (v === 'copy') { const s = await encode(bundle()), b = e.target; try { await navigator.clipboard.writeText(s); b.textContent = '글자 복사 완료' } catch { const t = $('#mvTxt'); t.value = s; t.focus(); t.select(); $('#mvWhy').textContent = '자동 복사 불가: 아래 글자 직접 복사' } }
    }
  }
  return M
}
