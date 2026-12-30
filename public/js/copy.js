// 화면 글의 틀. 제목은 대표 주제를 명사형으로, 내용은 [핵심어, 개조식]으로 쓴다(tests/copy.test.mjs가 지킨다)
export const pts = (L, c = '') => `<dl class="pt ${c}">${L.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>`
// '핵심어: 내용' 한 줄
export const kv = s => { const i = s.indexOf(': '); return i < 0 ? s : `<b>${s.slice(0, i)}</b> ${s.slice(i + 2)}` }
