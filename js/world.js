/* Convierte un mapa en un escenario 3D: terreno, acantilados, plantas y luces. */
(function (root) {
  'use strict';
  const EOA = root.EOA, GL = EOA.GL, V = EOA.V, S = 6, X0 = -12, Z0 = -12, NX = 44 * S, NZ = 36 * S, H = 0.62;
  EOA.PLATEAU = H;
  const L = (h) => EOA.rgb(h), hot = (h, k) => V.mul(L(h), k);
  const THEMES = {
    jardin: { sun: [-0.62, 0.8, 0.45], sunC: hot('#ffd6a0', 2.6), sky: hot('#a8b8e8', 0.5), gnd: hot('#7a6a5a', 0.36), fog: L('#a89a90'), mist: [...hot('#c8b4ae', 0.8), 0.95], g: ['#3c6a26', '#557f2a', '#83963a'], d: ['#634a46', '#8a6c62'], rock: '#6e4e3a', stone: '#a08674', cloth: 0, big: ['musgo', 'trebol', 'hongo', 'musgo', 'piedra'], low: ['guija', 'semilla', 'petalo', 'hoja'], tint: null },
    arroyo: { sun: [-0.5, 0.85, 0.5], sunC: hot('#ffe6b8', 2.4), sky: hot('#9cc4f0', 0.62), gnd: hot('#5a7a72', 0.4), fog: L('#8ea6ac'), mist: [...hot('#b4c6d0', 0.8), 0.95], g: ['#2f6640', '#477f44', '#7c9a4a'], d: ['#6c5c54', '#94826f'], rock: '#665848', stone: '#8f8c94', cloth: 0, big: ['musgo', 'trebol', 'piedra', 'caracola', 'musgo'], low: ['guija', 'guija', 'semilla', 'rama'], tint: null },
    picnic: { sun: [-0.45, 0.9, 0.4], sunC: hot('#ffe4b8', 2.1), sky: hot('#b8ccf0', 0.55), gnd: hot('#b0806a', 0.4), fog: L('#c0a090'), mist: [...hot('#d4b8a4', 0.8), 0.92], g: ['#cfc2a8', '#a8685c', '#8a3834'], d: ['#a87a48', '#d0a670'], rock: '#94643a', stone: '#c08e56', cloth: 1, big: ['migaja', 'semilla', 'migaja', 'petalo'], low: ['migaja', 'migaja', 'semilla', 'hoja'], tint: null },
    bosque: { sun: [-0.55, 0.8, 0.3], sunC: hot('#a8bcff', 1.9), sky: hot('#7a80d8', 0.62), gnd: hot('#4a4a78', 0.45), fog: L('#2a2c50'), mist: [...hot('#5a62a0', 0.55), 0.95], g: ['#2c5a48', '#457550', '#74905a'], d: ['#58546c', '#8480a0'], rock: '#454058', stone: '#757898', cloth: 0, big: ['musgo', 'hongoluz', 'trebol', 'hongo', 'caracola'], low: ['guija', 'rama', 'semilla', 'hoja'], tint: null, night: 1 },
    // lit: la misma escena con la luz de la cocina encendida
    cocina: { sun: [-0.5, 0.85, 0.4], sunC: hot('#a8bef0', 1.75), sky: hot('#7484c4', 0.5), gnd: hot('#5a5a78', 0.36), fog: L('#141a2c'), mist: [...hot('#3c4668', 0.36), 0.95], g: ['#a89c86', '#988c78', '#4e7280'], d: ['#b08a58', '#d8b880'], rock: '#6e5c46', stone: '#9c9080', cloth: 2, dap: -1, big: ['azucar', 'macarron', 'migaja', 'azucar', 'garbanzo'], low: ['arroz', 'lenteja', 'migaja', 'arroz'], tint: null,
      lit: { sunC: hot('#ffdca6', 2.9), sky: hot('#ffe6c4', 0.8), gnd: hot('#c09a70', 0.42), fog: L('#c8b090'), mist: [...hot('#e0c49c', 0.75), 0.9] } },
    tronco: { sun: [-0.6, 0.8, 0.42], sunC: hot('#ffdcae', 2.4), sky: hot('#a4c0cc', 0.56), gnd: hot('#7a5a3e', 0.4), fog: L('#7c8470'), mist: [...hot('#a8ae90', 0.66), 0.95], g: ['#5a4434', '#8c7258', '#566e30'], d: ['#4a3428', '#725640'], rock: '#443026', stone: '#846450', cloth: 0, wood: 1, big: ['repisa', 'musgo', 'hongo', 'repisa', 'musgo'], low: ['viruta', 'guija', 'semilla', 'viruta', 'hoja'], tint: null },
    hormiguero: { sun: [-0.45, 0.88, 0.4], sunC: hot('#ffe2c0', 1.8), sky: hot('#8c9cc8', 0.62), gnd: hot('#80604c', 0.5), fog: L('#2c1e18'), mist: [...hot('#5a4030', 0.4), 0.95], g: ['#54443a', '#6e5a4c', '#86705c'], d: ['#382a22', '#5c4638'], rock: '#3a2c24', stone: '#7e6a5a', cloth: 1, soil: 1, night: 1, big: ['raiz', 'terron', 'huevos', 'despensa', 'raiz', 'piedra'], low: ['guija', 'semilla', 'terron', 'huevos'], tint: null },
  };
  for (const k in THEMES) THEMES[k].key = k;
  for (const k in THEMES) THEMES[k].sun = V.norm(THEMES[k].sun);
  /* Puentes propios de cada lugar */
  const SPAN = { jardin: ['puente'], arroyo: ['p_junco'], picnic: ['p_pajita'], bosque: ['p_corteza'], cocina: ['p_paleta', 'p_cuchara'], tronco: ['p_astilla'], hormiguero: ['p_raiz'] };
  const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  function dist(pts, x, z) {
    let q = 9801;
    for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], dx = b[0] - a[0], dz = b[1] - a[1], k = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))); const u = x - a[0] - dx * k, w = z - a[1] - dz * k; q = Math.min(q, u * u + w * w); }
    return Math.sqrt(q);
  }

  /* Distancia al claro donde se juega: contorno redondeado, sin esquinas (igual que rim() en el sombreador) */
  const rim = (x, z) => Math.hypot(Math.max(Math.abs(x - 10) - 5, 0), Math.max(Math.abs(z - 6.1) - 1.2, 0)) - 6.6;
  /* Alarga un cauce fuera del tablero con meandros */
  const meander = (p, rnd, both) => {
    const ext = (a, b) => { let [x, z] = a, t = Math.atan2(a[1] - b[1], a[0] - b[0]); const o = []; for (let i = 0; i < 6; i++) { t += (rnd() - 0.5) * 1.1; x += Math.cos(t) * 2.4; z += Math.sin(t) * 2.4; o.push([x, z]); } return o; };
    const n = p.length, tail = EOA.smooth([p[n - 3], p[n - 1], ...ext(p[n - 1], p[n - 4])]).slice(2); let r = p.concat(tail);
    if (both) r = EOA.smooth([p[2], p[0], ...ext(p[0], p[3])]).slice(2).reverse().concat(r); return r;
  };

  class World {
    /* side: hacia dónde mira la cámara; delante solo se ponen plantas bajas */
    constructor(gl, map, portrait) {
      this.gl = gl; this.map = map; this.portrait = portrait; const g = gl.g, th = (this.th = THEMES[map.theme]), rnd = EOA.rng(map.seed + 3);
      this.env = th; this.floor = V.lerp(L(th.d[0]), L(th.d[1]), 0.45); const c = (p) => [p[0] + 0.5, p[1] + 0.5];
      this.paths = map.paths.map((p) => p.map(c)); const bend = EOA.rng(map.seed + 71); this.gaps = map.grietas.map((p) => meander(p.map(c), bend)); this.river = map.river ? meander(map.river.pts.map(c), bend, true) : null; this.rw = map.river ? map.river.w / 24 : 0; this.nest = c(map.nest);
      const n1 = Array.from({ length: 64 }, rnd), wob = (x, z) => Math.sin(x * 0.7 + n1[0] * 6) * Math.cos(z * 0.6 + n1[1] * 6) * 0.5 + Math.sin(x * 0.31 + z * 0.43 + n1[2] * 6) * 0.5;
      this.pd = (x, z) => { let d = 99; for (const p of this.paths) d = Math.min(d, dist(p, x, z)); return d; };
      this.gd = (x, z) => { let d = 99; for (const p of this.gaps) d = Math.min(d, dist(p, x, z)); return d; }; // grietas entre islas
      this.rd = (x, z) => (this.river ? dist(this.river, x, z) : 99);
      // Corrupción: 0 junto al nido, 1 en la entrada enemiga
      this.cor = (x, z) => { const n = Math.hypot(x - this.nest[0], z - this.nest[1]); let d = 99; for (const p of this.paths) d = Math.min(d, Math.hypot(x - p[0][0], z - p[0][1])); return Math.max(0, Math.min(1, n / (n + d + 0.01) + wob(x, z) * 0.05)); };
      this.human = { jardin: [['chapa', 14.8, -2.6, 1, 0.5], ['cerilla', 6.4, -2.5, 1, 0.35], ['boton', 22.3, 1.2, 1, 0.8]], arroyo: [['barco', 0, 0, 0.85, 1.1], ['moneda', 15.2, -2.5, 1, 0.3], ['cerilla', 6, -2.4, 1, -0.3]], picnic: [['chapa', 8.4, -2.6, 1, 0], ['moneda', 16.4, -2.5, 1, 0.6], ['cerilla', 12, -2.3, 1, 0.16]], bosque: [['hongoluz', 10.2, -2.6, 2, 0.4], ['boton', 4.4, -2.5, 1, 0.4], ['cerilla', 20.4, -2.2, 1, 0.3]], cocina: [['cuchara', 11.4, -2.9, 1, 0.1], ['corcho', 6.6, -2.4, 1, 0.5], ['chapa', 21.8, 5.6, 1, 0.4]], tronco: [['cerilla', 6.5, -2.4, 1, 0.2], ['moneda', 15, -2.5, 1, 0.4], ['boton', 21.6, 1, 1, 0.5]], hormiguero: [['moneda', 6.4, -2.5, 1, 0.4], ['boton', 14, -2.5, 1, 0.7]] }[th.key];
      if (this.river) { const b = this.river.reduce((a, p) => (Math.abs(p[1] + 1.9) < Math.abs(a[1] + 1.9) ? p : a)); Object.assign(this.human[0], { 1: b[0], 2: b[1] }); }
      // Los objetos humanos se apartan de barrancos, agua, sendero y de los demás objetos
      const set = []; for (const q of this.human) { if (q[0] !== 'barco') { const x0 = q[1]; for (let k = 0; k < 60; k++) { const x = x0 + (k & 1 ? 1 : -1) * Math.ceil(k / 2) * 0.35; if (x > -1 && x < 22.5 && this.gd(x, q[2]) > 2.9 && this.rd(x, q[2]) > this.rw + 2 && this.pd(x, q[2]) > 2 && set.every((o) => Math.hypot(o[1] - x, o[2] - q[2]) > (o[0] === q[0] ? 2.2 : 3.4))) { q[1] = x; break; } } } set.push(q); }
      const raw = (x, z) => {
        const d = this.pd(x, z), r = this.rd(x, z), e = Math.min(d - 0.55, r - this.rw - 0.08);
        let h = H * sm(-0.02, 0.15, e); if (r < this.rw + 0.1) h = Math.min(h, 0.04 - 0.1 * sm(this.rw + 0.1, this.rw - 0.2, r));
        // Hondonada: el jardín sube suavemente alrededor del claro y sigue hasta perderse de vista
        const w = wob(x, z), o = Math.max(0, rim(x, z) + w * 1.1), back = z < 6 ? 1 : 0.45;
        if (o > 0 && e > 0 && th.cloth < 2) h += (0.13 * o * back + 0.3 * sm(0.4, 4, o) * (1 + w) + Math.sin(x * 0.9 + w * 3) * Math.cos(z * 0.8) * 0.14 * sm(0, 3, o)) * sm(0, 1.6, e);
        // Barrancos: nacen junto al sendero, se ensanchan y serpentean hacia fuera
        const j = Math.sin(x * 3.1 + z * 1.7) * 0.05 + Math.sin(z * 4.3 - x * 2.2) * 0.05, wd = 0.5 + 0.16 * Math.min(o, 5) * (1 + w * 0.5);
        let gate = 99; for (const p of this.paths) gate = Math.min(gate, Math.hypot(x - p[0][0], z - p[0][1]));
        const dp = sm(wd + 0.12, wd - 0.1, this.gd(x, z) + j) * sm(0.6, 0.85, d) * sm(0.2, 0.5, r - this.rw) * sm(1.2, 1.8, gate);
        h += (-1.15 - h) * dp;
        const q = Math.hypot(x - this.nest[0], z - this.nest[1]); return q < 2 ? Math.max(h, (H - 0.02) * sm(2, 1.3, q)) : h;
      };
      const flat = this.human.filter((q) => q[0] !== 'barco').map((q) => [q[1], q[2], raw(q[1], q[2])]);
      this.height = (x, z) => { let h = raw(x, z); for (const [a, b, y] of flat) { const q = Math.hypot(x - a, z - b); if (q < 3) h += (y - h) * sm(3, 1.3, q) * sm(0.9, 1.7, this.gd(x, z)) * sm(0.6, 1.2, this.pd(x, z)); } return h; };
      // Terreno y campo de distancias
      const W = NX + 1, D = NZ + 1, hs = new Float32Array(W * D), tex = new Uint8Array(W * D * 4), v = new Float32Array(W * D * 6), ix = new Uint32Array(NX * NZ * 6);
      for (let j = 0; j < D; j++) for (let i = 0; i < W; i++) { const x = X0 + i / S, z = Z0 + j / S, k = j * W + i; hs[k] = this.height(x, z); tex[k * 4] = Math.min(255, this.pd(x, z) * 127.5); tex[k * 4 + 1] = Math.min(255, this.rd(x, z) * 127.5); tex[k * 4 + 2] = this.cor(x, z) * 255; }
      // Oclusión: los rincones al pie de rocas y barrancos reciben menos luz
      for (let j = 0; j < D; j++) for (let i = 0; i < W; i++) { let a = 0; for (let q = 0; q < 12; q++) { const u = q * 0.5236 * 2, m = q < 6 ? 2 : 5, y = hs[Math.max(0, Math.min(D - 1, j + Math.round(Math.sin(u) * m))) * W + Math.max(0, Math.min(W - 1, i + Math.round(Math.cos(u) * m)))]; a += Math.max(0, Math.min(0.7, y - hs[j * W + i] - 0.03)); } tex[(j * W + i) * 4 + 3] = 255 * (1 - Math.min(0.62, a / 12 * 1.9)); }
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
      const th = this.th, stone = L(th.stone), dark = L('#4c3e4a'), tint = (x, z) => { const k = 0.7 + rnd() * 0.5, c = V.mul(V.lerp(stone, dark, th.cloth || th.wood ? 0 : sm(0.6, 0.8, this.cor(x, z))), k); return [...c, 1]; };
      const cliffs = (pts, w, step, river) => {
        const P = EOA.makePath(pts.map((p) => [p[0] - 0.5, p[1] - 0.5]));
        for (let d = 0.1 * 24; d < P.len; d += step * 24) for (const s of [-1, 1]) {
          const p = EOA.posAt(P, d + rnd() * 3), o = s * (w + 0.09 + rnd() * 0.05), x = p.x / 24 - p.dy * o, z = p.y / 24 + p.dx * o;
          if (x < -11 || x > 31 || z < -11 || z > 23) continue;
          const e = Math.min(this.pd(x, z) - 0.55, this.rd(x, z) - this.rw - 0.08); if (e < 0.02 || e > 0.2 || Math.hypot(x - this.nest[0], z - this.nest[1]) < 1.7) continue;
          this.put('pilar' + (1 + ((rnd() * 3) | 0)), x, z, 0.8 + rnd() * 0.45, { yaw: rnd() * 6.28, sy: river ? 0.75 : 0.85 + rnd() * 0.2, tint: tint(x, z) }, river ? -0.05 : 0);
        }
      };
      for (const p of this.paths) {
        cliffs(p, 0.55, 0.3);
      }
      // Paredes de las grietas: dos alturas de pilares que se pierden en la niebla
      for (const pts of this.gaps) { const P = EOA.makePath(pts.map((p) => [p[0] - 0.5, p[1] - 0.5])); for (let d = 0; d < P.len; d += 7.4) for (const s of [-1, 1]) { const p = EOA.posAt(P, d + rnd() * 3), o = s * (0.6 + rnd() * 0.06), x = p.x / 24 - p.dy * o, z = p.y / 24 + p.dx * o; if (this.pd(x, z) < 0.72 || this.gd(x, z) < 0.55 || this.rd(x, z) < this.rw + 0.4 || x < -4 || x > 24 || z < -4 || z > 15 || rim(x, z) > 0.8) continue; for (const y of [0, -0.62]) this.put('pilar' + (1 + ((rnd() * 3) | 0)), x, z, 0.85 + rnd() * 0.45, { yaw: rnd() * 6.28, sy: 0.85 + rnd() * 0.18, tint: tint(x, z) }, y); } }
      if (this.river) {
        cliffs(this.river, this.rw + 0.08, 0.55, true);
        for (const pts of this.paths) { const P = EOA.makePath(pts.map((p) => [p[0] - 0.5, p[1] - 0.5])); for (let d = 0; d < P.len; d += 4.4) { const p = EOA.posAt(P, d), x = p.x / 24, z = p.y / 24; if (this.rd(x, z) < this.rw + 0.32) this.put('tabla', x, z, 0.92 + rnd() * 0.12, { yaw: Math.atan2(-p.dy, p.dx) + (rnd() - 0.5) * 0.12 }, 0.03); } }
      }
      const free = (x, z, m) => this.pd(x, z) > 0.55 + m && this.rd(x, z) > this.rw + 0.15 + m && Math.hypot(x - this.nest[0], z - this.nest[1]) > 1.5 + m && this.gd(x, z) > 0.6 + m && this.height(x, z) > H - 0.12;
      this.map.paths.forEach((mp, i) => { // entradas
        const a = this.paths[i][0], b = this.paths[i][1], yaw = Math.atan2(-(b[1] - a[1]), b[0] - a[0]); if (this.paths.slice(0, i).some((p) => Math.hypot(p[0][0] - a[0], p[0][1] - a[1]) < 1)) return; this.put('portal', a[0], a[1], 0.95, { yaw }, 0.02);
        this.lights.push({ p: [a[0] + Math.sign(b[0] - a[0]) * 0.6, 0.7, a[1]], r: 3, c: hot('#c87a4a', 0.9) });
      });
      this.lights.push({ p: [this.nest[0] + (this.portrait ? 1.9 : 0), 1.1, this.nest[1] + (this.portrait ? 0 : 1.9)], r: 3.4, c: hot('#ffb870', th.night ? 2 : 0.5) });
      // Túneles: tramos de raíz hueca que tapan el sendero, con una boca a cada lado
      const R = new EOA.Game(EOA.MAPS.indexOf(this.map)); this.roofs = [];
      for (const q of R.tunnels) { const n = Math.ceil((q.b - q.a) / 11); for (let i = 0; i <= n; i++) { const d = q.a + ((q.b - q.a) * i) / n, p = EOA.posAt(q.path, d), x = p.x / 24, z = p.y / 24, yaw = Math.atan2(-p.dy, p.dx); this.roofs.push([x, z]); if (i && i < n) this.put('tunel', x, z, 1, { yaw: yaw + (i & 1 ? Math.PI : 0), sy: 0.97 + rnd() * 0.07 }, 0.02); else this.put('tunelboca', x, z, 1, { yaw: yaw + (i ? 0 : Math.PI) }, 0.02); } }
      const ob = { resina: 1, sandwich: 0.95, galleta: 0.95, fresa: 1.05, garbanzo: 1, hongo: 0.72, piedra: 0.95, hoja: 0.62, flor: 0.95 };
      // Objetos que se pueden tocar: se dibujan aparte para animarlos
      this.props = this.map.obstacles.map(([, x, z]) => ({ x: x + 0.5, z: z + 0.5, y: this.height(x + 0.5, z + 0.5), parts: [], k: 1, shake: 0 }));
      for (const [pi, [t, x, z]] of this.map.obstacles.entries()) { const add = (n, dx, dz, s) => this.props[pi].parts.push([n, dx, dz, s, rnd() * 6.28]); if ((t === 'flor' || t === 'hoja') && !th.cloth) { add(this.cor(x + 0.5, z + 0.5) > 0.62 ? 'pajas' : 'esporas', 0, 0, 1.05); continue; } const n = t === 'hongo' && th.night ? 'hongoluz' : t; add(n, 0, 0, ob[t] || 0.9); if (n === 'hongoluz' && this.lights.length < 6) this.lights.push({ p: [x + 0.5, 1.3, z + 0.5], r: 3.4, c: hot('#4affe0', 1.6) }); }
      const human = this.human;
      for (const [n, x, z, s, yaw] of human) this.put(n, x, z, s, { yaw }, n === 'barco' ? 0 : undefined);
      if (th.key === 'bosque') this.lights[this.lights.length - (this.lights.length > 5 ? 1 : 0)] = { p: [this.human[0][1], 2, -1.4], r: 8, c: hot('#7ae0d0', 1.8) };
      // Puentes de rama entre islas: solo donde sus extremos no estorban a las torres
      const grid = EOA.buildGrid(this.map), calm = (q) => { const x = Math.floor(q[0]), y = Math.floor(q[1]); return (grid[y] && grid[y][x] !== undefined && grid[y][x] !== '') || Math.hypot(q[0] - x - 0.5, q[1] - y - 0.5) > 0.56; }; this.spans = []; this.decks = []; // decks: puentes sobre el sendero, los jefes los rompen
      for (const [pts, gapped] of [...this.gaps.map((p) => [p, 1]), ...this.paths.map((p) => [p, 0])]) { const P = EOA.makePath(pts.map((p) => [p[0] - 0.5, p[1] - 0.5])); let n = 0; for (let d = gapped ? 24 : 110; d < P.len - (gapped ? 24 : 60) && n < (gapped ? 1 : 3); d += 3) { const p = EOA.posAt(P, d), x = p.x / 24, z = p.y / 24, a = [x - p.dy * 0.9, z + p.dx * 0.9], b = [x + p.dy * 0.9, z - p.dx * 0.9]; if (this.spans.some((q) => Math.hypot(q[0] - x, q[1] - z) < 3.6) || this.roofs.some((q) => Math.hypot(q[0] - x, q[1] - z) < 1.5) || this.rd(x, z) < this.rw + 1.3 || [a, b].some((q) => q[0] < 0 || q[0] > 20 || q[1] < 0 || q[1] > 12 || Math.hypot(q[0] - this.nest[0], q[1] - this.nest[1]) < 2 || this.height(...q) < H - 0.06 || !calm(q))) continue; n++; this.spans.push([x, z]); const yaw = Math.atan2(-p.dx, -p.dy); const kind = SPAN[th.key], name = kind[this.spans.length % kind.length]; if (gapped) this.put(name, x, z, 1, { yaw }, H); else this.decks.push({ x, z, yaw, name }); } }
      // Matas de hierba alta alrededor: para una hormiga, eso es un bosque
      if (!th.cloth) for (let k = 0, m = 0; k < 320 && m < 12; k++) { const x = -7 + rnd() * 34, z = -7 + rnd() * 21, o = rim(x, z), front = this.portrait ? x > 20.5 : z > 12; if (o < 0.9 || o > 6 || front || (x > -0.5 && x < 20.5 && z > -0.5) || this.height(x, z) < H - 0.1 || human.some((h) => Math.hypot(h[1] - x, h[2] - z) < 2.6) || this.paths.some((p) => Math.hypot(p[0][0] - x, p[0][1] - z) < 2.8) || this.rd(x, z) < this.rw + 1.6) continue; m++; for (let i = 0; i < 3; i++) { const a = i * 2.1 + rnd(), q = 0.55; this.put(this.tree(x, z), x + Math.cos(a) * q, z + Math.sin(a) * q, 0.8 + rnd() * 0.45, { yaw: rnd() * 6.28 }); } }
      // Plantas grandes alrededor; bajas delante de la cámara
      const taken = this.map.obstacles.map((o) => [o[1] + 0.5, o[2] + 0.5]).concat(human.flatMap(([, x, z]) => [[x, z], [x - 1.1, z], [x + 1.1, z], [x, z + 1], [x - 2, z + 0.3], [x + 2, z + 0.3]])); let n = 0;
      const leaves = []; for (let k = 0; k < 2600 && n < 190; k++) {
        const x = -9 + rnd() * 38, z = -9 + rnd() * 28, o = rim(x, z), inside = x > -0.4 && x < 20.4 && z > -0.4 && z < 12.4, front = this.portrait ? x > 20 : z > 11.8; if (inside || o < -0.6 || !free(x, z, 0.35)) continue;
        const portal = this.paths.some((p) => Math.hypot(p[0][0] - x, p[0][1] - z) < 1.9), co = th.cloth ? 0 : this.cor(x, z), far = o > 3.2, room = far ? 1.3 : 0.7; if (portal || taken.some((t) => Math.hypot(t[0] - x, t[1] - z) < room)) continue; taken.push([x, z]); n++;
        // Cuanto más lejos del claro, más alta la vegetación: es un jardín visto de cerca, no una maqueta
        const tall = z < -1.5 || x < -2.5 || x > 22.5, giant = far && !th.cloth && rnd() < 0.4, low = !giant && (front || rnd() < 0.4), dry = co > 0.56, list = giant ? (front || !tall ? ['hoja', 'trebol'] : dry ? ['paja', 'paja', 'hoja'] : th.night ? ['brizna', 'trebol', 'hongoluz'] : ['brizna', 'trebol', 'flor', 'brizna']) : low ? th.low : th.big;
        const l2 = giant ? list : co > 0.72 ? ['terron', 'terron', 'piedra', low ? 'guija' : 'pajas'] : dry ? (low ? ['terron', 'semilla', 'hoja'] : ['hoja', 'pajas', 'piedra', 'terron']) : list, s = giant ? 1 : 0.85 + Math.max(0, Math.min(o, 5)) * 0.06;
        let name = l2[(rnd() * l2.length) | 0]; if (name === 'hoja') { if (leaves.some((q) => Math.hypot(q[0] - x, q[1] - z) < 4.5)) name = th.cloth ? 'migaja' : 'guija'; else leaves.push([x, z]); } this.put(name, x, z, s * (0.8 + rnd() * 0.5) * ({ trebol: 1.7, flor: 2.4, hoja: 1.7, hongoluz: giant ? 1.8 : 1 }[name] || 1), { yaw: rnd() * 6.28 });
      }
      this.tufts = [];
      if (!th.cloth) for (let k = 0; k < 1500; k++) { const x = -7 + rnd() * 34, z = -7 + rnd() * 24; if (!free(x, z, 0.12) || Math.sin(x * 1.1) * Math.cos(z * 1.3) + rnd() * 1.3 < 0.25) continue; const r = 0.8 + rnd() * 0.5, q = this.turf(x, z); this.tufts.push(['tuft', x, z, this.height(x, z) - 0.02, 0.65 + rnd() * 0.65, { yaw: rnd() * 6.28, tint: [q[0] * r, q[1] * r, q[2] * r, th.night ? 0.8 : 0.35] }]); }
      // Hierba que cuelga del borde de las mesetas
      if (!th.cloth) for (const pts of this.paths.concat(this.gaps)) { const P = EOA.makePath(pts.map((p) => [p[0] - 0.5, p[1] - 0.5])); for (let d = 4; d < P.len; d += 4.5) for (const s of [-1, 1]) { const p = EOA.posAt(P, d + rnd() * 4), o = s * (0.74 + rnd() * 0.14), x = p.x / 24 - p.dy * o, z = p.y / 24 + p.dx * o; if (this.pd(x, z) < 0.7 || this.gd(x, z) < 0.68 || this.rd(x, z) < this.rw + 0.25 || this.height(x, z) < H - 0.1) continue; const q = V.mul(this.turf(x, z), 0.85 + rnd() * 0.5); this.tufts.push(['tuft', x, z, H - 0.03, 0.85 + rnd() * 0.5, { yaw: rnd() * 6.28, tint: [...q, 0.6] }]); } }
      for (let k = 0; k < 170; k++) { const x = -6 + rnd() * 32, z = -5 + rnd() * 22; if (!free(x, z, 0.16)) continue; this.tufts.push([th.cloth || rnd() < 0.8 ? 'guija' : 'semilla', x, z, this.height(x, z), 0.6 + rnd() * 0.6, { yaw: rnd() * 6.28, tint: th.soil ? [...L('#5e4a3c'), 0.85] : th.cloth ? [...L('#d8a058'), 0.8] : null }]); }
      for (const pts of this.paths) for (let k = 0; k < 46; k++) { const P = EOA.makePath(pts.map((p) => [p[0] - 0.5, p[1] - 0.5])), p = EOA.posAt(P, rnd() * P.len), o = (rnd() < 0.5 ? -1 : 1) * (0.3 + rnd() * 0.18), x = p.x / 24 - p.dy * o, z = p.y / 24 + p.dx * o; if (this.rd(x, z) > this.rw + 0.3) this.put('guija', x, z, 0.5 + rnd() * 0.7, { yaw: rnd() * 6, tint: [...L(th.d[1]), 0.6] }, 0.01); }
      this.fixed = Object.entries(this.sets).map(([name, a]) => { const q = this.gl.batch(this.gl.model(name)); for (const [x, y, z, s, o] of a) GL.put(q, x, y, z, s, o); this.gl.upload(q, this.gl.g.STATIC_DRAW); return q; });
      this.base = this.gl.bake(Math.round(((NX + 1) / S) * 64), Math.round(((NZ + 1) / S) * 64), (g, u) => this.colors(g, u));
      this.soft = {}; for (const n of ['tuft', 'semilla', 'guija']) this.soft[n] = this.gl.batch(this.gl.model(n));
    }
    /* Color de la hierba y árbol propio de cada zona */
    turf(x, z) { const c = this.cor(x, z), th = this.th; return V.lerp(V.lerp(L(th.g[2]), L('#a86a30'), sm(0.5, 0.66, c)), L('#5a3430'), sm(0.7, 0.8, c)); }
    tree(x, z) { const c = this.cor(x, z); return c > 0.56 ? 'paja' : 'brizna'; }
    /* Quita las briznas de las casillas ocupadas y actualiza la rejilla de construcción */
    sync(towers, game, type, mover) {
      const used = new Set(towers.map((t) => t.tx + ',' + t.ty)), g = this.gl.g; for (const k in this.soft) this.soft[k].n = 0;
      let i = 0; const den = this.dens === undefined ? 1 : this.dens;
      for (const [n, x, z, y, s, o] of this.tufts) if ((i++ * 0.618) % 1 < den && !used.has(Math.floor(x) + ',' + Math.floor(z))) GL.put(this.soft[n], x, y, z, s, o);
      for (const k in this.soft) { this.gl.upload(this.soft[k], g.STATIC_DRAW); if (this.soft[k].vis) this.soft[k].vis.key = null; }
      if (game) { const d = new Uint8Array(240); for (let y = 0; y < 12; y++) for (let x = 0; x < 20; x++) d[y * 20 + x] = (mover ? game.canGo(mover, x, y) : game.canPlace(x, y, type)) ? 255 : 0; g.activeTexture(g.TEXTURE2); g.bindTexture(g.TEXTURE_2D, this.grid); g.pixelStorei(g.UNPACK_ALIGNMENT, 1); g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, 20, 12, g.RED, g.UNSIGNED_BYTE, d); }
      for (const k in this.soft) this.soft[k].noCast = true;
      this.statics = this.fixed.concat(Object.values(this.soft));
    }
    colors(g, u) {
      const th = this.th; g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, this.field); g.activeTexture(g.TEXTURE2); g.bindTexture(g.TEXTURE_2D, this.grid); g.uniform1i(u.uField, 1); g.uniform1i(u.uGrid, 2);
      g.uniform4f(u.uFR, X0 - 0.5 / S, Z0 - 0.5 / S, (NX + 1) / S, (NZ + 1) / S); th.g.forEach((c, i) => g.uniform3fv(u['uG' + (i + 1)], L(c))); th.d.forEach((c, i) => g.uniform3fv(u['uD' + (i + 1)], L(c))); g.uniform3fv(u.uRock, L(th.rock)); g.uniform3fv(u.uStone, L(th.stone)); g.uniform3fv(u.uAu, L(th.night ? '#6a5040' : '#7a5632')); g.uniform3fv(u.uBu, L(th.cloth ? '#5a3a28' : '#4a2e2e'));
      g.uniform1f(u.uCloth, th.soil ? 4 : th.wood ? 3 : th.cloth); g.uniform1f(u.uRW, this.rw);
    }
    draw(g, u, o = {}) {
      this.colors(g, u); g.activeTexture(g.TEXTURE5); g.bindTexture(g.TEXTURE_2D, this.base); g.uniform1i(u.uBase, 5); g.uniform1f(u.uGridOn, o.grid ? 1 : 0);
      const r = new Float32Array(8), c = new Float32Array(6); (o.rings || []).forEach((q, i) => { r.set([q.x, q.z, q.r, q.a], i * 4); c.set(q.c, i * 3); }); g.uniform4fv(u.uRing, r); g.uniform3fv(u.uRingC, c); g.uniform4fv(u.uHov, o.hover || [0, 0, 0, 0]);
      g.bindVertexArray(this.vao); g.drawElements(g.TRIANGLES, this.count, g.UNSIGNED_INT, 0);
    }
    dispose() { const g = this.gl.g; for (const q of this.statics) this.gl.freeBatch(q); g.deleteVertexArray(this.vao); g.deleteBuffer(this.vb); g.deleteBuffer(this.ib); g.deleteTexture(this.field); g.deleteTexture(this.base); g.deleteTexture(this.grid); }
  }
  EOA.World = World;
})(window);
