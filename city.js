
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export function createCity(renderer, scene) {
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const between = (a, b) => a + rnd() * (b - a);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const std = o => new THREE.MeshStandardMaterial(o);

  function tex(w, h, draw, color = true) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); if (color) t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); return t;
  }
  function speckle(g, w, h, n, size, dark, light) {
    for (let i = 0; i < n; i++) { g.fillStyle = rnd() < .5 ? `rgba(0,0,0,${rnd() * dark})` : `rgba(255,255,255,${rnd() * light})`; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * size, 1 + rnd() * size); }
  }

  const ground = new THREE.Group(), city = new THREE.Group();
  scene.add(ground, city);
  const occluders = [];

  
  const pavers = tex(1024, 1024, (g, w, h) => {
    g.fillStyle = '#6d6862'; g.fillRect(0, 0, w, h);
    for (let r = 0; r < 40; r++) for (let k = -1; k < 21; k++) {
      const v = 128 + rnd() * 24 | 0, warm = rnd() < .12;
      g.fillStyle = warm ? `rgb(${v + 8},${v - 12},${v - 26})` : `rgb(${v},${v - 4},${v - 9})`;
      g.fillRect(k * 51.2 + (r % 2) * 25.6 + 1, r * 25.6 + 1, 49.6, 24);
    }
    speckle(g, w, h, 9000, 3, .18, .12);
  });
  const asphalt = tex(1024, 1024, (g, w, h) => {
    g.fillStyle = '#45474b'; g.fillRect(0, 0, w, h);
    speckle(g, w, h, 26000, 3, .3, .13);
    for (let i = 0; i < 18; i++) { const x = rnd() * w, y = rnd() * h, gr = g.createRadialGradient(x, y, 0, x, y, 90); gr.addColorStop(0, 'rgba(0,0,0,.1)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - 90, y - 90, 180, 180); }
  });
  const grass = tex(512, 512, (g, w, h) => {
    g.fillStyle = '#5b6b3c'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) { const x = rnd() * w, y = rnd() * h, v = rnd(); g.strokeStyle = `rgb(${70 + v * 70 | 0},${92 + v * 60 | 0},${42 + v * 28 | 0})`; g.beginPath(); g.moveTo(x, y); g.lineTo(x + between(-3, 3), y - between(3, 9)); g.stroke(); }
  });
  function strip(w, d, x, y, z, map, size, extra) {
    const t = map.clone(); t.repeat.set(w / size, d / size); t.needsUpdate = true;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), std({map:t, roughness:.92, ...extra}));
    m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.receiveShadow = true; ground.add(m); return m;
  }
  strip(1500, 1500, 0, -.16, 0, grass, 7, {color:0xb9b8a8});
  strip(320, 14, 0, -.004, -4.1, pavers, 4);
  strip(320, 29, 0, -.03, -25.5, grass, 4);
  strip(320, 7, 0, -.004, -43.5, pavers, 4);
  strip(520, 14, 0, -.11, 10.1, asphalt, 7, {roughness:.78});
  strip(320, 7, 0, -.004, 20.7, pavers, 4);
  strip(320, 17, 0, -.03, 32.7, grass, 4);
  
  strip(6, 29, 22, -.02, -25.5, pavers, 4);
  const concrete = std({color:0xbdbcb6, roughness:.85});
  for (const z of [3.0, 17.2]) { const c = new THREE.Mesh(new THREE.BoxGeometry(320, .16, .2), concrete); c.position.set(0, -.06, z); c.receiveShadow = true; ground.add(c); }
  const paint = std({color:0xe8e6dc, roughness:.7}), yellow = std({color:0xe2b32a, roughness:.7});
  function mark(w, d, x, z, m = paint) { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m); p.rotation.x = -Math.PI / 2; p.position.set(x, -.104, z); p.receiveShadow = true; ground.add(p); return p; }
  for (let x = -154; x <= 154; x += 4.4) if (Math.abs(x - 24) > 4) { mark(2.2, .13, x, 6.6); mark(2.2, .13, x, 13.6); }
  mark(500, .12, 0, 9.95); mark(500, .12, 0, 10.25);
  for (let x = -13, i = 0; x < 13; x += 1, i++) { const s = mark(1.3, .12, x + .5, 4.1, yellow); s.rotation.z = i % 2 ? .7 : -.7; }
  for (let z = 3.7; z < 16.8; z += 1.1) mark(4, .55, 24, z);

  
  const STYLES = [
    {wall:'#d8c6a6', trim:'#b59a73', glass:['#8fa9bd', '#33475a'], win:[.52, .56]},
    {wall:'#e9e5dc', trim:'#b0654a', glass:['#9db6c6', '#3a4e60'], win:[.62, .6]},
    {wall:'#c4c8cd', trim:'#7d858f', glass:['#8ba7bb', '#2f4557'], win:[.56, .5]},
    {wall:'#a9bccb', trim:'#dbe5ec', glass:['#9fc6e0', '#2e5a7c'], win:[.94, .86], curtain:true},
    {wall:'#b99c6c', trim:'#e2cb9b', glass:['#e3c286', '#6b5230'], win:[.94, .86], curtain:true}
  ];
  const windowMats = [];
  const facades = STYLES.map(s => {
    const lit = [];
    const map = tex(512, 512, (g, w, h) => {
      g.fillStyle = s.wall; g.fillRect(0, 0, w, h); speckle(g, w, h, 2500, 4, .06, .08);
      const cw = w / 5, ch = h / 4;
      for (let r = 0; r < 4; r++) {
        for (let k = 0; k < 5; k++) {
          const ww = cw * s.win[0], wh = ch * s.win[1], x = k * cw + (cw - ww) / 2, y = r * ch + (ch - wh) / 2;
          g.fillStyle = s.curtain ? s.trim : '#f2f1ec'; g.fillRect(x - 3, y - 3, ww + 6, wh + 6);
          const gr = g.createLinearGradient(x, y, x + ww, y + wh); gr.addColorStop(0, s.glass[0]); gr.addColorStop(.55, s.glass[1]); gr.addColorStop(1, s.glass[1]);
          g.fillStyle = gr; g.fillRect(x, y, ww, wh);
          if (!s.curtain && rnd() < .35) { g.fillStyle = 'rgba(235,228,212,.75)'; g.fillRect(x, y, ww * between(.25, .5), wh); }
          g.fillStyle = 'rgba(25,35,45,.55)'; g.fillRect(x + ww / 2 - 1, y, 2, wh);
          if (rnd() < .42) lit.push([x, y, ww, wh, rnd() < .78 ? '#ffc880' : '#cfe2ff', between(.45, 1)]);
        }
        g.fillStyle = s.trim; g.fillRect(0, r * ch, w, s.curtain ? 4 : 6);
      }
      if (!s.curtain) { g.fillStyle = s.trim; g.globalAlpha = .55; g.fillRect(0, 0, 12, h); g.globalAlpha = 1; }
    });
    const glow = tex(512, 512, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); for (const [x, y, ww, wh, c, a] of lit) { g.globalAlpha = a; g.fillStyle = c; g.fillRect(x, y, ww, wh); } });
    const m = std({map, emissiveMap:glow, emissive:0xffffff, emissiveIntensity:0, roughness:s.curtain ? .2 : .85, metalness:s.curtain ? .6 : .04});
    windowMats.push(m); return m;
  });
  const shopMap = tex(512, 256, (g, w, h) => {
    g.fillStyle = '#4a4d52'; g.fillRect(0, 0, w, h);
    for (let k = 0; k < 4; k++) { const gr = g.createLinearGradient(0, 40, 0, h); gr.addColorStop(0, '#9fb6c4'); gr.addColorStop(1, '#25323d'); g.fillStyle = gr; g.fillRect(k * 128 + 10, 52, 108, h - 62); g.fillStyle = ['#7c2d2d', '#244a6b', '#2f5a45', '#6a5a30'][k]; g.fillRect(k * 128 + 10, 18, 108, 24); }
  });
  const shopGlow = tex(512, 256, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.fillStyle = '#e9c99a'; for (let k = 0; k < 4; k++) g.fillRect(k * 128 + 10, 52, 108, h - 62); });
  const shop = std({map:shopMap, emissiveMap:shopGlow, emissive:0xffffff, emissiveIntensity:0, roughness:.35, metalness:.35});
  windowMats.push(shop);
  const roofMat = std({color:0x6f7276, roughness:.9});
  const trims = STYLES.map(s => std({color:s.trim, roughness:.7}));
  function boxUV(w, h, d, tw, th) {
    const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, size = [[d, h], [d, h], null, null, [w, h], [w, h]];
    size.forEach((s, f) => { if (s) for (let i = f * 4; i < f * 4 + 4; i++) uv.setXY(i, uv.getX(i) * Math.max(1, Math.round(s[0] / tw)), uv.getY(i) * (th ? Math.max(1, Math.round(s[1] / th)) : 1)); });
    return g;
  }
  function building(x, z, w, h, d, k) {
    const g = new THREE.Group(); g.position.set(x, 0, z);
    const add = (geo, m, y) => { const mesh = new THREE.Mesh(geo, m); mesh.position.y = y; g.add(mesh); return mesh; };
    const f = facades[k], side = [f, f, roofMat, roofMat, f, f];
    add(boxUV(w + .5, 3.6, d + .5, 12, 0), [shop, shop, roofMat, roofMat, shop, shop], 1.8);
    add(boxUV(w, h, d, 12, 12), side, 3.6 + h / 2);
    add(new THREE.BoxGeometry(w + .6, .55, d + .6), trims[k], 3.9 + h);
    if (rnd() < .6) add(boxUV(w * .55, h * .18, d * .65, 12, 12), side, 4.2 + h + h * .09);
    city.add(g); occluders.push({o:g, x, z, r:Math.max(w, d) * .62});
  }
  
  const gapBack = z => -8 + .62 * (13 - z), gapFront = z => 7 - .55 * (z + 13);
  function row(zFrom, zTo, hFrom, hTo, gap, gapFrom, gapTo, span = 190) {
    for (let x = -span; x < span;) {
      const w = between(14, 28), z = between(zFrom, zTo), cx = x + w / 2;
      const inGap = gapFrom != null && Math.abs(cx - (z < 0 ? gapBack(z) : gapFront(z))) < gapFrom + w / 2;
      if (!inGap) building(cx, z, w, between(hFrom, hTo), between(11, 15), rnd() < .22 ? 3 + (rnd() < .3 ? 1 : 0) : rnd() * 3 | 0);
      x += w + between(gap, gap * gapTo);
    }
  }
  row(-68, -56, 9, 21, 5, 11, 2.4);
  row(-112, -94, 16, 32, 8, 15, 2.4);
  row(-250, -210, 18, 40, 14, 24, 2.2, 300);
  row(52, 66, 9, 19, 6, 11, 2.4);
  row(100, 124, 15, 30, 9, 15, 2.4);
  row(240, 280, 18, 38, 16, 30, 2.2, 300);
  for (const s of [-1, 1]) for (let z = -52; z <= 70; z += 26) if (z < -8 || z > 28) building(s * between(168, 196), z, 16, between(14, 30), 20, rnd() * 4 | 0);

  
  const white = std({color:0xf0f1ee, roughness:.45, metalness:.2}), gold = std({color:0xd9a13b, roughness:.18, metalness:.95, emissive:0x6b4300, emissiveIntensity:0});
  function baiterek(x, z) {
    const g = new THREE.Group(); g.position.set(x, 0, z);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(9, 10, 2.4, 40), concrete); base.position.y = 1.2; g.add(base);
    const core = new THREE.Mesh(new THREE.CylinderGeometry(.8, 1.3, 24, 16), white); core.position.y = 14; g.add(core);
    for (let i = 0; i < 16; i++) {
      const a = i / 16 * Math.PI * 2, p = (r, y, t = 0) => V(Math.cos(a + t) * r, y, Math.sin(a + t) * r);
      const curve = new THREE.CatmullRomCurve3([p(5.2, 2), p(2.7, 10), p(1.9, 18), p(2.8, 24, .08), p(5.6, 29, .14), p(6.2, 34, .18)]);
      g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 40, i % 2 ? .2 : .34, 6), white));
    }
    const ball = new THREE.Mesh(new THREE.SphereGeometry(4.7, 48, 32), gold); ball.position.y = 30.5; g.add(ball);
    city.add(g);
  }
  function shatyr(x, z) {
    const pts = [[36, 0], [28, 4], [19, 10], [11, 18], [5, 26], [1.6, 32], [.4, 35]].map(([r, y]) => new THREE.Vector2(r, y));
    const geo = new THREE.LatheGeometry(pts, 40), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + p.getY(i) * .38);
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, std({color:0xe6ebee, roughness:.35, metalness:.25, side:THREE.DoubleSide, flatShading:true})); m.position.set(x, 0, z); city.add(m);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(.18, .45, 14, 8), white); mast.position.set(x + 15, 40, z); mast.rotation.z = -.35; city.add(mast);
  }
  function goldTower(x, z) {
    const t = new THREE.Mesh(new THREE.CylinderGeometry(8, 5.2, 30, 36, 1), gold); t.position.set(x, 15, z); city.add(t);
    for (let y = 3; y < 30; y += 3) { const ring = new THREE.Mesh(new THREE.TorusGeometry(5.2 + 2.8 * y / 30 + .05, .14, 6, 48), white); ring.rotation.x = Math.PI / 2; ring.position.set(x, y, z); city.add(ring); }
  }
  baiterek(gapBack(-168), -168);
  shatyr(gapFront(190) - 12, 190);
  goldTower(-62, -152); goldTower(-34, -158);

  
  const leaf = tex(256, 256, (g) => {
    for (let i = 0; i < 90; i++) {
      const a = rnd() * 6.28, r = Math.sqrt(rnd()) * 105, x = 128 + Math.cos(a) * r, y = 128 + Math.sin(a) * r, v = rnd();
      g.save(); g.translate(x, y); g.rotate(rnd() * 6.28); g.fillStyle = `rgb(${62 + v * 74 | 0},${98 + v * 70 | 0},${34 + v * 30 | 0})`;
      g.beginPath(); g.ellipse(0, 0, between(11, 19), between(6, 10), 0, 0, 6.29); g.fill(); g.restore();
    }
  });
  const leafMat = std({map:leaf, alphaTest:.45, roughness:.85, envMapIntensity:.7});
  const bark = std({color:0x5d4b3a, roughness:1});
  function crown() {
    const parts = [], center = V(0, 3.5, 0);
    for (let i = 0; i < 210; i++) {
      let p; do p = V(between(-1, 1), between(-1, 1), between(-1, 1)); while (p.lengthSq() > 1);
      p.multiply(V(1.55, 1.65, 1.55)).add(center);
      const a = new THREE.PlaneGeometry(.62, .62);
      a.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(between(-1.2, 1.2), between(0, 6.3), between(-1, 1))).setPosition(p));
      const n = p.clone().sub(center).normalize().add(V(0, .45, 0)).normalize(), na = a.attributes.normal;
      for (let k = 0; k < na.count; k++) na.setXYZ(k, n.x, n.y, n.z);
      
      const b = a.clone(), ix = Array.from(b.index.array);
      for (let k = 0; k < ix.length; k += 3) [ix[k + 1], ix[k + 2]] = [ix[k + 2], ix[k + 1]];
      b.setIndex(ix); parts.push(a, b);
    }
    return mergeGeometries(parts);
  }
  const crowns = [crown(), crown(), crown()];
  const trunkGeo = (() => {
    const t = new THREE.CylinderGeometry(.08, .15, 3, 8); t.translate(0, 1.5, 0);
    const parts = [t];
    for (let i = 0; i < 5; i++) { const b = new THREE.CylinderGeometry(.025, .06, 1.5, 5); b.translate(0, .75, 0); b.rotateZ(between(.4, .85)); b.rotateY(i * 1.26 + rnd()); b.translate(0, between(2, 2.8), 0); parts.push(b); }
    return mergeGeometries(parts);
  })();
  const needle = std({color:0x3c6457, roughness:.95, flatShading:true});
  const spruceGeo = (() => {
    const parts = [];
    for (let i = 0; i < 7; i++) {
      const r = 1.45 - i * .17, c = new THREE.ConeGeometry(r, 1.15, 22, 2, true), p = c.attributes.position;
      for (let k = 0; k < p.count; k++) if (p.getY(k) < .5) { const j = 1 + between(-.2, .14); p.setXYZ(k, p.getX(k) * j, p.getY(k) + between(-.12, .08), p.getZ(k) * j); }
      c.translate(0, 1.2 + i * .52, 0); parts.push(c);
    }
    const m = mergeGeometries(parts); m.computeVertexNormals(); return m;
  })();
  needle.side = THREE.DoubleSide;
  function tree(x, z, spruce) {
    const g = new THREE.Group(); g.position.set(x, -.03, z); g.rotation.y = rnd() * 6.28; g.scale.setScalar(between(.82, 1.2));
    const shadow = Math.abs(x) < 24 && Math.abs(z) < 22;
    const add = (geo, m) => { const mesh = new THREE.Mesh(geo, m); mesh.castShadow = shadow; g.add(mesh); };
    if (spruce) { add(spruceGeo, needle); add(trunkGeo, bark); g.children[1].scale.set(1, .45, 1); }
    else { add(crowns[rnd() * 3 | 0], leafMat); add(trunkGeo, bark); }
    city.add(g); occluders.push({o:g, x, z, r:2.6});
  }
  for (let x = -100; x <= 100; x += 6.5) {
    if (Math.abs(x - 22) < 6) continue;
    tree(x + between(-1.6, 1.6), between(-17, -13), false);
    if (rnd() < .75) tree(x + between(-2.5, 2.5), between(-36, -24), rnd() < .45);
  }
  for (let x = -96; x <= 96; x += 8.5) { if (Math.abs(x - 24) > 5) tree(x + between(-1.5, 1.5), between(21.5, 23), false); if (rnd() < .65) tree(x + between(-3, 3), between(28, 40), rnd() < .5); }
  for (let z = -52; z > -150; z -= 7) for (const s of [-1, 1]) tree(gapBack(z) + s * 8, z, true);

  
  const poleMat = std({color:0x3b4047, roughness:.45, metalness:.7});
  const lampMat = std({color:0xdfe3e6, roughness:.4, emissive:0xffd9a0, emissiveIntensity:0});
  const halo = tex(128, 128, g => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,225,170,1)'); gr.addColorStop(.18, 'rgba(255,205,130,.55)'); gr.addColorStop(1, 'rgba(255,190,110,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); });
  const haloMat = new THREE.SpriteMaterial({map:halo, blending:THREE.AdditiveBlending, depthWrite:false, transparent:true});
  const halos = [];
  function lamp(x, z, dir) {
    const g = new THREE.Group(); g.position.set(x, 0, z);
    const add = (geo, m, px, py, pz) => { const mesh = new THREE.Mesh(geo, m); mesh.position.set(px, py, pz); g.add(mesh); return mesh; };
    add(new THREE.CylinderGeometry(.07, .12, 7.4, 10), poleMat, 0, 3.7, 0);
    add(new THREE.BoxGeometry(.09, .09, 1.5), poleMat, 0, 7.35, dir * .7);
    add(new THREE.BoxGeometry(.34, .13, .72), poleMat, 0, 7.36, dir * 1.5);
    add(new THREE.BoxGeometry(.26, .05, .6), lampMat, 0, 7.27, dir * 1.5);
    const s = new THREE.Sprite(haloMat); s.scale.setScalar(3.4); s.position.set(0, 7.15, dir * 1.5); g.add(s); halos.push(s);
    city.add(g); occluders.push({o:g, x, z, r:.9});
  }
  for (let x = -104; x <= 104; x += 19) { if (Math.abs(x) > 12) lamp(x + 3, 2.55, 1); lamp(x - 4, 17.7, -1); lamp(x, -9.6, 1); }

  
  const skyU = {zenith:{value:new THREE.Color()}, horizon:{value:new THREE.Color()}, cloud:{value:new THREE.Color()}, sunColor:{value:new THREE.Color()}, sunDir:{value:V(-9, 7, 12).normalize()}, cover:{value:1}};
  const sky = new THREE.Mesh(new THREE.SphereGeometry(700, 48, 24), new THREE.ShaderMaterial({
    uniforms:skyU, side:THREE.BackSide, depthWrite:false, fog:false,
    vertexShader:'varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader:`varying vec3 vDir; uniform vec3 zenith, horizon, cloud, sunColor, sunDir; uniform float cover;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
      float fbm(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 6; i++) { v += a * noise(p); p = p * 2.03 + 11.7; a *= 0.5; } return v; }
      void main(){
        vec3 d = normalize(vDir); float h = max(d.y, 0.0);
        vec3 c = mix(horizon, zenith, pow(h, 0.5));
        vec2 uv = d.xz / (h + 0.16);
        float n = fbm(uv * 1.25 + fbm(uv * 2.7) * 0.6);
        float k = smoothstep(0.5, 0.8, n) * smoothstep(0.0, 0.07, d.y) * cover;
        c = mix(c, cloud * (0.86 + 0.24 * smoothstep(0.55, 0.85, n)), k);
        float s = max(dot(d, sunDir), 0.0); c += sunColor * (pow(s, 900.0) * 3.0 + pow(s, 12.0) * 0.18);
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }));
  sky.renderOrder = -10; sky.frustumCulled = false; city.add(sky);

  
  const room = scene.environment;
  const envs = [null, null];
  const FOG = [0xc6d6e4, 0x343a56];
  function paintTime(night) {
    const set = (u, c, k = 1) => u.value.set(c).multiplyScalar(k);
    if (night) { set(skyU.zenith, 0x0c1533); set(skyU.horizon, 0x9a6670); set(skyU.cloud, 0x3a3a5a); set(skyU.sunColor, 0xff8a4a, .8); skyU.cover.value = .7; }
    else { set(skyU.zenith, 0x2f6fc4, 1.1); set(skyU.horizon, 0xcfe2f2, 1.2); set(skyU.cloud, 0xffffff, 1.35); set(skyU.sunColor, 0xfff0d0, 1); skyU.cover.value = .92; }
    for (const m of windowMats) m.emissiveIntensity = night ? 1.15 : 0;
    lampMat.emissiveIntensity = night ? 4 : 0;
    gold.emissiveIntensity = night ? 1 : 0;
    for (const s of halos) s.visible = night;
  }
  
  function reflections(night) {
    const k = night ? 1 : 0; if (envs[k]) return envs[k];
    const pm = new THREE.PMREMGenerator(renderer), shot = new THREE.Scene();
    shot.environment = room; shot.environmentIntensity = night ? .08 : .45;
    shot.add(new THREE.HemisphereLight(0xdbe9ff, 0x77706a, night ? .3 : .9));
    const s = new THREE.DirectionalLight(0xfff0da, night ? .35 : 2.2); s.position.set(-9, 15, 12); shot.add(s);
    for (const o of occluders) o.o.visible = Math.hypot(o.x, o.z) > 11;
    ground.position.y = city.position.y = -2.2; sky.position.set(0, 2.2, 0);
    shot.add(ground, city);
    envs[k] = pm.fromScene(shot, 0, .5, 1000).texture;
    ground.position.y = city.position.y = 0; scene.add(ground, city); pm.dispose();
    for (const o of occluders) o.o.visible = true;
    return envs[k];
  }
  let on = true, night = false;
  function apply(isNight) {
    night = isNight; paintTime(night); city.visible = on;
    if (on) {
      scene.environment = reflections(night);
      scene.environmentIntensity = night ? .55 : .92;
      scene.fog.color.set(FOG[night ? 1 : 0]); scene.fog.near = 70; scene.fog.far = 520;
    } else {
      scene.environment = room; scene.environmentIntensity = night ? .2 : .65;
      scene.fog.near = 45; scene.fog.far = 150;
    }
  }

  
  function update(camera, target) {
    sky.position.copy(camera.position);
    const ax = camera.position.x, az = camera.position.z, dx = target.x - ax, dz = target.z - az, len = dx * dx + dz * dz || 1;
    const spread = Math.min(.5, Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect * .45);
    for (const o of occluders) {
      let t = ((o.x - ax) * dx + (o.z - az) * dz) / len;
      const near = Math.hypot(o.x - ax, o.z - az) < o.r + 5;
      t = Math.max(0, t);
      const side = Math.hypot(o.x - ax - dx * t, o.z - az - dz * t);
      o.o.visible = !(near || (t < .9 && side < o.r + t * Math.sqrt(len) * spread));
    }
  }

  
  const soft = tex(256, 256, g => { g.filter = 'blur(22px)'; g.fillStyle = '#000'; g.fillRect(52, 52, 152, 152); });
  soft.wrapS = soft.wrapT = THREE.ClampToEdgeWrapping;
  const contact = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({map:soft, transparent:true, opacity:.34, depthWrite:false}));
  contact.rotation.x = -Math.PI / 2; contact.position.y = .006; scene.add(contact);
  function place(box) {
    const w = box.max.x - box.min.x, d = box.max.z - box.min.z;
    contact.scale.set(w * 1.62, d * 1.75, 1); contact.position.x = (box.min.x + box.max.x) / 2; contact.position.z = (box.min.z + box.max.z) / 2;
  }

  
  const wood = tex(512, 512, (g, w, h) => {
    g.fillStyle = '#f4f0ec'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 620; i++) { g.strokeStyle = `rgba(90,52,24,${between(.05, .24)})`; g.lineWidth = between(.6, 3); const y = rnd() * h, a = between(1, 7), f = between(.006, .02); g.beginPath(); for (let x = 0; x <= w; x += 16) g.lineTo(x, y + Math.sin(x * f + i) * a); g.stroke(); }
  });

  return {apply, update, place, wood, ground, setOn(v) { on = v; }, isOn:() => on};
}
