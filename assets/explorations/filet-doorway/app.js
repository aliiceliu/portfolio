import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

/* Filet: a huge filet crochet wall with an arched doorway, floating in black space.
 * Same embed rules as the Asawa demo (assets/explorations/asawa-weave/app.js):
 *  - In the portfolio's dialog it hides its own full-screen button, and leaves the scroll wheel to the dialog.
 *  - It says weave:ready on its first frame and weave:failed if WebGL can't start, so the dialog can show the recording.
 *  - It only draws while it's on screen (weave:visible from the dialog, an IntersectionObserver, and the tab). */

const $ = (id) => document.getElementById(id);
const embedded = window.top !== window;
const coarse = matchMedia('(pointer: coarse)').matches;
if (embedded) $('btnFull').hidden = true;
$('hint').textContent = embedded ? 'Drag to look' : coarse ? 'Drag to look · pinch to zoom' : 'Drag to look · scroll to zoom';

function failed() {
  if (embedded) window.parent.postMessage({ type: 'weave:failed' }, location.origin);
  else document.body.insertAdjacentHTML('beforeend', '<p style="position:fixed;inset:auto 0 45%;text-align:center">This piece needs WebGL, which this browser could not start.</p>');
}

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
let seed;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const R = (a, b) => a + (b - a) * rnd();
const hash = (a, b) => { const h = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return h - Math.floor(h); };
function honey(x0, y0, w, h, a, hy, jit, salt) {
  const lines = [], nK = Math.ceil(w / (2 * a)) + 2, nJ = Math.ceil(h / hy) + 2;
  const nd = (c, j) => [x0 + c * a + (hash(c + salt, j) - 0.5) * jit, y0 + j * hy + (hash(j + salt, c + 9) - 0.5) * jit];
  for (let k = -1; k < nK; k++) {
    const pts = [];
    for (let j = -1; j < nJ; j++) { const p = nd(2 * k + (((j + k) & 1) ? 1 : -1), j); pts.push(p, [p[0], p[1] + hy * 0.3]); }
    lines.push(pts);
  }
  return lines;
}
function inPoly(x, y, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

function buildLace(W, H, opts = {}) {
  seed = opts.seed || 20261220;
  const out = { net: [], fill: [], edge: [], ew: [], polys: [] }, polys = [], taken = (opts.holes || []).slice();
  // outlines carry a width per point: thick (4x the net) at the base, thin (2x) at the tip
  const edge = (pts, wf) => { out.edge.push(pts); out.ew.push(pts.map((_, i) => wf(i / Math.max(1, pts.length - 1)))); };
  // keep motifs from piling on top of each other, so each one stays readable
  const free = (x, y, r) => taken.every(([a, b, q]) => Math.hypot(x - a, y - b) > (r + q) * 0.8);
  const take = (x, y, r) => taken.push([x, y, r]);
  const addFill = (poly, frame, cell = 0.016) => {
    polys.push(poly); out.polys.push(poly.concat([poly[0]]));
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const [x, y] of poly) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const { ox, oy, dx, dy, w, h } = frame, px = -dy, py = dx;
    for (const l of honey(-0.05, -h, w + 0.1, 2 * h, cell, cell * 1.9, cell * 0.3, (rnd() * 1000) | 0)) {
      let run = [];
      for (const [u, v] of l) {
        const p = [ox + dx * u + px * v, oy + dy * u + py * v];
        if (p[0] > x0 && p[0] < x1 && p[1] > y0 && p[1] < y1 && inPoly(p[0], p[1], poly)) run.push(p);
        else { if (run.length > 1) out.fill.push(run); run = []; }
      }
      if (run.length > 1) out.fill.push(run);
    }
  };
  const leaf = (bx, by, ang, L, Wd, force) => {
    const dx = Math.cos(ang), dy = Math.sin(ang), px = -dy, py = dx;
    const mx = bx + dx * L * 0.5, my = by + dy * L * 0.5;
    if (!force && !free(mx, my, L * 0.45)) return;
    take(mx, my, L * 0.45);
    const tip = [bx + dx * L, by + dy * L];
    const w1 = Wd * R(0.85, 1.3), w2 = Wd * R(0.85, 1.3), m = R(0.35, 0.55);
    const c1 = [bx + dx * L * m + px * w1, by + dy * L * m + py * w1], c2 = [bx + dx * L * m - px * w2, by + dy * L * m - py * w2];
    const q = (a, c, b, t) => [(1 - t) ** 2 * a[0] + 2 * (1 - t) * t * c[0] + t * t * b[0], (1 - t) ** 2 * a[1] + 2 * (1 - t) * t * c[1] + t * t * b[1]];
    const pts = [];
    for (let i = 0; i <= 16; i++) pts.push(q([bx, by], c1, tip, i / 16));
    for (let i = 1; i <= 16; i++) pts.push(q(tip, c2, [bx, by], i / 16));
    pts.forEach((p, i) => { if (i % 32) { const o = 0.01 * Math.sin(i * 1.9 + bx * 7); p[0] += px * o; p[1] += py * o; } });
    addFill(pts, { ox: bx, oy: by, dx, dy, w: L, h: Math.max(w1, w2) });
    edge(pts.concat([pts[0]]), (t) => 2 + 2 * Math.abs(Math.cos(Math.PI * t)));
    const rib = []; for (let i = 0; i <= 6; i++) { const t = 0.08 + 0.7 * i / 6; rib.push([bx + dx * L * t, by + dy * L * t]); }
    edge(rib, (t) => 3.2 - 1.6 * t);
  };
  const disc = (x, y, r, force) => {
    if (!force && !free(x, y, r)) return;
    take(x, y, r);
    const poly = []; for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2; poly.push([x + Math.cos(a) * r, y + Math.sin(a) * r]); }
    addFill(poly, { ox: x - r, oy: y, dx: 1, dy: 0, w: 2 * r, h: r }, 0.012);
    edge(poly.concat([poly[0]]), () => 3);
    if (r > 0.06) { const inner = poly.map(([a, b]) => [x + (a - x) * 0.55, y + (b - y) * 0.55]); edge(inner.concat([inner[0]]), () => 2.2); }
  };
  const flower = (x, y, size) => {
    if (!free(x, y, size * 0.9)) return;
    const n = 5 + ((rnd() * 3) | 0), rot = rnd() * 6.283;
    for (let i = 0; i < n; i++) { const a = rot + i * 6.283 / n + R(-0.15, 0.15), rc = size * 0.16; leaf(x + Math.cos(a) * rc, y + Math.sin(a) * rc, a, size * R(0.75, 1.05), size * 0.55, true); }
    disc(x, y, size * 0.24, true);
    take(x, y, size * 1.05);
  };

  // clusters placed by fraction of the panel, so the layout holds on any screen shape
  const clusters = opts.clusters || [
    { fx: 0.66, fy: 0.68, r: 0.95, type: 'flower', n: 6 },
    { fx: 0.27, fy: 0.78, r: 0.6, type: 'flower', n: 4 },
    { fx: 0.12, fy: 0.42, r: 0.6, type: 'vine', n: 4 },
    { fx: 0.42, fy: 0.42, r: 0.7, type: 'vine', n: 5 },
    { fx: 0.83, fy: 0.25, r: 0.8, type: 'coral', n: 7 },
    { fx: 0.92, fy: 0.72, r: 0.5, type: 'flower', n: 3 },
    { fx: 0.3, fy: 0.13, r: 0.5, type: 'coral', n: 4 },
    { fx: 0.6, fy: 0.15, r: 0.45, type: 'vine', n: 3 },
  ];
  // big central flowers first, so everything else grows around them
  for (const cl of clusters) if (cl.type === 'flower') flower(cl.fx * W, cl.fy * H, R(0.45, 0.55));
  for (const cl of clusters) {
    const cx = cl.fx * W, cy = cl.fy * H;
    const grow = (x, y, ang, len, depth) => {
      const pts = [[x, y]]; let a = ang, curv = R(-1, 1), s = 0, side = rnd() < 0.5 ? 1 : -1, next = R(0.06, 0.14);
      const branchP = cl.type === 'coral' ? 0.04 : 0.012, step = 0.03;
      while (s < len) {
        curv = clamp(curv + R(-0.45, 0.45), -1.5, 1.5);
        a += curv * step; x += Math.cos(a) * step; y += Math.sin(a) * step; s += step; pts.push([x, y]);
        if (y < 0.05 || y > H - 0.05 || x < 0.05 || x > W - 0.05) break;
        if (s > next) {
          if (cl.type === 'coral') { if (rnd() < 0.18) disc(x + Math.cos(a + side * 1.4) * 0.05, y + Math.sin(a + side * 1.4) * 0.05, R(0.03, 0.055)); }
          else { const L = R(0.24, 0.4) * (1 - 0.3 * s / len); leaf(x, y, a + side * R(0.6, 1.0), L, L * 0.55); }
          side = -side; next = s + R(0.2, 0.34) * (cl.type === 'coral' ? 1.2 : 1);
        }
        if (depth < (cl.type === 'coral' ? 3 : 2) && rnd() < branchP && len - s > 0.2) grow(x, y, a + side * R(0.5, 1.1), (len - s) * R(0.4, 0.75), depth + 1);
      }
      edge(pts, (t) => (depth ? 2.6 : 3.4) - 1.2 * t);
      if (cl.type === 'flower' && depth === 0) flower(x, y, R(0.22, 0.32));
      else if (cl.type === 'coral') { if (rnd() < 0.5) disc(x, y, R(0.035, 0.06)); else leaf(x, y, a, R(0.1, 0.16), 0.08); }
      else leaf(x, y, a, R(0.24, 0.34), 0.15);
    };
    for (let i = 0; i < cl.n; i++) {
      let ang = i / cl.n * 6.283 + R(-0.4, 0.4);
      if (cl.type === 'vine') ang = (i % 2 ? Math.PI / 2 : -Math.PI / 2) + R(-0.7, 0.7);
      const r0 = cl.type === 'flower' ? 0.42 : 0.05;   // stems start outside the big central flower
      grow(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0, ang, cl.r * R(0.55, 1), 0);
    }
    if (cl.type === 'vine') leaf(cx, cy, R(0, 6.28), 0.38, 0.2);
  }

  // the open net, cleared wherever a motif sits so each motif reads as its own lace
  for (const L of honey(0, 0, W, H, 0.068, 0.13, 0.075, opts.salt || 3)) {
    let run = [];
    for (const p of L) {
      if (polys.some((poly) => inPoly(p[0], p[1], poly))) { if (run.length > 1) out.net.push(run); run = []; }
      else run.push(p);
    }
    if (run.length > 1) out.net.push(run);
  }
  return out;
}


