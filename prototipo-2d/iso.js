/* Prototipo 2D isométrico. Usa las reglas y los modelos del juego, pero los convierte una sola vez
   en dibujos planos; después la partida se pinta con Canvas 2D, sin 3D. */
(function (root) {
  'use strict';
  root.EOA.REAL = true; // modelos realistas, solo aquí
  const GRADE = 'saturate(.66) contrast(1.1) brightness(.88)'; // color natural, aplicado una vez al crear los dibujos
  const EOA = root.EOA, V = EOA.V, U = 24, PI = Math.PI, H = EOA.PLATEAU, $ = (s) => document.querySelector(s);
  const Q = Math.SQRT1_2, SY = 0.5, CY = Math.sqrt(3) / 2; // cámara a 45° y 30°: rombos 2:1
  const DIR = [Q * CY, SY, Q * CY], RIGHT = [Q, 0, -Q], UP = [-SY * Q, CY, -SY * Q], CX = 4, CZ = 16; // centro del mapa: x-z y x+z
  const px = (x, z) => (x - z - CX) * Q, py = (x, y, z) => (x + z - CZ) * Q * SY - y * CY; // en casillas, desde el centro
  const app = $('#app'), iso = $('#iso'), c = iso.getContext('2d', { alpha: false }), R = new EOA.Renderer($('#board'), $('#over')), gl = R.gl;
  const SHOT = { piedra: 'p_piedra', seda: 'p_seda', acido: 'p_acido', fuego: 'p_fuego', aguijon: 'p_aguijon' };
  const SLOW = { mariposa: 1, pajaro: 1 };
  let S = 50, res = 1, bg = null, statics = [], sheets = {}, env = null, bakeMs = 0;

  function graded(a) { const o = document.createElement('canvas'); o.width = a.width; o.height = a.height; const x = o.getContext('2d'); x.filter = GRADE; x.drawImage(a, 0, 0); return o; }
  /* ---------- de 3D a dibujos ---------- */
  function flat(hw, hh, cx = 0, cy = 0) { // proyección sin perspectiva centrada en un punto de la pantalla
    const t = V.add(V.mul(RIGHT, cx), V.mul(UP, cy)); gl.camera(V.add(t, V.mul(DIR, 90)), t, 0.5, hw / hh);
    gl.vp = EOA.M4.mul(EOA.M4.ortho(hw, hh, 1, 180), EOA.M4.look(gl.eye, t));
  }
  /* Una hoja por modelo: columnas = direcciones, filas = cuadros de animación. Recorta el margen vacío. */
  function sheet(key, name, s, dirs, frames, pose, timed, base = 0) {
    const m = gl.model(name), k = S * res, r = m.r * s * 1.12, foot = r * SY + 0.06, wpx = Math.ceil((r * 2 + 0.1) * k), hpx = Math.ceil((foot + m.h * s * CY * 1.15 + r * SY + 0.1) * k), cw = wpx / k, ch = hpx / k;
    const cv = document.createElement('canvas'); cv.width = wpx * dirs; cv.height = hpx * frames; const x = cv.getContext('2d', { willReadFrequently: true }), t0 = gl.time, passes = timed ? frames : 1, rows = timed ? 1 : frames;
    for (let f = 0; f < passes; f++) {
      for (const b of gl.batches) b.n = 0; if (timed) gl.time = (f / frames) * ((2 * PI) / (SLOW[name] ? 7 : 48));
      const hw = (dirs * cw) / 2, hh = (rows * ch) / 2;
      for (let j = 0; j < rows; j++) for (let i = 0; i < dirs; i++) { const p = V.add(V.mul(RIGHT, -hw + (i + 0.5) * cw), V.mul(UP, hh - (j + 1) * ch + foot)); gl.add(name, p[0], p[1], p[2], s, Object.assign({ yaw: base + (i / dirs) * 2 * PI }, pose(timed ? f : j))); }
      flat(hw, hh); x.drawImage(gl.snapshot(dirs * wpx * 2, rows * hpx * 2, { env, noShadow: true, clear: [0, 0, 0, 0] }), 0, f * hpx);
    }
    gl.time = t0;
    const d = x.getImageData(0, 0, cv.width, cv.height).data; let a = wpx, b = hpx, e = 0, g = 0;
    for (let yy = 0; yy < cv.height; yy++) for (let xx = 0; xx < cv.width; xx++) if (d[(yy * cv.width + xx) * 4 + 3] > 6) { const u = xx % wpx, v = yy % hpx; if (u < a) a = u; if (u > e) e = u; if (v < b) b = v; if (v > g) g = v; }
    const w = Math.max(1, e - a + 1), h = Math.max(1, g - b + 1), o = document.createElement('canvas'); o.width = w * dirs; o.height = h * frames; const q = o.getContext('2d'); q.filter = GRADE;
    for (let j = 0; j < frames; j++) for (let i = 0; i < dirs; i++) q.drawImage(cv, i * wpx + a, j * hpx + b, w, h, i * w, j * h, w, h);
    return (sheets[key] = { o, w, h, dirs, frames, ox: (wpx / 2 - a) / k, oy: (hpx - foot * k - b) / k, uw: w / k, uh: h / k });
  }
  const antScale = (lv) => EOA.ANT * (lv > 3 ? 1.14 : 0.94 + lv * 0.04);
  const MAKE = {
    ant: (k, n) => sheet(k, n, antScale(+n.split(':')[2]), 8, 3, (f) => ({ atk: f / 2, walk: 1.6 })),
    base: (k, n) => sheet(k, n, EOA.STAND, 1, 1, () => ({}), false, 0.35),
    foe: (k, n) => sheet(k, n, EOA.BODY[n][0], 8, 6, (f) => ({ walk: (f / 6) * 2 * PI }), !!EOA.ENEMIES[n].fly),
    mini: (k, n) => sheet(k, n, 0.34, 8, 4, (f) => ({ walk: (f / 4) * 2 * PI })),
    shot: (k, n) => sheet(k, n, 0.82, 8, 1, () => ({ em: 0.12 })),
    one: (k, n) => sheet(k, n, 0.78, 1, 1, () => ({})),
  };
  const get = (kind, name) => sheets[kind + '|' + name] || MAKE[kind](kind + '|' + name, name);

  /* Fondo: terreno, piedras, plantas y sus sombras en una sola imagen. Lo alto se repite encima, ordenado por profundidad */
  function scene(map, w, h) {
    const tall = [], put = EOA.World.prototype.put, keep = new Set(map.obstacles.map((o) => (o[1] + 0.5) + ',' + (o[2] + 0.5))), low = new Set(['guija', 'hoja', 'rama', 'florecita']);
    EOA.World.prototype.put = function (n, x, z, s, o, y) {
      const edge = x > 20.5 || z > 12.2; if (edge && !low.has(n) && !/^(roca|tabla)/.test(n) && x + z < 44) return; // nada alto delante del mapa
      if (n === 'portal' || (keep.has(x + ',' + z) && !low.has(n))) tall.push([n, x, y === undefined ? this.height(x, z) : y, z, s, o]); put.call(this, n, x, z, s, o, y);
    };
    let wd; try { wd = new EOA.World(gl, map, false); } finally { EOA.World.prototype.put = put; }
    env = wd.env; tall.push(['nido', wd.nest[0], H - 0.04, wd.nest[1], 0.9, { yaw: -PI / 4 }]);
    for (const b of gl.batches) b.n = 0; gl.add('nido', ...tall[tall.length - 1].slice(1));
    const W = Math.ceil(w * 1.06), D = Math.ceil(h * 1.06);
    flat(W / S / 2, D / S / 2, CX * Q, -CZ * Q * SY);
    bg = gl.snapshot(Math.round(W * res) * 2, Math.round(D * res) * 2, { env, statics: wd.statics, lights: wd.lights, observer: [9, 14.6, 10.6, 18], terrain: (g, u) => wd.draw(g, u) }); bg = graded(bg); bg.uw = W / S; bg.uh = D / S;
    statics = tall.map(([n, x, y, z, s, o], i) => ({ g: sheet('fijo|' + i, n, s, 1, 1, () => (o.sy ? { sy: o.sy } : {}), false, o.yaw || 0), x, y, z })); wd.dispose();
  }

  /* ---------- partida ---------- */
  const MAP = 0, STEP = 1 / 60, ui = { build: null, tile: null, selected: null, aim: false, hover: null }, cam = { z: 1, x: 0, y: 0 }, ins = { l: 0, r: 0, t: 60, b: 120 };
  let G, view = '2d', speed = 1, w = 0, h = 0, dpr = 1, dirty = true, busy = true;
  EOA.iso = { get game() { return G; }, ui, R, cam, info: () => ({ bakeMs, px: S, sheets: Object.keys(sheets).length, spriteMB: +(Object.values(sheets).reduce((a, q) => a + q.o.width * q.o.height * 4, 0) / 1048576).toFixed(1), bgMB: +((bg.width * bg.height * 4) / 1048576).toFixed(1) }), draw: () => draw(), sheets: () => sheets };
  function size() {
    w = innerWidth; h = innerHeight; dpr = Math.min(devicePixelRatio || 1, 2); iso.width = Math.round(w * dpr); iso.height = Math.round(h * dpr); R.size();
    ins.t = $('.hud').offsetHeight + 4; ins.b = $('.dock').offsetHeight + 4; return fit();
  }
  /* En vertical se llena el ancho con el sendero; el resto se ve arrastrando */
  const fit = () => (w / h < 0.85 ? w / 14 : Math.min(w / 23.4, (h - 74) / 12.4));
  const wait = () => new Promise((r) => setTimeout(r));
  async function bake() {
    busy = true; $('#load').hidden = false; S = size(); res = dpr; sheets = {}; const t = performance.now(), map = EOA.MAPS[MAP], jobs = [];
    for (const k of EOA.TOWER_ORDER) { for (let l = 1; l < 6; l++) jobs.push(['ant', `ant:${k}:${l}`]); for (let l = 1; l < 5; l++) jobs.push(['base', `base:${k}:${l}`]); }
    for (const k of new Set([...Object.keys(map.intro), 'mariposa'])) jobs.push(['foe', k]); for (const k of ['p_guija', ...Object.values(SHOT)]) jobs.push(['shot', k]); jobs.push(['mini', 'mini'], ['mini', 'forrajera'], ['one', 'capullo']);
    await wait(); scene(map, w, h); for (let i = 0; i < jobs.length; i++) { get(...jobs[i]); if (i % 4 === 0) { $('progress').value = i / jobs.length; await wait(); } }
    R.lens($('#lens canvas')); { const l = $('#lens canvas'), g = graded(l), x = l.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.filter = 'none'; x.clearRect(0, 0, l.width, l.height); x.drawImage(g, 0, 0); } bakeMs = Math.round(performance.now() - t); $('#load').hidden = true; busy = false; dirty = true;
  }

  /* ---------- pintar en 2D ---------- */
  const sx = (x, z) => px(x, z) * S, sy = (x, y, z) => py(x, y, z) * S;
  function blit(q, x, y, z, dir = 0, fr = 0, k = 1, dy = 1) { c.drawImage(q.o, (((dir % q.dirs) + q.dirs) % q.dirs) * q.w, (fr % q.frames) * q.h, q.w, q.h, sx(x, z) - q.ox * S * k, sy(x, y, z) - q.oy * S * k * dy, q.uw * S * k, q.uh * S * k * dy); }
  const d8 = (yaw) => Math.round(yaw / (PI / 4));
  let soft = null; const glows = {};
  function shadow(x, y, z, r) {
    if (!soft) { soft = document.createElement('canvas'); soft.width = soft.height = 64; const g = soft.getContext('2d'), a = g.createRadialGradient(32, 32, 6, 32, 32, 32); a.addColorStop(0, 'rgba(18,16,4,.55)'); a.addColorStop(1, 'rgba(18,16,4,0)'); g.fillStyle = a; g.fillRect(0, 0, 64, 64); }
    c.drawImage(soft, sx(x, z) - r * S * 0.8, sy(x, y, z) - r * S * 0.55, r * S * 2.1, r * S * 1.05);
  }
  function glow(col) { const k = col.map((v) => Math.min(15, Math.round(v * 15))).join(); if (glows[k]) return glows[k]; const g = document.createElement('canvas'); g.width = g.height = 32; const x = g.getContext('2d'), a = x.createRadialGradient(16, 16, 0, 16, 16, 16), q = col.map((v) => Math.min(255, v * 255 | 0)).join(); a.addColorStop(0, `rgba(${q},1)`); a.addColorStop(0.35, `rgba(${q},.65)`); a.addColorStop(1, `rgba(${q},0)`); x.fillStyle = a; x.fillRect(0, 0, 32, 32); return (glows[k] = g); }
  function tile(x, z, m) { const a = m || 0.05, b = 1 - a; [[a, a], [b, a], [b, b], [a, b]].forEach(([i, j], n) => c[n ? 'lineTo' : 'moveTo'](sx(x + i, z + j), sy(x + i, H, z + j))); c.closePath(); }
  function ring(x, z, r, col, fill) { c.beginPath(); c.ellipse(sx(x, z), sy(x, H, z), r * S, r * S * SY, 0, 0, 7); c.fillStyle = fill; c.fill(); c.lineWidth = 2.5; c.strokeStyle = col; c.stroke(); }
  function yawTo(t) { let m = 1e9, y = 0; for (const P of G.paths) for (let d = 0; d < P.len; d += 8) { const p = EOA.posAt(P, d), q = Math.hypot(p.x - t.x, p.y - t.y); if (q < m) { m = q; y = Math.atan2(-(p.y - t.y), p.x - t.x); } } return y; }

  function draw() {
    const k = (fit() / S) * cam.z, dt = R.dt, T = gl.time; let jx = 0, jy = 0; if (R.shake > 0 && !R.calm) { jx = (Math.random() - 0.5) * R.shake * 18; jy = (Math.random() - 0.5) * R.shake * 18; }
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.fillStyle = '#4c6a2c'; c.fillRect(0, 0, w, h); c.setTransform(dpr * k, 0, 0, dpr * k, dpr * (w / 2 + cam.x + jx), dpr * (h / 2 + 14 + cam.y + jy));
    c.drawImage(bg, (-bg.uw * S) / 2, (-bg.uh * S) / 2, bg.uw * S, bg.uh * S);
    // Casillas y alcance
    if (ui.build) {
      c.beginPath(); for (let z = 0; z < 12; z++) for (let x = 0; x < 20; x++) if (G.canPlace(x, z, ui.build)) tile(x, z); c.fillStyle = 'rgba(255,255,220,.14)'; c.fill(); c.lineWidth = 1.2; c.strokeStyle = 'rgba(255,255,225,.55)'; c.stroke();
      if (ui.tile) { const [x, z] = ui.tile, D = EOA.TOWERS[ui.build]; if (x >= 0 && z >= 0 && x < 20 && z < 12) { const ok = G.canPlace(x, z, ui.build) && G.food >= D.cost && !G.atMax(ui.build); ring(x + 0.5, z + 0.5, D.range / U, ok ? '#e6ff9a' : '#ff8a70', ok ? 'rgba(230,255,170,.12)' : 'rgba(255,110,80,.12)'); c.beginPath(); tile(x, z); c.fillStyle = ok ? 'rgba(190,255,110,.45)' : 'rgba(255,90,60,.5)'; c.fill(); } }
    } else if (ui.selected) { const t = ui.selected; ring(t.x / U, t.y / U, t.s.range / U, '#fff2b0', 'rgba(255,242,180,.12)'); }

    // Todo lo que tiene altura se ordena de lejos a cerca
    const L = []; for (const s of statics) L.push([s.x + s.z, () => blit(s.g, s.x, s.y, s.z)]);
    for (const t of G.towers) {
      const x = t.x / U, z = t.y / U, lv = Math.min(t.level, 4); if (t.aim) t.want = Math.atan2(-(t.aim[1] - t.y), t.aim[0] - t.x); else if (t.want === undefined) t.want = t.type === 'pastora' ? -0.8 : yawTo(t);
      let e = ((t.want - (t.yaw === undefined ? t.want : t.yaw) + 3 * PI) % (2 * PI)) - PI; t.yaw = (t.yaw === undefined ? t.want : t.yaw) + e * Math.min(1, dt * 12);
      if (t.lv !== t.level) { t.lv = t.level; t.pop = 0.35; } if (t.pop > 0) t.pop -= dt; const pop = t.pop > 0 ? 1 + Math.sin((t.pop / 0.35) * PI) * 0.18 : 1, atk = Math.sin(Math.max(0, t.anim / 0.18) * PI), fw = t.s.melee ? atk * 0.26 : -atk * 0.05, y = H + EOA.BASE_Y[lv] * EOA.STAND * (t.type === 'pastora' ? 0.6 : 1);
      L.push([x + z, () => { shadow(x, H, z, 0.62); blit(get('base', `base:${t.type}:${lv}`), x, H - 0.02, z, 0, 0, pop); if (t.off > 0) c.globalAlpha = 0.6; blit(get('ant', `ant:${t.type}:${t.level > 3 ? 4 + t.spec : t.level}`), x + Math.cos(t.yaw) * fw, y, z - Math.sin(t.yaw) * fw, d8(t.yaw), Math.round(atk * 2), pop, 1 + Math.sin(T * 3 + t.id) * 0.018); c.globalAlpha = 1; if (t.off > 0) blit(get('one', 'capullo'), x, y, z); }]);
      if (t.type === 'fuego' && Math.random() < dt * 5) R.p({ x: x + Math.cos(t.yaw) * 0.5, y: H + 0.85, z: z - Math.sin(t.yaw) * 0.38, vy: 0.9, t: 0.6, c: [1, 0.6, 0.23], s0: 0.07, add: 1 });
    }
    for (const e of G.enemies) {
      const D = e.def, p = R.at(e.path, e.d, e.off), y0 = R.hy(p.x, p.z) + 0.01; let y = D.fly ? 1.35 + Math.sin(e.t * 4) * 0.09 : y0; if (e.leap > 0) y += Math.sin((e.leap / D.leap.t) * PI) * (D.boss ? 0.95 : 0.6);
      const f = e.stun > 0 ? 0 : e.slowT > 0 ? e.slowF : 1; e.walk = (e.walk || 0) + dt * f * (D.boss ? 5 : 7 + D.speed * 0.16) * (e.angry ? 1.8 : 1); e.yaw = p.yaw; Object.assign(e, { rx: p.x, ry: y, rz: p.z });
      const fr = D.fly ? Math.floor(T * (SLOW[e.type] ? 7 : 20)) % 6 : Math.floor((e.walk / (2 * PI)) * 6) % 6, gr = Math.min(1, 0.25 + (e.d / 14) * 0.75), q = get('foe', e.type), dir = d8(e.yaw);
      L.push([p.x + p.z + (D.fly ? 3 : 0), () => { shadow(p.x, y0, p.z, EOA.BODY[e.type][0] * 0.6 * gr); blit(q, p.x, y, p.z, dir, fr, gr); if (e.flash > 0 && !D.boss) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.6; blit(q, p.x, y, p.z, dir, fr, gr); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; } }]);
      if (e.poison && Math.random() < dt * 9) R.p({ x: p.x, y: y + 0.4, z: p.z, vy: 0.7, t: 0.6, c: [0.72, 0.94, 0.23], s0: 0.1, k: 1, a: 0.8 }); if (e.burn && Math.random() < dt * 14) R.p({ x: p.x, y: y + 0.3, z: p.z, vy: 1.3, t: 0.45, c: [1, 0.54, 0.16], s0: 0.2, add: 1 }); if (e.slowT > 0 && Math.random() < dt * 4) R.p({ x: p.x, y: y0 + 0.08, z: p.z, t: 0.5, c: [1, 1, 1], s0: 0.24, s1: 0.3, k: 2, a: 0.6 });
    }
    R.calmK += ((G.active ? 0 : 1) - R.calmK) * Math.min(1, dt * 1.6);
    if (R.calmK > 0.05) for (let i = 0; i < 8; i++) { const P = G.paths[i % G.paths.length], u = ((T * 0.055 + i / 8) % 1) * 2, back = u > 1, p = R.at(P, P.len - 26 - (back ? 2 - u : u) * 170 * R.calmK, back ? 4 : -4); L.push([p.x + p.z, () => blit(get('mini', back ? 'forrajera' : 'mini'), p.x, R.hy(p.x, p.z), p.z, d8(p.yaw + (back ? 0 : PI)), Math.floor(T * 8 + i) % 4)]); }
    if (ui.build && ui.tile) { const [x, z] = ui.tile; if (G.canPlace(x, z, ui.build)) L.push([x + z + 1, () => { c.globalAlpha = 0.85; blit(get('base', `base:${ui.build}:1`), x + 0.5, H, z + 0.5); blit(get('ant', `ant:${ui.build}:1`), x + 0.5, H + 0.08, z + 0.5, d8(yawTo({ x: (x + 0.5) * U, y: (z + 0.5) * U })), T % 1 < 0.15 ? 2 : 0); c.globalAlpha = 1; }]); }
    L.sort((a, b) => a[0] - b[0]); for (const q of L) q[1]();
    for (const q of G.shots) {
      const x = q.x / U, z = q.y / U; if (!q.v) q.v = { x, z, h: H + 0.65, l: Math.hypot(q.tx - q.x, q.ty - q.y) / U }; const tx = q.tx / U, tz = q.ty / U, r = Math.hypot(tx - x, tz - z), o = Math.hypot(x - q.v.x, z - q.v.z), m = Math.min(1, o / Math.max(0.1, r + o)), th = q.e.def.fly ? 1.55 : 0.4, y = q.v.h + (th - q.v.h) * m + Math.sin(m * PI) * (q.kind === 'aguijon' ? 0 : q.kind === 'fuego' ? 1.5 : 0.35) * Math.min(1, q.v.l / 2);
      blit(get('shot', q.kind === 'piedra' && q.src.level < 3 ? 'p_guija' : SHOT[q.kind]), x, y, z, d8(Math.atan2(-(tz - z), tx - x))); if (dt) R.p({ x, y, z, t: q.kind === 'fuego' ? 0.35 : 0.16, c: q.kind === 'acido' ? [0.72, 0.94, 0.23] : q.kind === 'fuego' ? [1, 0.54, 0.16] : [1, 0.92, 0.75], s0: q.kind === 'fuego' ? 0.26 : 0.1, a: 0.7, add: 0.8 });
    }
    // Partículas
    for (const p of R.parts) {
      const u = 1 - p.t / p.m, r = (p.s0 + (p.s1 - p.s0) * u) * S, X = sx(p.x, p.z), Y = sy(p.x, p.y, p.z); if (r <= 0.2) continue; c.globalAlpha = Math.max(0, Math.min(1, p.a * (p.k === 0 ? 1 : Math.min(1, (1 - u) * 1.6))));
      if (p.k === 2) { c.strokeStyle = `rgb(${p.c.map((v) => v * 255 | 0)})`; c.lineWidth = 3; c.beginPath(); c.ellipse(X, Y, r, r * SY, 0, 0, 7); c.stroke(); }
      else if (p.k === 1) { c.fillStyle = `rgb(${p.c.map((v) => v * 255 | 0)})`; c.beginPath(); c.arc(X, Y, r, 0, 7); c.fill(); }
      else { c.globalCompositeOperation = p.add ? 'lighter' : 'source-over'; c.drawImage(glow(p.c), X - r * 1.5, Y - r * 1.5, r * 3, r * 3); c.globalCompositeOperation = 'source-over'; }
    }
    c.globalAlpha = 1;
    for (const e of G.enemies) if (e.hp < e.maxHp || e.def.boss) { const [s, bh] = EOA.BODY[e.type], X = sx(e.rx, e.rz), Y = sy(e.rx, e.ry + bh * s + 0.2, e.rz), W = S * (e.def.boss ? 1.5 : 0.5), r = Math.max(0, e.hp / e.maxHp), th = e.def.boss ? 6 : 3; c.fillStyle = 'rgba(20,12,8,.85)'; c.fillRect(X - W / 2 - 1, Y - 1, W + 2, th + 2); c.fillStyle = r > 0.5 ? '#8fd03a' : r > 0.25 ? '#ffb62e' : '#f0452e'; c.fillRect(X - W / 2, Y, W * r, th); }
    c.textAlign = 'center'; c.lineJoin = 'round'; for (const p of R.texts) { const X = sx(p.x, p.z), Y = sy(p.x, p.y, p.z); c.globalAlpha = Math.min(1, p.t * 2.5); c.font = `800 ${p.big ? 28 : 16}px ${EOA.FONT || 'Trebuchet MS'}`; c.lineWidth = 4; c.strokeStyle = '#2a160c'; c.strokeText(p.s, X, Y); c.fillStyle = p.c; c.fillText(p.s, X, Y); } c.globalAlpha = 1;
  }

  /* ---------- interfaz ---------- */
  const VIEWS = [['2D', '2d'], ['3D alta', 'alta'], ['3D media', 'media'], ['3D baja', 'baja']], info = $('#info'), shop = $('#shop');
  VIEWS.forEach(([t, v]) => { const b = document.createElement('button'); b.className = 'btn' + (v === view ? ' on' : ''); b.textContent = t; b.onclick = () => { view = v; app.dataset.view = v === '2d' ? '2d' : '3d'; if (v !== '2d') R.setQuality(v, false); size(); n = 0; since = performance.now(); [...$('#views').children].forEach((q) => q.classList.toggle('on', q === b)); }; $('#views').append(b); });
  EOA.TOWER_ORDER.forEach((k) => { const b = document.createElement('button'), D = EOA.TOWERS[k]; b.className = 'card'; b.dataset.tower = k; b.title = `${D.name}: ${D.desc}`; b.innerHTML = `<img src="${R.icon([`ant:${k}:1`, `base:${k}:1`])}" alt="${D.name}"><span>${D.cost}</span>`; b.onclick = () => { ui.build = ui.build === k ? null : k; ui.selected = null; dirty = true; }; shop.append(b); });
  function at(ev) { if (view !== '2d') { const g = R.ground(ev.clientX, ev.clientY); return [Math.floor(g.x), Math.floor(g.z)]; } const k = (fit()) * cam.z, a = (ev.clientX - w / 2 - cam.x) / k / Q + CX, b = ((ev.clientY - h / 2 - 14 - cam.y) / k + H * CY) / (Q * SY) + CZ; return [Math.floor((a + b) / 2), Math.floor((b - a) / 2)]; }
  let drag = null;
  for (const el of [iso, $('#over')]) {
    el.addEventListener('pointerdown', (ev) => { drag = { x: ev.clientX, y: ev.clientY, m: false }; });
    el.addEventListener('pointermove', (ev) => { ui.tile = at(ev); if (drag && view === '2d' && (drag.m || Math.hypot(ev.clientX - drag.x, ev.clientY - drag.y) > 8)) { drag.m = true; pan(ev.movementX, ev.movementY); } });
    el.addEventListener('pointerup', (ev) => { const d = drag; drag = null; if (d && d.m) return; const [x, y] = (ui.tile = at(ev)); if (ui.build) { if (G.place(ui.build, x, y) && G.food < EOA.TOWERS[ui.build].cost) ui.build = null; } else ui.selected = G.towerAt(x, y); dirty = true; });
    el.addEventListener('wheel', (ev) => { ev.preventDefault(); if (view !== '2d') { R.cam.zoom = Math.max(0.45, Math.min(1, R.cam.zoom * (ev.deltaY > 0 ? 1.1 : 0.9))); return; } const o = cam.z; cam.z = Math.max(1, Math.min(2.2, o * (ev.deltaY > 0 ? 0.9 : 1.1))); const X = ev.clientX - w / 2, Y = ev.clientY - h / 2 - 14; cam.x = X - ((X - cam.x) * cam.z) / o; cam.y = Y - ((Y - cam.y) * cam.z) / o; pan(0, 0); }, { passive: false });
  }
  function pan(x, y) { const a = ((cam.z - 1) * w) / 2 + (w / h < 0.85 ? w * 0.3 * cam.z : 0), b = ((cam.z - 1) * h) / 2; cam.x = Math.max(-a, Math.min(a, cam.x + x)); cam.y = Math.max(-b, Math.min(b, cam.y + y)); }
  addEventListener('keydown', (ev) => { if (ev.key === 'Escape') { ui.build = ui.selected = null; dirty = true; } const i = +ev.key - 1; if (EOA.TOWER_ORDER[i]) { ui.build = EOA.TOWER_ORDER[i]; ui.selected = null; dirty = true; } });
  info.onclick = (ev) => { const b = ev.target.closest('button'), t = ui.selected; if (!b || !t) return; if (b.dataset.up) G.upgrade(t, +b.dataset.up); else { G.sell(t); ui.selected = null; } dirty = true; };
  function panel() {
    const t = ui.selected; info.hidden = !t; if (!t) return; const D = t.def, cost = G.upgradeCost(t), arm = t.level > 3 ? D.specs[t.spec].arm : D.arms[t.level - 1];
    const up = t.level === 3 ? D.specs.map((s, i) => [i, s.arm, s.desc]) : t.level < 3 ? [[-1, 'Mejorar', D.arms[t.level]]] : [];
    info.innerHTML = `<h3>${D.name}<small>${t.level > 3 ? 'Élite' : 'Nivel ' + t.level}</small></h3><p class="arm">Arma: <b>${arm}</b></p>${up.map(([i, a, d]) => `<button class="btn primary" data-up="${i}" ${G.food < cost ? 'disabled' : ''}>${a} · ${cost}<br><small>${d}</small></button>`).join('')}<button class="btn" data-sell>Vender ${G.sellValue(t)}</button>`;
  }
  /* Misma escena cargada en las dos versiones, para medir */
  function fill() { start(); G.food = 9000; G.lives = G.maxLives = 999; let k = 0; const ks = EOA.TOWER_ORDER; for (let y = 1; y < 11 && k < 16; y += 2) for (let x = 2; x < 19 && k < 16; x += 3) { const n = ks[k % 7]; if (G.canPlace(x, y, n)) { const t = G.place(n, x, y); for (let j = 0; t && j < k % 4; j++) G.upgrade(t, 0); k++; } } G.wave = 10; G.endless = true; G.startWave(); }
  function start() { G = new EOA.Game(MAP); R.reset(); ui.build = ui.selected = null; dirty = true; }
  $('#fill').onclick = fill; $('#speed').onclick = (ev) => { speed = speed % 3 + 1; ev.target.textContent = speed + '×'; }; $('#next').onclick = () => { if (G.over) start(); else G.startWave(); dirty = true; };
  let sig = '';
  function hud() {
    const s = [G.lives, G.food, G.wave, G.active, G.queue.length, G.over, ui.build].join(); if (s === sig && !dirty) return; sig = s; dirty = false;
    $('#lives').textContent = G.lives; $('#food').textContent = G.food; $('#wave').textContent = G.endless ? G.wave : `${G.wave}/${G.map.waves}`; const b = $('#next'); b.disabled = !G.over && !G.canStart(); b.textContent = G.over ? (G.over === 'win' ? '¡Ganaste! Otra vez' : 'Reintentar') : G.canStart() ? `Oleada ${G.wave + 1}` : 'En camino…';
    for (const q of shop.children) { q.classList.toggle('on', q.dataset.tower === ui.build); q.classList.toggle('poor', G.food < EOA.TOWERS[q.dataset.tower].cost); } $('#lens').classList.toggle('faint', !!ui.build); panel();
  }
  let last = 0, acc = 0, n = 0, since = 0, cpu = 0;
  function frame(now) {
    requestAnimationFrame(frame); const dt = Math.min(0.1, (now - last) / 1000 || 0); last = now; if (busy) { since = now; n = 0; return; }
    acc += dt * speed; while (acc >= STEP) { G.update(STEP); acc -= STEP; } for (const e of G.events) R.event(e); G.events.length = 0; if (ui.selected && !G.towers.includes(ui.selected)) ui.selected = null;
    const t = performance.now(); R.step(dt * speed); if (view === '2d') { R.ambient(); draw(); } else R.draw(G, ui, { ins }); cpu += (performance.now() - t - cpu) * 0.05; hud();
    if (++n && now - since > 1000) { $('#perf').textContent = `${Math.round((n * 1000) / (now - since))} cuadros por segundo`; since = now; n = 0; }
  }
  let rt = 0; addEventListener('resize', () => { size(); clearTimeout(rt); rt = setTimeout(bake, 400); });
  start(); R.setMap(G.map); bake().then(() => { requestAnimationFrame(frame); });
})(window);
