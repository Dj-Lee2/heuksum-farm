// 일곱 작물을 어린 것부터 다 자란 것까지 한 줄씩 늘어놓고 찍는다. node tools/crops.mjs [주소]
import { open } from './shot.mjs'
const o = await open(process.argv[2] || 'http://127.0.0.1:18830/', { w: 1280, h: 800 })
await o.tap('#go .btn'); await o.tap('[data-sp="0"]')
await o.ev(`(()=>{const s=heuksum.sim,C=['potato','pepper','garlic','bean','cabbage','rice','rye'];for(let i=7;i<14;i++)for(let j=9;j<15;j++){const k=j*24+i;s.act('clear',k);s.act('till',k);const t=s.t[k];t.om=45;t.crop={s:C[i-7],g:[.1,.3,.5,.7,.85,1][j-9],q:1,n:1,pest:0}}heuksum.world.refresh(1);Object.assign(heuksum.world.view,{x:-1.5,z:.6,dist:15,pitch:.7,yaw:0})})()`)
await o.sleep(9000); await o.shot('crops'); await o.ev(`Object.assign(heuksum.world.view,{x:-3.4,z:2.2,dist:9,pitch:.55})`); await o.sleep(5000); await o.shot('crops-near')
console.log(await o.ev(`JSON.stringify(heuksum.world.r.info.render)`), o.err); o.close(); process.exit(0)
