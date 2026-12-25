// 소리: 전부 WebAudio 로 합성 (배경음악 2곡 · 관중 · 효과음). 파일 없음
(() => {
const FB = window.FB; let C = null, bus, sfx, bgm, crowd, noiseBuf, cur = null, timer = 0, crowdLv = 0;
const S = FB.sound = {};
const now = () => C.currentTime;
S.unlock = () => {
  if (C) { if (C.state !== 'running') C.resume(); return; }
  try { C = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
  bus = C.createDynamicsCompressor(); bus.threshold.value = -14; bus.ratio.value = 5; bus.connect(C.destination);
  sfx = C.createGain(); sfx.connect(bus); bgm = C.createGain(); bgm.connect(bus);
  noiseBuf = C.createBuffer(1, C.sampleRate * 2, C.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  // 관중 웅성거림
  crowd = C.createGain(); crowd.gain.value = 0; const n = C.createBufferSource(); n.buffer = noiseBuf; n.loop = true; const f = C.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 620; f.Q.value = .5; const l = C.createOscillator(), lg = C.createGain(); l.frequency.value = .35; lg.gain.value = 180; l.connect(lg); lg.connect(f.frequency); l.start(); n.connect(f); f.connect(crowd); crowd.connect(sfx); n.start();
  S.volume(); C.resume(); if (S.want) S.music(S.want);
};
S.volume = () => { if (!C) return; sfx.gain.value = FB.save.opt.sfx * .8; bgm.gain.value = FB.save.opt.bgm * .42; };
S.suspend = on => { if (C) on ? C.suspend() : C.resume(); };
const env = (g, t, a, v, d) => { g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); };
function tone(t, f0, f1, d, v, type = 'sine', out = sfx, a = .004) { const o = C.createOscillator(), g = C.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d); env(g, t, a, v, d); o.connect(g); g.connect(out); o.start(t); o.stop(t + d + a + .05); }
function noise(t, d, v, type, f0, f1 = f0, q = .8, out = sfx, a = .003) { const n = C.createBufferSource(), f = C.createBiquadFilter(), g = C.createGain(); n.buffer = noiseBuf; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + d); env(g, t, a, v, d); n.connect(f); f.connect(g); g.connect(out); n.start(t, Math.random()); n.stop(t + d + a + .05); }
const FX = {
  tap: t => { tone(t, 880, 1320, .06, .18, 'triangle'); noise(t, .03, .08, 'highpass', 4000); },
  back: t => tone(t, 620, 380, .09, .18, 'triangle'),
  open: t => { [523, 784, 1047].forEach((f, i) => tone(t + i * .045, f, f, .12, .13, 'triangle')); },
  buy: t => { [784, 988, 1175, 1568].forEach((f, i) => tone(t + i * .06, f, f, .16, .16, 'square')); noise(t, .2, .06, 'highpass', 6000); },
  coin: t => { tone(t, 1319, 1319, .05, .12, 'square'); tone(t + .05, 1760, 1760, .14, .12, 'square'); },
  deny: t => { tone(t, 200, 160, .14, .22, 'square'); tone(t + .1, 160, 130, .16, .2, 'square'); },
  up: t => { [392, 523, 659, 784, 1047].forEach((f, i) => tone(t + i * .07, f, f * 1.01, .22, .15, 'sawtooth')); },
  choice: t => { tone(t, 330, 990, .16, .16, 'sawtooth'); noise(t, .22, .16, 'bandpass', 700, 3600, 1.4); tone(t + .16, 1320, 1320, .3, .1, 'triangle'); },
  kick: t => { tone(t, 190, 58, .13, .75); noise(t, .06, .4, 'lowpass', 2400); },
  tapball: t => { tone(t, 230, 120, .05, .16); noise(t, .02, .09, 'lowpass', 1800); },
  pass: t => { tone(t, 230, 90, .09, .45); noise(t, .05, .22, 'lowpass', 1800); },
  shot: t => { tone(t, 240, 42, .24, 1); noise(t, .12, .6, 'lowpass', 3400, 900); noise(t + .03, .5, .3, 'bandpass', 2600, 420, 1.2); },
  bounce: t => tone(t, 170, 90, .06, .2),
  wall: t => { noise(t, .12, .34, 'lowpass', 900); tone(t, 110, 70, .12, .35); },
  whoosh: t => noise(t, .3, .36, 'bandpass', 400, 3200, 1.1),
  slide: t => noise(t, .42, .32, 'bandpass', 1800, 500, .7),
  hit: t => { tone(t, 130, 44, .18, .85); noise(t, .1, .5, 'lowpass', 2200); },
  steal: t => { tone(t, 420, 880, .1, .2, 'square'); tone(t + .08, 1100, 1100, .14, .15, 'square'); },
  save: t => { tone(t, 150, 50, .2, .9); noise(t, .16, .6, 'lowpass', 1500); tone(t + .05, 990, 990, .3, .12, 'triangle'); },
  post: t => { [1480, 2210, 2960].forEach((f, i) => tone(t, f, f * .995, .9 - i * .2, .24 - i * .05, 'triangle')); tone(t, 180, 80, .1, .5); },
  whistle: t => { [0, .16].forEach((d, k) => { const o = C.createOscillator(), l = C.createOscillator(), lg = C.createGain(), g = C.createGain(); o.type = 'square'; o.frequency.value = 2350; l.frequency.value = 38; lg.gain.value = 120; l.connect(lg); lg.connect(o.frequency); env(g, t + d, .01, .1, k ? .38 : .1); o.connect(g); g.connect(sfx); o.start(t + d); l.start(t + d); o.stop(t + d + .5); l.stop(t + d + .5); }); },
  charge: t => { tone(t, 80, 620, .7, .3, 'sawtooth', sfx, .3); noise(t, .8, .3, 'bandpass', 300, 5200, 2, sfx, .5); },
  cutin: t => { noise(t, .28, .6, 'bandpass', 5000, 500, .9); tone(t + .05, 60, 44, .6, .9); [220, 277, 330, 440].forEach(f => tone(t + .06, f, f, .7, .1, 'sawtooth')); },
  ult: t => { tone(t, 90, 30, .9, 1); noise(t, .9, .8, 'lowpass', 5200, 220); [523, 659, 784, 1047].forEach((f, i) => tone(t + .04 * i, f, f * 1.5, .5, .1, 'sawtooth')); },
  crash: t => { tone(t, 95, 28, .5, 1); noise(t, .5, .9, 'lowpass', 2600, 300); for (let i = 0; i < 7; i++) noise(t + .05 + i * .055, .05, .3 - i * .03, 'bandpass', 900 + (i * 733) % 1500, 500, 1.4); },
  clang: t => { [410, 623, 977, 1510, 2240].forEach((f, i) => tone(t, f, f * .992, 1.1 - i * .15, .2 - i * .025, i % 2 ? 'square' : 'triangle')); tone(t, 120, 50, .25, .9); noise(t, .08, .6, 'highpass', 3000); },
  blazeup: t => { noise(t, 1.0, .7, 'bandpass', 260, 2400, .7, sfx, .12); tone(t, 110, 440, .5, .3, 'sawtooth'); [659, 880, 1319].forEach((f, i) => tone(t + .1 + i * .07, f, f * 1.12, .4, .09, 'sawtooth')); },
  gust: t => { noise(t, 1.1, .8, 'bandpass', 380, 2900, 2.2, sfx, .1); noise(t + .15, .8, .45, 'bandpass', 2600, 500, 3); tone(t, 180, 60, .4, .6); },
  petal: t => { [1319, 1760, 2093, 2637].forEach((f, i) => tone(t + i * .045, f, f, .3, .07, 'sine')); noise(t, .18, .28, 'highpass', 5200, 2400); },
  ice: t => { [1800, 2400, 3100, 3900].forEach((f, i) => tone(t + i * .05, f, f * .9, .4, .1, 'triangle')); noise(t, .5, .3, 'highpass', 5000, 2500); },
  slow: t => { tone(t, 700, 90, .8, .35, 'sine'); tone(t, 705, 88, .8, .2, 'triangle'); },
  goal: t => { [392, 523, 659, 784].forEach((f, i) => { tone(t + i * .1, f, f, .5, .17, 'sawtooth'); tone(t + i * .1, f / 2, f / 2, .5, .14, 'square'); }); [523, 659, 784, 1047].forEach(f => tone(t + .45, f, f, 1.2, .12, 'sawtooth')); tone(t, 110, 35, .5, 1); noise(t, 2.4, .5, 'bandpass', 900, 1500, .4, sfx, .3); },
  lose: t => { [440, 392, 349, 294].forEach((f, i) => tone(t + i * .18, f, f * .98, .4, .16, 'triangle')); },
  win: t => { [[523, 0], [523, .14], [523, .28], [698, .42], [659, .7], [698, .84], [784, .98], [1047, 1.2]].forEach(([f, d]) => { tone(t + d, f, f, .34, .16, 'square'); tone(t + d, f / 2, f / 2, .34, .14, 'sawtooth'); }); },
  star: t => { tone(t, 1047, 2093, .2, .2, 'triangle'); tone(t + .1, 1568, 1568, .4, .14, 'triangle'); noise(t, .1, .12, 'highpass', 6000); },
  count: t => tone(t, 1200, 1200, .03, .06, 'square'),
  cheer: t => noise(t, 1.8, .45, 'bandpass', 800, 1300, .4, sfx, .25),
  ooh: t => noise(t, 1.0, .35, 'bandpass', 700, 380, .7, sfx, .12)
};
S.play = n => { if (C && FX[n] && C.state === 'running') FX[n](now() + .002); };
S.crowd = v => { crowdLv = v; if (C) crowd.gain.setTargetAtTime(v * .2, now(), .5); };
S.buzz = ms => { try { if (FB.save.opt.vib && navigator.vibrate) navigator.vibrate(ms); } catch (e) { /* 지원 안 함 */ } };

// ---- 배경음악: 16분음표 시퀀서 ----
const N = m => 440 * Math.pow(2, (m - 69) / 12);
const SONG = {
  menu: { bpm: 112, ch: [[57, 60, 64, 67], [53, 57, 60, 64], [48, 55, 60, 64], [55, 59, 62, 67]], lead: '7..5..4.5...2...7..5..9.7.......4..5..7.9...7...5..4..2.0.......', drums: ['x.....x...x.....', '....x.......x..x', 'x.x.x.x.x.x.x.xx'] },
  match: { bpm: 148, ch: [[52, 55, 59, 64], [52, 55, 59, 64], [48, 55, 60, 64], [50, 57, 62, 66]], lead: '0.0.3.0.5.4.3...0.0.3.0.7.5.3.5.0.0.3.0.5.4.3...8.7.5.3.5...7...', drums: ['x...x...x...x.x.', '....x.......x...', 'xxxxxxxxxxxxxxxx'] }
};
const SCALE = [0, 2, 3, 5, 7, 8, 10, 12, 14, 15];
let step = 0, nextT = 0;
function tick() {
  if (!C || !cur) return; const s = SONG[cur], dt = 60 / s.bpm / 4; if (nextT < now() - .3) nextT = now() + .05;
  while (nextT < now() + .16) {
    const t = nextT, i = step % 16, bar = Math.floor(step / 16) % 4, ch = s.ch[bar], hot = cur === 'match';
    if (s.drums[0][i] === 'x') tone(t, 150, 42, .16, .85, 'sine', bgm); if (s.drums[1][i] === 'x') { noise(t, .13, .42, 'highpass', 1500, 1200, .7, bgm); tone(t, 220, 140, .08, .25, 'triangle', bgm); } if (s.drums[2][i] === 'x') noise(t, .03, i % 4 ? .07 : .12, 'highpass', 8000, 8000, .7, bgm);
    if (hot ? i % 2 === 0 : [0, 3, 6, 10, 12].includes(i)) { const o = C.createOscillator(), f = C.createBiquadFilter(), g = C.createGain(), n = N(ch[0] - 12 + (i % 8 === 6 ? 12 : 0)); o.type = 'sawtooth'; o.frequency.value = n; f.type = 'lowpass'; f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(180, t + dt * 1.8); env(g, t, .004, .42, dt * 1.7); o.connect(f); f.connect(g); g.connect(bgm); o.start(t); o.stop(t + dt * 2.2); }
    if (i % 2 === (hot ? 1 : 0)) tone(t, N(ch[(i / 2 | 0) % 4] + 12), N(ch[(i / 2 | 0) % 4] + 12), dt * 1.3, hot ? .07 : .1, 'square', bgm);
    if (i === 0) ch.forEach(m => tone(t, N(m), N(m), dt * 14, .05, 'sawtooth', bgm, .08));
    const L = s.lead[step % 64]; if (L && L !== '.' && (step >> 6) % 2 === 1) { const f = N((hot ? 64 : 69) + SCALE[+L]); tone(t, f, f, dt * 2.4, .13, 'sawtooth', bgm, .01); tone(t, f * 1.006, f * 1.006, dt * 2.4, .08, 'square', bgm, .01); }
    nextT += dt; step++;
  }
}
S.music = n => { S.want = n; if (!C) return; if (cur === n) return; cur = n; step = 0; nextT = now() + .08; clearInterval(timer); if (n) timer = setInterval(tick, 40); };
})();
