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
  function banner(b, x, y, z, c, s = 1) { if (EOA.REAL) s *= 0.72; twig(b, [x, y, z], [x, y + 0.95 * s, z], 0.025 * s); b.anim(2, [0, 1, 0], [x, y, z], 0.16, 1, () => b.leaf([x, y + 0.8 * s, z], PI, 0.5 * s, 0.17 * s, c, { drop: 0.1, vein: SILK })); berry(b, [x, y + 0.98 * s, z], 0.045 * s, '#ffc94a'); }

  /* ---------- hormiga ---------- */
  const PAL = {
    obrera: ['#b8602c', '#8a3f1c'], soldado: ['#a82c22', '#701616'], tejedora: ['#8fae34', '#5d7a1e'], acida: ['#6b4a86', '#432a5c'],
    fuego: ['#e2631c', '#a8330f'], bala: ['#3a3d4a', '#22232c'], pastora: ['#d39a4a', '#98642a'], mini: ['#b8602c', '#8a3f1c'], swarm: ['#c22f1f', '#7a1612'],
  };
  /* Aspecto realista: lo activa el prototipo con EOA.REAL antes de crear los modelos */
  const REAL = { obrera: ['#7a4020', '#3f1f10'], soldado: ['#6a1e16', '#2e0d0a'], tejedora: ['#6f7a30', '#363d16'], acida: ['#4a3a56', '#211828'], fuego: ['#9a4418', '#47190a'], bala: ['#2c2e34', '#121317'], pastora: ['#96703c', '#4f3819'], mini: ['#6a3a20', '#341a0e'], swarm: ['#7a2218', '#350e0a'] };
  function antReal(b, kind, o) {
    const [c, d] = REAL[kind], ab = o.ab || 1;
    b.push().rz(o.lift ? o.lift * 0.7 : 0.05); b.ell(-0.5, 0.37, 0, 0.36 * ab, 0.21 * ab, 0.22 * ab, (x) => { const k = Math.sin(x * 11 + 0.6); return k > 0.72 ? (o.stripe || d) : k > 0.45 ? d : c; }, { s: 20, gl: 1.5 }); b.pop();
    b.ell(-0.12, 0.35, 0, 0.055, 0.085, 0.05, d, { s: 9, gl: 1 }); b.ell(-0.2, 0.34, 0, 0.05, 0.06, 0.05, c, { s: 8, gl: 1 });
    b.push().move(0.03, 0.45, 0).rz(0.7); b.ell(-0.07, 0, 0, 0.15, 0.1, 0.105, d, { gl: 1.2 }); b.ell(0.1, 0.02, 0, 0.15, 0.125, 0.125, c, { gl: 1.2 }); b.pop();
    b.push().move(0.24, 0.7, 0).rz(-0.42); b.ell(-0.03, 0.01, 0, 0.15, 0.115, 0.155, c, { s: 18, gl: 1.3 }); b.ell(0.09, -0.01, 0, 0.1, 0.085, 0.105, c, { s: 14, gl: 1.3 }); for (const s of [-1, 1]) b.ell(0.03, 0.045, s * 0.128, 0.045, 0.032, 0.022, '#0c0a09', { s: 9, gl: 2.6 }); b.pop();
    const j = (o.jaw || 1) * 1.15; for (const s of [-1, 1]) b.anim(1, [0, 1, 0], [0.36, 0.63, s * 0.07], s * -0.4, 0, () => b.tube([[0.35, 0.64, s * 0.07], [0.35 + 0.1 * j, 0.6, s * (0.07 + 0.055 * j)], [0.35 + 0.18 * j, 0.575, s * 0.015]], [0.03 * j, 0.022 * j, 0.003], d, { gl: 1.4 }));
    for (const k of [-1, 1]) b.anim(2, [0, 0, 1], [0.32, 0.74, 0], 0.14, k, () => b.tube([[0.32, 0.74, k * 0.05], [0.4, 0.95, k * 0.15], [0.56, 0.93, k * 0.2], [0.72, 0.84, k * 0.24]], [0.014, 0.011, 0.014, 0.017], d, { s: 5, gl: 0.8 }));
    legs(b, [[-0.08, 0.36, 0.3, -0.56, 0.5], [0.04, 0.38, 0.3, 0.16, 0.6]], d, 0.021);
    if (o.helmet && o.helmet !== 'petalo' && o.helmet !== 'hoja') { b.push().move(0.07, 0.13, 0).scale(0.72); helmet(b, o.helmet); b.pop(); }
    if (o.armor) { b.push().move(0.05, 0.47, 0).rz(0.7); b.ell(0.02, 0.01, 0, 0.19, 0.145, 0.15, (x) => (Math.sin(x * 14) > 0.2 ? '#7d6340' : '#4a3823'), { gl: 0.35 }); b.pop(); }
    if (o.arms !== false) b.anim(1, [0, 0, 1], [0.12, 0.54, 0], o.swing === undefined ? -0.9 : o.swing, 0, () => { for (const s of [-1, 1]) b.tube([[0.12, 0.53, s * 0.09], [0.26, 0.44, s * 0.25], [0.44, 0.52, s * (o.grip || 0.13)]], [0.026, 0.02, 0.016], d, { gl: 1 }); if (o.hand) o.hand(b); });
    if (o.after) o.after(b);
  }
  const eye = (b, x, y, z, r) => {
    if (EOA.REAL) { b.ell(x - r * 0.15, y, z, r * 0.8, r * 0.85, r * 0.6, '#0c0a09', { s: 9, gl: 2.4 }); return; } b.ell(x, y, z, r * 0.8, r * 1.15, r * 0.8, INK, { s: 9, gl: 1.6 }); b.ell(x + r * 0.55, y + r * 0.5, z + Math.sign(z) * r * 0.3, r * 0.24, r * 0.26, r * 0.24, '#ffffff', { s: 6, em: 0.4 }); };
  function legs(b, hips, c, r = 0.026) {
    hips.forEach(([x, y, k, fx, fz], i) => { for (const s of [-1, 1]) b.anim(0, [0, 1, 0], [x, y, 0], 0.42, (i + (s > 0 ? 1 : 0)) * PI, () => b.tube([[x, y, s * 0.07], [x + (fx - x) * 0.4, y + k, s * fz * 0.62], [fx, 0.02, s * fz], [fx + 0.05, 0, s * (fz + 0.03)]], [r * 1.35, r * 1.1, r * 0.75, r * 0.5], c, { s: 6, gl: 0.4 })); });
  }
  function antennae(b, x, y, c, s = 1) {
    for (const k of [-1, 1]) b.anim(2, [0, 0, 1], [x, y, 0], 0.14, k, () => { b.tube([[x, y, k * 0.06 * s], [x + 0.1 * s, y + 0.24 * s, k * 0.13 * s], [x + 0.34 * s, y + 0.25 * s, k * 0.2 * s]], [0.016 * s, 0.013 * s, 0.012 * s], c, { s: 5 }); b.ell(x + 0.35 * s, y + 0.25 * s, k * 0.2 * s, 0.025 * s, 0.02 * s, 0.02 * s, c, { s: 6 }); });
  }
  function helmet(b, h) {
    if (!h) return;
    if (h === 'bellota') { acornCap(b, 0.2, 0.9, 0, 1.25); return; }
    if (h === 'hoja') { b.leaf([0.42, 0.93, 0], PI, 0.6, 0.24, LEAF, { up: 0.12, drop: 0.28, vein: LEAF2 }); return; }
    if (h === 'petalo') { for (let i = 0; i < 6; i++) b.leaf([0.2, 0.93, 0], i * PI / 3, 0.27, 0.1, '#f4c8dc', { drop: 0.13, vein: '#ffffff' }); b.ell(0.2, 0.95, 0, 0.075, 0.05, 0.075, '#ffc62e', { s: 8 }); return; }
    b.ell(0.18, 0.88, 0, 0.23, 0.17, 0.22, (x, y, z) => (Math.abs(z) < 0.12 ? '#6b4a28' : '#b98a52'), { gl: 0.3 }); // cáscara de nuez con cuernos de espina
    for (const s of [-1, 1]) thorn(b, [0.16, 0.95, s * 0.17], [0.2, 1.22, s * 0.32], 0.05, h === 'cuerno' ? '#e8dcc0' : THORN);
  }
  function ant(b, kind, o = {}) {
    if (EOA.REAL) return antReal(b, kind, o);
    const [c, d] = PAL[kind], ab = o.ab || 1;
    b.push().rz(o.lift || 0.12); b.ell(-0.46, 0.4, 0, 0.32 * ab, 0.25 * ab, 0.26 * ab, (x) => { const k = Math.sin(x * 9); return o.stripe && k > 0.45 ? o.stripe : k > 0.78 ? d : c; }, { s: 18, gl: 0.75, em: 0 }); b.pop();
    if (o.glow) b.ell(-0.52, 0.5, 0, 0.23, 0.18, 0.2, o.glow, { em: 0.55, gl: 1 });
    b.ell(-0.13, 0.36, 0, 0.07, 0.08, 0.07, d, { s: 9 });
    b.push().move(0.04, 0.46, 0).rz(0.75); b.ell(0, 0, 0, 0.22, 0.15, 0.15, c, { gl: 0.6 }); b.pop();
    b.ell(0.2, 0.78, 0, 0.21, 0.18, 0.2, c, { s: 18, gl: 0.65 });
    eye(b, 0.32, 0.82, 0.125, 0.062); eye(b, 0.32, 0.82, -0.125, 0.062);
    const j = o.jaw || 1; for (const s of [-1, 1]) b.anim(1, [0, 1, 0], [0.34, 0.7, s * 0.08], s * -0.4, 0, () => b.tube([[0.34, 0.7, s * 0.08], [0.34 + 0.1 * j, 0.67, s * (0.07 + 0.05 * j)], [0.34 + 0.17 * j, 0.66, s * 0.02]], [0.032 * j, 0.026 * j, 0.004], d, { col2: '#e8c890', gl: 0.6 }));
    antennae(b, 0.24, 0.92, d);
    legs(b, [[-0.06, 0.38, 0.2, -0.36, 0.44], [0.06, 0.4, 0.2, 0.2, 0.46]], d);
    helmet(b, o.helmet);
    if (o.cape) b.anim(2, [0, 0, 1], [0, 0.66, 0], 0.08, 0, () => b.leaf([0.03, 0.66, 0], PI, 0.62, 0.24, o.cape, { up: 0.05, drop: 0.32, vein: LEAF2 }));
    if (o.armor) { b.push().move(0.06, 0.5, 0).rz(0.75); b.ell(0, 0, 0, 0.2, 0.175, 0.178, (x) => (Math.sin(x * 14) > 0.2 ? '#c79a5c' : '#8a6238'), { gl: 0.3 }); b.pop(); }
    if (o.arms !== false) b.anim(1, [0, 0, 1], [0.12, 0.56, 0], o.swing === undefined ? -0.9 : o.swing, 0, () => {
      for (const s of [-1, 1]) b.tube([[0.12, 0.56, s * 0.12], [0.24, 0.46, s * 0.24], [0.44, 0.52, s * (o.grip || 0.13)]], [0.034, 0.028, 0.026], d, { gl: 0.4 });
      if (o.hand) o.hand(b);
    });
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
      [{ hand: (b) => sling(b, 1.05), helmet: 'hoja', swing: 0.35 }],
      [{ hand: (b) => { b.push().move(0.5, 0.56, 0.1).rx(PI / 2); bow(b, 0.1, 0, 0, 0.46, 0.038); b.pop(); thorn(b, [0.2, 0.56, 0.1], [0.95, 0.58, 0.1], 0.03); }, helmet: 'hoja', cape: LEAF, swing: 0.12 }],
      [{ hand: (b) => crossbow(b, 0.95, 0.54, 4), helmet: 'bellota', cape: '#c8452c', armor: 1, swing: 0.12 }],
      [{ hand: (b) => { b.push().move(0.5, 0.56, 0.1).rx(PI / 2); bow(b, 0.1, 0, 0, 0.52, 0.042); b.pop(); thorn(b, [0.2, 0.56, 0.1], [1.05, 0.58, 0.1], 0.034); }, helmet: 'petalo', cape: '#3d8fc0', armor: 1, swing: 0.12, after: (b) => banner(b, -0.3, 0.5, -0.2, '#ffc94a', 1.05) }],
    ],
    soldado: [
      [{ jaw: 1.5, hand: (b) => spear(b, 0.42, (q, x, y, z) => thorn(q, [x, y, z], [x + 0.32, y + 0.1, z], 0.06)) }],
      [{ jaw: 1.5, helmet: 'bellota', hand: (b) => { spear(b, 0.42, (q, x, y, z) => { thorn(q, [x, y, z], [x + 0.36, y + 0.1, z], 0.07); thorn(q, [x, y, z], [x + 0.12, y + 0.2, z], 0.04); }); shield(b, '#c79a5c'); } }],
      [{ jaw: 1.6, helmet: 'nuez', armor: 1, hand: (b) => { twig(b, [0.2, 0.36, 0.14], [0.78, 0.98, 0.14], 0.036); b.push().move(0.74, 0.96, 0.14).rz(0.8); b.rock(0.06, -0.14, 0, 0.13, 0.24, 0.05, '#77818c', 7, 0.35, { gl: 1 }); b.pop(); lash(b, [0.73, 0.92, 0.14], 0.07); shield(b, '#a8703c', 1.15); } }],
      [{ jaw: 2.6, ab: 1.1, helmet: 'cuerno', armor: 1, cape: '#8f1f1f', swing: -1.3, hand: (b) => { twig(b, [0.16, 0.34, 0.1], [0.72, 1.06, 0.1], 0.045); b.push().move(0.8, 1.15, 0.1).rz(-0.7); acorn(b, 0, 0, 0, 1.5); for (let i = 0; i < 6; i++) { const a = i * PI / 3; thorn(b, [Math.cos(a) * 0.2, 0, Math.sin(a) * 0.2], [Math.cos(a) * 0.4, 0.02, Math.sin(a) * 0.4], 0.05); } b.pop(); } }],
      [{ jaw: 1.7, helmet: 'nuez', armor: 1, cape: '#d8a22c', hand: (b) => { for (const s of [-1, 1]) { twig(b, [0.36, 0.5, s * 0.16], [0.52, 0.58, s * 0.2], 0.036); b.tube([[0.52, 0.58, s * 0.2], [0.8, 0.8, s * 0.32], [0.98, 1.12, s * 0.3]], [0.07, 0.055, 0.003], THORN, { col2: '#ffe2b8', gl: 0.9 }); } } }],
    ],
    tejedora: [
      [{ lift: 0.35, hand: (b) => { lash(b, [0.54, 0.56, 0], 0.13); for (let i = 0; i < 3; i++) b.tube([[0.42, 0.5 + i * 0.05, -0.1], [0.67, 0.55 + i * 0.03, 0], [0.42, 0.52 + i * 0.05, 0.1]], 0.008, '#ffffff', { s: 4 }); } }],
      [{ lift: 0.35, helmet: 'hoja', hand: (b) => { twig(b, [0.3, 0.38, 0.12], [0.62, 0.94, 0.12], 0.03); lash(b, [0.63, 0.98, 0.12], 0.15); b.tube([[0.63, 0.85, 0.12], [0.75, 0.6, 0.2], [0.7, 0.4, 0.2]], 0.01, '#ffffff', { s: 4 }); } }],
      [{ lift: 0.35, helmet: 'petalo', cape: '#e8e4d4', swing: 0.15, hand: (b) => { crossbow(b, 0.8, 0.54, 0); lash(b, [0.62, 0.64, 0], 0.13); } }],
      [{ lift: 0.35, ab: 1.15, helmet: 'petalo', cape: '#ffffff', armor: 1, swing: 0.15, hand: (b) => { crossbow(b, 1.05, 0.54, 0); lash(b, [0.75, 0.68, 0], 0.19); berry(b, [0.75, 0.7, 0], 0.12, '#f4e08a'); }, after: (b) => { for (const s of [-1, 1]) lash(b, [-0.2, 0.75, s * 0.2], 0.12); } }],
      [{ lift: 0.35, helmet: 'nuez', cape: '#ffffff', armor: 1, hand: (b) => { const c = [0.72, 0.8, 0.1]; twig(b, [0.3, 0.42, 0.1], c, 0.034); const ring = []; for (let i = 0; i <= 12; i++) { const a = i * PI / 6; ring.push([c[0] + 0.1, c[1] + Math.sin(a) * 0.32, c[2] + Math.cos(a) * 0.32]); } b.tube(ring, 0.028, WOOD2); for (let i = 0; i < 4; i++) { const a = i * PI / 4, p = [c[0] + 0.1, c[1] + Math.sin(a) * 0.3, c[2] + Math.cos(a) * 0.3], q = [c[0] + 0.1, c[1] - Math.sin(a) * 0.3, c[2] - Math.cos(a) * 0.3]; b.tube([p, q], 0.01, '#ffffff', { s: 4 }); } for (const r of [0.12, 0.21]) b.tube(ring.map((p) => [p[0], c[1] + (p[1] - c[1]) * r / 0.32, c[2] + (p[2] - c[2]) * r / 0.32]), 0.009, '#ffffff', { s: 4 }); } }],
    ],
    acida: (() => {
      const pipe = (b, r, l, c) => { b.tube([[0.28, 0.6, 0], [0.28 + l * 0.5, 0.63, 0], [0.28 + l, 0.67, 0]], [r, r * 0.95, r * 1.15], c, { cap: '#29331a', gl: 0.4 }); for (let i = 1; i < 4; i++) b.ell(0.28 + (l * i) / 4, 0.6 + 0.018 * i, 0, 0.02, r * 1.25, r * 1.25, '#d9c06a', { s: 9 }); };
      const flower = (b, s, c, x = 0.9) => { for (let i = 0; i < 6; i++) { const a = i * PI / 3; b.surf((u, v) => { const w = (v - 0.5) * 0.9 * Math.sin(PI * Math.min(1, u * 0.85 + 0.12)), q = a + w, r = 0.05 + u * u * 0.24; return [x + u * 0.36 * s, 0.66 + Math.sin(q) * r * s, Math.cos(q) * r * s]; }, 6, 4, (u) => (u < 0.3 ? '#e6f28a' : c), { gl: 0.15 }); } b.ell(x + 0.1, 0.66, 0, 0.07 * s, 0.07 * s, 0.07 * s, '#c8ff3a', { em: 0.8 }); };
      const sac = (b) => { b.ell(-0.14, 0.78, 0, 0.17, 0.2, 0.17, '#b4ee2c', { em: 0.45, gl: 1.4 }); b.tube([[-0.1, 0.9, 0], [0.1, 1.08, 0.12], [0.36, 0.72, 0.06]], 0.025, LEAF); };
      return [
        [{ lift: 0.5, glow: '#b4ee2c', hand: (b) => { b.ell(0.58, 0.56, 0, 0.12, 0.12, 0.12, '#b4ee2c', { em: 0.5, gl: 1.4 }); b.leaf([0.4, 0.44, 0], 0, 0.36, 0.16, LEAF, { up: 0, drop: -0.06, fold: 0.5 }); } }],
        [{ lift: 0.5, glow: '#b4ee2c', helmet: 'hoja', swing: 0.15, hand: (b) => pipe(b, 0.055, 0.7, '#9cb84a') }],
        [{ lift: 0.5, glow: '#b4ee2c', helmet: 'petalo', swing: 0.15, hand: (b) => { pipe(b, 0.07, 0.6, '#9cb84a'); flower(b, 0.95, '#c07ad8', 0.84); }, after: sac }],
        [{ lift: 0.5, ab: 1.1, glow: '#e4ff3a', helmet: 'cuerno', armor: 1, cape: '#7a3fa0', swing: 0.15, hand: (b) => { pipe(b, 0.08, 0.6, '#9cb84a'); flower(b, 1.15, '#e2503c', 0.84); }, after: sac }],
        [{ lift: 0.5, ab: 1.1, glow: '#b4ee2c', helmet: 'nuez', armor: 1, cape: '#3f7a3a', swing: 0.15, hand: (b) => { pipe(b, 0.06, 0.55, '#9cb84a'); for (const z of [-0.12, 0, 0.12]) b.ell(0.9, 0.66, z * 1.4, 0.15, 0.13, 0.1, '#d8d0b0', { gl: 0.1 }); b.ell(0.86, 0.72, 0, 0.13, 0.13, 0.24, '#8fd02a', { em: 0.3 }); }, after: sac }],
      ];
    })(),
    fuego: (() => {
      const flame = (b, x, y, z, s) => { for (const [k, c, e] of [[1, '#ff5a14', 0.9], [0.62, '#ffd23f', 1.2]]) b.anim(2, [0, 0, 1], [x, y, z], 0.2, k * 4, () => b.tube([[x, y - 0.06 * s, z], [x, y + 0.08 * s * k, z], [x, y + 0.36 * s * k, z]], [0.05 * s * k, 0.11 * s * k, 0.002], c, { em: e })); };
      const nut = (b, x, y, z, s, c = '#a06a34') => { b.push().move(x, y, z).rz(0.75); b.ell(0, 0, 0, 0.27 * s, 0.23 * s, 0.23 * s, (nx, ny, nz) => (nx > 0.72 ? '#2a1408' : Math.sin(Math.atan2(nz, ny) * 8) > 0.3 ? c : '#74481f'), { s: 20, gl: 0.3 }); b.tube([[0.16 * s, 0, 0], [0.3 * s, 0, 0]], [0.18 * s, 0.17 * s], '#5a3416', { cap: '#ff7a1c', s: 12 }); b.ell(0.29 * s, 0, 0, 0.03, 0.14 * s, 0.14 * s, '#ff8a2a', { em: 0.9 }); b.pop(); };
      return [
        [{ stripe: '#ffb02e', hand: (b) => { twig(b, [0.36, 0.34, 0.13], [0.58, 0.86, 0.13], 0.036); b.ell(0.59, 0.9, 0.13, 0.075, 0.08, 0.075, '#d8902c', { gl: 1.2, em: 0.2 }); flame(b, 0.6, 0.98, 0.13, 0.9); } }],
        [{ stripe: '#ffb02e', helmet: 'hoja', swing: 1.1, hand: (b) => { twig(b, [0.2, 0.36, 0.05], [0.7, 0.86, 0.05], 0.04); b.ell(0.76, 0.93, 0.05, 0.17, 0.08, 0.17, '#b98a52'); berry(b, [0.76, 1.03, 0.05], 0.13, '#e8451c'); flame(b, 0.76, 1.13, 0.05, 0.7); } }],
        [{ stripe: '#ffb02e', helmet: 'bellota', armor: 1, arms: true, swing: 0.1, after: (b) => { nut(b, 0.68, 0.42, 0, 1.05); for (const s of [-1, 1]) twig(b, [0.45, 0.06, s * 0.22], [0.9, 0.1, s * 0.22], 0.05); } }],
        [{ stripe: '#fff0a0', ab: 1.1, helmet: 'cuerno', armor: 1, cape: '#a02010', swing: 0.1, after: (b) => { nut(b, 0.74, 0.48, 0, 1.4, '#b87a3a'); for (const s of [-1, 1]) { twig(b, [0.42, 0.06, s * 0.28], [1.05, 0.1, s * 0.28], 0.06); thorn(b, [0.9, 0.1, s * 0.3], [1.15, 0.3, s * 0.4], 0.05); } } }],
        [{ stripe: '#fff0a0', ab: 1.1, helmet: 'nuez', armor: 1, cape: '#ffae2c', swing: -0.6, hand: (b) => { for (const s of [-1, 1]) { twig(b, [0.4, 0.4, s * 0.16], [0.72, 0.84, s * 0.3], 0.036); b.ell(0.74, 0.88, s * 0.31, 0.08, 0.08, 0.08, '#e87a1c', { em: 0.5 }); flame(b, 0.75, 0.95, s * 0.31, 1.15); } } }],
      ];
    })(),
    bala: (() => {
      const big = (s, ammo, tipC) => ({ swing: 0.08, arms: true, after: (b) => { b.push().move(0.42, 0, 0); legsOf(b, 0.1, 0.42 * s, s); b.push().move(-0.3, 0, 0); crossbow(b, 1.05 * s, 0.5 * s, ammo, tipC); b.pop(); b.pop(); } });
      return [
        [{ stripe: '#e0a832', swing: 0.12, hand: (b) => crossbow(b, 0.72, 0.54) }],
        [{ stripe: '#e0a832', helmet: 'bellota', swing: 0.12, hand: (b) => crossbow(b, 0.95, 0.54) }],
        [Object.assign({ stripe: '#e0a832', helmet: 'nuez', armor: 1 }, big(1.05, 1))],
        [Object.assign({ stripe: '#ffc94a', ab: 1.12, helmet: 'cuerno', armor: 1, cape: '#20242e' }, big(1.35, 1, '#6b3a20'))],
        [Object.assign({ stripe: '#5ad0e0', ab: 1.12, helmet: 'nuez', armor: 1, cape: '#1f6f80' }, big(1.12, 2, '#3a7a70'))],
      ];
    })(),
    pastora: (() => {
      const aphid = (b, x, z, s = 1, c = '#a9d84e') => { b.push().move(x, 0, z).scale(s); b.ell(0, 0.14, 0, 0.15, 0.12, 0.12, c, { gl: 0.7 }); b.ell(0.14, 0.13, 0, 0.07, 0.065, 0.065, '#8cba38'); eye(b, 0.19, 0.15, 0.035, 0.022); eye(b, 0.19, 0.15, -0.035, 0.022); for (const s2 of [-1, 1]) { b.tube([[-0.1, 0.2, s2 * 0.05], [-0.17, 0.28, s2 * 0.07]], 0.012, '#5d7a1e', { s: 4 }); for (const q of [-0.06, 0.04]) b.tube([[q, 0.1, s2 * 0.08], [q, 0, s2 * 0.15]], 0.01, '#5d7a1e', { s: 4 }); } b.pop(); };
      const crook = (b) => b.tube([[0.44, 0.04, 0.16], [0.46, 0.6, 0.14], [0.47, 1.02, 0.14], [0.56, 1.14, 0.14], [0.66, 1.06, 0.14], [0.64, 0.98, 0.14]], [0.03, 0.028, 0.026, 0.026, 0.024, 0.02], WOOD2, { cap: CUT });
      const honey = (b, x, z, s) => { b.ell(x, 0.13 * s, z, 0.12 * s, 0.14 * s, 0.12 * s, '#ffb21e', { em: 0.35, gl: 1.6 }); b.ell(x, 0.25 * s, z, 0.09 * s, 0.03 * s, 0.09 * s, '#8a6238', { s: 9 }); };
      return [
        [{ swing: 0, hand: crook, after: (b) => aphid(b, 0.3, -0.42) }],
        [{ swing: 0, helmet: 'hoja', hand: crook, after: (b) => { aphid(b, 0.35, -0.42); aphid(b, -0.35, 0.5, 0.9, '#c8e87a'); honey(b, 0.05, 0.55, 0.9); } }],
        [{ swing: 0, helmet: 'petalo', cape: LEAF, hand: crook, after: (b) => { aphid(b, 0.38, -0.42); aphid(b, -0.35, 0.52, 0.95, '#c8e87a'); aphid(b, 0.55, 0.42, 0.8, '#e8d85a'); honey(b, 0.05, 0.58, 1); honey(b, -0.15, -0.55, 0.9); } }],
        [{ swing: 0, ab: 1.1, helmet: 'cuerno', cape: '#d8a22c', hand: crook, after: (b) => { for (const [x, z, s, c] of [[0.42, -0.42, 1.15, '#a9d84e'], [-0.4, 0.55, 1.1, '#c8e87a'], [0.58, 0.44, 1, '#e8d85a'], [-0.05, -0.62, 1, '#f0a8b8'], [-0.62, -0.4, 0.9, '#a9d84e']]) aphid(b, x, z, s, c); honey(b, 0.08, 0.6, 1.2); } }],
        [{ swing: 0, ab: 1.1, helmet: 'petalo', cape: '#f0a8c8', hand: crook, after: (b) => { aphid(b, 0.42, -0.42, 1, '#f0a8b8'); for (const [x, z, s] of [[0.05, 0.6, 1.5], [0.4, 0.5, 1.1], [-0.3, -0.55, 1.2]]) honey(b, x, z, s); } }],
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

  /* ---------- enemigos ---------- */
  const wingPair = (b, x, y, len, w, c, amp, ch, o = {}) => { for (const s of [-1, 1]) b.anim(ch, [1, 0, 0], [x, y, s * 0.06], s * amp, 0, () => b.leaf([x, y, s * 0.06], s * (o.back || 1.9), len, w, c, { up: 0.12, drop: 0.05, vein: o.vein || c, gl: 0.9, fold: 0.05, pw: 0.95, em: o.em })); };
  const manyLegs = (b, xs, y, fz, c, r = 0.022, k = 0.18) => legs(b, xs.map((x, i) => [x, y, k, x + (i - (xs.length - 1) / 2) * 0.2, fz]), c, r);
  const EN = {
    termita(b) { const c = '#efd9a4'; b.ell(-0.24, 0.17, 0, 0.25, 0.14, 0.15, (x) => (Math.sin(x * 12) > 0.6 ? '#cfae70' : c), { s: 12 }); b.ell(0.03, 0.18, 0, 0.1, 0.09, 0.09, c, { s: 9 }); b.ell(0.21, 0.2, 0, 0.14, 0.12, 0.13, '#c26a26', { s: 12, gl: 0.8 }); eye(b, 0.29, 0.24, 0.08, 0.034); eye(b, 0.29, 0.24, -0.08, 0.034); for (const s of [-1, 1]) b.tube([[0.31, 0.16, s * 0.05], [0.42, 0.15, s * 0.07], [0.48, 0.15, s * 0.01]], [0.025, 0.02, 0.003], '#4a2410', { s: 5 }); manyLegs(b, [-0.08, 0.02, 0.1], 0.16, 0.27, '#b98a4a', 0.016, 0.09); },
    mosca(b) { b.ell(-0.2, 0.2, 0, 0.27, 0.19, 0.19, (x) => (Math.sin(x * 11) > 0.3 ? '#3f6f78' : '#2c4a58'), { gl: 1.4 }); b.ell(0.08, 0.25, 0, 0.16, 0.15, 0.15, '#4a5560'); b.ell(0.26, 0.25, 0, 0.1, 0.12, 0.12, '#3a424c'); for (const s of [-1, 1]) b.ell(0.29, 0.28, s * 0.09, 0.1, 0.12, 0.085, '#c8261c', { gl: 1.6 }); wingPair(b, 0.05, 0.36, 0.55, 0.15, '#dbeef5', 0.55, 4, { vein: '#9cc4d4', back: 2.2 }); manyLegs(b, [-0.05, 0.08, 0.16], 0.16, 0.2, INK, 0.014, 0.02); },
    saltamontes(b) { const c = '#7fb82c', d = '#4f7f1a'; b.tube([[-0.6, 0.24, 0], [-0.3, 0.3, 0], [0, 0.34, 0], [0.2, 0.36, 0]], [0.03, 0.1, 0.14, 0.13], c, { s: 11, gl: 0.4 }); b.leaf([0.12, 0.47, 0], PI, 0.8, 0.13, '#a6d24a', { drop: 0.12, vein: d, fold: -0.5 }); b.ell(0.33, 0.42, 0, 0.13, 0.17, 0.12, c, { gl: 0.5 }); eye(b, 0.38, 0.5, 0.09, 0.045); eye(b, 0.38, 0.5, -0.09, 0.045); antennae(b, 0.36, 0.56, d, 1.3); for (const s of [-1, 1]) b.anim(0, [0, 0, 1], [-0.02, 0.32, 0], 0.18, 0, () => { b.tube([[-0.02, 0.32, s * 0.12], [-0.28, 0.62, s * 0.24], [-0.36, 0.7, s * 0.25]], [0.05, 0.085, 0.03], c, { gl: 0.4 }); b.tube([[-0.36, 0.7, s * 0.25], [-0.52, 0.02, s * 0.34], [-0.4, 0, s * 0.36]], [0.03, 0.022, 0.014], '#c8452c'); }); manyLegs(b, [0.1, 0.24], 0.28, 0.32, d); },
    escarabajo(b) { b.ell(-0.1, 0.27, 0, 0.44, 0.32, 0.36, (x, y, z) => (Math.abs(z) < 0.045 && y > 0 ? '#0d2038' : y < -0.2 ? '#1a1c28' : Math.sin(z * 14 + x * 2) > 0.8 ? '#2f7fc0' : '#1f569c'), { s: 24, gl: 2.4 }); b.ell(0.3, 0.27, 0, 0.18, 0.2, 0.26, '#183a70', { gl: 2 }); b.ell(0.48, 0.23, 0, 0.12, 0.12, 0.14, '#1c2030', { gl: 1 }); b.tube([[0.5, 0.3, 0], [0.68, 0.46, 0], [0.7, 0.7, 0]], [0.06, 0.045, 0.004], '#12182a', { gl: 1.5 }); eye(b, 0.54, 0.27, 0.1, 0.035); eye(b, 0.54, 0.27, -0.1, 0.035); manyLegs(b, [-0.25, 0, 0.24], 0.18, 0.48, '#151824', 0.03, 0.12); },
    oruga(b) { for (let i = 0; i < 6; i++) b.anim(0, [0, 0, 1], [-0.5 + i * 0.18 - 0.25, 0, 0], 0.14, i * 1.05, () => { const x = -0.5 + i * 0.18; b.ell(x, 0.2, 0, 0.15, 0.18, 0.18, (nx, ny, nz) => (Math.abs(nx) < 0.22 ? '#1f2a14' : Math.abs(Math.abs(nz) - 0.6) < 0.16 ? '#ffcf3a' : '#86c02e'), { s: 14, gl: 0.4 }); for (const s of [-1, 1]) { b.ell(x, 0.05, s * 0.1, 0.05, 0.05, 0.05, '#d86a2c', { s: 7 }); b.tube([[x, 0.34, s * 0.06], [x - 0.04, 0.5, s * 0.12]], [0.012, 0.002], INK, { s: 4 }); } }); b.ell(0.6, 0.24, 0, 0.17, 0.18, 0.18, '#d8492a', { gl: 0.8 }); eye(b, 0.71, 0.29, 0.09, 0.045); eye(b, 0.71, 0.29, -0.09, 0.045); antennae(b, 0.62, 0.38, INK, 0.7); },
    mariposa(b) { b.tube([[-0.3, 0.2, 0], [0, 0.24, 0], [0.22, 0.27, 0]], [0.03, 0.055, 0.06], '#3a2418', { s: 8 }); b.ell(0.27, 0.28, 0, 0.08, 0.08, 0.08, '#4a2f20'); eye(b, 0.32, 0.31, 0.05, 0.028); eye(b, 0.32, 0.31, -0.05, 0.028); antennae(b, 0.28, 0.33, INK, 0.9); wingPair(b, 0.1, 0.26, 0.72, 0.3, '#ff8a1e', 0.75, 5, { back: 1.35, vein: '#3a1a0c' }); wingPair(b, -0.02, 0.25, 0.55, 0.26, '#ffb62e', 0.75, 5, { back: 2.25, vein: '#3a1a0c' }); },
    avispa(b) { b.ell(-0.36, 0.2, 0, 0.34, 0.17, 0.17, (x) => (Math.sin(x * 10 + 1) > 0.1 ? '#ffc21e' : '#231a12'), { s: 20, gl: 1 }); thorn(b, [-0.66, 0.17, 0], [-0.88, 0.1, 0], 0.045, '#231a12', '#e8dcc0'); b.ell(0.04, 0.26, 0, 0.17, 0.15, 0.15, '#2b2018', { gl: 0.6 }); b.ell(0.28, 0.27, 0, 0.13, 0.14, 0.14, '#ffc21e', { gl: 0.8 }); eye(b, 0.35, 0.31, 0.1, 0.05); eye(b, 0.35, 0.31, -0.1, 0.05); antennae(b, 0.32, 0.38, INK, 0.7); wingPair(b, 0.06, 0.38, 0.72, 0.15, '#f4dca8', 0.55, 4, { back: 2, vein: '#a8742c' }); manyLegs(b, [-0.04, 0.05, 0.14], 0.16, 0.24, '#d89a1c', 0.016, 0.02); },
    caracol(b) { b.surf((u, v) => { const a = (v - 0.5) * PI, w = 0.22 * Math.sin(PI * Math.min(1, u * 0.86 + 0.08)); return [-0.65 + u * 1.25, 0.17 * Math.cos(a) * (0.55 + u * 0.6), Math.sin(a) * w]; }, 12, 10, (u, v) => (Math.sin(u * 60) * Math.sin(v * 40) > 0.5 ? '#b98f58' : '#d9b27a'), { gl: 1 }); b.tube([[0.4, 0.12, 0], [0.6, 0.3, 0], [0.68, 0.48, 0]], [0.17, 0.13, 0.11], '#d9b27a', { s: 11, gl: 1 }); b.ell(0.69, 0.48, 0, 0.13, 0.12, 0.12, '#d9b27a', { gl: 1 }); for (const s of [-1, 1]) { b.anim(2, [0, 0, 1], [0.7, 0.55, 0], 0.15, s, () => { b.tube([[0.7, 0.55, s * 0.05], [0.8, 0.82, s * 0.12]], 0.022, '#c89c62', { s: 6 }); b.ell(0.81, 0.85, s * 0.12, 0.045, 0.045, 0.045, INK, { s: 8, gl: 1.5 }); }); } const p = [], r = []; for (let i = 0; i <= 40; i++) { const k = i / 40, a = k * PI * 4.6 + 0.5, q = 0.33 * Math.pow(1 - k, 0.9) + 0.02; p.push([-0.08 + Math.cos(a) * q, 0.52 + Math.sin(a) * q, k * 0.03]); r.push(0.03 + 0.19 * Math.pow(1 - k, 0.85)); } b.tube(p, r, '#b9532f', { col2: '#f0c27a', s: 14, gl: 0.9 }); },
    arana(b) { b.ell(-0.42, 0.44, 0, 0.46, 0.38, 0.4, (x, y, z) => (y > 0.3 && Math.abs(z) < 0.32 - Math.abs(Math.abs(x) - 0.3) ? '#d8301f' : '#2e2438'), { s: 22, gl: 0.7 }); b.ell(0.14, 0.36, 0, 0.25, 0.19, 0.22, '#40324e', { s: 16, gl: 0.5 }); for (const [y, z, r] of [[0.44, 0.06, 0.045], [0.44, -0.06, 0.045], [0.38, 0.13, 0.034], [0.38, -0.13, 0.034], [0.5, 0.1, 0.026], [0.5, -0.1, 0.026]]) b.ell(0.33, y, z, r, r, r, '#ff3a26', { s: 8, em: 0.6, gl: 1.5 }); for (const s of [-1, 1]) thorn(b, [0.36, 0.3, s * 0.07], [0.44, 0.1, s * 0.05], 0.05, '#1c1420', '#e8dcc0'); [[-0.02, -0.65], [0.08, -0.2], [0.18, 0.4], [0.26, 0.85]].forEach(([x, fx], i) => { for (const s of [-1, 1]) b.anim(0, [0, 1, 0], [x, 0.36, 0], 0.2, (i + (s > 0 ? 1 : 0)) * PI, () => b.tube([[x, 0.36, s * 0.16], [x + (fx - x) * 0.45, 0.8, s * 0.5], [fx, 0.3, s * 0.72], [fx * 1.08, 0, s * 0.78]], [0.045, 0.04, 0.028, 0.008], '#2e2438', { col2: '#5a4668', gl: 0.5 })); }); },
    sapo(b) { const sk = (x, y, z) => (y < -0.25 ? '#e6d79a' : Math.sin(x * 9 + z * 3) * Math.sin(z * 11) > 0.45 ? '#46601e' : '#7c9a34'); b.push().move(-0.1, 0.42, 0).rz(0.22); b.ell(0, 0, 0, 0.62, 0.4, 0.5, sk, { s: 24, gl: 0.8 }); b.pop(); b.ell(0.42, 0.52, 0, 0.36, 0.27, 0.42, sk, { s: 22, gl: 0.8 }); b.tube([[0.5, 0.46, -0.38], [0.79, 0.47, 0], [0.5, 0.46, 0.38]], 0.014, '#2f3f12', { s: 5 }); for (const s of [-1, 1]) { b.ell(0.44, 0.76, s * 0.24, 0.14, 0.15, 0.13, '#7c9a34'); b.ell(0.5, 0.79, s * 0.27, 0.11, 0.115, 0.1, '#ffc62e', { gl: 1.6, em: 0.1 }); b.ell(0.59, 0.79, s * 0.3, 0.03, 0.045, 0.06, INK, { s: 8, gl: 2 }); b.anim(0, [0, 0, 1], [-0.4, 0.3, 0], 0.22, 0, () => { b.ell(-0.42, 0.28, s * 0.5, 0.32, 0.2, 0.17, sk, { gl: 0.8 }); b.tube([[-0.6, 0.12, s * 0.56], [-0.25, 0.05, s * 0.68]], [0.09, 0.06], '#64802a'); for (const k of [-0.12, 0, 0.12]) b.tube([[-0.25, 0.05, s * 0.68], [-0.02, 0.02, s * (0.7 + k)]], [0.04, 0.03], '#64802a', { s: 5 }); }); b.anim(0, [0, 0, 1], [0.35, 0.3, 0], 0.22, 2, () => { b.tube([[0.35, 0.34, s * 0.34], [0.42, 0.18, s * 0.5], [0.52, 0.04, s * 0.48]], [0.1, 0.075, 0.06], '#7c9a34'); for (const k of [-0.09, 0, 0.09]) b.tube([[0.52, 0.04, s * 0.48], [0.69, 0.02, s * (0.5 + k)]], [0.035, 0.026], '#64802a', { s: 5 }); }); } for (let i = 0; i < 9; i++) b.ell(-0.45 + (i % 5) * 0.2, 0.74 - Math.abs(i % 5 - 1.6) * 0.05, ((i * 7) % 5 - 2) * 0.12, 0.055, 0.04, 0.055, '#566f22', { s: 7 }); },
    lagartija(b) { const c = '#3f9a5c', d = '#256a45'; b.tube([[0, 0.28, 0], [-0.32, 0.27, 0]], [0.2, 0.17], c, { s: 14, gl: 0.8 }); for (let i = 0; i < 6; i++) b.anim(0, [0, 1, 0], [-0.3, 0.2, 0], 0.1 + i * 0.05, -i * 0.5, () => b.tube([[-0.3 - i * 0.17, 0.26 - i * 0.035, 0], [-0.49 - i * 0.17, 0.225 - i * 0.035, 0]], [0.175 - i * 0.028, 0.147 - i * 0.028], i & 1 ? d : c, { s: 12, gl: 0.8 })); b.ell(0.08, 0.3, 0, 0.42, 0.19, 0.23, (x, y, z) => (y < -0.3 ? '#dfe0a0' : Math.abs(Math.abs(z) - 0.42) < 0.13 ? '#e8d04a' : Math.sin(x * 16) > 0.55 ? d : c), { s: 24, gl: 0.9 }); b.tube([[0.4, 0.34, 0], [0.58, 0.4, 0]], [0.16, 0.15], c, { s: 14, gl: 0.8 }); b.push().move(0.76, 0.43, 0).rz(-0.1); b.ell(0, 0, 0, 0.27, 0.13, 0.17, (x, y) => (y < -0.2 ? '#dfe0a0' : c), { s: 20, gl: 0.9 }); b.pop(); for (const s of [-1, 1]) { b.ell(0.75, 0.5, s * 0.11, 0.07, 0.065, 0.055, '#ffb21e', { gl: 1.6 }); b.ell(0.79, 0.505, s * 0.145, 0.02, 0.05, 0.02, INK, { s: 7, gl: 2 }); [[0.34, 0], [-0.2, PI]].forEach(([x, ph]) => b.anim(0, [0, 1, 0], [x, 0.28, s * 0.1], 0.55, ph + (s > 0 ? 0 : PI), () => { b.tube([[x, 0.28, s * 0.14], [x + 0.03, 0.27, s * 0.4], [x + 0.1, 0.04, s * 0.48]], [0.075, 0.055, 0.04], c, { gl: 0.6 }); for (const k of [-0.08, 0, 0.08]) b.tube([[x + 0.1, 0.04, s * 0.48], [x + 0.23, 0.015, s * 0.48 + k]], [0.025, 0.01], d, { s: 5 }); })); } b.anim(2, [0, 1, 0], [1, 0.4, 0], 0.4, 0, () => b.tube([[1, 0.39, 0], [1.18, 0.37, 0], [1.28, 0.4, 0.05]], [0.018, 0.014, 0.004], '#d83a4a', { s: 5 })); },
    pajaro(b) { b.push().rz(0.1); b.ell(0, 0.5, 0, 0.55, 0.32, 0.33, (x, y) => (y < -0.15 ? (x > 0.1 ? '#e8823a' : '#f2e2c4') : '#2f74b8'), { s: 24, gl: 0.3 }); b.ell(0.5, 0.74, 0, 0.26, 0.24, 0.23, (x, y) => (y < -0.45 ? '#e8823a' : '#2f74b8'), { s: 20, gl: 0.3 }); b.tube([[0.7, 0.74, 0], [0.88, 0.72, 0], [1.02, 0.67, 0]], [0.09, 0.055, 0.004], '#f0a81e', { gl: 0.8 }); eye(b, 0.62, 0.81, 0.15, 0.055); eye(b, 0.62, 0.81, -0.15, 0.055); for (let i = -2; i <= 2; i++) b.leaf([-0.42, 0.52, i * 0.05], PI + i * 0.13, 0.62, 0.08, i & 1 ? '#1f4f88' : '#2f74b8', { up: 0.06, vein: '#173c6a' }); for (const s of [-1, 1]) { b.anim(5, [1, 0, 0], [0, 0.64, s * 0.24], s * 0.6, 0, () => { for (let i = 0; i < 7; i++) b.leaf([0.2 - i * 0.07, 0.66, s * 0.22], s * (1.35 + i * 0.13), 1.05 - i * 0.08, 0.13, i & 1 ? '#245f9c' : '#3f8fd4', { up: 0.16, drop: 0.12, vein: '#173c6a' }); b.leaf([0.2, 0.69, s * 0.2], s * 1.6, 0.6, 0.24, '#5aa8e4', { up: 0.13, drop: 0.08 }); }); b.tube([[-0.05, 0.26, s * 0.12], [-0.16, 0.08, s * 0.13], [0, 0.02, s * 0.13]], [0.03, 0.022, 0.012], '#d8922a'); } b.pop(); },
    oso(b) { const f = '#7c6450', d = '#3a2c24'; b.ell(-0.1, 0.78, 0, 0.72, 0.42, 0.38, (x, y, z) => (Math.abs(y * 0.9 - x * 0.7 + 0.1) < 0.17 && x > -0.3 ? '#241a16' : Math.abs(Math.abs(y * 0.9 - x * 0.7 + 0.1) - 0.23) < 0.07 && x > -0.3 ? '#efe4cc' : Math.sin(x * 40 + z * 9) > 0.7 ? '#6b5442' : f), { s: 30, gl: 0.1 }); b.tube([[0.4, 0.86, 0], [0.72, 0.92, 0]], [0.3, 0.2], f, { s: 14, gl: 0.1 }); b.ell(0.78, 0.9, 0, 0.23, 0.18, 0.17, f, { gl: 0.1 }); b.tube([[0.88, 0.89, 0], [1.2, 0.76, 0], [1.48, 0.56, 0], [1.62, 0.42, 0]], [0.13, 0.095, 0.07, 0.05], '#94795f', { col2: d, s: 12, gl: 0.2 }); eye(b, 0.88, 0.96, 0.125, 0.034); eye(b, 0.88, 0.96, -0.125, 0.034); for (const s of [-1, 1]) { b.ell(0.68, 1.06, s * 0.12, 0.05, 0.09, 0.05, d, { s: 9 }); [[0.36, 0], [-0.5, PI]].forEach(([x, ph], i) => b.anim(0, [0, 0, 1], [x, 0.66, 0], 0.3, ph + (s > 0 ? PI : 0), () => { b.tube([[x, 0.7, s * 0.24], [x + 0.03, 0.34, s * 0.28], [x + 0.02, 0.07, s * 0.28]], [0.18, 0.13, 0.11], i ? f : '#d8ccb4', { s: 11, gl: 0.1 }); b.ell(x + 0.06, 0.07, s * 0.28, 0.15, 0.08, 0.11, d, { s: 10 }); for (const k of [-0.06, 0, 0.06]) b.tube([[x + 0.16, 0.07, s * 0.28 + k], [x + 0.32, 0.02, s * 0.28 + k]], [0.026, 0.004], '#efe4cc', { s: 5 }); })); } b.anim(2, [0, 1, 0], [-0.7, 0.8, 0], 0.14, 0, () => { for (let i = 0; i < 34; i++) { const k = i / 34, a = i * 2.4; b.leaf([-0.65 - k * 0.55, 0.84 + k * 0.05, 0], PI + Math.sin(a) * 0.5, 0.62, 0.08, i & 1 ? '#54402f' : '#6b5442', { up: Math.cos(a) * 0.34, drop: 0.42 + 0.2 * Math.cos(a * 2), n: 4, fold: 0 }); } }); b.anim(1, [0, 0, 1], [1.6, 0.42, 0], 0.4, 0, () => b.tube([[1.6, 0.42, 0], [1.76, 0.3, 0], [1.88, 0.27, 0]], [0.022, 0.018, 0.006], '#e05068', { s: 6 })); },
  };

  /* ---------- naturaleza ---------- */
  const wind = (b, k, fn) => b.anim(3, [0, 1, 0], [0, 0, 0], k, 0, fn);
  const blade = (b, x, z, a, h, w, bend, c, c2, n = 6) => b.surf((u, v) => { const q = (v - 0.5) * 2 * w * (1 - u ** 1.6), r = bend * u * u; return [x + Math.cos(a) * r - Math.sin(a) * q, h * u - bend * 0.18 * u * u, z + Math.sin(a) * r + Math.cos(a) * q]; }, n, 2, (u, v) => EOA.V.mul(EOA.V.lerp(EOA.rgb(c), EOA.rgb(c2), u), v === 0.5 ? 0.8 : 1), { gl: 0.12 });
  const fern = (b, h, n, c, c2) => { for (let k = 0; k < n; k++) { const a = (k / n) * 6.283; const pt = (u) => [Math.cos(a) * h * 0.75 * u, h * (u * 1.25 - u * u * 0.7), Math.sin(a) * h * 0.75 * u]; b.tube([0, 0.25, 0.5, 0.75, 1].map(pt), [0.03, 0.025, 0.02, 0.014, 0.004], c, { s: 5 }); for (let i = 1; i < 10; i++) for (const s of [-1, 1]) b.leaf(pt(i / 10), a + s * 1.15, h * 0.34 * (1.05 - i / 10), h * 0.055, i & 1 ? c : c2, { drop: 0.05, n: 3, m: 2 }); } };
  const mush = (b, s, c, spot, em = 0) => { b.tube([[0, 0, 0], [0.03 * s, 0.4 * s, 0], [0, 0.8 * s, 0]], [0.16 * s, 0.11 * s, 0.1 * s], '#f0e2c4', { s: 11 }); b.tube([[0, 0.6 * s, 0], [0, 0.54 * s, 0]], [0.12 * s, 0.2 * s], '#e0cda4', { s: 12 }); b.surf((u, v) => { const a = v * 6.2832, r = Math.sin(u * PI * 0.62) * 0.6 * s; return [Math.cos(a) * r, (0.76 + 0.42 * Math.cos(u * PI * 0.62)) * s, Math.sin(a) * r]; }, 7, 18, c, { gl: 0.9, em }); b.surf((u, v) => { const a = v * 6.2832, r = (0.08 + u * 0.48) * s; return [Math.cos(a) * r, (0.74 - u * 0.12) * s, Math.sin(a) * r]; }, 2, 30, (u, v) => (Math.round(v * 30) & 1 ? '#f4e6c8' : '#c8ae80'), { em: em * 0.6 }); for (let i = 0; i < 11; i++) { const a = i * 2.4, u = 0.12 + (i / 11) * 0.72, r = Math.sin(u * PI * 0.62) * 0.6 * s; b.ell(Math.cos(a) * r, (0.77 + 0.42 * Math.cos(u * PI * 0.62)) * s, Math.sin(a) * r, 0.07 * s, 0.035 * s, 0.07 * s, spot, { s: 6, em: em * 1.4 }); } };
  const NAT = {
    tuft(b) { wind(b, 0.09, () => { for (let i = 0; i < 7; i++) { const a = i * 2.4; blade(b, Math.cos(a) * 0.05, Math.sin(a) * 0.05, a, 0.16 + (i % 3) * 0.05, 0.018, 0.09, '#4f7f1c', '#b4c850', 3); } }); },
    pasto(b) { wind(b, 0.05, () => { for (let i = 0; i < 11; i++) { const a = i * 2.4 + 0.4; blade(b, Math.cos(a) * 0.14, Math.sin(a) * 0.14, a, 1.3 + ((i * 7) % 5) * 0.28, 0.075, 0.5 + (i % 4) * 0.16, '#3f7a1a', i & 1 ? '#a8cf3e' : '#86b82e'); } }); },
    /* mata ancha para el primer plano, junto a la lente */
    mata(b) { for (let i = 0; i < 13; i++) { const a = i * 2.4 + 0.4; blade(b, Math.cos(a) * 0.22, Math.sin(a) * 0.22, a, 1.5 + ((i * 7) % 5) * 0.3, 0.2 + (i % 3) * 0.05, 0.4 + (i % 4) * 0.2, '#2f6416', i & 1 ? '#9cc63a' : '#6fa42a', 8); } },
    trebol(b) { wind(b, 0.05, () => { for (let k = 0; k < 4; k++) { const x = [0, 0.32, -0.26, 0.06][k], z = [0, 0.14, 0.2, -0.32][k], h = [0.85, 0.6, 0.55, 0.45][k]; b.tube([[x * 0.3, 0, z * 0.3], [x, h, z]], 0.025, '#5d8f2c', { s: 5 }); for (let i = 0; i < 3; i++) b.leaf([x, h, z], i * 2.094 + k, 0.36, 0.2, '#4f9a30', { up: 0.06, drop: 0.06, vein: '#a8d878', pw: 1.3, n: 7 }); } }); },
    helecho: (b) => wind(b, 0.03, () => fern(b, 1.5, 7, '#3f7f2a', '#5fa035')),
    abeto(b) { b.tube([[0, 0, 0], [0, 1.7, 0]], [0.07, 0.02], BARK); wind(b, 0.02, () => { for (let i = 0; i < 9; i++) { const y = 0.3 + i * 0.17, r = 0.62 * (1 - i / 10); for (let k = 0; k < 8; k++) b.leaf([0, y, 0], k * 0.785 + i * 0.4, r, 0.11, i & 1 ? '#3f7a34' : '#53923c', { up: 0.02, drop: 0.16, vein: '#7fb84e', n: 4, m: 2 }); } }); },
    hongo: (b) => { mush(b, 0.95, '#c8301f', '#fff2dc'); b.push().move(0.42, 0, 0.26).scale(0.42); mush(b, 1, '#d8452c', '#fff2dc'); b.pop(); },
    hongoluz: (b) => { mush(b, 0.85, '#2fb8a8', '#c8fff0', 0.7); b.push().move(0.38, 0, 0.24).scale(0.5); mush(b, 1, '#4a8fe0', '#d8f0ff', 0.7); b.pop(); },
    flor(b) { wind(b, 0.035, () => { b.tube([[0, 0, 0], [0.05, 0.5, 0], [0, 1, 0]], 0.035, '#5d8f2c', { s: 6 }); b.leaf([0.03, 0.3, 0], 0.6, 0.45, 0.13, LEAF, { up: 0.2, drop: 0.12 }); b.leaf([0.03, 0.4, 0], 3.6, 0.4, 0.12, LEAF, { up: 0.2, drop: 0.12 }); b.push().move(0, 1, 0).rz(0.1).rx(0.35); for (let i = 0; i < 13; i++) b.leaf([0, 0, 0], i * 0.4833, 0.44, 0.085, '#fbf7ee', { up: 0.07, drop: 0.04, vein: '#e0d8ec', pw: 1.2 }); b.ell(0, 0.05, 0, 0.14, 0.09, 0.14, (x, y, z) => (Math.sin(x * 22) * Math.sin(z * 22) > 0 ? '#ffc62e' : '#e89a14'), {}); b.pop(); }); },
    florecita(b) { wind(b, 0.08, () => { for (let k = 0; k < 3; k++) { const x = [0, 0.14, -0.1][k], z = [0, 0.08, 0.13][k], h = 0.2 + k * 0.05; b.tube([[x, 0, z], [x, h, z]], 0.01, '#5d8f2c', { s: 4 }); for (let i = 0; i < 5; i++) b.leaf([x, h, z], i * 1.2566 + k, 0.085, 0.034, k & 1 ? '#ffd23f' : '#f08ab8', { up: 0.02, n: 2, m: 2 }); b.ell(x, h + 0.01, z, 0.025, 0.02, 0.025, '#fff0a0', { s: 4 }); } }); },
    hoja: (b) => { b.leaf([-0.62, 0.05, 0.05], 0, 1.3, 0.42, '#c8702a', { up: 0.32, drop: 0.28, vein: '#7a3a14', n: 12, fold: 0.35 }); b.leaf([0.42, 0.03, -0.42], 2.4, 0.95, 0.3, '#d8a032', { up: 0.24, drop: 0.2, vein: '#8a5a1c', n: 10 }); b.tube([[-0.62, 0.05, 0.05], [-0.9, 0.12, 0.08]], 0.02, '#7a3a14', { s: 5 }); },
    bellota: (b) => { b.push().move(0, 0.2, 0).rz(1.25); acorn(b, 0, 0, 0, 1.25); b.pop(); },
    piedra: (b) => { b.rock(0, 0.2, 0, 0.46, 0.4, 0.38, '#8f8c84', 3); b.rock(0.36, 0.1, 0.2, 0.22, 0.2, 0.2, '#a39e92', 8); b.rock(-0.34, 0.08, 0.26, 0.15, 0.13, 0.15, '#7d7a74', 12); b.ell(-0.05, 0.44, -0.05, 0.24, 0.07, 0.2, '#6f9a34', { s: 10, gl: 0 }); },
    roca1: (b) => b.rock(0, 0, 0, 0.3, 0.34, 0.26, '#ffffff', 21, 0.32, { gl: 0.05 }), roca2: (b) => b.rock(0, 0, 0, 0.26, 0.4, 0.3, '#ffffff', 37, 0.34, { gl: 0.05 }), roca3: (b) => b.rock(0, 0, 0, 0.36, 0.28, 0.24, '#ffffff', 55, 0.3, { gl: 0.05 }),
    guija: (b) => { b.rock(0, 0.03, 0, 0.09, 0.06, 0.08, '#a8a294', 5); b.rock(0.16, 0.02, 0.08, 0.05, 0.04, 0.05, '#7f796c', 6); },
    rama: (b) => { b.tube([[-0.9, 0.1, 0], [-0.3, 0.13, 0.06], [0.3, 0.1, -0.03], [0.9, 0.12, 0.05]], [0.1, 0.09, 0.08, 0.06], BARK, { cap: CUT, s: 9 }); b.tube([[0.1, 0.12, 0], [0.42, 0.4, 0.22]], [0.05, 0.025], BARK, { cap: CUT }); b.leaf([0.42, 0.4, 0.22], 0.4, 0.36, 0.12, LEAF, { drop: 0.1 }); },
    tabla: (b) => { b.tube([[0, 0.03, -0.72], [0, 0.05, 0], [0, 0.03, 0.72]], [0.085, 0.09, 0.08], WOOD2, { cap: CUT, s: 8 }); },
    sandwich: (b) => { const q = (y, h, k, c) => b.surf((u, v) => { const a = v * 6.2832, r = Math.pow(Math.pow(Math.abs(Math.cos(a)), 5) + Math.pow(Math.abs(Math.sin(a)), 5), -0.2) * 0.42 * k, s = u < 0.15 ? u / 0.15 : u > 0.85 ? (1 - u) / 0.15 : 1; return [Math.cos(a) * r * (0.001 + s), y + (u < 0.15 ? 0 : u > 0.85 ? h : h * (u - 0.15) / 0.7), Math.sin(a) * r * (0.001 + s)]; }, 12, 32, c); q(0, 0.14, 1, '#d8a058'); q(0.13, 0.05, 1.12, '#7fb82c'); q(0.17, 0.06, 1.03, '#d8392a'); q(0.22, 0.05, 1.08, '#ffc94a'); q(0.26, 0.17, 1, '#e0ac64'); },
    galleta: (b) => { b.ell(0, 0.1, 0, 0.44, 0.11, 0.44, '#d39a52', { s: 22, gl: 0 }); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.11 * Math.sqrt(i * 1.4); b.rock(Math.cos(a) * r, 0.19, Math.sin(a) * r, 0.06, 0.05, 0.06, '#4a2413', i + 2); } },
    fresa: (b) => { b.push().move(0, 0.3, 0).rz(1.1); b.surf((u, v) => { const a = v * 6.2832, r = 0.32 * Math.sin(PI * Math.pow(u, 0.62)) * (1 - u * 0.25); return [Math.cos(a) * r, 0.34 - u * 0.78, Math.sin(a) * r]; }, 14, 22, (u, v) => (Math.sin(u * 40) > 0.7 && Math.sin(v * 63 + Math.floor(u * 7) * 3) > 0.6 ? '#ffd866' : '#d8202c'), { gl: 1.3 }); for (let i = 0; i < 6; i++) b.leaf([0, 0.33, 0], i * 1.047, 0.3, 0.075, '#5fa035', { up: 0.06, drop: 0.12 }); b.tube([[0, 0.33, 0], [0.04, 0.5, 0]], 0.022, '#5d8f2c', { s: 5 }); b.pop(); },
    /* objetos humanos: dan la escala real */
    maceta: (b) => { b.tube([[0, 0, 0], [0, 1.7, 0], [0, 1.7, 0.001], [0, 2.15, 0]], [0.85, 1.2, 1.36, 1.4], '#b8562e', { s: 26, cap: '#3a2416', gl: 0.15 }); b.push().move(0, 2.1, 0).scale(1.7); fern(b, 1.3, 7, '#3f7f2a', '#5fa035'); b.pop(); },
    barco: (b) => { const P = '#f4f1e8', Q = '#d8dce0', t = (p, q, r, c) => { const n = EOA.V.norm(EOA.V.cross(EOA.V.sub(q, p), EOA.V.sub(r, p))); b.i.push(b.vert(p, n, EOA.rgb(c)), b.vert(q, n, EOA.rgb(c)), b.vert(r, n, EOA.rgb(c))); }; for (const s of [-1, 1]) { t([-1.3, 0.75, 0], [1.3, 0.75, 0], [0.6, 0.05, s * 0.32], s > 0 ? P : Q); t([-1.3, 0.75, 0], [0.6, 0.05, s * 0.32], [-0.6, 0.05, s * 0.32], s > 0 ? P : Q); t([-1.3, 0.8, 0], [0, 0.42, s * 0.46], [1.3, 0.8, 0], s > 0 ? Q : P); t([-0.62, 0.4, 0], [0.62, 0.4, 0], [0, 1.5, s * 0.03], s > 0 ? P : Q); } b.tube([[-0.5, 0.62, 0.2], [0.5, 0.62, 0.2]], 0.015, '#4a78c0', { s: 4 }); },
    tenedor: (b) => { const c = '#c4ccd4', g = { gl: 3, s: 10 }; b.tube([[-3, 0.16, 0], [-1.4, 0.2, 0], [0.4, 0.13, 0], [0.9, 0.16, 0]], [0.2, 0.16, 0.11, 0.2], c, g); b.ell(1.1, 0.17, 0, 0.36, 0.07, 0.36, c, { gl: 3 }); for (const z of [-0.27, -0.09, 0.09, 0.27]) b.tube([[1.2, 0.17, z], [1.8, 0.12, z], [2.35, 0.24, z]], [0.07, 0.06, 0.025], c, g); },
    vaso: (b) => { b.tube([[0, 0, 0], [0, 0.12, 0], [0, 2.3, 0]], [0.72, 0.8, 1.02], '#e8762c', { s: 28, gl: 2.4, cap: '#ffb04a' }); b.tube([[0, 2.3, 0], [0, 2.75, 0]], [1.02, 1.07], '#dcecf2', { s: 28, gl: 3, cap: '#ff9a3a' }); b.tube([[0.2, 1.5, 0], [0.85, 3.9, 0.2]], 0.1, '#f4f0ea', { s: 9, col2: '#e23a34' }); },
    farol: (b) => { b.tube([[0, 0, 0], [0, 0.5, 0]], [0.95, 0.8], '#8a2f22', { s: 22, gl: 1.4 }); b.ell(0, 1.25, 0, 0.62, 0.85, 0.62, '#ffc868', { em: 1.1, gl: 2 }); for (let i = 0; i < 6; i++) { const a = i * 1.047; b.tube([[Math.cos(a) * 0.76, 0.45, Math.sin(a) * 0.76], [Math.cos(a) * 0.82, 1.2, Math.sin(a) * 0.82], [Math.cos(a) * 0.6, 2.05, Math.sin(a) * 0.6]], 0.045, '#5a2018', { s: 5 }); } b.tube([[0, 2, 0], [0, 2.4, 0], [0, 2.7, 0]], [0.8, 0.5, 0.2], '#8a2f22', { s: 20, gl: 1.4 }); const p = []; for (let i = 0; i <= 14; i++) { const a = (i / 14) * PI; p.push([Math.cos(a) * 1, 1.6 + Math.sin(a) * 1.9, 0]); } b.tube(p, 0.05, '#b8b0a4', { gl: 2 }); },
    portal(b) { const p = []; for (let i = 0; i <= 12; i++) { const a = (i / 12) * PI; p.push([Math.sin(i * 1.7) * 0.05, Math.sin(a) * 1.35, Math.cos(a) * 0.92]); } b.tube(p, p.map((_, i) => 0.17 + (i % 3) * 0.03), '#6b4a30', { s: 9 }); for (let i = 0; i <= 10; i++) { const a = (i / 10) * PI; b.rock(-0.14, Math.sin(a) * 1.5, Math.cos(a) * 1.12, 0.34, 0.32, 0.32, i & 1 ? '#6f6560' : '#857a72', i + 40); if (i % 3 === 1) thorn(b, [0.05, Math.sin(a) * 1.42, Math.cos(a) * 1.02], [0.3, Math.sin(a) * 2, Math.cos(a) * 1.45], 0.09, '#4a2f22'); } b.ell(-0.22, 0.35, 0, 0.12, 0.95, 0.85, '#d8401a', { em: 0.5, s: 16 }); b.ell(-0.14, 0.3, 0, 0.1, 0.72, 0.62, '#1a0805', { s: 14, gl: 0 }); for (const s of [-1, 1]) { b.ell(0.24, 0.6, s * 0.98, 0.1, 0.1, 0.1, '#ff8a2a', { em: 1 }); twig(b, [0.22, 0, s * 1], [0.24, 0.55, s * 0.98], 0.045); } },
    nido(b) {
      const r = EOA.rng(4), bump = Array.from({ length: 8 }, () => r() * 6.28);
      b.surf((u, v) => { const a = v * 6.2832, k = 1 + 0.06 * Math.sin(a * 3 + bump[0]) + 0.035 * Math.sin(a * 7 + u * 9), q = (0.24 + 1.2 * Math.pow(u, 0.8)) * k; return [Math.cos(a) * q, 2.05 * Math.pow(1 - u, 1.12) + 0.05 * Math.sin(a * 5 + u * 20) - 0.05, Math.sin(a) * q]; }, 22, 44, (u, v) => { const s = Math.sin(u * 61 + v * 37) * Math.sin(v * 113 - u * 23) + Math.sin(u * 17 + v * 19) * 0.4; return s > 0.55 ? '#a87444' : s < -0.55 ? '#6b4426' : '#875a32'; });
      b.ell(0, 1.98, 0, 0.25, 0.08, 0.25, '#2a1408', { s: 12, gl: 0 });
      for (let i = 0; i < 60; i++) { const a = r() * 6.28, u = 0.12 + r() * 0.85, q = 0.25 + 1.2 * Math.pow(u, 0.8); b.rock(Math.cos(a) * q, 2.03 * Math.pow(1 - u, 1.12), Math.sin(a) * q, 0.05 + r() * 0.06, 0.05, 0.05 + r() * 0.05, ['#c99a5e', '#8a5a30', '#a8a294'][i % 3], i + 3); }
      const door = (yaw, y, d, s) => { b.push().ry(yaw).move(d, y, 0).rz(0.35).scale(s); const p = []; for (let i = 0; i <= 14; i++) { const a = (i / 14) * 6.2832; p.push([0, Math.sin(a) * 0.4, Math.cos(a) * 0.36]); } b.tube(p, 0.075, '#6b4426'); b.ell(-0.05, 0, 0, 0.09, 0.38, 0.34, '#3a1a0a', { s: 14, gl: 0 }); b.ell(-0.08, -0.05, 0, 0.12, 0.26, 0.23, '#ff9a3a', { em: 0.5, s: 12 }); b.pop(); };
      door(0, 0.42, 1.2, 1); door(2.1, 0.95, 0.85, 0.5); door(-1.7, 1.15, 0.72, 0.45); door(1.05, 1.3, 0.62, 0.4);
      for (let i = 0; i < 9; i++) { const a = i * 0.7 + 0.5; twig(b, [Math.cos(a) * 1.3, 0.05, Math.sin(a) * 1.3], [Math.cos(a) * 1.62, 0.62, Math.sin(a) * 1.62], 0.05); }
      if (!EOA.REAL) b.leaf([0.55, 1.05, 0], 0, 0.95, 0.42, LEAF, { up: 0.2, drop: 0.32, vein: LEAF2, n: 10 }); // alero de hoja
      // La reina en la entrada
      b.push().move(1.22, 0.06, 0).scale(0.62); ant(b, 'obrera', { ab: 1.5, arms: false }); if (EOA.REAL) { b.pop(); return; } for (let i = 0; i < 5; i++) { const a = i * 1.2566; thorn(b, [0.18 + Math.cos(a) * 0.12, 0.94, Math.sin(a) * 0.12], [0.18 + Math.cos(a) * 0.17, 1.16, Math.sin(a) * 0.17], 0.04, '#ffc21e', '#fff0a0'); } b.tube([0, 1, 2, 3, 4, 5, 6].map((i) => [0.18 + Math.cos(i * 1.047) * 0.13, 0.94, Math.sin(i * 1.047) * 0.13]), 0.035, '#ffc21e', { gl: 2 }); b.pop();
      twig(b, [0, 1.9, 0], [0, 3, 0], 0.045); b.anim(2, [0, 1, 0], [0, 2, 0], 0.2, 0, () => b.leaf([0, 2.76, 0], PI, 0.95, 0.27, '#d8392a', { drop: 0.12, vein: '#ffc94a', n: 9 }));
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
    else (EN[name] || NAT[name])(b);
  };
  /* Tamaño y altura de cada enemigo en casillas */
  EOA.BODY = { termita: [0.80, 0.35], mosca: [0.75, 0.4], saltamontes: [0.75, 0.6], escarabajo: [0.80, 0.65], oruga: [0.75, 0.5], mariposa: [0.80, 0.5], avispa: [0.80, 0.5], caracol: [0.89, 1], arana: [0.80, 0.85], sapo: [1.34, 1.25], lagartija: [1.29, 0.8], pajaro: [1.29, 1.2], oso: [1.39, 1.7] };
  EOA.ANT = 0.74; EOA.STAND = 0.76;
})(window);
