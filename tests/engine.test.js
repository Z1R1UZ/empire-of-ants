/* node --test tests/ */
'use strict';
const test = require('node:test'), assert = require('node:assert');
require('../js/data.js'); require('../js/engine.js');
const { Game, MAPS, TOWERS, ENEMIES, makeWave, buildGrid } = globalThis.EOA;
const run = (g, s) => { for (let i = 0; i < s * 60; i++) g.update(1 / 60); };
const game = (i = 0) => { const g = new Game(i, { rnd: () => 0.5 }); g.food = 1e5; return g; };

test('mapas: senderos curvos y continuos, terminan en el nido y sin obstáculos encima', () => {
  for (const m of MAPS) {
    const bare = buildGrid({ ...m, obstacles: [] });
    for (const [type, x, y] of m.obstacles) assert.equal(bare[y][x], '', `${m.id}: ${type} en ${x},${y}`);
    for (const p of m.paths) {
      assert.deepEqual(p[p.length - 1], m.nest);
      for (let i = 1; i < p.length; i++) { const l = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); assert.ok(l > 0.1 && l < 0.7, `${m.id} tramo ${l}`); }
      for (let i = 2; i < p.length; i++) { const a = Math.atan2(p[i][1] - p[i - 1][1], p[i][0] - p[i - 1][0]) - Math.atan2(p[i - 1][1] - p[i - 2][1], p[i - 1][0] - p[i - 2][0]); assert.ok(Math.cos(a) > 0.6, `${m.id} giro brusco en ${p[i]}`); }
    }
  }
});
test('todas las oleadas tienen enemigos válidos, también sin fin', () => {
  for (const m of MAPS) for (let w = 1; w <= m.waves + 15; w++) {
    const q = makeWave(m, w); assert.ok(q.length, `${m.id} ${w}`);
    for (const e of q) assert.ok(ENEMIES[e.type] && m.paths[e.path]);
    if (m.bosses[w]) assert.ok(q.some((e) => e.type === m.bosses[w]));
    assert.deepEqual(q, makeWave(m, w));
  }
});
test('construir, mejorar, especializar y vender', () => {
  const g = game(); assert.equal(g.place('obrera', 0, 2), null, 'camino');
  const t = g.place('obrera', 4, 4); assert.ok(t); assert.equal(g.food, 1e5 - 50); assert.equal(g.place('obrera', 4, 4), null);
  assert.ok(g.upgrade(t)); assert.ok(g.upgrade(t)); assert.equal(g.upgrade(t, undefined), false);
  assert.ok(g.upgrade(t, 0)); assert.ok(g.upgrade(t)); assert.ok(g.upgrade(t)); assert.equal(t.level, 6); assert.equal(t.spec, 0); assert.equal(g.upgradeCost(t), 0); assert.equal(g.upgrade(t), false);
  const v = g.sellValue(t), f = g.food; g.sell(t); assert.equal(g.food, f + v); g.sell(t); assert.equal(g.food, f + v);
  g.food = 10; assert.equal(g.place('obrera', 4, 4), null);
});
test('las 14 especialidades funcionan en combate, hasta maestra', () => {
  for (const k in TOWERS) for (const s of [0, 1]) for (const top of [0, 2]) {
    const g = game(), t = g.place(k, 4, 4); g.upgrade(t); g.upgrade(t); assert.ok(g.upgrade(t, s)); for (let i = 0; i < top; i++) assert.ok(g.upgrade(t));
    for (let i = 0; i < 6; i++) g.spawn('saltamontes', 0, 0.1);
    run(g, 6); assert.ok(Number.isFinite(g.food));
    if (t.s.rate) assert.ok(t.kills > 0 || g.enemies.some((e) => e.hp < e.maxHp || e.slowT > 0), `${k} ${s}`);
  }
});
test('la soldado no alcanza voladores y la obrera sí', () => {
  for (const [k, hit] of [['soldado', false], ['obrera', true]]) {
    const g = game(), t = g.place(k, 6, 4), e = g.spawn('mosca', 0); e.d = 160; g.updateTower({ ...t, cd: 0 }, 1);
    e.x = t.x; e.y = t.y; assert.equal(g.targets(t).length > 0, hit);
  }
});
test('la oruga derrotada se vuelve mariposa donde cayó', () => {
  const g = game(), e = g.spawn('oruga', 0, 0.5); g.hurt(e, 1e6, { pierce: true });
  const b = g.enemies.find((q) => q.type === 'mariposa'); assert.ok(b && Math.hypot(b.x - e.x, b.y - e.y) < 2);
});
test('derrota al agotar la vida', () => {
  const g = game(); g.startWave(); for (let i = 0; i < 20; i++) g.spawn('termita', 0, 0.98); run(g, 8); assert.equal(g.over, 'lose'); assert.equal(g.lives, 0);
});
test('victoria, modo sin fin e ingresos de la pastora', () => {
  const g = game(); g.place('pastora', 2, 8); g.wave = g.map.waves - 1; g.startWave(); g.queue = []; const f = g.food; run(g, 0.1);
  assert.equal(g.over, 'win'); assert.equal(g.food, f + 17 + g.wave * 3 + 26); assert.equal(g.canStart(), false);
  g.goEndless(); assert.ok(g.startWave()); run(g, 5); assert.ok(g.enemies.length);
});
test('poderes: recarga y efecto', () => {
  const g = game(); assert.equal(g.cast('enjambre'), false); const e = g.spawn('escarabajo', 0, 0.8);
  assert.ok(g.cast('rocio', e.x, e.y)); assert.ok(e.hp < e.maxHp); assert.equal(g.cast('rocio', e.x, e.y), false);
  assert.ok(g.cast('enjambre')); assert.ok(g.cast('feromonas')); run(g, 3); assert.ok(g.rage > 0);
});
const maestra = (k, s, x = 4, y = 4) => { const g = game(), t = g.place(k, x, y); g.upgrade(t); g.upgrade(t); g.upgrade(t, s); g.upgrade(t); assert.ok(g.upgrade(t)); return [g, t]; };
test('cada nivel de élite mejora al anterior y cada maestra tiene efecto', () => {
  for (const k in TOWERS) for (const s of [0, 1]) {
    const g = game(), t = { def: TOWERS[k], type: k }, [a, b, c] = [4, 5, 6].map((l) => g.stats(t, l, s)), id = k + s, m = TOWERS[k].specs[s].master;
    assert.ok(m.name && m.desc, id); if (a.rate) { assert.ok(b.dmg > a.dmg && c.dmg > b.dmg && c.range > b.range, id); } else assert.ok(b.income > a.income && c.income > b.income, id);
    for (const q in m) if (q !== 'name' && q !== 'desc') { assert.deepEqual(c[q], m[q], id); assert.notDeepEqual(b[q], c[q], id); }
  }
});
test('efectos maestros: contagio, nube, réplica, perforante, remate y cosecha', () => {
  const two = (g, t, gap = 10) => { const a = g.spawn('oruga', 0), b = g.spawn('oruga', 0); a.x = t.x + 20; a.y = b.y = t.y; b.x = a.x + gap; return [a, b]; };
  const fire = (g, t, a) => { g.shots.push({ x: a.x, y: a.y, e: a, tx: a.x, ty: a.y, kind: t.def.shot, speed: 200, s: t.s, src: t }); g.updateShot(g.shots.pop(), 1); };
  { const [g, t] = maestra('acida', 0), [a, b] = two(g, t); fire(g, t, a); g.kill(a, t); assert.ok(b.poison); }
  { const [g, t] = maestra('acida', 1), [a] = two(g, t); fire(g, t, a); fire(g, t, a); assert.equal(g.zones.length, 1); }
  { const [g, t] = maestra('fuego', 0), [a] = two(g, t); fire(g, t, a); assert.equal(g.blasts.length, 1); run(g, 0.6); assert.equal(g.blasts.length, 0); }
  { const [g, t] = maestra('bala', 0), [a, b] = two(g, t, 40); a.hp = b.hp = a.maxHp = b.maxHp = 1e5; fire(g, t, a); assert.ok(b.hp < 1e5 && b.hp > a.hp); }
  { const [g, t] = maestra('bala', 1), [a] = two(g, t); a.maxHp = 1e6; a.hp = 1.5e5; fire(g, t, a); assert.equal(a.alive, false); }
  { const [g] = maestra('pastora', 0), e = g.spawn('termita', 0), f = g.food; g.kill(e); assert.equal(g.food, f + e.def.reward + 1); }
});
test('mudanza: gratis, solo entre oleadas y a casillas válidas', () => {
  const g = game(), t = g.place('obrera', 4, 4), f = g.food; g.upgrade(t); const spent = t.spent, food = g.food;
  let to = null; for (let y = 0; y < 12 && !to; y++) for (let x = 0; x < 20 && !to; x++) if (g.canPlace(x, y, 'obrera')) to = [x, y];
  assert.ok(food < f); assert.equal(g.relocate(t, 19, 0), false); assert.ok(g.relocate(t, ...to)); assert.equal(g.food, food); assert.equal(t.level, 2); assert.equal(t.spent, spent);
  assert.equal(g.towerAt(4, 4), null); assert.equal(g.towerAt(...to), t); g.startWave(); assert.equal(g.relocate(t, 4, 4), false);
});
test('entorno: cada objeto actúa una vez por oleada', () => {
  for (let i = 0; i < MAPS.length; i++) for (let j = 0; j < MAPS[i].obstacles.length; j++) {
    const g = game(i), p = g.props[j], id = MAPS[i].id + ' ' + p.type; assert.ok(p.def, id); assert.equal(g.touch(p), false, 'sin enemigos');
    assert.ok(Math.hypot(p.x - p.hit.x, p.y - p.hit.y) < 24 * 3.3, id + ' lejos'); g.active = true; g.wave = 3;
    const k = g.paths.indexOf(p.hit.path), at = (type, back) => g.spawn(type, k, (p.hit.d - back) / p.hit.path.len), a = at('caracol', 12), b = at('oruga', 12), c = at('oruga', 12); c.d = 0;
    const d0 = b.d; assert.ok(g.touch(p), id); assert.equal(g.touch(p), false); run(g, 2.5);
    const fx = p.def.fx; if (fx === 'rueda') assert.ok(a.hp < a.maxHp, id); if (fx === 'esporas') assert.ok(a.poison || b.poison, id); if (fx === 'rama' || fx === 'migas') assert.ok(b.d - d0 < 19 * 2.2, id + ' ' + (b.d - d0)); if (fx === 'jugo') assert.ok(b.slowT > 0, id);
    run(g, 8); assert.equal(g.zones.length + g.rocks.length, 0, id); g.queue = []; g.enemies = []; g.active = false; g.startWave(); assert.ok(p.ready);
  }
});
test('solo se coloca donde el arma alcanza el sendero', () => {
  const g = game(); assert.equal(g.canPlace(19, 0, 'soldado'), false); assert.equal(g.place('soldado', 19, 0), null); assert.equal(g.food, 1e5);
  assert.ok(g.canPlace(4, 4, 'soldado')); assert.ok(g.canPlace(19, 0, 'pastora'));
  for (let i = 0; i < MAPS.length; i++) for (const k in TOWERS) { let n = 0; const q = game(i); for (let y = 0; y < 12; y++) for (let x = 0; x < 20; x++) if (q.canPlace(x, y, k)) n++; assert.ok(n > 25, MAPS[i].id + ' ' + k + ' ' + n); }
});
test('gigantes: solo se hieren al asomar, sueltan si les duele y llegan al nido', () => {
  for (const k of ['sapo', 'pajaro', 'oso', 'lagartija', 'gato']) {
    const S = ENEMIES[k].giant, g = game(); g.active = true; const e = g.spawn(k, 0), until = (f) => { let n = 0; while (!f() && n++ < 3000) g.update(1 / 30); assert.ok(f(), k); };
    assert.ok(e.hidden); g.impact(e, { dmg: 1e6, pierce: true }); assert.equal(e.hp, e.maxHp, k);
    until(() => !e.hidden); const d = e.d; assert.ok(g.enemies.includes(e)); g.impact(e, { dmg: e.maxHp * (S.flinch + 0.02), pierce: true }); assert.ok(e.hp < e.maxHp);
    until(() => e.hidden); assert.ok(e.d < d + 1, k); const l = g.lives; until(() => !e.alive); assert.equal(g.lives, Math.max(0, l - ENEMIES[k].dmg));
  }
});
test('lagartija: a media vida suelta una cola que atrae a las hormigas y caduca', () => {
  const g = game(), t = g.place('obrera', 4, 4), e = g.spawn('lagartija', 0); g.active = true; let n = 0; while (e.hidden && n++ < 900) g.update(1 / 30);
  g.towers = []; g.hurt(e, e.maxHp * 0.55, { pierce: true }); g.update(1 / 30); const q = g.enemies.find((o) => o.type === 'cola'); assert.ok(q && e.hidden && e.angry);
  const f = g.spawn('termita', 0, 0.9); for (const o of [q, f]) { o.x = t.x + 5; o.y = t.y; } assert.equal(g.targets(t)[0], q); run(g, 9); assert.ok(!q.alive); assert.equal(g.enemies.filter((o) => o.type === 'cola').length, 0);
});
test('cocina: la luz paraliza, luego hacen carrera, y la cucaracha no se para', () => {
  const i = MAPS.findIndex((m) => m.id === 'cocina'), g = game(i), M = MAPS[i].luz; g.active = true; g.queue = [{ t: 1e9 }];
  let n = 0; while (!g.luz.on && n++ < 3000) g.update(1 / 60); assert.ok(g.luz.on); const a = g.spawn('termita', 0, 0.1), c = g.spawn('cucaracha', 0, 0.1), d = a.d, dc = c.d;
  run(g, M.still * 0.8); assert.equal(a.d, d); assert.ok(c.d > dc + ENEMIES.cucaracha.speed * M.still * 0.8);
  run(g, M.still * 0.2 + 0.1); const x = a.d; run(g, 1); assert.ok(a.d - x > ENEMIES.termita.speed * 1.4); run(g, M.runT); assert.ok(!g.luz.on);
});
test('tronco: dentro del túnel no llegan los disparos, pero sí piedras y enjambre', () => {
  const i = MAPS.findIndex((m) => m.id === 'tronco'), g = game(i), q = g.tunnels[1], P = q.path; assert.equal(g.tunnels.length, 3);
  for (const t of g.tunnels) assert.ok(t.b - t.a > 2 * 24 && t.b - t.a < 5 * 24);
  const e = g.spawn('ciempies', 0, (q.a + q.b) / 2 / P.len), hit = { dmg: 5, pierce: true }; assert.ok(e.safe);
  g.impact(e, hit); assert.equal(e.hp, e.maxHp); g.impact(e, { ...hit, deep: true }); assert.ok(e.hp < e.maxHp);
  const hp = e.hp; run(g, 0.3); assert.ok(e.hp > hp); while (e.safe) g.update(1 / 60); const h2 = e.hp; g.impact(e, hit); assert.ok(e.hp < h2);
  for (const p of g.props) assert.ok(!g.under(p.hit.path, p.hit.d));
});
test('mantis: camuflada de lejos, atrapa a la de mayor nivel y la suelta si la hieren', () => {
  const g = game(0), P = g.paths[0]; g.food = 1e5; g.active = true; g.queue = [{ t: 1e9 }]; g.updateTower = (t, dt) => { if (t.off > 0) t.off -= dt; };
  const e = g.spawn('mantis', 0, 0.45), S = ENEMIES.mantis, near = []; e.grabCd = 1e9; e.off = 0;
  for (let y = 0; y < 12; y++) for (let x = 0; x < 20; x++) { const d = Math.hypot((x + 0.5) * 24 - e.x, (y + 0.5) * 24 - e.y); if (d < S.grab.r && near.length < 2 && g.canPlace(x, y, 'obrera')) near.push(g.place('obrera', x, y) && g.towers.at(-1)); }
  assert.equal(near.length, 2); const far = { ...near[0], x: e.x + S.stealth.see + 10, y: e.y, s: { ...near[0].s, range: 200 } };
  assert.ok(!g.targets(far).includes(e)); far.x = e.x + S.stealth.see - 5; assert.ok(g.targets(far).includes(e));
  far.x = e.x + S.stealth.see + 10; g.hurt(e, 1); assert.ok(g.targets(far).includes(e));
  g.upgrade(near[1]); e.grabCd = 0; g.update(1 / 60); assert.equal(e.grip.t, near[1]); const d = e.d; run(g, 1); assert.equal(e.d, d); assert.ok(near[1].off > 0);
  g.hurt(e, e.maxHp * S.grab.free, { pierce: true }); assert.equal(e.grip, null); assert.equal(near[1].held, null); g.update(1 / 60); assert.ok(near[1].off <= 0);
  e.stun = 0; e.grabCd = 0; g.update(1 / 60); assert.ok(e.grip); const t = e.grip.t; g.sell(t); g.update(1 / 60); assert.equal(e.grip, null);
});
test('pelotero: la bola para los disparos de quien va detrás, no las mordidas', () => {
  const g = game(0), D = ENEMIES.pelotero.ball; g.active = true; g.queue = [{ t: 1e9 }]; const e = g.spawn('pelotero', 0, 0.4), P = e.path;
  const back = g.spawn('termita', 0, 0.4 - 20 / P.len), front = g.spawn('termita', 0, 0.4 + 40 / P.len), far = g.spawn('termita', 0, 0.4 - (D.cover + 10) / P.len), fly = g.spawn('mosca', 0, 0.4);
  assert.equal(g.guard(e), e); assert.equal(g.guard(back), e); for (const q of [front, far, fly]) assert.equal(g.guard(q), null);
  const src = { x: e.x, y: e.y, kills: 0, s: {} }, s = { dmg: 10, pierce: true }, shoot = (q, s) => g.updateShot({ x: e.x, y: e.y, e: q, speed: 1e6, s, src }, 1);
  shoot(back, s); assert.equal(back.hp, back.maxHp); assert.equal(e.hp, e.maxHp); assert.equal(e.ball.hp, e.ball.max - 10);
  g.impact(e, s, src); assert.ok(e.hp < e.maxHp); // mordida
  shoot(back, { dmg: 1e5 }); assert.equal(e.ball, null); assert.equal(back.hp, back.maxHp); shoot(back, s); assert.ok(back.hp < back.maxHp);
  const d = e.d; run(g, 1); assert.ok(e.d - d > ENEMIES.pelotero.speed * 1.3);
  const f = g.spawn('pelotero', 0, 0.2), t = g.spawn('termita', 0, 0.2 - 30 / P.len); run(g, 4); assert.ok(t.d < f.d && f.d - t.d < 20); g.hitBall(f, Infinity); run(g, 2); assert.ok(t.d > f.d - 12);
});
test('descanso: las obreras traen comida una vez y se pierde si empiezas antes', () => {
  const g = game(0), F = globalThis.EOA.FORAGE, f0 = g.food, all = F.n * F.food(0); assert.equal(g.foraging(), all);
  run(g, F.trip + 0.1); assert.equal(g.food, f0 + F.food(0)); run(g, 60); assert.equal(g.food, f0 + all); assert.equal(g.foraging(), 0);
  g.startWave(); assert.equal(g.foraging(), 0); g.queue = []; g.enemies = []; g.update(1 / 60); assert.ok(!g.active); const f = g.food, w = g.foraging(); assert.ok(w > 0);
  run(g, F.trip + 0.1); g.startWave(); g.queue = [{ t: 1e9 }]; run(g, 20); assert.equal(g.food, f + w / F.n);
});
test('bombardero: avisa, escalda a las de al lado y su ácido hiere a los suyos', () => {
  const g = game(0), S = ENEMIES.bombardero; g.active = true; g.queue = [{ t: 1e9 }]; g.updateTower = (t, dt) => { if (t.off > 0) t.off -= dt; };
  const e = g.spawn('bombardero', 0, 0.45); let a = null;
  for (let y = 0; y < 12 && !a; y++) for (let x = 0; x < 19 && !a; x++) if (Math.hypot((x + 0.5) * 24 - e.x, (y + 0.5) * 24 - e.y) < S.spray.r - 8 && g.canPlace(x, y, 'obrera') && g.canPlace(x + 1, y, 'obrera')) { g.place('obrera', x, y); g.place('obrera', x + 1, y); a = g.towers.slice(); }
  assert.ok(a); e.sprayCd = 0; g.update(1 / 60); const d = e.d; assert.ok(e.wind > 0); run(g, S.spray.wind / 2); assert.equal(e.d, d); assert.ok(a.every((t) => !(t.off > 0)));
  run(g, S.spray.wind / 2 + 0.05); assert.ok(a.every((t) => t.off > 0)); run(g, S.spray.t); assert.ok(a.every((t) => !(t.off > 0)));
  e.sprayCd = 0; g.update(1 / 60); assert.ok(e.wind > 0); e.stun = 0.2; g.update(1 / 60); assert.equal(e.wind, 0); // aturdirlo lo interrumpe
  const o = g.spawn('caracol', 0, e.d / e.path.len), far = g.spawn('caracol', 0, 0.1); g.kill(e, null); assert.ok(o.hp < o.maxHp); assert.equal(far.hp, far.maxHp);
});
test('hormiguero: las entradas se abren por oleadas y el enjambre vuelve antes', () => {
  const i = MAPS.findIndex((m) => m.id === 'hormiguero'), m = MAPS[i], g = game(i); assert.equal(g.openPaths().length, 1);
  for (let w = 1; w <= m.waves; w++) for (const q of makeWave(m, w)) assert.ok(m.abre[q.path] <= w, `oleada ${w}`);
  assert.equal(new Set(makeWave(m, 20).map((q) => q.path)).size, 4);
  g.wave = m.abre[1] - 1; g.active = true; g.finishWave(); assert.ok(g.events.some((e) => e.t === 'excava' && e.i === 1));
  g.startWave(); assert.ok(g.events.some((e) => e.t === 'abre' && e.i === 1)); assert.equal(g.openPaths().length, 2);
  g.spawn('termita', 0); g.cast('enjambre'); assert.equal(g.power.enjambre, globalThis.EOA.POWERS.enjambre.cd * m.reina); assert.ok(g.swarm.every((a) => g.openPaths().includes(a.path)));
});
