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
    let s = path.segs[0];
    for (const q of path.segs) if (d >= q.s) s = q;
    const k = Math.min(d - s.s, s.l);
    return { x: s.a.x + s.dx * k, y: s.a.y + s.dy * k, dx: s.dx, dy: s.dy };
  }
  EOA.makePath = makePath; EOA.posAt = posAt;

  /* Casillas donde no se puede construir: camino, agua, nido y obstáculos. */
  EOA.buildGrid = function (map) {
    const g = Array.from({ length: EOA.ROWS }, () => Array(EOA.COLS).fill(''));
    const mark = (x, y, v) => { if (g[y] && g[y][x] !== undefined) g[y][x] = v; };
    if (map.river) {
      const r = makePath(map.river.pts);
      for (let d = 0; d < r.len; d += 3) {
        const p = posAt(r, d);
        for (let y = 0; y < EOA.ROWS; y++) for (let x = 0; x < EOA.COLS; x++)
          if (Math.hypot(center(x) - p.x, center(y) - p.y) < map.river.w + 3) mark(x, y, 'agua');
      }
    }
    for (const o of map.obstacles) mark(o[1], o[2], 'obstaculo');
    for (const p of map.paths) for (let i = 1; i < p.length; i++) {
      let [x, y] = p[i - 1];
      const [bx, by] = p[i];
      mark(x, y, 'camino');
      while (x !== bx || y !== by) { x += Math.sign(bx - x); y += Math.sign(by - y); mark(x, y, 'camino'); }
    }
    for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) mark(map.nest[0] + x, map.nest[1] + y, 'nido');
    return g;
  };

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
    const paths = map.paths.length;
    picks.forEach((type, i) => {
      const share = budget / picks.length;
      const n = Math.max(1, Math.min(36, Math.round(share / E[type].threat)));
      const gap = E[type].gap * (1 - Math.min(0.45, w * 0.018));
      const start = i * (2.5 + rnd() * 2.5);
      for (let j = 0; j < n; j++) out.push({ t: start + j * gap, type, path: k++ % paths });
    });
    if (boss) out.push({ t: 5, type: boss, path: Math.floor(rnd() * paths) });
    return out.sort((a, b) => a.t - b.t);
  };

  class Game {
    constructor(mapIndex, opts = {}) {
      this.mapIndex = mapIndex;
      this.map = EOA.MAPS[mapIndex];
      this.rnd = opts.rnd || Math.random;
      this.paths = this.map.paths.map(makePath);
      this.air = this.map.paths.map((p) => makePath([p[0], this.map.nest]));
      this.grid = EOA.buildGrid(this.map);
      this.nest = { x: center(this.map.nest[0]), y: center(this.map.nest[1]) };
      this.food = this.map.food;
      this.lives = this.maxLives = this.map.lives;
      this.wave = 0; this.time = 0; this.kills = 0;
      this.queue = []; this.waveClock = 0; this.active = false;
      this.enemies = []; this.towers = []; this.shots = []; this.swarm = [];
      this.power = { enjambre: 0, rocio: 0, feromonas: 0 };
      this.rage = 0; this.over = null; this.endless = false;
      this.events = []; this.seen = {}; this.nextId = 1;
    }
    emit(t, data) { this.events.push(Object.assign({ t }, data)); }

    /* ---------- construcción ---------- */
    towerAt(x, y) { return this.towers.find((t) => t.tx === x && t.ty === y) || null; }
    isFree(x, y) { return !!this.grid[y] && this.grid[y][x] === '' && !this.towerAt(x, y); }
    /* ¿Llega el arma al sendero desde esa casilla? La pastora no ataca: vale cualquier sitio */
    reaches(type, x, y) {
      const d = EOA.TOWERS[type]; if (!d.rate) return true;
      if (!this.pathDist) this.pathDist = this.grid.map((row, ty) => row.map((_, tx) => { let m = 1e9; for (const p of this.paths) for (let s = 0; s <= p.len; s += 4) { const q = posAt(p, s); m = Math.min(m, Math.hypot(q.x - center(tx), q.y - center(ty))); } return m; }));
      return this.pathDist[y][x] <= d.range - 6;
    }
    canPlace(x, y, type) { return this.isFree(x, y) && (!type || this.reaches(type, x, y)); }
    atMax(type) { const m = EOA.TOWERS[type].max; return !!m && this.towers.filter((t) => t.type === type).length >= m; }
    place(type, x, y) {
      const def = EOA.TOWERS[type];
      if (this.over || !this.canPlace(x, y, type) || this.food < def.cost || this.atMax(type)) return null;
      const t = { id: this.nextId++, type, def, tx: x, ty: y, x: center(x), y: center(y), level: 1, spec: -1, cd: 0.2, spent: def.cost, mode: 'primero', off: 0, face: 1, anim: 0, kills: 0 };
      this.food -= def.cost; this.towers.push(t); this.recalc();
      this.emit('build', { x: t.x, y: t.y });
      return t;
    }
    upgradeCost(t) { return t.level > 3 ? 0 : Math.round((t.def.cost * EOA.UPGRADE.cost[t.level - 1]) / 5) * 5; }
    upgrade(t, spec) {
      const cost = this.upgradeCost(t);
      if (this.over || !cost || this.food < cost) return false;
      if (t.level === 3) { if (spec !== 0 && spec !== 1) return false; t.spec = spec; }
      this.food -= cost; t.spent += cost; t.level++;
      this.recalc(); this.emit('upgrade', { x: t.x, y: t.y });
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
        t.buffed = best.dmg * best.rate * best.range > 1;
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
      this.wave++; this.active = true; this.waveClock = 0;
      this.queue = EOA.makeWave(this.map, this.wave);
      this.emit('wave', { n: this.wave, boss: this.queue.some((q) => EOA.ENEMIES[q.type].boss) });
      return true;
    }
    finishWave() {
      let n = 20 + this.wave * 3;
      for (const t of this.towers) {
        if (t.s.income) { n += t.s.income; this.emit('gold', { x: t.x, y: t.y - 10, n: t.s.income }); }
        if (t.s.heal && this.lives < this.maxLives) this.lives += t.s.heal;
      }
      this.lives = Math.min(this.lives, this.maxLives);
      this.food += n; this.active = false;
      this.emit('clear', { n });
    }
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
        leapCd: def.leap ? def.leap.cd * (0.5 + this.rnd()) : 0, leap: 0, disCd: def.disable ? def.disable.cd * 0.6 : 0, flash: 0, alive: true, t: this.rnd() * 10,
      };
      this.move(e, 0); this.enemies.push(e);
      if (!this.seen[type]) { this.seen[type] = true; this.emit('new', { type }); }
      return e;
    }
    move(e, dist) {
      e.d += dist;
      const p = posAt(e.path, e.d);
      e.x = p.x - p.dy * e.off; e.y = p.y + p.dx * e.off;
      if (Math.abs(p.dx) > 0.2) e.face = p.dx > 0 ? 1 : -1;
    }

    /* ---------- combate ---------- */
    hurt(e, amount, o = {}) {
      if (!e.alive) return;
      if (!o.pierce && e.armor) amount = Math.max(amount * 0.25, amount - e.armor);
      e.hp -= amount * e.vuln;
      if (!o.dot) e.flash = 0.08;
      if (e.hp <= 0) this.kill(e, o.src);
    }
    kill(e, src) {
      e.alive = false; this.kills++; if (src) src.kills++;
      this.food += e.def.reward;
      this.emit('die', { x: e.x, y: e.y, type: e.type, n: e.def.reward, boss: !!e.def.boss });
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
      const strong = e.def.boss ? 0.35 : 1;
      if (s.corrode) { e.armor = 0; e.vuln = 1.3; }
      if (s.slow && !e.def.noSlow) {
        const f = e.def.boss ? 1 - (1 - s.slow.f) * 0.5 : s.slow.f;
        if (e.slowT <= 0 || f <= e.slowF) { e.slowF = f; e.slowT = s.slow.t; }
      }
      if (s.stun && this.rnd() < s.stun.p) e.stun = Math.max(e.stun, s.stun.t * strong);
      if (s.poison && (!e.poison || e.poison.dps <= s.poison.dps)) e.poison = { dps: s.poison.dps, t: s.poison.t, src };
      if (s.burn) e.burn = { dps: s.burn.dps, t: s.burn.t, src };
      this.hurt(e, s.dmg, { pierce: s.pierce, src });
    }
    remaining(e) { return e.path.len - e.d; }
    targets(t) {
      const r2 = t.s.range * t.s.range, a = [];
      for (const e of this.enemies) {
        if (!e.alive || (e.def.fly && !t.s.air) || e.x < 2 || e.x > EOA.W - 2 || e.y < 2 || e.y > EOA.H - 2) continue;
        const q = (e.x - t.x) ** 2 + (e.y - t.y) ** 2;
        if (q <= r2) { e._q = q; a.push(e); }
      }
      const by = {
        primero: (p, q) => this.remaining(p) - this.remaining(q), ultimo: (p, q) => this.remaining(q) - this.remaining(p),
        fuerte: (p, q) => q.hp - p.hp, cercano: (p, q) => p._q - q._q,
      }[t.mode];
      return a.sort(by);
    }
    updateTower(t, dt) {
      if (t.anim > 0) t.anim -= dt;
      if (t.off > 0) { t.off -= dt; return; }
      if (!t.s.rate) return;
      t.cd -= dt * (this.rage > 0 ? 1.6 : 1);
      if (t.cd > 0) return;
      const list = this.targets(t);
      if (!list.length) { t.cd = 0; return; }
      t.cd += 1 / t.s.rate; t.anim = 0.18;
      const e = list[0];
      t.face = e.x >= t.x ? 1 : -1; t.aim = [e.x, e.y];
      if (t.s.melee) {
        for (const q of list.slice(0, t.s.melee)) { this.emit('bite', { x: q.x, y: q.y }); this.impact(q, t.s, t); }
      } else {
        this.shots.push({ x: t.x + t.face * 6, y: t.y - 5, e, tx: e.x, ty: e.y, kind: t.def.shot, speed: t.def.speed, s: t.s, src: t });
        this.emit('shot', { kind: t.def.shot });
      }
    }
    updateShot(p, dt) {
      if (p.e.alive) { p.tx = p.e.x; p.ty = p.e.y - (p.e.def.fly ? 8 : 0); }
      const dx = p.tx - p.x, dy = p.ty - p.y, l = Math.hypot(dx, dy), step = p.speed * dt;
      p.ang = Math.atan2(dy, dx);
      if (l > step) { p.x += (dx / l) * step; p.y += (dy / l) * step; return; }
      p.done = true;
      this.emit('hit', { x: p.tx, y: p.ty, kind: p.kind, r: p.s.splash });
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
      if (e.slowT > 0) e.slowT -= dt;
      if (e.stun > 0) { e.stun -= dt; return; }
      if (D.disable) {
        e.disCd -= dt;
        if (e.disCd <= 0) {
          const near = this.towers.filter((t) => t.off <= 0 && Math.hypot(t.x - e.x, t.y - e.y) < D.disable.r)
            .sort((a, b) => Math.hypot(a.x - e.x, a.y - e.y) - Math.hypot(b.x - e.x, b.y - e.y)).slice(0, D.disable.n);
          e.disCd = near.length ? D.disable.cd : 0.5;
          for (const t of near) { t.off = D.disable.t; this.emit('disable', { x: e.x, y: e.y, tx: t.x, ty: t.y, web: e.type === 'arana' }); }
        }
      }
      let v = D.speed * (e.slowT > 0 ? e.slowF : 1);
      if (D.enrage && e.hp < e.maxHp / 2) { if (!e.angry) { e.angry = true; this.emit('enrage', { x: e.x, y: e.y }); } v *= D.enrage; }
      if (D.leap) {
        if (e.leap > 0) { e.leap -= dt; v += D.leap.dist / D.leap.t; }
        else if ((e.leapCd -= dt) <= 0) { e.leap = D.leap.t; e.leapCd = D.leap.cd; }
      }
      this.move(e, v * dt);
      if (e.d >= e.path.len - 14) {
        e.alive = false; this.lives = Math.max(0, this.lives - D.dmg);
        this.emit('leak', { n: D.dmg });
      }
    }

    /* ---------- poderes ---------- */
    cast(name, x, y) {
      const P = EOA.POWERS[name];
      if (this.over || this.power[name] > 0) return false;
      if (name === 'enjambre') {
        if (!this.enemies.length) return false;
        for (let i = 0; i < 16; i++) {
          const path = this.paths[i % this.paths.length];
          this.swarm.push({ path, d: path.len - 10 + i * 5, off: (this.rnd() - 0.5) * 16, bites: 3, cd: 0, t: this.rnd() * 9, dmg: 14 + this.wave * 4 });
        }
      } else if (name === 'rocio') {
        for (const e of this.enemies.slice()) if (e.alive && Math.hypot(e.x - x, e.y - y) <= P.r) {
          this.impact(e, { dmg: 50 + this.wave * 12, pierce: true, slow: { f: 0.45, t: 3 } });
        }
        this.emit('drop', { x, y, r: P.r });
      } else this.rage = P.t;
      this.power[name] = P.cd; this.emit('power', { name });
      return true;
    }
    updateSwarm(a, dt) {
      a.t += dt; a.cd -= dt;
      const p = posAt(a.path, Math.max(0, a.d));
      a.x = p.x - p.dy * a.off; a.y = p.y + p.dx * a.off; a.face = p.dx > 0 ? -1 : 1;
      const e = this.enemies.find((q) => q.alive && !q.def.fly && Math.hypot(q.x - a.x, q.y - a.y) < (q.def.boss ? 20 : 12));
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