/* ---------- draw one lace piece into two images: the open net, and the motifs that sit just in front of it ---------- */
const CREAM = (a) => `rgba(243,236,221,${a})`;
// one tile of a large piece: the strip from x0 to x0 + tw metres, so the whole wall stays sharp
function drawPiece(lace, H, pxm, x0, tw, cut) {
  const cw = Math.round(tw * pxm), ch = Math.round(H * pxm);
  const lw = pxm / 290;                       // matches the flat page's line widths
  const P = ([x, y]) => [(x - x0) * pxm, (H - y) * pxm];
  const path = (c, lines, close) => { c.beginPath(); for (const l of lines) { l.forEach((p, i) => { const [x, y] = P(p); i ? c.lineTo(x, y) : c.moveTo(x, y); }); if (close) c.closePath(); } };
  const mk = () => { const c = document.createElement('canvas'); c.width = cw; c.height = ch; const g = c.getContext('2d'); g.lineCap = g.lineJoin = 'round'; return [c, g]; };
  const [netC, n] = mk(), [motC, m] = mk();
  n.lineWidth = 1.1 * lw; n.strokeStyle = CREAM(1); path(n, lace.net); n.stroke();
  // soft halo, a dark border that lifts each motif off the net, then a light cream fill
  for (const [w, col] of [[14, CREAM(.045)], [7, CREAM(.05)], [4, '#000']]) { m.lineWidth = w * lw; m.strokeStyle = col; path(m, lace.polys); m.stroke(); }
  m.fillStyle = CREAM(.13); path(m, lace.polys, true); m.fill();
  m.lineWidth = 0.8 * lw; m.strokeStyle = CREAM(.55); path(m, lace.fill); m.stroke();
  // tapered cord outlines: thick at the base, thin at the tip
  m.strokeStyle = CREAM(.95);
  const buckets = new Map();
  lace.edge.forEach((l, li) => { const w = lace.ew[li]; for (let k = 0; k + 1 < l.length; k++) {
    const q = Math.round((w[k] + w[k + 1]) * 2) / 4; let b = buckets.get(q); if (!b) buckets.set(q, b = []); b.push([l[k], l[k + 1]]); } });
  for (const [q, segs] of buckets) { m.lineWidth = q * 1.1 * lw; m.beginPath(); for (const [a, b] of segs) { m.moveTo(...P(a)); m.lineTo(...P(b)); } m.stroke(); }
  if (cut) for (const g of [n, m]) { g.globalCompositeOperation = 'destination-out'; g.beginPath(); cut(g, pxm, H, x0); g.fill(); g.globalCompositeOperation = 'source-over'; }
  // the doorway's edging: a bold cord around the arch, thickest at the base and thinning toward the top, with a soft halo
  if (lace.rim) {
    const rim = lace.rim, N = rim.length - 1;
    for (const [w, col] of [[26, CREAM(.03)], [15, CREAM(.045)]]) { m.lineWidth = w * lw; m.strokeStyle = col; path(m, [rim]); m.stroke(); }
    m.strokeStyle = CREAM(.68);
    for (let k = 0; k < N; k++) {
      const t = (k + 0.5) / N, w = 5 + 4 * Math.abs(Math.cos(Math.PI * t));     // 9x the net at the base, 5x at the top
      m.lineWidth = w * 1.1 * lw; m.beginPath(); m.moveTo(...P(rim[k])); m.lineTo(...P(rim[k + 1])); m.stroke();
    }
    // the twist of the cord, as small slanted marks along it
    m.lineWidth = 1.3 * lw; m.strokeStyle = "rgba(0,0,0,.4)"; m.beginPath();
    for (let k = 0; k < N; k += 2) {
      const [x1, y1] = P(rim[k]), [x2, y2] = P(rim[k + 1]), dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, h = 3 * lw;
      m.moveTo(x1 - ux * h + uy * h, y1 - uy * h - ux * h); m.lineTo(x1 + ux * h - uy * h, y1 + uy * h + ux * h);
    }
    m.stroke();
  }
  return [netC, motC];
}

