// 화면 뒤처리: 카툰 외곽선, 그늘(AO), 빛 번짐, 미니어처 심도, 색 다듬기. 3D 화면을 한 번 그린 뒤 그림 위에서 계산한다
import * as T from '../vendor/three.min.js'
const VS = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}'
const DEP = 'uniform sampler2D tD;uniform vec2 nf;float lin(float d){return nf.x*nf.y/(nf.y-d*(nf.y-nf.x));}'
const mat = (fragmentShader, uniforms) => new T.ShaderMaterial({ vertexShader: VS, fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false })
const v = x => ({ value: x }), V2 = () => v(new T.Vector2())

const DOWN = `varying vec2 u;uniform sampler2D t;uniform vec2 px;
void main(){vec3 c=texture2D(t,u+px*vec2(-.5,-.5)).rgb+texture2D(t,u+px*vec2(.5,-.5)).rgb+texture2D(t,u+px*vec2(-.5,.5)).rgb+texture2D(t,u+px*vec2(.5,.5)).rgb;gl_FragColor=vec4(min(c*.25,vec3(4.)),1.);}`
const SOFT = `varying vec2 u;uniform sampler2D t;uniform vec2 px;
void main(){vec3 c=texture2D(t,u).rgb;float a=0.;for(int i=0;i<12;i++){a+=2.39996;float r=sqrt((float(i)+.7)/12.)*3.4;c+=texture2D(t,u+px*r*vec2(cos(a),sin(a))).rgb;}gl_FragColor=vec4(c/13.,1.);}`
const PICK = `varying vec2 u;uniform sampler2D t;uniform float th;
void main(){vec3 c=texture2D(t,u).rgb;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(th,1.02,l),1.);}`
const BLUR = `varying vec2 u;uniform sampler2D t;uniform vec2 d;
void main(){vec3 c=texture2D(t,u).rgb*.227;c+=(texture2D(t,u+d*1.385).rgb+texture2D(t,u-d*1.385).rgb)*.316;c+=(texture2D(t,u+d*3.231).rgb+texture2D(t,u-d*3.231).rgb)*.0703;gl_FragColor=vec4(c,1.);}`
// 둘레 아홉 곳의 깊이를 재서 움푹한 곳을 어둡게
const AO = `varying vec2 u;${DEP}uniform vec2 px,tn;
vec3 P(vec2 q){float z=lin(texture2D(tD,q).x);return vec3((q*2.-1.)*tn*z,-z);}
void main(){vec3 p=P(u);if(-p.z>120.){gl_FragColor=vec4(1.);return;}
vec3 a=P(u+vec2(px.x,0.))-p,b=p-P(u-vec2(px.x,0.)),c=P(u+vec2(0.,px.y))-p,e=p-P(u-vec2(0.,px.y));
vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(e.z)?c:e));
float R=.62,s=min(R/(-p.z*tn.y)*.5,.12),w=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))*6.283,o=0.;
for(int i=0;i<9;i++){float f=(float(i)+.5)/9.,an=w+float(i)*2.4;vec2 d=vec2(cos(an),sin(an))*sqrt(f)*s;d.x*=tn.y/tn.x;vec3 q=P(u+d)-p;float l=dot(q,q);o+=max(0.,dot(n,q)-.035)/(l+.02)*smoothstep(R*R*1.6,0.,l);}
gl_FragColor=vec4(vec3(clamp(1.-o*.085,0.,1.)),1.);}`
const MIX = `varying vec2 u;uniform sampler2D t,tS,tB,tA;${DEP}uniform vec2 px;uniform float fo,uA,uB,uF,uL;
// 평평한 땅에서는 0, 앞 물체의 가장자리에서만 깊이 차이(m)가 나온다
float iz(vec2 q){return 1./lin(texture2D(tD,q).x);}
float edge(float z){vec2 e=px*.5*uL;float a=1./z,x=2.*a-iz(u+vec2(e.x,0.))-iz(u-vec2(e.x,0.)),y=2.*a-iz(u+vec2(0.,e.y))-iz(u-vec2(0.,e.y));return smoothstep(.2,.42,max(x,y)*z*z)*(1.-smoothstep(38.,95.,z));}
void main(){float z=lin(texture2D(tD,u).x);vec3 c=texture2D(t,u).rgb;
float f=uF*max(smoothstep(fo*1.22,fo*2.1,z),smoothstep(fo*.72,fo*.42,z));c=mix(c,texture2D(tS,u).rgb,f*.6);c=mix(c,c*vec3(.2,.15,.16),edge(z)*.85);
if(uA>0.){float a=texture2D(tA,u+px*vec2(-1.,-.4)).r+texture2D(tA,u+px*vec2(.4,-1.)).r+texture2D(tA,u+px*vec2(1.,.4)).r+texture2D(tA,u+px*vec2(-.4,1.)).r;
c*=mix(vec3(1.),mix(vec3(.30,.27,.36),vec3(1.),a*.25),uA*(1.-smoothstep(40.,90.,z)));}
c+=texture2D(tB,u).rgb*uB;float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,1.2);c*=mix(vec3(.985,.995,1.03),vec3(1.02,1.005,.975),smoothstep(.05,.7,l));
vec2 q=u-.5;c*=1.-dot(q,q)*.12;c=max(c,0.);c=mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));
c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;gl_FragColor=vec4(c,1.);}`

