import * as THREE from 'three';

const $ = (id) => document.getElementById(id);

/* ------------------------------------------------------------------ *
 * Scene: one central sculpture of layered, flowing curtain sheets drawn as a
 * very fine white mesh. It drifts on its own and reacts to the cursor.
 * ------------------------------------------------------------------ */
const canvas = $('gl');
// On touch screens there is no mouse to move: say drag instead.
if (matchMedia('(pointer: coarse)').matches) $('hint').textContent = 'DRAG TO MOVE';
// Embedded in the portfolio's dialog, which has its own close button and full-screen link: hide ours.
if (window.top !== window) $('btnFull').hidden = true;
// If WebGL can't start (or the GPU drops it later), tell the portfolio dialog, which then shows the
// screen recording instead of a blank box. Opened on its own, it says so on the page.
function failed() {
  if (window.top !== window) window.parent.postMessage({ type: 'weave:failed' }, location.origin);
  else document.body.insertAdjacentHTML('beforeend', '<p style="position:fixed;inset:auto 0 45%;text-align:center">This piece needs WebGL, which this browser could not start.</p>');
}
canvas.addEventListener('webglcontextlost', failed);
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
} catch (e) {
  failed();
  throw e; // stop here: nothing below can run without WebGL
}
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setClearColor(0x000000, 1);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
camera.position.set(0, 0, 10);