/* ---------- scene: black space, soft fade with distance ---------- */
const canvas = $('gl');
canvas.addEventListener('webglcontextlost', failed);
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
} catch (e) {
  failed();
  throw e;
}
// WebGL is up; the lace still takes a few seconds to draw, so ask the dialog to wait for it
if (embedded) window.parent.postMessage({ type: 'weave:started' }, location.origin);
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
renderer.setSize(innerWidth, innerHeight);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x000000);
scene.fog = new THREE.Fog(0x000000, 4, 13);
const camera = new THREE.PerspectiveCamera(42, innerWidth / innerHeight, 0.05, 60);
camera.position.set(-1.2, 1.5, 4.6);
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 1.5, 0);
controls.enableDamping = true; controls.dampingFactor = 0.06;
controls.enablePan = false; controls.minDistance = 1.0; controls.maxDistance = 7.5;
controls.enableZoom = !embedded;                                            // in the dialog, the wheel scrolls the page
controls.minAzimuthAngle = -0.55; controls.maxAzimuthAngle = 0.55;          // stay in front, so the lace always fills the view
controls.minPolarAngle = Math.PI * 0.38; controls.maxPolarAngle = Math.PI * 0.6;
controls.autoRotate = !reduce; controls.autoRotateSpeed = 0.45;
controls.zoomSpeed = 0.6; controls.rotateSpeed = 0.5;
let resumeT, swingDir = 1;
controls.addEventListener('start', () => { controls.autoRotate = false; clearTimeout(resumeT); });
controls.addEventListener('end', () => { clearTimeout(resumeT); resumeT = setTimeout(() => controls.autoRotate = !reduce, 5000); });
// a slow side-to-side swing: it eases off near each end, then turns back
function swing() {
  const az = controls.getAzimuthalAngle(), lim = 0.42;
  if (az > lim) swingDir = 1; else if (az < -lim) swingDir = -1;     // positive speed turns toward negative angles
  controls.autoRotateSpeed = 0.45 * swingDir * Math.max(0.12, 1 - (az / 0.46) ** 2);
}
controls.update();

