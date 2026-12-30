// 연구 시험 열두 가지를 진짜 입력으로 끝까지 해 본다. node tools/lab.mjs <폭x높이> [touch] [주소] [연구 이름들]
import { open } from './shot.mjs'
const [w, h] = (process.argv[2] || '1280x800').split('x').map(Number), touch = process.argv[3] === 'touch', o = await open(process.argv[4] || 'http://127.0.0.1:18830/', { w, h, touch }), tag = 'lab' + w
let bad = 0; const ok = (n, v, x = '') => { if (!v) bad++; console.log(v ? '통과' : '실패', n, x) }
const wait = async (e, s = 60) => { for (let i = 0; i < s * 2; i++) { if (await o.ev(e)) return true; await o.sleep(500) } return false }
const fit = n => o.ev(`(()=>{const W=innerWidth,H=innerHeight,d=document.querySelector('#dlg'),R=d.open?d:document.body,E=[...R.querySelectorAll('button,a')].filter(e=>e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden').map(e=>[e.textContent.slice(0,14),e.getBoundingClientRect()]).filter(([t,b])=>b.width);return JSON.stringify({side:E.filter(([t,b])=>b.left<-.5||b.right>W+.5).map(x=>x[0]),small:E.filter(([t,b])=>b.height<28||b.width<40).map(x=>x[0]),cut:d.open?d.scrollWidth-d.clientWidth:0})})()`).then(v => { const r = JSON.parse(v); ok('배치 ' + n, !r.side.length && !r.small.length && r.cut <= 0, v) })
try {
  await o.tap('#go .btn'); await o.sleep(1200); await o.tap('[data-sp="0"]'); const home = await o.ev('heuksum.sim.save()'); await o.tap('#bLab'); await o.sleep(500); await fit('연구 목록'); await o.shot(tag + '-list')
  let ids = await o.ev(`[...document.querySelectorAll('[data-l^="t:"]')].map(b=>b.dataset.l.slice(2)).join()`).then(s => s.split(',')); ok('시험이 열둘', ids.length === 12); if (process.argv[5]) ids = process.argv[5].split(',')
  for (const id of ids) {
    await o.ev(`document.querySelector('[data-l="t:${id}"]').scrollIntoView({block:'center'})`); await o.sleep(150); await o.tap(`[data-l="t:${id}"]`); await o.sleep(300); if (id === ids[0]) { await fit('읽기'); await o.shot(tag + '-read') }
    await o.ev(`document.querySelector('[data-l="p:${id}:1"]').scrollIntoView({block:'center'})`); await o.sleep(100); await o.tap(`[data-l="p:${id}:1"]`); await o.sleep(1300); let first = 1, shots = 0
    for (let guard = 0; guard < 12; guard++) {
      if (!await wait(`!!heuksum.lab.left||document.querySelector('#dlg').open`, 70)) throw new Error(id + ' 멈춤')
      if (await o.ev(`document.querySelector('#dlg').open`)) break
      if (first) { const t0 = Date.now(), st = await wait(`(()=>{const w=heuksum.world;return ['x','z','yaw','pitch','dist'].every(q=>Math.abs(w.view[q]-w.cur[q])<.03)})()`, 60); console.log('카메라 멈춤', st, Date.now() - t0, 'ms 화질', await o.ev('heuksum.world.level')) // 한 칸은 진짜로 끌어서
        const L = JSON.parse(await o.ev(`JSON.stringify([...heuksum.lab.left].map(k=>heuksum.world.screen(k)))`)); const step = await o.ev('heuksum.lab.i'); await o.down(...L[0]); await o.sleep(180); for (const p of L) { await o.move(...p); await o.sleep(70) } await o.up(...L[L.length - 1]); await o.sleep(200); const n = await o.ev(`heuksum.lab.i===${step}&&heuksum.lab.left?heuksum.lab.left.size:0`); ok(id + ' 끌어서 하기', n === 0, `남은 ${n}`); first = 0; if (id === ids[0]) { await fit('시험 진행'); await o.shot(tag + '-do') } if (n) await o.tap('[data-q=all]')
      } else await o.tap('[data-q=all]')
      await o.sleep(700); if (await o.ev(`!!heuksum.lab.lapse`)) { await wait(`!heuksum.lab.lapse||heuksum.lab.lapse.t/heuksum.lab.lapse.dur>.82`); await o.shot(`${tag}-${id}-${shots++}`) }
    }
    const t = await o.ev(`document.querySelector('#dBody').innerText`); ok(id + ' 결과', /예상/.test(t) && /연구 결과/.test(t) && /원문/.test(t), await o.ev(`[...document.querySelectorAll('.bars>div')].map(d=>d.innerText.replace(/\\s+/g,' ')).join(' | ')`)); if (id === ids[0]) await fit('결과'); await o.sleep(300); await o.shot(`${tag}-${id}-res`)
    await o.ev(`document.querySelector('[data-l=list]').scrollIntoView({block:'center'})`); await o.sleep(100); await o.tap('[data-l=list]'); await o.sleep(300)
  }
  await o.tap('#dBody .x'); await o.sleep(300); await o.ev(`heuksum.lab.leave()`); await o.sleep(800); ok('내 농장은 그대로', (await o.ev('heuksum.sim.save()')) === home); ok('기록이 남는다', await o.ev(`Object.keys(JSON.parse(localStorage['heuksum-lab'])).length`) === ids.length)
} catch (e) { bad++; console.log('실패', e.message); await o.shot(tag + '-err') }
ok('콘솔 오류 없음', !o.err.length, o.err.join('|')); console.log(tag, bad ? `실패 ${bad}` : '모두 통과'); o.close(); process.exit(bad ? 1 : 0)
