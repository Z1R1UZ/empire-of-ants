/* Convierte un mapa en un escenario 3D: terreno, acantilados, plantas y luces. */
(function (root) {
  'use strict';
  const EOA = root.EOA, GL = EOA.GL, V = EOA.V, S = 6, X0 = -12, Z0 = -12, NX = 44 * S, NZ = 36 * S, H = 0.5;
  EOA.PLATEAU = H;
  const L = (h) => EOA.rgb(h), hot = (h, k) => V.mul(L(h), k);
  const THEMES = {
    jardin: { sun: [-0.6, 0.85, 0.42], sunC: hot('#ffd694', 2.5), sky: hot('#a0c0e8', 0.5), gnd: hot('#7a7a4a', 0.35), fog: L('#8fae72'), g: ['#3f6a1c', '#5c8426', '#8c9a34'], d: ['#a87c50', '#cda878'], rock: '#8a6a4a', stone: '#97836a', cloth: 0, big: ['pasto', 'pasto', 'trebol', 'abeto', 'helecho', 'flor', 'hongo'], low: ['florecita', 'guija', 'florecita', 'hoja'], tint: null },
    arroyo: { sun: [-0.5, 0.85, 0.5], sunC: hot('#fff0cc', 2.3), sky: hot('#9ccdf0', 0.7), gnd: hot('#5a8a6a', 0.42), fog: L('#84b0a8'), g: ['#2f6a34', '#48863c', '#7fa448'], d: ['#b89a68', '#d8c090'], rock: '#7a7060', stone: '#8c9088', cloth: 0, big: ['helecho', 'helecho', 'pasto', 'trebol', 'abeto', 'flor'], low: ['guija', 'guija', 'florecita', 'rama'], tint: null },
    picnic: { sun: [-0.45, 0.9, 0.4], sunC: hot('#ffecc8', 2), sky: hot('#b8d4ec', 0.6), gnd: hot('#c08a70', 0.42), fog: L('#d0a888'), g: ['#d9cdb6', '#c8786c', '#9c2c28'], d: ['#b88850', '#dcb47c'], rock: '#a8743c', stone: '#d09a58', cloth: 1, big: ['galleta', 'fresa', 'sandwich', 'bellota', 'hoja', 'fresa'], low: ['guija', 'fresa', 'galleta', 'hoja'], tint: null },
    bosque: { sun: [-0.55, 0.8, 0.3], sunC: hot('#9cc0ff', 1.15), sky: hot('#6f8fd0', 0.42), gnd: hot('#3a5a5a', 0.32), fog: L('#1c3040'), g: ['#24584a', '#34745a', '#5a9a72'], d: ['#6a6078', '#968aa0'], rock: '#4a4a5c', stone: '#666c82', cloth: 0, big: ['abeto', 'abeto', 'helecho', 'hongoluz', 'pasto', 'hongo'], low: ['guija', 'rama', 'florecita', 'hoja'], tint: null, night: 1 },
  };
  for (const k in THEMES) THEMES[k].key = k;
  for (const k in THEMES) THEMES[k].sun = V.norm(THEMES[k].sun);
  const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  function dist(pts, x, z) {
    let q = 99;
    for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], dx = b[0] - a[0], dz = b[1] - a[1], k = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))); q = Math.min(q, Math.hypot(x - a[0] - dx * k, z - a[1] - dz * k)); }
    return q;
  }

  class World {
    /* side: hacia dónde mira la cámara; delante solo se ponen plantas bajas */
    constructor(gl, map, portrait) {
      this.gl = gl; this.map = map; this.portrait = portrait; const g = gl.g, th = (this.th = THEMES[map.theme]), rnd = EOA.rng(map.seed + 3);
      this.env = th; const c = (p) => [p[0] + 0.5, p[1] + 0.5];
      this.paths = map.paths.map((p) => p.map(c)); this.river = map.river ? map.river.pts.map(c).map((p, i, a) => (i === 0 ? [p[0], -12] : i === a.length - 1 ? [p[0], 24] : p)) : null; this.rw = map.river ? map.river.w / 24 : 0; this.nest = c(map.nest);
      const n1 = Array.from({ length: 64 }, rnd), wob = (x, z) => Math.sin(x * 0.7 + n1[0] * 6) * Math.cos(z * 0.6 + n1[1] * 6) * 0.5 + Math.sin(x * 0.31 + z * 0.43 + n1[2] * 6) * 0.5;
      this.pd = (x, z) => { let d = 99; for (const p of this.paths) d = Math.min(d, dist(p, x, z)); return d; };
      this.rd = (x, z) => (this.river ? dist(this.river, x, z) : 99);
      this.height = (x, z) => {
        const d = this.pd(x, z), r = this.rd(x, z), e = Math.min(d - 0.55, r - this.rw - 0.08);
        let h = H * sm(-0.02, 0.15, e); if (r < this.rw + 0.1) h = Math.min(h, 0.04 - 0.1 * sm(this.rw + 0.1, this.rw - 0.2, r));
        const o = Math.max(-0.4 - x, x - 20.4, -0.4 - z, z - 12.4, 0), front = portrait ? x > 20.4 : z > 12.4;
        if (o > 0 && e > 0) h += (front ? -0.05 : 0.16) * o + wob(x, z) * 0.22 * Math.min(o, 5) * sm(0, 1.5, e);
        const q = Math.hypot(x - this.nest[0], z - this.nest[1]); return Math.max(h, (H - 0.02) * sm(2, 1.3, q));
      };
      // Terreno y campo de distancias
      const W = NX + 1, D = NZ + 1, hs = new Float32Array(W * D), tex = new Uint8Array(W * D * 4), v = new Float32Array(W * D * 6), ix = new Uint32Array(NX * NZ * 6);
      for (let j = 0; j < D; j++) for (let i = 0; i < W; i++) { const x = X0 + i / S, z = Z0 + j / S, k = j * W + i; hs[k] = this.height(x, z); tex[k * 4] = Math.min(255, this.pd(x, z) * 127.5); tex[k * 4 + 1] = Math.min(255, this.rd(x, z) * 127.5); }
      for (let j = 0; j < D; j++) for (let i = 0; i < W; i++) { const k = j * W + i, a = hs[j * W + Math.max(0, i - 1)], b = hs[j * W + Math.min(NX, i + 1)], c2 = hs[Math.max(0, j - 1) * W + i], d = hs[Math.min(NZ, j + 1) * W + i], n = V.norm([(a - b) * S * 0.5, 1, (c2 - d) * S * 0.5]); v.set([X0 + i / S, hs[k], Z0 + j / S, n[0], n[1], n[2]], k * 6); }
      let q = 0; for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const a = j * W + i; ix.set([a, a + W, a + 1, a + 1, a + W, a + W + 1], q); q += 6; }
      this.vao = g.createVertexArray(); this.vb = g.createBuffer(); this.ib = g.createBuffer(); g.bindVertexArray(this.vao); g.bindBuffer(g.ARRAY_BUFFER, this.vb); g.bufferData(g.ARRAY_BUFFER, v, g.STATIC_DRAW); g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, this.ib); g.bufferData(g.ELEMENT_ARRAY_BUFFER, ix, g.STATIC_DRAW);
      g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 3, g.FLOAT, false, 24, 0); g.enableVertexAttribArray(1); g.vertexAttribPointer(1, 3, g.FLOAT, false, 24, 12); g.bindVertexArray(null); this.count = ix.length;
      const mk = (f, w, h, d, fmt, int) => { const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.pixelStorei(g.UNPACK_ALIGNMENT, 1); g.texImage2D(g.TEXTURE_2D, 0, int, w, h, 0, fmt, g.UNSIGNED_BYTE, d); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, f); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, f); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); return t; };
      g.activeTexture(g.TEXTURE1); this.field = mk(g.LINEAR, W, D, tex, g.RGBA, g.RGBA8); this.grid = mk(g.NEAREST, 20, 12, new Uint8Array(240), g.RED, g.R8);
      this.sets = {}; this.lights = []; this.scatter(rnd); this.sync([]);
    }
    put(name, x, z, s, o = {}, y) { (this.sets[name] || (this.sets[name] = [])).push([x, y === undefined ? this.height(x, z) : y, z, s, o]); }
    scatter(rnd) {
      const th = this.th, stone = [...L(th.stone), 0], tint = () => { const k = 0.75 + rnd() * 0.5; return [stone[0] * k, stone[1] * k, stone[2] * k, 1]; };
      const cliffs = (pts, w, step, river) => {
        const P = EOA.makePath(pts.map((p) => [p[0] - 0.5, p[1] - 0.5]));
        for (let d = 0.1 * 24; d < P.len; d += step * 24) for (const s of [-1, 1]) {
          const p = EOA.posAt(P, d + rnd() * 3), o = s * (w + 0.09 + rnd() * 0.05), x = p.x / 24 - p.dy * o, z = p.y / 24 + p.dx * o;
          if (x < -11 || x > 31 || z < -11 || z > 23) continue;
          const e = Math.min(this.pd(x, z) - 0.55, this.rd(x, z) - this.rw - 0.08); if (e < 0.02 || e > 0.2 || Math.hypot(x - this.nest[0], z - this.nest[1]) < 1.7) continue;
          this.put('roca' + (1 + ((rnd() * 3) | 0)), x, z, 0.52 + rnd() * 0.36, { yaw: rnd() * 6.28, sy: 1 + rnd() * 0.55, tint: tint() }, river ? 0.1 : 0.17 + rnd() * 0.06);
        }
      };
      for (const p of this.paths) {
        cliffs(p, 0.55, 0.3);
        for (let i = 1; i < p.length - 1; i++) for (let a = 0; a < 6.28; a += 0.42) { // esquinas
          const x = p[i][0] + Math.cos(a) * 0.66, z = p[i][1] + Math.sin(a) * 0.66, e = Math.min(this.pd(x, z) - 0.55, this.rd(x, z) - this.rw - 0.08);
          if (e > 0.05 && e < 0.2) this.put('roca' + (1 + ((rnd() * 3) | 0)), x, z, 0.62 + rnd() * 0.4, { yaw: rnd() * 6.28, sy: 0.9 + rnd() * 0.5, tint: tint() }, 0.18);
        }
      }
      if (this.river) {
        cliffs(this.river, this.rw + 0.08, 0.55, true);
        for (const pts of this.paths) { const P = EOA.makePath(pts.map((p) => [p[0] - 0.5, p[1] - 0.5])); for (let d = 0; d < P.len; d += 4.4) { const p = EOA.posAt(P, d), x = p.x / 24, z = p.y / 24; if (this.rd(x, z) < this.rw + 0.32) this.put('tabla', x, z, 0.92 + rnd() * 0.12, { yaw: Math.atan2(-p.dy, p.dx) + (rnd() - 0.5) * 0.12 }, 0.03); } }
      }
      const free = (x, z, m) => this.pd(x, z) > 0.55 + m && this.rd(x, z) > this.rw + 0.15 + m && Math.hypot(x - this.nest[0], z - this.nest[1]) > 1.5 + m;
      this.map.paths.forEach((mp, i) => { // entradas
        const a = this.paths[i][0], b = this.paths[i][1], yaw = Math.atan2(-(b[1] - a[1]), b[0] - a[0]); this.put('portal', a[0], a[1], 0.95, { yaw }, 0.02);
        this.lights.push({ p: [a[0] + Math.sign(b[0] - a[0]) * 0.6, 0.7, a[1]], r: 3, c: hot('#ff6a2a', 2.2) });
      });
      this.lights.push({ p: [this.nest[0] + (this.portrait ? 1.9 : 0), 1.1, this.nest[1] + (this.portrait ? 0 : 1.9)], r: 3.4, c: hot('#ffa84a', th.night ? 3 : 1.4) });
      const ob = { sandwich: 0.95, galleta: 0.95, fresa: 1.05, hongo: 0.72, piedra: 0.95, hoja: 0.62, flor: 0.95 };
      for (const [t, x, z] of this.map.obstacles) { const n = t === 'hongo' && th.night ? 'hongoluz' : t; this.put(n, x + 0.5, z + 0.5, ob[t] || 0.9, { yaw: rnd() * 6.28 }); if (n === 'hongoluz' && this.lights.length < 6) this.lights.push({ p: [x + 0.5, 1.3, z + 0.5], r: 3.4, c: hot('#4affe0', 1.6) }); }
      const hum = { jardin: ['maceta', 13.2, -3.4, 1, 0], arroyo: ['barco', 9.5, -2.2, 0.85, 1.1], picnic: ['vaso', 5.6, -3.3, 1, 0], bosque: ['farol', 10.2, -3.2, 0.95, 0.4] }[th.key], human = [hum].concat(th.key === 'picnic' ? [['tenedor', 13.6, -1.9, 0.85, 0.22]] : []);
      for (const [n, x, z, s, yaw] of human) this.put(n, x, z, s, { yaw }, n === 'barco' ? 0 : undefined);
      if (th.key === 'bosque') this.lights[this.lights.length - (this.lights.length > 5 ? 1 : 0)] = { p: [10.2, 2.4, -1.6], r: 8, c: hot('#ffb24a', 3) };
      // Plantas grandes alrededor; bajas delante de la cámara
      const taken = this.map.obstacles.map((o) => [o[1] + 0.5, o[2] + 0.5]).concat(human.flatMap(([, x, z]) => [[x, z], [x - 1.1, z], [x + 1.1, z], [x, z + 1], [x - 2, z + 0.3], [x + 2, z + 0.3]])); let n = 0;
      for (let k = 0; k < 1500 && n < 150; k++) {
        const x = -9 + rnd() * 38, z = -9 + rnd() * 28, o = Math.max(-0.7 - x, x - 20.7, -0.6 - z, z - 12.3), front = this.portrait ? x > 20 : z > 11.8; if (o < 0 || !free(x, z, 0.5)) continue;
        const portal = this.paths.some((p) => Math.hypot(p[0][0] - x, p[0][1] - z) < 1.9); if (portal || taken.some((t) => Math.hypot(t[0] - x, t[1] - z) < 0.95)) continue; taken.push([x, z]); n++;
        const low = front || rnd() < 0.16, list = low ? th.low : th.big, name = list[(rnd() * list.length) | 0], s = (low ? 0.7 : 0.75 + Math.min(o, 6) * 0.1) * (0.8 + rnd() * 0.5); this.put(name, x, z, s, { yaw: rnd() * 6.28 });
      }
      this.tufts = [];
      if (!th.cloth) for (let k = 0; k < 2000; k++) { const x = -7 + rnd() * 34, z = -7 + rnd() * 24; if (!free(x, z, 0.12) || Math.sin(x * 1.1) * Math.cos(z * 1.3) + rnd() * 1.3 < 0.25) continue; const r = 0.8 + rnd() * 0.5, q = L(th.g[2]); this.tufts.push(['tuft', x, z, this.height(x, z) - 0.02, 0.65 + rnd() * 0.65, { yaw: rnd() * 6.28, tint: [q[0] * r, q[1] * r, q[2] * r, th.night ? 0.8 : 0.35] }]); }
      for (let k = 0; k < 270; k++) { const x = -4 + rnd() * 28, z = -4 + rnd() * 20; if (!free(x, z, 0.16)) continue; this.tufts.push([th.cloth || rnd() < 0.4 ? 'guija' : 'florecita', x, z, this.height(x, z), 0.6 + rnd() * 0.6, { yaw: rnd() * 6.28, tint: th.cloth ? [...L('#d8a058'), 0.8] : null }]); }
      for (const pts of this.paths) for (let k = 0; k < 46; k++) { const P = EOA.makePath(pts.map((p) => [p[0] - 0.5, p[1] - 0.5])), p = EOA.posAt(P, rnd() * P.len), o = (rnd() < 0.5 ? -1 : 1) * (0.3 + rnd() * 0.18), x = p.x / 24 - p.dy * o, z = p.y / 24 + p.dx * o; if (this.rd(x, z) > this.rw + 0.3) this.put('guija', x, z, 0.5 + rnd() * 0.7, { yaw: rnd() * 6, tint: [...L(th.d[1]), 0.6] }, 0.01); }
      this.fixed = Object.entries(this.sets).map(([name, a]) => { const q = this.gl.batch(this.gl.model(name)); for (const [x, y, z, s, o] of a) GL.put(q, x, y, z, s, o); this.gl.upload(q, this.gl.g.STATIC_DRAW); return q; });
      this.soft = {}; for (const n of ['tuft', 'florecita', 'guija']) this.soft[n] = this.gl.batch(this.gl.model(n));
    }
    /* Quita las briznas de las casillas ocupadas y actualiza la rejilla de construcción */
    sync(towers, game, type) {
      const used = new Set(towers.map((t) => t.tx + ',' + t.ty)), g = this.gl.g; for (const k in this.soft) this.soft[k].n = 0;
      let i = 0; const den = this.dens === undefined ? 1 : this.dens;
      for (const [n, x, z, y, s, o] of this.tufts) if ((i++ * 0.618) % 1 < den && !used.has(Math.floor(x) + ',' + Math.floor(z))) GL.put(this.soft[n], x, y, z, s, o);
      for (const k in this.soft) this.gl.upload(this.soft[k], g.STATIC_DRAW);
      if (game) { const d = new Uint8Array(240); for (let y = 0; y < 12; y++) for (let x = 0; x < 20; x++) d[y * 20 + x] = game.canPlace(x, y, type) ? 255 : 0; g.activeTexture(g.TEXTURE2); g.bindTexture(g.TEXTURE_2D, this.grid); g.pixelStorei(g.UNPACK_ALIGNMENT, 1); g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, 20, 12, g.RED, g.UNSIGNED_BYTE, d); }
      for (const k in this.soft) this.soft[k].noCast = true;
      this.statics = this.fixed.concat(Object.values(this.soft));
    }
    draw(g, u, o = {}) {
      const th = this.th; g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, this.field); g.activeTexture(g.TEXTURE2); g.bindTexture(g.TEXTURE_2D, this.grid); g.uniform1i(u.uField, 1); g.uniform1i(u.uGrid, 2);
      g.uniform4f(u.uFR, X0 - 0.5 / S, Z0 - 0.5 / S, (NX + 1) / S, (NZ + 1) / S); th.g.forEach((c, i) => g.uniform3fv(u['uG' + (i + 1)], L(c))); th.d.forEach((c, i) => g.uniform3fv(u['uD' + (i + 1)], L(c))); g.uniform3fv(u.uRock, L(th.rock));
      g.uniform1f(u.uGridOn, o.grid ? 1 : 0); g.uniform1f(u.uCloth, th.cloth); g.uniform1f(u.uRW, this.rw);
      const r = new Float32Array(8), c = new Float32Array(6); (o.rings || []).forEach((q, i) => { r.set([q.x, q.z, q.r, q.a], i * 4); c.set(q.c, i * 3); }); g.uniform4fv(u.uRing, r); g.uniform3fv(u.uRingC, c); g.uniform4fv(u.uHov, o.hover || [0, 0, 0, 0]);
      g.bindVertexArray(this.vao); g.drawElements(g.TRIANGLES, this.count, g.UNSIGNED_INT, 0);
    }
    dispose() { const g = this.gl.g; for (const q of this.statics) this.gl.freeBatch(q); g.deleteVertexArray(this.vao); g.deleteBuffer(this.vb); g.deleteBuffer(this.ib); g.deleteTexture(this.field); g.deleteTexture(this.grid); }
  }
  EOA.World = World;
})(window);
