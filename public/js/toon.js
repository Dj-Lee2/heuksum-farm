// 카툰 렌더링: 명암을 세 단계로 끊는 툰 재질과 굵기가 고른 외곽선
import * as T from '../vendor/three.min.js'
// 왼쪽 절반은 해를 등진 면, 그다음은 비스듬한 면, 나머지는 밝은 면
const LV = [96, 96, 96, 96, 96, 96, 96, 96, 178, 178, 255, 255, 255, 255, 255, 255]
export const ramp = new T.DataTexture(new Uint8Array(LV), LV.length, 1, T.RedFormat); ramp.minFilter = ramp.magFilter = T.NearestFilter; ramp.generateMipmaps = false; ramp.needsUpdate = true
export const toon = (o = {}) => new T.MeshToonMaterial({ gradientMap: ramp, ...o })
// 모양을 화면에서 같은 굵기만큼 부풀려 뒷면만 그린다. 굵기는 화면 높이에 대한 비율
export const inkW = { value: 0.0016 }, inkA = { value: 1 }
export const ink = new T.MeshBasicMaterial({ color: '#2e1f16', side: T.BackSide, fog: true })
ink.onBeforeCompile = s => {
  Object.assign(s.uniforms, { inkW, inkA })
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float inkW,inkA;')
    .replace('#include <project_vertex>', '#include <project_vertex>\nvec4 q1=projectionMatrix*modelViewMatrix*vec4(transformed+normal*.01,1.);vec2 qd=(q1.xy/q1.w-gl_Position.xy/gl_Position.w)*vec2(inkA,1.);gl_Position.xy+=normalize(qd+vec2(1e-6))*vec2(1./inkA,1.)*inkW*2.*gl_Position.w;')
}
export const outline = g => { const m = new T.Mesh(g, ink); m.castShadow = m.receiveShadow = false; return m }
