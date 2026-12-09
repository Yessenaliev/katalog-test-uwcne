
import * as THREE from 'three';
import {T, trSize} from './lang.js';


const DRAWN = ['aktau-magazin','cvety-18','torg-16','kofe-13','vydacha-13','babatai-10','tip1-10','tip1-12','teplaya-10','otkrytaya-3m','shkola-6'];

export function sizeInfo(model, height) {
  const plan = model.size.match(/([\d,]+)\s*×\s*([\d,]+)\s*м/);
  const high = model.size.match(/высота\s+(до\s+|около\s+)?([\d,]+(?:–[\d,]+)?)\s*м/);
  const num = t => parseFloat(t.split('–').pop().replace(',', '.'));
  const typical = model.id.startsWith('usn-');   
  const drawn = typical || DRAWN.includes(model.id);
  const k = drawn ? '' : '≈ ';
  const L = plan ? num(plan[1]) : 0, D = plan ? num(plan[2]) : 0;
  const H = high ? num(high[2]) : height ? Math.round(height * 10) / 10 : 0;
  const hText = high ? high[2] : String(H).replace('.', ',');
  const hSoft = !drawn || !high || /около/.test(high[1] || '');
  return {
    L, D, H,
    length: plan ? `${k}${plan[1]} м` : '',
    depth: plan ? `${k}${plan[2]} м` : '',
    height: H ? `${hSoft ? '≈ ' : ''}${/до/.test((high && high[1]) || '') ? 'до ' : ''}${hText} м` : '',
    short: plan ? `${k}${plan[1]} × ${plan[2]} м` : '',
    source: typical ? 'Размеры из сборника УСН РК 8.02-03-2018. Изготовление уточняет менеджер.' : drawn ? 'Размеры из проектных чертежей.' : model.id === 'smart' ? 'Размеры по концепции, уточняются в проекте.' : 'Размеры примерные: чертежей по этой модели нет.'
  };
}

export function createSizes(scene) {
  const group = new THREE.Group(); scene.add(group);
  const paint = new THREE.MeshBasicMaterial({color:0xffa22b, depthTest:false, transparent:true, fog:false, toneMapped:false});
  const unit = new THREE.BoxGeometry(1, 1, 1);
  function bar() { const m = new THREE.Mesh(unit, paint); m.renderOrder = 20; group.add(m); return m; }
  function label() {
    const canvas = document.createElement('canvas'), map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({map, depthTest:false, transparent:true, sizeAttenuation:false, fog:false, toneMapped:false}));
    s.renderOrder = 21; group.add(s);
    return {s, canvas, map, text(t) {
      const g = canvas.getContext('2d'), font = '700 40px system-ui, "Segoe UI", sans-serif';
      g.font = font; canvas.width = Math.ceil(g.measureText(t).width) + 32; canvas.height = 60;
      g.font = font; g.fillStyle = 'rgba(12,18,26,.86)'; g.beginPath(); g.roundRect(0, 0, canvas.width, 60, 14); g.fill();
      g.fillStyle = '#ffd9a3'; g.textBaseline = 'middle'; g.fillText(t, 16, 32);
      map.dispose(); map.needsUpdate = true;
    }};
  }
  
  const dims = ['length', 'depth', 'height'].map(() => ({line:bar(), a:bar(), b:bar(), tag:label()}));
  let info = null, centre = new THREE.Vector3(), on = true;
  const THICK = .03;
  function lay(d, from, to, tick) {
    const mid = from.clone().add(to).multiplyScalar(.5), len = from.distanceTo(to), axis = to.clone().sub(from).normalize();
    d.line.position.copy(mid); d.line.scale.set(Math.max(THICK, Math.abs(axis.x) * len), Math.max(THICK, Math.abs(axis.y) * len), Math.max(THICK, Math.abs(axis.z) * len));
    for (const [m, p] of [[d.a, from], [d.b, to]]) { m.position.copy(p); m.scale.set(Math.max(THICK, tick.x), Math.max(THICK, tick.y), Math.max(THICK, tick.z)); }
    d.tag.s.position.copy(mid);
  }
  
  function set(model, box, top) {
    info = sizeInfo(model, top || box.max.y);
    box.getCenter(centre);
    dims[0].tag.text(info.length); dims[1].tag.text(info.depth); dims[2].tag.text(T('высота {h}', {h:trSize(info.height)}));
    return info;
  }
  
  function update(camera, view, stageHeight) {
    group.visible = on && !!info && !!info.L && view !== 'inside';
    if (!group.visible) return;
    const sx = camera.position.x >= centre.x ? 1 : -1, sz = camera.position.z >= centre.z ? 1 : -1;
    const x = centre.x + sx * (info.L / 2 + .45), z = centre.z + sz * (info.D / 2 + .55), y = .04;
    const V = (a, b, c) => new THREE.Vector3(a, b, c);
    lay(dims[0], V(centre.x - info.L / 2, y, z), V(centre.x + info.L / 2, y, z), V(THICK, THICK, .34));
    lay(dims[1], V(x, y, centre.z - info.D / 2), V(x, y, centre.z + info.D / 2), V(.34, THICK, THICK));
    const hx = centre.x - sx * (info.L / 2 + .45);
    lay(dims[2], V(hx, 0, z), V(hx, info.H, z), V(.34, THICK, THICK));
    for (const m of [dims[2].line, dims[2].a, dims[2].b, dims[2].tag.s]) m.visible = view !== 'plan';
    const px = Math.max(18, Math.min(26, stageHeight * .055)), k = px / Math.max(1, stageHeight) * 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    camera.updateMatrixWorld();
    for (const d of dims) {
      d.tag.s.scale.set(k * d.tag.canvas.width / d.tag.canvas.height, k, 1);
      
      const x = d.tag.s.position.clone().project(camera).x;
      d.tag.s.center.set(x > .42 ? .92 : x < -.42 ? .08 : .5, .5);
    }
  }
  return {set, update, setOn(v) { on = v; }, isOn:() => on};
}