const VERT = /* glsl */ `
  attribute vec2 aUV;
  uniform float uTime, uEnergy, uSeed;
  uniform float uLen, uTop, uRad, uTiers, uStar, uLobes, uTurn, uPhase, uTwist;
  uniform vec2 uMouse;
  uniform float uMouseAmt;
  varying vec3 vPos;
  varying vec2 vUV;
  varying vec2 vCoord;
  varying float vTri;
  const float PI = 3.14159265;

  // Asawa tiers: thin neck -> wide flared saucer -> thin neck, each tier a different size
  float sizeAt(float idx) { return 0.76 + 0.24 * sin(idx * 2.1 + uSeed * 6.0 + uPhase); }
  float radiusAt(float u) {
    float t = u * uTiers;
    float idx = floor(t);
    float f = t - idx;
    float tri = 1.0 - abs(2.0 * f - 1.0);
    return uRad * (0.09 + sizeAt(idx) * pow(tri, 2.2));
  }

  void main() {
    float u = aUV.x;          // 0 at the top, 1 at the bottom
    float v = aUV.y;          // around the form
    float s = uSeed * 6.0;

    float t = u * uTiers;
    float idx = floor(t);
    float f = t - idx;
    float tri = 1.0 - abs(2.0 * f - 1.0);   // 0 at the necks, 1 at the rim of each saucer

    float R = radiusAt(u);

    // true distance along the surface, so the mesh does not stretch on the steep flared parts
    float arc = 0.0;
    float du = u / 40.0;
    for (int i = 0; i < 40; i++) {
      float uu = (float(i) + 0.5) * du;
      float dR = (radiusAt(uu + 0.002) - radiusAt(uu - 0.002)) / 0.004;
      arc += sqrt(uLen * uLen + dR * dR) * du;
    }

    float th = v * 2.0 * PI + u * uTiers * 0.55 + u * uTwist + uTurn + uTime * 0.03 + 0.15 * sin(uTime * 0.15 + u * 5.0 + s);

    // pointed star-like rims, loose breathing, and a wavy lift of each rim
    float spike = pow(abs(cos(th * uLobes * 0.5)), 5.0);
    R *= 1.0 + uStar * (1.0 + 0.25 * sin(uTime * 0.3 + idx * 1.3)) * pow(tri, 2.5) * (spike - 0.35);
    R *= 1.0 + (0.17 * sin(uTime * 0.375 + idx * 1.7 + s) + 0.06 * sin(uTime * 0.675 - u * 6.0 + s * 2.0) + 0.18 * uEnergy) * tri;
    float lift = 0.20 * R * tri * tri * sin(th * 3.0 + idx * 1.3 + uTime * 0.26 + s) + 0.08 * R * tri * sin(th * 2.0 - uTime * 0.375 + idx);

    float sw = pow(u, 1.4);
    vec3 C = vec3(sw * (0.8 * sin(uTime * 0.3 + u * 1.6 + s) + 0.22 * sin(uTime * 0.13 + u * 3.1 + s * 2.0)),
                  uTop - u * uLen + lift,
                  sw * 0.4 * cos(uTime * 0.18 + u * 1.3 + s));
    vec3 p = C + vec3(R * cos(th), 0.0, R * 0.92 * sin(th));

    vec4 wp = modelMatrix * vec4(p, 1.0);

    vec2 dm = wp.xy - uMouse;
    float dist = length(dm);
    float inf = exp(-dist * dist / 3.5) * uMouseAmt;
    wp.xy += dm / (dist + 0.35) * inf * 0.5;
    wp.z += inf * (0.45 + 0.2 * sin(dist * 5.0 - uTime * 1.5));

    vPos = wp.xyz;
    vUV = aUV;
    vCoord = vec2(arc, v * 2.0 * PI * uRad * 0.5);
    vTri = tri;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const FRAG = /* glsl */ `
  uniform float uTone, uTime, uCell, uSeed, uContrast;
  varying vec3 vPos;
  varying vec2 vUV;
  varying vec2 vCoord;
  varying float vTri;
  const float PI = 3.14159265;

  float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float vnoise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
  }

  void main() {
    vec2 c = vCoord + uSeed * 31.0;
    // fine hand-knitted irregularity
    vec2 q = c / uCell;
    q += 0.45 * vec2(vnoise(q * 0.5 + 3.0), vnoise(q * 0.5 + 11.0)) - 0.22;
    q += 0.10 * vec2(vnoise(q * 2.3), vnoise(q * 2.3 + 5.0));

    // Asawa looped diamond lattice, tight like the knit photo
    float a = q.x + q.y;
    float b = q.x - q.y;
    a += 0.20 * sin(PI * b + 1.3);
    b += 0.20 * sin(PI * a);
    float d1 = abs(fract(a) - 0.5);
    float d2 = abs(fract(b) - 0.5);
    d1 = 0.5 - d1; d2 = 0.5 - d2;             // distance to the strand, 0 on it
    float wa = fwidth(a) + 1e-4, wb = fwidth(b) + 1e-4;
    float thin = 0.055;
    float c1 = 1.0 - smoothstep(thin, thin + wa * 1.3, d1);
    float c2 = 1.0 - smoothstep(thin, thin + wb * 1.3, d2);
    float core = max(c1, c2);
    float xing = c1 * c2;
    float haze = vnoise(q * 2.5 + uTime * 0.03);
    float h1 = exp(-d1 * d1 / (2.0 * 0.28 * 0.28));
    float h2 = exp(-d2 * d2 / (2.0 * 0.28 * 0.28));
    float halo = max(h1, h2) * (0.4 + 0.6 * haze);
    // fuzz: fibres standing off the yarn, fine and dense like mohair
    float hairN = vnoise(vec2(c.x * 45.0, c.y * 45.0 + uTime * 0.04)) * 0.5 + vnoise(vec2(c.x * 130.0 + 4.0, c.y * 130.0)) * 0.5;
    float hair = smoothstep(0.50, 0.88, hairN) * (0.30 + 1.4 * halo);

    // some patches denser, some a little more open, but fairly even overall
    float dens = smoothstep(0.25, 0.8, vnoise(c * 0.5 + 2.0));
    float airy = 0.45 + 0.55 * dens;
    float edge = smoothstep(0.0, 0.015, vUV.x) * (1.0 - smoothstep(0.985, 1.0, vUV.x));
    float fine = smoothstep(0.8, 1.6, wa);   // too fine to resolve -> soft haze instead of shimmer
    float coreA = mix(core, 0.30, fine);
    float haloA = mix(halo, 0.45, fine);

    // ---- 3D: a real light, rounded threads, shadows between layers, depth haze ----
    vec3 V = normalize(cameraPosition - vPos);
    vec3 rad = normalize(vec3(vPos.x, 0.0, vPos.z) + vec3(1e-4));
    vec3 n = normalize(cross(dFdx(vPos), dFdy(vPos)));
    if (dot(n, rad) < 0.0) n = -n;                       // n now points outward from the sculpture
    float nearSide = step(0.0, dot(rad, V));             // 1 = outside wall facing us, 0 = inside of the far wall
    vec3 nl = nearSide > 0.5 ? n : -n;                   // normal facing the viewer

    vec3 Ld = normalize(vec3(-0.60, 0.50, 0.62));
    float diff = smoothstep(-1.0, 1.0, dot(nl, Ld));
    float lit = nearSide > 0.5 ? (0.62 + 0.55 * diff) : (0.42 + 0.32 * diff);   // far wall is lit only through the mesh
    lit = clamp(0.80 + (lit - 0.80) * uContrast, 0.2, 2.0);
    float ao = mix(0.92, 0.84, clamp(uContrast, 0.0, 1.5)) + (1.0 - mix(0.92, 0.84, clamp(uContrast, 0.0, 1.5))) * smoothstep(0.0, 0.55, vTri);                        // necks sit in the saucers' shadow
    float rimL = pow(1.0 - max(dot(nl, V), 0.0), 3.0);
    float spec = pow(max(dot(reflect(-Ld, nl), V), 0.0), 18.0);

    // each thread is a little tube: bright on top, darker at its edges, knots where strands cross
    float tube1 = c1 * sqrt(clamp(1.0 - pow(d1 / (thin + wa), 2.0), 0.0, 1.0));
    float tube2 = c2 * sqrt(clamp(1.0 - pow(d2 / (thin + wb), 2.0), 0.0, 1.0));
    float tubeV = max(tube1, tube2);
    float thread = 0.72 + (0.20 + 0.20 * uContrast) * tubeV * 1.6 + 0.18 * xing * uContrast;

    // depth haze: far parts sink into the dark, near parts are brighter
    float depth = smoothstep(-3.4, 3.4, vPos.z);
    float depthK = mix(0.76, 1.08, depth);

    float rim = pow(1.0 - max(dot(nl, V), 0.0), 2.0);
    float alpha = (coreA * (0.55 + 0.30 * uContrast) + xing * 0.15 + haloA * 0.26 + hair * 0.38 + rim * 0.12 * haloA) * airy * edge;
    alpha *= mix(0.72, 1.0, depth);
    alpha = clamp(alpha, 0.0, 1.0);

    // soft dark fringe around the threads of near surfaces: darkens whatever sits behind, so layers separate
    float sh = max(1.0 - smoothstep(thin * 1.2, thin * 4.5, d1), 1.0 - smoothstep(thin * 1.2, thin * 4.5, d2));
    float dAlpha = sh * 0.05 * uContrast * nearSide * edge * (1.0 - fine) * mix(0.4, 1.0, depth);

    vec3 base = vec3(0.99, 0.985, 0.97) * uTone * depthK * (lit * ao * thread + 0.14 * rimL * nearSide + 0.12 * spec * nearSide * tubeV);
    base = base / (1.0 + 0.55 * base) * 1.55;   // soft shoulder: bright areas ease off instead of clipping to white
    float outA = alpha + dAlpha * (1.0 - alpha);
    if (outA < 0.004) discard;
    vec3 outRGB = (base * alpha + vec3(0.0) * dAlpha * (1.0 - alpha)) / outA;
    gl_FragColor = vec4(outRGB, outA);
  }