const maxAniso = renderer.capabilities.getMaxAnisotropy();
const maxTex = Math.min(4096, renderer.capabilities.maxTextureSize);
const tex = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t; };
const pieces = [];
// a huge lace wall in tiles: each tile has the net plane and the motif plane a little in front of it (raised)
function wall(W, H, nTiles, opts, cut, place, sway) {
  const lace = buildLace(W, H, opts);
  if (opts.rim) lace.rim = opts.rim;
  const tw = W / nTiles, pxm = Math.min(maxTex / tw, maxTex / H);
  const group = new THREE.Group(), layers = [];
  for (let k = 0; k < nTiles; k++) {
    const x0 = k * tw, [netC, motC] = drawPiece(lace, H, pxm, x0, tw, cut);
    const mkPlane = (c, z, order) => {
      const geo = new THREE.PlaneGeometry(tw, H, 16, 30);
      geo.translate(x0 + tw / 2 - W / 2, 0, 0);
      const mat = new THREE.MeshBasicMaterial({ map: tex(c), transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: true });
      const mesh = new THREE.Mesh(geo, mat); mesh.position.z = z; mesh.renderOrder = order; group.add(mesh);
      layers.push({ mesh, base: geo.attributes.position.array.slice() });
    };
    mkPlane(netC, 0, 1); mkPlane(motC, 0.018, 2);   // motifs stand slightly off the net
  }
  place(group); scene.add(group);
  pieces.push({ layers, W, H, sway });
  // a second wall 4 m behind, seen through the arch: the same lace, shifted sideways and faded by distance
  const back = group.clone();
  back.position.z -= 4; back.position.x += 3.7;
  back.traverse((o) => { if (o.isMesh) o.renderOrder -= 3; });
  scene.add(back);
}
// a dark screen just behind the front wall, so the back wall only shows through the arch
function archScreen() {
  const sh = new THREE.Shape(), r = DW / 2, top = WH - FLOOR;
  sh.moveTo(-WW / 2, -FLOOR); sh.lineTo(-r, -FLOOR); sh.lineTo(-r, DH - r);
  sh.absarc(0, DH - r, r, Math.PI, 0, true);
  sh.lineTo(r, -FLOOR); sh.lineTo(WW / 2, -FLOOR); sh.lineTo(WW / 2, top); sh.lineTo(-WW / 2, top); sh.closePath();
  const m = new THREE.Mesh(new THREE.ShapeGeometry(sh, 24), new THREE.MeshBasicMaterial({ color: 0x000000 }));
  m.position.z = -0.12; m.renderOrder = -10; scene.add(m);
}

