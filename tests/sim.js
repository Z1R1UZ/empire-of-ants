/* Partidas automáticas para medir la dificultad. Uso: node tests/sim.js [partidas] [novato|normal|experto|maestro|todos] [mapa]
   Un proceso por mapa permite correrlos en paralelo. */
'use strict';
require('../js/data.js'); require('../js/engine.js');
const { Game, MAPS, rng, TOWERS, TILE, posAt } = globalThis.EOA;

// Orden de construcción por estilo: el novato coloca al azar y repite; el experto economiza y usa poderes
const EOA_MAX = +process.env.NIVEL || globalThis.EOA.MAXLV;
const PLANS = {
  novato: ['obrera', 'soldado', 'obrera', 'acida', 'fuego', 'obrera', 'soldado', 'tejedora', 'bala'],
  normal: ['obrera', 'soldado', 'acida', 'tejedora', 'fuego', 'bala', 'acida', 'soldado', 'fuego', 'bala', 'acida', 'tejedora'],
  experto: ['obrera', 'soldado', 'acida', 'pastora', 'fuego', 'tejedora', 'pastora', 'bala', 'acida', 'fuego', 'bala', 'soldado', 'acida', 'fuego', 'bala', 'acida'],
};
PLANS.maestro = PLANS.experto; // mismas hormigas, pero concentra la comida en subir pocas hasta maestra
function cover(g, x, y, r, air) {
  let n = 0;
  for (const p of air ? g.paths.concat(g.air) : g.paths) for (let d = 0; d < p.len; d += 8) { if (g.under(p, d)) continue; const q = posAt(p, d); if (Math.hypot(q.x - x, q.y - y) < r) n++; }
  return n;
}
function play(mi, style, seed) {
  const rnd = rng(seed), g = new Game(mi, { rnd }), plan = PLANS[style]; let k = 0, idle = 0; const hist = [];
  const spend = () => {
    for (let guard = 0; guard < 30; guard++) {
      const type = plan[k % plan.length], up = g.towers.filter((t) => t.level < EOA_MAX && (t.s.rate || t.s.income)).sort((a, b) => (style === 'maestro' ? b.level - a.level || b.kills - a.kills : a.level - b.level))[0];
      const wantUp = up && (style === 'maestro' ? g.towers.length >= 7 && (up.level > 2 || rnd() < 0.7) : g.towers.length >= (style === 'novato' ? 6 : 4) && rnd() < (style === 'novato' ? 0.35 : 0.6));
      if (wantUp) { if (!g.upgrade(up, rnd() < 0.5 ? 0 : 1)) return; continue; }
      if (g.atMax(type)) { k++; continue; }
      if (g.food < TOWERS[type].cost) return;
      const opts = [];
      for (let y = 0; y < 12; y++) for (let x = 0; x < 20; x++) if (g.canPlace(x, y, type)) opts.push([x, y, cover(g, (x + 0.5) * TILE, (y + 0.5) * TILE, TOWERS[type].range, TOWERS[type].air)]);
      if (!opts.length) return;
      opts.sort((a, b) => b[2] - a[2]);
      const top = type === 'pastora' ? opts[opts.length - 1] : opts[Math.floor(rnd() * Math.min(opts.length, style === 'novato' ? 60 : style === 'normal' ? 14 : 5))];
      if (g.place(type, top[0], top[1])) k++; else return;
    }
  };
  while (!g.over && g.time < 6000) {
    if (!g.active) { hist.push(g.lives); if (!process.env.PRISA) while (g.foraging()) g.update(1 / 30); spend(); g.startWave(); } // PRISA=1: no espera a las obreras
    if (++idle % 60 === 0) {
      spend();
      if (style !== 'novato' && g.enemies.length > 5 || g.enemies.some((e) => e.def.boss)) {
        g.cast('enjambre'); g.cast('feromonas');
        const e = g.enemies.filter((q) => !q.hidden).sort((a, b) => g.remaining(a) - g.remaining(b))[0]; if (e) g.cast('rocio', e.x, e.y);
      }
    }
    if (style !== 'novato' && idle % 15 === 0) for (const p of g.props) if (p.ready && g.enemies.filter((e) => Math.hypot(e.x - p.hit.x, e.y - p.hit.y) < 40).length >= (style === 'normal' ? 4 : 2)) g.touch(p);
    g.update(1 / 30); g.events.length = 0;
  }
  return { top: g.towers.filter((t) => t.level > 4).length, m: g.towers.filter((t) => t.level > 5).length, win: g.over === 'win', wave: g.wave, lives: g.lives, time: g.time };
}
const N = +process.argv[2] || 20, styles = PLANS[process.argv[3]] ? [process.argv[3]] : Object.keys(PLANS);
MAPS.forEach((m, i) => (process.argv[4] && process.argv[4] !== m.id ? [] : styles).forEach((s) => {
  const r = Array.from({ length: N }, (_, j) => play(i, s, j + 1)), avg = (f) => (r.reduce((a, q) => a + f(q), 0) / N).toFixed(1);
  const fails = {}; r.filter((q) => !q.win).forEach((q) => { fails[q.wave] = (fails[q.wave] || 0) + 1; });
  console.log(`${m.id.padEnd(8)} ${s.padEnd(8)} gana ${String(Math.round((r.filter((q) => q.win).length / N) * 100)).padStart(3)}%  oleada ${avg((q) => q.wave)}/${m.waves}  vida ${avg((q) => q.lives)}  ${(avg((q) => q.time) / 60).toFixed(1)} min  nivel5+ ${avg((q) => q.top)} (maestras ${avg((q) => q.m)})  caídas ${JSON.stringify(fails)}`);
}));
