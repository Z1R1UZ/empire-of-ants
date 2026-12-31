/* Efectos y música chiptune sintetizados con WebAudio: sin archivos de sonido. */
(function (root) {
  'use strict';
  const EOA = root.EOA;
  let ac = null, sfx, mus, noiseBuf, timer = null, next = 0, step = 0, mode = 'calma';
  const last = {};
  const A = (EOA.audio = { sound: true, music: true });
  A.unlock = function () {
    if (!ac) {
      const C = root.AudioContext || root.webkitAudioContext; if (!C) return;
      ac = new C(); sfx = ac.createGain(); mus = ac.createGain(); sfx.connect(ac.destination); mus.connect(ac.destination);
      noiseBuf = ac.createBuffer(1, ac.sampleRate * 0.5, ac.sampleRate);
      const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      A.apply(); next = ac.currentTime + 0.1; timer = setInterval(schedule, 60);
    }
    if (ac.state === 'suspended' && !document.hidden) ac.resume();
  };
  A.apply = function () { if (ac) { sfx.gain.value = A.sound ? 0.22 : 0; mus.gain.value = A.music ? 0.07 : 0; } };
  A.mode = (m) => { mode = m; };
  function tone(f0, f1, t, type = 'square', v = 0.5, at = ac.currentTime, out = sfx) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, at); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), at + t);
    g.gain.setValueAtTime(v, at); g.gain.exponentialRampToValueAtTime(0.001, at + t);
    o.connect(g).connect(out); o.start(at); o.stop(at + t + 0.02);
  }
  function hiss(t, v, freq, at = ac.currentTime, out = sfx) {
    const s = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter();
    s.buffer = noiseBuf; f.type = 'bandpass'; f.frequency.value = freq; g.gain.setValueAtTime(v, at); g.gain.exponentialRampToValueAtTime(0.001, at + t);
    s.connect(f).connect(g).connect(out); s.start(at); s.stop(at + t);
  }
  const arp = (n, d, v = 0.4) => n.forEach((f, i) => tone(f, f, 0.16, 'square', v, ac.currentTime + i * d));
  const S = {
    piedra: () => tone(420, 260, 0.05, 'square', 0.18), seda: () => tone(700, 1100, 0.08, 'triangle', 0.3), acido: () => tone(300, 620, 0.08, 'sawtooth', 0.14),
    fuego: () => hiss(0.18, 0.35, 500), aguijon: () => { tone(1500, 200, 0.12, 'sawtooth', 0.25); }, bite: () => hiss(0.05, 0.45, 2200),
    boom: () => { hiss(0.28, 0.9, 240); tone(150, 45, 0.22, 'triangle', 0.6); }, die: () => tone(340, 90, 0.11, 'square', 0.28),
    boss: () => { hiss(0.5, 1, 180); arp([523, 659, 784, 1047], 0.09); }, build: () => { hiss(0.08, 0.5, 700); tone(180, 300, 0.09, 'square', 0.35); },
    upgrade: () => arp([440, 554, 659, 880], 0.055), sell: () => arp([660, 440], 0.07), click: () => tone(620, 620, 0.03, 'square', 0.2), no: () => tone(150, 110, 0.14, 'square', 0.35),
    leak: () => { tone(220, 60, 0.35, 'sawtooth', 0.6); }, wave: () => arp([262, 330, 392], 0.09), bossWave: () => arp([196, 185, 175, 165], 0.16, 0.6), clear: () => arp([523, 659, 784], 0.08),
    win: () => arp([523, 523, 659, 784, 659, 784, 1047], 0.13, 0.5), lose: () => arp([392, 370, 349, 330, 262], 0.2, 0.5), drop: () => { tone(900, 120, 0.3, 'sine', 0.8); hiss(0.35, 0.6, 900); }, power: () => arp([330, 494, 659], 0.06),
    rueda: () => { hiss(0.6, 0.8, 160); tone(90, 60, 0.5, 'triangle', 0.5); }, rama: () => { hiss(0.12, 0.8, 900); tone(200, 80, 0.14, 'square', 0.3); }, migas: () => hiss(0.2, 0.5, 2600), jugo: () => { tone(260, 90, 0.2, 'sine', 0.7); hiss(0.18, 0.5, 700); }, esporas: () => hiss(0.5, 0.45, 1500), crumble: () => hiss(0.22, 0.7, 320),
    excava: () => { for (let i = 0; i < 4; i++) setTimeout(() => { hiss(0.09, 0.5, 420); tone(95 + i * 8, 60, 0.09, 'triangle', 0.35); }, i * 170); }, abre: () => { hiss(0.6, 0.9, 300); tone(90, 38, 0.5, 'triangle', 0.7); },
    parpadeo: () => { hiss(0.05, 0.4, 3200); setTimeout(() => hiss(0.05, 0.4, 3600), 260); }, luz: () => { hiss(0.04, 0.9, 2400); tone(1500, 900, 0.05, 'square', 0.25); },
    acecha: () => { tone(70, 52, 0.9, 'sawtooth', 0.35); hiss(0.7, 0.35, 140); }, golpe: () => { hiss(0.22, 1, 260); tone(120, 40, 0.3, 'triangle', 0.8); }, suelta: () => arp([392, 523, 659], 0.06, 0.5),
    atrapa: () => { hiss(0.08, 0.9, 2600); tone(720, 160, 0.16, 'square', 0.45); }, libera: () => { tone(260, 620, 0.16, 'triangle', 0.55); },
    bolarota: () => { hiss(0.22, 0.9, 520); tone(150, 55, 0.2, 'triangle', 0.6); },
    forraje: () => tone(880, 1180, 0.07, 'triangle', 0.22), carga: () => { hiss(0.5, 0.35, 2800); }, rocia: () => { hiss(0.35, 1, 1900); tone(300, 90, 0.2, 'sawtooth', 0.35); }, estalla: () => { hiss(0.3, 0.9, 900); tone(200, 60, 0.22, 'square', 0.4); },
    disable: () => tone(500, 120, 0.2, 'triangle', 0.6),
  };
  A.play = function (n) {
    if (!ac || !A.sound || !S[n] || ac.state !== 'running') return;
    if (ac.currentTime - (last[n] || -1) < 0.05) return; last[n] = ac.currentTime; S[n]();
  };
  /* Música: bajo + arpegio en la menor; durante la oleada suma percusión y tempo */
  const CH = [[57, 60, 64], [53, 57, 60], [55, 59, 62], [52, 55, 59], [57, 60, 64], [50, 53, 57], [52, 56, 59], [57, 60, 64]];
  const MEL = [76, 0, 72, 74, 0, 72, 69, 0, 72, 0, 69, 67, 0, 69, 65, 0, 74, 0, 71, 67, 0, 71, 74, 0, 71, 0, 67, 64, 0, 67, 71, 0];
  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
  function schedule() {
    if (!ac || ac.state !== 'running') return;
    if (next < ac.currentTime - 0.3) next = ac.currentTime + 0.05;
    const fight = mode === 'batalla', d = fight ? 0.135 : 0.175;
    while (next < ac.currentTime + 0.2) {
      if (A.music) {
        const c = CH[(step >> 3) % 8], i = step & 7;
        if (i % 2 === 0) tone(hz(c[0] - 12), hz(c[0] - 12), d * 1.6, 'triangle', 1, next, mus);
        tone(hz(c[step % 3]), hz(c[step % 3]), d, 'square', 0.22, next, mus);
        const m = MEL[step % 32]; if (m && (step >> 5) % 2) tone(hz(m), hz(m), d * 1.8, 'square', 0.4, next, mus);
        if (fight) { if (i % 4 === 0) tone(130, 40, 0.1, 'sine', 1.6, next, mus); if (i % 4 === 2) hiss(0.06, 1, 3000, next, mus); }
      }
      next += d; step++;
    }
  }
  document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : ac.resume(); });
})(window);
