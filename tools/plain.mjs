// 들판 모습: 첫 화면, 밭 화면, 낮은 눈높이, 계절, 달밤. node tools/plain.mjs <폭x높이> [touch] [주소]
import { open } from './shot.mjs'
const [w, h] = (process.argv[2] || '1280x800').split('x').map(Number), o = await open(process.argv[4] || 'http://127.0.0.1:18830/', { w, h, touch: process.argv[3] === 'touch' }), tag = 'pl' + w
let bad = 0; const ok = (n, v, x = '') => { if (!v) bad++; console.log(v ? '통과' : '실패', n, x) }
try {
  await o.sleep(2500); await o.shot(tag + '-0title'); ok('이름', await o.ev(`document.title==='흙숨 농장'&&!/섬/.test(document.body.innerText)`))
  await o.tap('#go .btn'); await o.sleep(3500); await o.tap('[data-sp="0"]'); await o.shot(tag + '-1home')
  ok('네 귀 밭자리까지 쓴다', await o.ev(`(()=>{const s=heuksum.sim,K=[0,23*24,575],r=K.map(k=>s.act('till',k).ok);K.forEach(k=>s.act('clear',k));return r.every(Boolean)})()`))
  await o.ev(`Object.assign(heuksum.world.view,{pitch:.24,dist:40,yaw:2.6})`); await o.sleep(3500); await o.shot(tag + '-2low')
  await o.ev(`Object.assign(heuksum.world.view,{pitch:.5,dist:50,yaw:.42,x:0,z:0})`); for (const [s, n] of [[1, 'summer'], [2, 'autumn'], [3, 'winter']]) { await o.ev(`heuksum.world.setSeason(${s},true);heuksum.world.trees();heuksum.world.dirty=1`); await o.sleep(3000); await o.shot(`${tag}-3${n}`) }
  await o.ev(`heuksum.world.setSeason(0,true);heuksum.world.trees();heuksum.world.light='3'`); await o.sleep(6000); await o.shot(tag + '-4night'); const i = JSON.parse(await o.ev(`JSON.stringify(heuksum.world.r.info.render)`)); console.log('삼각형', i.triangles, '그리기', i.calls)
} catch (e) { bad++; console.log('실패', e.message); await o.shot(tag + '-err') }
ok('콘솔 오류 없음', !o.err.length, o.err.join('|').slice(0, 700)); console.log(tag, bad ? `실패 ${bad}` : '모두 통과'); o.close(); process.exit(bad ? 1 : 0)
