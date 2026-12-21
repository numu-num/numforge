/*
  3D background: a dark machine city floating in a void, outlined megastructures,
  a giant turning ring, drifting data cubes and dust.
  The camera glides forward as you scroll and leans with the mouse.
*/
// Loaded as a normal script (not type="module") so it also runs when index.html is
// opened straight from disk (file://), where browsers block local module files.
(async () => {
const THREE = await import('https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.module.min.js');

const canvas = document.getElementById('space');
const css = getComputedStyle(document.documentElement);
const col = n => new THREE.Color(css.getPropertyValue(n).trim() || '#4f78dc');
const BG = col('--bg'), ACC = col('--acc'), H2 = col('--h2'), H3 = col('--h3');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'low-power' }); }
catch (e) { canvas.remove(); console.warn('NumForge: WebGL is not available, 3D background off.', e); return; }
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.setClearColor(BG);

const scene = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(60, 1, 0.5, 400);

// deterministic random so the city looks the same each visit
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

function buildCity() {
scene.fog = new THREE.FogExp2(BG, 0.0085);
/* ---------- floor grid ---------- */
const grid = new THREE.GridHelper(800, 160, ACC.clone().multiplyScalar(.35), ACC.clone().multiplyScalar(.16));
grid.position.y = -20;
scene.add(grid);

/* ---------- towers ---------- */
const box = new THREE.BoxGeometry(1, 1, 1);
const edges = new THREE.EdgesGeometry(box);
const towerFill = new THREE.MeshBasicMaterial({ color: BG.clone().lerp(ACC, .05) });
const lineMats = [ACC, H2, H3].map(c => new THREE.LineBasicMaterial({ color: c.clone().multiplyScalar(.55) }));
const windowPts = [], windowCols = [];
const city = new THREE.Group();
for (let i = 0; i < 150; i++) {
  const x = (rnd() - .5) * 260;
  const z = -rnd() * 320 + 40;
  if (Math.abs(x) < 26 && z > -150) continue; // keep a corridor for the camera
  const w = 3 + rnd() * 9, d = 3 + rnd() * 9, h = 12 + Math.pow(rnd(), 2) * 110;
  const m = new THREE.Mesh(box, towerFill);
  m.scale.set(w, h, d); m.position.set(x, -20 + h / 2, z);
  const l = new THREE.LineSegments(edges, lineMats[i % 3]);
  l.scale.copy(m.scale); l.position.copy(m.position);
  city.add(m, l);
  // a few lit windows on the side facing the camera
  const n = Math.floor(rnd() * 14);
  for (let k = 0; k < n; k++) {
    windowPts.push(x + (rnd() - .5) * w * .8, -20 + rnd() * h, z + d / 2 + .05);
    const c = rnd() < .8 ? ACC : (rnd() < .5 ? H2 : H3);
    windowCols.push(c.r, c.g, c.b);
  }
}
scene.add(city);
const winGeo = new THREE.BufferGeometry();
winGeo.setAttribute('position', new THREE.Float32BufferAttribute(windowPts, 3));
winGeo.setAttribute('color', new THREE.Float32BufferAttribute(windowCols, 3));
const winMat = new THREE.PointsMaterial({ size: .55, vertexColors: true, transparent: true, opacity: .9 });
scene.add(new THREE.Points(winGeo, winMat));

/* ---------- the ring (a giant machine halo over the city) ---------- */
const ring = new THREE.Group();
const r1 = new THREE.Mesh(new THREE.TorusGeometry(46, .25, 6, 160), new THREE.MeshBasicMaterial({ color: ACC }));
const r2 = new THREE.Mesh(new THREE.TorusGeometry(52, .12, 4, 200), new THREE.MeshBasicMaterial({ color: H2 }));
const spokes = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.CylinderGeometry(40, 40, 2, 48, 1, true)),
  new THREE.LineBasicMaterial({ color: ACC.clone().multiplyScalar(.5) }));
spokes.rotation.x = Math.PI / 2;
const core = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(9, 1)),
  new THREE.LineBasicMaterial({ color: H3 }));
