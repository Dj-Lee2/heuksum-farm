// 빛과 화질 캡처: node tools/light.mjs <폭x높이> [touch] [주소]
import { open } from './shot.mjs'
const [w, h] = (process.argv[2] || '1280x800').split('x').map(Number), o = await open(process.argv[4] || 'http://127.0.0.1:18830/', { w, h, touch: process.argv[3] === 'touch' }), tag = 'li' + w
await o.shot(tag + '-title'); await o.tap('#go .btn'); await o.sleep(1500); await o.tap('[data-sp="0"]')
// 자란 밭 한 자락을 차려 놓고 찍는다
await o.ev(`(()=>{const s=heuksum.sim,L=['rice','cabbage','bean','pepper','potato','garlic','rye'];s.day=16;
for(let j=10;j<17;j++)for(let i=6;i<17;i++){const k=j*24+i;s.t[k]=i===11?{k:'flower',g:1}:{k:'bed',om:30+i*2,nut:40,moist:70,bio:40,mulch:0,hist:[],crop:{s:L[j-10],g:.55+.04*(i-6),q:0,n:0,pest:0}}}
s.flow();const w=heuksum.world;w.setSeason(1,true);w.refresh(1);Object.assign(w.view,{x:0,z:1,dist:${w < 600 ? 20 : 22},pitch:.55,yaw:.35})})()`)
const info = () => o.ev(`(()=>{const w=heuksum.world;return new Promise(r=>{w.r.info.autoReset=false;w.r.info.reset();let n=0;const f=()=>{if(++n<9)return requestAnimationFrame(f);const i=w.r.info.render;w.r.info.autoReset=true;r(JSON.stringify({level:w.level,tri:Math.round(i.triangles/8),calls:Math.round(i.calls/8),ratio:w.ratio}))};requestAnimationFrame(f)})})()`)
await o.ev(`localStorage['heuksum-qual']='2'`)
for (const q of [2, 1, 0]) { await o.ev(`heuksum.world.quality(${q});heuksum.world.light='1'`); await o.sleep(3500); await o.shot(`${tag}-q${q}`); console.log('화질', q, await info()) }
await o.ev(`heuksum.world.r.shadowMap.autoUpdate=true`); await o.sleep(500); console.log('그림자 매번', await info()); await o.ev(`heuksum.world.r.shadowMap.autoUpdate=false`); await o.sleep(500); console.log('그림자 아껴서', await info())
for (const t of [0, 2, 3]) { await o.ev(`heuksum.world.quality(2);heuksum.world.light='${t}';heuksum.world.tod=${t}`); await o.sleep(3500); await o.shot(`${tag}-t${t}`) }
console.log('오류', o.err.join('|') || '없음'); o.close(); process.exit(0)
