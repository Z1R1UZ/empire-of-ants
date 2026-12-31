/* Datos del juego: hormigas, enemigos, poderes y mapas. Sin DOM: también lo usa la simulación en Node. */
(function (root) {
  'use strict';
  const EOA = (root.EOA = root.EOA || {});
  EOA.TILE = 24; EOA.COLS = 20; EOA.ROWS = 12;
  EOA.W = 480; EOA.H = 288;

  /* Distancias en unidades lógicas (24 = una casilla), tiempos en segundos. "air": puede atacar voladores. */
  EOA.TOWERS = {
    obrera: {
      name: 'Obrera', cost: 50, range: 66, rate: 1.2, dmg: 8, air: true, shot: 'piedra', speed: 210,
      desc: 'Dispara a tierra y aire. Barata y útil contra todo.',
      arms: ['Honda de hierba', 'Tirachinas de ramita', 'Arco de brote'],
      specs: [
        { arm: 'Ballesta de cuatro espinas', name: 'Honda veloz', desc: 'Dispara más del doble de rápido.', rate: 2.2,
          master: { name: 'Lluvia de espinas', desc: 'Cada 5.º disparo lanza cuatro espinas más.', volley: { n: 5, k: 4 } } },
        { arm: 'Arco largo de sauce', name: 'Exploradora', desc: 'Hormigas vecinas: +20% daño y +15% alcance.', dmg: 1.4, aura: { dmg: 1.2, range: 1.15 },
          master: { name: 'Ojo de águila', desc: 'Las vecinas suben a +35% daño y +25% alcance.', aura: { dmg: 1.35, range: 1.25 } } },
      ],
    },
    soldado: {
      name: 'Soldado', cost: 80, range: 42, rate: 1.25, dmg: 17, air: false, melee: 2,
      desc: 'Golpea a 2 enemigos a la vez. No alcanza voladores.',
      arms: ['Lanza de espina', 'Lanza doble y escudo de pistacho', 'Hacha de pedernal'],
      specs: [
        { arm: 'Maza de bellota', name: 'Mandíbula trampa', desc: 'Golpe brutal: daño x2,3.', dmg: 2.3,
          master: { name: 'Terremoto', desc: '35% de probabilidad de aturdir con cada golpe.', stun: { p: 0.35, t: 0.8 } } },
        { arm: 'Sables de espina', name: 'Legionaria', desc: 'Golpea a todos los que tenga cerca.', dmg: 1.2, rate: 1.25, melee: 99,
          master: { name: 'Frenesí', desc: 'Mientras pelea sin parar acelera hasta un 60%.', frenzy: 0.6 } },
      ],
    },
    tejedora: {
      name: 'Tejedora', cost: 90, range: 62, rate: 0.8, dmg: 3, air: true, shot: 'seda', speed: 190, splash: 18, slow: { f: 0.55, t: 1.8 },
      desc: 'Su seda frena a los enemigos en grupo.',
      arms: ['Ovillo de seda', 'Cetro de seda', 'Lanzarredes'],
      specs: [
        { arm: 'Gran lanzarredes', name: 'Seda pegajosa', desc: 'Frena un 70% en un área mayor.', splash: 1.6, slow: { f: 0.3, t: 2.4 },
          master: { name: 'Seda cortante', desc: 'La red hiere: 24 de daño por segundo a todo el grupo.', poison: { dps: 24, t: 2.4 } } },
        { arm: 'Atrapasueños de telaraña', name: 'Red trampa', desc: '30% de probabilidad de inmovilizar.', dmg: 3, stun: { p: 0.3, t: 1.3 },
          master: { name: 'Red doble', desc: 'Inmoviliza el 50% de las veces y durante más tiempo.', stun: { p: 0.5, t: 1.7 } } },
      ],
    },
    acida: {
      name: 'Ácida', cost: 100, range: 74, rate: 0.9, dmg: 6, air: true, shot: 'acido', speed: 180, poison: { dps: 9, t: 3 },
      desc: 'Veneno que ignora la coraza.',
      arms: ['Gota ácida', 'Cerbatana de caña', 'Cañón de campanilla'],
      specs: [
        { arm: 'Cañón de orquídea', name: 'Corrosiva', desc: 'Anula la coraza y suma 30% al daño recibido.', dmg: 1.5, poison: 1.4, corrode: true,
          master: { name: 'Contagio', desc: 'Al caer un envenenado, su veneno salta a los cercanos.', spread: 44 } },
        { arm: 'Soplador de esporas', name: 'Nube tóxica', desc: 'El veneno alcanza a todo un grupo.', splash: 30, poison: 1.3,
          master: { name: 'Nube persistente', desc: 'Cada impacto deja una nube que sigue envenenando.', cloud: 3 } },
      ],
    },
    fuego: {
      name: 'De fuego', cost: 150, range: 64, rate: 0.7, dmg: 22, air: false, shot: 'fuego', speed: 150, splash: 26,
      desc: 'Explosión en área. No alcanza voladores.',
      arms: ['Antorcha de resina', 'Catapulta de cáscara', 'Mortero de nuez'],
      specs: [
        { arm: 'Gran mortero de nogal', name: 'Explosiva', desc: 'Más daño y un radio mucho mayor.', dmg: 1.6, splash: 1.5,
          master: { name: 'Réplica', desc: 'Cada explosión se repite con el 60% del daño.', echo: 0.6 } },
        { arm: 'Antorchas gemelas', name: 'Brasas', desc: 'Deja a los enemigos ardiendo.', dmg: 1.1, burn: { dps: 32, t: 3 },
          master: { name: 'Al rojo vivo', desc: 'Quien arde recibe un 25% más de todo el daño.', brand: 1.25 } },
      ],
    },
    bala: {
      name: 'Bala', cost: 200, range: 132, rate: 0.4, dmg: 70, air: true, shot: 'aguijon', speed: 420, pierce: true,
      desc: 'Aguijón de largo alcance. Atraviesa corazas.',
      arms: ['Ballesta de mano', 'Ballesta reforzada', 'Balista de espino'],
      specs: [
        { arm: 'Gran balista de aguijón', name: 'Aguijón letal', desc: 'El golpe más fuerte: daño x2,2.', dmg: 2.2,
          master: { name: 'Tiro perforante', desc: 'Atraviesa a la presa y hiere a los que van detrás.', line: 72 } },
        { arm: 'Balista doble', name: 'Neurotóxica', desc: 'Más rápida y aturde a su presa.', rate: 1.4, dmg: 1.2, stun: { p: 1, t: 0.8 },
          master: { name: 'Golpe de gracia', desc: 'Remata a quien quede por debajo del 20% de vida (jefes, 5%).', exec: 0.2 } },
      ],
    },
    pastora: {
      name: 'Pastora', cost: 120, range: 40, rate: 0, dmg: 0, income: [26, 40, 58], max: 4,
      desc: 'Cría pulgones: da comida al final de cada oleada. Máximo 4.',
      arms: ['Cayado y un pulgón', 'Dos pulgones y melaza', 'Corral florido'],
      specs: [
        { arm: 'Gran rebaño', name: 'Gran rebaño', desc: 'Produce casi el doble de comida.', income: 1.8,
          master: { name: 'Cosecha', desc: 'Cada invasor derrotado da 1 de comida extra.', tithe: 1 } },
        { arm: 'Reserva de néctar', name: 'Néctar real', desc: 'Cura 1 al nido por oleada. Vecinas +20% cadencia.', heal: 1, aura: { rate: 1.2 },
          master: { name: 'Banquete real', desc: 'Cura 2 al nido por oleada. Vecinas +35% cadencia.', heal: 2, aura: { rate: 1.35 } } },
      ],
    },
  };
  EOA.TOWER_ORDER = ['obrera', 'soldado', 'tejedora', 'acida', 'fuego', 'bala', 'pastora'];
  EOA.UPGRADE = { dmg: 1.6, rate: 1.1, range: 1.07, cost: [0.8, 1.3, 2.2, 2.2, 2.8] };
  /* Niveles 5 (reforzada) y 6 (maestra): multiplican la élite. La maestra añade además el efecto "master" de su arma */
  EOA.ELITE = [null, { dmg: 1.55, range: 1.08, income: 1.35 }, { dmg: 2.2, range: 1.14, income: 1.8 }];
  EOA.MAXLV = 6; EOA.RANK = ['', '', '', '', 'Élite', 'Élite reforzada', 'Maestra'];
  EOA.SELL = 0.7;

  /* Forrajeo del descanso: obreras que salen, segundos entre ellas, duración del viaje y comida por viaje */
  EOA.FORAGE = { n: 6, every: 1.4, trip: 8, food: (w) => 2 + Math.floor(w / 9) };

  /* threat: cuánto presupuesto de oleada consume. dmg: daño al nido. */
  EOA.ENEMIES = {
    termita:     { name: 'Termita', hp: 24, speed: 36, reward: 4, dmg: 1, threat: 1, gap: 0.55, desc: 'Débil, pero nunca viene sola.' },
    mosca:       { name: 'Mosca', hp: 26, speed: 50, reward: 5, dmg: 1, threat: 1.5, gap: 0.7, fly: true, desc: 'Vuela en línea recta hasta el nido.' },
    saltamontes: { name: 'Saltamontes', hp: 58, speed: 30, reward: 8, dmg: 1, threat: 2.6, gap: 0.9, leap: { cd: 2.6, dist: 44, t: 0.35 }, desc: 'Avanza a grandes saltos.' },
    escarabajo:  { name: 'Escarabajo', hp: 120, speed: 22, reward: 14, dmg: 2, threat: 5, gap: 1.3, armor: 7, desc: 'Coraza dura: usa veneno o aguijones.' },
    // bold: la luz no lo paraliza
    cucaracha:   { name: 'Cucaracha', hp: 72, speed: 44, reward: 11, dmg: 2, threat: 4, gap: 0.8, armor: 3, bold: true, desc: 'Muy rápida. La luz no la paraliza: la hace correr aún más.' },
    // burrow: vida que recupera por segundo dentro de los túneles
    ciempies:    { name: 'Ciempiés', hp: 150, speed: 34, reward: 15, dmg: 2, threat: 7, gap: 1.6, armor: 2, burrow: 14, desc: 'Se cura dentro de los túneles. Castígalo en cuanto salga.' },
    oruga:       { name: 'Oruga', hp: 170, speed: 19, reward: 12, dmg: 2, threat: 6.5, gap: 1.5, hatch: 'mariposa', desc: 'Al caer se transforma en mariposa.' },
    mariposa:    { name: 'Mariposa', hp: 60, speed: 34, reward: 6, dmg: 1, threat: 3, gap: 0.9, fly: true, desc: 'Sale de la oruga derrotada y vuela.' },
    avispa:      { name: 'Avispa', hp: 95, speed: 42, reward: 13, dmg: 2, threat: 4.8, gap: 1, armor: 2, fly: true, desc: 'Voladora rápida y resistente.' },
    caracol:     { name: 'Caracol', hp: 280, speed: 13, reward: 24, dmg: 3, threat: 9, gap: 2.4, armor: 4, regen: 4, noSlow: true, desc: 'Se regenera y la seda no lo frena.' },
    arana:       { name: 'Araña', hp: 480, speed: 24, reward: 38, dmg: 4, threat: 15, gap: 3, disable: { cd: 5, r: 80, t: 3, n: 1 }, desc: 'Envuelve hormigas en su telaraña.' },
    // stealth: distancia a la que la ven y segundos que queda a la vista si la hieren
    // grab: carga con la hormiga de mayor nivel; free: parte de su vida que hay que quitarle para que la suelte
    mantis:      { name: 'Mantis religiosa', hp: 430, speed: 25, reward: 40, dmg: 4, threat: 15, gap: 3.4, stealth: { see: 46, t: 2.2 }, grab: { cd: 4.5, r: 58, t: 4.5, free: 0.16 }, desc: 'Camuflada: solo la ven de cerca. Atrapa a tu mejor hormiga; hiérela para que la suelte.' },
    // spray: rocía a la hormiga más cercana y a las de su lado (spread) tras cargar (wind); burst: al morir su ácido hiere a otros invasores
    bombardero:  { name: 'Escarabajo bombardero', hp: 150, speed: 25, reward: 24, dmg: 3, threat: 10, gap: 2.6, armor: 4, spray: { cd: 5, r: 62, wind: 1, t: 2.4, spread: 36 }, burst: { r: 42, dmg: 60 }, desc: 'Escalda a varias hormigas juntas. Derríbalo entre los suyos: su ácido los hiere.' },
    // ball: aguante de la bola, distancia a la que va delante, cuánto cubre hacia atrás y prisa que le entra al perderla
    pelotero:    { name: 'Escarabajo pelotero', hp: 130, speed: 21, reward: 22, dmg: 3, threat: 9, gap: 2.6, armor: 3, ball: { hp: 150, gap: 15, cover: 44, rush: 1.5 }, desc: 'Su bola para los disparos de quien va detrás. Rómpela, tírale una piedra o muérdelo de cerca.' },
    // giant: no caminan; golpean desde fuera del mapa y solo se les hiere mientras asoman.
    // hide/warn/show: segundos escondido, avisando y expuesto; step: avance por golpe; flinch: daño (parte de su vida) que lo hace soltar; creep: avance mientras asoma
    sapo:        { name: 'Sapo', hp: 750, speed: 11, reward: 120, dmg: 10, threat: 45, gap: 6, boss: true, giant: { part: 'su lengua', hide: 2.6, warn: 1.5, show: 5, step: 0.17, flinch: 0.22 }, disable: { r: 90, t: 4, n: 1 }, desc: 'Jefe gigante. Lanza la lengua desde fuera del mapa: hiérela antes de que la recoja.' },
    // enrage: a media vida suelta la cola y se mueve así de rápido
    lagartija:   { name: 'Lagartija', hp: 1000, speed: 15, reward: 150, dmg: 10, threat: 60, gap: 6, boss: true, armor: 4, enrage: 1.4, giant: { part: 'su cabeza', hide: 2.4, warn: 1.4, show: 4.2, step: 0.16, flinch: 0.22 }, disable: { r: 70, t: 3, n: 2 }, desc: 'Jefe gigante. Muerde desde el borde. A media vida suelta la cola para distraer a tus hormigas.' },
    cola:        { name: 'Cola suelta', hp: 170, speed: 0, reward: 10, dmg: 0, threat: 0, gap: 0, decoy: 8, desc: 'Se retuerce y tus hormigas la atacan antes que a nadie. Destrúyela pronto.' },
    pajaro:      { name: 'Pájaro', hp: 1100, speed: 10, reward: 170, dmg: 12, threat: 65, gap: 6, boss: true, giant: { part: 'su cabeza', hide: 2.4, warn: 1.8, show: 4, step: 0.16, flinch: 0.2 }, disable: { r: 62, t: 3, n: 3 }, desc: 'Jefe gigante. Su sombra avisa dónde picará. Mientras tiene la cabeza abajo, todas tus hormigas lo alcanzan.' },
    oso:         { name: 'Oso hormiguero', hp: 4200, speed: 10, reward: 400, dmg: 20, threat: 160, gap: 9, boss: true, armor: 6, giant: { part: 'su lengua', hide: 3, warn: 1.6, show: 6.5, step: 0.09, flinch: 0.12, creep: 9 }, disable: { r: 105, t: 4, n: 3 }, desc: 'El gran enemigo. Mete el hocico por la entrada y su lengua recorre el sendero hacia el nido.' },
    gato:        { name: 'Gato', hp: 2600, speed: 10, reward: 400, dmg: 20, threat: 120, gap: 9, boss: true, armor: 3, giant: { part: 'su zarpa', hide: 2.4, warn: 1.4, show: 3.8, step: 0.13, flinch: 0.16 }, disable: { r: 80, t: 3.5, n: 3 }, desc: 'Jefe gigante. Sus ojos brillan en la oscuridad y su zarpa cae sobre el sendero. Hiérela antes de que la levante.' },
  };

  EOA.POWERS = {
    enjambre:  { name: 'Enjambre', key: 'Q', cd: 45, desc: 'Un ejército sale del nido y muerde todo a su paso.' },
    rocio:     { name: 'Rocío', key: 'W', cd: 30, aim: true, r: 46, desc: 'Una gota gigante aplasta y frena un área.' },
    feromonas: { name: 'Feromonas', key: 'E', cd: 60, t: 8, desc: 'Todas atacan 60% más rápido durante 8 s.' },
  };

  /* Objetos del mapa que se tocan una vez por oleada. fx: qué hacen; r: radio; t: segundos */
  const migas = { name: 'Migas', act: 'Desmigar', fx: 'migas', r: 34, t: 3.5, desc: 'Caen migas y los invasores se paran a comer.' };
  const arbol = { name: 'Tallos', act: 'Sacudir', fx: 'rama', r: 13, t: 5, desc: 'Cae un tallo que corta el paso por tierra. A los gigantes los sujeta un momento.' };
  EOA.PROPS = {
    piedra: { name: 'Piedra', act: 'Empujar', fx: 'rueda', r: 15, dist: 130, desc: 'Rueda sendero arriba y aplasta lo que encuentra.' },
    garbanzo: { name: 'Garbanzo', act: 'Empujar', fx: 'rueda', r: 15, dist: 130, desc: 'Rueda sendero arriba y aplasta lo que encuentra.' },
    hongo: { name: 'Hongo', act: 'Golpear', fx: 'esporas', r: 42, t: 5, desc: 'Suelta esporas que envenenan por tierra y aire.' },
    flor: arbol, hoja: arbol, galleta: migas, sandwich: migas,
    resina: { name: 'Resina', act: 'Romper', fx: 'jugo', r: 40, t: 7, desc: 'Se derrama y frena a quien la pisa.' },
    fresa: { name: 'Grosellas', act: 'Aplastar', fx: 'jugo', r: 40, t: 7, desc: 'Su jugo pegajoso frena a quien lo pisa.' },
  };

  /* Curva suave (Catmull-Rom) por los puntos dados, en tramos cortos e iguales */
  EOA.smooth = function (p, step = 0.4) {
    const q = [p[0]]; const at = (i, t, k) => { const [a, b, c, d] = [p[Math.max(0, i - 1)], p[i], p[i + 1], p[Math.min(p.length - 1, i + 2)]].map((v) => v[k]); return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t); };
    for (let i = 0; i < p.length - 1; i++) for (let j = 1; j <= 40; j++) { const v = [at(i, j / 40, 0), at(i, j / 40, 1)], l = q[q.length - 1]; if (Math.hypot(v[0] - l[0], v[1] - l[1]) >= step) q.push(v); }
    const e = p[p.length - 1], l = q[q.length - 1]; if (q.length > 1 && Math.hypot(e[0] - l[0], e[1] - l[1]) < step / 2) q.pop(); q.push(e); return q;
  };

  /* Los puntos de paths, grietas y river van en casillas y se unen con curvas. grietas: cañones que separan islas.
     intro: oleada en la que aparece cada enemigo.
     luz: alguien enciende la luz durante la oleada. every: segundos a oscuras; warn: aviso; still: invasores quietos; run: después corren a esta velocidad durante runT
     tuneles: [desde, hasta], dos puntos del sendero. Dentro, los invasores están a salvo de disparos, mordiscos y rocío
     abre: oleada en la que se abre cada sendero. reina: fracción del tiempo de recarga del enjambre */
  EOA.MAPS = [
    {
      id: 'jardin', name: 'El jardín', desc: 'Un solo sendero. Ideal para empezar.', theme: 'jardin', seed: 11,
      waves: 12, food: 230, lives: 20, budget: 7, growth: 1.22, hp: 1, hpGrow: 0.04,
      paths: [[[-1, 2.4], [2, 2], [4.7, 2.8], [5.4, 5.6], [7, 8.4], [9.8, 8.2], [10.6, 5], [12.2, 2.4], [14.8, 2.6], [15.6, 5.4], [15.8, 8], [18, 9]]], nest: [18, 9],
      grietas: [[[5.4, 5.6], [3, 6.8], [0.6, 6.6], [-2.6, 7.6]], [[7, 8.4], [7.4, 10.4], [6.8, 14]], [[10.6, 5], [8.6, 3.2], [8.4, 0.6], [9, -2.4]]],
      intro: { termita: 1, mosca: 3, saltamontes: 5, escarabajo: 7, oruga: 9 }, bosses: { 12: 'sapo' },
      obstacles: [['piedra', 2, 5], ['hongo', 12, 6], ['hoja', 7, 5], ['flor', 17, 2], ['piedra', 9, 10], ['flor', 4, 9]],
    },
    {
      id: 'arroyo', name: 'El arroyo', desc: 'El agua limita dónde construir.', theme: 'arroyo', seed: 23,
      waves: 15, food: 230, lives: 20, budget: 8, growth: 1.22, hp: 1, hpGrow: 0.05, bossHp: 0.75,
      paths: [[[-1, 9], [2, 8.8], [4, 6.6], [4.2, 3.6], [6.6, 2], [10.4, 2.2], [13.4, 3], [13.2, 5.4], [10, 5.8], [7.2, 6.4], [7, 9], [9.6, 10.2], [13.4, 9.8], [15.6, 8], [16, 5.6], [18, 5]]], nest: [18, 5],
      river: { pts: [[8.8, -1], [9, 3], [11, 6.6], [10.8, 12]], w: 17 },
      grietas: [[[4, 6.6], [2, 5], [-0.2, 5], [-2.6, 4.2]], [[15.6, 8], [17.6, 9], [18.4, 11], [18.2, 14]]],
      intro: { termita: 1, mosca: 2, saltamontes: 3, escarabajo: 5, oruga: 7, avispa: 9, caracol: 11, pelotero: 12 }, bosses: { 8: 'sapo', 15: 'lagartija' },
      obstacles: [['hongo', 1, 6], ['piedra', 6, 1], ['hoja', 14, 8], ['flor', 15, 2], ['piedra', 3, 1]],
    },
    {
      id: 'picnic', name: 'El pícnic', desc: 'Dos entradas que se unen sobre el mantel.', theme: 'picnic', seed: 37,
      waves: 18, food: 400, lives: 20, budget: 7, growth: 1.125, hp: 0.92, hpGrow: 0.04, bossHp: 0.75,
      paths: [
        [[-1, 3], [2, 3], [4.2, 4.8], [6.4, 6.4], [8.8, 6.6], [10, 9], [12.2, 9.2], [13, 6.8], [13, 4.4], [15, 3.4], [16.4, 5.4], [16, 7.8], [18, 9]],
        [[20, 1], [16, 0.8], [12, 1], [9.4, 2.4], [8.8, 4.6], [8.8, 6.6], [10, 9], [12.2, 9.2], [13, 6.8], [13, 4.4], [15, 3.4], [16.4, 5.4], [16, 7.8], [18, 9]],
      ], nest: [18, 9],
      grietas: [[[4.2, 4.8], [3.4, 7.4], [1.6, 8.8], [-2.6, 9]], [[4.2, 4.8], [5.4, 2.4], [5, -2.4]], [[10, 9], [8.6, 11], [8.8, 14]]],
      intro: { termita: 1, mosca: 2, saltamontes: 3, escarabajo: 4, avispa: 6, oruga: 7, caracol: 9, arana: 11, mantis: 16 }, bosses: { 9: 'sapo', 14: 'lagartija', 18: 'pajaro' },
      obstacles: [['sandwich', 4, 8], ['galleta', 6, 9], ['fresa', 11, 6], ['fresa', 7, 3], ['galleta', 18, 5], ['fresa', 2, 0]],
    },
    {
      id: 'bosque', name: 'Bosque nocturno', desc: 'Te rodean por ambos lados. Sin piedad.', theme: 'bosque', seed: 53,
      waves: 22, food: 620, lives: 20, budget: 7, growth: 1.12, hp: 0.86, hpGrow: 0.04, bossHp: 0.5,
      paths: [
        [[-1, 1.2], [3, 1], [5.6, 2], [5.2, 4.2], [2.6, 4.8], [1.8, 7], [3.4, 9], [6, 8.8], [7.4, 6.8], [10, 6]],
        [[20, 10], [17, 10.2], [14.4, 9.6], [14.6, 7.6], [17, 7], [18, 4.8], [16.6, 2.4], [13.8, 2.6], [12.8, 5], [10, 6]],
      ], nest: [10, 6],
      grietas: [[[5.6, 2], [8, 1.4], [8.6, -2.4]], [[6, 8.8], [7.8, 10.6], [7.6, 14]], [[16.6, 2.4], [18, 0.8], [18.4, -2.4]], [[1.8, 7], [0, 7.4], [-2.6, 7]]],
      intro: { termita: 1, mosca: 1, saltamontes: 2, escarabajo: 3, avispa: 5, oruga: 6, caracol: 8, arana: 11, mantis: 13 }, bosses: { 10: 'sapo', 14: 'lagartija', 18: 'pajaro', 22: 'oso' },
      obstacles: [['hongo', 0, 6], ['hongo', 16, 5], ['piedra', 11, 3], ['hoja', 4, 6], ['hongo', 9, 9], ['piedra', 9, 3]],
    },
    {
      id: 'cocina', name: 'Cocina de noche', desc: 'El sendero se divide, y a veces alguien enciende la luz.', theme: 'cocina', seed: 67,
      waves: 20, food: 450, lives: 20, budget: 7.5, growth: 1.14, hp: 0.95, hpGrow: 0.04, bossHp: 0.6,
      paths: [
        [[-1, 6], [2, 6], [4.2, 4.6], [5, 2.4], [7.8, 1.6], [10.4, 2.8], [11.4, 4.8], [13.2, 6], [15.2, 7.6], [17.4, 6.6], [17.6, 4.6], [17, 3]],
        [[-1, 6], [2, 6], [4.2, 7.4], [5, 9.6], [7.8, 10.2], [10.4, 9.2], [11.4, 7.2], [13.2, 6], [15.2, 7.6], [17.4, 6.6], [17.6, 4.6], [17, 3]],
      ], nest: [17, 3],
      grietas: [[[5, 2.4], [3.4, 1.2], [1.4, 0.6], [-2.6, 0.2]], [[10.4, 9.2], [12.2, 10.4], [12.8, 14]], [[17.4, 6.6], [18.8, 8.2], [22, 9]]],
      intro: { termita: 1, mosca: 2, cucaracha: 3, escarabajo: 5, oruga: 7, avispa: 9, arana: 11, bombardero: 12 }, bosses: { 8: 'lagartija', 14: 'lagartija', 20: 'gato' },
      luz: { every: 15, warn: 1.2, still: 1.8, run: 1.6, runT: 2.6 },
      obstacles: [['garbanzo', 2, 4], ['galleta', 7, 4], ['sandwich', 7, 8], ['fresa', 13, 4], ['garbanzo', 9, 11], ['fresa', 9, 5]],
    },
    {
      id: 'tronco', name: 'Tronco podrido', desc: 'Los túneles protegen a los invasores.', theme: 'tronco', seed: 83,
      waves: 20, food: 480, lives: 20, budget: 7.5, growth: 1.13, hp: 0.9, hpGrow: 0.04, bossHp: 0.48,
      paths: [[[-1, 9.4], [2, 9.4], [4, 8], [4.2, 5], [4.6, 2.6], [6.8, 1.6], [9, 2.8], [9.4, 5.6], [9.6, 8.4], [11.6, 9.8], [13.8, 8.6], [14.2, 5.6], [14.6, 2.8], [16.8, 2.2], [18, 4.4], [18, 8]]], nest: [18, 8],
      tuneles: [[[4.1, 6.9], [4.3, 3.9]], [[9.2, 4], [9.5, 7.4]], [[14, 7.4], [14.4, 3.8]]],
      grietas: [[[4.6, 2.6], [2.8, 1.6], [0.4, 1.8], [-2.6, 1]], [[11.6, 9.8], [12, 11.2], [11.6, 14]]],
      intro: { termita: 1, mosca: 2, escarabajo: 4, ciempies: 5, oruga: 7, avispa: 9, arana: 11, pelotero: 13 }, bosses: { 8: 'sapo', 14: 'lagartija', 20: 'pajaro' },
      obstacles: [['resina', 2, 7], ['hongo', 7, 4], ['piedra', 11, 7], ['resina', 9, 10], ['hoja', 6, 10], ['piedra', 16, 5]],
    },
    {
      id: 'hormiguero', name: 'Dentro del hormiguero', desc: 'Los invasores excavan nuevas entradas hacia la reina.', theme: 'hormiguero', seed: 97,
      waves: 24, food: 560, lives: 20, budget: 7.4, growth: 1.12, hp: 0.86, hpGrow: 0.04, bossHp: 0.45,
      paths: [
        [[-1, 2], [2, 1.6], [5, 1.4], [7, 2.6], [6.2, 4.3], [4, 4.6], [2.6, 5.8], [4, 7], [7, 6.4], [10, 6]],
        [[20, 10], [18, 10.4], [15, 10.6], [13, 9.4], [13.8, 7.7], [16, 7.4], [17.4, 6.2], [16, 5], [13, 5.6], [10, 6]],
        [[-1, 10], [2, 10.2], [4.4, 9.4], [6.8, 10.4], [9.2, 9.8], [10, 8.4], [10, 6]],
        [[20, 2], [18, 1.8], [15.6, 2.6], [13.2, 1.6], [10.8, 2.2], [10, 3.6], [10, 6]],
      ], nest: [10, 6], abre: [1, 4, 9, 14], reina: 0.5,
      grietas: [[[2.6, 5.8], [1, 6.4], [-2.6, 6.2]], [[17.4, 6.2], [19, 5.6], [22.4, 5.8]]],
      intro: { termita: 1, escarabajo: 2, mosca: 3, cucaracha: 5, saltamontes: 7, avispa: 9, oruga: 11, arana: 13, caracol: 15, mantis: 17, bombardero: 19 }, bosses: { 12: 'sapo', 24: 'oso' },
      obstacles: [['hongo', 5, 3], ['piedra', 14, 9], ['resina', 8, 8], ['hongo', 12, 3], ['piedra', 4, 8], ['resina', 15, 4]],
    },
  ];
  for (const m of EOA.MAPS) { m.paths = m.paths.map((p) => EOA.smooth(p)); m.grietas = m.grietas.map((p) => EOA.smooth(p)); if (m.river) m.river.pts = EOA.smooth(m.river.pts); }
})(typeof globalThis !== 'undefined' ? globalThis : window);