ring.add(r1, r2, spokes, core);
ring.position.set(0, 38, -150);
scene.add(ring);

/* ---------- drifting data cubes ---------- */
const cubes = [];
const cubeMats = [ACC, H2, H3].map(c => new THREE.LineBasicMaterial({ color: c, transparent: true, opacity: .75 }));
for (let i = 0; i < 46; i++) {
  const c = new THREE.LineSegments(edges, cubeMats[i % 3]);
  const s = .4 + rnd() * 1.6;
  c.scale.setScalar(s);
  c.position.set((rnd() - .5) * 90, -14 + rnd() * 50, 30 - rnd() * 200);
  c.userData = { vy: .4 + rnd() * 1.2, rx: (rnd() - .5) * .8, ry: (rnd() - .5) * .8 };
  cubes.push(c); scene.add(c);
}

/* ---------- dust ---------- */
const dustN = 1400, dust = new Float32Array(dustN * 3);
for (let i = 0; i < dustN; i++) { dust[i * 3] = (rnd() - .5) * 240; dust[i * 3 + 1] = -20 + rnd() * 110; dust[i * 3 + 2] = 40 - rnd() * 320; }
const dustGeo = new THREE.BufferGeometry();
dustGeo.setAttribute('position', new THREE.BufferAttribute(dust, 3));
scene.add(new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: ACC.clone().lerp(new THREE.Color('#ffffff'), .3), size: .18, transparent: true, opacity: .55 })));

return {
  camera(t, sc, mx, my) {
    const z = 34 - sc * 120 - Math.sin(t * .05) * 2;
    cam.position.set(mx * 8 + Math.sin(t * .07) * 1.5, 6 - sc * 14 - my * 3, z);
    cam.lookAt(mx * 14, 10 - sc * 8 - my * 6, z - 60);
  },
  update(t, dt) {
    ring.rotation.z = t * .04;
    ring.rotation.x = .35 + Math.sin(t * .1) * .05;
    core.rotation.y = t * .2; core.rotation.x = t * .13;
    r2.rotation.z = -t * .07;
    for (const c of cubes) {
      c.position.y += c.userData.vy * dt;
      c.rotation.x += c.userData.rx * dt; c.rotation.y += c.userData.ry * dt;
      if (c.position.y > 50) c.position.y = -16;
    }
    winMat.opacity = .75 + Math.sin(t * 2.3) * .15;
  }
};
}

const world = buildCity();

/* ---------- camera motion ---------- */
let scrollT = 0, mx = 0, my = 0, smx = 0, smy = 0, sScroll = 0;
const onScroll = () => {
  const max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
  scrollT = scrollY / max;
};
addEventListener('scroll', onScroll, { passive: true });
addEventListener('pointermove', e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; }, { passive: true });
onScroll(); sScroll = scrollT;

function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  cam.aspect = w / h; cam.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

let last = performance.now(), acc = 0, t = 0, running = true;
const STEP = 1 / 30; // 30 fps is plenty for a slow background
function frame(now) {
  if (!running) return;
  requestAnimationFrame(frame);
  acc += Math.min(.1, (now - last) / 1000); last = now;
  if (acc < STEP) return;
  const dt = acc; acc = 0; t += dt;
  draw(dt);
}
function draw(dt) {
  const k = dt ? Math.min(1, dt * 3) : 1;
  sScroll += (scrollT - sScroll) * k;
  if (dt) { smx += (mx - smx) * Math.min(1, dt * 2); smy += (my - smy) * Math.min(1, dt * 2); }

  world.camera(t, sScroll, smx, smy);
  world.update(t, dt);
  renderer.render(scene, cam);
}

if (still) { draw(0); addEventListener('scroll', () => draw(0), { passive: true }); }
else requestAnimationFrame(frame);

document.addEventListener('visibilitychange', () => {
  if (still) return;
  running = !document.hidden;
  if (running) { last = performance.now(); requestAnimationFrame(frame); }
});
})();
