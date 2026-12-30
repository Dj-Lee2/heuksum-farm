// 처음 안내: 말로 가르치지 않고 직접 해 보면 다음으로 넘어간다
import { kv } from './copy.js'
// X: { $, sim(), group(), tool(), crop(), speed(), carding(), opened() }
const beds = s => s.beds(), n = (s, f) => beds(s).filter(f).length
const STEPS = [
  { t: '밭 선택: 흙 속 상태 확인', on: X => X.group() === 'look' ? null : '[data-g=look]', ok: X => X.carding() },
  { t: '퇴비 주기: 밭 세 칸 끌기', on: X => X.group() !== 'care' ? '[data-g=care]' : X.tool() !== 'compost' ? '[data-t=compost]' : null, ok: X => n(X.sim(), t => t.fed) >= 3 || X.sim().compost < 1 },
  { t: '콩 심기: 퇴비를 준 밭 세 칸', on: X => X.group() !== 'sow' ? '[data-g=sow]' : X.crop() !== 'bean' ? '[data-t=bean]' : null, ok: X => n(X.sim(), t => t.crop) >= 3 },
  { t: '빠르게: 콩 생육 시간 단축', on: X => X.speed() === 5 ? null : '[data-sp="5"]', ok: X => n(X.sim(), t => t.crop && t.crop.g >= 1) > 0, wait: X => X.speed() ? '재배 중: 콩 뿌리혹에 질소 저장' : null },
  { t: '거두기: 다 자란 콩 수확', on: X => X.group() !== 'harvest' ? '[data-g=harvest]' : null, ok: (X, m) => Object.values(X.sim().basket).reduce((a, b) => a + b, 0) > m.b },
  { t: '시험 설계: 위쪽 단추로 열기', on: () => '#bExp', ok: X => X.opened() }
]
export function makeGuide(X) {
  const { $ } = X, el = $('#guide'), G = { on: 0, i: 0 }; let hot = null
  const light = s => { const e = s ? $(s) : null; if (e === hot && (!e || e.classList.contains('hot'))) return; hot?.classList.remove('hot'); hot = e; e?.classList.add('hot') }
  G.start = () => { G.on = 1; G.i = 0; G.m = { b: Object.values(X.sim().basket).reduce((a, b) => a + b, 0) }; G.s = ''; document.body.classList.add('guiding'); el.hidden = false; G.tick() }
  G.stop = done => { if (!G.on) return; G.on = 0; el.hidden = true; light(null); document.body.classList.remove('guiding'); X.ended(done) }
  G.tick = () => {
    if (!G.on) return; while (G.i < STEPS.length && STEPS[G.i].ok(X, G.m)) { G.i++; X.step() } if (G.i >= STEPS.length) return G.stop(1)
    const S = STEPS[G.i], t = S.wait?.(X) || S.t; light(S.on(X)); const key = G.i + t; if (G.s === key) return; G.s = key
    el.innerHTML = `${document.body.classList.contains('isak') ? '<img src="img/isak-hello.webp" alt="인사하는 이삭이">' : ''}<span>${G.i + 1}/${STEPS.length}</span><p>${kv(t)}</p><button>안내 종료</button>`; el.querySelector('button').onclick = () => G.stop(0)
  }
  return G
}
