import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const $ = id => document.getElementById(id);
const viewport = $('viewport');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x20283a);
const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
camera.position.set(3, 2.6, 6);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
viewport.appendChild(renderer.domElement);
const orbit = new OrbitControls(camera, renderer.domElement);
orbit.target.set(0, 1.25, 0);
orbit.minDistance = 2;
orbit.maxDistance = 20;
orbit.update();
orbit.saveState();

scene.add(new THREE.HemisphereLight(0xffffff, 0x445566, 2));
const light = new THREE.DirectionalLight(0xffffff, 2);
light.position.set(4, 8, 5);
scene.add(light);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), new THREE.MeshStandardMaterial({ color: 0x303b50 }));
floor.rotation.x = -Math.PI / 2;
floor.position.y = -0.05;
scene.add(floor, new THREE.GridHelper(20, 20, 0x48557a, 0x3a4560));

// ---------- rig ----------
const bones = {};
const meshes = [];
const mat = color => new THREE.MeshStandardMaterial({ color });
function bone(name, parent, x, y, z) {
  const g = new THREE.Group();
  g.name = name;
  g.position.set(x, y, z);
  g.userData.rest = g.position.clone();
  parent.add(g);
  return (bones[name] = g);
}
function box(parent, w, h, d, x, y, z, color = 0x7896db) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color));
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}
function skin(name, ...args) {
  const m = box(bones[name], ...args);
  m.userData.bone = name;
  meshes.push(m);
}

// Minecraft proportions: 1 pixel = 0.075 units, 32 pixels tall
const SKIN = 0xd9a178, HAIR = 0x2b2233, SHIRT = 0x4f9d5a, PANTS = 0x3b4252, BOOT = 0x23262f;
bone('root', scene, 0, 0, 0);
bone('body', bones.root, 0, 0.9, 0);
bone('head', bones.body, 0, 0.9, 0);
skin('body', 0.6, 0.9, 0.3, 0, 0.45, 0, SHIRT);
skin('head', 0.6, 0.6, 0.6, 0, 0.3, 0, SKIN);
box(bones.head, 0.615, 0.15, 0.615, 0, 0.535, 0, HAIR);
box(bones.head, 0.615, 0.45, 0.08, 0, 0.3, -0.27, HAIR);
for (const x of [-0.14, 0.14]) box(bones.head, 0.14, 0.075, 0.02, x, 0.27, 0.305, 0x1b1e28); // eyes show facing
box(bones.head, 0.2, 0.05, 0.02, 0, 0.12, 0.305, 0x8a4f3d);
for (const [side, s] of [['left', -1], ['right', 1]]) {
  bone(side + 'Shoulder', bones.body, s * 0.455, 0.75, 0);
  bone(side + 'Elbow', bones[side + 'Shoulder'], 0, -0.3, 0);
  bone(side + 'Wrist', bones[side + 'Elbow'], 0, -0.3, 0);
  skin(side + 'Shoulder', 0.3, 0.3, 0.3, 0, 0, 0, SHIRT);
  skin(side + 'Shoulder', 0.295, 0.6, 0.295, 0, -0.45, 0, SKIN);
  bone(side + 'Hip', bones.root, s * 0.151, 0.9, 0);
  bone(side + 'Knee', bones[side + 'Hip'], 0, -0.45, 0);
  bone(side + 'Ankle', bones[side + 'Knee'], 0, -0.4, 0);
  skin(side + 'Hip', 0.298, 0.72, 0.298, 0, -0.36, 0, PANTS);
  skin(side + 'Hip', 0.3, 0.18, 0.3, 0, -0.81, 0, BOOT);
}
const names = Object.keys(bones);
const label = n => n.replace(/([A-Z])/g, ' $1').replace(/^./, c => c.toUpperCase());

