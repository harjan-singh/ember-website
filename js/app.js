/* Ember Ottawa — site script (routing, intro, atmosphere, scroll stories, forms). */
(() => {
  "use strict";
  document.documentElement.classList.add("js");
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch { /* storage unavailable */ } },
  };
  const progress = (el) => {
    if (!el) return 0;
    const r = el.getBoundingClientRect();
    const span = r.height - innerHeight;
    return span <= 0 ? (r.top <= 0 ? 1 : 0) : clamp(-r.top / span);
  };
  window.EmberUtil = { clamp, lerp, smooth, progress, reduced };

  /* ---------------- i18n ---------------- */
  const I18N = {
    fr: {
      "nav.how": "Fonctionnement", "nav.impact": "Impact", "nav.involved": "S’impliquer ▾", "nav.materials": "Donner du matériel",
      "nav.volunteer": "Bénévolat", "nav.shelters": "Refuges et intervenants", "nav.partners": "Partenaires", "nav.about": "À propos", "nav.donate": "Donner",
      "help.link": "Besoin d’aide ce soir?", "hero.slogan": "Une chaleur qui ne s’épuise pas.",
      "hero.sub": "Un sac de couchage gratuit qui transforme l’humidité du corps en chaleur, conçu pour les personnes qui dorment dehors à Ottawa.",
      "hero.donate": "Donner", "hero.how": "Voir comment ça marche",
      "problem.main": "personnes en situation d’itinérance à Ottawa, en une seule nuit de 2024.",
      "problem.s1": "dorment dehors, contre 190 en 2021", "problem.s2": "nuits par année sous −20 °C",
      "problem.s3": "pour que la peau exposée gèle à −35 °C de refroidissement éolien", "problem.more": "Lire tout le problème",
      "help.title": "Obtenir de l’aide ce soir", "help.lede": "Si vous ou une personne près de vous avez besoin d’un endroit chaud, commencez ici.",
      "help.911": "Si une personne est en danger, très froide, confuse ou ne répond pas, composez le 911 maintenant.",
      "help.shelter": "Trouver un lit en refuge ce soir", "help.311": "Composez le 3-1-1 pour être orienté vers un refuge de nuit disponible à Ottawa.",
      "help.health": "Conseils santé (non urgents)", "help.crisis": "Ligne de crise suicide", "help.988": "Appelez ou textez, en tout temps.",
      "help.tips": "Signes d’alerte liés au froid", "footer.tag": "Un sac de couchage qui transforme l’humidité du corps en chaleur. Fabriqué à Ottawa.",
    },
  };
  const EN = {};
  $$("[data-i18n]").forEach((el) => { if (!(el.dataset.i18n in EN)) EN[el.dataset.i18n] = el.textContent; });
  let lang = store.get("ember-lang") === "fr" ? "fr" : "en";
  function applyLang() {
    document.documentElement.lang = lang === "fr" ? "fr" : "en";
    $$("[data-i18n]").forEach((el) => { const k = el.dataset.i18n; el.textContent = (lang === "fr" && I18N.fr[k]) || EN[k] || el.textContent; });
    const b = $("#lang-btn"); b.textContent = lang === "fr" ? "EN" : "FR";
    b.setAttribute("aria-label", lang === "fr" ? "Switch to English" : "Passer au français");
    splitSlogan(false);
  }
  $("#lang-btn").addEventListener("click", () => { lang = lang === "fr" ? "en" : "fr"; store.set("ember-lang", lang); applyLang(); });

  /* ---------------- slogan letters ---------------- */
  function splitSlogan(warm) {
    const s = $("#slogan"); const text = s.textContent;
    s.setAttribute("aria-label", text);
    let i = 0;
    s.innerHTML = text.split(" ").map((w) => `<span class="w" aria-hidden="true">${[...w].map((c) => `<span class="ch" style="--i:${i++}">${c}</span>`).join("")}</span>`).join(" ");
    if (warm) { s.classList.remove("warming"); void s.offsetWidth; s.classList.add("warming"); }
  }

  /* ---------------- routing ---------------- */
  const PAGES = ["home", "problem", "impact", "donate", "donate-materials", "volunteer", "shelters", "money", "about", "partners", "faq", "get-help", "contact"];
  const HOME_ANCHORS = { "how-it-works": "#how", "swap-loop": "#loop", hero: "#hero" };
  let current = "";
  function route() {
    const h = (location.hash || "#home").slice(1);
    let page = PAGES.includes(h) ? h : HOME_ANCHORS[h] ? "home" : "home";
    if (page !== current) {
      $$(".page").forEach((p) => p.classList.toggle("active", p.dataset.page === page));
      current = page;
      document.body.classList.toggle("on-home", page === "home");
      $$(".nav a, .footer-grid a").forEach((a) => { if (a.getAttribute("href") === "#" + h) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
      if (!HOME_ANCHORS[h]) window.scrollTo(0, 0);
      $("#nav").classList.remove("open"); $("#menu-btn").setAttribute("aria-expanded", "false");
      $("#involved").classList.remove("open");
      observeRise();
      document.title = page === "home" ? "Ember Ottawa" : `Ember Ottawa · ${titleFor(page)}`;
    }
    if (HOME_ANCHORS[h]) {
      if (introRunning) endIntro();
      requestAnimationFrame(() => { const t = $(HOME_ANCHORS[h]); if (t) window.scrollTo(0, t.offsetTop + (h === "how-it-works" ? 2 : 0)); });
    }
    onScroll();
  }
  const titleFor = (p) => ({ problem: "The problem", impact: "Impact", donate: "Donate", "donate-materials": "Donate materials", volunteer: "Volunteer", shelters: "For shelters", money: "Where the money goes", about: "About", partners: "Partners", faq: "FAQ", "get-help": "Get help tonight", contact: "Contact" }[p] || "");
  addEventListener("hashchange", route);

  /* ---------------- nav ---------------- */
  $("#menu-btn").addEventListener("click", () => { const o = $("#nav").classList.toggle("open"); $("#menu-btn").setAttribute("aria-expanded", String(o)); });
  const dd = $("#involved");
  dd.querySelector("button").addEventListener("click", (e) => { e.stopPropagation(); const o = dd.classList.toggle("open"); e.currentTarget.setAttribute("aria-expanded", String(o)); });
  document.addEventListener("click", (e) => { if (!dd.contains(e.target)) dd.classList.remove("open"); });

  /* ---------------- mood, cursor ---------------- */
  try {
    const hr = +new Intl.DateTimeFormat("en-CA", { hour: "numeric", hour12: false, timeZone: "America/Toronto" }).format(new Date());
    document.body.dataset.mood = hr >= 17 || hr < 7 ? "night" : "day";
  } catch { document.body.dataset.mood = "night"; }
  const isNight = document.body.dataset.mood === "night";
  const glow = $("#cursor-glow");
  const mouse = { x: -999, y: -999, nx: 0, ny: 0 };
  if (matchMedia("(pointer: fine)").matches && !reduced) {
    document.body.classList.add("has-cursor");
    addEventListener("pointermove", (e) => {
      mouse.x = e.clientX; mouse.y = e.clientY; mouse.nx = e.clientX / innerWidth - 0.5; mouse.ny = e.clientY / innerHeight - 0.5;
      glow.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`;
    }, { passive: true });
  }

  /* ---------------- ambient sound (Web Audio, off by default) ---------------- */
  const sound = { ctx: null, on: false, wind: null, roar: null, crackleTimer: 0 };
  function noiseSrc(c) { const s = c.createBufferSource(); s.buffer = sound.noise; s.loop = true; return s; }
  function startSound() {
    if (!sound.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      const c = new AC(); sound.ctx = c;
      const buf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      sound.noise = buf;
      // wind
      const src = noiseSrc(c); const lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 420;
      const g = c.createGain(); g.gain.value = 0.05;
      const lfo = c.createOscillator(); lfo.frequency.value = 0.13; const lg = c.createGain(); lg.gain.value = 0.035; lfo.connect(lg).connect(g.gain); lfo.start();
      src.connect(lp).connect(g).connect(c.destination); src.start(); sound.wind = g;
      // the fire's roar: a low rumble that follows the flame
      const r = noiseSrc(c); const rl = c.createBiquadFilter(); rl.type = "lowpass"; rl.frequency.value = 150;
      const rg = c.createGain(); rg.gain.value = 0; r.connect(rl).connect(rg).connect(c.destination); r.start(); sound.roar = rg;
    }
    sound.ctx.resume().catch(() => {});
    clearInterval(sound.crackleTimer);
    sound.crackleTimer = setInterval(() => {
      if (!sound.on || Math.random() > 0.45 * Math.min(atmo.emberI, 1.5)) return;
      const c = sound.ctx; const s = c.createBufferSource(); s.buffer = sound.noise;
      const bp = c.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 1200 + Math.random() * 2800;
      const g = c.createGain(); const t = c.currentTime; g.gain.setValueAtTime(0.14 * Math.random(), t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05 + Math.random() * 0.06);
      s.connect(bp).connect(g).connect(c.destination); s.start(t, Math.random()); s.stop(t + 0.14);
    }, 90);
  }
  function soundFlare(power) {
    if (!sound.on || !sound.ctx) return;
    const c = sound.ctx, t = c.currentTime; const s = c.createBufferSource(); s.buffer = sound.noise;
    const f = c.createBiquadFilter(); f.type = "lowpass"; f.frequency.setValueAtTime(1100, t); f.frequency.exponentialRampToValueAtTime(110, t + 1.3);
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.4 * power, t + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.5);
    s.connect(f).connect(g).connect(c.destination); s.start(t, Math.random()); s.stop(t + 1.6);
  }
  $("#sound-btn").addEventListener("click", (e) => {
    sound.on = !sound.on; e.currentTarget.setAttribute("aria-pressed", String(sound.on));
    if (sound.on) startSound(); else { clearInterval(sound.crackleTimer); sound.ctx && sound.ctx.suspend().catch(() => {}); }
  });

  /* ---------------- atmosphere canvas (sky, skyline, snow, fire) ---------------- */
  const cv = $("#atmo"); const ctx = cv.getContext("2d");
  const frostEl = $("#frost"), iceEl = $("#ice"), cracksEl = $("#ice-cracks");
  const atmo = { w: 0, h: 0, dpr: 1, flakes: [], sparks: [], smoke: [], buildings: [], stars: [], emberI: 1, emberX: 0.2, emberY: 0.64, lean: 0, lit: 1, frost: 0, gust: 0, coal: 0, coalX: 0, coalY: 0, temp: -14, running: true, burst: 0, flash: 0, near: 0, stoke: false };
  const mobile = () => innerWidth < 920;
  function heroEmberPos() {
    if (!mobile()) return { x: 0.2, y: 0.66 };
    // narrow screens: the text is stacked at the bottom, so the fire sits beside it (tablet) or above it (phone)
    const r = document.querySelector(".hero-copy").getBoundingClientRect(); const top = r.top + scrollY;
    if (innerWidth >= 600) return { x: 0.82, y: clamp((top + r.height * 0.42) / innerHeight, 0.35, 0.8) };
    return { x: 0.5, y: clamp((top - 18) / innerHeight, 0.2, 0.5) };
  }

  function buildFrostTexture() {
    const c = document.createElement("canvas"); const W = 900, H = 600; c.width = W; c.height = H; const g = c.getContext("2d");
    const grd = g.createRadialGradient(W / 2, H / 2, H * 0.2, W / 2, H / 2, W * 0.7);
    grd.addColorStop(0, "rgba(220,240,255,0)"); grd.addColorStop(1, "rgba(220,240,255,0.55)"); g.fillStyle = grd; g.fillRect(0, 0, W, H);
    g.strokeStyle = "rgba(235,248,255,0.55)"; g.lineCap = "round";
    const branch = (x, y, a, len, depth) => {
      if (depth <= 0 || len < 3) return;
      const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len;
      g.lineWidth = depth * 0.45; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke();
      branch(x2, y2, a + (Math.random() - 0.5) * 0.5, len * 0.82, depth - 1);
      if (Math.random() < 0.7) branch(x2, y2, a + (Math.random() < 0.5 ? -1 : 1) * (0.6 + Math.random() * 0.5), len * 0.55, depth - 1);
    };
    for (let i = 0; i < 70; i++) {
      const side = i % 4; let x, y, a;
      if (side === 0) { x = Math.random() * W; y = 0; a = Math.PI / 2; } else if (side === 1) { x = W; y = Math.random() * H; a = Math.PI; }
      else if (side === 2) { x = Math.random() * W; y = H; a = -Math.PI / 2; } else { x = 0; y = Math.random() * H; a = 0; }
      branch(x, y, a + (Math.random() - 0.5) * 0.9, 26 + Math.random() * 34, 6);
    }
    // a second, denser pass for the full-screen ice in the intro
    for (let i = 0; i < 60; i++) branch(Math.random() * W, Math.random() * H, Math.random() * 6.283, 18 + Math.random() * 26, 5);
    const url = c.toDataURL();
    frostEl.style.backgroundImage = `url(${url})`;
    iceEl.style.backgroundImage = `radial-gradient(ellipse at 50% 55%, rgba(205,232,255,0.06), rgba(205,232,255,0.42)), url(${url})`;
  }

  function resizeAtmo() {
    atmo.dpr = Math.min(devicePixelRatio || 1, 1.5);
    atmo.w = innerWidth; atmo.h = innerHeight;
    cv.width = atmo.w * atmo.dpr; cv.height = atmo.h * atmo.dpr; ctx.setTransform(atmo.dpr, 0, 0, atmo.dpr, 0, 0);
    const B = []; let x = -20; const base = atmo.h;
    while (x < atmo.w + 40) {
      const bw = 40 + Math.random() * 90; const bh = atmo.h * (0.08 + Math.random() * 0.17);
      const wins = []; for (let wy = 14; wy < bh - 10; wy += 16) for (let wx = 8; wx < bw - 10; wx += 14) if (Math.random() < 0.55) wins.push([wx, wy, Math.random() < 0.38]);
      B.push({ x, w: bw, h: bh, wins }); x += bw + 4 + Math.random() * 10;
    }
    atmo.buildings = B; atmo.tower = { x: atmo.w * 0.66, h: atmo.h * 0.36 }; atmo.base = base;
    atmo.stars = Array.from({ length: 90 }, () => [Math.random() * atmo.w, Math.random() * atmo.h * 0.55, Math.random() * 1.2 + 0.2, Math.random() * 6]);
    const n = mobile() ? 110 : 220;
    if (atmo.flakes.length !== n) atmo.flakes = Array.from({ length: n }, () => newFlake(true));
  }
  function newFlake(anywhere) { return { x: Math.random() * atmo.w, y: anywhere ? Math.random() * atmo.h : -10, r: Math.random() * 2.2 + 0.6, vy: 0.4 + Math.random() * 0.9, ph: Math.random() * 6.28, melt: 1 }; }
  function spark(x, y, power = 1) { atmo.sparks.push({ x, y, vx: (Math.random() - 0.5) * 1.6 * power, vy: -(0.8 + Math.random() * 1.8) * power, life: 1, r: Math.random() * 1.8 + 0.6 }); }

  function drawSky(t) {
    const { w, h } = atmo; const g = ctx.createLinearGradient(0, 0, 0, h);
    if (isNight) { g.addColorStop(0, "#050a13"); g.addColorStop(0.7, "#0c1626"); g.addColorStop(1, "#122036"); }
    else { g.addColorStop(0, "#1a2a40"); g.addColorStop(0.7, "#2f4560"); g.addColorStop(1, "#3c5674"); }
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    if (isNight) { ctx.fillStyle = "#cfe6ff"; atmo.stars.forEach(([x, y, r, p]) => { ctx.globalAlpha = 0.25 + 0.35 * Math.sin(t * 0.0012 + p) ** 2; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.fill(); }); ctx.globalAlpha = 1; }
  }
  function drawSkyline() {
    const { w, h } = atmo; const ox = mouse.nx * -10; const lit = atmo.lit;
    ctx.save(); ctx.translate(ox, 0);
    const T = atmo.tower; ctx.fillStyle = "#070d18";
    ctx.fillRect(T.x - 22, h - T.h, 44, T.h); ctx.beginPath(); ctx.moveTo(T.x - 24, h - T.h); ctx.lineTo(T.x, h - T.h - 70); ctx.lineTo(T.x + 24, h - T.h); ctx.fill();
    ctx.fillRect(T.x - 1.5, h - T.h - 100, 3, 32);
    ctx.fillStyle = `rgba(255,190,110,${0.15 + 0.6 * lit})`; ctx.beginPath(); ctx.arc(T.x, h - T.h + 40, 9, 0, 6.283); ctx.fill();
    ctx.fillStyle = "#070d18"; ctx.fillRect(T.x - 150, h - T.h * 0.42, 300, T.h * 0.42);
    atmo.buildings.forEach((b) => {
      ctx.fillStyle = "#08101c"; ctx.fillRect(b.x, h - b.h, b.w, b.h);
      b.wins.forEach(([wx, wy, on]) => {
        const gx = b.x + wx; const offAt = (1 - lit) * (w + 40);
        const isLit = on && gx > offAt - 20;
        ctx.fillStyle = isLit ? "rgba(255,177,94,0.85)" : "rgba(120,150,190,0.08)";
        ctx.fillRect(gx, h - b.h + wy, 7, 9);
      });
    });
    ctx.restore();
    const g = ctx.createLinearGradient(0, h - 60, 0, h); g.addColorStop(0, "rgba(10,17,28,0)"); g.addColorStop(1, "rgba(200,225,245,0.10)"); ctx.fillStyle = g; ctx.fillRect(0, h - 60, w, 60);
  }
  function drawFootprints(ex) {
    const { h } = atmo; ctx.fillStyle = "rgba(200,225,245,0.10)";
    for (let i = 0; i < 9; i++) {
      const t = i / 9; const x = lerp(atmo.w * 0.02, ex - 60, t); const y = h - 30 - Math.sin(t * 3) * 6 + (i % 2 ? 8 : -2);
      ctx.save(); ctx.translate(x, y); ctx.rotate(-0.25); ctx.beginPath(); ctx.ellipse(0, 0, 7, 3.4, 0, 0, 6.283); ctx.fill(); ctx.restore();
    }
  }

  /* ---------------- the fire: a calm campfire from additive particles ---------------- */
  const FIRE_STOPS = [[1, 255, 250, 228], [0.86, 255, 214, 120], [0.68, 255, 146, 44], [0.5, 238, 74, 16], [0.32, 165, 26, 8], [0.15, 72, 8, 4], [0, 18, 2, 2]];
  function fireColor(l) {
    for (let i = 0; i < FIRE_STOPS.length - 1; i++) { const a = FIRE_STOPS[i], b = FIRE_STOPS[i + 1]; if (l <= a[0] && l >= b[0]) { const k = (l - b[0]) / (a[0] - b[0]); return [lerp(b[1], a[1], k), lerp(b[2], a[2], k), lerp(b[3], a[3], k)]; } }
    return [18, 2, 2];
  }
  const SPR_N = 28; const sprites = [];
  for (let i = 0; i < SPR_N; i++) {
    const [r, g, b] = fireColor(i / (SPR_N - 1)).map((v) => v | 0); const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d");
    const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, `rgba(${r},${g},${b},1)`); gr.addColorStop(0.4, `rgba(${r},${g},${b},0.5)`); gr.addColorStop(1, `rgba(${r},${g},${b},0)`);
    x.fillStyle = gr; x.fillRect(0, 0, 64, 64); sprites.push(c);
  }
  const fire = { parts: [], smoke: [] };
  const fireScale = () => clamp(Math.min(atmo.w, atmo.h) / 900, 0.6, 1.25) * (innerWidth >= 920 ? 1.25 : innerWidth >= 600 ? 1.2 : 1);
  function flameCenter() { return { x: atmo.emberX * atmo.w + mouse.nx * -4, y: atmo.emberY * atmo.h }; }
  function drawHaze(x, y, S, E, t) {
    if (mobile() || E < 0.3) return;
    const w = 300 * S, top = Math.max(0, y - 460 * S * Math.min(E, 1.6)), bot = y - 40 * S; const sx = Math.max(0, x - w / 2); const d = atmo.dpr;
    if (bot <= top) return;
    for (let yy = top; yy < bot; yy += 4) {
      const off = Math.sin(yy * 0.07 + t * 0.012) * 2.4 * Math.min(E, 2) * ((yy - top) / (bot - top));
      ctx.drawImage(cv, sx * d, yy * d, w * d, 4 * d, sx + off, yy, w, 4);
    }
  }
  function drawEmber(t) {
    const I = atmo.emberI; const { x, y } = flameCenter(); const S = fireScale();
    const fy = y - 130 * S * Math.min(Math.max(I, 0.3), 1.5);
    const near = I > 0.2 && !introRunning && mouse.x > -500 ? clamp(1 - Math.hypot(mouse.x - x, mouse.y - fy) / (320 * S)) : 0;
    atmo.near = lerp(atmo.near, near, 0.08);
    const hb = 0.5 + 0.5 * Math.sin(t * 0.0016); // a slow, calm breathing glow
    const E = I * (1 + 0.05 * hb + 0.15 * atmo.near) * (1 + atmo.burst * 0.5);
    atmo.E = E; atmo.hb = hb;
    if (I > 0.01) {
      const R = (230 + 170 * atmo.burst) * S * Math.min(Math.max(E, 0.35), 2.4);
      const cy = y - 60 * S;
      const g = ctx.createRadialGradient(x, cy, 0, x, cy, R);
      g.addColorStop(0, `rgba(255,100,35,${Math.min(0.4, 0.2 * E + 0.3 * hb * (introPhase < 2 && introRunning ? 1 : 0))})`); g.addColorStop(0.45, `rgba(170,30,8,${Math.min(0.14, 0.08 * E)})`); g.addColorStop(1, "rgba(120,20,5,0)");
      ctx.fillStyle = g; ctx.fillRect(x - R, cy - R, R * 2, R * 2);
      drawHaze(x, y, S, E, t);
      // a bed of coals that breathes with the fire's heartbeat
      const bed = ctx.createRadialGradient(x, y + 4 * S, 0, x, y + 4 * S, 70 * S);
      bed.addColorStop(0, `rgba(255,120,40,${Math.min(0.75, 0.45 * I + 0.25 * hb)})`); bed.addColorStop(0.5, `rgba(180,30,8,${Math.min(0.4, 0.25 * I)})`); bed.addColorStop(1, "rgba(80,10,4,0)");
      ctx.fillStyle = bed; ctx.save(); ctx.translate(x, y + 4 * S); ctx.scale(1, 0.28); ctx.translate(-x, -(y + 4 * S)); ctx.beginPath(); ctx.arc(x, y + 4 * S, 70 * S, 0, 6.283); ctx.fill(); ctx.restore();
      const rate = (mobile() ? 7 : 11) * Math.min(E, 2);
      let n = Math.floor(rate) + (Math.random() < rate % 1 ? 1 : 0);
      const baseW = 44 * S * Math.min(1.6, 0.6 + 0.4 * E);
      while (n-- > 0) { const tg = (Math.random() * 3) | 0; fire.parts.push({ x: x + ((tg - 1) * 0.42 + (Math.random() - 0.5) * 0.5) * baseW, y: y + Math.random() * 6 * S, vx: (Math.random() - 0.5) * 0.6, vy: -(3 + Math.random() * 3.4) * S * (0.8 + 0.25 * E), l: 1, d: 0.013 + Math.random() * 0.012, s: (26 + Math.random() * 24) * S * (0.75 + 0.25 * Math.min(E, 2.2)), k: tg * 2.1 + Math.random() * 0.35 }); }
      if (Math.random() < 0.06 * E) spark(x + (Math.random() - 0.5) * 30 * S, y - 50 * S, 1 + atmo.burst);
      if (Math.random() < 0.07 * Math.min(E, 2)) fire.smoke.push({ x: x + (Math.random() - 0.5) * 24 * S, y: y - 210 * S * Math.min(E, 1.7), r: 14 * S, l: 1 });
    }
    const mx = mouse.x, my = mouse.y, reach = atmo.near;
    ctx.globalCompositeOperation = "lighter";
    fire.parts = fire.parts.filter((p) => p.l > 0);
    for (const p of fire.parts) {
      const tw = Math.sin(p.y * 0.035 + t * 0.006 + p.k) * 0.35 + Math.sin(p.y * 0.011 - t * 0.004 + p.k * 2) * 0.25;
      p.vx += tw * 0.3 + (x - p.x) * 0.005 + atmo.lean * 0.35;
      void mx; void my; void reach;
      p.vx *= 0.93; p.vy *= 0.995; p.x += p.vx; p.y += p.vy; p.l -= p.d * (1 + 0.6 * (1 - Math.min(I, 1))); p.s *= 0.986;
      const l = clamp(p.l); const spr = sprites[Math.min(SPR_N - 1, Math.floor(Math.pow(l, 2.3) * SPR_N))];
      const age = 1 - l; const sf = age < 0.22 ? 0.4 + (age / 0.22) * 0.6 : 1 - ((age - 0.22) / 0.78) * 0.72;
      ctx.globalAlpha = Math.min(1, l * 1.5) * 0.34 * Math.min(1, age / 0.12 + 0.2); const s = p.s * sf;
      ctx.drawImage(spr, p.x - s / 2, p.y - s / 2, s, s);
    }
    ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1;
    fire.smoke = fire.smoke.filter((s) => s.l > 0);
    for (const s of fire.smoke) { s.y -= 0.9 * S; s.x += Math.sin(s.l * 7 + s.y * 0.01) * 0.5 + atmo.lean * 2; s.r += 0.35 * S; s.l -= 0.011; ctx.fillStyle = `rgba(150,140,140,${0.06 * s.l})`; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.283); ctx.fill(); }
    if (atmo.flash > 0.01) { ctx.fillStyle = `rgba(255,170,100,${0.08 * atmo.flash})`; ctx.fillRect(0, 0, atmo.w, atmo.h); }
    // the cold coal that remains
    if (atmo.coal > 0.01) {
      const cx = atmo.coalX, cy = atmo.coalY; const rr = lerp(16, 9, atmo.coalShrink || 0);
      ctx.globalAlpha = atmo.coal; ctx.fillStyle = "#3a3d44"; ctx.beginPath(); ctx.ellipse(cx, cy, rr * 1.3, rr, 0, 0, 6.283); ctx.fill();
      ctx.fillStyle = `rgba(255,90,30,${0.25 * (1 - (atmo.coalShrink || 0))})`; ctx.beginPath(); ctx.arc(cx, cy, rr * 0.45, 0, 6.283); ctx.fill(); ctx.globalAlpha = 1;
    }
  }
  function flare(power = 1) {
    const { x, y } = flameCenter(); const S = fireScale();
    atmo.burst = Math.max(atmo.burst, Math.min(power, 1)); atmo.flash = Math.max(atmo.flash, 0.4 * power);
    for (let i = 0; i < 30 * power; i++) spark(x + (Math.random() - 0.5) * 40 * S, y - 30 * S, 1.2 + Math.random());
    soundFlare(Math.min(power, 0.6) * 0.5);
  }
  function stepParticles(t) {
    const { w, h } = atmo; const { x: ex, y: ey0 } = flameCenter(); const S = fireScale(); const ey = ey0 - 90 * S; const I = atmo.emberI;
    const wind = 0.25 + atmo.gust * 5 + (introRunning && introPhase < 2 ? 1.2 : 0);
    ctx.fillStyle = "#eaf6ff";
    atmo.flakes.forEach((f) => {
      f.y += f.vy * (1 + atmo.frost * 0.8); f.x += Math.sin(t * 0.001 + f.ph) * 0.3 + wind;
      const dx = f.x - mouse.x, dy = f.y - mouse.y, d2 = dx * dx + dy * dy;
      if (d2 < 8100) { const d = Math.sqrt(d2) || 1; f.x += (dx / d) * 2.2; f.y += (dy / d) * 1.2; }
      const ex2 = f.x - ex, ey2 = f.y - ey, de = Math.sqrt(ex2 * ex2 + ey2 * ey2);
      if (I > 0.3 && de < 190 * S * Math.min(atmo.E || I, 2.2)) { f.melt -= 0.07; if (f.melt <= 0) { spark(f.x, f.y, 0.6); Object.assign(f, newFlake(false)); } }
      if (f.y > h + 10 || f.x > w + 20 || f.x < -20) Object.assign(f, newFlake(false), { x: f.x > w ? -10 : Math.random() * w });
      ctx.globalAlpha = 0.75 * clamp(f.melt); ctx.beginPath(); ctx.arc(f.x, f.y, f.r * clamp(f.melt + 0.2), 0, 6.283); ctx.fill();
    });
    ctx.globalAlpha = 1;
    atmo.sparks = atmo.sparks.filter((s) => s.life > 0);
    ctx.globalCompositeOperation = "lighter";
    atmo.sparks.forEach((s) => {
      s.x += s.vx + atmo.lean * 1.5 + Math.sin(s.y * 0.05 + s.r) * 0.3; s.y += s.vy; s.vy *= 0.985; s.vx *= 0.99; s.life -= 0.011;
      ctx.fillStyle = `rgba(255,${130 + Math.floor(100 * s.life)},60,${s.life})`; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.283); ctx.fill();
    });
    ctx.globalCompositeOperation = "source-over";
    if (atmo.smokeOn) { if (Math.random() < 0.3) atmo.smoke.push({ x: ex, y: ey0 - 6, life: 1, r: 4 }); }
    atmo.smoke = atmo.smoke.filter((s) => s.life > 0);
    atmo.smoke.forEach((s) => { s.y -= 0.8; s.x += Math.sin(s.life * 8) * 0.6 + 0.3; s.r += 0.25; s.life -= 0.01; ctx.fillStyle = `rgba(160,170,185,${0.12 * s.life})`; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.283); ctx.fill(); });
  }
  let nextGust = performance.now() + 9000, nextFlare = performance.now() + 11000, sloganRect = null, sloganRectT = 0, heatShown = -1;
  const sloganEl = $("#slogan");
  function atmoFrame(t) {
    requestAnimationFrame(atmoFrame);
    if (current !== "home" || !atmo.running || document.hidden) return;
    if (!reduced && t > nextGust) { atmo.gustT = t; nextGust = t + 15000 + Math.random() * 5000; }
    if (atmo.gustT) { const k = (t - atmo.gustT) / 2200; atmo.gustEnv = k < 1 ? Math.sin(k * Math.PI) : 0; }
    atmo.gust = Math.max(atmo.gustEnv || 0, atmo.scrollGust || 0) * 0.6;
    atmo.lean = lerp(atmo.lean, atmo.gust * 0.9, 0.08);
    atmo.burst = Math.max(0, atmo.burst - 0.016); atmo.flash *= 0.9;
    const heroVisible = scrollY < innerHeight * 0.6 && !introRunning;
    void nextFlare;
    drawSky(t); drawSkyline(); drawFootprints(atmo.emberX * atmo.w); drawEmber(t); stepParticles(t);
    // embers drifting off the burning slogan
    if (heroVisible && Math.random() < 0.22) {
      if (!sloganRect || t - sloganRectT > 600) { sloganRect = sloganEl.getBoundingClientRect(); sloganRectT = t; }
      if (sloganRect.width) spark(sloganRect.left + Math.random() * sloganRect.width, sloganRect.top + Math.random() * sloganRect.height * 0.6, 0.4);
    }
    const heat = Math.round(clamp(atmo.burst * 0.6 + atmo.near * 0.7) * 20) / 20;
    if (heat !== heatShown) { heatShown = heat; sloganEl.style.setProperty("--heat", heat); }
    if (sound.on && sound.roar) sound.roar.gain.setTargetAtTime(Math.min(0.12, 0.03 * Math.min(atmo.emberI, 1.6) + 0.05 * atmo.burst) * (current === "home" ? 1 : 0), sound.ctx.currentTime, 0.12);
    frostEl.style.opacity = String(atmo.frost > 0.01 ? 1 : 0);
    frostEl.style.setProperty("--clear", `${lerp(100, 8, atmo.frost)}%`);
    $("#temp-val").textContent = `${atmo.temp < 0 ? "−" : ""}${Math.abs(Math.round(atmo.temp + (atmo.near * 6 + atmo.burst * 4) * (introRunning ? 0 : 1)))}°C`;
  }
  setTimeout(() => { if (!window.__how3dReady) $("#how").classList.add("no-3d"); }, 7000);

  /* ---------------- intro: a frozen night, then warmth ---------------- */
  const INTRO_KEY = "ember-intro-v2";
  let introRunning = false, introPhase = 0, introTimers = [];
  const facts = ["<b>17 nights</b> a year below −20°C in Ottawa", "<b>556 people</b> counted sleeping outside in 2024", "<b>$22</b> builds one bedroll", "<b>280 g</b> of body moisture a night, turned into heat"];
  let factI = 0;
  function rotateFacts() { const el = $("#facts"); el.style.opacity = 0; setTimeout(() => { el.innerHTML = facts[factI++ % facts.length]; el.style.opacity = 1; }, 400); }
  function placeHeroEmber() { const p = heroEmberPos(); atmo.emberX = p.x; atmo.emberY = p.y; }
  const live = (fn) => (k) => { if (introRunning) fn(k); };
  function startIntro() {
    introTimers.forEach(clearTimeout); introTimers = [];
    introRunning = true; introPhase = 0; document.body.classList.add("intro-running"); window.scrollTo(0, 0);
    fire.parts = []; fire.smoke = []; atmo.emberX = 0.5; atmo.emberY = 0.62; atmo.emberI = 0; atmo.frost = 0; atmo.temp = -5; atmo.burst = 0;
    iceEl.style.setProperty("--melt", "-200px"); iceEl.classList.add("on");
    const tempEl = $("#intro-temp"); tempEl.style.opacity = 1; const t0 = performance.now();
    const tick = () => { if (!introRunning) return; const k = clamp((performance.now() - t0) / 2000); const v = Math.round(lerp(-5, -27, k)); tempEl.textContent = `−${Math.abs(v)}°C`; atmo.temp = v; if (k < 1) requestAnimationFrame(tick); };
    tick();
    const at = (ms, fn) => introTimers.push(setTimeout(fn, ms));
    at(2100, () => { introPhase = 2; animate(1400, live((k) => (atmo.emberI = k * 1.3))); });
    at(2600, () => {
      tempEl.style.opacity = 0; const maxR = Math.hypot(innerWidth, innerHeight);
      animate(1800, live((k) => iceEl.style.setProperty("--melt", `${lerp(-200, maxR, k * k * (3 - 2 * k))}px`)));
    });
    at(3300, () => $("#wordmark").classList.add("show"));
    at(5000, () => {
      $("#wordmark").classList.remove("show"); const p = heroEmberPos(); const sx = atmo.emberX, sy = atmo.emberY;
      animate(900, live((k) => { const e = k * k * (3 - 2 * k); atmo.emberX = lerp(sx, p.x, e); atmo.emberY = lerp(sy, p.y, e); atmo.emberI = lerp(1.3, 1, e); })); atmo.temp = -14;
    });
    at(5950, () => endIntro(true));
  }
  function endIntro(warm) {
    introTimers.forEach(clearTimeout); introTimers = [];
    introRunning = false; introPhase = 9; document.body.classList.remove("intro-running");
    iceEl.classList.remove("on"); $("#wordmark").classList.remove("show");
    atmo.emberI = 1; atmo.frost = 0; atmo.temp = -14; placeHeroEmber();
    store.set(INTRO_KEY, "1"); splitSlogan(!!warm);
    if (warm) flare(0.5);
  }
  function animate(ms, fn) { const s = performance.now(); const f = (n) => { const k = clamp((n - s) / ms); fn(k); if (k < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); }
  $("#intro").addEventListener("click", () => endIntro(true));
  addEventListener("keydown", () => { if (introRunning) endIntro(true); });
  addEventListener("wheel", () => { if (introRunning) endIntro(true); }, { passive: true });
  addEventListener("touchmove", () => { if (introRunning) endIntro(true); }, { passive: true });
  $("#replay-intro").addEventListener("click", () => { if (!reduced) startIntro(); });

  // warm your hands: the fire glows warmer as you get close; click to add a log
  const onFlame = (e) => { const { x, y } = flameCenter(); const S = fireScale(); return Math.abs(e.clientX - x) < 120 * S && e.clientY < y + 40 * S && e.clientY > y - 340 * S; };
  const heroEl = $("#hero");
  heroEl.addEventListener("pointermove", (e) => { heroEl.style.cursor = !introRunning && onFlame(e) ? "pointer" : ""; });
  heroEl.addEventListener("click", (e) => { if (introRunning || e.target.closest("a,button") || !onFlame(e)) return; flare(0.8); });

  /* ---------------- scroll-driven home stories ---------------- */
  const problemEl = $("#problem-scroll"), howEl = $("#how"), nightEl = $("#night"), loopEl = $("#loop");
  function onScroll() {
    $("#topbar").classList.toggle("solid", current !== "home" || scrollY > 40);
    if (current !== "home" || introRunning) return;
    // Problem: the ember goes out
    const p = progress(problemEl);
    const hp = heroEmberPos();
    atmo.scrollGust = p > 0 && p < 0.22 ? Math.sin((p / 0.22) * Math.PI) : 0;
    const dieK = smooth(0.06, 0.32, p);
    atmo.emberI = 1 - dieK; atmo.smokeOn = dieK > 0.6 && dieK < 1 && p < 0.5;
    atmo.lit = 1 - smooth(0.1, 0.45, p);
    const howTop = howEl.getBoundingClientRect().top;
    const melt = clamp((innerHeight - howTop) / innerHeight);
    atmo.frost = smooth(0.22, 0.68, p) * (1 - melt);
    atmo.temp = lerp(-14, -27, smooth(0.22, 0.72, p));
    atmo.coal = dieK > 0.85 ? 1 : 0;
    const ck = smooth(0.34, 0.6, p);
    atmo.coalX = lerp(hp.x * atmo.w, atmo.w * 0.07, ck); atmo.coalY = lerp(hp.y * atmo.h, atmo.h * 0.86, ck); atmo.coalShrink = ck;
    $("#patch").classList.toggle("on", p > 0.6); $("#patch-row").classList.toggle("on", p > 0.74); $("#problem-more").classList.toggle("on", p > 0.82);
    atmo.running = howTop > -50;
    // One night in Ottawa
    if (nightEl) nightStep(progress(nightEl));
    if (loopEl) loopStep(progress(loopEl));
    $("#temp-tag").style.opacity = $(".warm-bg").getBoundingClientRect().top < innerHeight * 0.7 ? 0 : 1;
    // warm the lower page
  }
  addEventListener("scroll", () => requestAnimationFrame(onScroll), { passive: true });

  /* ---------------- one night in Ottawa ---------------- */
  function nightStep(p) {
    const mins = 22 * 60 + Math.round(p * 8 * 60); const hh = Math.floor(mins / 60) % 24; const mm = mins % 60;
    const h12 = ((hh + 11) % 12) + 1; $("#clock").textContent = `${h12}:${String(mm).padStart(2, "0")} ${hh >= 12 && hh < 24 ? "PM" : "AM"}`;
    const a = 30 - 12 * p, b = 30 - 2 * p;
    $("#np-a-temp").textContent = `${a.toFixed(0)}°C`; $("#np-b-temp").textContent = `${b.toFixed(0)}°C`;
    const g = Math.round(280 * p);
    $("#np-a-m").textContent = `${g} g`; $("#np-b-m").textContent = `${g} g`;
    $("#np-a-bar").style.width = `${p * 100}%`; $("#np-b-bar").style.width = `${p * 100}%`;
    $("#np-a-drops").style.opacity = String(p); $("#np-a-frost").style.opacity = String(p * 0.95);
    const mix = p * 0.25; // one night of 3–5 on the cartridge
    $("#np-b-beads").style.setProperty("--bead", `rgb(${Math.round(lerp(255, 63, mix))},${Math.round(lerp(138, 191, mix))},${Math.round(lerp(30, 106, mix))})`);
    $("#np-a-temp").style.color = `rgb(${Math.round(lerp(242, 169, p))},${Math.round(lerp(236, 221, p))},${Math.round(lerp(226, 246, p))})`;
  }

  /* ---------------- swap loop: follow the flame ---------------- */
  const svgNS = "http://www.w3.org/2000/svg";
  const STOPS = [
    { key: "oven", eye: "Stop 1 · The shelter oven", title: "Recharged in the oven they already have", text: "120°C for about 2 hours, 20–30 cartridges per batch. The heat drives the moisture out, so the beads can capture it again.", win: "#ff8a1e" },
    { key: "dry", eye: "Stop 2 · A dry cartridge", title: "Handed out for free", text: "A fresh, dry cartridge is handed out at no cost. An orange window means it’s ready to work.", win: "#ff8a1e" },
    { key: "use", eye: "Stop 3 · In use, day and night", title: "Wear it by day, sleep in it at night", text: "The cartridge slides into the bedroll. Every night it catches body moisture and turns it into heat.", win: "mix" },
    { key: "sat", eye: "Stop 4 · Saturated", title: "Green means swap it", text: "After 3–5 nights the window turns green. Bring it back on your next shelter visit and swap it for a dry one, free.", win: "#3fbf6a" },
  ];
  const SEG = [[0, 0.04, 0.17], [0.23, 0.27, 0.38], [0.44, 0.48, 0.6], [0.66, 0.7, 0.8]]; // [arrive-start, dwell-start, dwell-end]
  const loop = { svg: $("#loop-svg"), built: false };
  function buildLoop() {
    const stage = $("#loop-stage"); const W = stage.clientWidth, H = stage.clientHeight; if (!W || !H) return;
    const svg = loop.svg; svg.setAttribute("viewBox", `0 0 ${W} ${H}`); svg.innerHTML = "";
    // every station (radius sr) and its label must stay inside the stage
    const sr = Math.round(clamp(Math.min(W, H) * 0.075, 26, 44)); const sk = sr / 44; const fs = Math.round(clamp(sr * 0.32, 11, 14));
    const labHalf = fs * 0.62 * 7; const side = Math.max(sr, labHalf) + 8;
    const narrow = W - 2 * side - 2 * sr - 32 < 260;
    const Hl = narrow ? Math.max(260, H * 0.56) : H; // on narrow screens the loop takes the top, the card sits below
    const L = side, R = W - side, T = sr + fs + 14, Bt = Hl - sr - fs - 16;
    const r = Math.min(80, (Bt - T) / 3, (R - L) / 3); const cx = W / 2, my = (T + Bt) / 2;
    if (!narrow) {
      stage.style.setProperty("--card-w", `${Math.min(400, R - L - 2 * sr - 32)}px`); stage.style.setProperty("--card-top", `${my}px`);
    } else {
      stage.style.setProperty("--card-w", `${W - 24}px`); stage.style.setProperty("--card-top", `${(Hl + H - 48) / 2}px`);
    }
    const d = `M ${cx} ${T} H ${R - r} A ${r} ${r} 0 0 1 ${R} ${T + r} V ${Bt - r} A ${r} ${r} 0 0 1 ${R - r} ${Bt} H ${L + r} A ${r} ${r} 0 0 1 ${L} ${Bt - r} V ${T + r} A ${r} ${r} 0 0 1 ${L + r} ${T} H ${cx}`;
    const mk = (tag, attrs, parent = svg) => { const e = document.createElementNS(svgNS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); parent.appendChild(e); return e; };
    const defs = mk("defs", {});
    defs.innerHTML = `<radialGradient id="fl-g"><stop offset="0" stop-color="#ffb25e" stop-opacity=".9"/><stop offset="1" stop-color="#ff7a1a" stop-opacity="0"/></radialGradient><filter id="soft"><feGaussianBlur stdDeviation="4"/></filter>`;
    const base = mk("path", { d, fill: "none", stroke: "rgba(235,229,217,0.22)", "stroke-width": 1.5, "stroke-dasharray": "3 7" });
    const trail = mk("path", { d, fill: "none", stroke: "#ff6a13", "stroke-width": 3, "stroke-linecap": "round", opacity: 1 });
    const glowRing = mk("path", { d, fill: "none", stroke: "#ff6a13", "stroke-width": 10, opacity: 0, filter: "url(#soft)" });
    const len = base.getTotalLength(); trail.setAttribute("stroke-dasharray", `${len} ${len}`); trail.setAttribute("stroke-dashoffset", len);
    // station positions: nearest points to top-centre, right-mid, bottom-centre, left-mid
    const targets = [[cx, T], [R, my], [cx, Bt], [L, my]];
    const lens = targets.map(([tx, ty], i) => { if (i === 0) return 0; let best = 0, bd = 1e9; for (let s = 0; s <= 600; s++) { const l = (s / 600) * len; const pt = base.getPointAtLength(l); const dd = (pt.x - tx) ** 2 + (pt.y - ty) ** 2; if (dd < bd) { bd = dd; best = l; } } return best; });
    const stations = targets.map(([x, y], i) => {
      const g = mk("g", { class: "station-hit", tabindex: 0, role: "button", "aria-label": STOPS[i].eye });
      mk("circle", { cx: x, cy: y, r: sr, fill: "#121a26", stroke: "rgba(235,229,217,0.22)", "stroke-width": 1.5 }, g);
      const ic = mk("g", { transform: `translate(${x - 22 * sk} ${y - 22 * sk}) scale(${sk})`, fill: "none", stroke: "#94a0b2", "stroke-width": 2.4, "stroke-linecap": "round", "stroke-linejoin": "round" }, g);
      const win = mk("rect", { fill: "#3a3d44", stroke: "none" });
      if (i === 0) { mk("rect", { x: 2, y: 4, width: 40, height: 36, rx: 4 }, ic); mk("rect", { x: 8, y: 14, width: 28, height: 18, rx: 2 }, ic); mk("path", { d: "M8 9h4M16 9h4" }, ic); Object.assign(win.attributes, {}); win.setAttribute("x", 10); win.setAttribute("y", 16); win.setAttribute("width", 24); win.setAttribute("height", 14); win.setAttribute("rx", 2); ic.appendChild(win); }
      else if (i === 1) { mk("rect", { x: 10, y: 6, width: 24, height: 32, rx: 5 }, ic); win.setAttribute("x", 16); win.setAttribute("y", 12); win.setAttribute("width", 12); win.setAttribute("height", 9); win.setAttribute("rx", 2); ic.appendChild(win); mk("path", { d: "M2 36c6-2 10-2 14 0" }, ic); }
      else if (i === 2) { mk("rect", { x: 0, y: 14, width: 44, height: 18, rx: 9 }, ic); mk("path", { d: "M10 14v18M18 14v18M26 14v18" }, ic); win.setAttribute("x", 30); win.setAttribute("y", 18); win.setAttribute("width", 9); win.setAttribute("height", 8); win.setAttribute("rx", 2); ic.appendChild(win); }
      else { mk("rect", { x: 10, y: 10, width: 24, height: 30, rx: 5 }, ic); win.setAttribute("x", 16); win.setAttribute("y", 16); win.setAttribute("width", 12); win.setAttribute("height", 9); win.setAttribute("rx", 2); ic.appendChild(win); mk("path", { d: "M8 4a3 3 0 1 0 4 4 4 4 0 0 1-4-4zM20 2a3 3 0 1 0 4 4 4 4 0 0 1-4-4zM32 4a3 3 0 1 0 4 4 4 4 0 0 1-4-4z" }, ic); }
      const labelY = i === 0 ? y - sr - 10 : i === 2 ? y + sr + fs + 6 : y + sr + fs + 6;
      const lab = mk("text", { x, y: labelY, "text-anchor": "middle", fill: "#8b95a4", "font-size": fs, "font-weight": 500, "letter-spacing": "0.06em", "font-family": "IBM Plex Mono, ui-monospace, monospace" }, g);
      lab.textContent = ["SHELTER OVEN", "DRY CARTRIDGE", "IN USE", "SATURATED"][i];
      const go = () => { const mid = (SEG[i][1] + SEG[i][2]) / 2; const r0 = loopEl.offsetTop + mid * (loopEl.offsetHeight - innerHeight); window.scrollTo({ top: r0, behavior: reduced ? "auto" : "smooth" }); };
      g.addEventListener("click", go); g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } });
      return { g, ic, win, lab, circle: g.firstChild };
    });
    const flame = mk("g", {}); const flameIn = mk("g", { transform: `scale(${Math.max(0.7, sk)})` }, flame);
    mk("circle", { r: 34, fill: "url(#fl-g)" }, flameIn);
    const fp = mk("path", { d: "M0 -26 C 12 -10, 14 2, 0 12 C -14 2, -12 -10, 0 -26 Z", fill: "#ff6a13" }, flameIn);
    mk("path", { d: "M0 -14 C 6 -6, 7 2, 0 8 C -7 2, -6 -6, 0 -14 Z", fill: "#ffe0a8" }, flameIn);
    fp.style.transformOrigin = "0 10px";
    Object.assign(loop, { built: true, base, trail, glowRing, len, lens, stations, flame, W, H });
  }
  function loopPos(p) {
    const { lens, len } = loop;
    if (p >= 0.86) return { L: len, dwell: -1, final: true };
    if (p >= 0.8) return { L: lerp(lens[3], len, smooth(0.8, 0.86, p)), dwell: -1 };
    for (let i = 3; i >= 0; i--) {
      if (p >= SEG[i][0]) {
        const from = i === 0 ? 0 : lens[i - 1];
        if (p < SEG[i][1]) return { L: i === 0 ? 0 : lerp(from, lens[i], smooth(SEG[i][0], SEG[i][1], p)), dwell: -1 };
        return { L: lens[i], dwell: p <= SEG[i][2] ? i : -1 };
      }
    }
    return { L: 0, dwell: -1 };
  }
  function spinLoop() {
    if (loop.spinning) return; loop.spinning = true;
    const f = () => { if (current !== "home" || progress(loopEl) < 0.86) { loop.spinning = false; return; } loopStep(progress(loopEl), true); requestAnimationFrame(f); };
    requestAnimationFrame(f);
  }
  function loopStep(p, fromSpin) {
    if (!loop.built) buildLoop(); if (!loop.built) return;
    const { lens, len } = loop; const pos = loopPos(p); const L = pos.L, dwell = pos.dwell, final = !!pos.final;
    let pt = loop.base.getPointAtLength(L);
    if (final) { pt = loop.base.getPointAtLength(((performance.now() / 9000) % 1) * len); if (!fromSpin) spinLoop(); }
    loop.flame.setAttribute("transform", `translate(${pt.x} ${pt.y})`);
    loop.flame.style.opacity = p > 0.005 ? 1 : 0.4;
    loop.trail.setAttribute("stroke-dashoffset", String(len - (final ? len : L)));
    loop.glowRing.setAttribute("opacity", final ? 0.55 : 0);
    loop.stations.forEach((s, i) => {
      const reached = final || L >= lens[i] - 1;
      s.circle.setAttribute("stroke", reached ? "#ff6a13" : "rgba(235,229,217,0.22)");
      s.ic.setAttribute("stroke", reached ? "#ffb25e" : "#94a0b2"); s.lab.setAttribute("fill", reached ? "#f2ece2" : "#94a0b2");
      let col = "#3a3d44";
      if (reached) col = STOPS[i].win === "mix" ? (dwell === 2 ? mixColor(smooth(SEG[2][1], SEG[2][2], p)) : (L > lens[2] ? "#3fbf6a" : "#ff8a1e")) : STOPS[i].win;
      s.win.setAttribute("fill", col);
      s.circle.setAttribute("fill", dwell === i ? "#2a1a10" : "#121a26");
    });
    const card = $("#loop-card");
    if (dwell >= 0) { const s = STOPS[dwell]; if (card.dataset.k !== s.key) { card.dataset.k = s.key; $("#lc-eye").textContent = s.eye; $("#lc-title").textContent = s.title; $("#lc-text").textContent = s.text; } card.classList.remove("hide"); }
    else if (p < 0.02) { card.dataset.k = ""; $("#lc-eye").textContent = "A closed loop"; $("#lc-title").textContent = "Shelters buy nothing new."; $("#lc-text").textContent = "Scroll to send the flame around the loop. Click any station to jump there."; card.classList.remove("hide"); }
    else card.classList.add("hide");
    $("#loop-final").classList.toggle("on", final);
    if (final) card.classList.add("hide");
  }
  const mixColor = (k) => `rgb(${Math.round(lerp(255, 63, k))},${Math.round(lerp(138, 191, k))},${Math.round(lerp(30, 106, k))})`;

  /* ---------------- reveal + counters ---------------- */
  let io;
  function observeRise() {
    if (!("IntersectionObserver" in window)) { $$(".rise").forEach((e) => e.classList.add("in-view")); return; }
    io = io || new IntersectionObserver((ents) => ents.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("in-view"); countUp(en.target); io.unobserve(en.target); } }), { threshold: 0.15 });
    $$(".page.active .rise:not(.in-view)").forEach((e) => io.observe(e));
  }
  function countUp(root) {
    $$("[data-count]", root).forEach((el) => {
      if (el.dataset.done) return; el.dataset.done = 1; const to = +el.dataset.count; const pre = el.dataset.prefix || "";
      if (reduced) { el.textContent = pre + to; return; }
      animate(1400, (k) => { const e = 1 - (1 - k) ** 3; el.textContent = pre + Math.round(to * e); });
    });
    if (root.querySelector && root.querySelector("#sewn-bar")) $("#sewn-bar").style.width = "0%";
  }

  /* ---------------- gift calculator ---------------- */
  function giftText(a) {
    const n = Math.floor(a / 22); const rem = a - n * 22;
    if (n === 0) return `$${a} covers <b>${Math.round((a / 22) * 100)}%</b> of a bedroll.`;
    return `$${a} builds <b>${n} bedroll${n > 1 ? "s" : ""}</b>${rem >= 1 ? `, plus $${Math.round(rem)} toward the next` : ""}.`;
  }
  function setGift(a) {
    a = Math.round(a); $("#gift-range").value = a; $("#gift-out").innerHTML = giftText(a);
    const n = Math.min(25, Math.floor(a / 22)); $("#bedroll-row").innerHTML = "<i></i>".repeat(n);
    const pct = clamp(a / 550) * 100; $("#thermo-fill").style.height = pct + "%"; $("#thermo-pct").textContent = `${Math.max(1, Math.round(pct))}%`;
    $("#gift-go").textContent = `Give $${a}`; $("#gift-go").dataset.amt = a;
    $$("#gift-chips .chip").forEach((c) => c.setAttribute("aria-pressed", String(+c.dataset.amt === a)));
  }
  $$("#gift-chips .chip").forEach((c) => c.addEventListener("click", () => setGift(+c.dataset.amt)));
  $("#gift-range").addEventListener("input", (e) => setGift(+e.target.value));
  $("#gift-go").addEventListener("click", () => setDonate(+($("#gift-go").dataset.amt || 22)));
  setGift(22);

  /* ---------------- donate flow (preview) ---------------- */
  const don = { amt: 22, freq: "once" };
  function setDonate(a) {
    don.amt = Math.max(1, Math.round(a || 22));
    $$("#amounts .amount").forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.amt === don.amt)));
    const per = don.freq === "monthly" ? " a month" : "";
    $("#pay-btn").textContent = `Pledge $${don.amt}${per} by email`;
    $("#pay-btn").href = `mailto:harjananand19@gmail.com?subject=${encodeURIComponent("Ember pledge: $" + don.amt + per)}&body=${encodeURIComponent(`Hi Ember team,\n\nI’d like to give $${don.amt}${per} to Ember.${($("#dedicate").value.trim() ? `\nIn the name of: ${$("#dedicate").value.trim()}` : "")}\n\nPlease tell me how to send it.`)}`;
    $("#donate-out").innerHTML = giftText(don.amt).replace(`$${don.amt}`, `$${don.amt}${per}`);
    const pct = clamp(don.amt / 550) * 100; $("#d-thermo").style.height = pct + "%"; $("#d-pct").textContent = `${Math.max(1, Math.round(pct))}%`;
  }
  $$("#amounts .amount").forEach((b) => b.addEventListener("click", () => { $("#custom-amt").value = ""; setDonate(+b.dataset.amt); }));
  $("#custom-amt").addEventListener("input", (e) => { const v = +e.target.value; if (v >= 1) setDonate(v); });
  $$("#freq button").forEach((b) => b.addEventListener("click", () => {
    don.freq = b.dataset.f; $$("#freq button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    $("#freq-note").textContent = don.freq === "monthly" ? "See what a monthly gift would build over a winter." : "See what a one-time gift would build.";
    setDonate(don.amt);
  }));
  $("#dedicate").addEventListener("input", (e) => { const n = e.target.value.trim(); $("#ecard-text").textContent = n ? `A gift was given this winter in the name of ${n}.` : "A gift was given this winter."; setDonate(don.amt); });
  $("#pay-btn").addEventListener("click", () => { setTimeout(() => { $("#donate-flow").hidden = true; $("#thanks").classList.add("on"); window.scrollTo(0, $("#thanks").getBoundingClientRect().top + scrollY - 120); }, 300); });
  $("#copy-share").addEventListener("click", async () => {
    const txt = "Tonight Ottawa can drop below −20°C. I’m helping build a bedroll that keeps someone warm. Ember: warmth that doesn’t run out.";
    try { await navigator.clipboard.writeText(txt); $("#copy-status").textContent = "Copied. Paste it into your story or post."; }
    catch { $("#copy-status").textContent = txt; }
  });
  setDonate(22);

  /* ---------------- forms (preview only) ---------------- */
  $$("form[data-demo]").forEach((f) => f.addEventListener("submit", (e) => {
    e.preventDefault(); f.classList.add("sent");
    const link = f.querySelector(".mail-link"); if (!link) return;
    const fields = $$("input, select, textarea", f).filter((x) => x.value && x.type !== "submit");
    const body = fields.map((x) => { const l = x.closest("label"); const name = l ? l.firstChild.textContent.trim() : (x.placeholder || x.id); return `${name}: ${x.value}`; }).join("\n");
    const reason = f.id === "contact-form" ? ($("#reasons .chip[aria-pressed=true]") || {}).dataset?.r || "General" : f.id || "Ember";
    link.href = `mailto:harjananand19@gmail.com?subject=${encodeURIComponent("Ember website: " + reason)}&body=${encodeURIComponent(body)}`;
  }));
  $$("#reasons .chip").forEach((c) => c.addEventListener("click", () => {
    $$("#reasons .chip").forEach((x) => x.setAttribute("aria-pressed", String(x === c)));
    const m = $("#c-msg"); if (!m.value || m.dataset.auto) { m.value = { Media: "Hi! I'm writing a story about Ember and would love to talk.", Shelters: "Hi! Our organisation would like to learn more about hosting Ember.", Sponsors: "Hi! Our business would like to sponsor bedrolls.", Volunteering: "Hi! I'd like to volunteer at a sewing night.", General: "" }[c.dataset.r]; m.dataset.auto = 1; }
  }));
  $("#c-msg").addEventListener("input", (e) => delete e.target.dataset.auto);

  /* ---------------- FAQ search ---------------- */
  $("#faq-q").addEventListener("input", (e) => {
    const q = e.target.value.trim().toLowerCase(); let any = false;
    $$(".faq-group").forEach((g) => { let gAny = false; $$("details", g).forEach((d) => { const hit = !q || d.textContent.toLowerCase().includes(q); d.hidden = !hit; if (hit) gAny = true; if (q && hit) d.open = true; }); g.hidden = !gAny; any = any || gAny; });
    $("#faq-empty").hidden = any;
  });

  /* ---------------- boot ---------------- */
  buildFrostTexture(); resizeAtmo();
  addEventListener("resize", () => { resizeAtmo(); if (!introRunning) placeHeroEmber(); loop.built = false; onScroll(); });
  applyLang(); route(); observeRise();
  requestAnimationFrame(atmoFrame);
  rotateFacts(); setInterval(rotateFacts, 4800);
  const firstHome = current === "home" && (location.hash === "" || location.hash === "#home" || location.hash === "#hero");
  if (firstHome && !reduced && !store.get(INTRO_KEY) && scrollY < 10) startIntro(); else { placeHeroEmber(); splitSlogan(false); }
})();