// the doorway wall runs far past the screen: 20 m wide, 9 m tall, from 2.5 m below eye-level floor to 6.5 m up.
// the arch is 1.3 m wide, its top 2.5 m above the floor, and opens all the way down into the dark
const WW = 20, WH = 9, FLOOR = 2.5, DW = 1.3, DH = 2.5;
const archCut = (g, s, H, x0) => {
  const cx = (WW / 2 - x0) * s, r = DW / 2 * s, top = (H - (FLOOR + DH - DW / 2)) * s;
  g.moveTo(cx - r, H * s + 2); g.lineTo(cx - r, top); g.arc(cx, top, r, Math.PI, 0); g.lineTo(cx + r, H * s + 2); g.closePath();
};
// the arch's outline in wall metres (y up from the wall's bottom edge), from the bottom left, over the top, down the right
function archRim() {
  const r = DW / 2, cx = WW / 2, cy = FLOOR + DH - r, pts = [];
  for (let y = 0; y < cy; y += 0.08) pts.push([cx - r, y]);
  for (let k = 0; k <= 40; k++) { const a = Math.PI - Math.PI * k / 40; pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
  for (let y = cy - 0.08; y >= 0; y -= 0.08) pts.push([cx + r, y]);
  return pts;
}
const archHoles = []; for (let y = 0.2; y < FLOOR + DH; y += 0.35) archHoles.push([WW / 2, y, DW * 0.55]);
// motif clusters spread over the whole wall on a loose grid, about one every 2 m
const wallClusters = [];
{
  let s = 99; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const types = ['flower', 'vine', 'flower', 'coral', 'vine', 'flower'];
  const R0 = (type) => (type === 'flower' ? 0.7 + r() * 0.2 : 0.45 + r() * 0.2);
  for (let gy = 0; gy < 5; gy++) for (let gx = 0; gx < 10; gx++) {
    const x = (gx + 0.2 + r() * 0.6) / 10 * WW, y = (gy + 0.2 + r() * 0.6) / 5 * WH;
    if (Math.abs(x - WW / 2) < DW * 0.7 && y < FLOOR + DH + 0.2) continue;      // keep the doorway clear
    const type = types[(gx + gy * 2 + ((r() * 2) | 0)) % types.length];
    wallClusters.push({ fx: x / WW, fy: y / WH, r: R0(type), type, n: type === 'flower' ? 4 + ((r() * 2) | 0) : 3 + ((r() * 2) | 0) });
  }
}
const tasks = [
  () => wall(WW, WH, 4, { clusters: wallClusters, holes: archHoles, seed: 20261220, rim: archRim() }, archCut,
    (g) => g.position.set(0, WH / 2 - FLOOR, 0), 1),
  archScreen,
];

/* ---------- gentle sway: hanging lace moves more toward its bottom edge, like rope ---------- */
function sway(t) {
  for (const p of pieces) {
    if (!p.sway) continue;
    for (const L of p.layers) {
      const pos = L.mesh.geometry.attributes.position, a = pos.array, b = L.base;
      for (let i = 0; i < a.length; i += 3) {
        const x = b[i], y = b[i + 1], hang = (p.H / 2 - y) / p.H;          // 0 at the top, 1 at the bottom
        a[i + 2] = p.sway * 0.06 * hang * (Math.sin(t * 0.45 + x * 0.7) * 0.7 + Math.sin(t * 0.31 - x * 1.3 + y * 0.8) * 0.3);
        a[i] = x + p.sway * 0.012 * hang * Math.sin(t * 0.37 + y * 1.1);
      }
      pos.needsUpdate = true;
    }
  }
}

/* ---------- only draw while someone can see it ----------
 * The loop stops when the demo is scrolled out of the dialog's view (the dialog says so by postMessage,
 * and an IntersectionObserver checks too), or when the tab is hidden. Time only advances while drawing. */
let t = 0, last = 0, raf = 0, built = false;
const want = { inView: true, parentSaysVisible: true, tabVisible: !document.hidden };
window.weaveFrames = 0; // frames drawn, handy for checking that pausing works
function sync() {
  const on = built && want.inView && want.parentSaysVisible && want.tabVisible;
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
function frame(now) {
  raf = requestAnimationFrame(frame);
  t += Math.min(0.1, (now - last) / 1000); // a long gap never makes it jump
  last = now;
  if (!reduce) sway(t);
  if (controls.autoRotate) swing();
  controls.update();
  renderer.render(scene, camera);
  if (++window.weaveFrames === 1 && embedded) window.parent.postMessage({ type: 'weave:ready' }, location.origin);
}
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });
$('btnFull').addEventListener('click', () => {
  try { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()?.catch(() => {}); } catch (e) { /* refused in a frame */ }
});
let idleT;
const wake = () => { document.body.classList.remove('idle'); clearTimeout(idleT); idleT = setTimeout(() => document.body.classList.add('idle'), 4000); };
['pointermove', 'pointerdown', 'keydown', 'wheel'].forEach((ev) => addEventListener(ev, wake, { passive: true }));
wake();

// build the wall a step per frame so the page stays responsive while it crochets
(async () => {
  for (const job of tasks) { job(); await new Promise((r) => requestAnimationFrame(r)); }
  $('loading').classList.add('gone');
  built = true;
  sync();
  window.__ready = true;
})();
// for recording the card preview offline: step(dt) advances one frame by exactly dt seconds
window.__filet = { camera, controls, renderer, scene, step(dt) {
  t += dt;
  if (!reduce) sway(t);
  if (controls.autoRotate) swing();
  controls.update(dt);
  renderer.render(scene, camera);
} };