// ---------- weapons (parented to the wrist, so they follow the hand) ----------
// Flat pixel items, one pixel thick, gripped in the fist and tipped upward like in Minecraft.
// Picture rows run top to bottom, columns run forward (+z). grip is the [column, row] held in the fist.
const PX = 0.07;
const INK = { d: 0x2b2233, w: 0x8a6a45, m: 0xc3ccda, l: 0xeef3fb, g: 0xffc857, f: 0xc9812f, r: 0x8a3b2f };
const sprites = {
  sword:   { grip: [2, 2], map: ['....g.........', '....gmmmmmmm..', 'dwwwglllllllll', '....gmmmmmmm..', '....g.........'] },
  pickaxe: { grip: [2, 3], map: ['.........mm..', '..........ml.', '...........ml', 'wwwwwwwwwwwml', '...........ml', '..........ml.', '.........mm..'] },
  axe:     { grip: [2, 3], map: ['.........mm.', '........mlll', '........mlll', 'wwwwwwwwwwml', '............', '............', '............'] },
  food:    { grip: [1, 2], map: ['..r..', '.fff.', 'fffff', '.fff.'] },
};
const tilt = { sword: -25, pickaxe: -25, axe: -25 };
// boxes: [width, height, depth, x, y, z, colour]
const solids = {
  // plate lies along the outer side of the arm
  shield: [[.07, 1.65, .9, .2, .2, 0, 0x8a6a45], [.08, .075, .96, .2, 1.02, 0, 0xc3ccda], [.08, .075, .96, .2, -.62, 0, 0xc3ccda], [.12, .3, .15, .25, .2, 0, 0xc3ccda]],
  bow: [[.07, .07, .42, 0, -.07, 0, 0x8a6a45], [.07, .07, .2, 0, 0, .3, 0x8a6a45], [.07, .07, .2, 0, 0, -.3, 0x8a6a45], [.07, .07, .14, 0, .07, .45, 0x8a6a45], [.07, .07, .14, 0, .07, -.45, 0x8a6a45], [.015, .015, .9, 0, .12, 0, 0xeef3fb]],
  crossbow: [[.1, .75, .1, 0, -.2, .05, 0x8a6a45], [.72, .08, .08, 0, -.52, .05, 0x555c66], [.72, .015, .015, 0, -.34, .11, 0xeef3fb]],
  blaster: [[.12, .16, .4, 0, 0, .1, 0x333b4d], [.07, .07, .35, 0, .03, .45, 0x9aa6bd], [.04, .04, .05, 0, .03, .65, 0x58f0ff]],
  staff: [[.07, .07, 1.5, 0, 0, .25, 0x6b4a2f], [.18, .18, .18, 0, 0, 1.05, 0x58f0ff]],
};
const weapons = { none: 0, ...sprites, ...solids };
function equip(side, kind) {
  const wrist = bones[side + 'Wrist'];
  const old = wrist.getObjectByName('weapon');
  if (old) wrist.remove(old);
  const g = new THREE.Group();
  g.name = 'weapon';
  g.position.y = -0.08;
  g.rotation.x = (tilt[kind] || 0) * Math.PI / 180;
  const art = sprites[kind];
  if (art) art.map.forEach((row, j) => [...row].forEach((ch, i) => {
    if (INK[ch] !== undefined) box(g, PX, PX, PX, 0, (art.grip[1] - j) * PX, (i - art.grip[0]) * PX, INK[ch]);
  }));
  for (const [w, h, d, x, y, z, c] of solids[kind] || []) box(g, w, h, d, x, y, z, c);
  if (kind === 'shield' && side === 'left') g.rotation.y = Math.PI; // outer side of either arm
  wrist.add(g);
}

// ---------- animation data ----------
let duration = 2, interp = 'smooth', tracks = {};
let time = 0, playing = false, selected = 'leftShoulder';
const EPS = 0.02;
const rest = n => ({ r: [0, 0, 0], p: [0, 0, 0] });
const copy = k => ({ r: [...k.r], p: [...(k.p || [0, 0, 0])] });

function demo() { // the original swing, rebuilt as keyframes
  const wave = (n, f) => tracks[n] = [0, 1, 0, -1, 0].map((s, i) => ({ t: i * duration / 4, r: f(s) }));
  wave('leftShoulder', s => [0, 0, -18 + s * 14]);
  wave('rightShoulder', s => [0, 0, 18 - s * 14]);
  wave('leftHip', s => [s * 17, 0, 0]);
  wave('rightHip', s => [-s * 17, 0, 0]);
  wave('body', s => [0, 0, s * 4.6]);
  wave('head', s => [0, s * 4.6, 0]);
}

const closed = k => k.length > 2 && k[0].t < EPS && duration - k.at(-1).t < EPS &&
  String([k[0].r, k[0].p]) === String([k.at(-1).r, k.at(-1).p]);

