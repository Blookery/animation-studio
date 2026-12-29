
import * as THREE from
  'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

const viewport = document.getElementById('viewport');

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x20283a);

const camera = new THREE.PerspectiveCamera(
  45, viewport.clientWidth / viewport.clientHeight, 0.1, 100
);
camera.position.set(4, 3, 7);
camera.lookAt(0, 1, 0);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(viewport.clientWidth, viewport.clientHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
viewport.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xffffff, 0x445566, 2));

const light = new THREE.DirectionalLight(0xffffff, 2);
light.position.set(4, 8, 5);
scene.add(light);

const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(20, 20),
  new THREE.MeshStandardMaterial({ color: 0x303b50 })
);
floor.rotation.x = -Math.PI / 2;
floor.position.y = -0.05;
scene.add(floor);

const material = new THREE.MeshStandardMaterial({
  color: 0x7896db
});

function part(w, h, d, x, y, z) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d), material
  );
  mesh.position.set(x, y, z);
  scene.add(mesh);
  return mesh;
}

const body = part(0.8, 1, 0.4, 0, 1.5, 0);
const head = part(0.55, 0.55, 0.55, 0, 2.3, 0);
const leftArm = part(0.25, 0.85, 0.25, -0.6, 1.5, 0);
const rightArm = part(0.25, 0.85, 0.25, 0.6, 1.5, 0);
const leftLeg = part(0.3, 0.85, 0.3, -0.22, 0.45, 0);
const rightLeg = part(0.3, 0.85, 0.3, 0.22, 0.45, 0);

const parts = [body, head, leftArm, rightArm, leftLeg, rightLeg];

let playing = false;
let time = 0;
const duration = 2;

function animate(t) {
  requestAnimationFrame(animate);

  if (playing) time = (time + 0.016) % duration;

  const p = time / duration;
  const swing = Math.sin(p * Math.PI * 2);

  leftArm.rotation.z = swing * 0.5;
  rightArm.rotation.z = -swing * 0.5;
  leftLeg.rotation.x = swing * 0.3;
  rightLeg.rotation.x = -swing * 0.3;
  body.rotation.z = swing * 0.08;
  head.rotation.y = Math.sin(p * Math.PI * 2) * 0.08;

  document.getElementById('timeline').value = p * 100;
  renderer.render(scene, camera);
}

document.getElementById('play').onclick = () => playing = true;
document.getElementById('pause').onclick = () => playing = false;
document.getElementById('restart').onclick = () => {
  playing = false;
  time = 0;
};

document.getElementById('timeline').oninput = e => {
  playing = false;
  time = Number(e.target.value) / 100 * duration;
};

window.addEventListener('resize', () => {
  camera.aspect = viewport.clientWidth / viewport.clientHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(viewport.clientWidth, viewport.clientHeight);
});

document.getElementById('status').textContent = 'Studio ready';
animate();
