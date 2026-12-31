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
        { arm: 'Ballesta de cuatro espinas', name: 'Honda veloz', desc: 'Dispara más del doble de rápido.', rate: 2.2 },
        { arm: 'Arco largo de sauce', name: 'Exploradora', desc: 'Hormigas vecinas: +20% daño y +15% alcance.', dmg: 1.4, aura: { dmg: 1.2, range: 1.15 } },
      ],
    },
    soldado: {
      name: 'Soldado', cost: 80, range: 42, rate: 1.25, dmg: 17, air: false, melee: 2,
      desc: 'Golpea a 2 enemigos a la vez. No alcanza voladores.',
      arms: ['Lanza de espina', 'Lanza doble y escudo de pistacho', 'Hacha de pedernal'],
      specs: [
        { arm: 'Maza de bellota', name: 'Mandíbula trampa', desc: 'Golpe brutal: daño x2,3.', dmg: 2.3 },
        { arm: 'Sables de espina', name: 'Legionaria', desc: 'Golpea a todos los que tenga cerca.', dmg: 1.2, rate: 1.25, melee: 99 },
      ],
    },
    tejedora: {
      name: 'Tejedora', cost: 90, range: 62, rate: 0.8, dmg: 3, air: true, shot: 'seda', speed: 190, splash: 18, slow: { f: 0.55, t: 1.8 },
      desc: 'Su seda frena a los enemigos en grupo.',
      arms: ['Ovillo de seda', 'Cetro de seda', 'Lanzarredes'],
      specs: [
        { arm: 'Gran lanzarredes', name: 'Seda pegajosa', desc: 'Frena un 70% en un área mayor.', splash: 1.6, slow: { f: 0.3, t: 2.4 } },
        { arm: 'Atrapasueños de telaraña', name: 'Red trampa', desc: '30% de probabilidad de inmovilizar.', dmg: 3, stun: { p: 0.3, t: 1.3 } },
      ],
    },
    acida: {
      name: 'Ácida', cost: 100, range: 74, rate: 0.9, dmg: 6, air: true, shot: 'acido', speed: 180, poison: { dps: 9, t: 3 },
      desc: 'Veneno que ignora la coraza.',
      arms: ['Gota ácida', 'Cerbatana de caña', 'Cañón de campanilla'],
      specs: [
        { arm: 'Cañón de orquídea', name: 'Corrosiva', desc: 'Anula la coraza y suma 30% al daño recibido.', dmg: 1.5, poison: 1.4, corrode: true },
        { arm: 'Soplador de esporas', name: 'Nube tóxica', desc: 'El veneno alcanza a todo un grupo.', splash: 30, poison: 1.3 },
      ],
    },
    fuego: {
      name: 'De fuego', cost: 150, range: 64, rate: 0.7, dmg: 22, air: false, shot: 'fuego', speed: 150, splash: 26,
      desc: 'Explosión en área. No alcanza voladores.',
      arms: ['Antorcha de resina', 'Catapulta de cáscara', 'Mortero de nuez'],
      specs: [
        { arm: 'Gran mortero de nogal', name: 'Explosiva', desc: 'Más daño y un radio mucho mayor.', dmg: 1.6, splash: 1.5 },
        { arm: 'Antorchas gemelas', name: 'Brasas', desc: 'Deja a los enemigos ardiendo.', dmg: 1.1, burn: { dps: 32, t: 3 } },
      ],
    },
    bala: {
      name: 'Bala', cost: 200, range: 132, rate: 0.4, dmg: 70, air: true, shot: 'aguijon', speed: 420, pierce: true,
      desc: 'Aguijón de largo alcance. Atraviesa corazas.',
      arms: ['Ballesta de mano', 'Ballesta reforzada', 'Balista de espino'],
      specs: [
        { arm: 'Gran balista de aguijón', name: 'Aguijón letal', desc: 'El golpe más fuerte: daño x2,2.', dmg: 2.2 },
        { arm: 'Balista doble', name: 'Neurotóxica', desc: 'Más rápida y aturde a su presa.', rate: 1.4, dmg: 1.2, stun: { p: 1, t: 0.8 } },
      ],
    },
    pastora: {
      name: 'Pastora', cost: 120, range: 40, rate: 0, dmg: 0, income: [26, 40, 58], max: 4,
      desc: 'Cría pulgones: da comida al final de cada oleada. Máximo 4.',
      arms: ['Cayado y un pulgón', 'Dos pulgones y melaza', 'Corral florido'],
      specs: [
        { arm: 'Gran rebaño', name: 'Gran rebaño', desc: 'Produce casi el doble de comida.', income: 1.8 },
        { arm: 'Reserva de néctar', name: 'Néctar real', desc: 'Cura 1 al nido por oleada. Vecinas +20% cadencia.', heal: 1, aura: { rate: 1.2 } },
      ],
    },
  };
  EOA.TOWER_ORDER = ['obrera', 'soldado', 'tejedora', 'acida', 'fuego', 'bala', 'pastora'];
  EOA.UPGRADE = { dmg: 1.6, rate: 1.1, range: 1.07, cost: [0.8, 1.3, 2.2] };
  EOA.SELL = 0.7;

  /* threat: cuánto presupuesto de oleada consume. dmg: daño al nido. */
  EOA.ENEMIES = {
    termita:     { name: 'Termita', hp: 24, speed: 36, reward: 4, dmg: 1, threat: 1, gap: 0.55, desc: 'Débil, pero nunca viene sola.' },
    mosca:       { name: 'Mosca', hp: 26, speed: 50, reward: 5, dmg: 1, threat: 1.5, gap: 0.7, fly: true, desc: 'Vuela en línea recta hasta el nido.' },
    saltamontes: { name: 'Saltamontes', hp: 58, speed: 30, reward: 8, dmg: 1, threat: 2.6, gap: 0.9, leap: { cd: 2.6, dist: 44, t: 0.35 }, desc: 'Avanza a grandes saltos.' },
    escarabajo:  { name: 'Escarabajo', hp: 120, speed: 22, reward: 14, dmg: 2, threat: 5, gap: 1.3, armor: 7, desc: 'Coraza dura: usa veneno o aguijones.' },
    oruga:       { name: 'Oruga', hp: 170, speed: 19, reward: 12, dmg: 2, threat: 6.5, gap: 1.5, hatch: 'mariposa', desc: 'Al caer se transforma en mariposa.' },
    mariposa:    { name: 'Mariposa', hp: 60, speed: 34, reward: 6, dmg: 1, threat: 3, gap: 0.9, fly: true, desc: 'Sale de la oruga derrotada y vuela.' },
    avispa:      { name: 'Avispa', hp: 95, speed: 42, reward: 13, dmg: 2, threat: 4.8, gap: 1, armor: 2, fly: true, desc: 'Voladora rápida y resistente.' },
    caracol:     { name: 'Caracol', hp: 280, speed: 13, reward: 24, dmg: 3, threat: 9, gap: 2.4, armor: 4, regen: 4, noSlow: true, desc: 'Se regenera y la seda no lo frena.' },
    arana:       { name: 'Araña', hp: 480, speed: 24, reward: 38, dmg: 4, threat: 15, gap: 3, disable: { cd: 5, r: 80, t: 3, n: 1 }, desc: 'Envuelve hormigas en su telaraña.' },
    sapo:        { name: 'Sapo', hp: 1500, speed: 11, reward: 120, dmg: 10, threat: 45, gap: 6, boss: true, leap: { cd: 4, dist: 50, t: 0.5 }, disable: { cd: 6, r: 90, t: 4, n: 1 }, desc: 'Jefe. Salta y atrapa hormigas con la lengua.' },
    lagartija:   { name: 'Lagartija', hp: 2200, speed: 15, reward: 150, dmg: 10, threat: 60, gap: 6, boss: true, armor: 4, enrage: 1.9, desc: 'Jefe. Suelta la cola a media vida y acelera.' },
    pajaro:      { name: 'Pájaro', hp: 2000, speed: 10, reward: 170, dmg: 12, threat: 65, gap: 6, boss: true, fly: true, desc: 'Jefe volador. Prepara defensa aérea.' },
    oso:         { name: 'Oso hormiguero', hp: 7500, speed: 10, reward: 400, dmg: 20, threat: 160, gap: 9, boss: true, armor: 6, disable: { cd: 5, r: 105, t: 4, n: 3 }, desc: 'El gran enemigo. Su lengua paraliza a 3 hormigas.' },
  };

  EOA.POWERS = {
    enjambre:  { name: 'Enjambre', key: 'Q', cd: 45, desc: 'Un ejército sale del nido y muerde todo a su paso.' },
    rocio:     { name: 'Rocío', key: 'W', cd: 30, aim: true, r: 46, desc: 'Una gota gigante aplasta y frena un área.' },
    feromonas: { name: 'Feromonas', key: 'E', cd: 60, t: 8, desc: 'Todas atacan 60% más rápido durante 8 s.' },
  };

  /* Caminos en casillas. intro: oleada en la que aparece cada enemigo. */
  EOA.MAPS = [
    {
      id: 'jardin', name: 'El jardín', desc: 'Un solo sendero. Ideal para empezar.', theme: 'jardin', seed: 11,
      waves: 12, food: 180, lives: 20, budget: 7, growth: 1.23, hp: 1, hpGrow: 0.05,
      paths: [[[-1, 2], [5, 2], [5, 8], [10, 8], [10, 3], [15, 3], [15, 9], [18, 9]]], nest: [18, 9],
      intro: { termita: 1, mosca: 3, saltamontes: 5, escarabajo: 7, oruga: 9 }, bosses: { 12: 'sapo' },
      obstacles: [['piedra', 2, 5], ['hongo', 12, 6], ['hoja', 7, 5], ['flor', 17, 2], ['piedra', 8, 10], ['flor', 1, 10]],
    },
    {
      id: 'arroyo', name: 'El arroyo', desc: 'El agua limita dónde construir.', theme: 'arroyo', seed: 23,
      waves: 15, food: 200, lives: 20, budget: 8, growth: 1.22, hp: 1, hpGrow: 0.05, bossHp: 0.75,
      paths: [[[-1, 9], [4, 9], [4, 3], [13, 3], [13, 6], [7, 6], [7, 10], [16, 10], [16, 5], [18, 5]]], nest: [18, 5],
      river: { pts: [[9, -1], [9, 4], [11, 7], [11, 12]], w: 17 },
      intro: { termita: 1, mosca: 2, saltamontes: 3, escarabajo: 5, oruga: 7, avispa: 9, caracol: 11 }, bosses: { 8: 'sapo', 15: 'lagartija' },
      obstacles: [['hongo', 1, 6], ['piedra', 6, 1], ['hoja', 14, 8], ['flor', 18, 1], ['piedra', 2, 1]],
    },
    {
      id: 'picnic', name: 'El pícnic', desc: 'Dos entradas que se unen sobre el mantel.', theme: 'picnic', seed: 37,
      waves: 18, food: 380, lives: 20, budget: 7, growth: 1.125, hp: 0.95, hpGrow: 0.04, bossHp: 0.8,
      paths: [
        [[-1, 2], [4, 2], [4, 6], [9, 6], [9, 9], [12, 9], [12, 4], [15, 4], [15, 9], [18, 9]],
        [[20, 1], [9, 1], [9, 6], [9, 9], [12, 9], [12, 4], [15, 4], [15, 9], [18, 9]],
      ], nest: [18, 9],
      intro: { termita: 1, mosca: 2, saltamontes: 3, escarabajo: 4, avispa: 6, oruga: 7, caracol: 9, arana: 11 }, bosses: { 9: 'sapo', 14: 'lagartija', 18: 'pajaro' },
      obstacles: [['sandwich', 1, 8], ['galleta', 6, 9], ['fresa', 13, 7], ['fresa', 7, 3], ['galleta', 18, 5], ['fresa', 2, 0]],
    },
    {
      id: 'bosque', name: 'Bosque nocturno', desc: 'Te rodean por ambos lados. Sin piedad.', theme: 'bosque', seed: 53,
      waves: 22, food: 560, lives: 20, budget: 7, growth: 1.12, hp: 0.95, hpGrow: 0.045, bossHp: 0.55,
      paths: [
        [[-1, 1], [6, 1], [6, 4], [2, 4], [2, 9], [7, 9], [7, 6], [10, 6]],
        [[20, 10], [14, 10], [14, 8], [18, 8], [18, 2], [13, 2], [13, 6], [10, 6]],
      ], nest: [10, 6],
      intro: { termita: 1, mosca: 1, saltamontes: 2, escarabajo: 3, avispa: 5, oruga: 6, caracol: 8, arana: 11 }, bosses: { 10: 'sapo', 14: 'lagartija', 18: 'pajaro', 22: 'oso' },
      obstacles: [['hongo', 0, 6], ['hongo', 16, 5], ['piedra', 10, 1], ['hoja', 4, 6], ['hongo', 10, 10], ['piedra', 9, 3]],
    },
  ];
})(typeof globalThis !== 'undefined' ? globalThis : window);