function sample(name, t) {
  const k = tracks[name];
  if (!k || !k.length) return rest(name);
  if (t <= k[0].t) return copy(k[0]);
  if (t >= k.at(-1).t) return copy(k.at(-1));
  const i = k.findIndex(key => key.t > t) - 1, a = k[i], b = k[i + 1];
  const span = b.t - a.t, u = (t - a.t) / span, loop = closed(k);
  const prev = k[i - 1] || (loop ? { ...k.at(-2), t: k.at(-2).t - duration } : null);
  const next = k[i + 2] || (loop ? { ...k[1], t: k[1].t + duration } : null);
  const val = (k, ch) => k[ch] || [0, 0, 0];
  const mix = ch => val(a, ch).map((v, j) => {
    const w = val(b, ch)[j];
    if (interp === 'step') return v;
    if (interp === 'linear') return v + (w - v) * u;
    const m0 = prev ? (w - val(prev, ch)[j]) / (b.t - prev.t) * span : 0;
    const m1 = next ? (val(next, ch)[j] - v) / (next.t - a.t) * span : 0;
    const u2 = u * u, u3 = u2 * u;
    return (2*u3 - 3*u2 + 1) * v + (u3 - 2*u2 + u) * m0 + (3*u2 - 2*u3) * w + (u3 - u2) * m1;
  });
  return { r: mix('r'), p: mix('p') };
}

function pose() {
  for (const n of names) {
    const { r, p } = sample(n, time);
    bones[n].rotation.set(...r.map(THREE.MathUtils.degToRad));
    if (p) bones[n].position.copy(bones[n].userData.rest).add(new THREE.Vector3(...p));
  }
}

const keyAt = (n, t) => (tracks[n] || []).find(k => Math.abs(k.t - t) < EPS);
function setKey(n, value) {
  const k = tracks[n] ||= [];
  const loop = closed(k);
  if (!k.length && time > EPS) k.push({ t: 0, ...rest(n) });
  const found = keyAt(n, time);
  if (found) Object.assign(found, copy(value));
  else k.push({ t: time, ...copy(value) });
  k.sort((a, b) => a.t - b.t);
  // editing either end of a looping track keeps the loop seamless
  if (loop && (time < EPS || duration - time < EPS)) for (const end of [k[0], k.at(-1)]) Object.assign(end, copy(value));
}

// ---------- interface ----------
const say = text => $('status').textContent = text;
const sliders = [];
for (const [ch, i, text, max] of [['r',0,'Rot X',180], ['r',1,'Rot Y',180], ['r',2,'Rot Z',180], ['p',0,'Move X',3], ['p',1,'Move Y',3], ['p',2,'Move Z',3]]) {
  const row = document.createElement('label');
  row.className = 'axis';
  row.innerHTML = `${text}<input type="range" min="${-max}" max="${max}" step="${ch === 'r' ? 1 : 0.01}"><output></output>`;
  $('sliders').appendChild(row);
  const input = row.querySelector('input');
  input.oninput = () => {
    playing = false;
    const value = sample(selected, time);
    value[ch][i] = Number(input.value);
    setKey(selected, value);
    refresh();
  };
  sliders.push({ ch, i, row, input, out: row.querySelector('output') });
}

function syncValues() {
  const value = sample(selected, time);
  for (const s of sliders) {
    s.row.style.display = value[s.ch] ? '' : 'none';
    if (!value[s.ch]) continue;
    s.input.value = value[s.ch][s.i];
    s.out.value = +value[s.ch][s.i].toFixed(s.ch === 'r' ? 0 : 2);
  }
  $('timeline').value = time / duration * 100;
  $('clock').value = `${time.toFixed(2)} / ${duration.toFixed(2)} s`;
}

function marks() {
  $('marks').replaceChildren(...(tracks[selected] || []).map(k => {
    const b = document.createElement('button');
    b.style.left = k.t / duration * 100 + '%';
    b.setAttribute('aria-label', `Key at ${k.t.toFixed(2)} seconds`);
    b.onclick = () => { playing = false; time = k.t; refresh(); };
    return b;
  }));
}

function refresh() { pose(); syncValues(); marks(); }

function select(n) {
  selected = $('bone').value = n;
  for (const m of meshes) m.material.emissive.set(m.userData.bone === n ? 0x553300 : 0);
  refresh();
}

