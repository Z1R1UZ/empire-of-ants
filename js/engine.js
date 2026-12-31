/* Reglas del juego. No toca el DOM: comunica lo que ocurre mediante game.events. */
(function (root) {
  'use strict';
  const EOA = (root.EOA = root.EOA || {});
  const T = EOA.TILE;

  EOA.rng = function (seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  const center = (c) => (c + 0.5) * T;

  function makePath(tiles) {
    const pts = tiles.map(([x, y]) => ({ x: center(x), y: center(y) }));
    const segs = [];
    let len = 0;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], l = Math.hypot(b.x - a.x, b.y - a.y);
      segs.push({ a, l, s: len, dx: (b.x - a.x) / l, dy: (b.y - a.y) / l });
      len += l;
    }
    return { pts, segs, len };
  }
  function posAt(path, d) {
    const q = path.segs; let a = 0, b = q.length - 1;
    while (a < b) { const m = (a + b + 1) >> 1; if (d >= q[m].s) a = m; else b = m - 1; }
    const s = q[a];
    const k = Math.min(d - s.s, s.l);
    return { x: s.a.x + s.dx * k, y: s.a.y + s.dy * k, dx: s.dx, dy: s.dy };
  }
  EOA.makePath = makePath; EOA.posAt = posAt;
  /* Distancia de un punto a una curva */
  const near = (path, x, y) => { let m = 1e18; for (const s of path.segs) { const k = Math.max(0, Math.min(s.l, (x - s.a.x) * s.dx + (y - s.a.y) * s.dy)), u = x - s.a.x - s.dx * k, v = y - s.a.y - s.dy * k; m = Math.min(m, u * u + v * v); } return Math.sqrt(m); };
  EOA.WAY = 0.55; EOA.GAP = 0.5; // media anchura de sendero y grieta, en casillas

  /* Casillas donde no se puede construir: sendero, grietas, agua, nido y obstáculos. */
  EOA.buildGrid = function (map) {
    const g = Array.from({ length: EOA.ROWS }, () => Array(EOA.COLS).fill(''));
    const mark = (x, y, v) => { if (g[y] && g[y][x] !== undefined) g[y][x] = v; };
    const strip = (pts, w, v) => { const p = makePath(pts); for (let y = 0; y < EOA.ROWS; y++) for (let x = 0; x < EOA.COLS; x++) if (near(p, center(x), center(y)) < w * T) mark(x, y, v); };
    if (map.river) strip(map.river.pts, map.river.w / T + 0.12, 'agua');
    for (const p of map.grietas) strip(p, EOA.GAP + 0.32, 'grieta');
    for (const o of map.obstacles) mark(o[1], o[2], 'obstaculo');
    for (const p of map.paths) strip(p, EOA.WAY + 0.32, 'camino');
    for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) mark(map.nest[0] + x, map.nest[1] + y, 'nido');
    return g;
  };

  /* Senderos abiertos en una oleada: los demás siguen tapiados */
  EOA.openAt = (map, w) => map.paths.map((_, i) => i).filter((i) => !map.abre || map.abre[i] <= Math.max(1, w));

  /* Oleadas deterministas: misma partida, mismos enemigos. */
  EOA.makeWave = function (map, w) {
    const rnd = EOA.rng(map.seed * 1000 + w * 77);
    const E = EOA.ENEMIES, out = [];
    let budget = map.budget * Math.pow(map.growth, Math.min(w, map.waves) - 1);
    if (w > map.waves) budget *= 1 + 0.09 * (w - map.waves);
    const known = Object.keys(map.intro).filter((k) => map.intro[k] <= w);
    const fresh = known.filter((k) => map.intro[k] === w);
    const picks = fresh.slice();
    const pool = known.filter((k) => !fresh.includes(k) && E[k].threat <= budget * 0.6);
    const want = Math.min(known.length, w < 3 ? 1 : w < 8 ? 2 : 3);
    while (picks.length < want && pool.length) {
      // Los tipos más recientes salen con mayor frecuencia
      const i = Math.floor(Math.pow(rnd(), 0.7) * pool.length);
      picks.push(pool.splice(i, 1)[0]);
    }
    let boss = map.bosses[w];
    if (!boss && w > map.waves && (w - map.waves) % 4 === 0) {
      const all = Object.values(map.bosses); boss = all[Math.floor(rnd() * all.length)];
    }
    if (boss) budget *= 0.6;
    let k = 0;
    const open = EOA.openAt(map, w), paths = open.length;
    picks.forEach((type, i) => {
      const share = budget / picks.length;
      const n = Math.max(1, Math.min(36, Math.round(share / E[type].threat)));
      const gap = E[type].gap * (1 - Math.min(0.45, w * 0.018));
      const start = i * (2.5 + rnd() * 2.5);
      for (let j = 0; j < n; j++) out.push({ t: start + j * gap, type, path: open[k++ % paths] });
    });
    if (boss) out.push({ t: 5, type: boss, path: open[Math.floor(rnd() * paths)] });
    return out.sort((a, b) => a.t - b.t);
  };

  class Game {
    constructor(mapIndex, opts = {}) {
      this.mapIndex = mapIndex;
      this.map = EOA.MAPS[mapIndex];
      this.rnd = opts.rnd || Math.random;
      this.paths = this.map.paths.map(makePath);
      this.tunnels = (this.map.tuneles || []).map((q) => { const path = this.paths[0], at = ([x, y]) => { let b = 0, m = 1e9; for (let d = 0; d < path.len; d += 2) { const p = posAt(path, d), l = Math.hypot(p.x - center(x), p.y - center(y)); if (l < m) { m = l; b = d; } } return b; }; return { path, a: at(q[0]), b: at(q[1]) }; });
      this.air = this.map.paths.map((p) => makePath([p[0], this.map.nest]));
      this.grid = EOA.buildGrid(this.map);
      this.nest = { x: center(this.map.nest[0]), y: center(this.map.nest[1]) };
      this.food = this.map.food; this.luz = this.map.luz ? { on: false, warned: false, k: this.map.luz.every * 0.6 } : null;
      this.lives = this.maxLives = this.map.lives;
      this.wave = 0; this.time = 0; this.kills = 0;
      this.queue = []; this.waveClock = 0; this.active = false;
      this.enemies = []; this.towers = []; this.shots = []; this.swarm = [];
      this.props = this.map.obstacles.map(([type, tx, ty], i) => ({ i, type, def: EOA.PROPS[type], tx, ty, x: center(tx), y: center(ty), ready: true, hit: this.nearest(center(tx), center(ty)) }));
      this.rocks = []; this.zones = []; this.blasts = []; this.forage = { t: 0, got: 0, n: EOA.FORAGE.food(0) };
      this.power = { enjambre: 0, rocio: 0, feromonas: 0 };
      this.rage = 0; this.over = null; this.endless = false;
      this.events = []; this.seen = {}; this.nextId = 1;
    }
    /* Senderos por los que ya pueden entrar invasores */
    openPaths() { return EOA.openAt(this.map, this.wave).map((i) => this.paths[i]); }
    /* Avisa de las entradas que se abren en la oleada w */
    gates(t, w) { (this.map.abre || []).forEach((n, i) => { if (n === w && w > 1) { const p = posAt(this.paths[i], 40); this.emit(t, { x: p.x, y: p.y, i }); } }); }
    emit(t, data) { this.events.push(Object.assign({ t }, data)); }

    /* ¿Está cubierto ese punto del sendero? */
    under(path, d) { return this.tunnels.some((q) => q.path === path && d > q.a && d < q.b); }
    /* Punto del sendero al descubierto más cercano */
    nearest(x, y) {
      let b = null, m = 1e9;
      for (const path of this.paths) for (let d = 24; d < path.len - 40; d += 4) { if (this.under(path, d)) continue; const p = posAt(path, d), q = Math.hypot(p.x - x, p.y - y); if (q < m) { m = q; b = { path, d, x: p.x, y: p.y }; } }
      return b;
    }

    /* ---------- construcción ---------- */
    towerAt(x, y) { return this.towers.find((t) => t.tx === x && t.ty === y) || null; }
    isFree(x, y) { return !!this.grid[y] && this.grid[y][x] === '' && !this.towerAt(x, y); }
    /* ¿Llega el arma al sendero desde esa casilla? La pastora no ataca: vale cualquier sitio */
    reaches(type, x, y, range) {
      const d = EOA.TOWERS[type]; if (!d.rate) return true;
      const open = this.paths.map((p) => ({ segs: p.segs.filter((q) => !this.under(p, q.s + q.l / 2)) })); // solo cuenta lo que queda al descubierto
      if (!this.pathDist) this.pathDist = this.grid.map((row, ty) => row.map((_, tx) => { return Math.min(...open.map((p) => near(p, center(tx), center(ty)))); }));
      return this.pathDist[y][x] <= (range || d.range) - 6;
    }
    canPlace(x, y, type, range) { return this.isFree(x, y) && (!type || this.reaches(type, x, y, range)); }
    /* Al mudarse cuenta el alcance de su nivel, sin refuerzos de vecinas */
    canGo(t, x, y) { return this.canPlace(x, y, t.type, this.stats(t).range); }
    atMax(type) { const m = EOA.TOWERS[type].max; return !!m && this.towers.filter((t) => t.type === type).length >= m; }
    place(type, x, y) {
      const def = EOA.TOWERS[type];
      if (this.over || !this.canPlace(x, y, type) || this.food < def.cost || this.atMax(type)) return null;
      const t = { id: this.nextId++, type, def, tx: x, ty: y, x: center(x), y: center(y), level: 1, spec: -1, cd: 0.2, spent: def.cost, mode: 'primero', off: 0, face: 1, anim: 0, kills: 0 };
      this.food -= def.cost; this.towers.push(t); this.recalc();
      this.emit('build', { x: t.x, y: t.y });
      return t;
    }
    /* Mudanza gratuita, solo entre oleadas */
    canMove(t) { return !this.over && !this.active && this.towers.includes(t); }
    relocate(t, x, y) {
      if (!this.canMove(t) || !this.canGo(t, x, y)) return false;
      this.emit('sell', { x: t.x, y: t.y });
      Object.assign(t, { tx: x, ty: y, x: center(x), y: center(y), aim: null, want: undefined, cd: 0.2 });
      this.recalc(); this.emit('build', { x: t.x, y: t.y });
      return true;
    }
    upgradeCost(t) { return t.level >= EOA.MAXLV ? 0 : Math.round((t.def.cost * EOA.UPGRADE.cost[t.level - 1]) / 5) * 5; }
    upgrade(t, spec) {
      const cost = this.upgradeCost(t);
      if (this.over || !cost || this.food < cost) return false;
      if (t.level === 3) { if (spec !== 0 && spec !== 1) return false; t.spec = spec; }
      this.food -= cost; t.spent += cost; t.level++;
      this.recalc(); this.emit('upgrade', { x: t.x, y: t.y, level: t.level });
      return true;
    }
    sellValue(t) { return Math.floor(t.spent * EOA.SELL); }
    sell(t) {
      const i = this.towers.indexOf(t);
      if (i < 0 || this.over) return;
      this.food += this.sellValue(t); this.towers.splice(i, 1); this.recalc();
      this.emit('sell', { x: t.x, y: t.y });
    }
    stats(t, level = t.level, spec = t.spec) {
      const d = t.def, U = EOA.UPGRADE, n = Math.min(level, 3) - 1;
      const s = {
        dmg: d.dmg * Math.pow(U.dmg, n), rate: d.rate * Math.pow(U.rate, n), range: d.range * Math.pow(U.range, n),
        splash: d.splash || 0, melee: d.melee || 0, pierce: !!d.pierce, air: !!d.air, slow: d.slow, stun: null, burn: null, corrode: false,
        volley: null, frenzy: 0, spread: 0, cloud: 0, echo: 0, brand: 0, line: 0, exec: 0, tithe: 0,
        poison: d.poison ? { dps: d.poison.dps * Math.pow(U.dmg, n), t: d.poison.t } : null,
        income: d.income ? d.income[n] : 0, heal: 0, aura: null,
      };
      const p = level > 3 ? d.specs[spec] : null;
      if (p) {
        if (p.dmg) s.dmg *= p.dmg;
        if (p.rate) s.rate *= p.rate;
        if (p.income) s.income = Math.round(s.income * p.income);
        if (p.splash) s.splash = s.splash ? s.splash * p.splash : p.splash;
        if (p.poison) s.poison.dps *= p.poison;
        for (const k of ['melee', 'slow', 'stun', 'burn', 'corrode', 'heal', 'aura']) if (p[k]) s[k] = p[k];
        const E = EOA.ELITE[level - 4];
        if (E) {
          s.dmg *= E.dmg; s.range *= E.range; s.income = Math.round(s.income * E.income);
          if (s.poison) s.poison.dps *= E.dmg;
          if (s.burn) s.burn = { dps: s.burn.dps * E.dmg, t: s.burn.t };
        }
        if (level > 5) for (const k in p.master) if (k !== 'name' && k !== 'desc') s[k] = typeof p.master[k] === 'object' ? { ...p.master[k] } : p.master[k];
      }
      return s;
    }
    recalc() {
      for (const t of this.towers) t.s = this.stats(t);
      const auras = this.towers.filter((t) => t.s.aura);
      for (const t of this.towers) {
        const best = { dmg: 1, rate: 1, range: 1 };
        for (const a of auras) {
          if (a === t || Math.max(Math.abs(a.tx - t.tx), Math.abs(a.ty - t.ty)) > 2) continue;
          for (const k in a.s.aura) best[k] = Math.max(best[k], a.s.aura[k]);
        }
        t.best = best; t.buffed = best.dmg * best.rate * best.range > 1;
        t.s.dmg *= best.dmg; t.s.rate *= best.rate; t.s.range *= best.range;
        if (t.s.poison) t.s.poison.dps *= best.dmg;
      }
    }

    /* ---------- oleadas ---------- */
    canStart() { return !this.over && !this.queue.length && (this.endless || this.wave < this.map.waves); }
    startWave() {
      if (!this.canStart()) return false;
      if (this.active) { // llamada anticipada
        const bonus = 10 + this.wave * 2; this.food += bonus; this.emit('early', { n: bonus });
        this.finishWave();
      }
      this.forage = null; this.wave++; this.active = true; for (const p of this.props) p.ready = true; this.waveClock = 0;
      this.queue = EOA.makeWave(this.map, this.wave);
      this.gates('abre', this.wave);
      this.emit('wave', { n: this.wave, boss: this.queue.some((q) => EOA.ENEMIES[q.type].boss) });
      return true;
    }
    finishWave() {
      let n = 17 + this.wave * 3;
      for (const t of this.towers) {
        if (t.s.income) { n += t.s.income; this.emit('gold', { x: t.x, y: t.y - 10, n: t.s.income }); }
        if (t.s.heal && this.lives < this.maxLives) this.lives += t.s.heal;
      }
      this.lives = Math.min(this.lives, this.maxLives);
      this.food += n; this.active = false; this.forage = { t: 0, got: 0, n: EOA.FORAGE.food(this.wave) };
      this.emit('clear', { n }); this.gates('excava', this.wave + 1);
    }
    /* Descanso: cada obrera que vuelve cargada deja su comida; si empieza la oleada, las que falten se vuelven sin nada */
    updateForage(dt) {
      const F = this.forage, S = EOA.FORAGE; if (F.got >= S.n) return; F.t += dt;
      while (F.got < S.n && F.t >= S.trip + F.got * S.every) { F.got++; this.food += F.n; this.emit('forraje', { n: F.n }); }
    }
    foraging() { return this.forage ? (EOA.FORAGE.n - this.forage.got) * this.forage.n : 0; }
    hpScale() {
      const m = this.map; let k = m.hp * (1 + m.hpGrow * (this.wave - 1));
      if (this.wave > m.waves) k *= Math.pow(1.1, this.wave - m.waves);
      return k;
    }
    spawn(type, pathIndex, frac = 0, scale = this.hpScale() * ((EOA.ENEMIES[type].boss && this.map.bossHp) || 1)) {
      const def = EOA.ENEMIES[type], path = (def.fly ? this.air : this.paths)[pathIndex];
      const e = {
        id: this.nextId++, type, def, pathIndex, path, d: frac * path.len, scale, hp: def.hp * scale, maxHp: def.hp * scale, armor: def.armor || 0,
        off: def.boss ? 0 : (this.rnd() - 0.5) * 9, face: 1, slowT: 0, slowF: 1, stun: 0, poison: null, burn: null, vuln: 1,
        leapCd: def.leap ? def.leap.cd * (0.5 + this.rnd()) : 0, leap: 0, grabCd: def.grab ? 1.5 : 0, sprayCd: def.spray ? 2 : 0, wind: 0, disCd: def.disable ? def.disable.cd * 0.6 : 0, flash: 0, alive: true, t: this.rnd() * 10,
      };
      if (def.ball) e.ball = { hp: def.ball.hp * scale, max: def.ball.hp * scale, x: 0, y: 0 };
      if (def.giant) Object.assign(e, { hidden: true, st: 'lejos', k: 1.5, got: 0 });
      this.move(e, 0); this.enemies.push(e);
      if (!this.seen[type]) { this.seen[type] = true; this.emit('new', { type }); }
      return e;
    }
    move(e, dist) {
      e.d += dist;
      const p = posAt(e.path, e.d);
      e.x = p.x - p.dy * e.off; e.y = p.y + p.dx * e.off;
      e.safe = !e.def.giant && !e.def.decoy && this.under(e.path, e.d);
      if (e.ball) { const q = posAt(e.path, Math.min(e.path.len, e.d + e.def.ball.gap)); e.ball.x = q.x - q.dy * e.off; e.ball.y = q.y + q.dx * e.off; }
      if (Math.abs(p.dx) > 0.2) e.face = p.dx > 0 ? 1 : -1;
    }

    /* ---------- combate ---------- */
    hurt(e, amount, o = {}) {
      if (!e.alive) return;
      if (!o.pierce && e.armor) amount = Math.max(amount * 0.25, amount - e.armor);
      e.hp -= amount * e.vuln; if (e.def.giant) e.got += amount * e.vuln;
      if (!o.dot) e.flash = 0.08;
      if (e.def.stealth) e.shown = e.def.stealth.t;
      if (e.grip && e.hp > 0 && (e.grip.got += amount * e.vuln) >= e.def.grab.free * e.maxHp) this.release(e, true);
      if (e.hp <= 0) this.kill(e, o.src);
    }
    kill(e, src) {
      if (e.grip) this.release(e, true);
      if (e.ball) this.hitBall(e, Infinity);
      e.alive = false; this.kills++; if (src) src.kills++;
      this.food += e.def.reward;
      this.emit('die', { x: e.x, y: e.y, type: e.type, n: e.def.reward, boss: !!e.def.boss });
      for (const t of this.towers) if (t.s.tithe) this.food += t.s.tithe;
      const q = e.poison;
      if (q && q.src && q.src.s.spread) for (const o of this.enemies) if (o.alive && !o.safe && Math.hypot(o.x - e.x, o.y - e.y) < q.src.s.spread) {
        if (!o.poison || o.poison.dps < q.dps) o.poison = { dps: q.dps, t: 3, src: q.src };
        this.emit('jump', { x: e.x, y: e.y, tx: o.x, ty: o.y });
      }
      if (e.def.burst) {
        const B = e.def.burst; this.emit('estalla', { x: e.x, y: e.y, r: B.r });
        for (const o of this.enemies.slice()) if (o !== e && o.alive && !o.hidden && !o.safe && !o.def.fly && Math.hypot(o.x - e.x, o.y - e.y) < B.r) this.hurt(o, B.dmg * e.scale * (o.def.boss ? 0.5 : 1), { pierce: true, src });
      }
      if (e.def.hatch) {
        const b = this.spawn(e.def.hatch, e.pathIndex, 0, e.scale);
        // La mariposa vuela directa al nido desde donde cayó la oruga
        b.path = this.lineTo(e); b.d = 0; b.off = 0; this.move(b, 0);
      }
    }
    lineTo(e) {
      const l = Math.max(1, Math.hypot(this.nest.x - e.x, this.nest.y - e.y));
      const a = { x: e.x, y: e.y };
      return { pts: [a, this.nest], len: l, segs: [{ a, l, s: 0, dx: (this.nest.x - e.x) / l, dy: (this.nest.y - e.y) / l }] };
    }
    impact(e, s, src) {
      if (e.hidden || (e.safe && !s.deep)) return; // ni el gigante escondido ni quien va por un túnel reciben golpes
      const strong = e.def.boss ? 0.35 : 1;
      if (s.corrode) { e.armor = 0; e.vuln = 1.3; }
      if (s.slow && !e.def.noSlow) {
        const f = e.def.boss ? 1 - (1 - s.slow.f) * 0.5 : s.slow.f;
        if (e.slowT <= 0 || f <= e.slowF) { e.slowF = f; e.slowT = s.slow.t; }
      }
      if (s.stun && this.rnd() < s.stun.p) e.stun = Math.max(e.stun, s.stun.t * strong);
      if (s.poison && (!e.poison || e.poison.dps <= s.poison.dps)) e.poison = { dps: s.poison.dps, t: s.poison.t, src };
      if (s.burn) e.burn = { dps: s.burn.dps, t: s.burn.t, src };
      if (s.brand) e.vuln = Math.max(e.vuln, s.brand);
      this.hurt(e, s.dmg, { pierce: s.pierce, src });
      if (s.exec && e.alive && e.hp < e.maxHp * (e.def.boss ? s.exec / 4 : s.exec)) { this.emit('exec', { x: e.x, y: e.y }); this.kill(e, src); }
    }
    remaining(e) { return e.path.len - e.d; }
    /* Pelotero: su bola recibe los disparos dirigidos a él o a quien camina justo detrás */
    guard(e) {
      if (e.def.fly || e.def.boss || e.hidden || e.def.decoy) return null; if (e.ball) return e;
      return this.enemies.find((q) => q.alive && q.ball && !q.safe && q.path === e.path && e.d <= q.d + 2 && q.d - e.d < q.def.ball.cover) || null;
    }
    hitBall(q, n) {
      q.ball.hp -= n; q.ball.flash = 0.08; if (q.ball.hp > 0) return;
      this.emit('bolarota', { x: q.ball.x, y: q.ball.y }); q.ball = null;
    }
    /* Mantis: camuflada salvo que la hieran, cargue con una hormiga o pase muy cerca de quien mira */
    camo(e) { return !!e.def.stealth && !(e.shown > 0) && !e.grip; }
    release(e, free) {
      const g = e.grip; e.grip = null; e.grabCd = e.def.grab.cd; if (g.t.held === e) { g.t.held = null; g.t.off = 0; }
      if (free) e.stun = Math.max(e.stun, 0.6);
      this.emit('libera', { x: e.x, y: e.y, tx: g.t.x, ty: g.t.y, free });
    }
    updateSpray(e, dt) { // devuelve true mientras apunta quieto
      const D = e.def.spray;
      if (e.wind > 0) {
        if ((e.wind -= dt) > 0) return true;
        e.sprayCd = D.cd; const a = e.aim, hit = this.towers.filter((t) => t.off <= 0 && Math.hypot(t.x - a.x, t.y - a.y) < D.spread);
        for (const t of hit) { t.off = D.t; t.burnt = this.time + D.t; } this.emit('rocia', { x: e.x, y: e.y, tx: a.x, ty: a.y }); return false;
      }
      if ((e.sprayCd -= dt) > 0 || e.safe) return false;
      const near = (t) => Math.hypot(t.x - e.x, t.y - e.y), t = this.towers.filter((t) => t.off <= 0 && near(t) < D.r).sort((a, b) => near(a) - near(b))[0];
      if (!t) { e.sprayCd = 0.4; return false; }
      e.wind = D.wind; e.aim = { x: t.x, y: t.y }; this.emit('carga', { x: e.x, y: e.y }); return true;
    }
    updateGrab(e, dt) { // devuelve true mientras está quieta con su presa
      const D = e.def.grab; if (e.shown > 0) e.shown -= dt;
      if (e.grip) {
        const g = e.grip; g.k -= dt; if (g.k <= 0 || !this.towers.includes(g.t)) { this.release(e, false); return false; }
        g.t.off = Math.max(g.t.off, 0.1); return true;
      }
      if ((e.grabCd -= dt) > 0 || e.safe) return false;
      const t = this.towers.filter((t) => t.off <= 0 && Math.hypot(t.x - e.x, t.y - e.y) < D.r).sort((a, b) => b.level - a.level || b.kills - a.kills)[0];
      if (!t) { e.grabCd = 0.4; return false; }
      e.grip = { t, k: D.t, got: 0 }; t.off = 0.1; t.held = e; this.emit('atrapa', { x: e.x, y: e.y, tx: t.x, ty: t.y }); return true;
    }
    targets(t) {
      const r2 = t.s.range * t.s.range, a = [];
      for (const e of this.enemies) {
        if (!e.alive || e.hidden || e.safe || (e.def.fly && !t.s.air) || e.x < 2 || e.x > EOA.W - 2 || e.y < 2 || e.y > EOA.H - 2) continue;
        const q = (e.x - t.x) ** 2 + (e.y - t.y) ** 2;
        if (q <= r2 && !(q > (e.def.stealth ? e.def.stealth.see ** 2 : 0) && this.camo(e))) { e._q = q; a.push(e); }
      }
      const by = {
        primero: (p, q) => this.remaining(p) - this.remaining(q), ultimo: (p, q) => this.remaining(q) - this.remaining(p),
        fuerte: (p, q) => q.hp - p.hp, cercano: (p, q) => p._q - q._q,
      }[t.mode];
      return a.sort(by).sort((p, q) => (q.def.decoy ? 1 : 0) - (p.def.decoy ? 1 : 0)); // el señuelo atrae a todas
    }
    updateTower(t, dt) {
      if (t.anim > 0) t.anim -= dt;
      if (t.off > 0) { t.off -= dt; return; }
      if (!t.s.rate) return;
      t.cd -= dt * (this.rage > 0 ? 1.6 : 1) * (1 + Math.min(t.s.frenzy, (t.heat || 0) * 0.06));
      if (t.cd > 0) return;
      const list = this.targets(t);
      if (!list.length) { t.cd = 0; t.heat = 0; return; }
      t.heat = (t.heat || 0) + 1;
      t.cd += 1 / t.s.rate; t.anim = 0.18;
      const e = list[0];
      t.face = e.x >= t.x ? 1 : -1; t.aim = [e.x, e.y];
      if (t.s.melee) {
        for (const q of list.slice(0, t.s.melee)) { this.emit('bite', { x: q.x, y: q.y }); this.impact(q, t.s, t); }
      } else {
        this.shots.push({ x: t.x + t.face * 6, y: t.y - 5, e, tx: e.x, ty: e.y, kind: t.def.shot, speed: t.def.speed, s: t.s, src: t });
        const V = t.s.volley;
        if (V && t.heat % V.n === 0) for (let i = 1; i <= V.k; i++) { const q = list[i % list.length]; this.shots.push({ x: t.x + (i - 2.5) * 5, y: t.y - 5, e: q, tx: q.x, ty: q.y, kind: t.def.shot, speed: t.def.speed, s: t.s, src: t }); }
        this.emit('shot', { kind: t.def.shot });
      }
    }
    updateShot(p, dt) {
      const G = p.e.alive && this.guard(p.e);
      if (G) { p.tx = G.ball.x; p.ty = G.ball.y; } else if (p.e.alive) { p.tx = p.e.x; p.ty = p.e.y - (p.e.def.fly ? 8 : 0); }
      const dx = p.tx - p.x, dy = p.ty - p.y, l = Math.hypot(dx, dy), step = p.speed * dt;
      p.ang = Math.atan2(dy, dx);
      if (l > step) { p.x += (dx / l) * step; p.y += (dy / l) * step; return; }
      p.done = true;
      this.emit('hit', { x: p.tx, y: p.ty, kind: p.kind, r: p.s.splash });
      if (G) { // la bola se lo queda todo; la explosión solo alcanza a quien no cubre
        this.hitBall(G, p.s.dmg + (p.s.poison ? p.s.poison.dps : 0) + (p.s.burn ? p.s.burn.dps : 0));
        if (p.s.splash) for (const e of this.enemies.slice()) if (e.alive && e !== p.e && (p.s.air || !e.def.fly) && Math.hypot(e.x - p.tx, e.y - p.ty) <= p.s.splash && !this.guard(e)) this.impact(e, p.s, p.src);
        return;
      }
      if (p.s.cloud) { this.zones = this.zones.filter((z) => z.src !== p.src); this.zones.push({ fx: 'nube', x: p.tx, y: p.ty, r: 32, t: p.s.cloud, T: p.s.cloud, tick: 0.2, dps: p.s.poison.dps, src: p.src }); }
      if (p.s.echo) this.blasts.push({ x: p.tx, y: p.ty, t: 0.4, s: { ...p.s, dmg: p.s.dmg * p.s.echo, echo: 0 }, src: p.src });
      if (p.s.line) {
        const lx = p.tx - p.src.x, ly = p.ty - p.src.y, n = Math.hypot(lx, ly) || 1, ux = lx / n, uy = ly / n, s = { ...p.s, dmg: p.s.dmg * 0.6 };
        this.emit('line', { x: p.tx, y: p.ty, tx: p.tx + ux * p.s.line, ty: p.ty + uy * p.s.line });
        for (const e of this.enemies.slice()) { if (!e.alive || e.hidden || e === p.e) continue; const k = (e.x - p.tx) * ux + (e.y - p.ty) * uy, w = Math.abs((e.x - p.tx) * uy - (e.y - p.ty) * ux); if (k > 0 && k < p.s.line && w < (e.def.boss ? 18 : 10)) this.impact(e, s, p.src); }
      }
      if (p.s.splash) {
        const gy = p.ty + (p.e.def.fly ? 8 : 0);
        for (const e of this.enemies.slice())
          if (e.alive && (p.s.air || !e.def.fly) && Math.hypot(e.x - p.tx, e.y - gy) <= p.s.splash + (e.def.boss ? 8 : 0)) this.impact(e, p.s, p.src);
      } else if (p.e.alive) this.impact(p.e, p.s, p.src);
    }
    updateEnemy(e, dt) {
      const D = e.def;
      e.t += dt; if (e.flash > 0) e.flash -= dt;
      if (D.regen && e.hp < e.maxHp && !e.poison) e.hp = Math.min(e.maxHp, e.hp + D.regen * e.scale * dt);
      for (const k of ['poison', 'burn']) {
        const q = e[k]; if (!q) continue;
        q.t -= dt; this.hurt(e, q.dps * dt, { pierce: true, dot: true, src: q.src });
        if (!e.alive) return;
        if (q.t <= 0) e[k] = null;
      }
      if (D.burrow && e.safe) e.hp = Math.min(e.maxHp, e.hp + D.burrow * e.scale * dt);
      if (e.slowT > 0) e.slowT -= dt;
      if (e.stun > 0) { if (e.grip) this.release(e, true); if (e.wind > 0) { e.wind = 0; e.sprayCd = e.def.spray.cd; } e.stun -= dt; return; }
      if (D.giant) { this.updateGiant(e, dt); return; }
      if (D.decoy) { if ((e.life = (e.life === undefined ? D.decoy : e.life) - dt) <= 0) { e.alive = false; this.emit('crumble', { x: e.x, y: e.y }); } return; }
      if (D.grab && this.updateGrab(e, dt)) return;
      if (D.spray && this.updateSpray(e, dt)) return;
      if (D.disable) {
        e.disCd -= dt;
        if (e.disCd <= 0) {
          const near = this.towers.filter((t) => t.off <= 0 && Math.hypot(t.x - e.x, t.y - e.y) < D.disable.r)
            .sort((a, b) => Math.hypot(a.x - e.x, a.y - e.y) - Math.hypot(b.x - e.x, b.y - e.y)).slice(0, D.disable.n);
          e.disCd = near.length ? D.disable.cd : 0.5;
          for (const t of near) { t.off = D.disable.t; this.emit('disable', { x: e.x, y: e.y, tx: t.x, ty: t.y, web: e.type === 'arana' }); }
        }
      }
      if (!e.def.boss && !e.safe && !(e.leap > 0) && this.zones.some((z) => (z.fx === 'migas' || (z.fx === 'rama' && !D.fly)) && Math.hypot(e.x - z.x, e.y - z.y) < z.r)) { e.held = 0.15; return; }
      if (e.held > 0) e.held -= dt;
      let v = D.speed * (e.slowT > 0 ? e.slowF : 1) * (D.ball && !e.ball ? D.ball.rush : 1);
      if (this.luz && this.luz.on) { // sorprendidos: quietos un momento y luego a la carrera
        const M = this.map.luz; if (!D.bold && this.luz.t < M.still) { if (!(e.leap > 0)) { e.held = 0.15; return; } } else v *= M.run;
      }
      if (D.leap) {
        if (e.leap > 0) { e.leap -= dt; v += D.leap.dist / D.leap.t; }
        else if ((e.leapCd -= dt) <= 0) { e.leap = D.leap.t; e.leapCd = D.leap.cd; }
      }
      const G = !D.ball && !(e.leap > 0) && this.guard(e); // en fila tras la bola: no adelantan a quien los cubre
      if (G && e.d + v * dt > G.d - 12) v = Math.max(0, Math.min(v, (G.d - 12 - e.d) / dt));
      this.move(e, v * dt);
      if (e.d >= e.path.len - 14) {
        e.alive = false; this.lives = Math.max(0, this.lives - D.dmg);
        this.emit('leak', { n: D.dmg });
      }
    }

    updateLuz(dt) {
      const L = this.luz, M = this.map.luz;
      if (L.on) { if ((L.t += dt) >= M.still + M.runT) { L.on = false; L.warned = false; L.k = M.every; this.emit('luz', { on: false }); } return; }
      if (!this.active) { L.warned = false; L.k = Math.max(L.k, M.warn + 3); return; }
      L.k -= dt; if (!L.warned && L.k <= M.warn) { L.warned = true; this.emit('parpadeo'); }
      if (L.k <= 0) { L.on = true; L.t = 0; this.emit('luz', { on: true }); }
    }

    /* Gigantes: se esconden, avisan dónde van a golpear y quedan expuestos un momento. Cada golpe cae más cerca del nido */
    updateGiant(e, dt) {
      const D = e.def, S = D.giant, end = e.path.len - 14, slow = e.slowT > 0 ? e.slowF : 1;
      const fast = e.angry ? D.enrage : 1, away = (back) => { e.hidden = true; e.st = 'lejos'; e.k = S.hide / (e.angry ? D.enrage : 1); e.d = Math.max(0, e.d - back * S.step * e.path.len); };
      const clear = () => { for (const q of this.tunnels) if (q.path === e.path && e.d > q.a - 14 && e.d < q.b + 14) e.d = q.b + 14; }; // golpea donde no hay techo
      if (e.hidden) {
        if ((e.k -= dt) > 0) return;
        if (e.st === 'lejos') { e.d = Math.min(end, e.d + S.step * e.path.len); clear(); this.move(e, 0); e.st = 'avisa'; e.k = S.warn / fast; this.emit('acecha', { x: e.x, y: e.y, type: e.type, last: e.d >= end }); return; }
        e.st = 'asoma'; e.hidden = false; e.k = S.show; e.got = 0; this.emit('golpe', { x: e.x, y: e.y, type: e.type });
        const near = (t) => Math.hypot(t.x - e.x, t.y - e.y);
        for (const t of this.towers.filter((t) => t.off <= 0 && near(t) < D.disable.r).sort((a, b) => near(a) - near(b)).slice(0, D.disable.n)) { t.off = D.disable.t; this.emit('disable', { x: e.x, y: e.y, tx: t.x, ty: t.y }); }
        return;
      }
      e.k -= dt * slow;
      if (D.enrage && !e.angry && e.hp < e.maxHp / 2) { // deja la cola y vuelve a morder en el mismo sitio
        e.angry = true; const q = this.spawn('cola', e.pathIndex, e.d / e.path.len, e.scale); q.t = 0; q.off = 0; this.move(q, 0); this.emit('enrage', { x: e.x, y: e.y }); away(1); return;
      }
      if (S.creep && e.d < end) this.move(e, Math.min(S.creep * slow * dt, end - e.d));
      if (e.got >= S.flinch * e.maxHp) { this.emit('suelta', { x: e.x, y: e.y, type: e.type }); away(0.7); return; }
      if (e.k > 0) return;
      if (e.d >= end) { e.alive = false; this.lives = Math.max(0, this.lives - D.dmg); this.emit('leak', { n: D.dmg }); } else away(0);
    }

    /* ---------- entorno ---------- */
    touch(p) {
      if (this.over || !p.ready || !this.enemies.length) return false;
      const D = p.def, h = p.hit; p.ready = false;
      if (D.fx === 'rueda') this.rocks.push({ x: p.x, y: p.y, path: h.path, d: h.d, end: Math.max(0, h.d - D.dist), way: false, hits: new Set(), dmg: 45 + this.wave * 11, ang: 0 });
      else this.zones.push({ fx: D.fx, x: h.x, y: h.y, r: D.r, t: D.t, T: D.t, tick: 0 });
      this.emit('touch', { x: p.x, y: p.y, hx: h.x, hy: h.y, fx: D.fx, r: D.r });
      return true;
    }
    updateRock(k, dt) {
      const step = 95 * dt; k.ang += step;
      if (!k.way) {
        const p = posAt(k.path, k.d), dx = p.x - k.x, dy = p.y - k.y, l = Math.hypot(dx, dy);
        if (l > step) { k.x += (dx / l) * step; k.y += (dy / l) * step; k.dx = dx / l; k.dy = dy / l; return; }
        k.way = true;
      }
      k.d -= step; const p = posAt(k.path, Math.max(0, k.d)); k.x = p.x; k.y = p.y; k.dx = -p.dx; k.dy = -p.dy;
      for (const e of this.enemies.slice()) if (e.alive && !e.hidden && !e.def.fly && !k.hits.has(e) && Math.hypot(e.x - k.x, e.y - k.y) < EOA.PROPS.piedra.r + (e.def.boss ? 10 : 0)) {
        if (e.ball) this.hitBall(e, Infinity);
        k.hits.add(e); this.emit('bite', { x: e.x, y: e.y }); this.impact(e, { dmg: k.dmg, pierce: true, deep: true, stun: { p: 1, t: 0.8 } });
      }
      if (k.d <= k.end) { k.done = true; this.emit('crumble', { x: k.x, y: k.y }); }
    }
    updateZone(z, dt) {
      z.t -= dt; z.tick -= dt; if (z.tick > 0) return; z.tick = 0.4;
      for (const e of this.enemies) if (e.alive && !e.hidden && !e.safe && Math.hypot(e.x - z.x, e.y - z.y) < z.r + (e.def.boss ? 8 : 0)) {
        if (z.fx === 'esporas' || z.fx === 'nube') { const dps = z.dps || 9 + this.wave * 2.2; if (!e.poison || e.poison.dps <= dps) e.poison = { dps, t: 3, src: z.src || null }; }
        else if (z.fx === 'jugo' && !e.def.fly && !e.def.noSlow) { const f = e.def.boss ? 0.75 : 0.5; if (e.slowT <= 0 || f <= e.slowF) { e.slowF = f; e.slowT = 0.8; } }
        else if (z.fx === 'rama' && e.def.boss && !e.def.fly) { z.t = 0; if (e.def.giant) e.stun = Math.max(e.stun, 1.5); }
      }
      if (z.fx === 'rama' && z.t <= 0) this.emit('crumble', { x: z.x, y: z.y, wood: true });
    }

    /* ---------- poderes ---------- */
    cast(name, x, y) {
      const P = EOA.POWERS[name];
      if (this.over || this.power[name] > 0) return false;
      if (name === 'enjambre') {
        if (!this.enemies.length) return false;
        const open = this.openPaths();
        for (let i = 0; i < 16; i++) {
          const path = open[i % open.length];
          this.swarm.push({ path, d: path.len - 10 + i * 5, off: (this.rnd() - 0.5) * 16, bites: 3, cd: 0, t: this.rnd() * 9, dmg: 14 + this.wave * 4 });
        }
      } else if (name === 'rocio') {
        for (const e of this.enemies.slice()) if (e.alive && Math.hypot(e.x - x, e.y - y) <= P.r) {
          this.impact(e, { dmg: 50 + this.wave * 12, pierce: true, slow: { f: 0.45, t: 3 } });
        }
        this.emit('drop', { x, y, r: P.r });
      } else this.rage = P.t;
      this.power[name] = P.cd * (name === 'enjambre' ? this.map.reina || 1 : 1); // junto a la reina, el enjambre vuelve antes this.emit('power', { name });
      return true;
    }
    updateSwarm(a, dt) {
      a.t += dt; a.cd -= dt;
      const p = posAt(a.path, Math.max(0, a.d));
      a.x = p.x - p.dy * a.off; a.y = p.y + p.dx * a.off; a.face = p.dx > 0 ? -1 : 1;
      const e = this.enemies.find((q) => q.alive && !q.hidden && !q.def.fly && Math.hypot(q.x - a.x, q.y - a.y) < (q.def.boss ? 20 : 12));
      if (e) {
        if (a.cd <= 0) { a.cd = 0.4; a.bites--; this.emit('bite', { x: e.x, y: e.y }); this.hurt(e, a.dmg, { pierce: true }); }
      } else a.d -= 62 * dt;
    }

    update(dt) {
      if (this.over) return;
      this.time += dt;
      for (const k in this.power) if (this.power[k] > 0) this.power[k] = Math.max(0, this.power[k] - dt);
      if (this.rage > 0) this.rage -= dt;
      if (this.active) {
        this.waveClock += dt;
        while (this.queue.length && this.queue[0].t <= this.waveClock) { const q = this.queue.shift(); this.spawn(q.type, q.path); }
      }
      if (this.forage) this.updateForage(dt);
      if (this.luz) this.updateLuz(dt);
      for (const k of this.rocks) this.updateRock(k, dt);
      for (const z of this.zones) this.updateZone(z, dt);
      this.rocks = this.rocks.filter((k) => !k.done); this.zones = this.zones.filter((z) => z.t > 0);
      for (const b of this.blasts) if ((b.t -= dt) <= 0) {
        this.emit('hit', { x: b.x, y: b.y, kind: 'fuego', r: b.s.splash });
        for (const e of this.enemies.slice()) if (e.alive && !e.def.fly && Math.hypot(e.x - b.x, e.y - b.y) <= b.s.splash + (e.def.boss ? 8 : 0)) this.impact(e, b.s, b.src);
      }
      this.blasts = this.blasts.filter((b) => b.t > 0);
      for (const e of this.enemies.slice()) if (e.alive) this.updateEnemy(e, dt);
      for (const t of this.towers) this.updateTower(t, dt);
      for (const p of this.shots) this.updateShot(p, dt);
      for (const a of this.swarm) this.updateSwarm(a, dt);
      this.enemies = this.enemies.filter((e) => e.alive);
      this.shots = this.shots.filter((p) => !p.done);
      this.swarm = this.swarm.filter((a) => a.bites > 0 && a.d > 0);
      if (this.lives <= 0) { this.over = 'lose'; this.emit('lose'); return; }
      if (this.active && !this.queue.length && !this.enemies.length) {
        this.finishWave();
        if (!this.endless && this.wave >= this.map.waves) { this.over = 'win'; this.emit('win', { stars: this.starCount() }); }
      }
    }
    starCount() { const r = this.lives / this.maxLives; return r >= 0.9 ? 3 : r >= 0.5 ? 2 : 1; }
    goEndless() { this.endless = true; this.over = null; }
  }
  EOA.Game = Game;
})(typeof globalThis !== 'undefined' ? globalThis : window);
