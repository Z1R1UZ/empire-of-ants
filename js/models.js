/* Modelos 3D por código. Todo mira hacia +X; el suelo está en y = 0. */
(function (root) {
  'use strict';
  const EOA = root.EOA, PI = Math.PI, INK = '#1c1412';
  const WOOD = '#8a5a34', WOOD2 = '#a87444', CUT = '#e0b980', BARK = '#5f3d26', SILK = '#f4f1e6', THORN = '#a8483c', LEAF = '#6fa52c', LEAF2 = '#a9cf4e', STONE = '#8d8c86';

  /* ---------- piezas naturales ---------- */
  const twig = (b, p, q, r = 0.03, c = WOOD, o = {}) => b.tube([p, EOA.V.add(EOA.V.lerp(p, q, 0.5), [0, r * 0.5, 0]), q], [r * 1.1, r * 0.9, r], c, { cap: CUT, s: o.s || 7 });
  const thorn = (b, p, q, r = 0.045, c = THORN, tip = '#f0d2b0') => b.tube([p, EOA.V.lerp(p, q, 0.55), q], [r, r * 0.6, 0.003], c, { col2: tip, gl: 0.5, s: 8 });
  const lash = (b, p, r, c = SILK) => { b.ell(p[0], p[1], p[2], r, r * 0.8, r, c, { s: 8, gl: 0.2 }); };
  const berry = (b, p, r, c = '#c22a35') => { b.ell(p[0], p[1], p[2], r, r, r, c, { gl: 1 }); };
  function acorn(b, x, y, z, s, cap = true) {
    b.ell(x, y, z, 0.16 * s, 0.2 * s, 0.16 * s, '#b9773a', { gl: 0.8 }); b.tube([[x, y - 0.18 * s, z], [x, y - 0.25 * s, z]], [0.03 * s, 0.002], '#7a4a20');
    if (cap) acornCap(b, x, y + 0.08 * s, z, s * 1.05);
  }
  function acornCap(b, x, y, z, s) { b.ell(x, y, z, 0.19 * s, 0.13 * s, 0.19 * s, (nx, ny, nz) => (Math.sin(ny * 22) * Math.sin(Math.atan2(nz, nx) * 9) > 0 ? '#8a6238' : '#65421f'), { gl: 0.1 }); twig(b, [x, y + 0.1 * s, z], [x - 0.03 * s, y + 0.23 * s, z], 0.025 * s, BARK); }
  function bow(b, x, y, z, w, r = 0.035, c = WOOD2) { // arco horizontal en Z con cuerda de seda
    const p = []; for (let i = 0; i <= 8; i++) { const k = i / 4 - 1; p.push([x - Math.abs(k) ** 1.7 * w * 0.55, y, z + k * w]); }
    b.tube(p, p.map((_, i) => r * (1.25 - Math.abs(i - 4) * 0.16)), c, { cap: CUT }); lash(b, [x, y, z], r * 1.9);
    b.tube([p[0], [x - w * 0.95, y, z], p[8]], 0.009, SILK, { s: 4 });
  }
  function banner(b, x, y, z, c, s = 1) { s *= 0.72; twig(b, [x, y, z], [x, y + 0.95 * s, z], 0.025 * s); b.anim(2, [0, 1, 0], [x, y, z], 0.16, 1, () => b.leaf([x, y + 0.8 * s, z], PI, 0.5 * s, 0.17 * s, c, { drop: 0.1, vein: SILK })); berry(b, [x, y + 0.98 * s, z], 0.045 * s, '#ffc94a'); }

  /* ---------- hormiga ---------- */
  const PAL = { reina: ['#8a3a1a', '#3a1408'], obrera: ['#a4501f', '#4a210f'], soldado: ['#a02418', '#3c0f0b'], tejedora: ['#86982e', '#3c4616'], acida: ['#7a4c9a', '#33204a'], fuego: ['#d0581a', '#5a1f0b'], bala: ['#4a5670', '#222838'], pastora: ['#c08c3e', '#5e421c'], mini: ['#8a4822', '#40200f'], swarm: ['#a42a1c', '#430f0b'] };
  const eye = (b, x, y, z, r) => b.ell(x - r * 0.15, y, z, r * 0.8, r * 0.85, r * 0.6, '#0c0a09', { s: 9, gl: 2.4 });
  function legs(b, hips, c, r = 0.026) {
    hips.forEach(([x, y, k, fx, fz], i) => { for (const s of [-1, 1]) b.anim(0, [0, 1, 0], [x, y, 0], 0.42, (i + (s > 0 ? 1 : 0)) * PI, () => b.tube([[x, y, s * 0.07], [x + (fx - x) * 0.4, y + k, s * fz * 0.62], [fx, 0.02, s * fz], [fx + 0.05, 0, s * (fz + 0.03)]], [r * 1.35, r * 1.1, r * 0.75, r * 0.5], c, { s: 6, gl: 0.4 })); });
  }
  function antennae(b, x, y, c, s = 1) {
    for (const k of [-1, 1]) b.anim(2, [0, 0, 1], [x, y, 0], 0.14, k, () => { b.tube([[x, y, k * 0.06 * s], [x + 0.1 * s, y + 0.24 * s, k * 0.13 * s], [x + 0.34 * s, y + 0.25 * s, k * 0.2 * s]], [0.016 * s, 0.013 * s, 0.012 * s], c, { s: 5 }); b.ell(x + 0.35 * s, y + 0.25 * s, k * 0.2 * s, 0.025 * s, 0.02 * s, 0.02 * s, c, { s: 6 }); });
  }
  function helmet(b, h) {
    if (h === 'bellota') { acornCap(b, 0.2, 0.9, 0, 1.25); return; }
    b.ell(0.18, 0.88, 0, 0.23, 0.17, 0.22, (x, y, z) => (Math.abs(z) < 0.12 ? '#6b4a28' : '#b98a52'), { gl: 0.3 }); // cáscara de nuez con cuernos de espina
    for (const s of [-1, 1]) thorn(b, [0.16, 0.95, s * 0.17], [0.2, 1.22, s * 0.32], 0.05, h === 'cuerno' ? '#e8dcc0' : THORN);
  }
  function ant(b, kind, o = {}) {
    const [c, d] = PAL[kind], ab = o.ab || 1;
    b.push().rz(o.lift ? o.lift * 0.7 : 0.05); b.ell(-0.5, 0.37, 0, 0.36 * ab, 0.21 * ab, 0.22 * ab, (x) => { const k = Math.sin(x * 11 + 0.6); return k > 0.72 ? (o.stripe || d) : k > 0.45 ? d : c; }, { s: 20, gl: 1.5 }); b.pop();
    b.ell(-0.12, 0.35, 0, 0.055, 0.085, 0.05, d, { s: 9, gl: 1 }); b.ell(-0.2, 0.34, 0, 0.05, 0.06, 0.05, c, { s: 8, gl: 1 });
    b.push().move(0.03, 0.45, 0).rz(0.7); b.ell(-0.07, 0, 0, 0.15, 0.1, 0.105, d, { gl: 1.2 }); b.ell(0.1, 0.02, 0, 0.15, 0.125, 0.125, c, { gl: 1.2 }); b.pop();
    b.push().move(0.24, 0.7, 0).rz(-0.42); b.ell(-0.03, 0.01, 0, 0.15, 0.115, 0.155, c, { s: 18, gl: 1.3 }); b.ell(0.09, -0.01, 0, 0.1, 0.085, 0.105, c, { s: 14, gl: 1.3 }); for (const s of [-1, 1]) b.ell(0.03, 0.045, s * 0.128, 0.045, 0.032, 0.022, '#0c0a09', { s: 9, gl: 2.6 }); b.pop();
    const j = (o.jaw || 1) * 1.15; for (const s of [-1, 1]) b.anim(1, [0, 1, 0], [0.36, 0.63, s * 0.07], s * -0.4, 0, () => b.tube([[0.35, 0.64, s * 0.07], [0.35 + 0.1 * j, 0.6, s * (0.07 + 0.055 * j)], [0.35 + 0.18 * j, 0.575, s * 0.015]], [0.03 * j, 0.022 * j, 0.003], d, { gl: 1.4 }));
    for (const k of [-1, 1]) b.anim(2, [0, 0, 1], [0.32, 0.74, 0], 0.14, k, () => b.tube([[0.32, 0.74, k * 0.05], [0.4, 0.95, k * 0.15], [0.56, 0.93, k * 0.2], [0.72, 0.84, k * 0.24]], [0.014, 0.011, 0.014, 0.017], d, { s: 5, gl: 0.8 }));
    legs(b, [[-0.08, 0.36, 0.3, -0.56, 0.5], [0.04, 0.38, 0.3, 0.16, 0.6]], d, 0.021);
    if (o.helmet) { b.push().move(0.07, 0.13, 0).scale(0.72); helmet(b, o.helmet); b.pop(); }
    if (o.armor) { b.push().move(0.05, 0.47, 0).rz(0.7); b.ell(0.02, 0.01, 0, 0.19, 0.145, 0.15, (x) => (Math.sin(x * 14) > 0.2 ? '#7d6340' : '#4a3823'), { gl: 0.35 }); b.pop(); }
    if (o.arms !== false) b.anim(1, [0, 0, 1], [0.12, 0.54, 0], o.swing === undefined ? -0.9 : o.swing, 0, () => { for (const s of [-1, 1]) b.tube([[0.12, 0.53, s * 0.09], [0.26, 0.44, s * 0.25], [0.44, 0.52, s * (o.grip || 0.13)]], [0.026, 0.02, 0.016], d, { gl: 1 }); if (o.hand) o.hand(b); });
    if (o.after) o.after(b);
  }

  /* ---------- armas: [nivel 1, 2, 3, élite A, élite B] ---------- */
  const H = [0.46, 0.53, 0.13], sling = (b, big) => {
    twig(b, [0.46, 0.3, 0.13], [0.46, 0.68, 0.13], 0.034 * big); twig(b, [0.46, 0.66, 0.13], [0.46, 0.92 * big, 0.31], 0.028 * big); twig(b, [0.46, 0.66, 0.13], [0.46, 0.92 * big, -0.05], 0.028 * big);
    b.tube([[0.46, 0.9 * big, 0.31], [0.24, 0.8, 0.13], [0.46, 0.9 * big, -0.05]], 0.013, '#d8e0a0', { s: 4 }); b.rock(0.25, 0.8, 0.13, 0.07, 0.07, 0.07, STONE, 3); lash(b, [0.46, 0.67, 0.13], 0.05);
  };
  const spear = (b, len, tip) => { twig(b, [0.02, 0.36, 0.2], [0.46 + len, 0.62, 0.12], 0.028); lash(b, [0.46 + len, 0.62, 0.12], 0.045); tip(b, 0.46 + len, 0.62, 0.12); };
  const shield = (b, c, s = 1) => b.ell(0.52, 0.5, -0.26, 0.07 * s, 0.25 * s, 0.2 * s, (x, y, z) => (Math.abs(Math.sin(Math.atan2(y, z) * 4)) < 0.35 ? '#6b4626' : c), { gl: 0.4 });
  const crossbow = (b, s, y = 0.55, ammo = 1, c) => {
    twig(b, [0.05, y, 0], [0.05 + 0.8 * s, y + 0.03, 0], 0.045 * s, WOOD); bow(b, 0.05 + 0.7 * s, y + 0.05 * s, 0, 0.42 * s, 0.034 * s, c);
    for (let i = 0; i < ammo; i++) { const z = (i - (ammo - 1) / 2) * 0.08; thorn(b, [0.1, y + 0.09 * s, z], [0.1 + 1.0 * s, y + 0.1 * s, z], 0.036 * s, ammo > 1 ? '#5c7a2a' : THORN); }
  };
  const legsOf = (b, x, y, s) => { for (const [i, k] of [[-1, -1], [-1, 1], [1, 0]]) twig(b, [x, y, 0], [x + i * 0.24 * s, 0, k * 0.26 * s], 0.036 * s); lash(b, [x, y, 0], 0.07 * s); };
  const WEAPON = {
    obrera: [
      [{ hand: (b) => { b.tube([[0.44, 0.53, 0.13], [0.55, 0.36, 0.2], [0.64, 0.24, 0.2]], 0.013, '#a9cf4e', { s: 4 }); b.rock(0.66, 0.2, 0.2, 0.09, 0.08, 0.09, STONE, 4); } }],
      [{ hand: (b) => sling(b, 1.05), swing: 0.35 }],
      [{ hand: (b) => { b.push().move(0.5, 0.56, 0.1).rx(PI / 2); bow(b, 0.1, 0, 0, 0.46, 0.038); b.pop(); thorn(b, [0.2, 0.56, 0.1], [0.95, 0.58, 0.1], 0.03); }, swing: 0.12 }],
      [{ hand: (b) => crossbow(b, 0.95, 0.54, 4), helmet: 'bellota', armor: 1, swing: 0.12 }],
      [{ hand: (b) => { b.push().move(0.5, 0.56, 0.1).rx(PI / 2); bow(b, 0.1, 0, 0, 0.52, 0.042); b.pop(); thorn(b, [0.2, 0.56, 0.1], [1.05, 0.58, 0.1], 0.034); }, armor: 1, swing: 0.12, after: (b) => banner(b, -0.3, 0.5, -0.2, '#ffc94a', 1.05) }],
    ],
    soldado: [
      [{ jaw: 1.5, hand: (b) => spear(b, 0.42, (q, x, y, z) => thorn(q, [x, y, z], [x + 0.32, y + 0.1, z], 0.06)) }],
      [{ jaw: 1.5, helmet: 'bellota', hand: (b) => { spear(b, 0.42, (q, x, y, z) => { thorn(q, [x, y, z], [x + 0.36, y + 0.1, z], 0.07); thorn(q, [x, y, z], [x + 0.12, y + 0.2, z], 0.04); }); shield(b, '#c79a5c'); } }],
      [{ jaw: 1.6, helmet: 'nuez', armor: 1, hand: (b) => { twig(b, [0.2, 0.36, 0.14], [0.78, 0.98, 0.14], 0.036); b.push().move(0.74, 0.96, 0.14).rz(0.8); b.rock(0.06, -0.14, 0, 0.13, 0.24, 0.05, '#77818c', 7, 0.35, { gl: 1 }); b.pop(); lash(b, [0.73, 0.92, 0.14], 0.07); shield(b, '#a8703c', 1.15); } }],
      [{ jaw: 2.6, ab: 1.1, helmet: 'cuerno', armor: 1, swing: -1.3, hand: (b) => { twig(b, [0.16, 0.34, 0.1], [0.72, 1.06, 0.1], 0.045); b.push().move(0.8, 1.15, 0.1).rz(-0.7); acorn(b, 0, 0, 0, 1.5); for (let i = 0; i < 6; i++) { const a = i * PI / 3; thorn(b, [Math.cos(a) * 0.2, 0, Math.sin(a) * 0.2], [Math.cos(a) * 0.4, 0.02, Math.sin(a) * 0.4], 0.05); } b.pop(); } }],
      [{ jaw: 1.7, helmet: 'nuez', armor: 1, hand: (b) => { for (const s of [-1, 1]) { twig(b, [0.36, 0.5, s * 0.16], [0.52, 0.58, s * 0.2], 0.036); b.tube([[0.52, 0.58, s * 0.2], [0.8, 0.8, s * 0.32], [0.98, 1.12, s * 0.3]], [0.07, 0.055, 0.003], THORN, { col2: '#ffe2b8', gl: 0.9 }); } } }],
    ],
    tejedora: [
      [{ lift: 0.35, hand: (b) => { lash(b, [0.54, 0.56, 0], 0.13); for (let i = 0; i < 3; i++) b.tube([[0.42, 0.5 + i * 0.05, -0.1], [0.67, 0.55 + i * 0.03, 0], [0.42, 0.52 + i * 0.05, 0.1]], 0.008, '#ffffff', { s: 4 }); } }],
      [{ lift: 0.35, hand: (b) => { twig(b, [0.3, 0.38, 0.12], [0.62, 0.94, 0.12], 0.03); lash(b, [0.63, 0.98, 0.12], 0.15); b.tube([[0.63, 0.85, 0.12], [0.75, 0.6, 0.2], [0.7, 0.4, 0.2]], 0.01, '#ffffff', { s: 4 }); } }],
      [{ lift: 0.35, swing: 0.15, hand: (b) => { crossbow(b, 0.8, 0.54, 0); lash(b, [0.62, 0.64, 0], 0.13); } }],
      [{ lift: 0.35, ab: 1.15, armor: 1, swing: 0.15, hand: (b) => { crossbow(b, 1.05, 0.54, 0); lash(b, [0.75, 0.68, 0], 0.19); berry(b, [0.75, 0.7, 0], 0.12, '#f4e08a'); }, after: (b) => { for (const s of [-1, 1]) lash(b, [-0.2, 0.75, s * 0.2], 0.12); } }],
      [{ lift: 0.35, helmet: 'nuez', armor: 1, hand: (b) => { const c = [0.72, 0.8, 0.1]; twig(b, [0.3, 0.42, 0.1], c, 0.034); const ring = []; for (let i = 0; i <= 12; i++) { const a = i * PI / 6; ring.push([c[0] + 0.1, c[1] + Math.sin(a) * 0.32, c[2] + Math.cos(a) * 0.32]); } b.tube(ring, 0.028, WOOD2); for (let i = 0; i < 4; i++) { const a = i * PI / 4, p = [c[0] + 0.1, c[1] + Math.sin(a) * 0.3, c[2] + Math.cos(a) * 0.3], q = [c[0] + 0.1, c[1] - Math.sin(a) * 0.3, c[2] - Math.cos(a) * 0.3]; b.tube([p, q], 0.01, '#ffffff', { s: 4 }); } for (const r of [0.12, 0.21]) b.tube(ring.map((p) => [p[0], c[1] + (p[1] - c[1]) * r / 0.32, c[2] + (p[2] - c[2]) * r / 0.32]), 0.009, '#ffffff', { s: 4 }); } }],
    ],
    acida: (() => {
      const pipe = (b, r, l, c) => { b.tube([[0.28, 0.6, 0], [0.28 + l * 0.5, 0.63, 0], [0.28 + l, 0.67, 0]], [r, r * 0.95, r * 1.15], c, { cap: '#29331a', gl: 0.4 }); for (let i = 1; i < 4; i++) b.ell(0.28 + (l * i) / 4, 0.6 + 0.018 * i, 0, 0.02, r * 1.25, r * 1.25, '#d9c06a', { s: 9 }); };
      const flower = (b, s, c, x = 0.9) => { for (let i = 0; i < 6; i++) { const a = i * PI / 3; b.surf((u, v) => { const w = (v - 0.5) * 0.9 * Math.sin(PI * Math.min(1, u * 0.85 + 0.12)), q = a + w, r = 0.05 + u * u * 0.24; return [x + u * 0.36 * s, 0.66 + Math.sin(q) * r * s, Math.cos(q) * r * s]; }, 6, 4, (u) => (u < 0.3 ? '#e6f28a' : c), { gl: 0.15 }); } b.ell(x + 0.1, 0.66, 0, 0.07 * s, 0.07 * s, 0.07 * s, '#c8ff3a', { em: 0.8 }); };
      const sac = (b) => { b.ell(-0.14, 0.78, 0, 0.17, 0.2, 0.17, '#b4ee2c', { em: 0.45, gl: 1.4 }); b.tube([[-0.1, 0.9, 0], [0.1, 1.08, 0.12], [0.36, 0.72, 0.06]], 0.025, LEAF); };
      return [
        [{ lift: 0.5, glow: '#b4ee2c', hand: (b) => { b.ell(0.58, 0.56, 0, 0.12, 0.12, 0.12, '#b4ee2c', { em: 0.5, gl: 1.4 }); b.leaf([0.4, 0.44, 0], 0, 0.36, 0.16, LEAF, { up: 0, drop: -0.06, fold: 0.5 }); } }],
        [{ lift: 0.5, glow: '#b4ee2c', swing: 0.15, hand: (b) => pipe(b, 0.055, 0.7, '#9cb84a') }],
        [{ lift: 0.5, glow: '#b4ee2c', swing: 0.15, hand: (b) => { pipe(b, 0.07, 0.6, '#9cb84a'); flower(b, 0.95, '#c07ad8', 0.84); }, after: sac }],
        [{ lift: 0.5, ab: 1.1, glow: '#e4ff3a', helmet: 'cuerno', armor: 1, swing: 0.15, hand: (b) => { pipe(b, 0.08, 0.6, '#9cb84a'); flower(b, 1.15, '#e2503c', 0.84); }, after: sac }],
        [{ lift: 0.5, ab: 1.1, glow: '#b4ee2c', helmet: 'nuez', armor: 1, swing: 0.15, hand: (b) => { pipe(b, 0.06, 0.55, '#9cb84a'); for (const z of [-0.12, 0, 0.12]) b.ell(0.9, 0.66, z * 1.4, 0.15, 0.13, 0.1, '#d8d0b0', { gl: 0.1 }); b.ell(0.86, 0.72, 0, 0.13, 0.13, 0.24, '#8fd02a', { em: 0.3 }); }, after: sac }],
      ];
    })(),
    fuego: (() => {
      const flame = (b, x, y, z, s) => { for (const [k, c, e] of [[1, '#ff5a14', 0.9], [0.62, '#ffd23f', 1.2]]) b.anim(2, [0, 0, 1], [x, y, z], 0.2, k * 4, () => b.tube([[x, y - 0.06 * s, z], [x, y + 0.08 * s * k, z], [x, y + 0.36 * s * k, z]], [0.05 * s * k, 0.11 * s * k, 0.002], c, { em: e })); };
      const nut = (b, x, y, z, s, c = '#a06a34') => { b.push().move(x, y, z).rz(0.75); b.ell(0, 0, 0, 0.27 * s, 0.23 * s, 0.23 * s, (nx, ny, nz) => (nx > 0.72 ? '#2a1408' : Math.sin(Math.atan2(nz, ny) * 8) > 0.3 ? c : '#74481f'), { s: 20, gl: 0.3 }); b.tube([[0.16 * s, 0, 0], [0.3 * s, 0, 0]], [0.18 * s, 0.17 * s], '#5a3416', { cap: '#ff7a1c', s: 12 }); b.ell(0.29 * s, 0, 0, 0.03, 0.14 * s, 0.14 * s, '#ff8a2a', { em: 0.9 }); b.pop(); };
      return [
        [{ stripe: '#ffb02e', hand: (b) => { twig(b, [0.36, 0.34, 0.13], [0.58, 0.86, 0.13], 0.036); b.ell(0.59, 0.9, 0.13, 0.075, 0.08, 0.075, '#d8902c', { gl: 1.2, em: 0.2 }); flame(b, 0.6, 0.98, 0.13, 0.9); } }],
        [{ stripe: '#ffb02e', swing: 1.1, hand: (b) => { twig(b, [0.2, 0.36, 0.05], [0.7, 0.86, 0.05], 0.04); b.ell(0.76, 0.93, 0.05, 0.17, 0.08, 0.17, '#b98a52'); berry(b, [0.76, 1.03, 0.05], 0.13, '#e8451c'); flame(b, 0.76, 1.13, 0.05, 0.7); } }],
        [{ stripe: '#ffb02e', helmet: 'bellota', armor: 1, arms: true, swing: 0.1, after: (b) => { nut(b, 0.68, 0.42, 0, 1.05); for (const s of [-1, 1]) twig(b, [0.45, 0.06, s * 0.22], [0.9, 0.1, s * 0.22], 0.05); } }],
        [{ stripe: '#fff0a0', ab: 1.1, helmet: 'cuerno', armor: 1, swing: 0.1, after: (b) => { nut(b, 0.74, 0.48, 0, 1.4, '#b87a3a'); for (const s of [-1, 1]) { twig(b, [0.42, 0.06, s * 0.28], [1.05, 0.1, s * 0.28], 0.06); thorn(b, [0.9, 0.1, s * 0.3], [1.15, 0.3, s * 0.4], 0.05); } } }],
        [{ stripe: '#fff0a0', ab: 1.1, helmet: 'nuez', armor: 1, swing: -0.6, hand: (b) => { for (const s of [-1, 1]) { twig(b, [0.4, 0.4, s * 0.16], [0.72, 0.84, s * 0.3], 0.036); b.ell(0.74, 0.88, s * 0.31, 0.08, 0.08, 0.08, '#e87a1c', { em: 0.5 }); flame(b, 0.75, 0.95, s * 0.31, 1.15); } } }],
      ];
    })(),
    bala: (() => {
      const big = (s, ammo, tipC) => ({ swing: 0.08, arms: true, after: (b) => { b.push().move(0.42, 0, 0); legsOf(b, 0.1, 0.42 * s, s); b.push().move(-0.3, 0, 0); crossbow(b, 1.05 * s, 0.5 * s, ammo, tipC); b.pop(); b.pop(); } });
      return [
        [{ stripe: '#e0a832', swing: 0.12, hand: (b) => crossbow(b, 0.72, 0.54) }],
        [{ stripe: '#e0a832', helmet: 'bellota', swing: 0.12, hand: (b) => crossbow(b, 0.95, 0.54) }],
        [Object.assign({ stripe: '#e0a832', helmet: 'nuez', armor: 1 }, big(1.05, 1))],
        [Object.assign({ stripe: '#ffc94a', ab: 1.12, helmet: 'cuerno', armor: 1 }, big(1.35, 1, '#6b3a20'))],
        [Object.assign({ stripe: '#5ad0e0', ab: 1.12, helmet: 'nuez', armor: 1 }, big(1.12, 2, '#3a7a70'))],
      ];
    })(),
    pastora: (() => {
      const aphid = (b, x, z, s = 1, c = '#a9d84e') => { b.push().move(x, 0, z).scale(s); b.ell(0, 0.14, 0, 0.15, 0.12, 0.12, c, { gl: 0.7 }); b.ell(0.14, 0.13, 0, 0.07, 0.065, 0.065, '#8cba38'); eye(b, 0.19, 0.15, 0.035, 0.022); eye(b, 0.19, 0.15, -0.035, 0.022); for (const s2 of [-1, 1]) { b.tube([[-0.1, 0.2, s2 * 0.05], [-0.17, 0.28, s2 * 0.07]], 0.012, '#5d7a1e', { s: 4 }); for (const q of [-0.06, 0.04]) b.tube([[q, 0.1, s2 * 0.08], [q, 0, s2 * 0.15]], 0.01, '#5d7a1e', { s: 4 }); } b.pop(); };
      const crook = (b) => b.tube([[0.44, 0.04, 0.16], [0.46, 0.6, 0.14], [0.47, 1.02, 0.14], [0.56, 1.14, 0.14], [0.66, 1.06, 0.14], [0.64, 0.98, 0.14]], [0.03, 0.028, 0.026, 0.026, 0.024, 0.02], WOOD2, { cap: CUT });
      const honey = (b, x, z, s) => { b.ell(x, 0.13 * s, z, 0.12 * s, 0.14 * s, 0.12 * s, '#ffb21e', { em: 0.35, gl: 1.6 }); b.ell(x, 0.25 * s, z, 0.09 * s, 0.03 * s, 0.09 * s, '#8a6238', { s: 9 }); };
      return [
        [{ swing: 0, hand: crook, after: (b) => aphid(b, 0.3, -0.42) }],
        [{ swing: 0, hand: crook, after: (b) => { aphid(b, 0.35, -0.42); aphid(b, -0.35, 0.5, 0.9, '#c8e87a'); honey(b, 0.05, 0.55, 0.9); } }],
        [{ swing: 0, hand: crook, after: (b) => { aphid(b, 0.38, -0.42); aphid(b, -0.35, 0.52, 0.95, '#c8e87a'); aphid(b, 0.55, 0.42, 0.8, '#e8d85a'); honey(b, 0.05, 0.58, 1); honey(b, -0.15, -0.55, 0.9); } }],
        [{ swing: 0, ab: 1.1, helmet: 'cuerno', hand: crook, after: (b) => { for (const [x, z, s, c] of [[0.42, -0.42, 1.15, '#a9d84e'], [-0.4, 0.55, 1.1, '#c8e87a'], [0.58, 0.44, 1, '#e8d85a'], [-0.05, -0.62, 1, '#f0a8b8'], [-0.62, -0.4, 0.9, '#a9d84e']]) aphid(b, x, z, s, c); honey(b, 0.08, 0.6, 1.2); } }],
        [{ swing: 0, ab: 1.1, hand: crook, after: (b) => { aphid(b, 0.42, -0.42, 1, '#f0a8b8'); for (const [x, z, s] of [[0.05, 0.6, 1.5], [0.4, 0.5, 1.1], [-0.3, -0.55, 1.2]]) honey(b, x, z, s); } }],
      ];
    })(),
  };

  /* ---------- plataformas de torre por nivel ---------- */
  EOA.BASE_Y = [0, 0.1, 0.17, 0.26, 0.32];
  const FLAG = { obrera: '#d98a3c', soldado: '#c22f22', tejedora: '#f2efe2', acida: '#9a5ac0', fuego: '#ff7a1c', bala: '#3d4660', pastora: '#a9d84e' };
  function base(b, lv, type) {
    const n = 11 + lv, r = 0.44, top = EOA.BASE_Y[lv];
    b.ell(0, 0, 0, r + 0.05, top + 0.03, r + 0.05, '#7d5230', { s: 18, gl: 0 });
    if (lv === 1) for (let i = 0; i < n; i++) { const a = (i / n) * 6.283; b.rock(Math.cos(a) * r, 0.03, Math.sin(a) * r, 0.085, 0.07, 0.085, i % 3 ? '#9a958a' : '#7d7a72', i + 5); }
    if (lv >= 2) { // tarima de ramitas
      for (let i = -3; i <= 3; i++) { const z = i * 0.125, w = Math.sqrt(Math.max(0.02, r * r - z * z)); twig(b, [-w, top - 0.02, z], [w, top - 0.02, z], 0.058, i & 1 ? WOOD : WOOD2); }
    }
    if (lv === 2) for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283 + 0.35; b.tube([[Math.cos(a) * r, -0.02, Math.sin(a) * r], [Math.cos(a) * r * 1.08, 0.2, Math.sin(a) * r * 1.08], [Math.cos(a) * r * 1.13, 0.31, Math.sin(a) * r * 1.13]], [0.045, 0.04, 0.004], WOOD, { col2: CUT }); }
    if (lv >= 3) {
      const m = 13; for (let i = 0; i < m; i++) { const a = (i / m) * 6.283; b.rock(Math.cos(a) * r, top * 0.42, Math.sin(a) * r, 0.12, top * 0.75, 0.12, lv === 4 ? (i % 2 ? '#c9b48a' : '#a8946c') : (i % 3 ? '#8d8c86' : '#a5a196'), i + 9); }
      const q = lv === 4 ? 6 : 3; for (let i = 0; i < q; i++) { const a = (i / q) * 6.283 + 0.5; thorn(b, [Math.cos(a) * r, top * 0.5, Math.sin(a) * r], [Math.cos(a) * (r + 0.24), top + 0.2, Math.sin(a) * (r + 0.24)], 0.06, lv === 4 ? '#e0a83a' : THORN, '#fff0d0'); }
      b.push().move(-0.36, top * 0.5, -0.36); banner(b, 0, 0, 0, FLAG[type], lv === 4 ? 1.35 : 1.05); b.pop();
    }
    if (lv === 4) for (let i = 0; i < 4; i++) { const a = i * PI / 2 + 0.2; for (let k = 0; k < 5; k++) b.leaf([Math.cos(a) * 0.5, 0.12, Math.sin(a) * 0.5], a + k * 1.256, 0.11, 0.045, FLAG[type], { up: 0.03, n: 3 }); b.ell(Math.cos(a) * 0.5, 0.14, Math.sin(a) * 0.5, 0.035, 0.03, 0.035, '#ffd23f', { s: 7 }); }
  }

  /* Adornos de élite: 5 = aro de ámbar, 6 = además corona de cristales y estandarte */
  function rank(b, q, type) {
    const p = []; for (let i = 0; i <= 18; i++) { const a = (i / 18) * 6.283; p.push([Math.cos(a) * 0.56, 0.2, Math.sin(a) * 0.56]); }
    b.tube(p, 0.034, '#e0a83a', { s: 6, gl: 1.4 });
    for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283 + 0.26; b.ell(Math.cos(a) * 0.57, 0.22, Math.sin(a) * 0.57, 0.065, 0.075, 0.065, q > 5 ? '#ffc23a' : '#e88a1e', { s: 6, gl: 2, em: q > 5 ? 0.7 : 0.25 }); }
    if (q < 6) return;
    for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283 + 0.78, r = 0.6; b.tube([[Math.cos(a) * r, 0.08, Math.sin(a) * r], [Math.cos(a) * r * 1.04, 0.26, Math.sin(a) * r * 1.04], [Math.cos(a) * r * 1.08, 0.44, Math.sin(a) * r * 1.08]], [0.045, 0.055, 0.004], '#ffb52e', { s: 5, em: 0.55, gl: 2 }); }
    for (const [x, z] of [[0.36, -0.42]]) { b.push().move(x, 0.15, z); banner(b, 0, 0, 0, FLAG[type], 1.3); b.pop(); }
  }

  /* ---------- enemigos: anatomía de insecto real, en tonos naturales ---------- */
  const manyLegs = (b, xs, y, fz, c, r = 0.022, k = 0.18) => legs(b, xs.map((x, i) => [x, y, k, x + (i - (xs.length - 1) / 2) * 0.24, fz]), c, r);
  /* Ala membranosa: largo, ancho, ángulo hacia atrás y color por zona */
  const wing = (b, x, y, len, w, back, amp, ch, c, o = {}) => { for (const s of [-1, 1]) b.anim(ch, [1, 0, 0], [x, y, s * 0.05], s * amp, 0, () => b.surf((u, v) => { const a = s * back, q = (v - 0.5) * 2 * w * Math.pow(Math.sin(PI * Math.min(0.98, u * 0.86 + 0.1)), 0.6) * (0.45 + u * 0.7), l = u * len; return [x + Math.cos(a) * l - Math.sin(a) * q * s, y + (o.up || 0.08) * u - 0.05 * u * u, s * 0.05 + Math.sin(a) * l + Math.cos(a) * q * s]; }, 10, 12, c, { gl: 0.8 })); };
  const vein = (c, d) => (u, v) => (Math.abs(v - 0.5) > 0.4 || Math.sin(u * 21) > 0.86 ? d : c);
  const jaws = (b, x, y, l, c, r = 0.024) => { for (const s of [-1, 1]) b.anim(1, [0, 1, 0], [x, y, s * 0.05], s * -0.35, 0, () => b.tube([[x, y, s * 0.06], [x + l * 0.55, y - 0.01, s * (0.06 + l * 0.3)], [x + l, y - 0.02, s * 0.01]], [r, r * 0.8, 0.003], c, { s: 6, gl: 1.2 })); };
  const bristles = (b, x, y, z, rx, ry, rz, n, len, c) => { for (let i = 0; i < n; i++) { const a = i * 2.4, k = (i + 0.5) / n, h = 1 - k * 0.9, q = Math.sqrt(1 - h * h), d = [Math.cos(a) * q, h, Math.sin(a) * q], p = [x + d[0] * rx, y + d[1] * ry, z + d[2] * rz]; b.tube([p, [p[0] + d[0] * len - len * 0.5, p[1] + d[1] * len, p[2] + d[2] * len]], [0.008, 0.002], c, { s: 4 }); } };
  const EN = {
    termita(b) {
      for (let i = 0; i < 5; i++) b.ell(-0.42 + i * 0.09, 0.18 + 0.012 * i * (4 - i) / 2, 0, 0.09, 0.105 + 0.02 * Math.sin(i * 0.9 + 0.5), 0.12 + 0.025 * Math.sin(i * 0.9 + 0.5), i & 1 ? '#c9ac78' : '#dcc596', { s: 14, gl: 0.6 });
      b.ell(0.03, 0.19, 0, 0.09, 0.075, 0.085, '#c4a066', { s: 12 }); b.ell(0.11, 0.2, 0, 0.07, 0.07, 0.08, '#b88c50', { s: 12 });
      b.ell(0.27, 0.22, 0, 0.17, 0.105, 0.115, (x) => (x > 0.6 ? '#7a3c14' : '#a85f22'), { s: 16, gl: 1.2 }); jaws(b, 0.4, 0.2, 0.2, '#2a140a', 0.03); antennae(b, 0.34, 0.26, '#a87a48', 0.6); manyLegs(b, [-0.02, 0.06, 0.13], 0.18, 0.3, '#b08a54', 0.015, 0.1);
    },
    mosca(b) {
      b.ell(-0.22, 0.21, 0, 0.25, 0.15, 0.16, (x, y) => (Math.sin(x * 12) > 0.45 ? '#1d2226' : y > 0.4 ? '#4c5a54' : '#333c3c'), { s: 20, gl: 1.4 }); b.ell(0.07, 0.27, 0, 0.18, 0.15, 0.16, (x, y, z) => (y > 0.2 && Math.sin(z * 13) > 0.2 ? '#23272a' : '#6a6f6c'), { s: 20, gl: 0.6 }); bristles(b, 0.05, 0.27, 0, 0.17, 0.14, 0.15, 14, 0.09, INK);
      b.ell(0.27, 0.26, 0, 0.08, 0.11, 0.12, '#4a4844', { s: 12 }); for (const s of [-1, 1]) b.ell(0.29, 0.29, s * 0.085, 0.085, 0.11, 0.075, '#7a1f18', { s: 14, gl: 2 }); b.tube([[0.31, 0.19, 0], [0.34, 0.09, 0]], [0.028, 0.035], '#2a2624', { s: 6 });
      wing(b, 0.05, 0.38, 0.62, 0.15, 2.45, 0.5, 4, vein('#b9c4c2', '#7d8a88')); manyLegs(b, [-0.04, 0.06, 0.15], 0.17, 0.26, INK, 0.014, 0.05);
    },
    saltamontes(b) {
      const c = '#7d8c3a', d = '#4c5722'; for (let i = 0; i < 7; i++) b.ell(-0.62 + i * 0.105, 0.25 + i * 0.014, 0, 0.085, 0.05 + i * 0.011, 0.05 + i * 0.011, i & 1 ? '#a39a56' : c, { s: 11, gl: 0.4 });
      b.surf((u, v) => { const a = (v - 0.5) * 2.5, w = 0.115 * Math.sin(PI * Math.min(0.96, u * 0.8 + 0.2)) + 0.02; return [0.16 - u * 1.0, 0.33 + Math.cos(a) * w * 1.05 + u * 0.04, Math.sin(a) * w]; }, 12, 12, (u, v) => (Math.sin(u * 31 + v * 9) > 0.7 ? '#59602c' : '#8a8f4a'), { gl: 0.3 });
      b.ell(0.17, 0.35, 0, 0.16, 0.14, 0.125, (x, y) => (Math.sin(x * 9) > 0.8 ? d : y > 0.6 ? '#98a050' : c), { s: 18, gl: 0.5 }); b.push().move(0.35, 0.37, 0).rz(-0.35); b.ell(0, 0, 0, 0.085, 0.17, 0.1, c, { s: 16, gl: 0.6 }); b.ell(0.03, -0.12, 0, 0.055, 0.06, 0.07, d, { s: 9 }); b.pop(); for (const s of [-1, 1]) b.ell(0.36, 0.45, s * 0.08, 0.04, 0.055, 0.03, '#33180e', { s: 10, gl: 2.4 }); antennae(b, 0.38, 0.52, d, 0.9);
      for (const s of [-1, 1]) b.anim(0, [0, 0, 1], [0, 0.3, 0], 0.16, 0, () => { b.tube([[0.02, 0.3, s * 0.12], [-0.16, 0.5, s * 0.2], [-0.42, 0.7, s * 0.23]], [0.075, 0.07, 0.024], '#8d9a42', { col2: d, gl: 0.5, s: 9 }); for (let i = 0; i < 4; i++) b.tube([[-0.06 - i * 0.08, 0.4 + i * 0.07, s * 0.225], [-0.11 - i * 0.08, 0.36 + i * 0.07, s * 0.235]], 0.012, d, { s: 4 }); b.tube([[-0.42, 0.7, s * 0.23], [-0.56, 0.3, s * 0.3], [-0.64, 0.02, s * 0.32], [-0.5, 0, s * 0.33]], [0.024, 0.019, 0.016, 0.01], '#a8502c', { s: 6 }); }); manyLegs(b, [0.1, 0.24], 0.27, 0.34, d, 0.02);
    },
    escarabajo(b) {
      const e = 0.0, sh = '#3b2415', lo = '#22140c'; b.ell(-0.12, 0.2, 0, 0.42, 0.15, 0.3, lo, { s: 18, gl: 0.8 });
      for (const s of [-1, 1]) b.surf((u, v) => { const a = v * PI * 0.56, x = 0.24 - u * 0.78, w = Math.pow(Math.sin(PI * Math.min(0.97, u * 0.72 + 0.27)), 0.55), rib = 1 + 0.018 * Math.sin(v * 26); return [x, 0.18 + Math.cos(a) * 0.36 * w * rib + e, s * (0.006 + Math.sin(a) * 0.35 * w * rib)]; }, 16, 20, (u, v) => (v < 0.09 ? lo : Math.sin(v * 26) > 0.35 ? '#4e301c' : sh), { gl: 2.2 });
      b.ell(0.33, 0.27, 0, 0.17, 0.2, 0.28, (x, y) => (y > 0.75 ? '#4a2c1a' : '#2c1a10'), { s: 20, gl: 2 }); b.ell(0.5, 0.22, 0, 0.12, 0.1, 0.14, lo, { s: 14, gl: 1.4 }); b.tube([[0.52, 0.28, 0], [0.7, 0.4, 0], [0.76, 0.6, 0], [0.7, 0.74, 0]], [0.06, 0.048, 0.034, 0.006], '#1c100a', { gl: 1.8, s: 9 }); thorn(b, [0.36, 0.45, 0], [0.5, 0.58, 0], 0.045, '#1c100a', '#4a2c1a'); for (const s of [-1, 1]) b.ell(0.53, 0.24, s * 0.12, 0.03, 0.035, 0.025, '#080606', { s: 8, gl: 2.6 }); manyLegs(b, [-0.24, 0.02, 0.28], 0.17, 0.52, '#24150d', 0.032, 0.14);
    },
    bombardero(b) { // cabeza y patas naranjas, élitros azul verdoso; la punta del abdomen gira para rociar
      const o = '#c8622a', o2 = '#8a3a18', sh = '#1f4a56', hi = '#3a7a80', lo = '#12262c'; b.ell(-0.18, 0.2, 0, 0.42, 0.13, 0.24, '#3a1f14', { s: 18, gl: 0.9 });
      for (const s of [-1, 1]) b.surf((u, v) => { const a = v * PI * 0.55, x = 0.16 - u * 0.68, w = Math.pow(Math.sin(PI * Math.min(0.9, u * 0.6 + 0.3)), 0.6), rib = 1 + 0.03 * Math.sin(v * 34); return [x, 0.17 + Math.cos(a) * 0.29 * w * rib, s * (0.006 + Math.sin(a) * 0.28 * w * rib)]; }, 16, 24, (u, v) => (v < 0.07 ? lo : u > 0.94 ? o2 : Math.sin(v * 34) < -0.3 ? lo : Math.sin(v * 34) > 0.5 ? hi : sh), { gl: 2.6 });
      b.anim(1, [0, 0, 1], [-0.5, 0.22, 0], -0.75, 0, () => { b.tube([[-0.46, 0.22, 0], [-0.62, 0.22, 0], [-0.76, 0.24, 0]], [0.17, 0.12, 0.055], o2, { col2: '#e08a3a', s: 12, gl: 1 }); b.ell(-0.6, 0.23, 0, 0.03, 0.135, 0.135, '#f0c070', { s: 14, gl: 0.8 }); b.ell(-0.79, 0.245, 0, 0.03, 0.04, 0.04, '#1c0c06', { s: 8 }); });
      b.ell(0.27, 0.27, 0, 0.13, 0.12, 0.14, o, { s: 18, gl: 1.8 }); b.ell(0.45, 0.27, 0, 0.13, 0.1, 0.12, (x) => (x > 0.75 ? o2 : o), { s: 18, gl: 1.8 }); b.ell(0.36, 0.27, 0, 0.05, 0.07, 0.075, o2, { s: 10 });
      for (const s of [-1, 1]) { b.ell(0.48, 0.31, s * 0.1, 0.04, 0.045, 0.03, '#080606', { s: 10, gl: 3 }); thorn(b, [0.55, 0.23, s * 0.06], [0.68, 0.21, s * 0.015], 0.028, o2, '#2a1008'); b.anim(2, [0, 1, 0], [0.53, 0.32, 0], 0.2, s, () => b.tube([[0.53, 0.32, s * 0.06], [0.7, 0.46, s * 0.2], [0.95, 0.42, s * 0.34]], [0.02, 0.016, 0.008], o, { s: 6 })); }
      manyLegs(b, [-0.2, 0.06, 0.26], 0.2, 0.5, o, 0.03, 0.16);
    },
    pelotero(b) { // empuja marcha atrás con las patas traseras: en escena va girado
      const sh = '#26303c', hi = '#3f5a66', lo = '#12161c', br = '#6a4a2a'; b.ell(-0.1, 0.2, 0, 0.4, 0.15, 0.32, lo, { s: 18, gl: 0.9 });
      for (const s of [-1, 1]) b.surf((u, v) => { const a = v * PI * 0.56, x = 0.2 - u * 0.7, w = Math.pow(Math.sin(PI * Math.min(0.97, u * 0.66 + 0.33)), 0.5), rib = 1 + 0.03 * Math.sin(v * 30); return [x, 0.18 + Math.cos(a) * 0.4 * w * rib, s * (0.006 + Math.sin(a) * 0.37 * w * rib)]; }, 16, 22, (u, v) => (v < 0.08 ? lo : Math.sin(v * 30) < -0.35 ? lo : u > 0.85 ? '#4a6a5a' : Math.sin(v * 30) > 0.6 ? hi : sh), { gl: 2.8 });
      b.ell(0.3, 0.3, 0, 0.2, 0.25, 0.33, (x, y, z) => (y > 0.7 && Math.abs(z) < 0.12 ? '#5a7a7a' : Math.sin(x * 14) * Math.sin(z * 14) > 0.6 ? lo : sh), { s: 24, gl: 2.6 });
      // cabeza en pala con dientes
      b.surf((u, v) => { const a = (v - 0.5) * PI * 1.05, r = u * 0.24; return [0.46 + Math.cos(a) * r, 0.25 - u * 0.1 + Math.cos((v - 0.5) * 3) * 0.05 * (1 - u), Math.sin(a) * r * 1.05]; }, 8, 20, (u) => (u > 0.8 ? '#4a6a6e' : sh), { gl: 2.4 }); for (const a of [-0.8, -0.4, 0, 0.4, 0.8]) thorn(b, [0.46 + Math.cos(a) * 0.22, 0.16, Math.sin(a) * 0.23], [0.46 + Math.cos(a) * 0.31, 0.12, Math.sin(a) * 0.32], 0.035, sh, hi);
      b.tube([[0.5, 0.27, 0], [0.56, 0.42, 0], [0.48, 0.56, 0]], [0.05, 0.034, 0.005], lo, { s: 8, gl: 2 });
      for (const s of [-1, 1]) {
        b.ell(0.47, 0.27, s * 0.16, 0.035, 0.035, 0.03, '#080606', { s: 9, gl: 3 }); b.anim(2, [0, 1, 0], [0.54, 0.2, 0], 0.25, s, () => { b.tube([[0.54, 0.22, s * 0.12], [0.68, 0.3, s * 0.27]], [0.016, 0.012], br, { s: 5 }); for (const k of [-1, 0, 1]) b.ell(0.71, 0.31 + k * 0.022, s * 0.29, 0.04, 0.011, 0.03, '#c07a3a', { s: 7, gl: 0.8 }); });
        for (let i = 0; i < 9; i++) { const x = 0.42 - i * 0.1; b.tube([[x, 0.12, s * 0.31], [x + 0.01, 0.05, s * 0.38]], [0.012, 0.002], '#b8753a', { s: 4 }); }
        // patas: delanteras anchas y dentadas; traseras largas, apoyadas en la bola
        [[0.24, 0.42, 0], [0.02, 0.06, PI]].forEach(([x, fx, ph], i) => b.anim(0, [0, 1, 0], [x, 0.18, 0], 0.4, ph + (s > 0 ? 0 : PI), () => { b.tube([[x, 0.18, s * 0.26], [x + (fx - x) * 0.5, 0.26, s * 0.42], [fx, 0.03, s * 0.55]], [0.05, 0.055, 0.022], lo, { col2: sh, s: 8, gl: 1.6 }); for (const k of i ? [] : [0.35, 0.6, 0.85]) thorn(b, [x + (fx - x) * k, 0.2 - k * 0.12, s * (0.36 + k * 0.18)], [x + (fx - x) * k + 0.08, 0.17 - k * 0.12, s * (0.38 + k * 0.18)], 0.02, sh, hi); }));
        b.anim(0, [0, 0, 1], [-0.28, 0.24, 0], 0.32, s > 0 ? 0 : PI, () => { b.tube([[-0.28, 0.22, s * 0.24], [-0.5, 0.46, s * 0.38], [-0.72, 0.42, s * 0.3], [-0.86, 0.5, s * 0.22]], [0.05, 0.05, 0.03, 0.01], lo, { col2: sh, s: 8, gl: 1.6 }); for (const k of [0, 1, 2]) thorn(b, [-0.53 - k * 0.07, 0.45, s * (0.37 - k * 0.025)], [-0.55 - k * 0.07, 0.54, s * (0.42 - k * 0.025)], 0.014, sh, hi); });
      }
    },
    bola(b) { // esfera de tierra prensada con pajas y semillas; origen en el centro
      const r = EOA.rng(12); b.surf((u, v) => { const t = u * PI, a = v * 6.2832, q = 1 + Math.sin(a * 5 + t * 7) * 0.02 + Math.sin(a * 3 - t * 11) * 0.025; return [Math.sin(t) * Math.cos(a) * q, Math.cos(t) * q, -Math.sin(t) * Math.sin(a) * q]; }, 16, 24, (u, v) => { const q = Math.sin(u * 19 + v * 25) * Math.sin(v * 44 - u * 9); return q > 0.45 ? '#8a6238' : q < -0.5 ? '#4a301a' : '#6b4726'; }, { raw: 1, gl: 0.15 });
      for (let i = 0; i < 46; i++) { const y = r() * 2 - 1, a = r() * 6.28, h = Math.sqrt(1 - y * y), n = [Math.cos(a) * h, y, Math.sin(a) * h], t = EOA.V.norm(EOA.V.cross(n, [r() - 0.5, r() - 0.5, r() - 0.5])), k = 0.12 + r() * 0.2, P = (s, q) => n.map((c, j) => c * q + t[j] * k * s); if (i % 3) b.tube([P(-1, 0.98), P(0, 1.035), P(1, 0.98)], 0.018 + r() * 0.012, i & 1 ? '#d8b468' : '#a8843f', { s: 4 }); else b.ell(...n.map((c) => c * 1.0), 0.09, 0.09, 0.09, i & 1 ? '#a07a48' : '#3f2814', { s: 7 }); }
    },
    cucaracha(b) {
      const c = '#6e3416', d = '#3c1a0a'; b.ell(-0.1, 0.14, 0, 0.44, 0.09, 0.22, d, { s: 16, gl: 0.8 });
      for (const s of [-1, 1]) b.surf((u, v) => { const x = 0.14 - u * 0.8, w = Math.pow(Math.sin(PI * (0.3 + u * 0.66)), 0.6), a = v * PI * 0.5; return [x, 0.15 + Math.cos(a) * 0.12 * w + (s > 0 ? 0.006 : 0), s * (Math.sin(a) * 0.23 * w - 0.015)]; }, 10, 8, (u, v) => (v < 0.14 ? d : Math.sin(u * 22 + v * 7) > 0.72 ? '#8a4a22' : c), { gl: 2.6 });
      b.ell(0.24, 0.19, 0, 0.16, 0.085, 0.2, (x, y, z) => (Math.abs(z) > 0.72 || x > 0.82 ? '#b87c40' : x * x + z * z < 0.32 ? '#2a1008' : c), { s: 18, gl: 2.4 }); b.ell(0.41, 0.14, 0, 0.07, 0.07, 0.09, d, { s: 12, gl: 1.4 }); for (const s of [-1, 1]) { b.ell(0.43, 0.16, s * 0.07, 0.025, 0.032, 0.022, '#080606', { s: 8, gl: 2.6 }); b.tube([[-0.62, 0.15, s * 0.07], [-0.82, 0.2, s * 0.16]], [0.018, 0.005], d, { s: 5 }); b.anim(2, [0, 1, 0], [0.45, 0.17, 0], 0.2, s, () => b.tube([[0.45, 0.17, s * 0.05], [0.72, 0.36, s * 0.2], [1.05, 0.36, s * 0.42]], [0.013, 0.009, 0.003], '#5a2a12', { s: 5 })); }
      manyLegs(b, [-0.16, 0.06, 0.24], 0.13, 0.46, '#5a2a12', 0.02, 0.1);
    },
    ciempies(b) {
      const n = 11; for (let i = 0; i < n; i++) { const x = 0.42 - i * 0.115, w = 0.105 - Math.max(0, i - 7) * 0.012, c = i & 1 ? '#a8481c' : '#c0602a'; b.anim(1, [0, 1, 0], [x, 0.13, 0], 0.13, -i * 0.75, () => {
        b.ell(x, 0.14, 0, 0.075, 0.06, w, (nx, y, z) => (Math.abs(z) > 0.8 ? '#e0a05a' : c), { s: 14, gl: 1.8 });
        for (const s of [-1, 1]) b.anim(0, [0, 1, 0], [x, 0.12, s * w * 0.8], 0.45, -i * 1.3 + (s > 0 ? PI : 0), () => b.tube([[x, 0.13, s * w * 0.8], [x - 0.02, 0.19, s * (w + 0.1)], [x - 0.06, 0.01, s * (w + 0.22)]], [0.017, 0.013, 0.004], '#e8b04a', { s: 5 })); }); }
      b.ell(0.53, 0.14, 0, 0.085, 0.06, 0.095, '#7a2410', { s: 14, gl: 2 }); for (const s of [-1, 1]) { b.ell(0.57, 0.17, s * 0.055, 0.018, 0.02, 0.018, '#0a0606', { s: 7, gl: 2.6 }); b.tube([[-0.8, 0.13, s * 0.03], [-0.95, 0.14, s * 0.1], [-1.1, 0.05, s * 0.13]], [0.02, 0.014, 0.004], '#8a3414', { s: 5 }); }
      jaws(b, 0.58, 0.11, 0.15, '#2a0e06', 0.026); antennae(b, 0.57, 0.17, '#d88a3a', 0.8);
    },
    oruga(b) {
      for (let i = 0; i < 9; i++) b.anim(0, [0, 0, 1], [-0.6 + i * 0.13 - 0.2, 0, 0], 0.12, i * 0.75, () => { const x = -0.6 + i * 0.13, r = 0.13 + 0.035 * Math.sin((i / 8) * PI); b.ell(x, r + 0.03, 0, 0.088, r, r * 0.98, (nx, ny, nz) => (Math.abs(ny - 0.15) < 0.2 && Math.abs(nz) > 0.7 ? '#d6cf9a' : ny > 0.82 ? '#3f5a22' : ny < -0.4 ? '#8fa860' : '#6d8c38'), { s: 16, gl: 0.5 }); for (const s of [-1, 1]) { b.tube([[x, 0.08, s * 0.08], [x, 0.0, s * 0.1]], [0.04, 0.03], i > 5 ? '#4a2c18' : '#8fa860', { s: 6 }); for (const q of [0.5, 1.15]) b.tube([[x, r + 0.03 + Math.cos(q) * r, s * Math.sin(q) * r], [x - 0.03, r + 0.05 + Math.cos(q) * r * 1.75, s * Math.sin(q) * r * 1.65]], [0.009, 0.002], '#d8d2b0', { s: 4 }); } });
      b.ell(0.56, 0.17, 0, 0.1, 0.12, 0.12, '#6e3a1c', { s: 14, gl: 1.4 }); for (const s of [-1, 1]) b.ell(0.63, 0.17, s * 0.07, 0.018, 0.024, 0.02, '#0c0a09', { s: 7, gl: 2 }); jaws(b, 0.63, 0.1, 0.07, INK, 0.018);
    },
    mariposa(b) {
      b.tube([[-0.36, 0.2, 0], [-0.18, 0.23, 0], [0, 0.25, 0]], [0.018, 0.045, 0.04], '#2a201a', { s: 9 }); b.ell(0.08, 0.27, 0, 0.12, 0.07, 0.07, '#3a2c22', { s: 12 }); bristles(b, 0.08, 0.27, 0, 0.11, 0.065, 0.065, 12, 0.04, '#6a5440'); b.ell(0.23, 0.29, 0, 0.055, 0.055, 0.06, '#2a201a', { s: 10 }); eye(b, 0.26, 0.3, 0.045, 0.034); eye(b, 0.26, 0.3, -0.045, 0.034); antennae(b, 0.25, 0.33, INK, 0.95);
      const f = (c, d) => (u, v) => (u > 0.84 ? (Math.sin(v * 24) > 0.4 ? '#e8dcc0' : '#1c1512') : Math.abs(v - 0.5) > 0.42 || Math.abs(Math.sin(v * 9.4)) < 0.2 ? '#1c1512' : u < 0.25 ? d : c);
      wing(b, 0.1, 0.27, 0.78, 0.34, 1.25, 0.75, 5, f('#c8641c', '#8a3c12')); wing(b, -0.03, 0.26, 0.56, 0.32, 2.15, 0.75, 5, f('#d07a26', '#94481a'));
    },
    avispa(b) {
      b.push().move(-0.12, 0.24, 0).rz(0.2); b.surf((u, v) => { const a = v * 6.2832, r = 0.175 * Math.pow(Math.sin(PI * Math.pow(Math.min(1, u * 0.97 + 0.02), 0.7)), 0.8) + 0.006; return [-0.05 - u * 0.68, Math.cos(a) * r, Math.sin(a) * r]; }, 22, 22, (u, v) => (Math.sin(u * 32 - 0.6) > 0.05 + 0.35 * Math.cos(v * 6.28) ? '#1a130e' : '#d79a1c'), { gl: 1.6 }); thorn(b, [-0.72, 0, 0], [-0.88, -0.03, 0], 0.022, '#1a130e', '#6a4a2a'); b.pop();
      b.tube([[-0.18, 0.23, 0], [-0.08, 0.25, 0]], 0.025, INK, { s: 6 }); b.ell(0.05, 0.28, 0, 0.16, 0.13, 0.125, (x, y, z) => (Math.abs(Math.abs(z) - 0.55) < 0.12 && y > 0.3 ? '#d79a1c' : '#1e1611'), { s: 18, gl: 0.7 }); bristles(b, 0.05, 0.28, 0, 0.15, 0.12, 0.12, 10, 0.04, '#6a5434');
      b.push().move(0.26, 0.27, 0).rz(-0.3); b.ell(0, 0, 0, 0.075, 0.13, 0.13, (x, y) => (y < -0.1 ? '#d79a1c' : '#1e1611'), { s: 16, gl: 1 }); b.pop(); for (const s of [-1, 1]) b.ell(0.28, 0.3, s * 0.1, 0.045, 0.08, 0.04, '#2a1210', { s: 12, gl: 2.4 }); jaws(b, 0.27, 0.16, 0.08, '#8a5a14', 0.022); antennae(b, 0.32, 0.37, INK, 0.8);
      wing(b, 0.06, 0.39, 0.78, 0.13, 2.2, 0.5, 4, vein('#c8a670', '#7a5428')); wing(b, -0.02, 0.37, 0.5, 0.1, 2.0, 0.5, 4, vein('#c8a670', '#7a5428')); manyLegs(b, [-0.04, 0.05, 0.14], 0.18, 0.28, '#b8801c', 0.016, 0.03);
    },
    caracol(b) {
      const sk = '#8d8068', sd = '#6a5e4a'; b.surf((u, v) => { const a = (v - 0.5) * PI, w = 0.2 * Math.pow(Math.sin(PI * Math.min(1, u * 0.86 + 0.08)), 0.7); return [-0.8 + u * 1.4, 0.16 * Math.cos(a) * (0.4 + u * 0.75) + (Math.sin(u * 60) * Math.sin(v * 40)) * 0.008, Math.sin(a) * w * 1.15]; }, 22, 16, (u, v) => (Math.sin(u * 60) * Math.sin(v * 40) > 0.3 ? sd : sk), { gl: 1.4 });
      b.tube([[0.36, 0.1, 0], [0.56, 0.2, 0], [0.7, 0.3, 0]], [0.16, 0.14, 0.115], sk, { s: 14, gl: 1.4 }); b.ell(0.73, 0.3, 0, 0.12, 0.105, 0.115, sk, { s: 14, gl: 1.4 }); for (const s of [-1, 1]) { b.anim(2, [0, 0, 1], [0.74, 0.36, 0], 0.15, s, () => { b.tube([[0.74, 0.37, s * 0.05], [0.8, 0.54, s * 0.09], [0.88, 0.68, s * 0.13]], [0.026, 0.018, 0.015], sd, { s: 6, gl: 1 }); b.ell(0.885, 0.69, s * 0.13, 0.025, 0.025, 0.025, INK, { s: 8, gl: 1.5 }); }); b.tube([[0.82, 0.25, s * 0.06], [0.93, 0.19, s * 0.09]], [0.02, 0.01], sd, { s: 5 }); }
      const p = [], r = []; for (let i = 0; i <= 44; i++) { const k = i / 44, a = -k * PI * 5.2 - 0.6, q = 0.36 * Math.pow(1 - k, 0.95) + 0.015; p.push([-0.12 + Math.cos(a) * q, 0.47 + Math.sin(a) * q, k * 0.1]); r.push(0.025 + 0.205 * Math.pow(1 - k, 0.9)); } for (let i = 0; i < 44; i += 2) b.tube(p.slice(i, i + 3), r.slice(i, i + 3), i % 6 === 0 ? '#5a3a20' : i % 6 === 2 ? '#a07a48' : '#8a5f34', { s: 18, gl: 1.4 });
    },
    mantis(b) {
      const c = '#6d9a34', d = '#3a5a1e', l = '#a9c65a', p = '#c88a8a';
      // abdomen levantado y alas como hojas
      for (let i = 0; i < 7; i++) b.ell(-0.12 - i * 0.12, 0.44 + i * 0.028 + (i > 4 ? (i - 4) * 0.03 : 0), 0, 0.1, 0.1 - Math.abs(i - 2) * 0.012, 0.115 - Math.abs(i - 2) * 0.014, i & 1 ? '#b9b56a' : l, { s: 12, gl: 0.5 });
      for (const s of [-1, 1]) b.surf((u, v) => { const w = Math.sin(PI * Math.pow(Math.min(0.97, u * 0.9 + 0.08), 0.8)) * 0.17, a = v * PI * 0.5; return [0.06 - u * 1.08, 0.53 + u * 0.1 + Math.cos(a) * w * 0.55, s * (0.008 + Math.sin(a) * w)]; }, 14, 10, (u, v) => (v < 0.12 || Math.sin(u * 38 + v * 5) > 0.82 ? d : v > 0.86 ? p : u > 0.9 ? '#8a7a3a' : c), { gl: 0.5 });
      // tórax largo y erguido, con borde de hoja
      b.tube([[-0.04, 0.48, 0], [0.12, 0.6, 0], [0.26, 0.8, 0], [0.34, 0.98, 0]], [0.1, 0.066, 0.06, 0.075], c, { col2: l, s: 12, gl: 0.6 });
      for (const s of [-1, 1]) b.leaf([0.0, 0.52, s * 0.045], 0.12 * s, 0.4, 0.07, l, { up: 0.42, n: 4, vein: d });
      // cabeza triangular
      b.anim(2, [0, 1, 0], [0.36, 1.04, 0], 0.3, 0, () => {
        b.surf((u, v) => { const a = v * 6.2832, w = 0.03 + 0.15 * Math.pow(1 - u, 0.8); return [0.4 + Math.cos(a) * (0.03 + 0.05 * (1 - u)) + u * 0.05, 1.12 - u * 0.24, Math.sin(a) * w]; }, 10, 18, (u) => (u > 0.8 ? '#8a5a3a' : u > 0.35 && u < 0.45 ? l : c), { gl: 0.7 }); b.ell(0.4, 1.12, 0, 0.08, 0.04, 0.17, c, { s: 14, gl: 0.6 });
        for (const s of [-1, 1]) { b.ell(0.41, 1.11, s * 0.165, 0.075, 0.09, 0.062, '#d8c24a', { s: 16, gl: 2.4 }); b.ell(0.47, 1.12, s * 0.185, 0.022, 0.03, 0.022, '#1a120a', { s: 8, gl: 3 }); }
        antennae(b, 0.42, 1.14, d, 0.95);
      });
      // patas de presa: plegadas al caminar, se lanzan al atrapar
      for (const s of [-1, 1]) b.anim(1, [0, 0, 1], [0.3, 0.86, 0], -0.75, 0, () => {
        b.tube([[0.28, 0.86, s * 0.06], [0.4, 0.66, s * 0.14], [0.46, 0.58, s * 0.16]], [0.05, 0.045, 0.04], c, { s: 9, gl: 0.6 });
        b.tube([[0.46, 0.57, s * 0.16], [0.6, 0.76, s * 0.17], [0.72, 0.98, s * 0.15]], [0.05, 0.085, 0.035], l, { col2: c, s: 11, gl: 0.7 }); b.ell(0.55, 0.7, s * 0.115, 0.045, 0.05, 0.02, '#2a1a3a', { s: 10, gl: 1.4 });
        b.tube([[0.72, 0.98, s * 0.15], [0.76, 0.76, s * 0.13], [0.7, 0.56, s * 0.1]], [0.036, 0.03, 0.006], d, { s: 8, gl: 0.8 });
        for (let i = 0; i < 5; i++) { thorn(b, [0.55 + i * 0.035, 0.7 + i * 0.055, s * 0.15], [0.62 + i * 0.03, 0.66 + i * 0.055, s * 0.13], 0.014, '#e8dca0', '#4a3018'); thorn(b, [0.755 - i * 0.012, 0.86 - i * 0.055, s * 0.135], [0.68 - i * 0.008, 0.85 - i * 0.055, s * 0.13], 0.011, '#e8dca0', '#4a3018'); }
      });
      [[0.02, 0.34], [-0.1, -0.52]].forEach(([x, fx], i) => { for (const s of [-1, 1]) b.anim(0, [0, 1, 0], [x, 0.5, 0], 0.24, (i + (s > 0 ? 1 : 0)) * PI, () => { b.tube([[x, 0.48, s * 0.07], [x + (fx - x) * 0.45, 0.66, s * 0.36]], [0.036, 0.026], c, { s: 7 }); b.tube([[x + (fx - x) * 0.45, 0.66, s * 0.36], [fx, 0.05, s * 0.54], [fx + 0.09, 0, s * 0.57]], [0.026, 0.018, 0.008], d, { s: 6 }); b.ell(x + (fx - x) * 0.45, 0.66, s * 0.36, 0.04, 0.035, 0.035, p, { s: 7 }); }); });
    },
    arana(b) {
      const c = '#5a4836', d = '#33271d'; b.ell(-0.42, 0.4, 0, 0.42, 0.3, 0.32, (x, y, z) => (y > 0.35 && Math.abs(z) < 0.16 + 0.12 * Math.sin(x * 14) ? '#a58a64' : Math.sin(x * 12 + Math.abs(z) * 9) > 0.55 ? d : c), { s: 24, gl: 0.25 }); bristles(b, -0.42, 0.4, 0, 0.41, 0.29, 0.31, 46, 0.09, '#7d6850');
      b.ell(0.12, 0.36, 0, 0.27, 0.17, 0.21, (x, y, z) => (y > 0.3 && Math.abs(z) < 0.16 ? '#a58a64' : Math.abs(Math.abs(z) - 0.75) < 0.14 ? '#8a7250' : d), { s: 20, gl: 0.3 }); bristles(b, 0.12, 0.36, 0, 0.26, 0.16, 0.2, 14, 0.06, '#7d6850');
      for (const [y, z, r] of [[0.46, 0.065, 0.05], [0.39, 0.045, 0.032], [0.39, 0.115, 0.026], [0.49, 0.14, 0.034]]) for (const s of [-1, 1]) b.ell(0.35 - (z > 0.13 ? 0.08 : 0), y, s * z, r, r, r, '#0a0808', { s: 9, gl: 3 });
      for (const s of [-1, 1]) { b.ell(0.37, 0.28, s * 0.06, 0.06, 0.1, 0.05, '#3a2418', { s: 10, gl: 1 }); thorn(b, [0.39, 0.2, s * 0.06], [0.42, 0.07, s * 0.02], 0.026, '#1a100a', '#4a3020'); b.anim(2, [0, 0, 1], [0.3, 0.3, 0], 0.2, s, () => b.tube([[0.3, 0.3, s * 0.13], [0.48, 0.36, s * 0.19], [0.58, 0.16, s * 0.15]], [0.035, 0.03, 0.036], c, { s: 7 })); }
      [[0, -0.72], [0.08, -0.24], [0.17, 0.42], [0.25, 0.86]].forEach(([x, fx], i) => { for (const s of [-1, 1]) b.anim(0, [0, 1, 0], [x, 0.36, 0], 0.2, (i + (s > 0 ? 1 : 0)) * PI, () => { const P = [[x, 0.34, s * 0.15], [x + (fx - x) * 0.4, 0.68, s * 0.44], [x + (fx - x) * 0.72, 0.5, s * 0.64], [fx, 0.12, s * 0.78], [fx * 1.1, 0, s * 0.85]]; for (let q = 0; q < 4; q++) b.tube([P[q], P[q + 1]], [0.05 - q * 0.011, 0.042 - q * 0.011], q & 1 ? '#8a7250' : c, { s: 7, gl: 0.3 }); }); });
    },
    sapo(b) {
      const sk = (x, y, z) => (y < -0.3 ? '#d9cb96' : Math.abs(z) < 0.07 && y > 0.5 ? '#a8925c' : Math.sin(x * 9 + z * 3) * Math.sin(z * 11) > 0.4 ? '#434020' : '#7d7c36'), c = '#7d7c36', d = '#5c4a2a';
      b.push().move(-0.12, 0.4, 0).rz(0.24); b.ell(0, 0, 0, 0.62, 0.36, 0.48, sk, { s: 26, gl: 0.5 }); b.pop(); b.ell(0.4, 0.5, 0, 0.36, 0.23, 0.38, sk, { s: 24, gl: 0.5 }); b.ell(0.4, 0.4, 0, 0.35, 0.15, 0.36, '#b4a274', { s: 18, gl: 0.6 }); b.tube([[0.42, 0.44, -0.38], [0.66, 0.45, -0.25], [0.78, 0.46, 0], [0.66, 0.45, 0.25], [0.42, 0.44, 0.38]], 0.012, '#33280f', { s: 5 });
      for (const s of [-1, 1]) { b.ell(0.46, 0.69, s * 0.23, 0.12, 0.1, 0.1, c, { s: 14, gl: 0.6 }); b.ell(0.5, 0.7, s * 0.265, 0.085, 0.08, 0.07, '#b8862a', { s: 14, gl: 2 }); b.ell(0.52, 0.705, s * 0.315, 0.055, 0.022, 0.028, '#0c0a09', { s: 10, gl: 3 }); b.ell(0.12, 0.66, s * 0.3, 0.2, 0.07, 0.09, '#8c7646', { s: 12, gl: 0.4 }); b.ell(0.74, 0.56, s * 0.06, 0.014, 0.014, 0.014, INK, { s: 5 });
        b.anim(0, [0, 0, 1], [-0.4, 0.3, 0], 0.22, 0, () => { b.ell(-0.42, 0.26, s * 0.48, 0.32, 0.17, 0.15, sk, { s: 16, gl: 0.5 }); b.tube([[-0.68, 0.2, s * 0.5], [-0.3, 0.06, s * 0.64]], [0.09, 0.06], d); for (const k of [-0.14, -0.05, 0.05, 0.13]) b.tube([[-0.3, 0.05, s * 0.64], [-0.02, 0.015, s * (0.68 + k)]], [0.035, 0.014], d, { s: 5 }); });
        b.anim(0, [0, 0, 1], [0.35, 0.3, 0], 0.22, 2, () => { b.tube([[0.3, 0.34, s * 0.32], [0.34, 0.2, s * 0.5], [0.5, 0.04, s * 0.46]], [0.1, 0.075, 0.055], c, { s: 10 }); for (const k of [-0.1, -0.03, 0.04, 0.1]) b.tube([[0.5, 0.04, s * 0.46], [0.66, 0.012, s * 0.46 + k]], [0.028, 0.012], d, { s: 5 }); }); }
      const r = EOA.rng(8); for (let i = 0; i < 34; i++) { const x = -0.6 + r() * 0.8, z = (r() - 0.5) * 0.8, k = 1 - ((x + 0.12) / 0.62) ** 2 - (z / 0.48) ** 2; if (k < 0.1) continue; const q = 0.022 + r() * 0.03; b.ell(x, 0.4 + (x + 0.12) * 0.24 + 0.35 * Math.sqrt(k), z, q, q * 0.8, q, i & 1 ? '#94804e' : '#57461f', { s: 6 }); }
    },
    lagartija(b) {
      const c = '#567a38', d = '#2b4526', sk = (x, y, z) => (y < -0.35 ? '#d9d09a' : Math.abs(Math.abs(z) - 0.72) < 0.2 && y > -0.2 ? '#33291a' : Math.sin(x * 19 + z * 5) * Math.sin(z * 13 + x * 4) > 0.4 ? d : c);
      for (let i = 0; i < 9; i++) b.anim(0, [0, 1, 0], [-0.3, 0.2, 0], 0.08 + i * 0.045, -i * 0.42, () => b.tube([[-0.28 - i * 0.14, 0.24 - i * 0.022, 0], [-0.44 - i * 0.14, 0.216 - i * 0.022, 0]], [0.15 - i * 0.0155, 0.135 - i * 0.0155], i & 1 ? d : c, { s: 12, gl: 0.7 }));
      b.ell(0.06, 0.26, 0, 0.44, 0.145, 0.185, sk, { s: 28, gl: 0.8 }); b.tube([[0.4, 0.3, 0], [0.6, 0.36, 0]], [0.125, 0.115], c, { s: 14, gl: 0.7 });
      b.surf((u, v) => { const a = v * 6.2832, w = 0.145 * Math.pow(1 - u, 0.5) * (0.85 + u * 0.7) + 0.01, h = w * 0.72; return [0.54 + u * 0.5, 0.385 - u * 0.05 + Math.cos(a) * h, Math.sin(a) * w]; }, 12, 18, (u, v) => (Math.cos(v * 6.28) < -0.3 ? '#d9d09a' : Math.sin(u * 26) * Math.sin(v * 38) > 0.4 ? d : c), { gl: 0.9 });
      for (const s of [-1, 1]) { b.ell(0.76, 0.42, s * 0.115, 0.045, 0.04, 0.022, '#a87a24', { s: 12, gl: 2 }); b.ell(0.765, 0.42, s * 0.13, 0.022, 0.024, 0.014, '#0c0a09', { s: 8, gl: 3 }); b.ell(0.58, 0.36, s * 0.115, 0.025, 0.035, 0.012, '#2a2216', { s: 8 }); [[0.34, 0, 0.14], [-0.22, PI, -0.12]].forEach(([x, ph, f]) => b.anim(0, [0, 1, 0], [x, 0.24, s * 0.1], 0.5, ph + (s > 0 ? 0 : PI), () => { b.tube([[x, 0.24, s * 0.12], [x - f * 0.6, 0.27, s * 0.34], [x + f, 0.04, s * 0.46]], [0.062, 0.05, 0.03], c, { s: 9, gl: 0.6 }); for (let k = -2; k <= 2; k++) b.tube([[x + f, 0.035, s * 0.46], [x + f + 0.13 - Math.abs(k) * 0.02, 0.01, s * 0.48 + k * 0.05]], [0.018, 0.004], d, { s: 5 }); })); }
      b.anim(2, [0, 1, 0], [1.02, 0.32, 0], 0.4, 0, () => { b.tube([[1.0, 0.32, 0], [1.16, 0.3, 0]], [0.016, 0.012], '#6a2a34', { s: 5 }); for (const s of [-1, 1]) b.tube([[1.16, 0.3, 0], [1.25, 0.32, s * 0.035]], [0.01, 0.003], '#6a2a34', { s: 4 }); });
    },
    pajaro(b) {
      const W = '#3a72b8', D = '#1f3f70', O = '#ece8de'; b.push().rz(0.1); b.ell(-0.04, 0.5, 0, 0.55, 0.28, 0.29, (x, y) => (y < 0.05 ? (x > 0.05 ? O : '#cfc4ae') : Math.sin(x * 22) > 0.6 ? '#2f63a8' : W), { s: 28, gl: 0.12 }); b.tube([[0.3, 0.6, 0], [0.46, 0.7, 0]], [0.23, 0.2], W, { s: 14 }); b.ell(0.52, 0.74, 0, 0.21, 0.19, 0.185, (x, y) => (x > 0.15 && y < 0.35 ? O : W), { s: 22, gl: 0.12 });
      for (const [y, r] of [[0.75, 0.05], [0.71, 0.036]]) b.tube([[0.69, y, 0], [0.82, y - 0.01, 0], [0.93, y - 0.045, 0]], [r, r * 0.62, 0.004], '#33281f', { s: 8, gl: 1 }); for (const s of [-1, 1]) { b.ell(0.6, 0.8, s * 0.145, 0.045, 0.048, 0.03, '#0c0a09', { s: 12, gl: 3 }); }
      for (let i = -3; i <= 3; i++) b.leaf([-0.46, 0.5, i * 0.035], PI + i * 0.09, 0.66 - Math.abs(i) * 0.02, 0.06, i & 1 ? D : '#2f63a8', { up: 0.05, vein: '#2c231a' });
      for (const s of [-1, 1]) { b.anim(5, [1, 0, 0], [0, 0.62, s * 0.2], s * 0.55, 0, () => { for (let i = 0; i < 10; i++) b.leaf([0.22 - i * 0.055, 0.62 + i * 0.002, s * (0.2 + (i < 5 ? 0.42 - i * 0.05 : 0))], s * (1.28 + i * 0.115), (i < 5 ? 0.82 - i * 0.05 : 0.74 - (i - 5) * 0.05), 0.085, i & 1 ? D : '#4a86cc', { up: 0.13, drop: 0.1, vein: '#a8977c' }); for (let i = 0; i < 6; i++) b.leaf([0.24 - i * 0.075, 0.645, s * 0.2], s * (1.38 + i * 0.1), 0.52 - i * 0.03, 0.09, i & 1 ? W : '#4a86cc', { up: 0.11, drop: 0.07, vein: '#a8977c' }); }); b.tube([[-0.08, 0.27, s * 0.1], [-0.2, 0.1, s * 0.11], [-0.06, 0.03, s * 0.11]], [0.026, 0.017, 0.013], '#5a4030', { s: 6 }); for (const k of [-0.05, 0, 0.05]) b.tube([[-0.06, 0.03, s * 0.11], [0.05, -0.02, s * 0.11 + k]], [0.012, 0.003], '#5a4030', { s: 4 }); } b.pop();
    },
    oso(b) { const f = '#77685a', d = '#352b24'; b.ell(-0.1, 0.78, 0, 0.72, 0.42, 0.38, (x, y, z) => (Math.abs(y * 0.9 - x * 0.7 + 0.1) < 0.17 && x > -0.3 ? '#241a16' : Math.abs(Math.abs(y * 0.9 - x * 0.7 + 0.1) - 0.23) < 0.07 && x > -0.3 ? '#efe4cc' : Math.sin(x * 40 + z * 9) > 0.7 ? '#6b5442' : f), { s: 30, gl: 0.1 }); b.tube([[0.4, 0.86, 0], [0.72, 0.92, 0]], [0.3, 0.2], f, { s: 14, gl: 0.1 }); b.ell(0.78, 0.9, 0, 0.23, 0.18, 0.17, f, { gl: 0.1 }); b.tube([[0.88, 0.89, 0], [1.2, 0.76, 0], [1.48, 0.56, 0], [1.62, 0.42, 0]], [0.13, 0.095, 0.07, 0.05], '#94795f', { col2: d, s: 12, gl: 0.2 }); eye(b, 0.88, 0.96, 0.125, 0.034); eye(b, 0.88, 0.96, -0.125, 0.034); for (const s of [-1, 1]) { b.ell(0.68, 1.06, s * 0.12, 0.05, 0.09, 0.05, d, { s: 9 }); [[0.36, 0], [-0.5, PI]].forEach(([x, ph], i) => b.anim(0, [0, 0, 1], [x, 0.66, 0], 0.3, ph + (s > 0 ? PI : 0), () => { b.tube([[x, 0.7, s * 0.24], [x + 0.03, 0.34, s * 0.28], [x + 0.02, 0.07, s * 0.28]], [0.18, 0.13, 0.11], i ? f : '#d8ccb4', { s: 11, gl: 0.1 }); b.ell(x + 0.06, 0.07, s * 0.28, 0.15, 0.08, 0.11, d, { s: 10 }); for (const k of [-0.06, 0, 0.06]) b.tube([[x + 0.16, 0.07, s * 0.28 + k], [x + 0.32, 0.02, s * 0.28 + k]], [0.026, 0.004], '#efe4cc', { s: 5 }); })); } b.anim(2, [0, 1, 0], [-0.7, 0.8, 0], 0.14, 0, () => { for (let i = 0; i < 34; i++) { const k = i / 34, a = i * 2.4; b.leaf([-0.65 - k * 0.55, 0.84 + k * 0.05, 0], PI + Math.sin(a) * 0.5, 0.62, 0.08, i & 1 ? '#54402f' : '#6b5442', { up: Math.cos(a) * 0.34, drop: 0.42 + 0.2 * Math.cos(a * 2), n: 4, fold: 0 }); } }); b.anim(1, [0, 0, 1], [1.6, 0.42, 0], 0.4, 0, () => b.tube([[1.6, 0.42, 0], [1.76, 0.3, 0], [1.88, 0.27, 0]], [0.022, 0.018, 0.006], '#e05068', { s: 6 })); },
  };

  /* Piel continua de un gigante: R = secciones [x, y, medio alto, medio ancho] unidas con curvas suaves.
     Devuelve la superficie para poder plantar encima plumas, pelo o verrugas. */
  function hide(b, R, nu, nv, col, o = {}) {
    const n = R.length - 1, V = EOA.V, cr = (u) => { const q = Math.min(n - 1e-6, Math.max(0, u * n)), i = q | 0, t = q - i, g = (k) => R[Math.max(0, Math.min(n, k))]; return [0, 1, 2, 3].map((j) => { const a = g(i - 1)[j], p = g(i)[j], c = g(i + 1)[j], d = g(i + 2)[j]; return 0.5 * (2 * p + (c - a) * t + (2 * a - 5 * p + 4 * c - d) * t * t + (3 * p - a - 3 * c + d) * t * t * t); }); };
    const at = (u, a) => { const p = cr(u), q = cr(Math.min(1, u + 0.01)), z = cr(Math.max(0, u - 0.01)), tx = q[0] - z[0], ty = q[1] - z[1], l = Math.hypot(tx, ty) || 1, k = Math.cos(a), h = Math.max(0.005, p[2]) * k * (k > 0 ? o.high || 1 : o.low || 1); return [p[0] + (ty / l) * h, p[1] - (tx / l) * h, -Math.sin(a) * Math.max(0.005, p[3])]; };
    b.surf((u, v) => at(u, v * 2 * PI), nu, nv, (u, v) => { const k = Math.cos(v * 2 * PI), c = EOA.V.mul(EOA.rgb(col(u, k, -Math.sin(v * 2 * PI))), 0.8 + 0.24 * k); return c; }, { raw: 1, gl: o.gl });
    return { at, plume(u, a, len, wid, c, q = {}) { const p = at(u, a), dir = V.norm(V.sub(at(Math.min(1, u + 0.02), a), at(Math.max(0, u - 0.02), a))), side = V.norm(V.sub(at(u, a + 0.03), at(u, a - 0.03))), nr = V.cross(side, dir); penacho(b, V.add(p, V.mul(nr, -0.02)), V.mul(dir, Math.sign(len)), nr, Math.abs(len), wid, c, q); } };
  }
  /* Pluma, mechón o escama: nace en p, crece hacia dir y se separa de la piel según nr */
  function penacho(b, p, dir, nr, len, wid, c, o = {}) {
    const V = EOA.V, sd = V.norm(V.cross(nr, dir)), D = V.norm(dir), k = o.tone || 1;
    b.surf((u, v) => { const w = (v - 0.5) * 2 * wid * Math.sin(PI * Math.pow(Math.min(1, u * 0.94 + 0.06), o.tip || 0.7)), h = (o.lift || 0) * u - (o.drop || 0) * u * u - Math.abs(w) * 0.25; return [0, 1, 2].map((i) => p[i] + D[i] * len * u + sd[i] * w + nr[i] * h); }, o.n || 2, 2, (u, v) => V.mul(EOA.rgb(typeof c === 'function' ? c(u) : c), k * (0.78 + 0.34 * u) * (Math.abs(v - 0.5) < 0.1 ? 0.86 : 1)), { raw: 1, gl: 0.15 });
  }
  /* Ojo con iris, pupila y brillo; dir = hacia dónde mira */
  function bigEye(b, p, r, dir, iris, rim, pu) {
    const V = EOA.V, D = V.norm(dir); b.ell(p[0], p[1], p[2], r, r, r, (x, y, z) => { const k = x * D[0] + y * D[1] + z * D[2]; return k < 0.45 ? '#1a1410' : k < 0.62 ? rim : iris; }, { s: 34, gl: 2.6 });
    const q = V.add(p, V.mul(D, r * 0.72)); b.ell(q[0], q[1], q[2], r * 0.36 + Math.abs(D[2]) * 0 + r * pu[0] * 0.2, r * pu[1], r * 0.36, '#050404', { s: 16, gl: 3 });
    const g = V.add(p, V.mul(V.norm(V.add(D, [-0.05, 0.55, 0.25])), r * 0.95)); b.ell(g[0], g[1], g[2], r * 0.17, r * 0.17, r * 0.17, '#ffffff', { s: 9, em: 1 });
  }

  /* Partes de los gigantes, a su tamaño real junto a una hormiga. Miran a +X; el origen es la punta que ataca */
  Object.assign(EN, {
    sapoG(b) {
      const c = '#6c7432', d = '#393c1c', be = '#d9cb96', w = '#b4622f';
      const sk = (u, k, s) => { const q = Math.sin(u * 23 + s * 5) * Math.sin(s * 9 - u * 8); return k > 0.93 ? '#a9a356' : q > 0.42 ? d : q < -0.55 ? '#93923f' : k < -0.2 ? '#a49a58' : c; };
      const top = hide(b, [[0.08, 1.02, 0.02, 0.2], [-0.12, 1.08, 0.3, 1.0], [-0.55, 1.28, 0.55, 1.65], [-1.3, 1.55, 0.78, 2.1], [-2.3, 1.7, 0.95, 2.3], [-3.4, 1.8, 1.35, 2.45], [-4.8, 1.9, 1.85, 3.0], [-6.6, 1.8, 1.9, 3.1], [-8.6, 1.2, 1.1, 2.2]], 26, 30, sk, { low: 0.3, gl: 0.7 });
      b.ell(-1.35, 1.02, 0, 1.4, 0.3, 1.8, '#5a1a22', { s: 34, gl: 1.4 });
      b.anim(1, [0, 0, 1], [-3, 0.9, 0], -0.16, 0, () => { hide(b, [[0.02, 0.92, 0.02, 0.2], [-0.16, 0.84, 0.16, 0.95], [-0.6, 0.72, 0.34, 1.6], [-1.4, 0.6, 0.52, 2.05], [-2.5, 0.55, 0.6, 2.25], [-4, 0.6, 0.7, 2.6], [-6.4, 0.7, 0.9, 2.9]], 16, 24, (u, k, s) => (Math.sin(u * 40 + s * 7) * Math.sin(s * 15) > 0.55 ? '#a8965a' : be), { gl: 0.6, high: 0.35 }); b.tube([-1, -0.85, -0.6, -0.3, 0, 0.3, 0.6, 0.85, 1].map((z) => [-1.5 * z * z * z * z - 0.42 * z * z + 0.03, 0.93, z * 2.02]), 0.055, '#e8d7a0', { s: 7, gl: 0.8 }); });
      for (const s of [-1, 1]) {
        b.ell(-1.6, 2.35, s * 1.2, 0.74, 0.62, 0.6, (x, y) => (y > 0.55 ? '#a9a356' : c), { s: 26, gl: 0.7 }); bigEye(b, [-1.3, 2.46, s * 1.42], 0.52, [0.52, 0.42, s * 0.74], '#e0a02c', '#7a4310', [0.4, 0.13]);
        b.tube([[-0.75, 2.02, s * 0.85], [-1.35, 2.82, s * 0.98], [-2.3, 2.72, s * 1.15]], [0.07, 0.13, 0.09], d, { s: 7 }); b.ell(-0.2, 1.42, s * 0.36, 0.09, 0.06, 0.08, '#1c1410', { s: 8 });
        b.ell(-3.15, 2.72, s * 1.62, 0.98, 0.42, 0.52, (x, y, z) => (Math.sin(x * 9) * Math.sin(z * 9) > 0.3 ? '#8d6a34' : '#a8843f'), { s: 22, gl: 0.6 }); b.ell(-2.2, 1.95, s * 2.12, 0.3, 0.34, 0.12, '#5d5426', { s: 14, gl: 0.6 });
        b.tube([[-4.2, 1.2, s * 2.6], [-3.1, 1.0, s * 3.45], [-2.3, 0.62, s * 3.4], [-1.7, 0.2, s * 3.1]], [0.75, 0.62, 0.46, 0.34], c, { s: 16, gl: 0.6 }); b.tube([[-3.3, 1.42, s * 3.5], [-2.6, 1.2, s * 3.62]], [0.36, 0.3], d, { s: 10 });
        for (const k of [-0.62, -0.2, 0.22, 0.64]) { const L = 1 - Math.abs(k) * 0.35; b.tube([[-1.75, 0.18, s * 3.1 + k * 0.4], [-1.25, 0.2, s * 3.1 + k * 0.8], [-1.75 + 1.15 * L, 0.08, s * 3.1 + k * 1.25]], [0.17, 0.12, 0.1], '#8a8440', { s: 8, gl: 0.6 }); b.ell(-1.7 + 1.15 * L, 0.09, s * 3.1 + k * 1.27, 0.14, 0.09, 0.13, '#cbb873', { s: 9, gl: 0.7 }); }
        b.ell(-6, 1.4, s * 3.3, 2.1, 1.1, 0.9, (x, y) => (Math.sin(x * 8) > 0.5 ? d : c), { s: 24, gl: 0.6 });
      }
      const r = EOA.rng(8); for (let i = 0; i < 120; i++) { const u = 0.1 + r() * 0.62, a = (r() - 0.5) * 2.7, p = top.at(u, a), q = 0.05 + r() * r() * 0.15; if (p[0] > -2.2 && Math.abs(p[2]) > 0.75) continue; b.ell(p[0], p[1], p[2], q, q * 0.75, q, i % 3 ? (i & 1 ? '#96873f' : '#5d5426') : w, { s: 8, gl: 0.7 }); }
    },
    pajaroG(b) {
      const B = '#3a72b8', D = '#1f3f70', K = '#14161c', L = '#ece8de', G = '#8f98a8';
      for (const [m, r] of [[[[0, 0.02, 0], [-0.2, 0.56, 0], [-0.5, 1.12, 0], [-0.86, 1.62, 0]], [0.02, 0.17, 0.31, 0.44]], [[[-0.2, 0.18, 0], [-0.52, 0.68, 0], [-1.02, 1.3, 0]], [0.02, 0.13, 0.28]]]) b.tube(m, r, '#23242a', { s: 14, gl: 1.6 });
      b.tube([[0.03, 0.1, 0], [-0.12, 0.62, 0], [-0.4, 1.22, 0]], [0.015, 0.045, 0.06], '#565a66', { s: 6, gl: 1.8 }); for (const s of [-1, 1]) b.ell(-0.5, 1.42, s * 0.3, 0.13, 0.1, 0.05, '#0a0a0c', { s: 8 });
      const col = (u, k, s) => { const a = Math.abs(s); if (u < 0.1) return a > 0.55 ? L : D; if (u < 0.24) return k > 0.62 ? B : a > 0.5 && u < 0.2 ? L : k > 0.35 ? D : L; if (u < 0.3) return k > 0.7 ? B : K; return k < -0.1 ? G : Math.abs(s) > 0.75 ? '#5f93cf' : B; };
      const f = hide(b, [[-0.66, 1.4, 0.1, 0.12], [-0.86, 1.66, 0.52, 0.5], [-1.2, 2.05, 0.86, 0.84], [-1.68, 2.58, 0.99, 1.0], [-2.15, 3.08, 0.86, 0.9], [-2.7, 3.65, 1.2, 1.4], [-3.5, 4.45, 1.7, 2.15], [-4.8, 5.8, 2.0, 2.45], [-6.8, 7.7, 1.8, 2.0], [-8.4, 9.1, 1.0, 1.1]], 30, 28, col, { gl: 0.15 });
      for (let i = 0; i < 24; i++) { const u = 0.13 + i * 0.033, n = 13 + (i >> 1); for (let j = 0; j < n; j++) { const a = ((j + (i & 1) * 0.5) / n - 0.5) * 4.6; f.plume(u, a, 0.3 + u * 0.75, 0.11 + u * 0.24, col(u + 0.02, Math.cos(a), Math.sin(a)), { lift: 0.07 + u * 0.1, tip: 0.72 }); } }
      for (let i = 0; i < 7; i++) for (const s of i ? [-1, 1] : [1]) f.plume(0.17 + (i % 3) * 0.018, s * i * 0.06, 1.25 - i * 0.07, 0.15, i & 1 ? D : B, { lift: 0.8 - i * 0.05, n: 3 });
      for (const s of [-1, 1]) {
        b.tube([[-0.72, 1.62, s * 0.38], [-1.0, 2.0, s * 0.8], [-1.45, 2.55, s * 0.98]], [0.05, 0.13, 0.08], K, { s: 7 }); bigEye(b, [-0.98, 2.12, s * 0.78], 0.27, [0.55, 0.3, s * 0.78], '#4a2a16', '#1a0f0a', [0.62, 0.62]);
        const bar = (i) => (u) => (u > 0.88 ? L : u < 0.12 ? D : Math.sin(u * 42) > 0.45 ? K : i & 1 ? '#2f63a8' : '#4a86cc'), P = [-3.3, 4.75, s * 1.75];
        for (let i = 0; i < 9; i++) penacho(b, [P[0] - i * 0.22, P[1] + i * 0.2, P[2]], [-0.12 - i * 0.085, 0.16 + i * 0.05, s], [0.62, 0.78, 0], 5.2 - i * 0.26, 0.36, bar(i), { n: 14, lift: 0.75, drop: 1.5 });
        for (let i = 0; i < 8; i++) penacho(b, [P[0] - i * 0.2, P[1] + 0.16 + i * 0.2, P[2] - s * 0.1], [-0.08 - i * 0.09, 0.2 + i * 0.05, s], [0.62, 0.78, 0], 2.5 - i * 0.1, 0.34, (u) => (u > 0.86 ? L : i & 1 ? B : D), { n: 7, lift: 0.6, drop: 0.7 });
      }
    },
    osoG(b) {
      const f = '#b0906c', d = '#5e4936', K = '#1e1815', L = '#efe6d2';
      const col = (u, k, s) => { const q = (u - 0.55) * 2.3 - k * 0.42; if (u > 0.42 && q > -0.02 && q < 0.5) return q < 0.09 || q > 0.41 ? L : K; return u < 0.1 ? '#3a2d25' : Math.sin(u * 70 + s * 6) * Math.sin(s * 12) > 0.45 ? '#8f7252' : k < -0.4 ? '#8f7252' : f; };
      const h = hide(b, [[0.06, 0.34, 0.02, 0.04], [0, 0.36, 0.22, 0.23], [-0.5, 0.6, 0.31, 0.31], [-1.3, 1.12, 0.42, 0.42], [-2.1, 1.68, 0.56, 0.56], [-2.7, 2.08, 0.78, 0.78], [-3.4, 2.42, 0.96, 0.96], [-4.3, 2.75, 1.1, 1.2], [-5.4, 3.15, 1.6, 1.7], [-7, 3.5, 2.2, 2.2], [-9, 3.5, 2.2, 2.2]], 34, 22, col, { gl: 0.2 });
      b.ell(0.02, 0.38, 0, 0.13, 0.2, 0.22, '#15100e', { s: 16, gl: 2.4 }); b.ell(0.02, 0.2, 0, 0.09, 0.06, 0.12, '#7a2c38', { s: 10, gl: 1.4 }); for (const s of [-1, 1]) b.ell(0.13, 0.42, s * 0.09, 0.03, 0.05, 0.045, '#000000', { s: 7 });
      const r = EOA.rng(6); for (let i = 0; i < 520; i++) { const u = 0.13 + Math.pow(r(), 0.8) * 0.8, a = (r() - 0.5) * 5.2; h.plume(u, a, 0.16 + u * 0.85, 0.02 + u * 0.05, col(u, Math.cos(a), Math.sin(a)), { lift: 0.05 + u * 0.16, n: 1, tone: 0.82 + r() * 0.4 }); }
      for (let i = 0; i < 34; i++) h.plume(0.5 + i * 0.014, (r() - 0.5) * 0.24, 0.95 + r() * 0.4, 0.07, i & 1 ? K : d, { lift: 0.7, n: 2 });
      for (const s of [-1, 1]) {
        bigEye(b, [-2.62, 2.32, s * 0.66], 0.17, [0.42, 0.32, s * 0.85], '#3a2214', '#120b08', [0.6, 0.6]); b.tube([[-2.3, 2.3, s * 0.6], [-2.65, 2.56, s * 0.66], [-3, 2.5, s * 0.78]], [0.03, 0.06, 0.03], d, { s: 6 });
        b.push().move(-3.6, 3.2, s * 0.78).rx(s * 0.35); b.ell(0, 0.2, 0, 0.17, 0.42, 0.3, d, { s: 16 }); b.ell(0.1, 0.18, 0, 0.1, 0.3, 0.19, '#b48a78', { s: 12 }); b.pop();
        const A = [[-5.6, 2.7, 1.3], [-4.3, 1.75, 1.85], [-3.1, 1.0, 1.98], [-2.3, 0.5, 1.95]], W = [0.95, 0.66, 0.46, 0.4]; b.tube(A.map((p) => [p[0], p[1], s * p[2]]), W, '#a58c69', { col2: '#cdb894', s: 16, gl: 0.15 });
        for (let i = 0; i < 130; i++) { const q = r() * 2.7, j = Math.min(2, q | 0), t = q - j, a = (r() - 0.5) * 4, w = W[j] + (W[j + 1] - W[j]) * t, p = [0, 1, 2].map((n) => A[j][n] + (A[j + 1][n] - A[j][n]) * t), n = [0.45 * Math.cos(a), 0.85 * Math.cos(a), Math.sin(a)]; penacho(b, [p[0] + n[0] * w, p[1] + n[1] * w, s * p[2] + n[2] * w], [0.82, -0.5, 0], n, 0.55, 0.055, i % 3 ? '#c2ab84' : '#8d7452', { lift: 0.12, n: 1, tone: 0.85 + r() * 0.3 }); } b.tube([[-3.05, 1.04, s * 2.1], [-2.68, 0.77, s * 2.04]], [0.5, 0.47], K, { s: 16 }); b.ell(-2.1, 0.42, s * 1.95, 0.56, 0.4, 0.55, '#d9cdb6', { s: 18 });
        [[-0.34, 0.75], [0.02, 1.25], [0.36, 0.95]].forEach(([z, l]) => b.tube([[-1.85, 0.5, s * 1.95 + z], [-1.85 + l * 0.55, 0.62, s * 1.95 + z * 1.1], [-1.85 + l, 0.08, s * 1.95 + z * 1.15]], [0.15, 0.12, 0.012], '#2b231d', { col2: '#cbbd9e', s: 9, gl: 1.8 }));
      }
    },
    lagartijaG(b) {
      const c = '#567a38', d = '#2b4526', y = '#d9d09a', K = '#26321c';
      const col = (u, k, s) => { const a = Math.abs(s), q = Math.sin(u * 33) * Math.sin(s * 11); return k < 0.12 ? (Math.sin(u * 74) > 0 ? y : '#b8b878') : k < 0.42 && u > 0.28 ? K : k < 0.55 ? '#a9b85a' : u > 0.5 && Math.abs(s) < 0.2 ? d : q > 0.3 ? d : q < -0.5 ? '#7a9a44' : c; };
      const h = hide(b, [[0.08, 0.46, 0.02, 0.05], [-0.04, 0.5, 0.13, 0.21], [-0.4, 0.62, 0.25, 0.38], [-0.9, 0.8, 0.34, 0.54], [-1.35, 0.93, 0.41, 0.72], [-1.9, 0.95, 0.46, 0.88], [-2.5, 0.92, 0.5, 0.82], [-3.2, 0.95, 0.52, 0.68]], 24, 28, col, { low: 0.3, gl: 1 });
      b.anim(1, [0, 0, 1], [-2.1, 0.6, 0], -0.3, 0, () => { hide(b, [[0.03, 0.4, 0.02, 0.05], [-0.08, 0.38, 0.08, 0.19], [-0.45, 0.36, 0.14, 0.36], [-1, 0.36, 0.2, 0.52], [-1.6, 0.4, 0.27, 0.74], [-2.3, 0.5, 0.34, 0.76], [-3, 0.6, 0.4, 0.6]], 16, 18, (u, k, s) => (Math.abs(s) > 0.8 ? (Math.sin(u * 60) > 0 ? '#c4c07e' : y) : y), { high: 0.3, gl: 0.8 }); b.ell(-1.05, 0.47, 0, 0.98, 0.07, 0.44, '#8a2f3c', { s: 18, gl: 1.8 }); for (const s of [-1, 1]) { b.tube([[-0.2, 0.52, 0], [0.25, 0.54, s * 0.05], [0.55, 0.44, s * 0.2]], [0.05, 0.035, 0.008], '#c2415a', { s: 6, gl: 1.5 }); for (let i = 0; i < 9; i++) b.tube([[-0.16 - i * 0.13, 0.42 + i * 0.012, s * (0.17 + i * 0.035)], [-0.16 - i * 0.13, 0.55 + i * 0.012, s * (0.17 + i * 0.035)]], [0.03, 0.003], '#f4ecd2', { s: 5, gl: 1 }); } });
      for (const s of [-1, 1]) {
        bigEye(b, [-1.22, 1.06, s * 0.53], 0.2, [0.3, 0.42, s * 0.85], '#e2952a', '#8a3f12', [0.28, 0.6]); b.tube([[-0.82, 1.08, s * 0.44], [-1.2, 1.3, s * 0.53], [-1.62, 1.26, s * 0.62]], [0.04, 0.085, 0.05], d, { s: 7, gl: 0.9 });
        b.ell(-2.12, 0.98, s * 0.8, 0.13, 0.19, 0.07, '#17140e', { s: 12 }); b.ell(-0.12, 0.62, s * 0.13, 0.04, 0.03, 0.03, '#12100a', { s: 6 }); b.ell(-1.95, 0.72, s * 0.78, 0.4, 0.27, 0.16, '#7a9a44', { s: 16, gl: 1 });
        for (let i = 0; i < 5; i++) b.ell(-2.3 - i * 0.2, 0.86 - (i & 1) * 0.12, s * (0.84 - i * 0.02), 0.07, 0.07, 0.04, '#3fa9c4', { s: 8, gl: 1.4 });
      }
      for (let i = 0; i < 9; i++) h.plume(0.5 + i * 0.05, 0, 0.2, 0.05, '#c4cc6a', { lift: 0.17, n: 1 });
    },
    lagartijaS(b) { const f = (u) => PI * (0.04 + u * 0.92); b.surf((u, v) => { const a = v * 6.2832, r = Math.sin(f(u)); return [Math.cos(f(u)) * 1.5, Math.cos(a) * 0.82 * r, Math.sin(a) * r]; }, 9, 28, (u, v) => { const k = Math.cos(v * 6.2832), q = Math.sin(u * 9 + v * 30) * Math.sin(v * 63 + u * 4); return k < -0.35 ? '#d9d09a' : k < 0.02 ? (Math.sin(u * 14) > 0.45 ? '#3fa9c4' : '#a9b85a') : k < 0.3 ? '#26321c' : k < 0.42 ? '#a9b85a' : k > 0.965 ? '#2b4526' : k > 0.7 && k < 0.86 ? '#a9b85a' : k > 0.6 && k <= 0.7 ? '#26321c' : q > 0.3 ? '#2b4526' : '#567a38'; }, { raw: 1, gl: 1 }); b.leaf([0.1, 0.78, 0], PI, 0.42, 0.07, '#c4cc6a', { up: 0.2, n: 2 }); },
    lagartijaP(b) {
      const c = '#567a38', d = '#2b4526'; b.ell(0.05, 1.1, 0.45, 0.62, 0.42, 0.55, c, { s: 18, gl: 0.9 }); b.tube([[0, 1.15, 0.5], [-0.3, 1.35, 1.0], [-0.5, 1.2, 1.55]], [0.42, 0.34, 0.25], c, { s: 16, gl: 0.9 }); b.tube([[-0.5, 1.22, 1.52], [-0.1, 0.7, 1.75], [0.32, 0.16, 1.85]], [0.27, 0.21, 0.15], d, { col2: c, s: 14, gl: 0.9 }); b.ell(0.38, 0.13, 1.86, 0.24, 0.12, 0.24, c, { s: 12, gl: 0.8 });
      for (let k = -2; k <= 2; k++) { const l = 1 - Math.abs(k - 0.4) * 0.14, z = 1.86 + k * 0.14; b.tube([[0.42, 0.12, z], [0.42 + 0.45 * l, 0.2, z + k * 0.14], [0.42 + 0.85 * l, 0.07, z + k * 0.26]], [0.085, 0.065, 0.05], '#7a9a44', { s: 7, gl: 0.8 }); b.tube([[0.4 + 0.85 * l, 0.08, z + k * 0.26], [0.42 + 1.08 * l, 0.02, z + k * 0.33]], [0.05, 0.005], '#1f1a14', { s: 6, gl: 1.6 }); }
    },
    cola(b) {
      const n = 11; for (let i = 0; i < n; i++) b.anim(5, [0, 1, 0], [0.95 - i * 0.05, 0.1, 0], 0.09 + i * 0.05, -i * 0.55, () => { const x = 0.95 - i * 0.19, r = 0.21 * (1 - i / (n + 0.6)) + 0.012; b.tube([[x, r, 0], [x - 0.21, r * 0.94, 0]], [r, r * 0.92], i & 1 ? '#2b4526' : '#567a38', { s: 13, gl: 0.8 }); }); b.ell(0.95, 0.2, 0, 0.05, 0.16, 0.16, '#a8323a', { s: 12, gl: 1.8 });
    },
    gato(b) { b.push().ry(-0.75).scale(0.32).move(0.8, 1.9, 0); EN.gatoC(b); EN.ojosG(b); b.pop(); },
    gatoG(b) {
      const f = '#d98a3c', d = '#8f4718', L = '#f3e9d8', pad = '#d07f86';
      const col = (u, k, s) => (u < 0.2 + Math.abs(s) * 0.03 ? '#e6d9c2' : k > -0.35 && Math.sin(u * 46 + Math.abs(s) * 2.6) > 0.42 ? d : k < -0.4 ? '#ecc088' : k > 0.75 ? '#c87a30' : f);
      const h = hide(b, [[-0.05, 0.5, 0.05, 0.2], [-0.2, 0.52, 0.36, 0.8], [-0.65, 0.66, 0.58, 1.06], [-1.2, 0.92, 0.68, 1.04], [-1.85, 1.5, 0.72, 0.88], [-2.7, 2.55, 0.8, 0.86], [-3.9, 4.1, 1.02, 1.08], [-5.6, 6.2, 1.4, 1.45], [-8.2, 9.2, 2, 2]], 36, 24, col, { gl: 0.15 });
      b.ell(-0.95, 0.18, 0, 0.6, 0.2, 0.62, pad, { s: 20, gl: 0.7 });
      for (const [z, x] of [[-0.8, -0.42], [-0.28, -0.08], [0.28, -0.08], [0.8, -0.42]]) { b.ell(x, 0.44, z, 0.45, 0.43, 0.3, (nx, ny) => (nx < -0.3 && ny > 0 ? '#dccfb8' : L), { s: 24, gl: 0.15 }); b.ell(x + 0.12, 0.1, z, 0.23, 0.12, 0.2, pad, { s: 12, gl: 0.7 }); b.ell(x + 0.36, 0.5, z, 0.13, 0.13, 0.12, '#cfa9a0', { s: 9 }); b.tube([[x + 0.34, 0.5, z], [x + 0.6, 0.52, z], [x + 0.78, 0.3, z], [x + 0.82, 0.02, z]], [0.1, 0.085, 0.05, 0.005], '#fff6e2', { col2: '#b9a88c', s: 9, gl: 2.6 }); }
      const r = EOA.rng(4); for (let i = 0; i < 420; i++) { const u = 0.14 + r() * 0.8, a = (r() - 0.5) * 6.2; h.plume(u, a, -0.26 - u * 0.5, 0.035 + u * 0.05, col(u, Math.cos(a), Math.sin(a)), { lift: 0.06 + u * 0.12, n: 1, tone: 0.86 + r() * 0.32 }); }
    },
    gatoC(b) { // cabeza que vigila desde el fondo; los ojos son ojosG
      const f = '#d98a3c', d = '#8f4718', L = '#f3e9d8', st = (x, y, z) => (y > 0.35 && Math.abs(z) < 0.5 && Math.sin(z * 21) > 0.25 ? d : Math.abs(z) > 0.55 && Math.sin(y * 13 + 1) > 0.4 ? d : f);
      b.ell(-1.15, 0.05, 0, 1.25, 1.5, 1.85, st, { s: 40, gl: 0.12 }); b.ell(-3.6, -1.1, 0, 2.6, 1.7, 2.3, f, { s: 30, gl: 0.1 }); for (const s of [-1, 1]) { b.ell(-0.15, -0.72, s * 0.36, 0.5, 0.4, 0.48, L, { s: 22, gl: 0.12 }); b.tube([[-1.1, 1.0, s * 1.05], [-1.15, 1.7, s * 1.3], [-1.2, 2.35, s * 1.42]], [0.62, 0.38, 0.03], f, { s: 12 }); b.tube([[-0.86, 1.1, s * 1.05], [-0.93, 1.65, s * 1.28], [-1.02, 2.1, s * 1.38]], [0.42, 0.25, 0.02], '#c98a80', { s: 10 }); b.ell(-0.07, 0, s * 0.95, 0.16, 0.5, 0.62, '#2a1710', { s: 22 }); b.tube([[0.12, 0.42, s * 0.35], [0.02, 0.62, s * 0.95], [-0.25, 0.4, s * 1.55]], [0.05, 0.1, 0.04], d, { s: 7 }); for (let i = -1; i <= 1; i++) b.tube([[0.2, -0.7 + i * 0.12, s * 0.6], [0.35, -0.62 + i * 0.3, s * 1.6], [0.1, -0.72 + i * 0.55, s * 2.6]], [0.022, 0.016, 0.003], '#fffaf0', { s: 4, gl: 1 }); }
      b.ell(0.32, -0.42, 0, 0.17, 0.13, 0.2, '#c96a70', { s: 12, gl: 1.4 }); b.ell(-0.1, -1.15, 0, 0.4, 0.26, 0.42, L, { s: 16 }); b.tube([[0.36, -0.72, -0.42], [0.42, -0.86, -0.2], [0.4, -0.66, 0], [0.42, -0.86, 0.2], [0.36, -0.72, 0.42]], 0.03, '#4a231c', { s: 5 });
      const r = EOA.rng(9); for (let i = 0; i < 150; i++) { const a = r() * 6.28, q = 0.72 + r() * 0.25, y = Math.sin(a) * q, z = Math.cos(a) * q, x = Math.sqrt(1 - q * q); b.leaf([-1.15 + x * 1.25, 0.05 + y * 1.5, z * 1.85], z > 0 ? 1.4 : -1.4, 0.45, 0.05, st(x, y, z), { up: y * 0.4, n: 2 }); }
    },
    ojosG(b) { for (const s of [-1, 1]) { b.ell(0, 0, s * 0.95, 0.16, 0.42, 0.52, (x, y, z) => (Math.hypot(y, z) > 0.8 ? '#5f8a1c' : '#c8e04a'), { s: 24, gl: 2, em: 0.7 }); b.ell(0.12, 0, s * 0.95, 0.08, 0.36, 0.1, '#0a0c08', { s: 14, gl: 3 }); b.ell(0.17, 0.17, s * 0.95 + 0.13, 0.03, 0.08, 0.08, '#ffffff', { s: 8, em: 1 }); } },
    lengua(b) { b.ell(0, 0, 0, 0.5, 0.5, 0.5, (x, y) => (y > 0.3 ? '#d8788a' : '#b84a60'), { s: 18, gl: 2.4 }); },
  });

  /* ---------- naturaleza ---------- */
  const wind = (b, k, fn) => b.anim(3, [0, 1, 0], [0, 0, 0], k, 0, fn);
  const blade = (b, x, z, a, h, w, bend, c, c2, n = 6) => b.surf((u, v) => { const q = (v - 0.5) * 2 * w * (1 - u ** 1.6), r = bend * u * u; return [x + Math.cos(a) * r - Math.sin(a) * q, h * u - bend * 0.18 * u * u, z + Math.sin(a) * r + Math.cos(a) * q]; }, n, 2, (u, v) => EOA.V.mul(EOA.V.lerp(EOA.rgb(c), EOA.rgb(c2), u), v === 0.5 ? 0.8 : 1), { gl: 0.12 });
  const fern = (b, h, n, c, c2) => { for (let k = 0; k < n; k++) { const a = (k / n) * 6.283; const pt = (u) => [Math.cos(a) * h * 0.75 * u, h * (u * 1.25 - u * u * 0.7), Math.sin(a) * h * 0.75 * u]; b.tube([0, 0.25, 0.5, 0.75, 1].map(pt), [0.03, 0.025, 0.02, 0.014, 0.004], c, { s: 5 }); for (let i = 1; i < 10; i++) for (const s of [-1, 1]) b.leaf(pt(i / 10), a + s * 1.15, h * 0.34 * (1.05 - i / 10), h * 0.055, i & 1 ? c : c2, { drop: 0.05, n: 3, m: 2 }); } };
  const mush = (b, s, c, spot, em = 0) => { b.tube([[0, 0, 0], [0.03 * s, 0.4 * s, 0], [0, 0.8 * s, 0]], [0.16 * s, 0.11 * s, 0.1 * s], '#f0e2c4', { s: 11 }); b.tube([[0, 0.6 * s, 0], [0, 0.54 * s, 0]], [0.12 * s, 0.2 * s], '#e0cda4', { s: 12 }); b.surf((u, v) => { const a = v * 6.2832, r = Math.sin(u * PI * 0.62) * 0.6 * s; return [Math.cos(a) * r, (0.76 + 0.42 * Math.cos(u * PI * 0.62)) * s, Math.sin(a) * r]; }, 7, 18, c, { gl: 0.9, em }); b.surf((u, v) => { const a = v * 6.2832, r = (0.08 + u * 0.48) * s; return [Math.cos(a) * r, (0.74 - u * 0.12) * s, Math.sin(a) * r]; }, 2, 30, (u, v) => (Math.round(v * 30) & 1 ? '#f4e6c8' : '#c8ae80'), { em: em * 0.6 }); for (let i = 0; i < 11; i++) { const a = i * 2.4, u = 0.12 + (i / 11) * 0.72, r = Math.sin(u * PI * 0.62) * 0.6 * s; b.ell(Math.cos(a) * r, (0.77 + 0.42 * Math.cos(u * PI * 0.62)) * s, Math.sin(a) * r, 0.07 * s, 0.035 * s, 0.07 * s, spot, { s: 6, em: em * 1.4 }); } };
  const NAT = {
    tuft(b) { wind(b, 0.09, () => { for (let i = 0; i < 7; i++) { const a = i * 2.4; blade(b, Math.cos(a) * 0.05, Math.sin(a) * 0.05, a, 0.13 + (i % 3) * 0.04, 0.022, 0.09, '#4a6a22', '#94a850', 3); } }); },
    pasto(b) { wind(b, 0.05, () => { for (let i = 0; i < 11; i++) { const a = i * 2.4 + 0.4; blade(b, Math.cos(a) * 0.14, Math.sin(a) * 0.14, a, 1.3 + ((i * 7) % 5) * 0.28, 0.075, 0.5 + (i % 4) * 0.16, '#3f7a1a', i & 1 ? '#a8cf3e' : '#86b82e'); } }); },
    /* mata ancha para el primer plano, junto a la lente */
    mata(b) { for (let i = 0; i < 13; i++) { const a = i * 2.4 + 0.4; blade(b, Math.cos(a) * 0.22, Math.sin(a) * 0.22, a, 1.5 + ((i * 7) % 5) * 0.3, 0.2 + (i % 3) * 0.05, 0.4 + (i % 4) * 0.2, '#2f6416', i & 1 ? '#9cc63a' : '#6fa42a', 8); } },
    trebol(b) { wind(b, 0.05, () => { for (let k = 0; k < 4; k++) { const x = [0, 0.32, -0.26, 0.06][k], z = [0, 0.14, 0.2, -0.32][k], h = [0.85, 0.6, 0.55, 0.45][k]; b.tube([[x * 0.3, 0, z * 0.3], [x, h, z]], 0.025, '#5d8f2c', { s: 5 }); for (let i = 0; i < 3; i++) b.leaf([x, h, z], i * 2.094 + k, 0.36, 0.2, '#4f9a30', { up: 0.06, drop: 0.06, vein: '#a8d878', pw: 1.3, n: 7 }); } }); },
    helecho: (b) => wind(b, 0.03, () => fern(b, 1.5, 7, '#3f7f2a', '#5fa035')),
    hongo: (b) => { mush(b, 0.95, '#b04a2a', '#e8cfa8'); b.push().move(0.42, 0, 0.26).scale(0.42); mush(b, 1, '#c06038', '#ecd6b0'); b.pop(); },
    hongoluz: (b) => { mush(b, 0.85, '#2fb8a8', '#c8fff0', 0.7); b.push().move(0.38, 0, 0.24).scale(0.5); mush(b, 1, '#4a8fe0', '#d8f0ff', 0.7); b.pop(); },
    flor(b) { wind(b, 0.035, () => { b.tube([[0, 0, 0], [0.05, 0.5, 0], [0, 1, 0]], 0.035, '#5d8f2c', { s: 6 }); b.leaf([0.03, 0.3, 0], 0.6, 0.45, 0.13, LEAF, { up: 0.2, drop: 0.12 }); b.leaf([0.03, 0.4, 0], 3.6, 0.4, 0.12, LEAF, { up: 0.2, drop: 0.12 }); b.push().move(0, 1, 0).rz(0.1).rx(0.35); for (let i = 0; i < 13; i++) b.leaf([0, 0, 0], i * 0.4833, 0.44, 0.085, '#fbf7ee', { up: 0.07, drop: 0.04, vein: '#e0d8ec', pw: 1.2 }); b.ell(0, 0.05, 0, 0.14, 0.09, 0.14, (x, y, z) => (Math.sin(x * 22) * Math.sin(z * 22) > 0 ? '#ffc62e' : '#e89a14'), {}); b.pop(); }); },
    hoja: (b) => { b.leaf([-0.62, 0.05, 0.05], 0, 1.3, 0.42, '#c8702a', { up: 0.32, drop: 0.28, vein: '#7a3a14', n: 12, fold: 0.35 }); b.leaf([0.42, 0.03, -0.42], 2.4, 0.95, 0.3, '#d8a032', { up: 0.24, drop: 0.2, vein: '#8a5a1c', n: 10 }); b.tube([[-0.62, 0.05, 0.05], [-0.9, 0.12, 0.08]], 0.02, '#7a3a14', { s: 5 }); },
    bellota: (b) => { b.push().move(0, 0.2, 0).rz(1.25); acorn(b, 0, 0, 0, 1.25); b.pop(); },
    piedra: (b) => { b.rock(0, 0.2, 0, 0.46, 0.4, 0.38, '#8f8c84', 3); b.rock(0.36, 0.1, 0.2, 0.22, 0.2, 0.2, '#a39e92', 8); b.rock(-0.34, 0.08, 0.26, 0.15, 0.13, 0.15, '#7d7a74', 12); b.ell(-0.05, 0.44, -0.05, 0.24, 0.07, 0.2, '#6f9a34', { s: 10, gl: 0 }); },
    /* pilares de roca de las mesetas: remate a la altura del terreno */
    pilar1: (b) => { b.rock(0, 0.29, 0, 0.21, 0.42, 0.18, '#ffffff', 21, 0.2, { gl: 0.12 }); b.rock(0.16, 0.12, 0.08, 0.14, 0.24, 0.13, '#ffffff', 5, 0.25, { gl: 0.1 }); },
    pilar2: (b) => { b.rock(0, 0.27, 0, 0.17, 0.41, 0.22, '#ffffff', 37, 0.2, { gl: 0.12 }); b.rock(-0.13, 0.08, -0.12, 0.13, 0.2, 0.12, '#ffffff', 8, 0.25, { gl: 0.1 }); },
    pilar3: (b) => b.rock(0, 0.28, 0, 0.24, 0.44, 0.19, '#ffffff', 55, 0.22, { gl: 0.12 }),
    /* puente de ramitas atadas, a lo largo de X */
    puente: (b) => { const y = (x) => 0.06 + 0.1 * (1 - (x / 0.95) ** 2); for (const [z, r, c, k] of [[-0.13, 0.085, BARK, 0.05], [0.05, 0.1, '#6b4a30', -0.04], [0.21, 0.07, '#7a5a3a', 0.03]]) b.tube([-0.98, -0.5, 0, 0.5, 0.98].map((x) => [x, y(x), z + k * Math.sin(x * 4)]), [r, r * 0.92, r * 0.95, r * 0.85, r * 0.75], c, { cap: '#b08c5c', s: 9 }); b.tube([[0.3, 0.16, -0.14], [0.5, 0.34, -0.36]], [0.04, 0.02], BARK, { cap: '#b08c5c', s: 6 }); b.leaf([-0.2, 0.2, 0.02], 2.2, 0.5, 0.13, '#a08a4c', { up: 0.1, drop: 0.08, vein: '#6a5628' }); },
    roca1: (b) => b.rock(0, 0, 0, 0.3, 0.34, 0.26, '#ffffff', 21, 0.32, { gl: 0.05 }), roca2: (b) => b.rock(0, 0, 0, 0.26, 0.4, 0.3, '#ffffff', 37, 0.34, { gl: 0.05 }), roca3: (b) => b.rock(0, 0, 0, 0.36, 0.28, 0.24, '#ffffff', 55, 0.3, { gl: 0.05 }),
    /* tronco: el túnel se arma con tramos de raíz hueca a lo largo de X */
    tunel: (b) => {
      const R = (u, a) => 0.86 + 0.05 * Math.sin(a * 7 + 1) + 0.035 * Math.sin(a * 13 + u * 3) + 0.03 * Math.sin(u * PI);
      b.surf((u, v) => { const a = v * PI, r = R(u, a); return [-0.34 + u * 0.68, Math.sin(a) * r * 1.12 - 0.02, Math.cos(a) * r]; }, 4, 26, (u, v) => { const k = Math.sin(v * PI * 7 + 1) + 0.5 * Math.sin(v * PI * 13 + u * 3), m = v > 0.52 && v < 0.66; return m ? '#48592e' : k < -0.6 ? '#3a261a' : k > 0.7 ? '#8a6444' : '#6a4a32'; }, { gl: 0.12 });
    },
    tunelboca: (b) => {
      const P = [], n = 14; for (let i = 0; i <= n; i++) { const a = (i / n) * PI; P.push([0.02 * Math.sin(i * 2.3), Math.sin(a) * 0.93 - 0.04, Math.cos(a) * 0.85]); } b.tube(P, P.map((_, i) => 0.13 + 0.035 * Math.sin(i * 1.9)), '#a87c50', { s: 9 });
      b.surf((u, v) => { const a = v * PI; return [-0.16, Math.sin(a) * 0.9 * u - 0.02, Math.cos(a) * 0.86 * u]; }, 3, 16, () => '#0a0604', { gl: 0 });
      for (const [a, l] of [[0.5, 0.26], [1.1, 0.34], [1.7, 0.24], [2.4, 0.32]]) { const y = Math.sin(a) * 0.98, z = Math.cos(a) * 0.9; b.tube([[-0.02, y, z], [l, y + 0.04, z * 1.03]], [0.06, 0.006], '#d0a878', { s: 5 }); }
    },
    repisa: (b) => { for (const [x, y, z, r, c] of [[0, 0.16, 0, 0.62, '#b8743a'], [0.16, 0.42, -0.06, 0.48, '#c88a48'], [0.02, 0.64, -0.12, 0.34, '#d8a060']]) { b.surf((u, v) => { const a = v * 6.2832, q = r * u * (1 + 0.07 * Math.sin(a * 5 + r * 9)); return [x + Math.cos(a) * q, y + 0.09 * (1 - u * u), z + Math.sin(a) * q * 0.8]; }, 5, 22, (u) => (u > 0.82 ? '#f0dcb4' : u > 0.55 ? c : '#8a5028'), { raw: 1, gl: 0.6 }); b.tube([[x, y + 0.04, z], [x * 0.6, y - 0.18, z]], [r * 0.8, r * 0.3], '#ead6b0', { s: 14 }); } },
    viruta: (b) => { b.surf((u, v) => { const a = u * 7.5, r = 0.07 + u * 0.13; return [Math.cos(a) * r, 0.2 + Math.sin(a) * r, (v - 0.5) * 0.3 + u * 0.1]; }, 20, 3, (u, v) => (v < 0.4 ? '#c89a62' : '#dcb880'), { gl: 0.4 }); },
    resina: (b) => { for (const [x, z, r, h] of [[0, 0, 0.36, 0.52], [0.4, 0.14, 0.23, 0.32], [-0.3, 0.28, 0.19, 0.25]]) b.ell(x, h * 0.72, z, r, h * 0.78, r, (nx, y, nz) => (y > 0.45 ? '#ffc040' : y > -0.1 ? '#f09a1c' : '#b85c0c'), { s: 20, gl: 3, em: 0.28 }); b.ell(0.05, 0.03, 0.1, 0.66, 0.05, 0.5, '#d07a14', { s: 22, gl: 2.6, em: 0.15 }); },
    p_astilla: (b) => { for (const [z, a, c, d] of [[-0.2, 0.06, '#c89a62', '#a87844'], [0.19, -0.05, '#b88850', '#dcb47c']]) { b.push().move(0, 0, z).ry(a); const w = (x) => 0.19 * Math.min(1, (1.12 - Math.abs(x)) * 3.2) + 0.01; b.surf((u, v) => { const x = -1.1 + u * 2.2, t = v * 6.2832; return [x, 0.1 + 0.06 * (1 - x * x) + Math.sin(t) * 0.065, Math.cos(t) * w(x)]; }, 16, 10, (u, v) => (Math.sin(v * 31 + u * 2) > 0.35 ? d : c), { gl: 0.2 }); b.pop(); } },
    /* Puentes según el lugar: miden unas 2 casillas y apoyan en los extremos */
    p_paleta: (b) => { for (const [z, a, c, s] of [[-0.21, 0.05, '#d8b27a', '#c8506a'], [0.23, -0.07, '#cfa66c', '#8a5a34']]) { b.push().move(0, 0, z).ry(a); const w = 0.2, h = 0.075; b.surf((u, v) => { const t = v * 6.2832, k = u < 0.75 ? u / 0.75 : 1, x = (Math.sign(Math.cos(t)) * 0.86 + Math.cos(t) * w) * k; return [x, 0.05 + 0.07 * (1 - x * x) + (u < 0.75 ? h : h * (1 - (u - 0.75) / 0.25)), Math.sin(t) * w * k]; }, 8, 28, (u, v) => { const x = Math.cos(v * 6.2832); return u > 0.8 ? '#a67c48' : x > 0.2 && u > 0.34 + 0.06 * Math.sin(v * 40) ? s : Math.sin(v * 50) > 0.6 ? '#c49a60' : c; }, { raw: 1, gl: 0.25 }); b.pop(); } },
    p_cuchara: (b) => {
      b.surf((u, v) => { const a = v * 6.2832; return [-0.62 + Math.cos(a) * u * 0.46, 0.07 + 0.15 * u * u, Math.sin(a) * u * 0.33 * (1 + 0.14 * Math.cos(a))]; }, 6, 26, (u) => (u > 0.86 ? '#eef2f4' : '#a4adb6'), { raw: 1, gl: 3 });
      b.surf((u, v) => { const x = -0.18 + u * 1.26, a = v * 6.2832, w = 0.075 + 0.1 * Math.pow(u, 1.6) * (u > 0.94 ? 0.75 : 1); return [x, 0.21 + Math.sin(u * PI) * 0.08 - u * 0.1 + Math.sin(a) * 0.045, Math.cos(a) * w]; }, 12, 12, (u) => (u > 0.72 && u < 0.76 ? '#8a939c' : '#c2cad0'), { raw: 1, gl: 3 }); },
    p_pajita: (b) => { for (const [z, a, c] of [[-0.17, 0.05, '#c23a34'], [0.16, -0.06, '#3a7a9a']]) { b.push().move(0, 0, z).ry(a); b.surf((u, v) => { const x = -1.06 + u * 2.12, t = v * 6.2832, r = 0.135; return [x, 0.15 + 0.03 * (1 - x * x) + Math.sin(t) * r, Math.cos(t) * r]; }, 26, 12, (u, v) => ((((u * 5 + v) % 1) + 1) % 1 < 0.45 ? c : '#f2e8d6'), { raw: 1, gl: 0.5 }); for (const s of [-1, 1]) b.tube([[s * 1.045, 0.15, 0], [s * 1.062, 0.15, 0]], [0.105, 0.105], '#4a3226', { s: 12 }); b.pop(); } },
    p_junco: (b) => { [[-0.26, 0.05, '#a89a52'], [0, -0.03, '#8f9a4c'], [0.25, 0.04, '#b8a660']].forEach(([z, a, c], i) => { b.push().move(0, 0, z).ry(a); b.tube([-1.04, -0.5, 0, 0.5, 1.04].map((x) => [x, 0.12 + 0.05 * (1 - x * x), 0]), [0.115, 0.11, 0.115, 0.11, 0.1], c, { s: 10, gl: 0.6, cap: '#5a4a2a' }); for (const x of [-0.62 + i * 0.12, 0.05 + i * 0.1, 0.6 - i * 0.05]) b.tube([[x - 0.025, 0.12 + 0.05 * (1 - x * x), 0], [x + 0.025, 0.12 + 0.05 * (1 - x * x), 0]], [0.13, 0.13], '#6e6a34', { s: 10 }); b.pop(); }); for (const x of [-0.5, 0.52]) b.tube([[x, 0.1, -0.4], [x, 0.31, -0.24], [x + 0.03, 0.32, 0.22], [x, 0.1, 0.4]], [0.025, 0.03, 0.03, 0.025], '#d8cc94', { s: 6 }); },
    p_corteza: (b) => { b.surf((u, v) => { const x = -1.04 + u * 2.08 + Math.sin(v * 17) * 0.05, a = (v - 0.5) * 2.5, r = 0.42 + 0.03 * Math.sin(v * 31 + u * 5); return [x, -0.13 + 0.05 * (1 - x * x) + Math.cos(a) * r, Math.sin(a) * r]; }, 14, 18, (u, v) => (Math.sin(v * 31 + u * 5) > 0.45 ? '#3c2e2a' : Math.sin(u * 23 + v * 9) > 0.7 ? '#7a6656' : '#5c4a40'), { gl: 0.1 }); for (let i = 0; i < 7; i++) { const x = -0.75 + i * 0.24, z = Math.sin(i * 2.3) * 0.24; b.ell(x, 0.27 - Math.abs(z) * 0.2, z, 0.12, 0.05, 0.1, i & 1 ? '#5a8a5e' : '#44704e', { s: 9 }); } for (const [x, z, s] of [[0.62, 0.2, 1], [0.76, 0.1, 0.7], [-0.7, -0.22, 0.85]]) { b.tube([[x, 0.2, z], [x, 0.2 + 0.18 * s, z]], [0.025, 0.02], '#bfe8dc', { s: 6 }); b.ell(x, 0.2 + 0.2 * s, z, 0.09 * s, 0.055 * s, 0.09 * s, '#4adcc8', { s: 12, em: 0.7, gl: 0.6 }); } },
    /* cocina */
    garbanzo: (b) => { b.ell(0, 0.4, 0, 0.44, 0.4, 0.4, (x, y, z) => (Math.abs(z) < 0.09 && x > -0.2 ? '#a88444' : y > 0.5 ? '#e2c488' : '#cfa962'), { s: 18, gl: 0.7 }); b.ell(0.4, 0.44, 0, 0.13, 0.1, 0.09, '#d8b670', { s: 10, gl: 0.7 }); },
    azucar: (b) => { b.push().move(0, 0.42, 0); b.surf((u, v) => { const a = v * 6.2832, p = (u - 0.5) * PI, q = (c) => Math.sign(c) * Math.pow(Math.abs(c), 0.22); return [q(Math.cos(p)) * q(Math.cos(a)) * 0.44, q(Math.sin(p)) * 0.42, q(Math.cos(p)) * q(Math.sin(a)) * 0.44]; }, 8, 16, (u, v) => (Math.sin(u * 61) * Math.sin(v * 97) > 0.35 ? '#fffaf0' : '#e2dccf'), { raw: 1, gl: 0.9 }); b.pop(); },
    arroz: (b) => { for (const [x, z, a] of [[0, 0, 0.4], [0.3, 0.16, 2.1]]) b.tube([0, 1, 2, 3].map((i) => [x + Math.cos(a) * (i - 1.5) * 0.12, 0.07, z + Math.sin(a) * (i - 1.5) * 0.12]), [0.03, 0.07, 0.07, 0.025], '#ece4d0', { s: 8, gl: 1.2 }); },
    lenteja: (b) => { b.ell(0, 0.08, 0, 0.2, 0.08, 0.2, '#8a5a2e', { s: 14, gl: 0.9 }); b.ell(0.3, 0.07, 0.14, 0.18, 0.07, 0.18, '#a06a34', { s: 14, gl: 0.9 }); },
    macarron: (b) => { b.surf((u, v) => { const t = -0.9 + u * 1.8, a = v * 6.2832, r = 0.2 + 0.012 * Math.cos(a * 9); return [Math.sin(t) * (0.8 + Math.cos(a) * r), 0.2 + Math.sin(a) * r, Math.cos(t) * (0.8 + Math.cos(a) * r) - 0.65]; }, 7, 14, (u, v) => (Math.round(v * 14) & 1 ? '#e0b258' : '#c89a44'), { raw: 1, gl: 0.8 }); for (const s of [-1, 1]) b.ell(Math.sin(s * 0.9) * 0.8, 0.2, Math.cos(0.9) * 0.8 - 0.65, 0.13, 0.13, 0.13, '#5a3a18', { s: 10 }); },
    corcho: (b) => { b.tube([[-1.25, 0.68, 0], [-1.2, 0.68, 0], [1.2, 0.68, 0], [1.25, 0.68, 0]], [0.62, 0.68, 0.68, 0.62], '#b88a58', { s: 26, cap: '#c89c68' }); const r = EOA.rng(5); for (let i = 0; i < 40; i++) { const a = r() * 6.28; b.ell((r() - 0.5) * 2.2, 0.68 + Math.cos(a) * 0.665, Math.sin(a) * 0.665, 0.09 * r() + 0.03, 0.035, 0.05, '#7e5830', { s: 6 }); } for (const x of [-0.5, 0.5]) b.tube([[x, 0.68, 0], [x + 0.05, 0.68, 0]], [0.69, 0.69], '#7a2430', { s: 26 }); },
    cuchara: (b) => { b.surf((u, v) => { const a = v * 6.2832, r = u; return [-0.3 + Math.cos(a) * r * 1.75, 0.12 + 0.55 * r * r - (r > 0.94 ? 0.02 : 0), Math.sin(a) * r * 1.2 * (1 - 0.12 * Math.cos(a))]; }, 12, 40, (u) => (u > 0.93 ? '#e4e8ec' : '#a8b0b8'), { raw: 1, gl: 3 }); b.surf((u, v) => { const x = 1.3 + u * 8, w = 0.24 + 0.26 * u * u, a = v * 6.2832; return [x, 0.62 + Math.sin(u * PI) * 0.35 - u * 0.4 + Math.sin(a) * 0.09, Math.cos(a) * w]; }, 14, 16, () => '#b4bcc4', { raw: 1, gl: 3 }); },
    albahaca: (b) => { wind(b, 0.05, () => { b.tube([[0, 0, 0], [0.03, 0.7, 0], [0, 1.25, 0]], [0.05, 0.04, 0.02], '#5a7a34', { s: 7 }); for (let i = 0; i < 12; i++) { const a = i * 2.4, y = 0.3 + (i / 12) * 0.95, l = 0.75 - (i / 12) * 0.35; b.leaf([0, y, 0], a, l, l * 0.4, i % 3 ? '#3f7a34' : '#528f3c', { up: 0.45, drop: 0.5, vein: '#86b058', fold: 0.35, n: 8, gl: 0.6 }); } }); },
    guija: (b) => { b.rock(0, 0.03, 0, 0.09, 0.06, 0.08, '#a8a294', 5); b.rock(0.16, 0.02, 0.08, 0.05, 0.04, 0.05, '#7f796c', 6); },
    rama: (b) => { b.tube([[-0.9, 0.1, 0], [-0.3, 0.13, 0.06], [0.3, 0.1, -0.03], [0.9, 0.12, 0.05]], [0.1, 0.09, 0.08, 0.06], BARK, { cap: CUT, s: 9 }); b.tube([[0.1, 0.12, 0], [0.42, 0.4, 0.22]], [0.05, 0.025], BARK, { cap: CUT }); b.leaf([0.42, 0.4, 0.22], 0.4, 0.36, 0.12, LEAF, { drop: 0.1 }); },
    tabla: (b) => { b.tube([[0.02, 0.03, -0.72], [-0.02, 0.06, -0.2], [0.02, 0.05, 0.3], [0, 0.03, 0.72]], [0.09, 0.085, 0.095, 0.075], '#6e4e34', { cap: '#b08c5c', s: 9 }); },
    sandwich: (b) => { b.rock(0, 0.24, 0, 0.42, 0.3, 0.38, '#dcc598', 5, 0.3, { gl: 0 }); b.rock(0.26, 0.14, 0.2, 0.22, 0.17, 0.2, '#e6d4ac', 8, 0.35, { gl: 0 }); b.rock(-0.3, 0.2, -0.06, 0.17, 0.27, 0.32, '#a86a34', 12, 0.25, { gl: 0.2 }); for (let i = 0; i < 9; i++) { const a = i * 2.4; b.ell(Math.cos(a) * 0.22, 0.34 + 0.08 * Math.sin(i * 3), Math.sin(a) * 0.22, 0.05, 0.04, 0.05, '#b89c68', { s: 6, gl: 0 }); } },
    galleta: (b) => { b.surf((u, v) => { const a = -1.9 + v * 3.5, e = 1 + 0.05 * Math.sin(v * 31), r = u < 0.6 ? (u / 0.6) * 0.5 : 0.5 + 0.09 * Math.sin(((u - 0.6) / 0.4) * PI); return [Math.cos(a) * r * e - 0.12, u < 0.6 ? 0.25 : 0.25 * (1 - (u - 0.6) / 0.4), Math.sin(a) * r * e]; }, 10, 24, (u, v) => (u > 0.75 ? '#94602e' : Math.sin(u * 40) * Math.sin(v * 30) > 0.4 ? '#a8743c' : '#b88548'), { raw: 1 }); b.rock(-0.13, 0.12, 0, 0.13, 0.13, 0.42, '#c89a5c', 7, 0.35, { gl: 0 }); for (let i = 0; i < 8; i++) { const a = -1.6 + ((i * 5) % 8) * 0.42, r = 0.16 + (i % 3) * 0.13; b.rock(Math.cos(a) * r - 0.1, 0.25, Math.sin(a) * r, 0.05, 0.035, 0.05, '#3c2014', i + 2, 0.3, { gl: 0.6 }); } for (const [x, z, r] of [[-0.42, 0.2, 0.09], [-0.36, -0.22, 0.07], [-0.55, -0.02, 0.05]]) b.rock(x, r * 0.6, z, r, r * 0.8, r, '#b88548', (r * 300) | 0, 0.35, { gl: 0 }); },
    migaja: (b) => { for (const [x, z, r, q] of [[0, 0, 0.15, 3], [0.24, 0.08, 0.09, 8], [-0.13, 0.2, 0.07, 13]]) b.rock(x, r * 0.6, z, r, r * 0.8, r, q & 1 ? '#c8a468' : '#d8bc88', q, 0.35, { gl: 0 }); },
    fresa: (b) => { for (const [x, z, r, c] of [[0, 0, 0.3, '#a81c22'], [0.42, 0.16, 0.24, '#b8262a'], [0.02, 0.44, 0.22, '#981a20']]) { b.ell(x, r, z, r, r * 0.97, r, (nx, ny, nz) => (Math.abs(Math.sin(Math.atan2(nz, nx) * 4)) < 0.16 ? '#d06a5c' : c), { s: 22, gl: 2.4 }); b.tube([[x, r * 1.9, z], [x + 0.03, r * 2.15, z]], [0.05, 0.02], '#4a3420', { s: 6 }); } b.tube([[0.03, 0.62, 0], [0.24, 0.72, 0.2], [0.42, 0.5, 0.17]], 0.018, '#7d8a3c', { s: 5 }); b.tube([[0.24, 0.72, 0.2], [0.04, 0.47, 0.43]], 0.018, '#7d8a3c', { s: 5 }); },
    /* chapa, cerilla, moneda y botón: rastros humanos a su tamaño real junto a una hormiga */
    chapa: (b) => { b.surf((u, v) => { const a = v * 6.2832, k = u < 0.55 ? 0 : (u - 0.55) / 0.45, r = u < 0.55 ? u * 1.75 : 0.963 + k * 0.17 + 0.045 * k * Math.cos(a * 21); return [Math.cos(a) * r, 0.46 - (u < 0.55 ? 0 : k * k * 0.44), Math.sin(a) * r]; }, 9, 84, (u, v) => (u < 0.3 ? '#d8c8a0' : u < 0.42 ? '#8a2a20' : u < 0.62 ? '#a8362a' : '#8f8a80'), { gl: 1.8, raw: 1 }); b.ell(0.62, 0.44, -0.4, 0.26, 0.04, 0.17, '#8a5a34', { s: 10, gl: 0 }); },
    cerilla: (b) => { b.tube([[-2.1, 0.13, 0], [0, 0.14, 0], [1.75, 0.15, 0]], [0.13, 0.13, 0.12], '#c9a870', { s: 6, cap: '#e0c890' }); b.ell(1.86, 0.17, 0, 0.27, 0.17, 0.17, '#8c2c20', { s: 14, gl: 0.3 }); b.ell(1.62, 0.16, 0, 0.14, 0.14, 0.14, '#4a2a1c', { s: 10, gl: 0 }); },
    moneda: (b) => { b.tube([[0, 0, 0], [0, 0.14, 0]], [1.05, 1.05], '#a87a3a', { s: 40, gl: 2.6, cap: '#b88a48' }); b.tube([[0, 0.14, 0], [0, 0.165, 0]], [0.98, 0.93], '#8a602a', { s: 40, gl: 2.4, cap: '#b88a48' }); for (let i = 0; i < 7; i++) b.leaf([-0.42 + i * 0.1, 0.18, 0.4 - Math.abs(i - 3) * 0.05], (i & 1 ? 0.9 : -0.9), 0.32, 0.07, '#8a602a', { gl: 2, n: 3 }); b.ell(0.05, 0.17, -0.22, 0.3, 0.03, 0.36, '#96692e', { s: 14, gl: 2 }); },
    boton: (b) => { b.surf((u, v) => { const a = v * 6.2832, r = u < 0.7 ? u * 0.95 : 0.665 + (u - 0.7) * 0.75, y = u < 0.7 ? 0.17 : 0.17 + 0.09 * Math.sin((u - 0.7) / 0.3 * PI) - (u > 0.88 ? (u - 0.88) * 1.4 : 0); return [Math.cos(a) * r, y, Math.sin(a) * r]; }, 14, 34, (u) => (u > 0.7 ? '#6f8794' : '#58707e'), { gl: 1.8, raw: 1 }); for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) b.ell(x * 0.17, 0.165, z * 0.17, 0.085, 0.02, 0.085, '#14181a', { s: 12, gl: 0 }); b.tube([[-0.17, 0.18, -0.17], [0, 0.23, 0], [0.17, 0.18, 0.17], [0.5, 0.2, 0.42], [0.95, 0.04, 0.5], [1.3, 0.03, 0.15]], 0.035, '#c8bda4', { s: 5 }); },
    /* hoja caída que navega con una gota encima */
    barco: (b) => { b.leaf([-1.25, 0.12, 0], 0, 2.5, 0.72, '#a8622a', { up: 0.25, drop: 0.12, vein: '#6a3816', n: 16, fold: 0.5 }); b.tube([[-1.25, 0.12, 0], [-1.7, 0.3, 0.1]], [0.04, 0.025], '#6a3816', { s: 5 }); b.ell(-0.1, 0.32, 0.05, 0.2, 0.15, 0.2, '#b8dce4', { s: 16, gl: 3 }); },
    /* briznas de hierba: para una hormiga son torres */
    brizna: (b) => wind(b, 0.03, () => { for (let i = 0; i < 4; i++) { const a = i * 2.4 + 0.6; blade(b, Math.cos(a) * 0.2, Math.sin(a) * 0.2, a, 3 + ((i * 7) % 4) * 0.5, 0.13 + (i & 1) * 0.04, 0.9 + (i % 3) * 0.4, '#3a6420', i & 1 ? '#92aa4a' : '#6f9438', 12); } }),
    paja: (b) => wind(b, 0.02, () => { for (let i = 0; i < 4; i++) { const a = i * 2.4 + 0.6; blade(b, Math.cos(a) * 0.2, Math.sin(a) * 0.2, a, 2.1 + ((i * 7) % 4) * 0.45, 0.1, 0.9 + (i % 3) * 0.45, '#6a5230', i & 1 ? '#b89a5c' : '#9a7c44', 10); } }),
    /* cojín de musgo con esporas: el "bosque" de una hormiga */
    musgo: (b) => { b.ell(0, 0.02, 0, 0.42, 0.18, 0.4, '#4c6a26', { s: 14, gl: 0 }); for (let i = 0; i < 30; i++) { const a = i * 2.4, q = 0.38 * Math.sqrt(i / 30), y = 0.18 * Math.sqrt(1 - (q / 0.44) ** 2); for (let k = 0; k < 3; k++) b.leaf([Math.cos(a) * q, y - 0.02, Math.sin(a) * q], a + k * 2.1, 0.1, 0.03, i & 1 ? '#7f9c3c' : '#628530', { up: 0.14, n: 2 }); } },
    esporas: (b) => { NAT.musgo(b); wind(b, 0.05, () => { for (let i = 0; i < 9; i++) { const a = i * 2.4, q = 0.1 + 0.26 * Math.sqrt(i / 9), h = 0.68 + ((i * 5) % 4) * 0.12, x = Math.cos(a) * q, z = Math.sin(a) * q; b.tube([[x, 0.1, z], [x * 1.15, h * 0.7, z * 1.15], [x * 1.45, h, z * 1.45]], [0.018, 0.015, 0.012], '#8a4a28', { s: 5 }); b.ell(x * 1.5, h + 0.03, z * 1.5, 0.045, 0.085, 0.045, i & 1 ? '#b0803c' : '#8f9a3c', { s: 8, gl: 0.6 }); } }); },
    pajas: (b) => { NAT.terron(b); for (let i = 0; i < 7; i++) { const a = i * 2.4, h = 0.6 + ((i * 5) % 4) * 0.14; twig(b, [Math.cos(a) * 0.14, 0, Math.sin(a) * 0.14], [Math.cos(a) * 0.36, h, Math.sin(a) * 0.36], 0.03, i & 1 ? '#8a7044' : '#a88c58'); } },
    terron: (b) => { for (const [x, z, r, q] of [[0, 0, 0.2, 4], [0.22, 0.1, 0.13, 9], [-0.17, 0.15, 0.12, 14], [0.05, -0.2, 0.1, 17]]) b.rock(x, r * 0.55, z, r, r * 0.8, r, ['#5e4636', '#6e5442', '#523c2e'][q % 3], q, 0.35, { gl: 0 }); },
    semilla: (b) => { b.push().move(0, 0.09, 0).rz(0.12); b.ell(0, 0, 0, 0.27, 0.09, 0.12, (x, y, z) => (Math.sin(z * 11) > 0.3 ? '#5a4836' : '#94805e'), { s: 16, gl: 0.7 }); b.pop(); },
    petalo: (b) => b.leaf([-0.4, 0.04, 0], 0, 0.85, 0.27, '#e6dcd4', { up: 0.18, drop: 0.12, vein: '#c8b0b4', n: 8, fold: 0.4 }),
    caracola: (b) => { b.push().move(0.1, -0.12, 0).rx(1.1); const p = [], r = []; for (let i = 0; i <= 30; i++) { const k = i / 30, a = -k * PI * 5, q = 0.36 * (1 - k); p.push([Math.cos(a) * q, 0.45 + Math.sin(a) * q, k * 0.25]); r.push(0.02 + 0.2 * (1 - k)); } for (let i = 0; i < 30; i += 2) b.tube(p.slice(i, i + 3), r.slice(i, i + 3), i % 6 ? '#c8b48c' : '#8a6a42', { s: 14, gl: 0.8 }); b.pop(); },
    /* boca de túnel enemiga: tierra seca amontonada, raíces y seda vieja */
    /* dentro del hormiguero */
    huevos: (b) => { for (let i = 0; i < 9; i++) { const a = i * 2.4, q = i < 6 ? 0.1 + 0.055 * i : 0.12, y = i < 6 ? 0.1 : 0.25; b.push().move(Math.cos(a) * q, y, Math.sin(a) * q).ry(a * 1.7).rz(0.25); b.ell(0, 0, 0, 0.17, 0.1, 0.1, i % 3 ? '#efe4c8' : '#f8f0dc', { s: 12, gl: 1.6, em: 0.05 }); b.pop(); } },
    raiz: (b) => { for (const [x, z, h, a, r] of [[0, 0, 1.0, 0.3, 0.1], [0.3, 0.25, 0.62, 2.2, 0.065], [-0.2, 0.2, 0.75, 4.1, 0.055]]) { const c = Math.cos(a), s = Math.sin(a); b.tube([[x - c * 0.55, -0.08, z - s * 0.55], [x - c * 0.32, h * 0.72, z - s * 0.3], [x + c * 0.1, h, z + s * 0.14], [x + c * 0.45, h * 0.55, z + s * 0.4], [x + c * 0.72, -0.08, z + s * 0.6]], [r * 1.3, r, r * 0.9, r * 0.7, r * 0.45], '#8a6a4c', { s: 7 }); for (let i = 0; i < 4; i++) { const k = -0.3 + i * 0.22; b.tube([[x + c * k, h * 0.9, z + s * k], [x + c * k + 0.05, h * 0.62, z + s * k + 0.05]], [0.014, 0.003], '#b89a74', { s: 4 }); } } },
    despensa: (b) => { const r = EOA.rng(6); for (let i = 0; i < 16; i++) { const a = i * 2.4, q = 0.42 * Math.sqrt(i / 16), y = 0.08 + (1 - q / 0.42) * 0.26; b.push().move(Math.cos(a) * q, y, Math.sin(a) * q).ry(r() * 6).rz(0.4 * (r() - 0.5)); b.ell(0, 0, 0, 0.15, 0.075, 0.085, ['#c89a4c', '#8a6238', '#d8b46a', '#6e4a2c'][i % 4], { s: 10, gl: 0.9 }); b.pop(); } },
    derrumbe: (b) => { const r = EOA.rng(8); for (let i = 0; i < 46; i++) { const z = (r() - 0.5) * 1.25, x = (r() - 0.5) * 0.75, h = 0.62 * (1 - Math.abs(x) * 1.7) * r(), s = 0.11 + r() * 0.13; b.rock(x, h, z, s, s * 0.85, s, ['#6e4e38', '#5a3e2c', '#7e5c44', '#4c3426'][i % 4], i + 3, 0.35); } b.tube([[-0.3, 0.1, -0.5], [0, 0.72, -0.05], [0.25, 0.2, 0.55]], [0.05, 0.045, 0.02], '#8a6a4c', { s: 6 }); },
    p_raiz: (b) => { for (const [z, k, r, c] of [[-0.16, 0.1, 0.1, '#8a6648'], [0.14, -0.1, 0.085, '#a07c58'], [0, 0.16, 0.05, '#6e4e36']]) b.tube([-1.08, -0.6, -0.1, 0.45, 1.08].map((x, i) => [x, 0.08 + 0.09 * (1 - x * x) + (i & 1 ? 0.04 : 0), z + k * Math.sin(x * 3.6)]), [r * 1.2, r, r * 0.92, r, r * 0.7], c, { s: 9 }); },
    /* Cámara real: la reina entre huevos, con el paso libre por los cuatro lados */
    camara(b) {
      const r = EOA.rng(9), C = ['#7a5640', '#664632', '#8a664c', '#5a3c2a']; b.ell(0, 0.02, 0, 1.5, 0.05, 1.5, '#4a3022', { s: 30, gl: 0.1 });
      for (let i = 0; i < 130; i++) { const a = r() * 6.28; if (Math.abs(Math.sin(a * 2)) < 0.66) continue; const q = 1.36 + r() * 0.3, s = 0.1 + r() * 0.11; b.rock(Math.cos(a) * q, 0.05 + r() * 0.34 * (1 - Math.abs(q - 1.5) * 3), Math.sin(a) * q, s, s * 0.9, s, C[i % 4], i + 3, 0.35); }
      for (const [a, k] of [[0.8, 0.85], [2.36, 1], [3.95, 0.9], [5.5, 0.8]]) { b.push().move(Math.cos(a) * 1.08, 0.05, Math.sin(a) * 1.08).ry(a).scale(k); NAT.huevos(b); b.pop(); }
      b.push().move(0.38, 0.04, 0).scale(1.18); ant(b, 'reina', { ab: 0.8, arms: false }); wind(b, 0.05, () => { for (let i = 0; i < 6; i++) { const k = Math.sin(((i + 0.9) / 6.6) * PI); b.ell(-0.62 - i * 0.17, 0.4, 0, 0.16, 0.13 + 0.21 * k, 0.13 + 0.23 * k, i & 1 ? '#a8562a' : '#c8783c', { s: 20, gl: 1.8 }); b.ell(-0.7 - i * 0.17, 0.4, 0, 0.05, 0.12 + 0.2 * k, 0.12 + 0.22 * k, '#f0d8a8', { s: 18, gl: 1.4 }); } }); b.pop();
      for (const [x, z, t] of [[-0.55, 0.78, 1.2], [-0.5, -0.8, -1.3], [0.85, 0.62, 2.6]]) { b.push().move(x, 0.05, z).ry(t).scale(0.42); ant(b, 'mini', { arms: false }); b.pop(); }
    },
    portal(b) {
      const r = EOA.rng(12), X = -1.15, C = ['#5a4436', '#6b5140', '#4a372b', '#7a5f4a'];
      b.surf((u, v) => { const a = v * 6.2832, q = 0.12 + u * 1.5 * (1 + 0.08 * Math.sin(a * 5) + 0.05 * Math.sin(a * 11)); return [X + Math.cos(a) * q * 0.95, 1.55 * Math.pow(Math.max(0, 1 - u * u), 0.8) - 0.03, Math.sin(a) * q]; }, 18, 40, (u, v) => C[Math.abs(Math.floor(Math.sin(u * 47 + v * 31) * 2 + Math.sin(v * 88) * 2)) % 4]);
      for (let i = 0; i < 90; i++) { const a = r() * 6.28, u = 0.1 + r() * 0.95, q = u * 1.5, s = 0.07 + r() * 0.11; b.rock(X + Math.cos(a) * q * 0.95, 1.55 * Math.pow(Math.max(0, 1 - u * u), 0.8), Math.sin(a) * q, s, s * 0.8, s, C[i % 4], i + 3, 0.35); }
      b.ell(0.02, 0.36, 0, 0.3, 0.72, 0.74, '#0d0907', { s: 18, gl: 0 }); for (let i = 0; i <= 12; i++) { const a = (i / 12) * PI; b.rock(0.16, 0.28 + Math.sin(a) * 0.86, Math.cos(a) * 0.86, 0.2, 0.19, 0.19, C[(i * 3) % 4], i + 40, 0.35); }
      for (const [z, h, k] of [[-0.7, 1.7, 0.5], [0.15, 2.0, -0.2], [0.8, 1.6, 0.4]]) b.tube([[X + 0.2, 0.9, z * 0.8], [X + 0.5, h, z], [0.35, h - 0.35, z + k * 0.4], [0.62, 0.75, z + k]], [0.075, 0.055, 0.04, 0.01], '#4a3426', { s: 7 });
      for (const [y, z, w] of [[0.95, -0.55, 0.9], [0.7, 0.2, 0.55]]) b.tube([[0.3, y, z], [0.34, y - 0.22, z + w / 2], [0.3, y + 0.12, z + w]], 0.01, '#d8d2c4', { s: 4 });
    },
    /* hormiguero: cráter de granos de tierra sacados uno a uno, con briznas y hojas secas */
    nido(b) {
      const r = EOA.rng(4), C = ['#6e4c30', '#7c583a', '#5c3e27', '#8a6646'], y = (u) => (u < 0.2 ? 0.5 + (u / 0.2) * 0.62 : 1.12 * Math.pow(1 - (u - 0.2) / 0.8, 1.35)), q = (u) => (u < 0.2 ? 0.16 + u * 1.4 : 0.44 + 1.25 * Math.pow((u - 0.2) / 0.8, 0.9));
      b.surf((u, v) => { const a = v * 6.2832, k = 1 + (0.07 * Math.sin(a * 3 + 1) + 0.04 * Math.sin(a * 7)) * u; return [Math.cos(a) * q(u) * k, y(u) - 0.04, Math.sin(a) * q(u) * k]; }, 28, 50, (u, v) => (u < 0.1 ? '#2a1a10' : C[Math.abs(Math.floor(Math.sin(u * 61 + v * 37) * 2 + Math.sin(v * 113) * 2)) % 4])); b.ell(0, 0.5, 0, 0.27, 0.05, 0.27, '#0f0805', { s: 14, gl: 0 });
      for (let i = 0; i < 210; i++) { const a = r() * 6.28, u = 0.17 + Math.sqrt(r()) * 0.84, s = 0.035 + r() * 0.055, k = 1 + (0.07 * Math.sin(a * 3 + 1) + 0.04 * Math.sin(a * 7)) * u; if (Math.cos(a) > 0.92 && u > 0.55) continue; b.rock(Math.cos(a) * q(u) * k, y(Math.min(1, u)) - 0.02, Math.sin(a) * q(u) * k, s, s * 0.85, s, i % 17 === 0 ? '#c8c0b0' : C[i % 4], i + 3, 0.3); }
      for (const [a0, u, s] of [[0, 0.66, 1], [2.3, 0.6, 0.6], [-1.9, 0.62, 0.55]]) { b.push().ry(-a0).move(q(u), y(u) + 0.02, 0).rz(-0.65).scale(s); b.ell(0, 0.02, 0, 0.2, 0.05, 0.21, '#0f0805', { s: 14, gl: 0 }); for (let i = 0; i < 11; i++) { const a = (i / 11) * 6.28; b.rock(Math.cos(a) * 0.25, 0.03, Math.sin(a) * 0.26, 0.075, 0.07, 0.075, C[i % 4], i + 70, 0.3); } b.pop(); }
      for (let i = 0; i < 16; i++) { const a = i * 2.4, u = 0.4 + r() * 0.55, x = Math.cos(a) * q(u), z = Math.sin(a) * q(u), t = r() * 6.28, l = 0.2 + r() * 0.18; if (Math.cos(a) > 0.85) continue; b.tube([[x - Math.cos(t) * l, y(u) + 0.03, z - Math.sin(t) * l], [x + Math.cos(t) * l, y(u) + 0.09, z + Math.sin(t) * l]], [0.018, 0.012], i & 1 ? '#8a6a3c' : '#c0a468', { s: 5 }); }
      for (const [a, u, t] of [[0.9, 0.6, 2.4], [-0.75, 0.75, 0.4], [3.4, 0.4, 1]]) { b.push().move(Math.cos(a) * q(u), y(u) + 0.03, Math.sin(a) * q(u)).ry(t).scale(0.36); ant(b, 'mini', { arms: false }); b.pop(); }
    },
    forrajera(b) { ant(b, 'mini', { hand: (q) => q.leaf([0.42, 0.62, 0], PI, 0.8, 0.3, LEAF, { up: 0.55, drop: 0.12, vein: LEAF2 }) }); }, mini(b) { ant(b, 'mini', {}); },
    enjambre(b) { ant(b, 'swarm', { jaw: 1.6, helmet: 'bellota', hand: (q) => spear(q, 0.42, (w, x, y, z) => thorn(w, [x, y, z], [x + 0.3, y + 0.08, z], 0.06)) }); },
    /* proyectiles */
    p_piedra: (b) => thorn(b, [-0.22, 0, 0], [0.22, 0, 0], 0.045), p_guija: (b) => b.rock(0, 0, 0, 0.1, 0.09, 0.09, STONE, 3), p_seda: (b) => { b.ell(0, 0, 0, 0.13, 0.13, 0.13, '#ffffff', { s: 10, em: 0.15 }); b.tube([[-0.1, 0, 0], [-0.45, 0.03, 0]], [0.04, 0.004], '#ffffff', { s: 5 }); },
    p_acido: (b) => b.tube([[0.14, 0, 0], [0.06, 0, 0], [-0.08, 0, 0], [-0.3, 0, 0]], [0.02, 0.11, 0.09, 0.003], '#b4ee2c', { em: 0.6, gl: 1.5, s: 10 }), p_fuego: (b) => { berry(b, [0, 0, 0], 0.15, '#e8451c'); b.ell(-0.04, 0, 0, 0.19, 0.17, 0.17, '#ff8a1e', { em: 0.8 }); },
    p_aguijon: (b) => { twig(b, [-0.5, 0, 0], [0.2, 0, 0], 0.028); thorn(b, [0.18, 0, 0], [0.6, 0, 0], 0.07, '#d8902c', '#fff0d0'); for (let i = 0; i < 3; i++) b.leaf([-0.3, 0, 0], PI, 0.3, 0.09, '#c8452c', { up: 0.12 * Math.cos(i * 2.1), n: 3 }); },
    gota: (b) => b.surf((u, v) => { const a = v * 6.2832, r = Math.sin(PI * Math.pow(u, 1.5)) * 0.5; return [Math.cos(a) * r, 0.75 - u * 1.3, Math.sin(a) * r]; }, 14, 18, '#4fb4e8', { gl: 3, em: 0.25 }),
    i_feromonas: (b) => { for (const [x, y, r] of [[0, 0.35, 0.32], [-0.34, 0.75, 0.2], [0.3, 0.85, 0.25], [0.02, 1.2, 0.13]]) b.ell(x, y, 0, r, r, r, '#e05aa8', { gl: 2.4, em: 0.2 }); },
    i_enjambre: (b) => { for (const [x, z] of [[0.35, 0], [-0.35, 0.45], [-0.35, -0.45]]) { b.push().move(x, 0, z).scale(0.75); NAT.enjambre(b); b.pop(); } },
    capullo: (b) => { for (let k = 0; k < 5; k++) { const a = k * PI / 5, p = []; for (let i = 0; i <= 14; i++) { const q = (i / 14) * 6.2832; p.push([Math.cos(a) * Math.cos(q) * 0.52, 0.5 + Math.sin(q) * 0.56, Math.sin(a) * Math.cos(q) * 0.52]); } b.tube(p, 0.016, '#ffffff', { s: 4, em: 0.2 }); } for (const y of [0.25, 0.5, 0.78]) { const p = []; for (let i = 0; i <= 14; i++) { const q = (i / 14) * 6.2832, r = 0.52 * Math.sqrt(1 - ((y - 0.5) / 0.56) ** 2); p.push([Math.cos(q) * r, y, Math.sin(q) * r]); } b.tube(p, 0.016, '#ffffff', { s: 4, em: 0.2 }); } },
  };

  /* Nombres: "ant:tipo:nivel", "base:tipo:nivel", enemigo o elemento natural. Nivel 1-3, 4 = élite A, 5 = élite B */
  EOA.buildModel = function (name, b) {
    const [k, type, lv] = name.split(':');
    if (k === 'ant') { const [o] = WEAPON[type][lv - 1]; ant(b, type, o); }
    else if (k === 'base') base(b, +lv, type);
    else if (k === 'rango') rank(b, +lv, type);
    else (EN[name] || NAT[name])(b);
  };
  /* Tamaño y altura de cada enemigo en casillas */
  EOA.BODY = { termita: [0.80, 0.35], mosca: [0.75, 0.4], saltamontes: [0.75, 0.6], escarabajo: [0.80, 0.65], oruga: [0.75, 0.5], mariposa: [0.80, 0.5], avispa: [0.80, 0.5], caracol: [0.89, 1], arana: [0.80, 0.85], bombardero: [0.86, 0.6], pelotero: [0.82, 0.75], mantis: [0.98, 1.15], cucaracha: [0.82, 0.4], ciempies: [0.92, 0.35], gato: [1, 1], cola: [1.15, 0.4], sapo: [1.34, 1.1], lagartija: [1.29, 0.8], pajaro: [1.29, 1.2], oso: [1.39, 1.7] };
  EOA.ANT = 0.74; EOA.STAND = 0.76;
})(window);