for (const n of names.filter(n => !/Elbow|Wrist|Knee|Ankle/.test(n))) $('bone').add(new Option(label(n), n));
$('bone').onchange = e => select(e.target.value);
for (const [id, side] of [['weaponL', 'left'], ['weaponR', 'right']]) {
  for (const w of Object.keys(weapons)) $(id).add(new Option(label(w), w));
  $(id).onchange = e => equip(side, e.target.value);
}

$('play').onclick = () => playing = true;
$('pause').onclick = () => { playing = false; refresh(); };
$('restart').onclick = () => { playing = false; time = 0; refresh(); };
$('view').onclick = () => orbit.reset();
$('timeline').oninput = e => {
  playing = false;
  time = e.target.value / 100 * duration;
  pose(); syncValues();
};
$('addKey').onclick = () => { playing = false; setKey(selected, sample(selected, time)); refresh(); say('Key added for ' + label(selected)); };
$('delKey').onclick = () => {
  const k = keyAt(selected, time);
  if (!k) return say('No key here. Tap a yellow dot first.');
  tracks[selected].splice(tracks[selected].indexOf(k), 1);
  refresh();
  say('Key deleted');
};
function setDuration(d) { // stretches all keys to the new length
  const s = d / duration;
  for (const k of Object.values(tracks).flat()) k.t *= s;
  time *= s;
  duration = d;
}
$('duration').onchange = e => {
  setDuration(Math.min(60, Math.max(0.2, Number(e.target.value) || duration)));
  e.target.value = duration;
  refresh();
};
$('interp').onchange = e => { interp = e.target.value; refresh(); };

// tap a body part to select it (drags are left to the camera)
let down;
renderer.domElement.addEventListener('pointerdown', e => down = e.isPrimary ? [e.clientX, e.clientY] : null);
renderer.domElement.addEventListener('pointerup', e => {
  if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
  const box = renderer.domElement.getBoundingClientRect();
  const ray = new THREE.Raycaster();
  ray.setFromCamera(new THREE.Vector2((e.clientX - box.left) / box.width * 2 - 1, 1 - (e.clientY - box.top) / box.height * 2), camera);
  const hit = ray.intersectObjects(meshes, false)[0];
  if (hit) select(hit.object.userData.bone);
});

// ---------- JSON ----------
$('export').onclick = () => {
  const data = { version: 1, duration, interpolation: interp, weapons: { left: $('weaponL').value, right: $('weaponR').value }, tracks };
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
  a.download = 'animation.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  say('Exported animation.json');
};
$('import').onclick = () => $('file').click();
const triple = v => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite);
$('file').onchange = async e => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    const d = JSON.parse(await file.text());
    if (!(d.duration >= 0.2 && d.duration <= 60) || !d.tracks) throw new Error('not an animation file');
    const next = {};
    for (const n of names) {
      if (!d.tracks[n]) continue;
      next[n] = d.tracks[n].map(k => {
        if (!Number.isFinite(k.t) || k.t < 0 || k.t > d.duration + EPS || !triple(k.r) || (n === 'root' && !triple(k.p)) || (k.p !== undefined && !triple(k.p))) throw new Error('bad key in ' + n);
        return { t: k.t, r: [...k.r], p: [...(k.p || [0, 0, 0])] };
      }).sort((a, b) => a.t - b.t);
    }
    playing = false; time = 0; tracks = next; duration = d.duration;
    interp = ['linear', 'step'].includes(d.interpolation) ? d.interpolation : 'smooth';
    $('duration').value = duration; $('interp').value = interp;
    for (const [id, side] of [['weaponL', 'left'], ['weaponR', 'right']]) {
      const w = d.weapons?.[side];
      $(id).value = Object.hasOwn(weapons, w) ? w : 'none';
      equip(side, $(id).value);
    }
    refresh();
    say('Imported ' + file.name);
  } catch (err) {
    say('Import failed: ' + err.message);
  }
  e.target.value = '';
};

// ---------- loop ----------
new ResizeObserver(() => {
  const w = viewport.clientWidth, h = viewport.clientHeight;
  renderer.setSize(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}).observe(viewport);

demo();
$('weaponR').value = 'sword';
equip('right', 'sword');
select(selected);
say('Studio ready. Tap a body part, then drag its sliders.');

const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.1);
  if (playing) { time = (time + dt) % duration; pose(); syncValues(); }
  renderer.render(scene, camera);
});
