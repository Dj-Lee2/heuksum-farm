// 헤드리스 크롬 도우미: 진짜 터치·마우스로 누르고 찍는다
import { spawn } from 'node:child_process'; import { writeFile, mkdir } from 'node:fs/promises'
export async function open(url, { w = 1280, h = 800, touch = false, dpr = 1, dir = 'shots', guide = false } = {}) {
  await mkdir(dir, { recursive: true }); const prof = `${process.env.TMPDIR || '/tmp'}/hs-${process.pid}-${Date.now()}`
  const b = spawn(process.env.CHROME, ['--headless=new', '--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars', '--remote-debugging-port=0', '--user-data-dir=' + prof, '--no-first-run', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] })
  for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => { b.kill(); process.exit(1) })
  const u = await new Promise(r => { let s = ''; b.stderr.on('data', d => { s += d; const m = s.match(/listening on (ws:\S+)/); m && r(m[1]) }) }), ws = new WebSocket(u); await new Promise(r => { ws.onopen = r }); let id = 0; const P = new Map(), err = []; err.push = e => err.includes(e) || err.length > 5 ? 0 : Array.prototype.push.call(err, e)
  ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id) { P.get(m.id)?.(m); P.delete(m.id) } else if (m.method === 'Runtime.exceptionThrown') err.push(m.params.exceptionDetails.exception?.description?.slice(0, 400)); else if (m.method === 'Runtime.consoleAPICalled' && /error|warning/.test(m.params.type)) err.push(m.params.args.map(a => a.value || a.description).join(' ').slice(0, 900)) }
  const send = (method, params = {}, sessionId) => new Promise(r => { const i = ++id; P.set(i, r); ws.send(JSON.stringify({ id: i, method, params, sessionId })) }), t = (await send('Target.createTarget', { url: 'about:blank' })).result.targetId, s = (await send('Target.attachToTarget', { targetId: t, flatten: true })).result.sessionId, c = (m, p) => send(m, p, s)
  const o = {
    err, c, sleep: ms => new Promise(r => setTimeout(r, ms)), close: () => b.kill(),
    ev: async e => { const r = await c('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); if (r.result?.exceptionDetails) throw new Error(e.slice(0, 80) + ' → ' + r.result.exceptionDetails.exception?.description); return r.result?.result?.value },
    shot: async n => { const r = await c('Page.captureScreenshot', { format: 'png' }); await writeFile(`${dir}/${n}.png`, Buffer.from(r.result.data, 'base64')) },
    down: (x, y) => touch ? c('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }) : c('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 }),
    move: (x, y) => touch ? c('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y }] }) : c('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y, button: 'left', buttons: 1 }),
    up: (x, y) => touch ? c('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }) : c('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 })
  }
  o.tapXY = async (x, y) => { await o.down(x, y); await o.sleep(150); await o.up(x, y); await o.sleep(200) }
  o.tap = async sel => { const r = await o.ev(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});if(!e)return null;const b=e.getBoundingClientRect(),x=b.x+b.width/2,y=b.y+b.height/2,t=document.elementFromPoint(x,y);return [x,y,!!(t&&(e.contains(t)||t.contains(e)))]})()`); if (!r) throw new Error('없음 ' + sel); if (!r[2]) throw new Error('가려짐 ' + sel); await o.tapXY(r[0], r[1]) }
  await c('Page.enable'); await c('Runtime.enable'); await c('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: dpr, mobile: touch }); if (touch) await c('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }); if (!guide) await c('Page.addScriptToEvaluateOnNewDocument', { source: `try{localStorage['heuksum-guide']='1'}catch{}` }); await c('Page.navigate', { url })
  for (let i = 0; i < 80; i++) { await o.sleep(500); if (await o.ev(`!!globalThis.heuksum&&document.querySelector('#load').classList.contains('off')`)) break } await o.sleep(1500); return o
}
