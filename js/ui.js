/* Interfaz: pantallas, controles, bucle principal y guardado. */
(function (root) {
  'use strict';
  const EOA = root.EOA, A = EOA.audio, $ = (q) => document.querySelector(q), T = EOA.TILE;
  const app = $('#app'), board = $('#board'), modal = $('#modal'), sheet = $('.sheet');
  EOA.FONT = '"Segoe UI", system-ui, sans-serif';
  let R;
  try { R = new EOA.Renderer(board, $('#over')); } catch (e) {
    $('#title').innerHTML = '<div class="sheet small"><h2>Falta WebGL 2</h2><p>Empire of Ants usa gráficos 3D. Actualiza el navegador o activa la aceleración por hardware.</p></div>'; console.error(e); return;
  }
  const KEY = 'empire-of-ants';
  let save = { stars: {}, best: {}, sound: true, music: true };
  try { save = Object.assign(save, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (_) { /* sin almacenamiento: se juega igual */ }
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (_) { /* idem */ } };
  A.sound = save.sound; A.music = save.music;
  /* ---------- calidad gráfica ---------- */
  const GFX = { alta: 'alta', media: 'media', baja: 'baja' };
  const gfxText = () => `Gráficos: ${R.auto ? `automático (${R.level === 'alta' ? 'alto' : R.level === 'media' ? 'medio' : 'bajo'})` : GFX[R.level]}`;
  const gfxLabels = () => document.querySelectorAll('[data-gfx]').forEach((b) => { b.textContent = gfxText(); });
  function applyGfx() { const m = GFX[save.gfx]; R.setQuality(m || GFX[save.gfxAuto] || 'alta', !m); document.body.classList.toggle('low', R.level === 'baja'); gfxLabels(); }
  function nextGfx() { const o = ['auto', ...EOA.LEVELS]; save.gfx = o[(o.indexOf(save.gfx || 'auto') + 1) % 4]; if (save.gfx === 'auto') delete save.gfxAuto; store(); applyGfx(); }
  document.body.classList.toggle('bake', EOA.BAKE); applyGfx();

  let toastT = 0; const queue = [];
  let G = null, speed = 1, paused = false, dirty = true, shown = '';
  const ui = { build: null, tile: null, selected: null, aim: false, hover: null };
  EOA.app = { get game() { return G; }, ui, R };

  const icons = {};
  const icon = (n) => { if (!icons[n]) { const [k, t, l, q] = n.split(':'); icons[n] = R.icon(k === 'ant' ? [`ant:${t}:${l}`, `base:${t}:${Math.min(l, 4)}`].concat(q ? `rango:${t}:${q}` : []) : n); } return icons[n]; };
  const img = (n) => `<img src="${icon(n)}" alt="">`;
  const POWER_ICON = { enjambre: 'i_enjambre', rocio: 'gota', feromonas: 'i_feromonas' };
  const STAR = '<path fill="#ffc95c" stroke="#2a2214" stroke-width="1" stroke-linejoin="round" d="M12 1.800l3.100 6.500 7.100.9-5.200 4.900 1.300 7.100L12 17.700l-6.300 3.500L7 14.100 1.800 9.200l7.100-.9Z"/>';
  const starRow = (n) => `<span class="stars" role="img" aria-label="${n} de 3 estrellas">${[1, 2, 3].map((i) => `<svg viewBox="0 0 24 24" class="${i <= n ? '' : 'off'}">${STAR}</svg>`).join('')}</span>`;

  /* ---------- pantallas ---------- */
  function go(name) {
    app.dataset.screen = name; closeModal(); lens.style.transform = ''; lens.classList.remove('faint'); lensSig = '';
    if (name !== 'game') { G = null; A.mode('calma'); demo(); }
    if (name === 'maps') mapList();
  }
  /* Batalla de fondo en la portada */
  let D = null;
  function demo() {
    if (D && R.map === D.map) return;
    D = new EOA.Game(0); D.food = 1e6; D.lives = D.maxLives = 1e6; D.endless = true; D.wave = 2; R.setMap(D.map); if (lensC) paintLens();
    [['soldado', 6, 7, 3, 0], ['obrera', 4, 4, 2], ['fuego', 9, 6, 3, 0], ['bala', 11, 7, 3], ['acida', 9, 9, 2], ['tejedora', 11, 4, 3, 1], ['obrera', 14, 6, 3, 1], ['soldado', 16, 7, 2], ['pastora', 13, 10, 2], ['obrera', 6, 9, 1]].forEach(([k, x, y, n, sp]) => { let b = null, m = 99; for (let j = 0; j < 12; j++) for (let i = 0; i < 20; i++) { const q = Math.hypot(i - x, j - y); if (q < m && D.canPlace(i, j, k)) { m = q; b = [i, j]; } } const t = D.place(k, ...b); for (let i = 1; i <= n; i++) if (i < 3 || sp !== undefined) D.upgrade(t, sp); });
  }
  const unlocked = (i) => i === 0 || save.stars[EOA.MAPS[i - 1].id] > 0;
  const thumbs = {};
  function mapList() {
    const box = $('#mapList'); box.innerHTML = '';
    EOA.MAPS.forEach((m, i) => {
      const b = document.createElement('button'), open = unlocked(i); b.className = 'map'; b.disabled = !open;
      b.innerHTML = `<div class="pic"></div><div class="row"><b>${m.name}</b>${open ? starRow(save.stars[m.id] || 0) : ''}</div><p>${open ? `${m.desc} ${m.waves} oleadas.${save.best[m.id] ? ` Récord sin fin: ${save.best[m.id]}.` : ''}` : `Gana en ${EOA.MAPS[i - 1].name} para abrirlo.`}</p>`;
      const pic = b.querySelector('.pic'); if (thumbs[m.id]) pic.append(thumbs[m.id]); else setTimeout(() => pic.append(thumbs[m.id] || (thumbs[m.id] = R.thumb(m))), 30 + i * 60);
      b.onclick = () => start(i); box.append(b);
    });
  }
  function start(i) {
    D = null; app.dataset.screen = 'game'; G = new EOA.Game(i); R.setMap(G.map); paintLens(); clear(); speed = 1; paused = false; shown = '';
    closeModal(); A.mode('calma'); measure(); $('#toast').classList.remove('on'); queue.length = 0; toastT = 0;
    if (i === 0 && !save.stars.jardin) toast('ant:obrera:1', 'Prepara la defensa', 'Elige una hormiga y colócala junto al sendero.', 6);
  }
  function clear() { ui.build = null; ui.move = null; ui.prop = null; ui.selected = null; ui.ring = 0; ui.aim = false; ui.tile = null; dirty = true; }

  /* ---------- ventanas ---------- */
  let lastFocus = null;
  function openModal(html, small) {
    lastFocus = document.activeElement; sheet.className = 'sheet' + (small ? ' small' : ''); sheet.innerHTML = html; modal.hidden = false; sheet.scrollTop = 0; sheet.focus();
  }
  function closeModal() { if (modal.hidden) return; modal.hidden = true; if (lastFocus && lastFocus.isConnected) lastFocus.focus(); }
  const dialogs = {
    help: () => openModal(`<h2>Cómo se juega</h2><ul>
      <li>Elige una hormiga y toca una casilla libre. </li>
      <li>Cada enemigo derrotado da comida. Úsala para más hormigas o para mejorarlas: con cada nivel fabrican un arma mejor.</li>
      <li>En nivel 3 cada hormiga elige una de dos armas de élite. Después puedes reforzarla y llevarla a maestra, que añade un efecto propio.</li>
      <li>Contra voladores: obrera, tejedora, ácida o bala. Contra corazas: ácida o bala.</li>
      <li>Los cinco jefes son gigantes: golpean desde fuera del mapa, cada vez más cerca del nido. Un aro rojo avisa dónde; hiérelos mientras asoman y, si les duele bastante, sueltan y retroceden. La lagartija deja su cola como señuelo: destrúyela cuanto antes.</li>
      <li>Toca piedras, hongos, tallos o migas del mapa cuando haya invasores: ruedan, envenenan, cortan el paso o los distraen. Una vez por oleada.</li>
      <li>Entre oleadas, seis obreras salen a buscar comida. Espéralas y la dejan en el nido; si empiezas antes, vuelven sin nada.</li>
      <li>Entre oleadas puedes mover gratis cualquier hormiga: selecciónala y pulsa Mover.</li>
      <li>En la cocina alguien enciende la luz de vez en cuando: los invasores se quedan quietos un momento y luego corren.</li>
      <li>En el tronco podrido hay túneles: tus hormigas no pueden herir a quien va por dentro. Las piedras y el enjambre sí entran.</li>
      <li>Dentro del hormiguero se abren entradas nuevas con las oleadas. La que tiembla será la siguiente.</li>
      <li>Si llamas la siguiente oleada antes de acabar la actual, ganas comida extra.</li></ul>
      <h3>Teclado</h3><p>1 a 7: hormigas · Q, W, E: poderes · Espacio: oleada · P: pausa · F: velocidad · U: mejorar · M: mover · S: vender · Esc: cancelar</p><h3>Cámara</h3><p>Acerca con la rueda. Arrastra para moverte.</p>
      <div class="col"><button class="btn primary" data-close>Entendido</button></div>`),
    codex: () => openModal(`<h2>Enciclopedia</h2><h3>Tu colonia</h3><div class="entries">${EOA.TOWER_ORDER.map((k) => entry(k, EOA.TOWERS[k])).join('')}</div>
      <h3>Entorno</h3><div class="entries">${['piedra', 'garbanzo', 'hongo', 'flor', 'galleta', 'fresa', 'resina'].map((k) => `<div class="entry">${img(k === 'flor' ? 'esporas' : k)}<div><b>${EOA.PROPS[k].name}</b>${EOA.PROPS[k].desc}</div></div>`).join('')}</div>
      <h3>Invasores</h3><div class="entries">${Object.keys(EOA.ENEMIES).filter((k) => !EOA.ENEMIES[k].decoy).map((k) => entry(k, EOA.ENEMIES[k])).join('')}</div>
      <div class="col"><button class="btn primary" data-close>Cerrar</button></div>`),
    pause: () => openModal(`<h2>Pausa</h2><div class="col">
      <button class="btn primary" data-act="resume">Continuar</button>
      <button class="btn" data-act="sound">Sonido: ${A.sound ? 'sí' : 'no'}</button>
      <button class="btn" data-act="music">Música: ${A.music ? 'sí' : 'no'}</button>
      <button class="btn" data-gfx>${gfxText()}</button>
      <button class="btn" data-act="restart">Reiniciar mapa</button>
      <button class="btn" data-act="quit">Salir al menú</button></div>`, true),
    win: (n) => openModal(`<h2>${G.mapIndex === EOA.MAPS.length - 1 ? '¡La reina está a salvo!' : '¡El nido resiste!'}</h2>${starRow(n)}<p>${G.mapIndex === EOA.MAPS.length - 1 ? 'Has defendido el hormiguero hasta el final. ' : ''}${G.kills} invasores derrotados. Vida del nido: ${G.lives} de ${G.maxLives}.</p><div class="col">
      ${G.mapIndex < EOA.MAPS.length - 1 ? '<button class="btn primary" data-act="nextmap">Siguiente mapa</button>' : ''}
      <button class="btn" data-act="endless">Seguir sin fin</button><button class="btn" data-act="quit">Elegir mapa</button></div>`, true),
    lose: () => openModal(`<h2>El nido ha caído</h2><p>Llegaste a la oleada ${G.wave}. ${G.endless ? `Récord: ${save.best[G.map.id] || G.wave - 1}.` : 'Prueba a combinar seda con daño en área.'}</p><div class="col">
      <button class="btn primary" data-act="restart">Reintentar</button><button class="btn" data-act="quit">Elegir mapa</button></div>`, true),
  };
  const entry = (k, d) => `<div class="entry">${img(d.cost ? `ant:${k}:1` : k)}<div><b>${d.name}</b>${d.desc}</div>${d.cost ? `<div class="evo">${[1, 2, 3, 4, 5].map((l) => `<img src="${icon(`ant:${k}:${l}`)}" alt="${armOf(d, l)}" title="${armOf(d, l)}">`).join('')}</div><div class="masters">${d.specs.map((s, i) => `<div>${img(`ant:${k}:${4 + i}:6`)}<span><b>${s.master.name}</b>${s.master.desc}</span></div>`).join('')}</div>` : ''}</div>`;
  const armOf = (d, l) => (l > 3 ? d.specs[l - 4].arm : d.arms[l - 1]);
  function setPause(v) { if (!G || G.over) return; paused = v; if (v) dialogs.pause(); else closeModal(); }
  const acts = {
    resume: () => setPause(false), restart: () => start(G.mapIndex), quit: () => go('maps'), nextmap: () => start(G.mapIndex + 1),
    endless: () => { G.goEndless(); closeModal(); dirty = true; },
    sound: () => { A.sound = save.sound = !A.sound; A.apply(); store(); dialogs.pause(); }, music: () => { A.music = save.music = !A.music; A.apply(); store(); dialogs.pause(); },
  };
  document.addEventListener('click', (ev) => {
    const b = ev.target.closest('button'); if (!b) return;
    A.unlock(); A.play('click'); if ('gfx' in b.dataset) return nextGfx();
    if (b.dataset.go) go(b.dataset.go);
    else if (b.dataset.open) dialogs[b.dataset.open]();
    else if ('close' in b.dataset) closeModal();
    else if (b.dataset.act) acts[b.dataset.act]();
  });

  /* ---------- avisos ---------- */
  function toast(icon, title, text, t = 3.6) { queue.push([icon, title, text, t]); }
  function toastStep(dt) {
    if ((toastT -= dt) > 0) return;
    const q = queue.shift(), el = $('#toast');
    if (!q) { el.classList.remove('on'); return; }
    el.innerHTML = `${img(q[0])}<span><b>${q[1]}</b>${q[2]}</span>`; el.classList.add('on'); toastT = q[3];
  }

  /* ---------- panel ---------- */
  const shop = $('#shop'), info = $('#info'), powers = $('#powers');
  EOA.TOWER_ORDER.forEach((k, i) => {
    const d = EOA.TOWERS[k], b = document.createElement('button'); b.className = 'card'; b.dataset.tower = k; b.title = `${d.name} (${i + 1})`;
    b.setAttribute('aria-label', `${d.name}, cuesta ${d.cost}`); b.innerHTML = `${img(`ant:${k}:1`)}<span>${d.cost}</span>`;
    b.onclick = () => { ui.peek = null; chooseTower(k); }; shop.append(b);
    b.addEventListener('pointerenter', (ev) => { if (ev.pointerType === 'mouse' && !ui.build) { ui.peek = k; dirty = true; } }); b.addEventListener('pointerleave', () => { if (ui.peek) { ui.peek = null; dirty = true; } });
  });
  Object.keys(EOA.POWERS).forEach((k) => {
    const P = EOA.POWERS[k], b = document.createElement('button'); b.className = 'power'; b.dataset.power = k; b.title = `${P.name} (${P.key}): ${P.desc}`; b.setAttribute('aria-label', `${P.name}. ${P.desc}`);
    b.innerHTML = `${img(POWER_ICON[k])}<i></i><em></em>`; b.onclick = () => usePower(k); powers.append(b);
  });
  function chooseTower(k) { if (!G) return; const same = ui.build === k; clear(); if (!same) ui.build = k; }
  function moveTower(t) { if (!G.canMove(t)) return A.play('no'); clear(); ui.move = t; }
  function touchProp(p) {
    if (G.touch(p)) { ui.prop = null; dirty = true; return; }
    A.play('no');
  }
  /* Ficha flotante del objeto bajo el ratón */
  let tipSig = '';
  function tipStep() {
    const p = paused || ui.build || ui.move || ui.aim || !modal.hidden ? null : ui.prop, el = $('#tip'), s = p ? [p.i, p.ready, !!G.enemies.length].join() : ''; board.classList.toggle('touchable', !!p && p.ready && !!G.enemies.length);
    if (s !== tipSig) { tipSig = s; el.hidden = !p; if (p) el.innerHTML = `<b>${p.def.act} ${{ flor: 'los tallos', hoja: 'los tallos', sandwich: 'la miga de pan', galleta: 'la miga de galleta', fresa: 'las grosellas', resina: 'la resina', piedra: 'la piedra', garbanzo: 'el garbanzo', hongo: 'el hongo' }[p.type]}</b>${p.def.desc}<i>${!p.ready ? 'Vuelve en la próxima oleada.' : G.enemies.length ? 'Haz clic. Una vez por oleada.' : 'Úsalo cuando haya invasores.'}</i>`; }
    if (p) { const h = p.hit.y > p.y + 6, q = R.screen(p.x / T, h ? 1.5 : 0.5, p.y / T + (h ? 0 : 0.45)); el.classList.toggle('over', h); el.style.left = Math.max(125, Math.min(R.w - 125, q[0])) + 'px'; el.style.top = (h ? Math.max(110, q[1]) : Math.min(R.h - ins.b - 100, q[1])) + 'px'; }
  }
  function usePower(k) {
    if (!G || paused || G.over) return;
    if (EOA.POWERS[k].aim) { if (G.power[k] > 0) return A.play('no'); const on = ui.aim; clear(); ui.aim = !on; return; }
    if (!G.cast(k)) { A.play('no'); if (k === 'enjambre' && G.power[k] <= 0) toast('i_enjambre', 'Enjambre', 'Úsalo cuando haya enemigos en el mapa.', 2.5); }
  }
  const MODES = { primero: 'Primero', ultimo: 'Último', fuerte: 'Más fuerte', cercano: 'Más cercano' };
  const f1 = (n) => (Math.round(n * 10) / 10).toString().replace('.', ',');
  function rows(s, n) {
    const r = [], add = (k, a, b) => r.push(`<dt>${k}</dt><dd>${a}${b != null && b !== a ? ` <u>→ ${b}</u>` : ''}</dd>`);
    if (s.rate) { add('Daño', Math.round(s.dmg), n && Math.round(n.dmg)); add('Golpes/s', f1(s.rate), n && f1(n.rate)); add('Alcance', Math.round(s.range), n && Math.round(n.range)); }
    if (s.poison) add('Veneno/s', Math.round(s.poison.dps), n && Math.round(n.poison.dps));
    if (s.slow) add('Frena', Math.round((1 - s.slow.f) * 100) + '%');
    if (s.income) add('Comida/oleada', s.income, n && n.income);
    return `<dl>${r.join('')}</dl>`;
  }
  /* Lo que cambia entre dos estados de la misma hormiga, con sus refuerzos ya aplicados */
  function changes(a, b) {
    const pc = (x) => Math.round(x * 100) + '%', list = [['Daño', (s) => s.rate && Math.round(s.dmg)], ['Golpes/s', (s) => s.rate && f1(s.rate)], ['Alcance', (s) => s.rate && Math.round(s.range)], ['Golpea a', (s) => s.melee && (s.melee > 20 ? 'todos' : s.melee)], ['Área', (s) => s.splash && Math.round(s.splash)], ['Veneno/s', (s) => s.poison && Math.round(s.poison.dps)], ['Fuego/s', (s) => s.burn && Math.round(s.burn.dps)], ['Frena', (s) => s.slow && pc(1 - s.slow.f)], ['Aturde', (s) => s.stun && pc(s.stun.p)], ['Comida', (s) => s.income], ['Cura', (s) => s.heal]];
    return list.map(([k, f]) => [k, f(a) || 0, f(b) || 0]).filter((q) => q[1] !== q[2]).map(([k, x, y]) => `<i>${k} ${x ? x + ' → ' : ''}<u>${y}</u></i>`).join('');
  }
  const boosted = (t, s) => { const k = t.best; s.dmg *= k.dmg; s.rate *= k.rate; s.range *= k.range; if (s.poison) s.poison.dps *= k.dmg; return s; };
  info.addEventListener('pointerover', (ev) => { const b = ev.target.closest('[data-up]'), t = ui.selected; ui.ring = b && t && t.s.rate ? boosted(t, G.stats(t, t.level + 1, t.level === 3 ? +b.dataset.up : t.spec)).range : 0; });
  info.addEventListener('pointerleave', () => { ui.ring = 0; });
  function panel() {
    const t = ui.peek ? null : ui.selected, b = ui.peek || ui.build; info.hidden = !t && !b && !ui.aim && !ui.move;
    if (info.hidden) return;
    info.classList.toggle('strip', !t); info.classList.toggle('build', !!b); info.style.setProperty('--dock', ins.b + 4 + 'px');
    if (t) info.classList.toggle('left', R.screen(t.x / T, 0.5, t.y / T)[0] > R.w / 2);
    if (t) {
      const cost = G.upgradeCost(t), can = G.food >= cost ? '' : 'disabled', el = t.level > 3, sp = el ? t.def.specs[t.spec] : null;
      const L = t.level, sg = el ? 4 + t.spec : 0, up = (i, l, name, desc) => `<button class="btn up${i < 0 ? ' primary' : ''}" data-up="${i}" ${can}>${img(`ant:${t.type}:${l}`)}<span>${name}<small>${desc}</small><em>${changes(t.s, boosted(t, G.stats(t, L + 1, L === 3 ? i : t.spec)))}</em></span><b>${cost}</b></button>`;
      info.innerHTML = `<h3>${t.def.name}<small>${EOA.RANK[L] || 'Nivel ' + L}</small></h3><p class="pips" aria-label="Nivel ${L} de ${EOA.MAXLV}">${[1, 2, 3, 4, 5, 6].map((i) => `<i class="${i <= L ? 'on' : ''}${i > 3 ? ' el' : ''}"></i>`).join('')}</p><p class="arm">Arma: <b>${armOf(t.def, el ? 4 + t.spec : t.level)}</b></p>${sp ? `<p>${sp.name}: ${sp.desc}</p>` : ''}${L > 5 ? `<p class="master"><b>${sp.master.name}</b>${sp.master.desc}</p>` : ''}${rows(t.s)}${t.s.rate ? `<p class="kills">Derrotados: ${t.kills}</p>` : ''}
        ${t.buffed ? '<p>Reforzada por una vecina.</p>' : ''}
        ${L < 3 ? up(-1, L + 1, 'Mejorar', t.def.arms[L]) : ''}${L === 4 ? up(-1, `${sg}:5`, 'Reforzar', `Después, maestra: ${sp.master.name}`) : ''}${L === 5 ? up(-1, `${sg}:6`, `Maestra: ${sp.master.name}`, sp.master.desc) : ''}${t.level === 3 ? t.def.specs.map((s, i) => up(i, 4 + i, s.arm, s.desc)).join('') : ''}
        <button class="btn" data-move title="Mover (M)" ${G.canMove(t) ? '' : 'disabled'}>${G.canMove(t) ? 'Mover gratis' : 'Mover: entre oleadas'}</button>
        <div class="split">${t.s.rate ? `<button class="btn" data-mode title="A quién ataca">${MODES[t.mode]}</button>` : '<span></span>'}<button class="btn" data-sell>Vender ${G.sellValue(t)}</button></div>`;
    } else if (b) {
      const d = EOA.TOWERS[b];
      const s = G.stats({ def: d, level: 1, spec: -1 }), ev = (l) => `<img src="${icon(`ant:${b}:${l}`)}" alt="">`;
      info.innerHTML = `<h3>${d.name}<small>${d.cost}</small></h3><p class="tags">${tags(d).map(([c, x]) => `<span class="${c}">${x}</span>`).join('')}</p><div class="more"><p>${d.desc}</p>${rows(s)}<h4>Armas</h4><div class="arms">${d.arms.map((a, i) => `<span>${ev(i + 1)}${a}</span>`).join('')}</div><h4>Élite: elige una</h4>${d.specs.map((q, i) => `<div class="elite">${ev(4 + i)}<span><b>${q.arm}</b>${q.desc}</span></div>`).join('')}</div><p class="hint">${G.atMax(b) ? 'Ya tienes el máximo de pastoras.' : G.food < d.cost ? 'Te falta comida.' : d.rate ? 'Solo se iluminan las casillas con alcance al sendero.' : 'No ataca: ponla en cualquier casilla iluminada.'}</p>`;
    } else if (ui.move) info.innerHTML = `<h3>Mover: ${ui.move.def.name}</h3><p>Elige una casilla iluminada. Es gratis y conserva su nivel. Esc para cancelar.</p>`;
    else info.innerHTML = '<h3>Rocío</h3><p>Toca el lugar donde caerá la gota.</p>';
  }
  const tags = (d) => [d.rate && ['ok', 'Tierra'], d.rate && (d.air ? ['ok', 'Aire'] : ['no', 'Sin aire']), d.melee && ['', `Golpea a ${d.melee}`], d.slow && ['', `Frena ${Math.round((1 - d.slow.f) * 100)}%`], d.poison && ['', `Veneno ${d.poison.dps}/s`], d.splash && ['', 'Área'], d.pierce && ['', 'Atraviesa coraza'], d.income && ['', `+${d.income[0]} por oleada`]].filter(Boolean);
  const preview = () => { const c = {}; EOA.makeWave(G.map, G.wave + 1).forEach((q) => { c[q.type] = (c[q.type] || 0) + 1; }); return Object.keys(c).map((k) => `${c[k]} ${EOA.ENEMIES[k].name.toLowerCase()}`).join(', '); };
  info.addEventListener('click', (ev) => {
    const b = ev.target.closest('button'), t = ui.selected; if (!b || !t) return;
    if (b.dataset.up) { G.upgrade(t, +b.dataset.up); ui.ring = 0; }
    else if ('move' in b.dataset) moveTower(t);
    else if ('sell' in b.dataset) { G.sell(t); ui.selected = null; }
    else if ('mode' in b.dataset) { const m = Object.keys(MODES); t.mode = m[(m.indexOf(t.mode) + 1) % m.length]; }
    dirty = true;
  });

  /* Solo se vuelve a escribir el DOM cuando algo visible cambia */
  let tot = 1;
  function hud() {
    const left = G.queue.length + G.enemies.length, em = $('#emblem'); if (!G.active) tot = 1; else tot = Math.max(tot, left); em.classList.toggle('war', G.active); em.style.setProperty('--p', G.active ? Math.round((left / tot) * 100) : 100);
    const sig = [G.food, G.lives, G.wave, G.active, G.queue.length > 0, G.over, G.endless, speed, ui.build, ui.aim, ui.selected && ui.selected.id, ui.move && ui.move.id].join();
    if (sig !== shown || dirty) {
      shown = sig; dirty = false;
      $('#food').textContent = Math.floor(G.food); $('#lives').textContent = G.lives; $('#lives').className = G.lives <= G.maxLives * 0.3 ? 'bad' : '';
      $('#wave').textContent = G.endless ? G.wave : `${G.wave}/${G.map.waves}`; $('#speed').innerHTML = `<svg viewBox="0 0 ${speed * 12} 16">${[0, 1, 2].slice(0, speed).map((i) => `<path d="M${i * 12 + 1} 1l10 7-10 7z"/>`).join('')}</svg>`; $('#speed').setAttribute('aria-label', `Velocidad ${speed}`);
      const n = $('#next'), can = G.canStart(); n.disabled = !can; n.title = can ? `Espacio. Vienen: ${preview()}` : '';
      n.innerHTML = !can ? (G.queue.length ? 'En camino…' : 'Última oleada') : G.active ? `Adelantar<small>+${10 + G.wave * 2} de comida</small>` : `Oleada ${G.wave + 1}<small>${G.foraging() ? `+${G.foraging()} en camino` : 'Empezar'}</small>`;
      shop.querySelectorAll('.card').forEach((b) => { const k = b.dataset.tower; b.classList.toggle('on', ui.build === k); b.classList.toggle('poor', G.food < EOA.TOWERS[k].cost || G.atMax(k)); });
      panel();
    }
    powers.querySelectorAll('.power').forEach((b) => {
      const k = b.dataset.power, v = G.power[k], s = v > 0 ? Math.ceil(v) + '' : ''; b.classList.toggle('on', (k === 'rocio' && ui.aim) || (k === 'feromonas' && G.rage > 0));
      const em = b.querySelector('em'); if (em.textContent !== s) { em.textContent = s; b.querySelector('i').style.height = (v / EOA.POWERS[k].cd) * 100 + '%'; }
    });
  }

  /* ---------- tablero ---------- */
  const ptr = new Map(); let drag = null, pinch = 0;
  function aimAt(ev) { const x = ev.clientX, y = ev.clientY, a = R.ground(x, y), b = R.ground(x, y, 0.1); ui.hover = { x: b.x * T, y: b.z * T }; return [Math.floor(a.x), Math.floor(a.z)]; }
  function pan(dx, dy) { const k = (R.dist * 0.51) / R.h, c = R.cam; if (R.world.portrait) { c.pz += dx * k; c.px -= dy * k * 1.15; } else { c.px -= dx * k; c.pz -= dy * k * 1.25; } }
  const zoom = (f) => { R.cam.zoom = Math.max(0.42, Math.min(1, R.cam.zoom * f)); };
  board.addEventListener('wheel', (ev) => { ev.preventDefault(); if (G) zoom(ev.deltaY > 0 ? 1.1 : 0.91); }, { passive: false });
  board.addEventListener('pointerdown', (ev) => {
    if (!G) return; A.unlock(); ptr.set(ev.pointerId, [ev.clientX, ev.clientY]); try { board.setPointerCapture(ev.pointerId); } catch (_) { /* puntero sintético */ }
    drag = ptr.size === 1 ? { x: ev.clientX, y: ev.clientY, moved: false, b: ev.button } : null; pinch = 0;
  });
  board.addEventListener('pointermove', (ev) => {
    if (!G || !R.fit) return; const o = ptr.get(ev.pointerId);
    if (o) {
      const dx = ev.clientX - o[0], dy = ev.clientY - o[1]; ptr.set(ev.pointerId, [ev.clientX, ev.clientY]);
      if (ptr.size === 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoom(pinch / d); pinch = d; return; }
      if (drag && !drag.moved && Math.hypot(ev.clientX - drag.x, ev.clientY - drag.y) > 9) drag.moved = true;
      if (drag && drag.moved) pan(dx, dy);
    }
    if (ev.pointerType !== 'touch') { ui.tile = aimAt(ev); ui.prop = R.towerAt(G, ev.clientX, ev.clientY) ? null : R.propAt(G, ev.clientX, ev.clientY); }
    if (ui.build) { if (ev.clientX > R.w - 330) info.classList.add('left'); else if (ev.clientX < 330) info.classList.remove('left'); }
  });
  board.addEventListener('pointerleave', (ev) => { if (ev.pointerType !== 'touch') { ui.hover = null; ui.tile = null; ui.prop = null; } });
  board.addEventListener('pointercancel', (ev) => { ptr.delete(ev.pointerId); drag = null; });
  board.addEventListener('contextmenu', (ev) => ev.preventDefault());
  board.addEventListener('pointerup', (ev) => {
    ptr.delete(ev.pointerId); const d = drag; drag = null; if (!G || G.over || !d || d.moved) return;
    if (d.b === 2) return clear(); if (d.b) return;
    const old = ui.tile, [x, y] = aimAt(ev); if (ui.aim) { if (G.cast('rocio', ui.hover.x, ui.hover.y)) ui.aim = false; dirty = true; return; }
    ui.tile = [x, y];
    if (ui.move) { if (G.relocate(ui.move, x, y)) { const m = ui.move; clear(); ui.selected = m; } else A.play('no'); return; }
    const t = (ui.build && G.canPlace(x, y, ui.build) ? null : R.towerAt(G, ev.clientX, ev.clientY)) || G.towerAt(x, y);
    if (t) { clear(); ui.selected = t; return; }
    const pr = R.propAt(G, ev.clientX, ev.clientY); if (pr && !(ui.build && G.canPlace(x, y, ui.build))) { if (!ui.build) ui.selected = null; dirty = true; return touchProp(pr); }
    if (!ui.build) { ui.selected = null; dirty = true; return; }
    if (!G.canPlace(x, y, ui.build)) { A.play('no'); if (G.isFree(x, y) && toastT <= 0) toast(`ant:${ui.build}:1`, 'Fuera de alcance', 'Desde ahí no llega al sendero. Acércala al camino.', 2.2); return; }
    if (ev.pointerType === 'touch' && !(old && old[0] === x && old[1] === y)) return; // primer toque: vista previa
    if (!G.place(ui.build, x, y)) return A.play('no');
    if (!ev.shiftKey) { const k = ui.build; if (G.food < EOA.TOWERS[k].cost || G.atMax(k) || ev.pointerType === 'touch') clear(); }
    dirty = true;
  });
  $('#next').onclick = () => { if (G && !paused) G.startWave(); };
  $('#pause').onclick = () => setPause(true);
  const cycle = () => { speed = (speed % 3) + 1; };
  $('#speed').onclick = cycle;

  document.addEventListener('keydown', (ev) => {
    if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
    const k = ev.key.toLowerCase();
    if (!modal.hidden) {
      if (k === 'escape' || (k === 'p' && paused)) { if (paused) setPause(false); else if (!G || !G.over) closeModal(); }
      else if (k === 'tab') { const f = [...sheet.querySelectorAll('button')], i = f.indexOf(document.activeElement); ev.preventDefault(); if (f.length) f[(i + (ev.shiftKey ? f.length - 1 : 1) + (i < 0 && ev.shiftKey ? 1 : 0)) % f.length].focus(); }
      return;
    }
    if (!G || app.dataset.screen !== 'game') return;
    A.unlock();
    const t = ui.selected, p = Object.keys(EOA.POWERS).find((q) => EOA.POWERS[q].key.toLowerCase() === k);
    if (k >= '1' && k <= '7') chooseTower(EOA.TOWER_ORDER[k - 1]);
    else if (p) { if (!ev.repeat) usePower(p); }
    else if (k === ' ') { ev.preventDefault(); if (!ev.repeat) G.startWave(); }
    else if (k === 'escape') { if (ui.build || t || ui.aim || ui.move) clear(); else setPause(true); }
    else if (k === 'p') setPause(true);
    else if (k === 'f') cycle();
    else if (k === 'u' && t && t.level !== 3) { if (!G.upgrade(t)) A.play('no'); dirty = true; }
    else if (k === 'm' && t) moveTower(t);
    else if (k === 's' && t) { G.sell(t); clear(); }
  });
  // Evita que Espacio active además el botón enfocado durante la partida
  document.addEventListener('keyup', (ev) => { if (ev.key === ' ' && G && modal.hidden) ev.preventDefault(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && G && G.active && !paused) setPause(true); });

  const ins = { l: 8, r: 8, t: 60, b: 100 };
  function measure() { ins.t = $('.hud').offsetHeight + 4; ins.b = $('.dock').offsetHeight + 4; }
  const lens = $('#lens'), lensC = $('#lens canvas'); let lensT = 0;
  const paintLens = () => R.lens(lensC);
  root.addEventListener('resize', () => { clearTimeout(lensT); lensT = setTimeout(paintLens, 150); R.size(); if (G) measure(); dirty = true; });

  /* Al acercarse, las plantas se apartan; al colocar, se vuelven casi transparentes */
  let lensSig = '';
  function lensStep() { const c = R.cam, z = 1 - c.zoom, s = [z.toFixed(2), c.px.toFixed(1), c.pz.toFixed(1), !!(ui.build || ui.aim || ui.move)].join(); if (s === lensSig) return; lensSig = s; lens.style.transform = `translate(${-c.px * 14}px, ${-c.pz * 14}px) scale(${1 + z * 0.9})`; lens.classList.toggle('faint', !!(ui.build || ui.aim || ui.move)); }

  /* ---------- eventos del motor ---------- */
  function drain() {
    for (const e of G.events) {
      R.event(e);
      switch (e.t) {
        case 'shot': A.play(e.kind); break;
        case 'hit': if (e.kind === 'fuego') A.play('boom'); break;
        case 'die': A.play(e.boss ? 'boss' : 'die'); break;
        case 'touch': A.play(e.fx); break; case 'crumble': A.play(e.t); break;
        case 'wave': ui.move = null; if (G.wave === 1 && G.map.abre) toast('huevos', 'Protege a la reina', 'Está en el centro. A su lado, el enjambre se recarga en la mitad de tiempo.', 5); if (G.wave === 1 && G.tunnels.length) toast('ciempies', 'Cuidado con los túneles', 'Dentro no puedes herirlos. Las piedras y el enjambre sí entran.', 5); if (G.wave === 1 && G.mapIndex === 0) toast(G.props[0].type, 'Usa el entorno', 'Piedras, hongos y tallos se pueden tocar una vez por oleada.', 5); A.play(e.boss ? 'bossWave' : 'wave'); A.mode('batalla'); break;
        case 'excava': A.play('excava'); toast('terron', 'Se oye excavar', 'En la próxima oleada se abrirá otra entrada. Es la que tiembla.', 5); break;
        case 'abre': A.play('abre'); break;
        case 'luz': A.play('luz'); if (e.on && !G.sawLight) { G.sawLight = true; toast('azucar', '¡Han encendido la luz!', 'Los invasores se quedan quietos y luego echan a correr. Aprovecha esos segundos.', 5); } break;
        case 'parpadeo': A.play('parpadeo'); break;
        case 'clear': A.play('clear'); A.mode('calma'); if (G.endless) { save.best[G.map.id] = Math.max(save.best[G.map.id] || 0, G.wave); store(); } break;
        case 'new': if (e.type !== 'termita') toast(e.type, EOA.ENEMIES[e.type].name, EOA.ENEMIES[e.type].desc); break;
        case 'win': save.stars[G.map.id] = Math.max(save.stars[G.map.id] || 0, e.stars); store(); A.play('win'); clear(); dialogs.win(e.stars); break;
        case 'lose': A.play('lose'); A.mode('calma'); clear(); dialogs.lose(); break;
        case 'build': case 'upgrade': case 'sell': case 'leak': case 'drop': case 'power': case 'disable': case 'atrapa': case 'libera': case 'bolarota': case 'forraje': case 'carga': case 'rocia': case 'estalla': case 'acecha': case 'golpe': case 'suelta': case 'bite': A.play(e.t); break;
      }
    }
    G.events.length = 0;
  }

  /* ---------- bucle ---------- */
  let last = 0, acc = 0; const STEP = 1 / 60, none = { selected: null };
  function frame(now) {
    requestAnimationFrame(frame);
    const raw = now - last, dt = Math.min(0.1, raw / 1000 || 0); last = now; if (!document.hidden && raw < 200) if (R.adapt(raw)) { save.gfxAuto = R.level; store(); document.body.classList.toggle('low', R.level === 'baja'); gfxLabels(); }
    if (!G) {
      if (!D) return; acc += dt; while (acc >= STEP) { D.update(STEP); acc -= STEP; }
      if (!D.active) { if (D.wave > 6) D.wave = 2; D.startWave(); }
      for (const e of D.events) if (e.t !== 'gold' && e.t !== 'leak') R.event(e); D.events.length = 0;
      R.step(dt); R.draw(D, none, { title: true }); return;
    }
    const run = !paused && modal.hidden;
    if (run) { acc += dt * speed; while (acc >= STEP) { G.update(STEP); acc -= STEP; } toastStep(dt); }
    const g = G; drain(); if (G !== g) return;
    if (ui.selected && !G.towers.includes(ui.selected)) ui.selected = null;
    R.step(run ? dt * speed : 0); R.draw(G, ui, { ins }); hud(); lensStep(); tipStep();
  }
  demo(); requestAnimationFrame(frame);
})(window);