export class Post {
  static ok(r) { return r.extensions.has('EXT_color_buffer_float') || r.extensions.has('EXT_color_buffer_half_float') }
  constructor(r) {
    this.r = r; this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); g.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2))
    this.q = new T.Mesh(g); this.q.frustumCulled = false
    this.down = mat(DOWN, { t: v(null), px: V2() }); this.soft = mat(SOFT, { t: v(null), px: V2() }); this.pick = mat(PICK, { t: v(null), th: v(0.86) }); this.blur = mat(BLUR, { t: v(null), d: V2() })
    this.ao = mat(AO, { tD: v(null), nf: V2(), px: V2(), tn: V2() })
    this.mix = mat(MIX, { t: v(null), tS: v(null), tB: v(null), tA: v(null), tD: v(null), nf: V2(), px: V2(), fo: v(20), uA: v(1), uB: v(0.5), uF: v(1), uL: v(1) })
  }
  rt(w, h, o = {}) { return new T.WebGLRenderTarget(Math.max(1, w | 0), Math.max(1, h | 0), { type: T.HalfFloatType, depthBuffer: false, ...o }) }
  free() { for (const k of ['A', 'B', 'S', 'D', 'E', 'O']) { this[k]?.depthTexture?.dispose(); this[k]?.dispose(); this[k] = null } }
  // level 2 높음(그늘 포함), 1 보통
  size(level) {
    this.free(); const s = this.r.getDrawingBufferSize(new T.Vector2()), w = this.w = s.x, h = this.h = s.y
    this.A = this.rt(w, h, { depthBuffer: true, depthTexture: new T.DepthTexture(w, h, T.UnsignedIntType), samples: level > 1 ? 4 : 2 })
    this.A.texture.colorSpace = T.LinearSRGBColorSpace; this.A.isXRRenderTarget = true // 재질마다 하던 톤 처리를 화면에 그릴 때와 똑같이 받는다
    this.B = this.rt(w / 2, h / 2); this.S = this.rt(w / 2, h / 2); this.D = this.rt(w / 8, h / 8); this.E = this.rt(w / 8, h / 8)
    this.O = level > 1 ? this.rt(w / 2, h / 2, { type: T.UnsignedByteType }) : null
  }
  pass(m, to, set) { for (const k in set) { const u = m.uniforms[k]; if (Array.isArray(set[k])) u.value.set(...set[k]); else u.value = set[k] } this.q.material = m; this.r.setRenderTarget(to); this.r.render(this.q, this.cam) }
  render(scene, cam, { focus, blur, glow, th, line }) {
    const { r, A, B, S, D, E, O, w, h } = this, nf = [cam.near, cam.far], ty = Math.tan(cam.fov * Math.PI / 360)
    r.setRenderTarget(A); r.clear(); r.render(scene, cam)
    this.pass(this.down, B, { t: A.texture, px: [1 / w, 1 / h] }); this.pass(this.soft, S, { t: B.texture, px: [2 / w, 2 / h] }); this.pass(this.pick, D, { t: S.texture, th })
    for (const k of [1, 2.2]) { this.pass(this.blur, E, { t: D.texture, d: [8 / w * k, 0] }); this.pass(this.blur, D, { t: E.texture, d: [0, 8 / h * k] }) }
    if (O) this.pass(this.ao, O, { tD: A.depthTexture, nf, px: [2 / w, 2 / h], tn: [ty * cam.aspect, ty] })
    this.pass(this.mix, null, { t: A.texture, tS: S.texture, tB: D.texture, tA: O ? O.texture : null, tD: A.depthTexture, nf, px: [2 / w, 2 / h], fo: focus, uA: O ? 0.45 : 0, uB: glow, uF: blur, uL: Math.max(1, line) })
  }
}
