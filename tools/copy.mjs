// 열 수 있는 창의 글을 모두 뽑고 화면을 찍는다. node tools/copy.mjs <폭x높이> [touch] [주소]  (TEXT=1이면 글도 출력)
import { open } from './shot.mjs'
const [w, h] = (process.argv[2] || '390x844').split('x').map(Number), touch = process.argv[3] === 'touch', o = await open(process.argv[4] || 'http://127.0.0.1:18830/', { w, h, touch }), tag = 'cp' + w; let bad = 0
const end = /(니다|어요|아요|예요|세요|해요|까요)(?=[.?!\s]|$)/m
const look = async n => {
  await o.sleep(120); const t = await o.ev(`[...document.querySelector('#dBody').children].filter(e=>e.tagName!=='BLOCKQUOTE').map(e=>e.innerText).join('\\n')`)
  const c = JSON.parse(await o.ev(`(()=>{const d=document.querySelector('#dlg');return JSON.stringify([d.scrollWidth-d.clientWidth,[...d.querySelectorAll('button,dt,dd')].filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>e.textContent.slice(0,20))])})()`))
  const no = end.test(t) || c[0] > 0 || c[1].length; if (no) bad++; console.log(no ? '실패' : '통과', n, no ? JSON.stringify(c) + (t.match(end) || '') : ''); if (process.env.TEXT) console.log(t.replace(/\n+/g, '\n'))
}
try {
  await o.shot(tag + '-title'); await o.tap('#go .btn'); await o.sleep(1200); await o.tap('[data-sp="0"]')
  await o.tap('#bMenu'); await look('메뉴'); await o.shot(tag + '-menu'); await o.tap('[data-m=help]'); await look('게임 방법'); await o.shot(tag + '-help'); await o.tap('#dBody .x'); await o.tap('#bCodex'); await look('도감'); await o.shot(tag + '-codex0'); await o.ev(`heuksum.sim.found=['rhizo','bee','lady','worm','myco']`); await o.tap('#dBody .x'); await o.tap('#bCodex'); await look('도감 채움'); await o.shot(tag + '-codex'); await o.tap('#dBody .x')
  await o.tap('#bLab'); await look('연구 목록'); await o.shot(tag + '-lab'); const ids = JSON.parse(await o.ev(`JSON.stringify([...document.querySelectorAll('#dBody .lst [data-l]')].map(b=>b.dataset.l.split(':')[1]))`)); for (const id of ids) { await o.ev(`heuksum.lab.read('${id}')`); await look(id); if (['cutrye', 'conflict', 'rotmeta'].includes(id)) await o.shot(`${tag}-${id}`) }
  await o.ev(`heuksum.exp.home()`); await look('시험 목록'); await o.shot(tag + '-exp'); await o.ev(`heuksum.exp.guide()`); await look('시험 설계 원칙'); await o.shot(tag + '-guide'); for (const id of JSON.parse(await o.ev(`JSON.stringify([...document.querySelectorAll('#dBody .more')].map(b=>b.dataset.l.slice(2)))`))) { await o.ev(`heuksum.exp.method('${id}')`); await look(id) } await o.shot(tag + '-method')
} catch (e) { bad++; console.log('실패', e.message) }
console.log(o.err.length ? '실패 콘솔 ' + o.err.join('|').slice(0, 400) : '통과 콘솔'); console.log(tag, bad || o.err.length ? '실패 ' + bad : '모두 통과'); o.close(); process.exit(bad || o.err.length ? 1 : 0)
