/* Dibuja una partida: cámara, unidades, proyectiles, partículas y barras de vida. */
(function (root) {
  'use strict';
  const EOA = root.EOA, GL = EOA.GL, V = EOA.V, U = 24, PI = Math.PI;
  const C = {}, col = (h) => C[h] || (C[h] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255));
  const L = EOA.rgb, SHOT = { piedra: ['p_piedra', '#ffe2b8'], seda: ['p_seda', '#ffffff'], acido: ['p_acido', '#b8f03a'], fuego: ['p_fuego', '#ff8a2a'], aguijon: ['p_aguijon', '#ffe08a'] };
  const angLerp = (a, b, k) => { let d = ((b - a + PI) % (2 * PI)) - PI; if (d < -PI) d += 2 * PI; return a + d * k; };
  const modelOf = (t) => `ant:${t.type}:${t.level > 3 ? 4 + t.spec : t.level}`;

  /* res: resolución; dpr: tope de densidad; ms: suavizado; taps: muestras del enfoque; every: cada cuántos cuadros se rehace la sombra */
  const QUALITY = {
    alta: { res: 1, dpr: 2, ms: 4, taps: 20, shadow: 2048, pcf: 1, every: 2, dens: 1, parts: 900 },
    media: { res: 0.85, dpr: 1.25, ms: 2, taps: 10, shadow: 1024, pcf: 1, every: 2, dens: 0.5, parts: 450 },
    baja: { res: 0.7, dpr: 1, ms: 0, taps: 0, shadow: 1024, pcf: 0, every: 3, dens: 0.15, parts: 200 },
  }, LEVELS = Object.keys(QUALITY);

  class Renderer {
    constructor(canvas, over) {
      this.c = canvas; this.o2 = over; this.o = over.getContext('2d'); this.gl = new GL(canvas); this.q = 1; this.level = 'alta'; this.prof = QUALITY.alta; this.auto = true; this.avg = 16; this.seen = 0; this.cam = { zoom: 1, px: 0, pz: 0 };
      this.pa = { a: new Float32Array(11 * 1400), n: 0 }; this.reset(); this.size();
      this.calm = root.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
    reset() { this.fo = null; this.giants = new Map(); this.lux = 0; this.flick = 0; this.parts = []; this.texts = []; this.dead = []; this.drops = []; this.shake = 0; this.flash = 0; this.dt = 0; this.sig = null; this.calmK = 1; }
    /* auto: baja de nivel solo si el equipo no llega; si no, respeta lo elegido */
    setQuality(level, auto) {
      this.level = level; this.prof = QUALITY[level]; this.auto = auto; this.q = this.prof.res; this.avg = 16; this.seen = 0; this.gl.quality(this.prof); this.sig = null; if (this.world) { this.world.dens = this.prof.dens; this.world.sync([], null); } this.size();
    }
    size() {
      const w = this.c.clientWidth || root.innerWidth, h = this.c.clientHeight || root.innerHeight, d = Math.min(root.devicePixelRatio || 1, 2);
      this.w = w; this.h = h; this.dpr = d; const e = Math.min(d, this.prof.dpr) * this.q; this.c.width = Math.round(w * e); this.c.height = Math.round(h * e); this.o2.width = Math.round(w * d); this.o2.height = Math.round(h * d);
      const p = w / h < 0.85; if (this.world && this.world.portrait !== p) this.setMap(this.map, true);
    }
    setMap(map, keep) { if (this.world) this.world.dispose(); this.map = map; this.world = new EOA.World(this.gl, map, this.w / this.h < 0.85); this.world.dens = this.prof.dens; this.sig = null; this.seen = 0; if (!keep) { this.reset(); this.cam = { zoom: 1, px: 0, pz: 0 }; } }

    /* ---------- cámara ---------- */
    place(w, h, ins, port, nest, gates = []) {
      const yaw = port ? PI / 2 : 0, pitch = port ? 1.02 : 0.82, fov = 0.5, asp = w / h, dir = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
      const pts = []; for (const x of [-0.9, 20.8]) for (const z of [-0.5, 12.4]) for (const y of [0, 0.6]) pts.push([x, y, z]); pts.push([nest[0], 1.7, nest[1]]); for (const p of gates) pts.push([p[0][0] - Math.sign(p[1][0] - p[0][0]) * 2, 1.9, p[0][1]]);
      let t = [10, 0, 6], d = 30; const T = Math.tan(fov / 2), l = -1 + (2 * ins.l) / w, r = 1 - (2 * ins.r) / w, b = -1 + (2 * ins.b) / h, u = 1 - (2 * ins.t) / h;
      for (let i = 0; i < 16; i++) {
        this.gl.camera(V.add(t, V.mul(dir, d)), t, fov, asp); let a = [9, 9, -9, -9]; for (const p of pts) { const q = this.gl.project(...p); a = [Math.min(a[0], q[0]), Math.min(a[1], q[1]), Math.max(a[2], q[0]), Math.max(a[3], q[1])]; }
        const k = Math.max((a[2] - a[0]) / (r - l), (a[3] - a[1]) / (u - b)), ox = (a[0] + a[2] - l - r) / 2, oy = (a[1] + a[3] - b - u) / 2;
        t = V.add(t, V.add(V.mul(this.gl.right, ox * d * T * asp), V.mul([-Math.sin(yaw), 0, -Math.cos(yaw)], (oy * d * T) / Math.sin(pitch)))); d *= 1 + (k - 1) * 0.9;
      }
      return { t, d, dir, fov, asp };
    }
    frameCam(ins) {
      const f = this.place(this.w, this.h, ins, this.w / this.h < 0.85, this.world.nest, this.world.paths), k = this.cam, lim = (1 - k.zoom) * 11; k.px = Math.max(-lim, Math.min(lim, k.px)); k.pz = Math.max(-lim * 0.7, Math.min(lim * 0.7, k.pz)); this.fit = f;
      let t = V.add(f.t, [k.px, 0, k.pz]); if (!this.calm) t = V.add(t, [Math.sin(this.gl.time * 0.5) * 0.035, 0, Math.sin(this.gl.time * 0.37) * 0.03]); if (this.shake > 0 && !this.calm) t = V.add(t, [(Math.random() - 0.5) * this.shake * 0.5, 0, (Math.random() - 0.5) * this.shake * 0.5]);
      this.dist = f.d * k.zoom; this.gl.camera(V.add(t, V.mul(f.dir, this.dist)), t, f.fov, f.asp);
    }
    titleCam(t) { const a = Math.sin(t * 0.07) * 0.22, tall = this.w / this.h < 0.85, c = [10.6, 0.4, 6.4], d = tall ? 21 : 14.5, e = [c[0] + Math.sin(a) * d, tall ? 11 : 6.6, c[2] + Math.cos(a) * d]; this.dist = d; this.gl.camera(e, [c[0], tall ? 1.5 : 1.9, c[2] - 1], 0.62, this.w / this.h); }
    screen(x, y, z) { const p = this.gl.project(x, y, z); return [(p[0] * 0.5 + 0.5) * this.w, (0.5 - p[1] * 0.5) * this.h, p[2]]; }
    ground(px, py, y = EOA.PLATEAU) { const p = this.gl.ray((px / this.w) * 2 - 1, 1 - (py / this.h) * 2, y); return { x: p[0], z: p[2] }; }
    propAt(G, px, py) { let b = null, m = 1e9; for (const p of G.props) { const x = p.x / U, z = p.y / U, s = this.screen(x, EOA.PLATEAU + 0.35, z), k = this.screen(x + 0.6, EOA.PLATEAU + 0.35, z), d = Math.hypot(px - s[0], py - s[1]); if (d < Math.hypot(k[0] - s[0], k[1] - s[1]) && d < m) { m = d; b = p; } } return b; }
    towerAt(G, px, py) { let b = null, m = 1e9; for (const t of G.towers) { const s = this.screen(t.x / U, 0.85, t.y / U), k = this.screen(t.x / U + (this.world.portrait ? 0 : 0.5) , 0.85, t.y / U + (this.world.portrait ? 0.5 : 0)), r = Math.max(18, Math.hypot(k[0] - s[0], k[1] - s[1])), d = Math.hypot(px - s[0], (py - s[1]) * 0.8); if (d < r && d < m) { m = d; b = t; } } return b; }

    /* ---------- partículas ---------- */
    p(o) { if (this.parts.length < this.prof.parts) this.parts.push(Object.assign({ vx: 0, vy: 0, vz: 0, g: 0, s0: 0.1, s1: 0, a: 1, k: 0, add: 0, rot: Math.random() * 6 }, o, { m: o.t })); }
    burst(x, y, z, n, v, c, o = {}) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, e = Math.random(), s = v * (0.35 + Math.random() * 0.8); this.p(Object.assign({ x, y, z, vx: Math.cos(a) * s, vz: Math.sin(a) * s, vy: e * v * 1.1, g: 6, t: 0.3 + Math.random() * 0.4, c: col(c[(Math.random() * c.length) | 0]), k: 1, s0: 0.05 + Math.random() * 0.06 }, o)); } }
    smoke(x, y, z, n, c, s = 0.3, v = 0.8) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28; this.p({ x, y, z, vx: Math.cos(a) * v * Math.random(), vz: Math.sin(a) * v * Math.random(), vy: 0.3 + Math.random() * 0.6, t: 0.5 + Math.random() * 0.5, c: col(c), k: 1, s0: s * 0.5, s1: s, a: 0.6 }); } }
    ringFx(x, y, z, r, c, t = 0.35) { this.p({ x, y, z, t, c: col(c), k: 2, s0: r * 0.2, s1: r * 1.15, add: 0.6 }); }
    text(x, y, z, s, c, big) { if (this.texts.length < 40) this.texts.push({ x, y, z, s, c, t: 1, big }); }
    hy(x, z) { return this.world.height(x, z); }
    event(e) {
      if (!this.world) return; const x = e.x / U, z = e.y / U, H = EOA.PLATEAU;
      switch (e.t) {
        case 'hit': {
          const y = 0.5, c = SHOT[e.kind][1];
          if (e.kind === 'fuego') { this.p({ x, y, z, t: 0.22, c: col('#fff0b0'), s0: (e.r / U) * 0.7, s1: (e.r / U) * 1.3, add: 1 }); this.burst(x, y, z, 14, 3, ['#ffd23f', '#ff7a1e', '#e8401a'], { add: 0.7 }); this.smoke(x, 0.3, z, 6, '#5a4438', 0.42, 1.2); this.ringFx(x, 0.12, z, e.r / U, '#ffae4a'); }
          else { this.burst(x, y, z, e.r ? 12 : 5, e.r ? 2.4 : 1.6, [c, '#ffffff']); if (e.r) this.ringFx(x, 0.12, z, e.r / U, c); }
          break;
        }
        case 'bite': this.burst(x, 0.5, z, 4, 1.8, ['#ffffff', '#ffe2a8']); this.p({ x, y: 0.55, z, t: 0.14, c: [1, 1, 0.85], s0: 0.15, s1: 0.42, add: 1 }); break;
        case 'die': {
          const f = EOA.ENEMIES[e.type].fly; this.smoke(x, 0.35, z, e.boss ? 26 : 5, '#e8dcc0', e.boss ? 0.8 : 0.3, e.boss ? 2.4 : 0.8); this.burst(x, f ? 1.4 : 0.4, z, e.boss ? 40 : 6, e.boss ? 5 : 2, ['#ffd23f', '#fff0b0', '#a8d84e']);
          this.text(x, f ? 1.8 : 1, z, '+' + e.n, '#ffe27a', e.boss); if (e.boss) this.shake = 0.7; break;
        }
        case 'jump': for (let i = 0; i <= 10; i++) { const k = i / 10; this.p({ x: x + (e.tx / U - x) * k, y: 0.4 + Math.sin(k * PI) * 0.6, z: z + (e.ty / U - z) * k, t: 0.25 + k * 0.25, c: col('#a8e03a'), s0: 0.11, add: 0.6 }); } break;
        case 'line': for (let i = 0; i <= 16; i++) { const k = i / 16; this.p({ x: x + (e.tx / U - x) * k, y: 0.45, z: z + (e.ty / U - z) * k, t: 0.2 + k * 0.15, c: col('#ffd88a'), s0: 0.13, s1: 0.03, add: 1 }); } break;
        case 'exec': this.burst(x, 0.6, z, 16, 3.2, ['#ffffff', '#ffd23f', '#e8401a'], { add: 0.6 }); this.p({ x, y: 0.6, z, t: 0.2, c: [1, 0.95, 0.7], s0: 0.2, s1: 0.9, add: 1 }); break;
        case 'touch': {
          const p = this.world.props.find((q) => Math.abs(q.x - x) < 0.1 && Math.abs(q.z - z) < 0.1), hx = e.hx / U, hz = e.hy / U, r = e.r / U; if (p) p.shake = 0.6; this.smoke(x, H, z, 8, '#d8c49a', 0.3, 1.2);
          if (e.fx === 'rama') { this.burst(x, H + 0.9, z, 18, 2, ['#6a9a3a', '#c8862e', '#8a5a30']); this.smoke(hx, 0.1, hz, 10, '#c9a274', 0.35, 1.4); this.shake = 0.15; }
          if (e.fx === 'migas') this.burst(hx, 1.2, hz, 26, 2, ['#f0c878', '#d89a4a', '#fff0c8']);
          if (e.fx === 'jugo') { const c = this.world.th.wood ? ['#ffb030', '#ffd070', '#c87010'] : ['#e8303a', '#ff6a6a', '#b81824']; this.burst(x, H + 0.4, z, 24, 3.4, c); this.burst(hx, 0.3, hz, 20, 2.6, c); this.ringFx(hx, 0.12, hz, r, c[1], 0.5); }
          if (e.fx === 'esporas') { this.smoke(x, H + 0.6, z, 14, '#b8e04a', 0.4, 1.4); this.ringFx(hx, 0.12, hz, r, '#b8e04a', 0.6); }
          break;
        }
        case 'crumble': this.smoke(x, 0.2, z, 10, '#c9b08a', 0.36, 1.4); this.burst(x, 0.3, z, 16, 2.6, e.wood ? ['#8a5a30', '#c08a4c', '#5e3a20'] : ['#a8a49a', '#7c7870', '#d0ccc0']); break;
        case 'gold': this.text(x, 1.7, z, '+' + e.n, '#d2f58a'); break;
        case 'leak': this.shake = 0.5; this.flash = 0.35; break;
        case 'build': case 'sell': this.smoke(x, H, z, 12, '#c9a274', 0.36, 1.5); this.burst(x, H, z, 8, 2, ['#8a5a34', '#c9a274']); break;
        case 'upgrade': if (e.level > 5) { this.ringFx(x, H + 0.1, z, 1.7, '#ffb52e', 0.8); this.burst(x, H + 0.6, z, 34, 4, ['#ffd23f', '#fff0b0', '#ff9a2e'], { add: 0.8 }); this.text(x, 2, z, 'Maestra', '#ffe27a', true); } this.ringFx(x, H + 0.05, z, 0.95, '#ffe27a', 0.5); for (let i = 0; i < 22; i++) { const a = i * 0.8; this.p({ x: x + Math.cos(a) * 0.5, y: H, z: z + Math.sin(a) * 0.5, vy: 1.4 + Math.random() * 1.6, t: 0.6 + Math.random() * 0.4, c: col(i & 1 ? '#ffe27a' : '#ffffff'), s0: 0.13, add: 1 }); } break;
        case 'disable': { const a = [x, 0.7, z], b = [e.tx / U, H + 0.6, e.ty / U]; for (let i = 0; i <= 26; i++) { const p = V.lerp(a, b, i / 26); this.p({ x: p[0], y: p[1], z: p[2], t: 0.3 + i * 0.008, c: col(e.web ? '#ffffff' : '#f0607a'), k: 1, s0: 0.09, s1: 0.05 }); } break; }
        case 'drop': this.drops.push({ x, z, r: e.r / U, t: 0.32 }); break;
        case 'abre': this.shake = 0.35; this.smoke(x, 0.3, z, 16, '#8a684c', 0.5, 1.8); this.burst(x, 0.4, z, 30, 3.6, ['#6e4e38', '#8a664c', '#4c3426']); break;
        case 'parpadeo': this.flick = 1.2; break;
        case 'golpe': this.shake = 0.45; this.smoke(x, 0.2, z, 18, '#c9b08a', 0.42, 1.9); this.burst(x, 0.3, z, 22, 3.4, ['#8a6a48', '#c9b08a', '#5e4632']); this.ringFx(x, 0.12, z, 1.7, '#ffe2b0', 0.45); break;
        case 'carga': this.text(x, 1.2, z, '¡Va a rociar!', '#ffb060', true); break;
        case 'rocia': { const a = [x, 0.45, z], b = [e.tx / U, H + 0.45, e.ty / U]; for (let i = 0; i < 60; i++) { const k = Math.random(), w = k * 0.75, p = V.lerp(a, b, k); this.p({ x: p[0] + (Math.random() - 0.5) * w, y: p[1] + Math.sin(k * PI) * 0.35 + (Math.random() - 0.5) * w * 0.5, z: p[2] + (Math.random() - 0.5) * w, vx: (b[0] - a[0]) * 0.4, vy: 0.5, vz: (b[2] - a[2]) * 0.4, t: 0.35 + k * 0.5, c: col(i % 3 ? '#ffd27a' : '#fff2d0'), s0: 0.12, s1: 0.3, k: 1, a: 0.75, add: 0.35 }); } this.smoke(b[0], b[1], b[2], 12, '#f0dcb0', 0.4, 1.3); this.shake = Math.max(this.shake, 0.15); break; }
        case 'estalla': this.burst(x, 0.4, z, 34, 3.6, ['#ffb84a', '#ffe6a0', '#c8622a']); this.ringFx(x, 0.12, z, e.r / U, '#ffc060', 0.4); this.smoke(x, 0.4, z, 9, '#f0dcb0', 0.35, 1.3); break;
        case 'forraje': { const n = this.world.nest; this.text(n[0], 1.5, n[1], '+' + e.n, '#d2f58a'); break; }
        case 'bolarota': this.burst(x, 0.4, z, 30, 3.4, ['#8a6238', '#5a3a20', '#d8b468']); this.smoke(x, 0.3, z, 9, '#8a6a48', 0.32, 1.4); break;
        case 'atrapa': this.burst(e.tx / U, H + 0.6, e.ty / U, 16, 2.6, ['#d8e88a', '#ffffff']); this.text(x, 1.6, z, '¡La atrapa!', '#ff9a7a', true); this.shake = Math.max(this.shake, 0.18); break;
        case 'libera': if (e.free) { this.text(x, 1.5, z, '¡Libre!', '#b8f08a', true); this.burst(x, 0.7, z, 18, 3, ['#ffe27a', '#d8e88a']); } break;
        case 'suelta': this.text(x, 1.5, z, '¡Lo suelta!', '#ffe27a', true); this.burst(x, 0.5, z, 30, 4, ['#ffd23f', '#fff0b0', '#d8788a']); this.shake = 0.3; break;
        case 'enrage': this.smoke(x, 0.5, z, 14, '#d84a3a', 0.4, 1.8); this.text(x, 1.4, z, '¡!', '#ff6a5a', true); break;
      }
    }
    step(dt) {
      this.dt = dt; this.gl.time += dt;
      for (const p of this.parts) { p.t -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vy -= p.g * dt; if (p.g && p.y < 0.05) { p.y = 0.05; p.vy *= -0.3; } }
      this.parts = this.parts.filter((p) => p.t > 0); for (const p of this.texts) { p.t -= dt * 1.1; p.y += dt * 0.7; } this.texts = this.texts.filter((p) => p.t > 0);
      for (const d of this.dead) d.t -= dt; this.dead = this.dead.filter((d) => d.t > 0);
      for (const d of this.drops) { d.t -= dt; if (d.t <= 0) { this.burst(d.x, 0.4, d.z, 46, 5, ['#a8e4ff', '#4fb4e8', '#ffffff']); this.ringFx(d.x, 0.14, d.z, d.r, '#bfeaff', 0.5); this.ringFx(d.x, 0.6, d.z, d.r * 0.7, '#ffffff', 0.4); this.shake = 0.35; } } this.drops = this.drops.filter((d) => d.t > 0);
      if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 1.4); if (this.flash > 0) this.flash -= dt;
    }

    /* ---------- unidades ---------- */
    at(path, d, off) { const a = EOA.posAt(path, Math.max(0, d - 8)), b = EOA.posAt(path, Math.min(path.len, d + 8)); let dx = b.x - a.x, dy = b.y - a.y; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l; return { x: ((a.x + b.x) / 2 - dy * off) / U, z: ((a.y + b.y) / 2 + dx * off) / U, yaw: Math.atan2(-dy, dx) }; }
    tower(G, t) {
      const gl = this.gl, x = t.x / U, z = t.y / U, H = EOA.PLATEAU, lv = Math.min(t.level, 4);
      if (t.aim) t.want = Math.atan2(-(t.aim[1] - t.y), t.aim[0] - t.x);
      else if (t.want === undefined) { let m = 1e9; for (const P of G.paths) for (let d = 0; d < P.len; d += 8) { const p = EOA.posAt(P, d), q = Math.hypot(p.x - t.x, p.y - t.y); if (q < m) { m = q; t.want = Math.atan2(-(p.y - t.y), p.x - t.x); } } t.yaw = t.want; if (t.type === 'pastora') t.yaw = t.want = this.world.portrait ? 0 : -1.2; }
      t.yaw = angLerp(t.yaw === undefined ? t.want : t.yaw, t.want, Math.min(1, this.dt * 12));
      if (t.lv !== t.level) { t.lv = t.level; t.pop = 0.35; } if (t.pop > 0) t.pop -= this.dt;
      // Presa de una mantis: viaja a sus garras y vuelve a su sitio al soltarla
      if (t.held && t.held.alive && t.held.rx !== undefined) t.grabPos = t.held; t.lift = Math.max(0, Math.min(1, (t.lift || 0) + (t.held ? 5 : -4) * this.dt)); if (t.lift > 0 && t.grabPos) { this.captive(t, lv); return; }
      const pop = t.pop > 0 ? 1 + Math.sin((t.pop / 0.35) * PI) * 0.18 : 1, k = Math.max(0, t.anim / 0.18), atk = Math.sin(k * PI), off = t.off > 0, fw = t.s.melee ? atk * 0.26 : -atk * 0.05;
      gl.add(`base:${t.type}:${lv}`, x, H - 0.02, z, pop * EOA.STAND, { yaw: 0.35 }); if (t.level > 4) gl.add(`rango:${t.type}:${t.level}`, x, H - 0.02, z, pop * EOA.STAND, { yaw: 0.35 });
      gl.add(modelOf(t), x + Math.cos(t.yaw) * fw, H + EOA.BASE_Y[lv] * EOA.STAND * (t.type === 'pastora' ? 0.6 : 1), z - Math.sin(t.yaw) * fw, EOA.ANT * pop * (lv === 4 ? 1.14 + (t.level - 4) * 0.04 : 0.94 + lv * 0.04), { yaw: t.yaw, atk: off ? 0 : atk, walk: 1.6, sy: 1 + Math.sin(gl.time * 3 + t.id) * 0.018 - atk * 0.05, tint: off ? (t.burnt > G.time ? [0.95, 0.5, 0.12, 0.5] : [0.75, 0.75, 0.8, 0.55]) : null });
      if (t.level > 5 && !off && Math.random() < this.dt * 3) { const a = Math.random() * 6.28; this.p({ x: x + Math.cos(a) * 0.45, y: H + 0.2, z: z + Math.sin(a) * 0.45, vy: 0.9, t: 1, c: col('#ffc84a'), s0: 0.08, add: 1 }); }
      const burnt = off && t.burnt > G.time;
      if (burnt && Math.random() < this.dt * 16) this.p({ x: x + (Math.random() - 0.5) * 0.6, y: H + 0.4, z: z + (Math.random() - 0.5) * 0.6, vy: 0.9, t: 0.9, c: col('#f4e4c0'), s0: 0.12, s1: 0.32, k: 3, a: 0.5 });
      if (off && !burnt) gl.add('capullo', x, H + EOA.BASE_Y[lv] * EOA.STAND, z, 0.78, {});
      if (G.rage > 0 && Math.random() < this.dt * 9) this.p({ x: x + (Math.random() - 0.5) * 0.7, y: H + 0.3, z: z + (Math.random() - 0.5) * 0.7, vy: 1.2, t: 0.8, c: col('#ff8ad0'), s0: 0.14, add: 0.8 });
      if (t.type === 'fuego' && Math.random() < this.dt * 5) this.p({ x: x + Math.cos(t.yaw) * 0.5, y: H + 0.85, z: z - Math.sin(t.yaw) * 0.38, vy: 0.9, t: 0.6, c: col('#ff9a3a'), s0: 0.07, add: 1 });
    }
    captive(t, lv) {
      const e = t.grabPos, k = t.lift * t.lift * (3 - 2 * t.lift), x = t.x / U, z = t.y / U, H = EOA.PLATEAU, y0 = H + EOA.BASE_Y[lv] * EOA.STAND, cx = Math.cos(e.yaw || 0), cz = -Math.sin(e.yaw || 0), gx = e.rx + cx * 0.62, gy = e.ry + 0.62, gz = e.rz + cz * 0.62, w = Math.sin(this.gl.time * 26) * 0.16 * k;
      this.gl.add(`base:${t.type}:${lv}`, x, H - 0.02, z, EOA.STAND, { yaw: 0.35 }); if (t.level > 4) this.gl.add(`rango:${t.type}:${t.level}`, x, H - 0.02, z, EOA.STAND, { yaw: 0.35 });
      this.gl.add(modelOf(t), x + (gx - x) * k, y0 + (gy - y0) * k + Math.sin(k * PI) * 0.7, z + (gz - z) * k, EOA.ANT * (1 - k * 0.2), { yaw: (e.yaw || 0) + PI / 2 + w, pitch: w + k * 0.3, walk: this.gl.time * 20, tint: [1, 0.45, 0.3, 0.12 * k] });
    }
    /* Quien va por un túnel no se ve: lo delata el serrín que cae del techo */
    under(e) { e.rx = undefined; e.walk = (e.walk || 0) + this.dt * 7; if (Math.random() < this.dt * 5) this.p({ x: e.x / U + (Math.random() - 0.5) * 0.4, y: EOA.PLATEAU + 0.62, z: e.y / U + (Math.random() - 0.5) * 0.4, vy: 0.7, g: 1.6, t: 0.6, c: col(e.def.burrow ? '#c8e07a' : '#e8c890'), s0: 0.1, s1: 0.05, k: 1, a: 0.9 }); }
    enemy(e, G) {
      if (e.def.giant) return;
      if (e.safe) { this.under(e); return; }
      const D = e.def, p = this.at(e.path, e.d, e.off), [s0] = EOA.BODY[e.type], y0 = this.hy(p.x, p.z) + 0.01; let y = D.fly ? 1.35 + Math.sin(e.t * 4) * 0.09 : y0, pitch = 0; if (D.decoy) y += Math.max(0, 1 - e.t * 2.2) ** 2 * 5;
      if (e.leap > 0) { const k = e.leap / D.leap.t; y += Math.sin(k * PI) * (D.boss ? 0.95 : 0.6); pitch = Math.cos(k * PI) * -0.5; }
      const face = e.wind > 0 ? Math.atan2(-(e.aim.y / U - p.z), e.aim.x / U - p.x) + PI : e.grip ? Math.atan2(-(e.grip.t.y / U - p.z), e.grip.t.x / U - p.x) : p.yaw; e.yaw = e.yaw === undefined ? face : angLerp(e.yaw, face, Math.min(1, this.dt * 10)); const k = e.stun > 0 || e.held > 0 || e.grip || e.wind > 0 ? 0 : e.slowT > 0 ? e.slowF : 1; e.walk = (e.walk || 0) + this.dt * k * (D.boss ? 5 : 7 + D.speed * 0.16) * (e.angry ? 1.8 : 1);
      const grow = Math.min(1, 0.25 + (e.d / 14) * 0.75), s = s0 * (e.path.segs.length === 1 && !D.fly ? 1 : grow); Object.assign(e, { rx: p.x, ry: y, rz: p.z });
      if (D.stealth) { e.cam = (e.cam === undefined ? 1 : e.cam) + ((G.camo(e) ? 1 : 0) - (e.cam === undefined ? 1 : e.cam)) * Math.min(1, this.dt * 6); if (e.cam > 0.6 && Math.random() < this.dt * 2.5) this.p({ x: p.x + (Math.random() - 0.5) * 0.7, y: y + 0.3 + Math.random() * 0.7, z: p.z, vy: 0.15, t: 0.8, c: col('#dfe8a0'), s0: 0.05, k: 1, a: 0.7 }); }
      const tint = e.cam > 0.03 && !(e.flash > 0) ? [...this.world.floor, 0.8 * e.cam] : e.flash > 0 ? [1.3, 1.1, 0.8, D.boss ? 0.13 : 0.38] : e.poison ? [0.3, 0.75, 0.04, 0.32] : e.burn ? [1, 0.25, 0.02, 0.35] : e.slowT > 0 ? [0.7, 0.85, 1, 0.2] : e.angry ? [0.9, 0.12, 0.04, 0.2] : null;
      if (D.ball) {
        e.turn = (e.turn === undefined ? 1 : e.turn) + ((e.ball ? 1 : 0) - (e.turn === undefined ? 1 : e.turn)) * Math.min(1, this.dt * 7); pitch = -0.32 * e.turn; y += 0.1 * e.turn;
        if (e.ball) { const B = e.ball, q = B.hp / B.max, r = (0.36 + 0.12 * q) * grow, bx = B.x / U, bz = B.y / U; if (B.flash > 0) B.flash -= this.dt; Object.assign(B, { rx: bx, ry: this.hy(bx, bz) + r * 2, rz: bz }); this.gl.add('bola', bx, this.hy(bx, bz) + r, bz, r, { yaw: p.yaw, pitch: -e.d / U / r, tint: B.flash > 0 ? [1.3, 1.1, 0.8, 0.3] : null }); if (k && Math.random() < this.dt * 5) this.smoke(bx, 0.1, bz, 1, '#a08560', 0.14, 0.3); }
      }
      this.gl.add(e.type, p.x, y, p.z, s, { yaw: e.yaw + (e.turn || 0) * PI, pitch, walk: e.walk, tint, atk: D.spray ? (e.wind > 0 ? Math.min(1, (D.spray.wind - e.wind) * 4) : Math.max(0, 1 - (D.spray.cd - e.sprayCd) * 3)) : e.grip ? Math.min(1, (D.grab.t - e.grip.k) * 7) : e.disCd > (D.disable ? D.disable.cd - 0.4 : 99) ? 1 : 0, sy: D.boss ? 1 + Math.sin(e.t * 3) * 0.02 : 1 });
      if (e.poison && Math.random() < this.dt * 7) this.p({ x: p.x, y: y + 0.4, z: p.z, vy: 0.7, t: 0.6, c: col('#b8f03a'), s0: 0.1, k: 1, a: 0.8 });
      if (e.burn && Math.random() < this.dt * 14) this.p({ x: p.x + (Math.random() - 0.5) * 0.3, y: y + 0.3, z: p.z, vy: 1.3, t: 0.45, c: col('#ff8a2a'), s0: 0.2, add: 1 });
      if (e.slowT > 0 && Math.random() < this.dt * 4) this.p({ x: p.x, y: y0 + 0.08, z: p.z, t: 0.5, c: [1, 1, 1], s0: 0.24, s1: 0.3, k: 2, a: 0.6 });
    }
    /* Gigantes: la cabeza asoma por el borde y la lengua, o el pico, llega hasta el punto que ataca */
    giant(G) {
      const gl = this.gl, dt = this.dt || 0, w = this.world;
      for (const e of G.enemies) if (e.def.giant && !this.giants.has(e.id)) this.giants.set(e.id, { e, k: 0, l: 0, at: null });
      // Los ojos del gato vigilan desde el fondo mientras no ataca
      for (const [, v] of this.giants) if (v.e.type === 'gato' && v.e.alive) { v.o = (v.o || 0) + ((v.e.st === 'lejos' ? 1 : 0) - (v.o || 0)) * Math.min(1, dt * 4); const b = Math.abs(Math.sin(gl.time * 0.9)) < 0.05 ? 0.08 : 1, ex = 13.4; if (v.o > 0.02) gl.add('gatoC', ex, 1.35 - (1 - v.o) * 5, -1.9, 0.9, { em: 0.16, yaw: -PI / 2 + Math.sin(gl.time * 0.5) * 0.06 }); if (v.o > 0.6) gl.add('ojosG', ex, 1.35, -1.8, 0.9, { yaw: -PI / 2, sy: b, em: 0.4 }); }
      for (const [id, v] of this.giants) {
        const e = v.e, warn = e.alive && e.st === 'avisa', out = e.alive && !e.hidden, to = out ? 1 : warn ? (e.type === 'lagartija' ? 0.22 : 0.55) : 0, x = e.x / U, z = e.y / U;
        if (warn && v.st !== 'avisa') { v.at = null; } v.st = e.alive ? e.st : 'fin';
        if (warn || out) v.tip = [x, z]; v.k += (to - v.k) * Math.min(1, dt * (out ? 13 : 3.2)); v.l += ((out ? 1 : 0) - v.l) * Math.min(1, dt * (out ? 15 : 7));
        if (!e.alive && v.k < 0.02) { this.giants.delete(id); continue; }
        if (!v.tip || v.k < 0.015) continue;
        const [tx, tz] = v.tip, t = gl.time, hurt = out && e.flash > 0, tint = hurt ? [1.3, 1.1, 0.8, 0.16] : out && e.poison ? [0.3, 0.75, 0.04, 0.2] : null, wob = Math.sin(t * 2.1) * 0.05, gy = Math.max(0.05, this.hy(tx, tz));
        const bead = (px, py, pz, s, o) => gl.add('lengua', px, py, pz, s, Object.assign({ tint }, o));
        if (e.type === 'sapo') {
          if (!v.at) { const hx = tx < 10 ? Math.max(2.6, Math.min(6.4, tx)) : Math.max(13.6, Math.min(17.4, tx)); v.at = { x: hx, yaw: Math.atan2(-(tz - 0.1), tx - hx) * 0.6 - (PI / 2) * 0.4 }; }
          const q = v.at, back = (1 - v.k) * 7.5, cx = Math.cos(q.yaw), sz = -Math.sin(q.yaw), mx = q.x - cx * back, mz = 0.1 - sz * back, y = -0.1 + Math.min(0.9, this.hy(mx, mz)) - (1 - v.k) * 1.2; gl.add('sapoG', mx, y + wob, mz, 0.8, { yaw: q.yaw, tint, atk: v.l });
          if (v.l > 0.03) { const ex = mx + (tx - mx) * v.l, ez = mz + (tz - mz) * v.l, n = Math.max(6, Math.ceil(Math.hypot(ex - mx, ez - mz) / 0.17)); for (let i = 0; i <= n; i++) { const u = i / n, end = u > 0.93; bead(mx + (ex - mx) * u + Math.sin(u * 9 + t * 7) * 0.05, y + 0.8 + (gy + 0.18 - y - 0.8) * u + Math.sin(u * PI) * 0.55, mz + (ez - mz) * u, end ? 0.85 : 0.46 - u * 0.08, end ? { sy: 0.6 } : {}); } }
        } else if (e.type === 'gato') {
          const up = 1 - v.k, tap = out ? Math.max(0, Math.sin(t * 3.4)) * 0.16 : 0; gl.add('gatoG', tx, gy + up * 11 + tap, tz - up * 6, 1, { yaw: -PI / 2 + Math.sin(t * 1.1) * 0.05, tint });
        } else if (e.type === 'pajaro') {
          const up = 1 - v.k, peck = out ? Math.max(0, Math.sin(t * 5)) * 0.12 : 0; gl.add('pajaroG', tx, gy + up * 13 + peck, tz - up * 7, 1, { yaw: -PI / 2 + Math.sin(t * 1.3) * 0.06, pitch: out ? Math.sin(t * 5) * 0.02 : 0, tint });
        } else if (e.type === 'lagartija') {
          // Entra por el borde más cercano y estira el cuerpo hasta el punto que muerde
          if (!v.at) { const o = [[tx + 2.5, -2.5, tz], [22.5 - tx, 22.5, tz], [tz + 3.5, tx, -3.5]].map((o) => { const n = this.at(e.path, e.path.len, 0), u = Math.max(0, Math.min(1, ((n.x - tx) * (o[1] - tx) + (n.z - tz) * (o[2] - tz)) / (o[0] * o[0]))); if (Math.hypot(tx + (o[1] - tx) * u - n.x, tz + (o[2] - tz) * u - n.z) < 2.4) o[3] = 9; return o; }).sort((a, b) => a[0] + (a[3] || 0) - b[0] - (b[3] || 0))[0]; v.at = { x: o[1], z: o[2], L: o[0], yaw: Math.atan2(-(tz - o[2]), tx - o[1]) }; }
          const q = v.at, cx = Math.cos(q.yaw), cz = -Math.sin(q.yaw), back = (1 - v.k) * (q.L + 4), hx = tx - cx * back, hz = tz - cz * back, hy = Math.max(gy, v.k > 0.9 ? gy : 0.62), end = q.L + 7 - back;
          gl.add('lagartijaG', hx, hy + wob, hz, 1, { yaw: q.yaw + Math.sin(t * 2.4) * 0.05, tint, atk: out ? 0.35 + 0.65 * Math.abs(Math.sin(t * 4)) : 0 });
          const up = (s) => 0.78 + Math.min(1.15, (s - 2.2) * 0.42), side = (s) => Math.sin(s * 0.75 - t * 1.6) * 0.3 * Math.min(1, (s - 2.2) / 3);
          for (let s = 2.4; s < end; s += 0.55) { const o = side(s); gl.add('lagartijaS', hx - cx * s - cz * o, hy + up(s) + wob, hz - cz * s + cx * o, 0.66 + Math.min(0.5, (s - 2.4) * 0.11), { yaw: q.yaw - Math.cos(s * 0.75 - t * 1.6) * 0.2, tint }); }
          for (const s of [5, 11]) if (s < end) for (const m of [-1, 1]) { const x = hx - cx * s, z = hz - cz * s; gl.add('lagartijaP', x, Math.max(0.1, Math.min(1.2, this.hy(x, z))), z, 1, { yaw: q.yaw + m * Math.sin(back * 1.6) * 0.3, sz: m, tint }); }
        } else {
          const D0 = Math.max(30, Math.min(72, e.d - 16)), p = this.at(e.path, D0, 0), back = (1 - v.k) * 6, mx = p.x - Math.cos(p.yaw) * back, mz = p.z + Math.sin(p.yaw) * back; gl.add('osoG', mx, 0.12 + wob * 0.6 + (1 - v.k) * 0.8, mz, 1, { yaw: p.yaw + Math.sin(t * 0.9) * 0.05, tint });
          const to = D0 + (e.d - D0) * v.l; if (v.l > 0.02) for (let d = D0 - 2; d <= to; d += 4.2) { const q = this.at(e.path, d, Math.sin(d * 0.09 + t * 3) * 3.2 * Math.min(1, (d - D0 + 2) / 40)), end = to - d < 9; bead(q.x, Math.max(0.05, this.hy(q.x, q.z)) + 0.14 + Math.max(0, 0.25 - (d - D0 + 2) * 0.01), q.z, end ? 0.46 : 0.31); }
        }
        if (!dt) continue;
        // Aviso en el suelo: la sombra del pico crece; un aro marca dónde pegar
        if (warn) { const g = 1 - e.k / e.def.giant.warn; if (e.type === 'pajaro' || e.type === 'gato') this.p({ x: tx, y: gy + 0.06, z: tz, t: 0.001, c: [0.04, 0.03, 0.05], k: 3, s0: 0.6 + g * 1.9, s1: 0.6 + g * 1.9, a: 0.35 + g * 0.35 }); this.p({ x: tx, y: gy + 0.09, z: tz, t: 0.001, c: col('#ff5a3a'), k: 2, s0: 1.5 - g * 0.6, s1: 1.5, a: 0.55 + 0.45 * Math.sin(t * 16), add: 0.5 }); }
        if (out) { const r = 0.85 + Math.sin(t * 6) * 0.08; this.p({ x: tx, y: gy + 0.09, z: tz, t: 0.001, c: col('#ffd84a'), k: 2, s0: r, s1: r, a: 0.9, add: 0.6 }); if (e.poison && Math.random() < dt * 9) this.p({ x: tx, y: 0.5, z: tz, vy: 0.7, t: 0.6, c: col('#b8f03a'), s0: 0.12, k: 1, a: 0.8 }); if (e.burn && Math.random() < dt * 16) this.p({ x: tx + (Math.random() - 0.5) * 0.4, y: 0.4, z: tz, vy: 1.3, t: 0.45, c: col('#ff8a2a'), s0: 0.24, add: 1 }); if (e.stun > 0 && Math.random() < dt * 10) this.p({ x: tx, y: 0.8, z: tz, vx: Math.random() - 0.5, vy: 0.6, t: 0.5, c: col('#ffe27a'), s0: 0.1, add: 1 }); }
      }
    }
    shot(q) {
      const x = q.x / U, z = q.y / U; if (!q.v) q.v = { x, z, h: EOA.PLATEAU + 0.65, l: Math.hypot(q.tx - q.x, q.ty - q.y) / U };
      const tx = q.tx / U, tz = q.ty / U, r = Math.hypot(tx - x, tz - z), k = Math.min(1, Math.hypot(x - q.v.x, z - q.v.z) / Math.max(0.1, r + Math.hypot(x - q.v.x, z - q.v.z))), th = q.e.def.fly ? 1.55 : 0.4, arc = q.kind === 'aguijon' ? 0 : q.kind === 'fuego' ? 1.5 : 0.35, y = q.v.h + (th - q.v.h) * k + Math.sin(k * PI) * arc * Math.min(1, q.v.l / 2), py = q.v.y === undefined ? y : q.v.y, st = Math.hypot(x - (q.v.lx === undefined ? x - 0.01 : q.v.lx), z - (q.v.lz === undefined ? z : q.v.lz)) || 0.05; Object.assign(q.v, { y, lx: x, lz: z });
      const [m, c] = SHOT[q.kind], fl = q.e.def.fly ? k * 0.33 : 0; this.gl.add(q.kind === 'piedra' && q.src.level < 3 ? 'p_guija' : m, x, y, z + fl, q.src.level > 3 ? 0.95 + (q.src.level - 4) * 0.12 : 0.78, { yaw: Math.atan2(-(tz - z), tx - x), pitch: Math.atan2(y - py, st), em: 0.12 });
      if (this.dt) this.p({ x, y, z: z + fl, t: q.kind === 'fuego' ? 0.35 : 0.16, c: col(c), s0: q.kind === 'fuego' ? 0.26 : 0.1, a: 0.7, add: q.kind === 'seda' ? 0.2 : 0.8 });
    }
    foragers(G) {
      // Las mismas obreras que cuenta el juego: salen, cargan y dejan su comida al volver
      const S = EOA.FORAGE; if (G.forage) this.fo = { t: G.forage.t }; else if (this.fo) this.fo.t += this.dt; if (!this.fo) return;
      this.calmK += ((G.forage ? 1 : 0) - this.calmK) * Math.min(1, this.dt * 1.6); if (this.calmK < 0.05) return;
      for (let i = 0; i < S.n; i++) { const u = ((this.fo.t - i * S.every) / S.trip) * 2; if (u <= 0 || u >= 2) continue; const O = G.openPaths(), P = O[i % O.length], back = u > 1, p = this.at(P, P.len - 26 - (back ? 2 - u : u) * 150 * this.calmK, back ? 4 : -4); this.gl.add(back ? 'forrajera' : 'mini', p.x, this.hy(p.x, p.z), p.z, 0.4, { yaw: p.yaw + (back ? 0 : PI), walk: this.gl.time * 13 + i }); }
    }

    draw(G, ui, view) {
      const gl = this.gl, w = this.world, kind = ui.build || (ui.move && ui.move.type), sig = G.towers.map((t) => [t.id, t.tx, t.ty].join('.')).join() + kind + !!ui.move; if (sig !== this.sig) { this.sig = sig; w.sync(G.towers, G, kind, ui.move); }
      if (view.title) this.titleCam(gl.time); else this.frameCam(view.ins);
      for (const d of w.decks) {
        if (!d.broken && G.enemies.some((e) => e.def.boss && !e.hidden && Math.hypot(e.x / U - d.x, e.y / U - d.z) < 1.5)) { d.broken = true; this.burst(d.x, EOA.PLATEAU + 0.2, d.z, 26, 3.4, ['#8a5a30', '#c08a4c', '#5e3a20']); this.shake = Math.max(this.shake || 0, 0.2); }
        if (!d.broken) gl.add(d.name, d.x, EOA.PLATEAU, d.z, 1, { yaw: d.yaw });
      }
      gl.add(w.th.soil ? 'camara' : 'nido', w.nest[0], EOA.PLATEAU - 0.04, w.nest[1], 0.9, { yaw: w.portrait ? 0 : -PI / 2, tint: this.flash > 0 ? [1, 0.1, 0.05, 0.45] : null });
      this.scenery(G, ui);
      // Entradas todavía tapiadas: tiemblan cuando los invasores excavan al otro lado
      if (G.map.abre && !view.title) G.map.abre.forEach((n, i) => { if (n <= Math.max(1, G.wave)) return; const p = this.at(G.paths[i], 40, 0), dig = n === G.wave + 1, q = dig ? Math.sin(gl.time * 34) * 0.012 : 0; gl.add('derrumbe', p.x + q, 0, p.z, 1.25, { yaw: p.yaw }); if (dig && Math.random() < (this.dt || 0) * 7) this.p({ x: p.x, y: 0.7, z: p.z + (Math.random() - 0.5), vy: 0.5, g: 1.6, t: 0.7, c: col('#b08a64'), s0: 0.09, s1: 0.04, k: 1, a: 0.9 }); });
      for (const t of G.towers) this.tower(G, t); for (const e of G.enemies) this.enemy(e, G); this.giant(G); for (const q of G.shots) this.shot(q);
      for (const a of G.swarm) if (a.x !== undefined) { const p = this.at(a.path, Math.max(0, a.d), a.off); gl.add('enjambre', p.x, this.hy(p.x, p.z), p.z, 0.42, { yaw: p.yaw + PI, walk: a.t * 17, atk: a.cd > 0.2 ? 1 : 0 }); }
      this.foragers(G); for (const d of this.drops) gl.add('gota', d.x, d.t * 26, d.z, 1.5, {});
      const rings = [], sel = ui.selected; let hover = null;
      if (sel) rings.push({ x: sel.x / U, z: sel.y / U, r: sel.s.range / U, a: 1, c: sel.s.rate ? [1, 0.95, 0.7] : [0.7, 1, 0.5] });
      if (sel && ui.ring) rings.push({ x: sel.x / U, z: sel.y / U, r: ui.ring / U, a: 1, c: [0.55, 1, 0.4] });
      if (ui.build && ui.tile) { const [x, y] = ui.tile, d = EOA.TOWERS[ui.build]; if (x >= 0 && y >= 0 && x < 20 && y < 12) { const ok = G.canPlace(x, y, ui.build) && G.food >= d.cost && !G.atMax(ui.build); hover = [x + 0.5, y + 0.5, ok ? 1 : 0, 1]; rings.push({ x: x + 0.5, z: y + 0.5, r: d.range / U, a: 0.9, c: ok ? [0.85, 1, 0.5] : [1, 0.35, 0.25] }); if (ok) { const p = { x: (x + 0.5) * U, y: (y + 0.5) * U }; let b = 1e9, yaw = 0; for (const P of G.paths) for (let s = 0; s < P.len; s += 10) { if (G.under(P, s)) continue; const q = EOA.posAt(P, s), m = Math.hypot(q.x - p.x, q.y - p.y); if (m < b) { b = m; yaw = Math.atan2(-(q.y - p.y), q.x - p.x); } } this.demo(ui.build, x + 0.5, y + 0.5, yaw, Math.sqrt(b * b) / U); } } }
      if (ui.move && ui.tile) {
        const [x, y] = ui.tile, t = ui.move, ok = G.canGo(t, x, y); if (x >= 0 && y >= 0 && x < 20 && y < 12) { hover = [x + 0.5, y + 0.5, ok ? 1 : 0, 1]; rings.push({ x: x + 0.5, z: y + 0.5, r: t.s.range / U, a: 0.9, c: ok ? [0.85, 1, 0.5] : [1, 0.35, 0.25] }); }
        if (ok) { const o = { yaw: t.yaw || 0, tint: [1, 1, 0.8, 0.2] }, l = Math.min(t.level, 4); gl.add(`base:${t.type}:${l}`, x + 0.5, EOA.PLATEAU - 0.02, y + 0.5, EOA.STAND, { yaw: 0.35, tint: o.tint }); gl.add(modelOf(t), x + 0.5, EOA.PLATEAU + EOA.BASE_Y[l] * EOA.STAND, y + 0.5, EOA.ANT, o); if (t.level > 4) gl.add(`rango:${t.type}:${t.level}`, x + 0.5, EOA.PLATEAU - 0.02, y + 0.5, EOA.STAND, { yaw: 0.35, tint: o.tint }); }
      }
      if (ui.prop && ui.prop.ready && !ui.aim && !kind) { const h = ui.prop.hit; rings.push({ x: h.x / U, z: h.y / U, r: Math.max(0.6, ui.prop.def.r / U), a: 1, c: [1, 0.8, 0.35] }); }
      if (ui.aim && ui.hover) rings.push({ x: ui.hover.x / U, z: ui.hover.y / U, r: EOA.POWERS.rocio.r / U, a: 1, c: [0.45, 0.85, 1] });
      this.ambient(); this.pack();
      // Respiración y sombra de quien mira; al acercarse, el foco se estrecha
      const f = this.dist, br = this.calm ? 0 : Math.sin(gl.time * 0.8) * 0.12 + Math.sin(gl.time * 0.23) * 0.35, observer = view.title ? null : w.portrait ? [21.6, 9.6 + br, 24.6, 11 + br] : [5.9 + br, 13.2, 5 + br, 17];
      gl.render({ env: this.light(G, w), observer, focus: view.title ? [f, 0.24, 1] : [f, 0.16 + (1 - this.cam.zoom) * 0.42, 1], blur: view.title ? 0.016 : 0.013, statics: w.statics, lights: w.lights, fogR: view.title ? [f * 1.1, f * 2.3] : [f * 1.2, f * 2.3], parts: this.pa, terrain: (g, u) => w.draw(g, u, { grid: !!kind, rings: rings.slice(-2), hover }) });
      this.overlay(G, view);
    }
    /* Luz de la cocina: parpadea antes de encenderse y se apaga poco a poco */
    light(G, w) {
      const E = w.env; if (!E.lit) return E; if (this.flick > 0) this.flick -= this.dt || 0;
      const on = G.luz && G.luz.on, blink = !on && this.flick > 0 && !this.calm && Math.sin(this.gl.time * 31) * Math.sin(this.gl.time * 13) > 0.45, to = on ? 1 : blink ? 0.3 : 0; this.lux = this.lux || 0; this.lux += (to - this.lux) * Math.min(1, (this.dt || 0) * (to > this.lux ? 22 : 7));
      const k = this.lux; if (k < 0.004) return E; const o = Object.assign({}, E); for (const q in E.lit) o[q] = E.lit[q].map((v, i) => E[q][i] + (v - E[q][i]) * k); o.dap = E.dap * (1 - k); return o;
    }
    /* Objetos que se tocan y lo que dejan sobre el sendero */
    scenery(G, ui) {
      const gl = this.gl, w = this.world, dt = this.dt || 0;
      G.props.forEach((p, i) => {
        const v = w.props[i]; if (!v) return; const gone = p.def.fx === 'rueda', to = p.ready ? 1 : gone ? 0 : 0.8; v.k += (to - v.k) * Math.min(1, dt * (gone && !p.ready ? 30 : 6)); if (v.shake > 0) v.shake -= dt; if (v.k < 0.03) return;
        const on = ui.prop === p && p.ready, s = v.k * (on ? 1.08 : 1), wag = v.shake > 0 ? Math.sin(v.shake * 45) * v.shake * 0.45 : 0, tint = on ? [1, 0.9, 0.55, 0.22] : p.ready || gone ? null : [0.16, 0.15, 0.14, 0.45];
        for (const [n, dx, dz, k, yaw] of v.parts) gl.add(n, v.x + dx, v.y, v.z + dz, k * s, { yaw, pitch: wag, tint });
        if (p.ready && G.enemies.length && Math.random() < dt * 2.2) { const a = Math.random() * 6.28; this.p({ x: v.x + Math.cos(a) * 0.45, y: v.y + 0.1, z: v.z + Math.sin(a) * 0.45, vy: 0.8, t: 0.9, c: col('#ffe27a'), s0: 0.09, add: 1 }); }
      });
      for (const k of G.rocks) {
        const rock = w.th.key === 'cocina' ? 'garbanzo' : 'piedra', s = 0.8, r = gl.model(rock).h * s * 0.5, a = -k.ang / 24 / r, x = k.x / U, z = k.y / U, y = this.hy(x, z) + r, f = Math.sin(a) * r;
        gl.add(rock, x + (k.dx || 0) * f, y - Math.cos(a) * r, z + (k.dy || 0) * f, s, { yaw: Math.atan2(-(k.dy || 0), k.dx || 1), pitch: a });
        if (Math.random() < dt * 24) this.smoke(x, y - r, z, 1, '#c9b08a', 0.26, 0.5);
      }
      for (const q of G.zones) {
        const x = q.x / U, z = q.y / U, r = q.r / U, inn = Math.min(1, (q.T - q.t) * 5), s = Math.min(1, q.t * 2.5) * (0.4 + 0.6 * inn), n = q.near || (q.near = G.nearest(q.x, q.y)), h = EOA.posAt(n.path, n.d), yaw = Math.atan2(-h.dy, h.dx);
        if (q.fx === 'rama') for (const [o, t] of [[-0.2, 0.3], [0.02, -0.12], [0.22, 0.16]]) gl.add('rama', x + h.dx * o, 0.08 + (1 - inn) * 2.4, z + h.dy * o, 1.4 * s, { yaw: yaw + PI / 2 + t });
        else if (q.fx === 'migas') for (let i = 0; i < 12; i++) { const a = i * 2.4, d = Math.sqrt(i / 12) * Math.min(r, 0.55), l = (i % 3 - 1) * r * 0.5; gl.add('guija', x + Math.cos(a) * d + h.dx * l, 0.03 + (1 - inn) * 1.6, z + Math.sin(a) * d + h.dy * l, s * (1.2 + (i % 4) * 0.35), { yaw: i, tint: [0.85, 0.5, 0.16, 0.85] }); }
        else if (q.fx === 'jugo') for (const o of [-0.75, -0.25, 0.25, 0.75]) { const p = EOA.posAt(n.path, n.d + o * q.r * 1.3); gl.add('piedra', p.x / U, 0.015, p.y / U, s * (1.05 - Math.abs(o) * 0.35), { yaw: o * 5, sy: 0.07, tint: w.th.wood ? [0.85, 0.36, 0.03, 0.95] : [0.7, 0.02, 0.05, 0.95] }); }
        else if ((q.fx === 'esporas' || q.fx === 'nube') && Math.random() < dt * (q.fx === 'nube' ? 14 : 26)) { const a = Math.random() * 6.28, d = Math.sqrt(Math.random()) * r; this.p({ x: x + Math.cos(a) * d, y: 0.15 + Math.random() * 0.9, z: z + Math.sin(a) * d, vy: 0.25, t: 1.1, c: col(Math.random() < 0.5 ? '#b8e04a' : '#8ac03a'), k: 3, s0: 0.2, s1: 0.42, a: 0.5 }); }
      }
    }
    /* La hormiga fantasma enseña su ataque mientras eliges casilla */
    demo(type, x, z, yaw, dist) {
      const D = EOA.TOWERS[type], gl = this.gl, H = EOA.PLATEAU, per = D.rate ? Math.max(0.9, 1 / D.rate) : 1.6, q = this.dm && this.dm.type === type && this.dm.x === x && this.dm.z === z ? this.dm : (this.dm = { type, x, z, t: 0 }); q.t += this.dt || 0.016;
      const k = (q.t % per) / per, cyc = Math.floor(q.t / per), fly = Math.min(0.55, 0.25 + dist * 0.08), hit = cyc * per + (D.melee ? 0.1 : fly) * per, tx = x + Math.cos(yaw) * dist, tz = z - Math.sin(yaw) * dist, tint = [1, 1, 0.8, 0.12];
      gl.add(`base:${type}:1`, x, H - 0.02, z, EOA.STAND, { yaw: 0.35, tint }); const atk = k < 0.2 ? Math.sin((k / 0.2) * PI) : 0, fw = D.melee ? atk * 0.26 : -atk * 0.05;
      gl.add(`ant:${type}:1`, x + Math.cos(yaw) * fw, H + 0.08, z - Math.sin(yaw) * fw, EOA.ANT, { yaw, atk, walk: 1.6, tint });
      if (D.shot && k < fly) { const u = k / fly, m = type === 'obrera' ? 'p_guija' : SHOT[D.shot][0]; gl.add(m, x + (tx - x) * u, H + 0.65 - u * 0.75 + Math.sin(u * PI) * (type === 'fuego' ? 1.3 : 0.3), z + (tz - z) * u, 0.85, { yaw, em: 0.15 }); }
      if (q.t >= hit && q.last !== cyc) { q.last = cyc; const e = { x: tx * U, y: tz * U }; if (D.shot) this.event(Object.assign(e, { t: 'hit', kind: D.shot, r: D.splash || 0 })); else if (D.melee) this.event(Object.assign(e, { t: 'bite' })); else this.text(x, 1.5, z, '+' + D.income[0], '#d2f58a'); if (type === 'acida') this.smoke(tx, 0.2, tz, 4, '#a8e03a', 0.3, 0.5); }
    }
    ambient() {
      if (!this.dt || this.calm) return; const w = this.world, n = w.th.night;
      if (Math.random() < this.dt * (n ? 9 : 4)) this.p({ x: Math.random() * 22 - 1, y: 0.6 + Math.random() * 2, z: Math.random() * 13, vx: 0.15 + Math.random() * 0.2, vy: (Math.random() - 0.4) * 0.2, vz: (Math.random() - 0.5) * 0.3, t: 3 + Math.random() * 2, c: col(w.th.soil ? '#ffc98a' : n ? '#d8ff7a' : '#fff6d0'), s0: n && !w.th.soil ? 0.13 : 0.05, s1: n && !w.th.soil ? 0.09 : 0.05, a: n ? 1 : 0.6, add: n ? 1 : 0.3, fade: 1 });
      for (const p of w.paths) if (Math.random() < this.dt * 1.5) this.p({ x: p[0][0], y: 0.15 + Math.random() * 0.6, z: p[0][1] + (Math.random() - 0.5), vx: Math.sign(p[1][0] - p[0][0]) * 0.4, vy: 0.12, t: 1.6, c: col('#a08a70'), k: 3, s0: 0.1, s1: 0.35, a: 0.3 });
    }
    pack() { const a = this.pa.a; let n = 0; for (const p of this.parts) { const k = 1 - p.t / p.m, s = p.s0 + (p.s1 - p.s0) * k, f = p.fade ? Math.min(1, k * 5, (1 - k) * 5) : p.k === 1 && p.g ? 1 : 1 - k * k; a.set([p.x, p.y, p.z, Math.max(0.004, s), p.c[0], p.c[1], p.c[2], p.a * f, p.k, p.add, p.rot], n++ * 11); } this.pa.n = n; }
    overlay(G, view) {
      const o = this.o; o.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); o.clearRect(0, 0, this.w, this.h); if (view.title) return;
      const unit = this.h / (this.dist * 0.51); // px por casilla aproximados
      for (const e of G.enemies) {
        if (e.rx === undefined || e.def.giant) continue; const [s, h] = EOA.BODY[e.type], [x, y] = this.screen(e.rx, e.ry + h * s + 0.12, e.rz), w = Math.max(16, unit * (e.def.boss ? 1.5 : 0.46)), t = e.def.boss ? 7 : 3;
        if (e.ball && e.ball.rx !== undefined && e.ball.hp < e.ball.max) { const [bx, by] = this.screen(e.ball.rx, e.ball.ry + 0.12, e.ball.rz); o.fillStyle = 'rgba(20,12,8,.85)'; o.fillRect(bx - w / 2 - 1.5, by - 4.5, w + 3, 6); o.fillStyle = '#e0a850'; o.fillRect(bx - w / 2, by - 3, (w * Math.max(0, e.ball.hp)) / e.ball.max, 3); }
        if (e.hp < e.maxHp || e.def.boss) { const r = Math.max(0, e.hp / e.maxHp); o.fillStyle = 'rgba(20,12,8,.85)'; o.beginPath(); o.roundRect(x - w / 2 - 1.5, y - t - 1.5, w + 3, t + 3, 3); o.fill(); o.fillStyle = '#d8382e'; o.beginPath(); o.roundRect(x - w / 2, y - t, Math.max(2, w * r), t, 2); o.fill(); o.fillStyle = 'rgba(255,255,255,.35)'; o.fillRect(x - w / 2, y - t, Math.max(2, w * r), t * 0.35); if (e.def.boss) { o.fillStyle = 'rgba(12,16,20,.8)'; for (let i = 1; i < 10; i++) o.fillRect(x - w / 2 + (w * i) / 10, y - t, 1.5, t); } }
        if (e.stun > 0) { o.fillStyle = '#ffe27a'; for (let i = 0; i < 3; i++) { const a = this.gl.time * 6 + i * 2.1; o.beginPath(); o.arc(x + Math.cos(a) * unit * 0.3, y - t - 5 + Math.sin(a) * 4, 2.6, 0, 7); o.fill(); } }
      }
      // Vida y estado de cada gigante, siempre a la vista
      const box = document.getElementById('info'), side = !box.hidden && box.classList.contains('left'); // la ficha no debe taparla
      G.enemies.filter((e) => e.def.giant).forEach((e, i) => {
        const x = side ? this.w - 264 : 14, y = 78 + i * 62, W = 250, out = !e.hidden, msg = out ? '¡Ataca ' + e.def.giant.part + '!' : e.st === 'avisa' ? 'Va a golpear' : 'Acecha fuera del mapa'; o.fillStyle = 'rgba(46,31,21,.95)'; o.beginPath(); o.roundRect(x, y, W, 54, 5); o.fill(); o.strokeStyle = '#21130b'; o.lineWidth = 7; o.stroke(); o.strokeStyle = out ? '#ff9a30' : '#b98a52'; o.lineWidth = 3; o.stroke();
        o.textAlign = 'left'; o.font = `700 14px ${EOA.FONT}`; o.fillStyle = '#ffb648'; o.fillText(e.def.name, x + 12, y + 20); o.textAlign = 'right'; o.font = `600 13px ${EOA.FONT}`; o.fillStyle = out ? '#ffe27a' : e.st === 'avisa' ? '#ff9a86' : '#d8c4a4'; o.fillText(msg, x + W - 12, y + 20);
        const w = W - 24, r = Math.max(0, e.hp / e.maxHp); o.fillStyle = '#1a0f08'; o.fillRect(x + 12, y + 31, w, 11); o.fillStyle = out ? '#e0402e' : '#8a4a44'; o.fillRect(x + 12, y + 31, w * r, 11); if (out) { const g = e.def.giant.flinch, q = Math.max(0, r - Math.max(0, g - e.got / e.maxHp)); o.fillStyle = '#fff4c8'; o.fillRect(x + 11 + w * q, y + 29, 2, 15); }
      });
      o.textAlign = 'center'; o.lineJoin = 'round';
      for (const p of this.texts) { const [x, y] = this.screen(p.x, p.y, p.z); o.globalAlpha = Math.min(1, p.t * 2.5); o.font = `600 ${p.big ? 30 : 17}px ${EOA.FONT}`; o.lineWidth = p.big ? 6 : 4; o.strokeStyle = '#2a160c'; o.strokeText(p.s, x, y); o.fillStyle = p.c; o.fillText(p.s, x, y); } o.globalAlpha = 1;
    }
    /* Mide los cuadros y baja un nivel si no llega a ~45 por segundo. Devuelve true si cambió */
    adapt(ms) {
      if (!this.auto || ++this.seen < 40) return false; this.avg += (ms - this.avg) * 0.03; if (this.seen < 130 || this.avg < 22) return false;
      const i = LEVELS.indexOf(this.level); if (i < 2) { this.setQuality(LEVELS[i + 1], true); return true; }
      if (this.avg > 30 && this.q > 0.5) { this.q -= 0.1; this.avg = 16; this.seen = 0; this.size(); } return false;
    }

    /* ---------- iconos y miniaturas ---------- */
    icon(name, o = {}) {
      const gl = this.gl, S = 224, list = Array.isArray(name) ? name : [name], env = { sun: V.norm([-0.5, 0.8, 0.6]), sunC: [1.7, 1.55, 1.3], sky: [0.36, 0.42, 0.5], gnd: [0.26, 0.21, 0.17], fog: [0, 0, 0] };
      for (const b of gl.batches) b.n = 0; const ms = list.map((n) => gl.model(n)), m = ms[0], hy = list.length > 1 ? 0.22 : 0, h = m.h + hy, r = list.length > 1 ? (/:1$/.test(list[0]) ? 0.8 : 0.98) : Math.max(m.r * 0.92, h * 0.6);
      list.forEach((n, i) => gl.add(n, 0, i ? 0 : hy, 0, 1, { yaw: i ? 0.35 : o.yaw === undefined ? -0.62 : o.yaw, walk: 0.9 }));
      const c = [0, h * 0.47, 0], d = r * 4.4; gl.camera(V.add(c, V.mul(V.norm([0, 0.52, 1]), d)), c, 0.5, 1); return gl.snapshot(S, S, { env, noShadow: true, clear: [0, 0, 0, 0] }).toDataURL();
    }
    /* Plantas pegadas a la lente: se dibujan una vez y el CSS las desenfoca y mece */
    lens(cv) {
      const gl = this.gl, w = Math.max(320, Math.round(this.w / 2)) * 2, h = Math.round((w * this.h) / this.w), th = this.world.th, asp = w / h, H2 = 10 * Math.tan(0.25), W2 = H2 * asp, k = Math.min(1, W2 / 3.2);
      for (const b of gl.batches) b.n = 0; gl.camera([0, 0, 10], [0, 0, 0], 0.5, asp);
      const set = { jardin: ['mata', 'trebol', 'mata', 'flor'], arroyo: ['mata', 'pasto', 'mata', 'trebol'], picnic: ['mata', 'flor', 'mata', 'hoja'], bosque: ['mata', 'pasto', 'mata', 'trebol'], cocina: ['albahaca', 'albahaca', 'albahaca', 'albahaca'], tronco: ['mata', 'trebol', 'mata', 'hoja'], hormiguero: ['raiz', 'raiz', 'raiz', 'raiz'] }[th.key], r = EOA.rng(this.map.seed + 9);
      const add = (n, x, y, s, roll) => gl.add(n, x, y, r() * 0.6, s * k * (n === 'mata' ? 0.8 : 1.15), { yaw: r() * 6.28, pitch: roll });
      for (const s of [-1, 1]) {
        for (let i = 0; i < 6; i++) add(set[i % 4], s * (W2 + 0.2 - i * 0.3 * k), -H2 - 0.35 - i * 0.06, 1.25 - i * 0.11, s * (0.05 + i * 0.07)); // esquinas inferiores
        for (let i = 0; i < 4; i++) add(set[(i + 2) % 4], s * (W2 + 0.45), -H2 * 0.45 + i * 0.8, 0.7, s * (1.0 + i * 0.12)); // laterales
        for (let i = 0; i < 5; i++) add(set[(i * 2) % 4], s * (W2 + 0.35 - i * 0.3 * k), H2 + 0.5, 0.72 - i * 0.09, s * (2.35 + i * 0.14)); // esquinas superiores
      }
      const env = Object.assign({}, th, { sunC: V.mul(th.sunC, 0.42), sky: V.mul(th.sky, 0.6), gnd: V.mul(th.gnd, 0.7) }), c = gl.snapshot(w, h, { env, noShadow: true, clear: [0, 0, 0, 0] }, 0.5); cv.width = c.width; cv.height = c.height; const x = cv.getContext('2d'); if (EOA.BAKE) x.filter = `blur(${Math.max(1.5, 0.0055 * c.height).toFixed(1)}px)`; x.drawImage(c, 0, 0);
    }
    thumb(map) {
      const w = new EOA.World(this.gl, map, false), gl = this.gl; for (const b of gl.batches) b.n = 0; const f = this.place(900, 520, { l: 0, r: 0, t: 0, b: 0 }, false, w.nest, w.paths); gl.camera(V.add(f.t, V.mul(f.dir, f.d * 0.97)), f.t, f.fov, f.asp); gl.add(w.th.soil ? 'camara' : 'nido', w.nest[0], EOA.PLATEAU - 0.04, w.nest[1], 0.9, { yaw: -PI / 2 }); for (const p of w.props) for (const [n, dx, dz, s, yaw] of p.parts) gl.add(n, p.x + dx, p.y, p.z + dz, s, { yaw }); for (const d of w.decks) gl.add(d.name, d.x, EOA.PLATEAU, d.z, 1, { yaw: d.yaw });
      const c = gl.snapshot(900, 520, { env: w.env, statics: w.statics, lights: w.lights, fogR: [f.d * 1.12, f.d * 1.8], terrain: (g, u) => w.draw(g, u) }, 0.6); w.dispose(); return c;
    }
  }
  /* Safari no desenfoca al dibujar en canvas: allí lo hace el CSS */
  EOA.BAKE = 'filter' in CanvasRenderingContext2D.prototype; EOA.LEVELS = LEVELS;
  EOA.Renderer = Renderer;
})(window);