`;

function makeSheetGeometry(U, V) {
  const verts = (U + 1) * (V + 1);
  const aUV = new Float32Array(verts * 2);
  const pos = new Float32Array(verts * 3); // required by three, unused
  const id = (i, v) => i * (V + 1) + v;
  for (let i = 0; i <= U; i++) for (let v = 0; v <= V; v++) {
    const k = id(i, v) * 2;
    aUV[k] = i / U;
    aUV[k + 1] = v / V;
  }
  const idx = [];
  for (let i = 0; i < U; i++) for (let v = 0; v < V; v++) {
    const a = id(i, v), b = id(i + 1, v), c = id(i + 1, v + 1), d = id(i, v + 1);
    idx.push(a, b, c, a, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aUV', new THREE.BufferAttribute(aUV, 2));
  g.setIndex(idx);
  return g;
}

// A Ruth Asawa-style hanging form: a looped-mesh bulbed tube with two smaller forms nested inside it.
const TOP = 6.3;
const pivot = new THREE.Group();
pivot.scale.setScalar(0.95);
pivot.position.y = TOP * 0.95;
scene.add(pivot);
const weave = new THREE.Group();
weave.position.y = -TOP;
pivot.add(weave);

const LAYERS = [
  { scale: 1.12, tiers: 4, lobes: 7, star: 0.36, turn: 0.0, phase: 0.0, twist: 0.6, cell: 0.115, tone: 1.00, contrast: 0.8 },
  { scale: 0.46, tiers: 6, lobes: 5, star: 0.26, turn: 0.8, phase: 1.7, twist: -0.5, cell: 0.072, tone: 0.72, contrast: 0.7 },
  { scale: 0.18, tiers: 8, lobes: 4, star: 0.18, turn: 1.6, phase: 3.1, twist: 0.4, cell: 0.048, tone: 0.50, contrast: 0.6 },
];
const mouseUniform = new THREE.Vector2(0, -50);
const mats = [];
const sharedGeo = makeSheetGeometry(380, 140);
const L = LAYERS.length;
LAYERS.forEach((layer, i) => {
  for (const side of [THREE.BackSide, THREE.FrontSide]) {
    const mat = new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRAG,
      transparent: true, depthWrite: false, side,
      uniforms: {
        uTone: { value: layer.tone }, uTime: { value: 0 }, uEnergy: { value: 0 },
        uMouseAmt: { value: 0 }, uMouse: { value: mouseUniform },
        uSeed: { value: 0.18 }, uLen: { value: 12.6 }, uTop: { value: TOP },
        uRad: { value: 3.4 * layer.scale }, uTiers: { value: layer.tiers },
        uStar: { value: layer.star }, uLobes: { value: layer.lobes }, uTurn: { value: layer.turn },
        uPhase: { value: layer.phase }, uTwist: { value: layer.twist },
        uCell: { value: layer.cell }, uContrast: { value: layer.contrast },
      },
    });
    const mesh = new THREE.Mesh(sharedGeo, mat);
    mesh.frustumCulled = false;
    mesh.renderOrder = side === THREE.BackSide ? i : 2 * L - 1 - i;
    weave.add(mesh);
    mats.push(mat);
  }
});


function resize() {
  const w = innerWidth, h = innerHeight, aspect = w / h;
  renderer.setSize(w, h, false);
  camera.aspect = aspect;
  camera.position.z = 10 * Math.max(1, 1.15 / aspect);
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();

/* ------------------------------------------------------------------ *
 * Mouse: everything is eased so the cloth follows lazily, never jerks.
 * ------------------------------------------------------------------ */
const mouse = { nx: 0, ny: 0, x: 0, y: 0, amt: 0, tamt: 0, energy: 0, px: 0, py: 0 };
addEventListener('pointermove', (e) => {
  mouse.nx = (e.clientX / innerWidth) * 2 - 1;
  mouse.ny = -((e.clientY / innerHeight) * 2 - 1);
  mouse.tamt = 1;
  $('hint').classList.add('gone');
}, { passive: true });
document.documentElement.addEventListener('pointerleave', () => { mouse.tamt = 0; });

/* ------------------------------------------------------------------ *
 * Only draw while someone can see it. The loop stops when the demo is
 * scrolled out of view (the portfolio's dialog tells us by postMessage, and
 * an IntersectionObserver checks too), or when the tab is hidden. Time only
 * advances while drawing, so the sculpture resumes exactly where it paused.
 * ------------------------------------------------------------------ */
let t = 0, last = 0, raf = 0;
const want = { inView: true, parentSaysVisible: true, tabVisible: !document.hidden };
window.weaveFrames = 0; // frames drawn, handy for checking that pausing works
function sync() {
  const on = want.inView && want.parentSaysVisible && want.tabVisible;
  if (on && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
  if (!on && raf) { cancelAnimationFrame(raf); raf = 0; }
}
document.addEventListener('visibilitychange', () => { want.tabVisible = !document.hidden; sync(); });
addEventListener('message', (e) => {
  if (e.origin !== location.origin || !e.data || e.data.type !== 'weave:visible') return;
  want.parentSaysVisible = !!e.data.visible; sync();
});
if ('IntersectionObserver' in window) {
  new IntersectionObserver(([entry]) => { want.inView = entry.isIntersecting; sync(); }).observe(canvas);
}
let tilt = { x: 0, y: 0 };
function frame(now) {
  raf = requestAnimationFrame(frame);
  t += Math.min(0.1, (now - last) / 1000); // a long gap (e.g. a slow frame) never makes it jump
  last = now;
  if (++window.weaveFrames === 1 && window.top !== window) window.parent.postMessage({ type: 'weave:ready' }, location.origin);

  // cursor in world units on the z = 0 plane
  const halfH = Math.tan((camera.fov * Math.PI) / 360) * camera.position.z;
  const tx = mouse.nx * halfH * camera.aspect, ty = mouse.ny * halfH;
  mouse.x += (tx - mouse.x) * 0.07;
  mouse.y += (ty - mouse.y) * 0.07;
  mouse.amt += (mouse.tamt - mouse.amt) * 0.04;
  mouseUniform.set(mouse.x, mouse.y);

  // how fast the cursor is moving becomes a soft swell in the folds
  const speed = Math.hypot(mouse.x - mouse.px, mouse.y - mouse.py);
  mouse.px = mouse.x; mouse.py = mouse.y;
  const target = Math.min(1, speed * 6);
  mouse.energy += (target - mouse.energy) * (target > mouse.energy ? 0.08 : 0.015);

  for (const mat of mats) {
    const u = mat.uniforms;
    u.uTime.value = t;
    u.uEnergy.value = mouse.energy;
    u.uMouseAmt.value = mouse.amt;
  }

  // the whole sculpture leans slowly toward where you point
  // it hangs from one point: it swings a little toward the cursor and turns slowly
  tilt.y += (mouse.nx * 1.5 - tilt.y) * 0.04;
  tilt.x += (-mouse.ny * 0.32 - tilt.x) * 0.04;
  pivot.rotation.y = tilt.y + Math.sin(t * 0.07) * 0.15 + t * 0.02;
  pivot.rotation.z = -mouse.nx * 0.05 + Math.sin(t * 0.2) * 0.03;
  pivot.rotation.x = tilt.x + 0.2;
  renderer.render(scene, camera);
}
sync();

/* ------------------------------------------------------------------ UI */
$('btnFull').onclick = () => {
  try {
    const p = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
    if (p && p.catch) p.catch(() => {});
  } catch (e) { /* fullscreen can be refused inside an embedded frame */ }
};
addEventListener('keydown', (e) => { if (e.key === 'f') $('btnFull').click(); });

let idleTimer;
function wake() {
  document.body.classList.remove('idle');
  clearTimeout(idleTimer);
  idleTimer = setTimeout(() => document.body.classList.add('idle'), 3000);
}
['pointermove', 'keydown', 'touchstart'].forEach((ev) => addEventListener(ev, wake, { passive: true }));
wake();
