/* Ember — "From bedroll to bead": one scroll-driven three.js scene in five stages. */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

const howEl = document.getElementById("how");
const U = window.EmberUtil;
const { clamp, lerp, smooth, progress } = U;

function fail() { howEl.classList.add("no-3d"); }

function init() {
  if (U.reduced) return fail();
  const canvas = document.getElementById("how-canvas");
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" }); }
  catch { return fail(); }
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.6));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;

  const scene = new THREE.Scene();
  const bgCold = new THREE.Color("#0b1018"), bgWarm = new THREE.Color("#1d120c");
  scene.background = bgCold.clone();
  scene.fog = new THREE.Fog(0x0b1018, 9, 22);
  const camera = new THREE.PerspectiveCamera(36, 1, 0.05, 60);

  scene.add(new THREE.HemisphereLight(0x9cc8ff, 0x1a120c, 0.7));
  const key = new THREE.DirectionalLight(0xdfefff, 1.5); key.position.set(2, 6, 4); scene.add(key);
  const rim = new THREE.PointLight(0xff7a1a, 40, 14, 2); rim.position.set(-3, 1.6, -3); scene.add(rim);
  const inner = new THREE.PointLight(0xff8a2a, 0, 4, 2); inner.position.set(0, 0.2, 0.6); scene.add(inner);

  // ---------- textures ----------
  const tex = (w, h, draw) => { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const khakiTex = tex(512, 256, (g, w, h) => {
    g.fillStyle = "#6e5f45"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? "0,0,0" : "255,240,210"},${Math.random() * 0.05})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
    for (let x = 32; x < w; x += 64) { g.fillStyle = "rgba(40,32,22,0.55)"; g.fillRect(x, 0, 4, h); g.strokeStyle = "rgba(230,214,180,0.35)"; g.setLineDash([6, 6]); g.lineWidth = 1.5; g.beginPath(); g.moveTo(x + 9, 0); g.lineTo(x + 9, h); g.stroke(); }
  });
  khakiTex.wrapS = khakiTex.wrapT = THREE.RepeatWrapping;
  const glowTex = tex(128, 128, (g, w) => { const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); r.addColorStop(0, "rgba(255,200,120,1)"); r.addColorStop(0.4, "rgba(255,122,26,0.5)"); r.addColorStop(1, "rgba(255,122,26,0)"); g.fillStyle = r; g.fillRect(0, 0, w, w); });
  const floorTex = tex(256, 256, (g, w) => { const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); r.addColorStop(0, "rgba(0,0,0,0.6)"); r.addColorStop(0.5, "rgba(20,26,36,0.6)"); r.addColorStop(1, "rgba(11,16,24,0)"); g.fillStyle = r; g.fillRect(0, 0, w, w); });

  const floor = new THREE.Mesh(new THREE.CircleGeometry(6, 48), new THREE.MeshBasicMaterial({ map: floorTex, transparent: true, depthWrite: false }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -0.92; scene.add(floor);

  const fadeables = new Map(); // group -> materials
  const reg = (group, ...mats) => { fadeables.set(group, (fadeables.get(group) || []).concat(mats)); mats.forEach((m) => { m.transparent = true; m.userData.base = m.opacity; }); };
  const setW = (group, w) => { group.visible = w > 0.01; (fadeables.get(group) || []).forEach((m) => { m.opacity = m.userData.base * w; m.depthWrite = w > 0.6; }); };

  // ---------- bedroll ----------
  const bag = new THREE.Group(); scene.add(bag);
  const bagMat = new THREE.MeshStandardMaterial({ map: khakiTex, roughness: 0.82, metalness: 0.02 });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.62, 2.7, 12, 40), bagMat);
  body.rotation.z = Math.PI / 2; body.scale.set(0.6, 1, 1); bag.add(body);
  const hoodMat = bagMat.clone();
  const hood = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.13, 16, 40), hoodMat); hood.position.set(-1.9, 0.02, 0); hood.rotation.y = Math.PI / 2; hood.scale.set(1, 0.72, 1); bag.add(hood);
  const holeMat = new THREE.MeshBasicMaterial({ color: 0x0c0f15 });
  const hole = new THREE.Mesh(new THREE.CircleGeometry(0.42, 32), holeMat); hole.position.set(-1.96, 0.02, 0); hole.rotation.y = -Math.PI / 2; hole.scale.set(1, 0.72, 1); bag.add(hole);
  const zipMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.5 });
  const zip = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.025, 0.05), zipMat); zip.position.set(0.15, 0.37, 0.1); bag.add(zip);
  const winMat = new THREE.MeshStandardMaterial({ color: 0xff8a1e, emissive: 0xff5a00, emissiveIntensity: 1.2 });
  const win = new THREE.Mesh(new RoundedBoxGeometry(0.3, 0.03, 0.22, 2, 0.01), winMat); win.position.set(0.55, 0.37, -0.18); bag.add(win);
  const bagGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xff8a2a, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 })); bagGlow.scale.set(5, 2.4, 1); bag.add(bagGlow);
  reg(bag, bagMat, hoodMat, holeMat, zipMat, winMat);

  // glowing trace (stage 1)
  const outline = new THREE.CatmullRomCurve3((() => { const pts = []; for (let i = 0; i <= 64; i++) { const a = (i / 64) * Math.PI * 2; const x = Math.cos(a) * 2.05; const y = Math.sin(a) * 0.42; pts.push(new THREE.Vector3(Math.sign(x) * Math.min(Math.abs(x), 1.95 + 0.1 * Math.abs(Math.cos(a))), y, 0.38)); } return pts; })(), true);
  const traceGeo = new THREE.TubeGeometry(outline, 220, 0.018, 6, true);
  const traceMat = new THREE.MeshBasicMaterial({ color: 0xffa040, transparent: true, opacity: 1, blending: THREE.AdditiveBlending });
  const trace = new THREE.Mesh(traceGeo, traceMat); scene.add(trace);
  const traceCount = traceGeo.index.count;

  // the cold coal
  const coalMat = new THREE.MeshStandardMaterial({ color: 0x3a3d44, emissive: 0xff5a00, emissiveIntensity: 0, roughness: 0.9 });
  const coal = new THREE.Mesh(new THREE.IcosahedronGeometry(0.16, 1), coalMat); scene.add(coal);
  const coalGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 })); coalGlow.scale.set(1.6, 1.6, 1); coal.add(coalGlow);

  // ---------- raincoat ----------
  const coat = new THREE.Group(); scene.add(coat);
  const coatMat = new THREE.MeshStandardMaterial({ map: khakiTex, roughness: 0.82, side: THREE.DoubleSide });
  const prof = [[0.001, 0], [0.8, 0], [0.76, 0.4], [0.64, 1.0], [0.6, 1.45], [0.64, 1.8], [0.52, 2.02], [0.26, 2.16], [0.001, 2.18]].map(([r, y]) => new THREE.Vector2(r, y));
  const coatBody = new THREE.Mesh(new THREE.LatheGeometry(prof, 56), coatMat); coatBody.position.y = -0.92; coat.add(coatBody);
  [-1, 1].forEach((s) => { const sl = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.23, 1.3, 20), coatMat); sl.position.set(s * 0.74, 0.55, 0); sl.rotation.z = s * 0.22; coat.add(sl); });
  const cHood = new THREE.Mesh(new THREE.SphereGeometry(0.4, 32, 18, 0, Math.PI * 2, 0, Math.PI * 0.64), coatMat); cHood.position.set(0, 1.42, -0.04); cHood.rotation.x = -0.25; coat.add(cHood);
  const cHole = new THREE.Mesh(new THREE.CircleGeometry(0.26, 28), holeMat.clone()); cHole.position.set(0, 1.4, 0.34); cHole.scale.set(0.9, 1.1, 1); coat.add(cHole);
  const cZip = new THREE.Mesh(new THREE.BoxGeometry(0.03, 2.0, 0.03), zipMat.clone()); cZip.position.set(0, 0.1, 0.66); coat.add(cZip);
  const cWin = new THREE.Mesh(new RoundedBoxGeometry(0.2, 0.16, 0.03, 2, 0.01), winMat.clone()); cWin.position.set(0.24, 0.55, 0.64); coat.add(cWin);
  reg(coat, coatMat, cHole.material, cZip.material, cWin.material);

  // ---------- layers ----------
  const layers = new THREE.Group(); scene.add(layers);
  const W = 3.4, D = 2.1, GAP = 0.78;
  const LAYERS = [
    { key: "shell", name: "Outer shell", short: "Shell", job: "Waterproof upcycled vinyl", color: 0x6e5f45, css: "#6e5f45", t: 0.2, map: true,
      detail: "Made from upcycled vinyl and tarps. It keeps rain and snow out, and wipes clean." },
    { key: "insul", name: "Recycled insulation", short: "Insulation", job: "Traps warm air", color: 0xefcda4, css: "#efcda4", t: 0.36,
      detail: "Fill from donated sleeping bags and jackets. It traps warm air, and stays dry because the beads take the moisture first." },
    { key: "beads", name: "Silica-gel cartridge", short: "Cartridge", job: "Catches vapour, releases heat", color: 0xdce1e8, css: "#ff8a1e", t: 0.22,
      detail: "About 1 kg of beads salvaged from packaging. They catch the vapour your body gives off and release heat as they do. The window turns from orange to green when it’s time to swap." },
    { key: "liner", name: "Breathable liner", short: "Liner", job: "Lets vapour through", color: 0xa9d2f2, css: "#a9d2f2", t: 0.07,
      detail: "Cotton from old bedsheets. It sits against you and lets vapour pass up to the beads." },
    { key: "foam", name: "Foam base", short: "Foam", job: "Blocks the cold ground", color: 0x2a3445, css: "#55657e", t: 0.24,
      detail: "Old yoga mats and packaging foam. It stops the frozen ground from pulling heat out of you." },
  ];
  const total = LAYERS.reduce((s, l) => s + l.t, 0); let top = total / 2;
  const centre = (LAYERS.length - 1) / 2;
  const labelHost = document.getElementById("layer-labels");
  const hitMeshes = [];
  const slabs = LAYERS.map((l, i) => {
    const g = new THREE.Group(); const y = top - l.t / 2; top -= l.t;
    const mat = new THREE.MeshStandardMaterial({ color: l.map ? 0xffffff : l.color, map: l.map ? khakiTex : null, roughness: 0.8, emissive: 0xff7a1a, emissiveIntensity: 0 });
    const slabMesh = new THREE.Mesh(new RoundedBoxGeometry(W, l.t, D, 3, Math.min(0.05, l.t / 2 - 0.005)), mat);
    slabMesh.userData.key = l.key; hitMeshes.push(slabMesh); g.add(slabMesh);
    reg(layers, mat); const mats = [mat];
    if (l.key === "beads") {
      const cols = 12, rows = 7; const bm = new THREE.MeshStandardMaterial({ color: 0xff8a1e, emissive: 0xff5a00, emissiveIntensity: 0.4, roughness: 0.3 });
      const im = new THREE.InstancedMesh(new THREE.SphereGeometry(0.085, 14, 10), bm, cols * rows); const m = new THREE.Matrix4(); let k = 0;
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { m.makeTranslation(-W / 2 + 0.25 + (c * (W - 0.5)) / (cols - 1), l.t / 2 + 0.05, -D / 2 + 0.25 + (r * (D - 0.5)) / (rows - 1)); im.setMatrixAt(k++, m); }
      g.add(im); reg(layers, bm); mats.push(bm);
    }
    const anchor = new THREE.Object3D(); anchor.position.set(W / 2, 0, D / 2); g.add(anchor);
    layers.add(g);
    const el = document.createElement("div"); el.className = "layer-label"; el.innerHTML = `<i></i><span>${l.name}<small>${l.job}</small></span>`;
    el.addEventListener("pointerenter", () => (focusKey = l.key)); el.addEventListener("pointerleave", () => (focusKey = null));
    el.addEventListener("click", () => pickLayer(l.key));
    labelHost.appendChild(el);
    return { g, mat, mats, anchor, baseY: y, offset: LAYERS.length - 1 - i - centre, el, x: 0 };
  });
  let focusKey = null;
  // vapour (rises from the foam to the cartridge) and heat arrows (cartridge down to the foam)
  const VN = 40; const vSeeds = Array.from({ length: VN }, () => [(Math.random() - 0.5) * (W - 0.5), (Math.random() - 0.5) * (D - 0.5), Math.random()]);
  const vMat = new THREE.MeshBasicMaterial({ color: 0x7fd4ff });
  const vapour = new THREE.InstancedMesh(new THREE.SphereGeometry(0.055, 8, 6), vMat, VN); layers.add(vapour); reg(layers, vMat);
  const heatMat = new THREE.MeshBasicMaterial({ color: 0xff3b2e, depthTest: false });
  const heat = [-1.2, -0.4, 0.4, 1.2].map((x, i) => { const g = new THREE.Group(); const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1, 12), heatMat); const hd = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.32, 16), heatMat); hd.rotation.x = Math.PI; sh.renderOrder = hd.renderOrder = 10; g.add(sh, hd); g.position.set(x, 0, i % 2 ? 0.6 : 0.1); layers.add(g); return { g, sh, hd }; });
  reg(layers, heatMat);

  // ---------- bead ----------
  const beadG = new THREE.Group(); scene.add(beadG);
  const beadMat = new THREE.MeshPhysicalMaterial({ color: 0xff8a1e, emissive: 0xff4a00, emissiveIntensity: 0.25, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.08, opacity: 0.92 });
  const bead = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 48), beadMat); beadG.add(bead);
  const beadGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.6 })); beadGlow.scale.set(4.2, 4.2, 1); beadG.add(beadGlow);
  reg(beadG, beadMat, beadGlow.material);

  // ---------- pores ----------
  const poreG = new THREE.Group(); scene.add(poreG);
  const poreMat = new THREE.MeshStandardMaterial({ color: 0x3a2214, emissive: 0xff5a00, emissiveIntensity: 0.05, roughness: 0.6, side: THREE.DoubleSide, opacity: 0.16 });
  const hexes = []; for (let r = -4; r <= 4; r++) for (let c = -5; c <= 5; c++) hexes.push([c * 0.9 + (r % 2 ? 0.45 : 0), r * 0.78]);
  const tubes = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.5, 0.5, 10, 6, 1, true), poreMat, hexes.length);
  { const m = new THREE.Matrix4(); const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, Math.PI / 6)); hexes.forEach(([x, y], i) => { m.compose(new THREE.Vector3(x, y, -2), q, new THREE.Vector3(1, 1, 1)); tubes.setMatrixAt(i, m); }); }
  reg(poreG, poreMat); void tubes; // solid tubes read as an orange smear; the line drawing carries the pores
  // honeycomb pore walls drawn as fine lines, like a cutaway drawing
  const segs = []; const rings = [3, 0, -3, -6];
  hexes.forEach(([x, y]) => {
    const pts = []; for (let k = 0; k < 6; k++) { const a = (k * Math.PI) / 3 + Math.PI / 6; pts.push([x + Math.cos(a) * 0.5, y + Math.sin(a) * 0.5]); }
    rings.forEach((z) => { for (let k = 0; k < 6; k++) { const p = pts[k], q = pts[(k + 1) % 6]; segs.push(p[0], p[1], z, q[0], q[1], z); } });
    pts.forEach((p) => segs.push(p[0], p[1], 3, p[0], p[1], -7));
  });
  const lg = new THREE.BufferGeometry(); lg.setAttribute("position", new THREE.Float32BufferAttribute(segs, 3));
  const lineMat = new THREE.LineBasicMaterial({ color: 0xb4602a, opacity: 0.55 });
  poreG.add(new THREE.LineSegments(lg, lineMat)); reg(poreG, lineMat);
  const lineCold = new THREE.Color(0x8a5a3a), lineHot = new THREE.Color(0xffa04a);
  const MN = 70; const molMat = new THREE.MeshBasicMaterial({ color: 0x8fdcff });
  const mols = new THREE.InstancedMesh(new THREE.SphereGeometry(0.055, 10, 8), molMat, MN); poreG.add(mols); reg(poreG, molMat);
  const molState = Array.from({ length: MN }, () => resetMol({}));
  function resetMol(o) { const [hx, hy] = hexes[Math.floor(Math.random() * hexes.length)]; const a = Math.random() * Math.PI * 2; return Object.assign(o, { hx, hy, a, z: 4 + Math.random() * 6, tz: -1 - Math.random() * 5, r: 0, stuck: 0 }); }
  const flashes = Array.from({ length: 24 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 })); s.scale.set(0.5, 0.5, 1); poreG.add(s); return { s, life: 0 }; });
  let warmth = 0;

  // ---------- UI ----------
  const STAGES = [
    { a: 0, eye: "1 of 5", title: "The ember relights the bedroll", text: "From the last cold coal, warmth traces the bedroll back into being." },
    { a: 0.14, eye: "2 of 5", title: "One product. Two modes.", text: "A bedroll at night, a hooded raincoat by day. Switch between them below, or drag to turn it." },
    { a: 0.34, eye: "3 of 5", title: "Five layers, five jobs.", text: "Body vapour (blue) rises through the liner and stops at the beads. Heat (red) comes back down to you. Pick a layer to see what it does." },
    { a: 0.56, eye: "4 of 5", title: "Into the cartridge", text: "Each cartridge holds silica-gel beads salvaged from packaging. Its window turns from orange to green as the beads fill." },
    { a: 0.7, eye: "5 of 5", title: "Inside a bead", text: "" },
    { a: 0.9, eye: "Summary", title: "Your own moisture, turned back into heat.", text: "About 280 g of moisture a night, about 2.5 kJ per gram, roughly 9 W of extra warmth (estimate; prototype testing will confirm)." },
  ];
  const SCIENCE = ["Your body releases about 280 g of moisture a night.", "The beads capture it instead of letting it freeze in the insulation.", "Every gram captured releases about 2.5 kJ of heat.", "That’s about 9 W of extra warmth, all night. (Estimate: prototype testing will confirm.)"];
  const $ = (id) => document.getElementById(id);
  const dots = $("how-dots");
  STAGES.slice(0, 5).forEach((s, i) => { const b = document.createElement("button"); b.type = "button"; b.textContent = i + 1; b.setAttribute("aria-label", `Stage ${i + 1}: ${s.title}`); b.addEventListener("click", () => scrollToP(s.a + 0.02)); dots.appendChild(b); });
  $("how-skip").addEventListener("click", () => scrollToP(0.95));
  function scrollToP(p) { window.scrollTo({ top: howEl.offsetTop + p * (howEl.offsetHeight - innerHeight), behavior: U.reduced ? "auto" : "smooth" }); }
  // bag / raincoat switch: auto-alternates until the visitor picks one
  const modeBtns = [...document.querySelectorAll("#mode-toggle button")];
  let modeTarget = 0, modeUser = false, modeTimer = 0;
  function setMode(v, user) {
    modeTarget = v; modeTimer = 0; if (user) modeUser = true;
    modeBtns.forEach((b) => b.setAttribute("aria-pressed", String((b.dataset.mode === "coat" ? 1 : 0) === v)));
  }
  modeBtns.forEach((b) => b.addEventListener("click", () => setMode(b.dataset.mode === "coat" ? 1 : 0, true)));
  // layers: pick one to lift it out; pull apart / put back together
  let selected = null, apartUser = null, exS = 0;
  const picks = $("layer-picks"), apartBtn = $("apart-btn");
  const pickBtns = LAYERS.map((l) => { const b = document.createElement("button"); b.type = "button"; b.style.setProperty("--c", l.css); b.innerHTML = `<i></i>${l.short}`; b.setAttribute("aria-pressed", "false"); b.addEventListener("click", () => pickLayer(l.key)); picks.appendChild(b); return b; });
  function pickLayer(k) { selected = selected === k ? null : k; if (selected) apartUser = true; pickBtns.forEach((b, i) => b.setAttribute("aria-pressed", String(LAYERS[i].key === selected))); }
  apartBtn.addEventListener("click", () => { const open = exS > 0.5; apartUser = !open; if (open) pickLayer(null); });
  let dragY = 0, dragging = false, lastX = 0, downX = 0, downY = 0;
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  canvas.style.touchAction = "pan-y";
  canvas.addEventListener("pointerdown", (e) => { dragging = true; lastX = downX = e.clientX; downY = e.clientY; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener("pointermove", (e) => { if (!dragging) return; dragY += (e.clientX - lastX) * 0.01; lastX = e.clientX; });
  canvas.addEventListener("pointerup", (e) => {
    dragging = false;
    if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6 || !layers.visible) return;
    const r = canvas.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera); const hit = ray.intersectObjects(hitMeshes, false)[0];
    if (hit) pickLayer(hit.object.userData.key);
  });
  canvas.addEventListener("pointercancel", () => (dragging = false));
  howEl.querySelector(".how-ui").style.pointerEvents = "none";

  // ---------- camera keys ----------
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const cam = { pos: V(0, 1.3, 6.4), look: V(0, 0, 0) };
  const vTmp = new THREE.Vector3();
  const mixColor = (a, b, k) => new THREE.Color(a).lerp(new THREE.Color(b), k);
  const orange = new THREE.Color(0xff8a1e), green = new THREE.Color(0x3fbf6a);
  const capEl = $("how-caption");
  const chip = $("window-chip"), swatch = $("window-swatch"), chipText = $("window-text");
  let stageShown = "", sciShown = -1, prevStage = -1;

  let sizeW = 0, sizeH = 0;
  function resize() { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; sizeW = w; sizeH = h; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w < 700 ? 48 : 36; camera.updateProjectionMatrix(); }
  addEventListener("resize", resize); resize();

  const clock = new THREE.Clock(); const m4 = new THREE.Matrix4(); const proj = new THREE.Vector3();
  let broken = false;
  function frame() {
    if (broken) return;
    requestAnimationFrame(frame);
    try { step(); } catch (e) { broken = true; console.error(e); fail(); }
  }
  function step() {
    const r = howEl.getBoundingClientRect();
    if (r.top > innerHeight || r.bottom < 0 || document.hidden || !document.body.classList.contains("on-home")) return;
    const dt = Math.min(clock.getDelta(), 0.05); const t = clock.elapsedTime;
    if (canvas.clientWidth !== sizeW || canvas.clientHeight !== sizeH) resize();
    if (!sizeW || !sizeH) return;
    const P = progress(howEl);
    const stage = STAGES.reduce((s, st, i) => (P >= st.a ? i : s), 0);

    // --- weights
    const wBagBase = (1 - smooth(0.34, 0.38, P)) + smooth(0.9, 0.94, P);
    const build = smooth(0.08, 0.14, P);
    const wLayers = smooth(0.35, 0.39, P) * (1 - smooth(0.56, 0.6, P));
    const wBead = smooth(0.57, 0.61, P) * (1 - smooth(0.7, 0.73, P));
    const wPores = smooth(0.71, 0.74, P) * (1 - smooth(0.88, 0.91, P));

    // --- stage 1: coal drifts in, catches, traces the outline
    const drift = smooth(0, 0.04, P);
    coal.position.set(lerp(-3.2, 0, drift), lerp(-0.7, -0.2, drift), lerp(1.2, 0.6, drift));
    const ignite = smooth(0.03, 0.06, P) * (1 - smooth(0.12, 0.16, P));
    coalMat.emissiveIntensity = ignite * 2.4; coalGlow.material.opacity = ignite; coal.visible = P < 0.16;
    const tr = smooth(0.045, 0.11, P); traceGeo.setDrawRange(0, Math.floor(traceCount * tr / 3) * 3);
    traceMat.opacity = tr > 0 ? 1 - smooth(0.12, 0.16, P) : 0; trace.visible = traceMat.opacity > 0.01;

    // --- stage 2: bedroll <-> raincoat
    if (stage === 1) {
      if (!modeUser) { modeTimer += dt; if (modeTimer > 3.4) setMode(1 - modeTarget, false); }
    } else if (prevStage === 1 || modeTarget !== 0) { setMode(0, false); modeUser = false; }
    const m = stage === 1 ? modeTarget : 0;
    const sub = clamp((P - 0.14) / 0.2);
    bag.userData.m = lerp(bag.userData.m || 0, m, Math.min(1, dt * 4.5)); const mm = bag.userData.m;
    const spin = (stage === 1 ? sub * Math.PI : 0) + dragY + Math.sin(t * 0.3) * 0.08;
    bag.rotation.set(0, spin - 0.35, mm * Math.PI * 0.5); bag.position.y = mm * 0.7; bag.scale.set(1 - 0.15 * mm, 1, 1 - 0.3 * mm);
    setW(bag, (P < 0.08 ? 0 : build) * clamp(wBagBase) * (1 - smooth(0.3, 0.7, mm)));
    coat.rotation.y = spin; coat.scale.set(0.8 + 0.2 * mm, 0.6 + 0.4 * mm, 0.8 + 0.2 * mm);
    setW(coat, smooth(0.3, 0.7, mm) * (P < 0.34 ? 1 : 0));
    const flash = mm * (1 - mm) * 4;
    const glowK = (stage === 1 || P > 0.9) ? 0.3 + 0.2 * Math.sin(t * 2.2) + flash * 0.6 : 0;
    bagGlow.material.opacity = glowK * (bag.visible || coat.visible ? 1 : 0) * (P > 0.9 ? 1.6 : 1);
    inner.intensity = glowK * 6;
    document.getElementById("mode-toggle").hidden = stage !== 1;

    // --- stage 3: layers
    if (stage !== 2 && (selected || apartUser !== null)) { pickLayer(null); selected = null; apartUser = null; pickBtns.forEach((b) => b.setAttribute("aria-pressed", "false")); }
    setW(layers, wLayers);
    const exT = apartUser == null ? smooth(0.38, 0.47, P) : apartUser ? 1 : 0;
    exS = lerp(exS, exT, Math.min(1, dt * 5)); const ex = exS;
    apartBtn.textContent = exT > 0.5 ? "Put it back together" : "Pull the layers apart";
    layers.rotation.y = -0.5 + (stage === 2 ? dragY : 0);
    slabs.forEach((s, i) => {
      const isSel = selected === LAYERS[i].key;
      s.x = lerp(s.x, isSel ? 1 : 0, Math.min(1, dt * 6));
      s.g.position.set(s.x * 0.5, s.baseY + s.offset * GAP * ex + s.x * 0.15, s.x * 1.2);
      const dim = selected && !isSel ? 0.22 : 1;
      s.mats.forEach((m2) => { m2.opacity = m2.userData.base * wLayers * dim; m2.depthWrite = wLayers * dim > 0.6; });
      s.mat.emissiveIntensity = lerp(s.mat.emissiveIntensity, isSel || focusKey === LAYERS[i].key ? 0.35 : 0, 0.15);
    });
    const beadsS = slabs[2], foamS = slabs[4];
    const topY = beadsS.g.position.y - LAYERS[2].t / 2 - 0.02, botY = foamS.g.position.y + LAYERS[4].t / 2 + 0.02, span = Math.max(0.01, topY - botY);
    vSeeds.forEach((s, i) => { s[2] = (s[2] + dt * 0.22) % 1; m4.makeTranslation(s[0], botY + s[2] * span, s[1]); vapour.setMatrixAt(i, m4); }); vapour.instanceMatrix.needsUpdate = true;
    const flowOn = selected ? (selected === "beads" ? 1 : 0.15) : 1;
    vMat.opacity = wLayers * flowOn;
    const hShow = clamp((span - 0.3) / 0.5) * wLayers * flowOn; const len = Math.max(0.42, span - 0.06);
    heat.forEach((hh) => { hh.g.position.y = topY; hh.sh.scale.y = len - 0.32; hh.sh.position.y = -(len - 0.32) / 2; hh.hd.position.y = -(len - 0.16); hh.g.visible = hShow > 0.02; });
    heatMat.opacity = hShow * (0.65 + 0.35 * Math.sin(t * 3));
    document.getElementById("explode-ctl").hidden = stage !== 2;
    const rect = canvas.getBoundingClientRect(); const labOn = stage === 2 && wLayers > 0.6 ? clamp((ex - 0.3) / 0.3) : 0;
    slabs.forEach((s, i) => {
      s.anchor.getWorldPosition(proj); proj.project(camera);
      s.el.style.left = `${((proj.x + 1) / 2) * rect.width + 6}px`; s.el.style.top = `${((1 - proj.y) / 2) * rect.height}px`;
      s.el.style.opacity = String(labOn); s.el.style.pointerEvents = labOn > 0.5 ? "auto" : "none";
      s.el.classList.toggle("hot", selected === LAYERS[i].key || focusKey === LAYERS[i].key);
      s.el.classList.toggle("dim", !!selected && selected !== LAYERS[i].key);
    });

    // --- stage 4: bead + window
    setW(beadG, wBead); const fill = smooth(0.6, 0.69, P);
    beadMat.color.copy(orange).lerp(green, fill * 0.85); beadMat.emissive.copy(new THREE.Color(0xff4a00)).lerp(new THREE.Color(0x1f7a3a), fill);
    bead.rotation.y += dt * 0.25; bead.rotation.x = 0.3;
    const chipOn = stage === 3 || (stage === 2 && selected === "beads");
    chip.style.opacity = chipOn ? 1 : 0; const wc = mixColor(0xff8a1e, 0x3fbf6a, stage === 3 ? fill : 0);
    swatch.style.background = `#${wc.getHexString()}`; void ex; swatch.style.color = `#${wc.getHexString()}`;
    chipText.textContent = stage !== 3 || fill < 0.15 ? "Cartridge window: dry" : fill < 0.85 ? "Cartridge window: filling" : "Cartridge window: saturated, swap it";

    // --- stage 5: pores, molecules, heat flashes
    setW(poreG, wPores);
    if (poreG.visible) {
      molState.forEach((s, i) => {
        if (!s.stuck) { s.z -= dt * 2.2; s.r = lerp(s.r, 0.42, dt * (s.z < s.tz + 1 ? 2.5 : 0.3)); if (s.z <= s.tz) { s.stuck = 1; const f = flashes.find((x) => x.life <= 0); if (f) { f.life = 1; f.s.position.set(s.hx + Math.cos(s.a) * 0.42, s.hy + Math.sin(s.a) * 0.42, s.z); } warmth = Math.min(1, warmth + 0.012); } }
        else { s.stuck += dt; if (s.stuck > 2.5) resetMol(s); }
        m4.makeTranslation(s.hx + Math.cos(s.a) * s.r, s.hy + Math.sin(s.a) * s.r, s.z); mols.setMatrixAt(i, m4);
      });
      mols.instanceMatrix.needsUpdate = true;
      flashes.forEach((f) => { if (f.life > 0) { f.life -= dt * 1.4; const k = clamp(f.life); f.s.material.opacity = k * wPores; f.s.scale.setScalar(0.4 + (1 - k) * 0.9); } else f.s.material.opacity = 0; });
      warmth = Math.max(warmth - dt * 0.05, smooth(0.72, 0.88, P) * 0.8);
      poreMat.emissiveIntensity = 0.05 + warmth * 0.5; lineMat.color.copy(lineCold).lerp(lineHot, warmth);
      const sci = Math.min(3, Math.floor(clamp((P - 0.72) / 0.17) * 4));
      if (stage === 4 && sci !== sciShown) { sciShown = sci; document.getElementById("how-text").textContent = SCIENCE[sci]; }
    } else if (stage !== 4) sciShown = -1;
    scene.background.copy(bgCold).lerp(bgWarm, Math.max(wPores * warmth, smooth(0.9, 1, P) * 0.7));
    scene.fog.color.copy(scene.background);

    // --- camera
    let target;
    if (P < 0.34) target = { pos: V(0, lerp(1.25, 0.9, mm), lerp(6.4, 6.8, mm)), look: V(0, mm * 0.45, 0) };
    else if (P < 0.56) target = { pos: V(4.4, 3.2, 6.4), look: V(0, 0, 0) };
    else if (P < 0.7) { const k = smooth(0.56, 0.62, P); target = { pos: V(lerp(2.2, 0, k), lerp(1.4, 0.2, k), lerp(4.2, 3.4, k)), look: V(0, 0, 0) }; }
    else if (P < 0.9) { const k = smooth(0.7, 0.9, P); target = { pos: V(0.2, 0.15, lerp(6.5, 2.6, k)), look: V(0, 0, -6) }; }
    else target = { pos: V(0, 1.25, 6.4), look: V(0, 0, 0) };
    if (P >= 0.56 && P < 0.7) beadG.position.set(0, 0, 0);
    // frame the model in the space the caption leaves free
    const cr = canvas.getBoundingClientRect(), cap = capEl.getBoundingClientRect();
    const wide = matchMedia("(min-width: 1000px) and (min-aspect-ratio: 13/10)").matches;
    const availW = wide ? cr.right - cap.right - 40 : cr.width, availH = wide ? cr.height - 70 : cap.top - cr.top - 70;
    let ox = 0, oy = 0;
    if (wide) ox = -(cap.right - cr.left) / 2; else oy = (cr.bottom - cap.top) / 2 - 20;
    if (P >= 0.7 && P < 0.9) { ox *= 0.4; oy *= 0.4; }
    camera.setViewOffset(cr.width, cr.height, ox, oy, cr.width, cr.height);
    if (!cr.width || !cr.height) return;
    let fit = Math.max(clamp(0.8 * cr.height / Math.max(120, availH), 1, 2.4), clamp(1.6 / Math.max(0.3, availW / cr.height), 1, 2.8));
    if (P >= 0.34 && P < 0.56) fit *= 1 + 0.4 * exS;
    if (P >= 0.7 && P < 0.9) fit = 1;
    if (!Number.isFinite(fit)) fit = 1;
    vTmp.copy(target.pos).sub(target.look).multiplyScalar(fit).add(target.look);
    if (![cam.pos.x, cam.pos.y, cam.pos.z, cam.look.x].every(Number.isFinite)) { cam.pos.copy(vTmp); cam.look.copy(target.look); }
    cam.pos.lerp(vTmp, 0.08); cam.look.lerp(target.look, 0.08);
    camera.position.copy(cam.pos); camera.lookAt(cam.look);
    poreG.position.set(0, 0, 0);

    // --- captions
    const selL = stage === 2 && selected ? LAYERS.find((l) => l.key === selected) : null;
    const capKey = selL ? "L:" + selL.key : "S:" + stage;
    if (capKey !== stageShown) {
      stageShown = capKey; const s = STAGES[stage];
      document.getElementById("how-eyebrow").textContent = selL ? `How it works · Layer ${LAYERS.indexOf(selL) + 1} of 5` : `How it works · ${s.eye}`;
      document.getElementById("how-title").textContent = selL ? selL.name : s.title;
      if (selL) document.getElementById("how-text").textContent = selL.detail;
      else if (stage !== 4) document.getElementById("how-text").textContent = s.text;
      else sciShown = -1;
      [...dots.children].forEach((b, i) => b.classList.toggle("on", i === Math.min(stage, 4)));
    }
    prevStage = stage;
    renderer.render(scene, camera);
  }
  window.__how3dReady = true;
  frame();
}

try { init(); } catch (e) { console.error(e); fail(); }
