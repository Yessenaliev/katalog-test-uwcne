
import * as THREE from 'three';

let shared = null;

function build(renderer) {
  let s = 20260707;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const N = 256;
  
  function noise(cx, cy) {
    const g = new Float32Array(cx * cy); for (let i = 0; i < g.length; i++) g[i] = rnd();
    const out = new Float32Array(N * N);
    for (let y = 0; y < N; y++) {
      const fy = y / N * cy, iy = Math.floor(fy), ty = fy - iy, sy = ty * ty * (3 - 2 * ty), y1 = (iy + 1) % cy;
      for (let x = 0; x < N; x++) {
        const fx = x / N * cx, ix = Math.floor(fx), tx = fx - ix, sx = tx * tx * (3 - 2 * tx), x1 = (ix + 1) % cx;
        const a = g[iy * cx + ix], b = g[iy * cx + x1], c = g[y1 * cx + ix], d = g[y1 * cx + x1];
        out[y * N + x] = (a * (1 - sx) + b * sx) * (1 - sy) + (c * (1 - sx) + d * sx) * sy;
      }
    }
    return out;
  }
  const mix = (parts) => { const out = new Float32Array(N * N); for (const [h, w] of parts) for (let i = 0; i < out.length; i++) out[i] += h[i] * w; return out; };
  function texFrom(rgba) {
    const t = new THREE.DataTexture(rgba, N, N, THREE.RGBAFormat);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); t.needsUpdate = true; return t;
  }
  function normalFrom(h, k) {
    const px = new Uint8Array(N * N * 4);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const l = h[y * N + (x + N - 1) % N], r = h[y * N + (x + 1) % N], u = h[((y + N - 1) % N) * N + x], d = h[((y + 1) % N) * N + x];
      let nx = (l - r) * k, ny = (u - d) * k, nz = 1; const len = Math.hypot(nx, ny, nz); nx /= len; ny /= len; nz /= len;
      const i = (y * N + x) * 4; px[i] = (nx * .5 + .5) * 255; px[i + 1] = (ny * .5 + .5) * 255; px[i + 2] = (nz * .5 + .5) * 255; px[i + 3] = 255;
    }
    return texFrom(px);
  }
  function grayFrom(h, lo, hi) {
    const px = new Uint8Array(N * N * 4);
    for (let i = 0; i < N * N; i++) { const v = (lo + (hi - lo) * Math.min(1, Math.max(0, h[i]))) * 255; px[i * 4] = px[i * 4 + 1] = px[i * 4 + 2] = v; px[i * 4 + 3] = 255; }
    return texFrom(px);
  }
  
  const peel = mix([[noise(40, 40), .45], [noise(90, 90), .35], [noise(180, 180), .2]]);
  
  const strokes = noise(3, 160), brushed = new Float32Array(N * N);
  { const fine = noise(8, 96); for (let i = 0; i < brushed.length; i++) brushed[i] = strokes[i] * .65 + fine[i] * .35; }
  
  const grit = new Float32Array(N * N); for (let i = 0; i < grit.length; i++) grit[i] = rnd();
  const matte = mix([[noise(16, 16), .35], [noise(64, 64), .3], [noise(128, 128), .2], [grit, .15]]);
  return {
    nPaint: normalFrom(peel, 2.2), nMetal: normalFrom(brushed, 3.2), nMatte: normalFrom(matte, 4.5),
    rough: grayFrom(mix([[noise(24, 24), .6], [noise(96, 96), .4]]), .72, 1),
    dirt: grayFrom(mix([[noise(6, 6), .55], [noise(20, 20), .45]]), 0, 1)
  };
}


export function detailize(m, renderer) {
  if (!m || m.userData.detailed || new URLSearchParams(location.search).get('detail') === '0') return;
  m.userData.detailed = true;
  if (m.transparent || (m.emissive && m.emissive.r + m.emissive.g + m.emissive.b > 0 && m.emissiveIntensity > .05)) return;
  if (!shared) shared = build(renderer);
  const metal = m.metalness >= .55, matte = m.roughness >= .72;
  if (new URLSearchParams(location.search).get('nm') === '1' && !m.normalMap) {  m.normalMap = metal ? shared.nMetal : matte ? shared.nMatte : shared.nPaint; m.normalScale = new THREE.Vector2(metal ? .9 : matte ? 1.0 : .7, metal ? .9 : matte ? 1.0 : .7); }
  if (!m.roughnessMap) { m.roughnessMap = shared.rough; m.roughness = Math.min(1, m.roughness / .86); }
  const dirt = shared.dirt;
  m.onBeforeCompile = sh => {
    sh.uniforms.uDirt = {value: dirt};
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vDirtP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvDirtP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vDirtP;\nuniform sampler2D uDirt;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        {
          float dn = texture2D(uDirt, vDirtP.xz * 0.31 + vDirtP.y * 0.07).r;
          float mott = texture2D(uDirt, vDirtP.xz * 0.9 + vDirtP.y * 0.4 + 0.37).r;
          float low = 1.0 - smoothstep(0.0, 0.4 + 0.6 * dn, vDirtP.y);
          float streak = texture2D(uDirt, vec2(vDirtP.x * 1.3 + vDirtP.z * 1.3, vDirtP.y * 0.06)).r;
          float top = smoothstep(2.2, 3.4, vDirtP.y) * 0.05;
          diffuseColor.rgb *= (0.9 + 0.2 * mott) * (1.0 - 0.45 * low - 0.14 * streak * (1.0 - low) - top);
        }`);
  };
  m.customProgramCacheKey = () => 'detail1';
  m.needsUpdate = true;
}
