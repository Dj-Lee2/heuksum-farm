// 때마다 달라지는 빛: 아침 0 · 한낮 1 · 해질녘 2 · 달밤 3
import * as T from '../vendor/three.min.js'
import { C, U } from './models.js'
import { toon } from './toon.js'
import { clamp, lerp, smooth, height, hash, STREAM } from './land.js'
// at 해(달) 자리, c 빛깔, s 세기, h 하늘빛 세기, 하늘 위(top)·아래(hor)·둘레빛(amb)과 섞는 정도, water 물 밝기, n 밤
const TOD = [
  { at: [20, 13, 7], c: '#ffdcae', s: 0.98, h: 0.92, top: '#9fcbe8', tk: 0.35, hor: '#ffe2bf', hk: 0.6, amb: '#f3e6d6', ak: 0.45, water: 1, n: 0 },
  { at: [13, 21, 11], c: '#ffffff', s: 1, h: 1, top: '#4faeea', tk: 0, hor: '#d9f1f7', hk: 0, amb: '#ffffff', ak: 0, water: 1, n: 0 },
  { at: [-20, 11, 8], c: '#ffc797', s: 1.02, h: 0.95, top: '#7f86c8', tk: 0.62, hor: '#ffbd8c', hk: 0.82, amb: '#c8c6ee', ak: 0.75, water: 0.86, n: 0.12 },
  { at: [-9, 21, 10], c: '#8fb0ff', s: 0.42, h: 0.62, top: '#0d1a3a', tk: 0.96, hor: '#2f4a7c', hk: 0.94, amb: '#7d9be0', ak: 0.9, water: 0.3, n: 1 }
].map(o => ({ ...o, at: new T.Vector3(...o.at).normalize(), c: C(o.c), top: C(o.top), hor: C(o.hor), amb: C(o.amb) }))
// 하루의 흐름(0~1)을 빛 번호로. 한낮이 가장 길다
const KEYS = [[0, 0], [0.12, 0], [0.24, 1], [0.55, 1], [0.66, 2], [0.76, 2], [0.84, 3], [0.94, 3], [1, 4]]
export const dayAt = u => { let i = 0; while (i < KEYS.length - 2 && u >= KEYS[i + 1][0]) i++; const [a, x] = KEYS[i], [b, y] = KEYS[i + 1]; return lerp(x, y, smooth(a, b, u)) }
const c1 = new T.Color(), c2 = new T.Color()

// 해·하늘·물·안개 빛깔을 한꺼번에 맞춘다. w = World, P = 계절 색
export function light(w, P, dt) {
  // 시험 밭과 흙 보기에서는 흙빛을 바로 읽도록 늘 한낮으로 둔다
  const still = w.calm || w.soil; if (w.light === 'auto') w.sky0 = (w.sky0 + dt / 280) % 1
  const want = still ? 1 : w.light === 'auto' ? dayAt(w.sky0) : +w.light; let d = want - w.tod; d -= Math.round(d / 4) * 4; w.tod = (w.tod + d * Math.min(1, dt * 1.8) + 4) % 4
  const i = Math.floor(w.tod), f = w.tod - i, A = TOD[i], B = TOD[(i + 1) % 4], num = k => lerp(A[k], B[k], f), col = k => c2.copy(A[k]).lerp(B[k], f), wet = w.wet * 0.6, sky = w.skyU, n = U.night.value = num('n')
  U.sun.value.copy(A.at).lerp(B.at, f).normalize(); w.sun.position.copy(U.sun.value).multiplyScalar(27)
  U.cloud.value += ((still || P.snow > 0.5 ? 0 : 1 - n) - U.cloud.value) * Math.min(1, dt * 2)
  sky.top.value.copy(P.top).lerp(col('top'), num('tk')).lerp(c1.set('#8fa6b4').multiplyScalar(1 - n * 0.8), wet); sky.hor.value.copy(P.hor).lerp(col('hor'), num('hk')).lerp(c1.set('#c9d5d8').multiplyScalar(1 - n * 0.75), wet)
  w.s.fog.color.copy(sky.hor.value); w.waterU.uC.value.copy(P.water).multiplyScalar(num('water'))
  w.sun.color.copy(P.sun).multiply(col('c')); U.sunC.value.copy(w.sun.color); w.sun.intensity = P.si * (1 - w.wet * 0.28) * num('s')
  w.hemi.color.copy(P.hor).lerp(col('amb'), num('ak')); w.hemi.intensity = P.hs * num('h'); w.hemi.groundColor.copy(U.grassB.value).multiplyScalar(1 - n * 0.5)
  w.far.color.copy(sky.top.value).lerp(sky.hor.value, 0.55); w.cloudM.color.set('#fff').lerp(sky.hor.value, clamp(num('hk')))
  const on = clamp(n * 1.4 - 0.1); w.lamp.material.color.set('#5b4630').lerp(c1.set('#ffd98a'), on); w.halo.material.uniforms.k.value = on
}

// 마당 등불: 해가 지면 켜진다
export function lantern(w, x, z) {
  const y = height(x, z), post = new T.Mesh(new T.CylinderGeometry(0.04, 0.05, 1.25, 6), toon({ color: '#7a5636' })); post.position.set(x, y + 0.6, z); post.castShadow = true
  w.lamp = new T.Mesh(new T.SphereGeometry(0.17, 14, 10), new T.MeshBasicMaterial({ fog: false })); w.lamp.scale.y = 1.2; w.lamp.position.set(x, y + 1.36, z)
  w.halo = new T.Mesh(new T.CircleGeometry(3.1, 32), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { k: { value: 0 } }, vertexShader: 'varying vec2 u;void main(){u=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform float k;void main(){float d=1.-smoothstep(0.,.5,length(u));gl_FragColor=vec4(vec3(1.,.66,.28)*d*d*k*.55,1.);}' }))
  w.halo.geometry.rotateX(-Math.PI / 2); w.halo.position.set(x, y + 0.16, z); w.halo.renderOrder = 3; w.s.add(post, w.lamp, w.halo)
}

// 여름밤 개울가 반딧불이. [자리, 크기, 밝기]
export function* fireflies(t) { for (let i = 0; i < 34; i++) { const q = STREAM[1 + i % 6], b = Math.sin(t * (0.9 + hash(i, 31)) + i * 2.4); if (b > 0.05) yield [q[0] + (hash(i, 32) - 0.5) * 4.4 + Math.sin(t * 0.5 + i) * 0.5, 1.25 + hash(i, 33) * 1.3 + Math.sin(t * 0.8 + i * 3) * 0.2, q[1] + (hash(i, 34) - 0.5) * 4.6 + Math.cos(t * 0.43 + i) * 0.5, b] } }

// 하늘: 해무리와 밤별
export const SKY = `varying vec3 d;uniform vec3 top,hor,uSun,uSunC;uniform float uN,uT;
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
void main(){vec3 n=normalize(d);float y=n.y,s=max(dot(n,uSun),0.);vec3 c=mix(hor,top,smoothstep(-.02,.42,y));
c+=uSunC*(pow(s,9.)*.16*(1.-uN*.6)+pow(s,900.)*1.2+pow(s,70.)*.14);
vec2 q=vec2(atan(n.z,n.x)*38.,y*46.),i=floor(q);float r=h2(i);vec2 o=fract(q)-.5-(vec2(h2(i+3.),h2(i+7.))-.5)*.7;
c+=uN*step(.86,r)*smoothstep(.11,.0,length(o))*smoothstep(.04,.2,y)*(.55+.45*sin(uT*2.+r*90.));gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}`
