// 카툰 화면과 걷기: 땅 누르기, 방향키, 조이스틱, 개울 돌아가기. node tools/walk.mjs <폭x높이> [touch] [주소]
import { open } from './shot.mjs'
const [w, h] = (process.argv[2] || '1280x800').split('x').map(Number), touch = process.argv[3] === 'touch', o = await open(process.argv[4] || 'http://127.0.0.1:18830/', { w, h, touch }), tag = 'wk' + w
let bad = 0; const ok = (n, v, x = '') => { if (!v) bad++; console.log(v ? '통과' : '실패', n, x) }
const pos = async () => JSON.parse(await o.ev(`JSON.stringify([heuksum.world.farm.x,heuksum.world.farm.z])`)), far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
const rest = async () => { for (let i = 0; i < 240 && await o.ev(`heuksum.world.farm.path.length`); i++) await o.sleep(250) }
const key = (type, code) => o.c('Input.dispatchKeyEvent', { type, code, key: code.startsWith('Key') ? code.slice(3).toLowerCase() : code })
const box = s => o.ev(`(()=>{const e=document.querySelector('${s}');if(!e||!e.getClientRects().length)return null;const b=e.getBoundingClientRect();return [b.x,b.y,b.width,b.height]})()`)
try {
  await o.sleep(1500); await o.shot(tag + '-0title'); await o.tap('#go .btn'); await o.sleep(2500); await o.tap('[data-sp="0"]'); await o.shot(tag + '-1home')
  // 이삭이 그림이 있는 곳에서는 이삭이가, 없으면 두둑이가 보인다
  const has = await o.ev(`fetch('img/isak-walk.webp').then(r=>r.ok)`); for (let i = 0; has && i < 40 && !(await o.ev(`!!heuksum.world.isak`)); i++) await o.sleep(250); ok('캐릭터 하나만 보인다', await o.ev(`!!heuksum.world.isak===${has}&&heuksum.world.fg.visible===${!has}`))
  // 빈 땅을 눌러 걷기
  const a = await pos(), t = await o.ev(`(()=>{const W=heuksum.world;for(const [x,z] of [[2.5,5.5],[-3,5.5],[3,1.5],[-4,2]]){const p=W.at(x,z),e=document.elementFromPoint(...p);const k=Math.floor(z+12)*24+Math.floor(x+12);if(e&&e.id==='gl'&&!heuksum.sim.t[k])return [x,z,...p]}})()`)
  await o.tapXY(t[2], t[3]); let wentGoal = false; for (let i = 0; i < 100 && !wentGoal; i++) { wentGoal = await o.ev(`heuksum.world.goal.visible`); if (!wentGoal) await o.sleep(60) } await o.shot(tag + '-1goal'); await rest(); ok('도착 표시', wentGoal); const b = await pos(); ok('누른 땅으로 걷는다', far(b, t) < 0.6 && far(a, b) > 1, JSON.stringify([a, t.slice(0, 2), b]))
  // 개울 건너편
  // 느린 기기에서도 같은 결과가 나오게 걸음을 잘게 직접 진행시킨다
  const wet = await o.ev(`(async()=>{const m=await import('/js/walk.js'),W=heuksum.world,f=W.farm;W.goTo(-2,-9);let n=0;for(let i=0;i<4000&&f.path.length;i++){W.hero(.02);if(!m.free(f.x,f.z))n++}return n})()`), c = await pos(); ok('다리로 개울을 건넌다', far(c, [-2, -9]) < 0.6 && !wet, JSON.stringify([c, wet]))
  await o.ev(`heuksum.world.goTo(0,3)`); await rest()
  if (touch) {
    const s = await box('#stick'); ok('조이스틱이 화면 안에 있다', s && s[0] >= 0 && s[1] >= 0 && s[0] + s[2] <= w && s[1] + s[3] <= h, JSON.stringify(s))
    ok('조이스틱이 단추를 가리지 않는다', await o.ev(`(()=>{const a=document.querySelector('#stick').getBoundingClientRect();return [...document.querySelectorAll('button')].filter(e=>e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden').every(e=>{const b=e.getBoundingClientRect();return Math.min(a.right,b.right)-Math.max(a.left,b.left)<1||Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)<1})})()`))
    const X = s[0] + s[2] / 2, Y = s[1] + s[3] / 2, p = await pos(), v = await o.ev(`heuksum.world.view.x`); await o.down(X, Y); await o.move(X + 40, Y); await o.sleep(1800); await o.shot(tag + '-2stick'); const mid = await pos(); if (has) ok('걷는 자세', await o.ev(`new Promise(r=>{let n=0,s=new Set();const t=setInterval(()=>{s.add(heuksum.world.isak.material.map.offset.x.toFixed(2));if(++n>40){clearInterval(t);r(s.has('0.33'))}},60)})`)); await o.up(X + 40, Y); await o.sleep(400); const q = await pos(); await o.sleep(700); const r = await pos()
    ok('조이스틱으로 걷고 놓으면 선다', far(p, mid) > 1 && far(q, r) < 0.05, JSON.stringify([p, mid, q, r])); ok('화면이 따라간다', Math.abs(await o.ev(`heuksum.world.view.x`) - v) > 0.3)
    await o.tap('[data-g=land]'); await o.sleep(300); ok('도구를 고르면 조이스틱이 사라진다', !(await box('#stick'))); ok('작업 중 표시와 칸', await o.ev(`!document.querySelector('#work').hidden&&/밭 만들기/.test(document.querySelector('#work').innerText)`)); for (let i = 0; i < 40 && !(await o.ev(`heuksum.world.cells.n`)); i++) await o.sleep(200); ok('가능한 칸', await o.ev(`heuksum.world.cells.n`) > 100); await o.shot(tag + '-2work'); await o.tap('#work button'); await o.sleep(300); ok('완료하면 이동으로', !!(await box('#stick')) && await o.ev(`document.querySelector('#work').hidden`))
  } else for (const [code, sx, sy] of [['ArrowRight', 1, 0], ['KeyA', -1, 0], ['KeyW', 0, -1], ['ArrowDown', 0, 1]]) {
    const p = await pos(), s0 = await o.ev(`heuksum.world.at(${p[0]},${p[1]})`); await key('keyDown', code); let q = p; for (let i = 0; i < 60 && far(p, q) < 1.2; i++) { await o.sleep(250); q = await pos() } const s1 = await o.ev(`(()=>{const W=heuksum.world,c=Math.cos(W.view.yaw),n=Math.sin(W.view.yaw),x=${q[0] - p[0]},z=${q[1] - p[1]};return [x*c-z*n,x*n+z*c]})()`); if (code === 'ArrowRight') await o.shot(tag + '-2key'); await key('keyUp', code); await o.sleep(500)
    ok(`${code} 방향`, s1[0] * sx + s1[1] * sy > 0.8 && Math.abs(s1[0] * sy + s1[1] * sx) < 0.4, JSON.stringify([s1, s0]))
  }
  // 가까이에서 본 모습: 앞, 옆, 걷기, 괭이질
  await o.ev(`heuksum.world.goTo(1,6)`); await rest(); await o.ev(`Object.assign(heuksum.world.view,{x:1,z:6,dist:9,pitch:.32,yaw:heuksum.world.farm.ry+.45})`); await o.sleep(2500); await o.shot(tag + '-3near')
  await o.ev(`heuksum.world.farm.act=30`); await o.sleep(700); await o.shot(tag + '-4hoe'); await o.ev(`heuksum.world.farm.act=0`)
  await o.ev(`heuksum.world.quality(0)`); await o.sleep(1500); await o.shot(tag + '-5low')
} catch (e) { bad++; console.log('실패', e.message); await o.shot(tag + '-err') }
ok('콘솔 오류 없음', !o.err.length, o.err.join('|').slice(0, 900)); console.log(tag, bad ? `실패 ${bad}` : '모두 통과'); o.close(); process.exit(bad ? 1 : 0)
