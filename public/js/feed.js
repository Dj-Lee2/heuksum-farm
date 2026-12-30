// 거름 계산: 퇴비와 풋거름의 양분을 작물별 표준시비량과 견준다. 값은 모두 원문 표 그대로, 끝의 두 수 = [BOOKS 번호, PDF 쪽], WEB 열쇠면 농사로 쪽
// 문헌 구절은 tests/lit-sources.json(c: 'feed'), 농사로 표의 줄은 tests/nongsaro.json
import { BOOKS, page } from './lit.js'
import { CROPS } from './sim.js'
import { pts } from './copy.js'
export const NAME = ['질소', '인산', '칼리']
// 농촌진흥청 농사로. 벼·감자 값은 흙토람 표준사용량 처방(2026-12-30 조회)과도 같다
export const WEB = { std: ['농사로, 작물별 비료 표준사용량', 'https://www.nongsaro.go.kr/portal/viewer/result/cms_contents/crop/viewer/25116.hwp.view.xhtml'], rice: ['농사로, 벼 기계이앙재배', 'https://www.nongsaro.go.kr/portal/ps/psb/psbl/workScheduleDtl.ps?cntntsNo=30697&menuId=PS00087'], direct: ['농사로, 벼 직파재배', 'https://www.nongsaro.go.kr/portal/ps/psb/psbl/workScheduleDtl.ps?cntntsNo=30698&menuId=PS00087'] }
// 표준시비량(질소, 인산, 칼리 kg/10a)
export const NEED = { rice: [[9, 4.5, 5.7], '벼 표준사용량', 'std'], bean: [[3, 3, 3.4], '콩과작물 표준시비량', 21, 146], cabbage: [[32, 7.8, 19.8], '배추 표준시비량', 11, 29], potato: [[13.7, 3.3, 11.4], '감자(고랭지) 표준사용량', 'std'], pepper: [[19, 11.2, 14.9], '노지 고추 시비량', 21, 112], garlic: [[24.6, 15.3, 20.8], '난지형 마늘 시비량', 18, 18] }
// 퇴비: 현물 성분 함량(%)과 화학비료 대비 비료효율(%)
export const COMPOST = { shop: ['시판퇴비', [1.45, 1.57, 1.19], [65, 80, 90]], cow: ['우분퇴비', [0.58, 0.84, 1.38], [27, 80, 90]], pig: ['돈분퇴비', [0.99, 1.56, 1.14], [65, 80, 90]], hen: ['계분퇴비', [1.17, 2.51, 1.42], [65, 80, 90]] }
// 풋거름: 건물 200·400·600kg/10a일 때의 양분(kg/10a)
export const GREEN = { vetch: ['헤어리베치', { 200: [6.4, 0.7, 7.4], 400: [12.8, 1.6, 14.8], 600: [19.2, 2.4, 22.2] }], rye: ['호밀', { 200: [3.6, 0.4, 3.6], 400: [7.2, 0.8, 7.2], 600: [10.8, 1.2, 10.8] }] }
export const MAX = 4000
// d: { crop, com, kg, green, dry } → 양분마다 필요, 공급, 비율
export function supply(d) { const C = COMPOST[d.com], G = GREEN[d.green]; return NEED[d.crop][0].map((need, i) => { const c = C ? d.kg * C[1][i] / 100 * C[2][i] / 100 : 0, g = G ? G[1][d.dry][i] : 0; return { need, com: c, green: g, sum: c + g, pct: (c + g) / need * 100 } }) }
// 양분 i를 채우는 퇴비 양(kg/10a). 풋거름이 주는 몫은 뺀다
export function fill(d, i) { const C = COMPOST[d.com]; if (!C) return 0; const g = GREEN[d.green] ? GREEN[d.green][1][d.dry][i] : 0; return Math.max(0, NEED[d.crop][0][i] - g) / (C[1][i] / 100 * C[2][i] / 100) }
const num = (v, n = 1) => v.toLocaleString('ko-KR', { maximumFractionDigits: n }), gap = r => { const d = r.sum - r.need; return Math.abs(d) < 0.05 ? '충족' : d < 0 ? `${num(-d)}kg 부족` : `${num(d)}kg 초과` }
export function makeFeed(X) { // X: { $, open, play }
  const { $, open, play } = X, d = { crop: 'pepper', com: 'shop', kg: 500, green: 'vetch', dry: 200 }, src = (b, p) => WEB[b] ? `<a class="src" href="${WEB[b][1]}" target="_blank" rel="noopener noreferrer">${WEB[b][0]}</a>` : `<a class="src" href="${page(b, p)}" target="_blank" rel="noopener noreferrer">${BOOKS[b][1]}(${BOOKS[b][2]}) PDF ${p}쪽</a>`
  const seg = (k, L, n) => `<div class="seg" role="group" aria-label="${n}">${L.map(([a, t]) => `<button data-f="${k}:${a}" aria-pressed="${a === String(d[k])}">${t}</button>`).join('')}</div>`, two = o => Object.entries(o).map(([k, v]) => [k, v[0].replace('퇴비', '')])
  function out() {
    const R = supply(d), C = COMPOST[d.com], top = 200, w = v => Math.min(100, v / top * 100).toFixed(1); $('#fdKg').textContent = `${num(d.kg)}kg/10a`; $('#fdR').value = d.kg
    document.querySelectorAll('#dBody [data-f]').forEach(b => { const [k, v] = b.dataset.f.split(':'); b.setAttribute('aria-pressed', v === String(d[k])); if (k === 'dry') b.disabled = !GREEN[d.green] }); $('#fdR').disabled = !C
    const eq = (i, j) => { const kg = fill(d, i), r = supply({ ...d, kg })[j]; return kg ? `퇴비 ${num(Math.round(kg), 0)}kg/10a, 이때 ${NAME[j]} ${num(r.pct, 0)}%` : '풋거름만으로 충족' }
    $('#fdOut').innerHTML = `<div class="fd" role="list">${R.map((r, i) => `<div role="listitem"><b>${NAME[i]}</b><i><u class="c" style="width:${w(C ? r.com / r.need * 100 : 0)}%"></u><u class="g" style="width:${Math.min(100 - w(r.com / r.need * 100), w(r.green / r.need * 100)).toFixed(1)}%"></u></i><span><strong>${num(r.pct, 0)}%</strong>${gap(r)}</span></div>`).join('')}</div><div class="leg"><span><i class="c"></i>퇴비</span><span><i class="g"></i>풋거름</span><span><i class="l"></i>표준시비량 100%</span></div>${C ? pts([['인산에 맞추면', eq(1, 0)], ['질소에 맞추면', eq(0, 1)]]) + '<button class="btn" data-f="fit:1">인산 기준으로 퇴비 양 맞춤</button>' : ''}`
  }
  return { open() {
    open(`<h2>거름 계산</h2>${seg('crop', Object.keys(NEED).map(k => [k, CROPS[k].name]), '작물')}<h3>퇴비 <em class="kind" id="fdKg"></em></h3>${seg('com', [['no', '없음'], ...two(COMPOST)], '퇴비 종류')}<input id="fdR" type="range" min="0" max="${MAX}" step="100" aria-label="퇴비 양(kg/10a)"><h3>풋거름 <em class="kind">마른 무게</em></h3>${seg('green', [['no', '없음'], ...two(GREEN)], '풋거름 종류')}${seg('dry', [200, 400, 600].map(v => [String(v), v + 'kg']), '풋거름 마른 무게(10a당)')}<h3>양분 공급</h3><div id="fdOut" aria-live="polite"></div><h3>거름 주는 요령</h3>${pts([['퇴비 양', '인산 함량 기준, 질소 밑거름의 50% 이내' + src(20, 44)], ['풋거름 시기', '절반 분해까지 헤어리베치 약 13일, 호밀 약 35일' + src(21, 46)], ['해마다 1톤', '우분퇴비 질소 1년차 0.9kg, 5년차 2.3kg(일본 자료)' + src(23, 117)], ['실제 밭', '토양검정 시비량 우선' + src(16, 29)]])}<h3>계산 근거</h3>${pts([['시비량', Object.values(NEED).map(([, n, b, p]) => n + src(b, p)).join('')], ['퇴비 성분', '현물 함량 × 비료효율' + src(20, 45)], ['풋거름 성분', '식물체 함량 전체, 실제 이용량은 더 적음' + src(21, 44)], ['자료 차이', '퇴비 질소 효율: 국내 27~65%, 일본 10~30%' + src(23, 115)], ['벼 질소', '평야지·중산간지 9kg, 간척지 11kg' + src('rice') + '마른논 직파 11kg' + src('direct')], ['감자', '남부 해안 재배는 10-8.8-13kg(흙토람)']])}`)
    $('#fdR').oninput = e => { d.kg = +e.target.value; out() }
    $('#dBody').onclick = e => { const b = e.target.closest('[data-f]'); if (!b) return; play('click'); const [k, v] = b.dataset.f.split(':'); if (k === 'fit') d.kg = Math.min(MAX, Math.round(fill(d, +v))); else d[k] = k === 'dry' ? +v : v; out() }; out()
  } }
}
