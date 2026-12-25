// 게임 진행: 저장 · 화면 전환 · 경기 연결(이벤트 → 카메라·소리·연출) · 조작
(() => {
const FB = window.FB, U = FB.ui, S = FB.sound, { clamp } = FB, $ = (s, e = document) => e.querySelector(s), R = Math.random, phone = $('#phone'), gl = $('#gl'), over = $('#over');
FB.load(); FB.growInit(); const save = FB.save, o0 = save.opt; if (!o0.sens) o0.sens = 'mid'; if (![30, 45, 60].includes(o0.len) || !save.v3) { o0.len = 45; save.v3 = 1; }
let V, Lb, G = null, last = 0, pend = null, Me; const store = () => FB.store();
const vol = () => { S.volume(save.opt); };

// ---- 크기 ----
const fit = () => { const b = phone.getBoundingClientRect(); V.resize(Math.round(phone.clientWidth), Math.round(phone.clientHeight)); return b; };

// ---- 경기 ----
const HAIR = [['#3c424a', '#363a41'], ['#b67547', '#363a42'], ['#dadbdd', ''], ['#dbdbdd', ''], ['#3c424b', '#363a41'], ['#7cc23c', ''], ['#c9a640', '#363a42'], ['#dbdcdd', '#363a42'], ['#3c424b', ''], ['#dadbdd', '']], ETC = ['#6b4630', '#23262f', '#8c5a3a', '#4d5a78', '#a8743a', '#5a3550', '#2f4a44'];
const ULT = { BY: 'meteor', HY: 'phantom', KIRA: 'meteor' }, ultOf = p => (ULT[p.body] && (/패스/.test(p.skillName) ? 'chrono' : /드리블|대시|일루전/.test(p.skillName) ? 'phantom' : ULT[p.body])); // 이름에 맞는 효과. 수비 기술은 공격 때 쓰지 않는다
function opponent(i) {
  const m = FB.MATCHES[i], t = m.team, hc = m.hair || HAIR[+m.art], named = {}, bodies = ['JAY', 'JW', 'KIRA', 'HY', 'BY'], hairs = FB.SLOTS.map((_, k) => ETC[(i * 3 + k * 2) % ETC.length]), nums = [1, 4, 7, 13, 17], names = {};
  t.players.forEach((p, k) => { const s = named[p.body] ? FB.SLOTS.slice().reverse().find(q => q !== 'JAY' && !named[q]) : p.body, j = FB.SLOTS.indexOf(s); named[s] = { name: p.name, skill: p.skillName, ult: ultOf(p), k }; hairs[j] = hc[k] || hairs[j]; nums[j] = p.number; names[s] = p.name; });
  [1, 2, 3].forEach(j => { const s = FB.SLOTS[j]; if (!named[s]) bodies[j] = ['BY', 'JW', 'KIRA', 'JW', 'BY'][(i + j) % 5]; }); return { named, kits: { ...FB.kitLook({ kit: t.kit, trim: t.trim, pat: m.pat }), name: t.name, bodies, hairs, nums, names } };
}
function play(i) {
  const mode = save.mode || 'choice'; if (!save.opt.auto && !save['help_' + mode]) { save['help_' + mode] = 1; store(); pend = i; return U.help(mode, 1); }
  FB.nat = FB.isNat(i); S.play('whoosh'); S.music(null); U.close(); U.vs(i); Lb.stop(); V.clear(); FB.clearPlayers(); const op = opponent(i); FB.loadBg(FB.venueOf(i));
  setTimeout(() => {
    const M = FB.createMatch({ tactic: save.tactic, plan: save.plan, boost: save.tb, stats: Object.fromEntries(FB.SLOTS.map(k => [k, FB.STAT.map((_, j) => FB.statOf(k, j))])), idx: i, draw: !!FB.leagueOf(i), mode, auto: !!save.opt.auto, half: save.opt.len, equip: { ...save.equip }, gauge: 40 + FB.coachPerk('gauge'), ...FB.growCfg(), opp: { ovr: FB.oppOvr(i), named: op.named, tactic: FB.OPFORM[FB.MATCHES[i].plan] || 'diamond', plan: { ...FB.planOf(FB.MATCHES[i].plan), power: FB.MATCHES[i].tour > 1 ? 'on' : 'off' } } });
    G = { M, i, mode, busy: true, slow: 1, slowT: 0, stop: 0, paused: false, op, t: 0, later: [], keys: {} }; FB.game = G; V.load(FB.venueOf(i), M, { us: { name: FB.usName(i) }, op: op.kits }); if (V.stadium.score) V.stadium.score(0, 0, FB.usName(i), op.kits.name); M.fastOk = () => mode !== 'direct' || M.cfg.auto; M.on = (t, d) => { const f = EV[t]; if (f) f(d); };
    V.setMode('intro'); V.snap(); S.crowd(.5);
    setTimeout(() => { if (!G || G.M !== M) return; U.hud(i, mode); bindPad(); U.big('전반전', FB.isNat(i) ? `${FB.TOURS[FB.MATCHES[i].tour].name} ${FB.MATCHES[i].round}` : FB.TOURS[FB.MATCHES[i].tour].sub, 0, 1.5, 54, 30); setTimeout(() => { if (!G || G.M !== M) return; G.busy = false; S.music('match'); M.kickoff('us'); }, 1500); }, 900);
  }, 1500);
}
const call = (p, t, o) => { if (isUs(p)) U.call(G.M.nm(p), t, o); }, spark = (p, c, n = 10, y = .5) => V.ps.burst(p.x, y, p.z, n, 3.6, c, .13, .36), slow = (v, t) => { G.slow = v; G.slowT = t; }, wait = (t, f) => G.later.push({ t, f }), isUs = p => p && p.side === 'us', cho = () => G.mode === 'choice' && !G.M.cfg.auto;
const fastOn = () => save.opt.fast && !!G && G.M.fastOk(); // 직접 조작은 늘 1배속, 자동일 때만 2배속
const shake = v => { V.shake = Math.max(V.shake, v); };
const cineLook = p => { const l = V.look(p.side, p.slot, { op: G.op.kits }); return l; };
function cine(p, kind, skill, go, q) { // q: 합체 필살기를 함께 쓰는 선수
  G.busy = true; $('.hud').style.visibility = 'hidden'; G.M.input.x = G.M.input.z = 0; U.eagle(false); U.clearFx(); V.showPaths(null); const o = { team: isUs(p) ? FB.usName(G.i) : G.op.kits.name, name: G.M.nm(p), name2: q && G.M.nm(q), skill }; const M = G.M;
  G.cine = FB.playCine(V, { look: cineLook(p), kind, flip: FB.lefty(p.slot), ...(q ? { look2: cineLook(q), flip2: FB.lefty(q.slot) } : {}), short: !isUs(p) || fastOn() }, e => U.cine(e, o), () => { G.cine = null; if (!G || G.M !== M) return; G.busy = false; const h = $('.hud'); if (h) h.style.visibility = ''; go(); });
}
const EV = {
  kickoff() { const h = $('.hud'); if (h) h.classList.remove('off'); V.setMode('follow', null); S.play('whistle'); G.M.P.forEach(p => { p.cel = null; }); V.rec = []; },
  choice(d) { const c = d, x = c.p.x, f = c.foe; G.choice = c; V.focus = { p: c.p, foe: c.foe, sit: c.sit, side: x > 3 ? -1 : x < -3 ? 1 : f && f.x > x ? -1 : 1 }; if (c.p.dir > 0 || c.kind === 'def') V.focus.side *= -1; V.setMode('choice', V.focus); V.showPaths(c.options); U.choice(c, cineLook(c.p)); },
  chosen(d) {
    U.choiceEnd(d.id); V.showPaths(null); const c = d.c, p = d.p, k = p.slot, def = c.kind === 'def', a = d.o.art, sh = /kick|header/.test(a), C = FB.SQUAD[k].color;
    const img = def && k !== 'JAY' ? { slide: 'tackle', poke: 'press', guard: 'delay' }[a] || 'block' : 'ult'; if (!fastOn()) U.cutin(`art/${img}-${k}.webp`, img === 'ult', FB.nameOf(k), d.o.name, C); S.play('cutin'); S.buzz(20); slow(.16, .42);
    const duel = !def && !sh && !/cross|pass|wall/.test(a) || def; V.setMode('duel', { p: def ? d.foe || p : p, foe: def ? p : null, side: V.focus ? V.focus.side : 1 }); G.duelT = duel ? 1.9 : 1.6; G.fly = !duel && !sh;
  },
  windup(d) { if (isUs(d.p) && d.kind === 'shoot' && cho()) { V.setMode('duel', { p: d.p, side: d.p.x > 0 ? -1 : 1 }); slow(.45, .35); G.duelT = 0; } },
  pass(d) { S.play(d.lob ? 'kick' : 'tapball'); if (V.mode !== 'duel') return; if (G.fly && isUs(d.p)) { G.fly = 0; slow(.5, .4); wait(.16, () => { if (V.mode === 'duel' && !G.M.choice) { V.setMode('flight', { p: d.p, q: d.q, lob: d.lob && !!d.q, side: V.focus.side }); G.duelT = 0; G.flyT = d.lob ? 1.5 : .8; } }); } else G.duelT = Math.min(G.duelT || .3, .3); },
  passok(d) { if (isUs(d.p)) S.play('tapball'); }, tap() { S.play('tapball'); },
  shot(d) {
    S.play('shot'); S.crowd(.9); shake(d.super ? 1 : d.perfect ? .55 : .3); const p = d.p; if (d.super) { U.speed(); S.buzz(120); V.ring(p.x, p.z, '#ffb02a', 6); V.ps.burst(p.x, .3, p.z, 50, 8, V.FXC.meteor, .3, .8); } else if (isUs(p) && d.perfect && G.mode === 'direct') { call(p, 'PERFECT', { k: 'gold', p: 2 }); U.speed(); V.ring(p.x, p.z, '#5dff8f', 3.5); }
    const nm = { curl: '감아차기', chip: '칩 슛', volley: '발리 슛', head: '헤더' }[d.style]; if (nm && !cho() && !(d.perfect && G.mode === 'direct')) call(p, nm, { p: 1 }); if (d.super || cho() || G.M.cfg.auto && d.d < 11) { V.setMode('shot', { p }); if (!d.super) slow(.62, .7); G.duelT = 0; }
  },
  trick(d) { S.play('whoosh'); if (isUs(d.p)) { if (d.duel) { V.setMode('duel', { p: d.p, side: V.focus && V.focus.side || 1 }); slow(.42, .75); G.duelT = 1.05; } else V.ring(d.p.x, d.p.z, FB.SQUAD[d.p.slot].aura, 2.2); } },
  trickok(d) { S.play('slide'); if (isUs(d.p)) { S.buzz(30); S.play('cheer'); V.stadium.cheer(.5); V.ring(d.p.x, d.p.z, '#ffe600', 4); if (cho()) U.speed(); } if (isUs(d.p)) call(d.p, '돌파', { p: 1 }); else { V.ring(d.p.x, d.p.z, '#ff4d5e', 2.6); U.edge(); } },
  trickfail(d) { spark(d.p, ['#ffffff', '#c6d2ff']); if (isUs(d.p)) shake(.2); }, cutmove(d) { if (isUs(d.p)) { V.ring(d.p.x, d.p.z, '#ffffff', 1.6, .04, .3); S.play('slide'); } },
  tackle() { S.play('slide'); }, steal(d) { S.play('steal'); shake(.35); G.stop = .06; V.ps.burst(d.p.x, .4, d.p.z, 14, 4, ['#ffffff', '#ffe600'], .14, .4); V.ring(d.p.x, d.p.z, isUs(d.p) ? '#38c8ff' : '#ff4d5e', 2.6); if (!isUs(d.p)) U.edge(); if (isUs(d.p)) { call(d.p, /태클/.test(d.word || '') ? '태클 성공' : /읽/.test(d.word || '') ? '패스 차단' : '볼 탈취', { p: 1 }); S.buzz(35); V.stadium.cheer(.4); } if (V.mode === 'duel') G.duelT = Math.min(G.duelT || .5, .55); },
  cut(d) { S.play('hit'); spark(d.p, isUs(d.p) ? ['#ffffff', '#38c8ff'] : ['#ffffff', '#ff8a94']); V.ring(d.p.x, d.p.z, isUs(d.p) ? '#38c8ff' : '#ff4d5e', 2); call(d.p, '패스 차단'); }, word(d) { if (d.pin) { const q = V.project(d.p.x, 2.25, d.p.z); if (q.on) U.pin(q.x, q.y); } else if (d.warn) U.call('', d.text, { k: 'warn', p: 2, d: 1.5 }); else if (d.good) call(d.p, d.text); else spark(d.p, ['#ffffff', '#c6d2ff'], 7); }, buffer() { S.play('tap'); }, dodge(d) { V.ring(d.p.x, d.p.z, '#ffffff', 1.8, .04, .3); call(d.p, '탈압박'); },
  saveq() { G.sq = 1; if (V.mode !== 'shot') V.cut('shot', { p: G.M.ball.shot.by }); G.back = 1; U.eagle(true); S.play('slow'); slow(.3, .9); }, eagle(d) { U.eagle(false); G.sq = 0; const M = G.M, b = M.ball; cine(d.p, 'eagle', FB.SQUAD.JAY.skill, () => { slow(.6, .5); }); void b; },
  save(d) { S.play('save'); shake(.5); G.stop = .07; const p = d.p; V.ps.burst(p.x, 1, p.z, 26, 5, ['#ffffff', '#38c8ff', '#ffe600'], .18, .5); call(p, '슈퍼 세이브', { p: 2 }); S.play(isUs(p) ? 'cheer' : 'ooh'); V.stadium.cheer(.6); wait(.6, () => { if (V.mode === 'shot') G.back ? V.cut('follow') : V.setMode('follow'); }); },
  post(d) { S.play('post'); shake(.6); G.stop = .08; U.call('', '골대 강타', { p: 2 }); V.ps.burst(d.x, d.y, d.z, 18, 5, '#ffffff', .14, .4); S.play('ooh'); wait(.6, () => { if (V.mode === 'shot') V.setMode('follow'); }); },
  miss() { S.play('ooh'); wait(.4, () => { if (V.mode === 'shot') V.setMode('follow'); }); }, block(d) { S.play('hit'); spark(d.p, ['#ffffff', '#ffe600'], 14, .9); call(d.p, '슛 블록', { p: 1 }); shake(.3); if (V.mode === 'shot') wait(.4, () => V.mode === 'shot' && V.setMode('follow')); },
  wall(d) { S.play('wall'); if (d.v > 9) V.ps.burst(d.x, d.y, d.z, 6, 3, '#dfe8ff', .1, .3); }, bounce(d) { if (d.v > 2.5) S.play('bounce'); }, smash(d) { S.play('hit'); shake(.7); G.stop = .09; const f = d.f; if (f) { V.ps.burst(f.x, .9, f.z, 24, 7, ['#ffe600', '#ffffff', '#ff8a2a'], .22, .5); } }, swap() { S.play('tap'); },
  ult(d) { S.crowd(1); cine(d.p, d.kind, d.combo ? d.combo.name : FB.ULTS[d.kind].name, () => d.go(), d.q); }, opult(d) { cine(d.p, d.p.named.ult, d.p.named.skill, () => d.go()); },
  ultgo(d) { const p = d.p; shake(.8); const c = V.FXC[d.kind] || V.FXC.meteor; for (let i = 0; i < 3; i++) wait(i * .09, () => V.ring(p.x, p.z, c[i % c.length], 5 + i * 2.5)); V.ps.burst(p.x, .5, p.z, 60, 9, c, .28, .9); if (/arctic|zero|cannon/.test(d.kind)) S.play('ice'); if (/chrono|time/.test(d.kind)) S.play('slow'); U.speed(); },
  goal(d) {
    const M = G.M, b = M.ball, us = d.side === 'us'; U.eagle(false); $('.hud').classList.add('off'); V.stadium.net(b.z, b.x, b.y); S.play('goal'); S.crowd(1); S.buzz(us ? [60, 40, 60, 40, 160] : 80); G.stop = .14; shake(d.super ? 1.2 : .7); V.stadium.cheer(1.4); U.flash(); if (us) { U.confetti(80); V.ps.burst(b.x, b.y, b.z, 70, 9, V.FXC[d.super ? 'meteor' : 'phantom'], .28, 1); }
    slow(.35, .55); if (V.stadium.score) V.stadium.score(M.score[0], M.score[1], FB.usName(G.i), G.op.kits.name); const p = M.scorer; M.P.forEach(q => { q.cel = null; });
    wait(.5, () => { U.big(us ? 'GOAL' : '실점', M.nm(p) + (d.super ? ' · 필살기 골' : d.perfect && G.mode === 'direct' ? ' · PERFECT' : ''), !us, us ? 1.9 : 1.6, us ? 88 : 46, us ? 55 : 60); });
    wait(1.0, () => { p.act = null; p.cel = us ? save.celeb : ['fist', 'plane'][R() * 2 | 0]; p.celT = 0; M.P.forEach(q => { if (q !== p && !q.gk) { q.cel = q.side === d.side ? 'fist' : 'sad'; q.celT = -R() * .3; } }); V.setMode('goal', { p, a0: p.h - .5 }); if (us) wait(.35, () => U.quote(M.nm(p), FB.SQUAD[p.slot].goal)); });
    const next = () => { U.replay(false); if (G && G.M === M) { G.rp = null; const h = $('.hud'); if (h) h.style.visibility = ''; M.afterGoal(d.side); } }; wait(3.3, () => { if (fastOn() || V.rec.length < 25) return next(); U.replay(true); $('.hud').style.visibility = 'hidden'; S.play('whoosh'); G.rp = 1; V.startReplay(next); });
  },
  fly(d) { if (G.fl) return; G.fl = 1; S.play('whistle'); U.big('파워플레이', isUs(d.p) ? '골레이로까지 공격에 가담' : '상대 골문이 비었습니다', isUs(d.p) ? 0 : 1, 1.6, 44, 24); },
  half() { S.play('whistle'); U.big('하프타임', G.M.score.join(' : '), 0, 1.9, 54, 30); V.setMode('intro'); wait(2, () => { U.big('후반전', '', 0, 1.2, 54, 30); G.M.nextHalf(); }); }, golden() { S.play('whistle'); U.big('골든골', '먼저 넣는 팀이 승리', 0, 2, 58, 30); V.setMode('intro'); wait(2.1, () => G.M.nextHalf()); },
  order(d) { S.play('cutin'); U.call('작전 전환', d.text, { p: 3, d: 1.9 }); }, shout(d) { S.play('charge'); S.buzz(20); U.call('감독', FB.SHOUT[d.k].say, { p: 3, d: 1.4 }); },
  end(d) { S.play('whistle'); S.music(null); const g = G; wait(.7, () => finish(g, d.win)); }
};
function finish(g, win) {
  const M = g.M, i = g.i, got = FB.GOALS[i].map(q => ({ t: q[1], ok: win && !!M.goalMet(q[0]) })), old = save.stars[i] || [], fresh = got.filter((q, k) => q.ok && !old[k]).length, lg = FB.leagueOf(i), draw = M.score[0] === M.score[1], cb = FB.coachPerk('coin'), coins = Math.round(((win ? 240 + i * 20 + fresh * 150 : draw ? 220 : 100) + M.score[0] * 30) * (1 + cb / 100)), xp = win ? 60 + i * 8 : draw ? 40 : 25, lv = FB.level().lv, r = save.rec, s = M.st;
  save.coins += coins; save.xp += xp; if (win) save.stars[i] = got.map((q, k) => q.ok || !!old[k]); got.forEach((q, k) => { q.had = !!old[k]; }); r.goals += M.score[0]; if (!draw) r[win ? 'wins' : 'losses']++; r.games++; r.tricks += s.tricks; r.steals += s.steals; r.passes += s.passes; r.ults += s.ults; Object.keys(s.by).forEach(k => { r.by[k] = (r.by[k] || 0) + s.by[k]; }); const first = (win || !!lg) && i === save.next; let L = null; if (first) save.next++; if (first && i === FB.CLUB) save.champ = true; if (first && i === FB.LAST) save.cup = true;
  if (first && lg) { // 리그는 결과와 상관없이 다음 라운드로. 마지막 라운드가 끝나면 승점 순위로 진출을 가리고, 탈락이면 1라운드부터 다시
    const sv = FB.lgSave(lg); sv.r[lg.ms.indexOf(i)] = M.score.slice(); L = { l: lg, t: FB.table(lg), rank: FB.lgRank(lg), end: i === lg.ms[lg.ms.length - 1], ok: FB.lgPass(lg) }; if (L.end && !L.ok) { sv.n++; sv.r = []; save.next = lg.ms[0]; }
  } const pr = save.res[i]; if (!pr || M.score[0] - M.score[1] > pr[0] - pr[1]) save.res[i] = M.score.slice(); store();
  const gr = FB.growMatch(i, win, draw, s.by); store();
  G = FB.game = null; V.showPaths(null); U.clearFx(); U.close(); S.crowd(0); S.play(win ? 'win' : draw ? 'cheer' : 'lose'); const top = Object.entries(s.by).sort((a, b) => b[1] - a[1])[0], ps = M.poss[0] + M.poss[1] || 1; V.clear(); Lb.show('lobby', { slot: top ? top[0] : save.captain, venue: FB.venueOf(i) }); if (win) { Lb.react('fist'); U.confetti(70); }
  U.result({ win, draw, i, L, lg, gr, us: FB.usName(i), score: M.score, opp: FB.MATCHES[i].team.name, goals: got, coins, cb, xp, lvup: FB.level().lv > lv && FB.level().lv, shots: s.shots[0], poss: Math.round(M.poss[0] / ps * 100), tricks: s.tricks, steals: s.steals }); FB.after = { win, draw, i, first, L }; setTimeout(popLv, 2300);
}

// ---- 화면 이동 ----
const popLv = () => { const l = FB.level().lv; if (G || RL || !/^(res|lobby)$/.test(U.name) || $('.sheet', over) || save.lvSeen === l || !FB.coachReady().length) return; save.lvSeen = l; store(); U.lvup(); S.play('win'); U.confetti(60); }; // 감독 레벨이 올랐을 때
const go = (n, a) => { FB.nat = false; U.close(); U.clearFx(); S.music('menu'); if (n === 'lobby') { Lb.pause(false); Lb.show('lobby', { slot: save.captain }); U.lobby(); setTimeout(() => { const l = FB.SQUAD[Lb.slot].lines; U.speech(l[R() * l.length | 0]); }, 500); setTimeout(popLv, 900); setTimeout(() => { if (U.name === 'lobby' && !save.seen.mem && !$('.sheet', over)) { save.seen.mem = 1; store(); U.newMem(); } }, 1100); } if (n === 'tour') { Lb.pause(true); U.tour(); } if (n === 'squad') { Lb.pause(true); Lb.slot = a || Lb.slot || save.captain; U.squad(Lb.slot); } if (n === 'shop') { Lb.pause(false); Lb.show('shop', { slot: Lb.slot || save.captain }); U.shop(a || 'kit'); } };
const story = (lines, i, done) => { Lb.pause(false); if (lines[0][0] !== '#') Lb.show('vn', { venue: FB.venueOf(i) }); U.story(lines, i, done); };
FB.memGo = (k, i) => { if (k) { Lb.stop(); Me.show(k); save.mem[k] = 1; store(); } else { Me.stop(); Lb.show('vn', { venue: FB.venueOf(i) }); } }; // 추억 장면으로 / 지금으로
const begin = i => { // 새 장이 열리면 여는 이야기, 그 경기를 처음 뛰면 에피소드
  const m = FB.MATCHES[i], t = m.tour, L = []; if (FB.TOUR_INTRO[t] && !save.seen['t' + t] && i === save.next) { save.seen['t' + t] = 1; L.push(...FB.TOUR_INTRO[t]); } if (m.pre && !save.seen['e' + i]) { save.seen['e' + i] = 1; L.push(...m.pre); } store(); if (L.length) story(L, i, () => play(i)); else play(i);
};
const rename = (k, v) => { v = FB.clean(v, k === 'team' ? 12 : k.startsWith('n.') ? 8 : 10); if (!v) { if (k.startsWith('n.')) { delete save.names[k.slice(2)]; store(); } return; } if (k.startsWith('n.')) save.names[k.slice(2)] = v; else save[k] = v; store(); };
const refresh = { lobby: () => { Lb.show('lobby', { slot: save.captain }); U.lobby(); }, squad: () => U.squad(Lb.slot), shop: () => U.shop(...(U.shopSel || [])), tour: () => U.tour() }, resheet = f => { const s = $('.sheet', over), y = s ? s.scrollTop : 0; f(); const n = $('.sheet', over); if (n) { n.style.animation = 'none'; n.scrollTop = y; } };
const A = FB.act = {
  start() { S.unlock(); vol(); S.play('whistle'); S.music('menu'); if (!save.seen.open) return U.setup(); go('lobby'); },
  setupok() { save.seen.open = save.seen.mem = 1; store(); U.close(); story(FB.OPENING, 0, () => { go('lobby'); }); }, vnext() { U.vnext(); }, vskip() { U.vend(); }, replayStory() { U.close(); save.seen.mem = 1; store(); story(FB.OPENING, 0, () => go('lobby')); }, album() { U.album(); }, mem(k) { if (!FB.memOpen(k)) return 1; U.close(); story(FB.memLines(k), 0, () => { go('lobby'); U.album(); }); },
  close() { if (G) return G.pl && G.paused ? (A.planok(), G.pl = 0) : A.resume(); U.close(); if (refresh[U.name]) refresh[U.name](); }, go(n) { go(n); }, locked() { S.play('deny'); U.toast('앞 경기를 먼저 마쳐야 해요'); return 1; }, prep(i) { U.prep(+i); }, mode(m) { if (m !== 'auto') save.mode = m; save.opt.auto = m === 'auto'; store(); resheet(() => U.prep(prepI())); }, info(id) { U.info(id); }, unhelp() { U.unhelp(); }, nop() { return 1; }, usehelp(id) { U.unhelp(); if (FB.PLANS[id]) A.preset(id); else A.tactic(id); },
  tactic(t) { save.tactic = t; store(); U.replan(); }, play(i) { U.close(); begin(+i); }, epi(i) { const m = FB.MATCHES[+i], t = m.tour, L = [...(FB.TOUR_INTRO[t] && (+i === 0 || FB.MATCHES[i - 1].tour !== t) ? FB.TOUR_INTRO[t] : []), ...(m.pre || []), ...(save.stars[i] ? m.win : [])]; U.close(); story(L, +i, () => { go('tour'); U.prep(+i); }); },
  preset(k) { save.plan = FB.applyPreset(k, save.plan); store(); U.replan(); }, pset(a) { const [k, v] = a.split('.'); save.plan[k] = v; store(); U.replan(); }, plan() { U.ptab = 'base'; U.plan(); }, ptab(t) { U.ptab = t; U.plan(U.planIn === 2); return 1; }, tree() { U.tree(); }, boost(k) { if (G) return 1; if (!FB.boostUp(k)) { S.play('deny'); U.toast('전술 포인트가 모자라요'); return 1; } store(); S.play('up'); resheet(U.inTree ? U.tree : () => U.plan(0)); U.toast(`${FB.BOOST[k].name} ${save.tb[k]}단계`); return 1; }, unboost() { save.tb = {}; store(); S.play('tap'); resheet(U.tree); U.toast('전술 포인트를 모두 돌려받았어요'); return 1; }, shout(k) { if (!G || G.busy || !G.M.doShout(k)) return 1; return 1; },
  tac() { if (!G || G.busy || G.rp || G.M.choice) return 1; G.paused = true; G.pl = JSON.stringify([save.plan, save.tactic]); U.plan(1); }, planok() { if (!G) return U.prep(U.prepAt); if (JSON.stringify([save.plan, save.tactic]) !== G.pl) { G.M.setPlan(save.plan, save.tactic); U.toast(`작전 변경: ${(FB.PLANS[FB.planKey(save.plan)] || { name: '나만의 운영' }).name}`); } G.paused = false; const h = $('.sheet', over); if (h) { h.remove(); const d = $('.dim', over); if (d) d.remove(); } }, helpgo() { const i = pend; pend = null; play(i); }, help() { U.help(); }, helpm(a) { const [m, g] = a.split('.'); if (g) { save.mode = m; save['help_' + m] = 1; store(); } resheet(() => U.help(m, g)); },
  hero(k) { const o = FB.SLOTS; U.squad(k, o.indexOf(k) < o.indexOf(Lb.slot) ? -1 : 1); Lb.slot = k; S.play('whoosh'); return 1; }, train(a) { const [k, i] = a.split('.'), c = FB.trainCost(k, +i); if (save.coins < c) { S.play('deny'); U.toast('코인이 모자라요'); return 1; } save.coins -= c; save.lv[k][i]++; store(); S.play('up'); U.squad(k); U.heroUp(`${FB.statNames(k)[+i]} +3`); return 1; }, stat(a) { const [k, i] = a.split('.'); S.play('tap'); U.toast(`${FB.statNames(k)[i]}: ${FB.statTips(k)[i]}`); return 1; }, equip(k) { U.equip(k); }, equ(a) { const [k, id] = a.split('.'); save.equip[k] = id; store(); U.close(); U.squad(k); U.heroUp(FB.TRICKS[id].name); },
  team() { U.team(); }, reel(k) { reel(k); }, reelx() { if (RL) RL.stop(); }, reeln() { if (RL) RL.next(); },
  cat(c) { Lb.show('shop', { slot: Lb.slot }); U.shop(c); }, pick(a) { const [c, k] = a.split('.'); preview(c, k); U.shop(c, k); },
  buy(a) { const [c, k] = a.split('.'), C = { kit: ['KITS', 'kits'], ball: ['BALLS', 'balls'], trick: ['TRICKS', 'tricks'], celeb: ['CELEBS', 'celebs'] }[c], it = FB[C[0]][k], own = save[C[1]].includes(k); if (!own && it.lv) { S.play('deny'); U.toast(`감독 레벨 ${it.lv} 보상이에요`); return 1; } if (!own) { if (save.coins < it.cost) { S.play('deny'); U.toast(`코인이 ${(it.cost - save.coins).toLocaleString('ko-KR')} 모자라요`); return 1; } save.coins -= it.cost; save[C[1]].push(k); S.play('buy'); } if (c === 'trick') save.equip[Lb.slot === 'JAY' ? 'BY' : Lb.slot] = k; else save[c] = k; store(); preview(c, k); U.shop(c, k); if (own) S.play('up'); return 1; },
  coach() { U.coach(); }, coachall() { const r = FB.coachClaim(); if (!r.length) return 1; store(); S.play('coin'); U.confetti(60); if (U.name === 'res') { U.close(); A.coins(); } else { refresh[U.name] && refresh[U.name](); U.coach(); } U.toast(`감독 보상을 받았어요 · 코인 ${r.reduce((n, q) => n + q.coin, 0).toLocaleString('ko-KR')}`); return 1; },
  missions() { U.missions(); }, claim(id) { const m = FB.MISSIONS.find(q => q.id === id), d = save.claimed[id] || 0; if (save.rec[m.key] < m.steps[d]) return; save.claimed[id] = d + 1; save.coins += m.coin[d]; store(); S.play('coin'); A.coins(); resheet(U.missions); U.toast(`코인 ${m.coin[d]}개를 받았어요`); return 1; },
  coins() { const c = $('.coin'); if (c) c.lastChild.textContent = save.coins.toLocaleString('ko-KR'); return 1; }, claimall() { const q = U.ready(); if (!q.length) return 1; const n = q.reduce((s, r) => s + r.coin, 0); q.forEach(r => { save.claimed[r.m.id] = Math.max(save.claimed[r.m.id] || 0, r.i + 1); }); save.coins += n; store(); S.play('coin'); U.confetti(50); A.coins(); resheet(U.missions); U.toast(`코인 ${n.toLocaleString('ko-KR')}개를 모두 받았어요`); return 1; }, settings() { U.settings(); }, cap(k) { save.captain = k; store(); resheet(U.team); },
  opt(a) { const [k, v] = a.split('.'); save.opt[k] = v === 'true' ? true : v === 'false' ? false : isNaN(v) ? v : +v; store(); if (k === 'q') { V.scale = 1; fit(); } resheet(() => U.settings(!!G)); },
  pause() { if (!G || G.busy || G.rp) return; G.paused = true; U.settings(true); }, resume() { if (G) { G.paused = false; const c = G.M.choice; U.close(); if (c) U.choice(c, cineLook(c.p)); } }, quit() { G = FB.game = null; S.crowd(0); V.showPaths(null); U.clearFx(); V.clear(); go('lobby'); },
  fast() { if (G && !G.M.fastOk()) { S.play('deny'); U.toast('직접 조작은 1배속이에요. 2배속은 자동일 때 쓸 수 있어요'); return 1; } save.opt.fast = !save.opt.fast; store(); $('[data-a=fast]').classList.toggle('on', save.opt.fast); }, auto() { const a = save.opt.auto = !save.opt.auto; G.M.cfg.auto = a; store(); $('[data-a=auto]').classList.toggle('on', a); U.toast(a ? '자동으로 뛰어요' : '직접 지휘해요'); if (a && G.M.choice) { const c = G.M.choice; G.M.choose(c.options.slice().sort((x, y) => y.pct - x.pct)[0].id); } },
  ult() { const M = G && G.M; if (!M || G.busy) return; if (!M.canUlt()) { S.play('deny'); U.toast(M.gauge < 100 ? '게이지를 모으는 중이에요' : M.ultWhy().why || '지금은 쓸 수 없어요'); return 1; } if (M.choice) { U.choiceEnd(''); V.showPaths(null); V.setMode('follow'); } M.ult(); },
  combo() { const M = G && G.M; if (!M || G.busy || !M.combo()) return 1; if (M.choice) { U.choiceEnd(''); V.showPaths(null); V.setMode('follow'); } M.runCombo(); return 1; },
  grow(k) { const q = save.gr[k]; U.grow(k); if (FB.hasUlt2(k)) q.seen.u2 = 1; for (const id in FB.COMBOS) if (FB.COMBOS[id].pair.includes(k) && FB.comboOpen(id)) q.seen[id] = 1; store(); },
  path(a) { const [k, v] = a.split('.'), q = save.gr[k]; if (q.path === v) return 1; if (q.path) { if (save.coins < FB.GCOST.path) { S.play('deny'); U.toast('코인이 모자라요'); return 1; } save.coins -= FB.GCOST.path; } q.path = v; store(); S.play('up'); regrow(k); U.toast(`${FB.nameOf(k)}: ${FB.PATHS[k][v].name}으로 성장해요`); return 1; },
  stage(k) { const n = FB.nextStage(k); if (!n || !n.ok) return 1; if (save.coins < n.cost) { S.play('deny'); U.toast(`코인이 ${(n.cost - save.coins).toLocaleString('ko-KR')} 모자라요`); return 1; } save.coins -= n.cost; save.gr[k].st = n.n; store(); S.play('up'); U.confetti(30); regrow(k); U.toast(`필살기가 ${n.n}단계가 됐어요`); return 1; },
  useult(a) { const [k, v] = a.split('.'); save.gr[k].u = +v; store(); S.play('up'); regrow(k); return 1; }, ultv(a) { const [k, kind] = a.split('.'); showUlt(k, kind); },
  save() { U.eagle(false); if (G) G.M.doSave(); }, cskip() { if (G && G.cine) G.cine.skip(); else if (RL) RL.next(); }, retry() { play(FB.after.i); }, resok() {
    U.clearFx(); const { win, draw, i, first, L } = FB.after, m = FB.MATCHES[i]; if (!first && (win || FB.leagueOf(i))) return go('tour');
    const T = win ? m.win : draw && L ? L.l.draw : m.lose, more = L && L.end ? (L.ok ? L.l.ok : L.l.no).map(([w, t]) => [w, t.replace('{rank}', L.rank)]) : [];
    story([...T, ...more], i, () => {
      if (L) { go('tour'); if (L.end && L.ok) U.confetti(110); return U.table(L.l.key, L); } go('lobby'); if (first && Object.values(FB.MEMS).some(q => q.after === i || (q.tour === m.tour && i === save.next - 1 && (!FB.MATCHES[i + 1] || FB.MATCHES[i + 1].tour !== m.tour)))) U.toast('추억 앨범에 새 사진이 들어왔어요'); if (!first || (i !== FB.CLUB && i !== FB.LAST)) return; U.confetti(120);
      U.sheet(i === FB.CLUB ? `<h2>세계 챔피언!</h2><p>${FB.esc(save.region)}의 골목 풋살장에서 다섯 친구가 시작한 ${FB.esc(save.team)}, ${i + 1}경기 끝에 세계 챔피언십 정상에 섰습니다.</p><p><b>그런데 이야기는 여기서 끝나지 않습니다.</b> ${FB.esc(save.country)} 국가대표팀이 다섯 명 모두를 불렀습니다. 다음 무대는 풋살 월드컵입니다.</p><div class="go"><button class="btn" data-a="go:tour">월드컵 일정 보기</button></div>` : `<h2>풋살 월드컵 우승!</h2><p>${FB.esc(save.region)}의 골목에서 시작한 다섯 친구가 ${i + 1}경기 끝에 ${FB.esc(save.country)}의 이름으로 월드컵을 들어 올렸습니다. 모든 별을 모아 완벽한 전설을 남겨 보세요.</p><div class="go"><button class="btn" data-a="close">좋았어</button></div>`);
    });
  },
  table(k) { U.table(k, FB.after && FB.after.L && U.name === 'res' ? FB.after.L : null); }, cup() { U.cupInfo(); }
};
// 안드로이드 앱: 뒤로 가기 버튼(더 갈 곳이 없으면 'exit')과 화면 가장자리·키보드 높이
FB.back = () => {
  if ($('.hpop')) { A.unhelp(); return ''; } if (RL) { RL.stop(); return ''; }
  if (G) { if (G.paused) A.close(); else if (G.cine) G.cine.skip(); else A.pause(); return ''; }
  if (U.name === 'vn') { A.vskip(); return ''; } if (!save.seen.open) return 'exit'; if ($('.sheet', over)) { S.play('back'); A.close(); return ''; }
  if (/^(tour|squad|shop)$/.test(U.name)) { S.play('back'); go('lobby'); return ''; } return 'exit';
};
FB.insets = (t, b, k) => { const r = document.documentElement.style; r.setProperty('--st', `max(env(safe-area-inset-top,0px),${t}px)`); r.setProperty('--sb', `max(env(safe-area-inset-bottom,0px),${b}px)`); r.setProperty('--kb', k + 'px'); const a = document.activeElement; if (k && a && a.tagName === 'INPUT') setTimeout(() => a.scrollIntoView({ block: 'center' }), 60); };
// 선수 애니메이션 재생
let RL = null;
function reel(k) {
  const l = FB.usLook(k), T = FB.TOURS[FB.MATCHES[Math.min(save.next, FB.LAST)].tour]; let P = null, off = false; S.music('match'); $('#ui').style.visibility = 'hidden'; U.reel('open', k);
  const quit = () => { if (off) return; off = true; RL = null; if (P) P.stop(); V.clear(); U.clearFx(); $('#ui').style.visibility = ''; Lb.jobs.length = 0; go('squad', k); };
  RL = { stop: quit, next() { if (P) P.next(); } };
  setTimeout(() => {
    if (off) return; Lb.stop(); V.clear(); FB.clearPlayers(); V.stadium = FB.buildStadium(T.venue, [save.team, '우리동네 파이브']); V.scene.add(V.stadium); V.stadium.apply(V.scene);
    P = FB.playReel(V, k, { look: l }, (e, a) => { if (e === 'cine') return U.cine(a, { team: save.team, name: FB.nameOf(k), skill: FB.ULTS[FB.ultKind(k)].name }); if (e === 'cut') { S.play('whoosh'); S.crowd(.5); } if (e === 'hit') { S.play(a >= 1 ? 'shot' : 'kick'); if (a >= 1) { S.crowd(1); U.speed(); S.play('cheer'); } } if (e === 'end') { S.play('win'); U.confetti(40); } if (e !== 'hit') U.reel(e, k, a); });
  }, 90);
}
// 성장 화면: 필살기 미리보기
const regrow = k => { U.squad(k); resheet(() => U.grow(k)); };
function showUlt(k, kind) {
  const C = FB.COMBOS[kind], [a, b] = C ? C.pair : [k], h = $('.sheet', over), y = h ? h.scrollTop : 0; let off = false, cn = null; $('#ui').style.visibility = 'hidden'; U.close(); U.clearFx(); Lb.stop(); V.clear(); FB.clearPlayers();
  const quit = () => { if (off) return; off = true; RL = null; if (cn) cn.skip(); U.clearFx(); U.close(); $('#ui').style.visibility = ''; go('squad', k); U.grow(k); const n = $('.sheet', over); if (n) { n.style.animation = 'none'; n.scrollTop = y; } };
  RL = { stop: quit, next: quit }; cn = FB.playCine(V, { look: FB.usLook(a), kind, flip: FB.lefty(a), ...(b ? { look2: FB.usLook(b), flip2: FB.lefty(b) } : {}) }, e => { if (!off) U.cine(e, { team: save.team, name: FB.nameOf(a), name2: b && FB.nameOf(b), skill: (C || FB.ULTS[kind]).name }); }, () => setTimeout(quit, 0));
}
const prepI = () => +$('[data-a^="play:"]', over).dataset.a.slice(5);
const preview = (c, k) => { if (c === 'kit') Lb.hero(Lb.slot, { kit: k }); else if (c === 'ball') Lb.ball(k); else if (c === 'trick') Lb.react(k); else Lb.react({ plane: 'fist', dance: 'elas' }[k] || k); };
phone.addEventListener('click', e => { const op = e.target.closest('[data-op]'); if (op) { if (G && G.M.choice && !G.paused) G.M.choose(op.dataset.op); return; } const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; const [n, a] = [b.dataset.a.split(':')[0], b.dataset.a.split(':').slice(1).join(':')]; const quiet = A[n](a); if (!quiet && !/^(vnext|start|ult|save|fast)$/.test(n)) S.play(/close|resume|back/.test(n) ? 'back' : 'open'); });
phone.addEventListener('pointerover', e => { const op = e.target.closest && e.target.closest('[data-op]'); if (op && G) V.hotPath(+op.dataset.i); });
phone.addEventListener('input', e => { const t = e.target; if (t.dataset.o) { save.opt[t.dataset.o] = +t.value; vol(); store(); } if (t.dataset.t) rename(t.dataset.t, t.value); });
// 로비 선수 돌려 보기·누르기
let sw = null; phone.addEventListener('pointerdown', e => { if (e.target.dataset.swipe !== undefined) sw = e.clientX; }); addEventListener('pointerup', e => { if (sw === null) return; const d = e.clientX - sw, o = FB.SLOTS.slice().reverse(), i = o.indexOf(Lb.slot); sw = null; if (Math.abs(d) > 36) A.hero(o[(i + (d < 0 ? 1 : 4)) % 5]); else { U.heroUp(''); U.speech(FB.SQUAD[Lb.slot].lines[R() * 3 | 0]); S.play('tap'); } });
let hd = null; phone.addEventListener('pointerdown', e => { if (e.target.dataset.hero === undefined) return; hd = { x: e.clientX, s: Lb.spin, m: 0 }; Lb.held = true; }); addEventListener('pointermove', e => { if (hd) { hd.m = Math.max(hd.m, Math.abs(e.clientX - hd.x)); Lb.spin = hd.s + (e.clientX - hd.x) * .012; } });
addEventListener('pointerup', () => { if (!hd) return; if (hd.m < 8) { Lb.react(Lb.slot === 'JAY' ? 'catch' : ''); if (U.name === 'lobby') U.speech(FB.SQUAD[Lb.slot].lines[R() * 3 | 0]); S.play('whoosh'); } hd = null; Lb.held = false; });

// ---- 조이스틱과 버튼 ----
function bindPad() {
  const z = $('.zonel'); if (!z) return; const st = $('.stk'), kn = $('i', st), M = G.M; let id = null, bx, by; const rest = () => { st.style.left = '92px'; st.style.top = z.clientHeight - 118 + 'px'; st.classList.remove('on', 'run'); kn.style.transform = ''; }; rest();
  const rad = () => ({ low: 62, mid: 50, high: 38 }[save.opt.sens] || 50), pos = e => { const r = z.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const mv = e => { if (e.pointerId !== id) return; let [x, y] = pos(e), dx = x - bx, dy = y - by, d = Math.hypot(dx, dy), r = rad(); if (d > r * 1.25) { const k = d - r * 1.25; bx += dx / d * k; by += dy / d * k; dx = x - bx; dy = y - by; d = Math.hypot(dx, dy); st.style.left = bx + 'px'; st.style.top = by + 'px'; } const m = clamp((d / r - .14) / .86, 0, 1); G && (M.input.x = d ? dx / d * m : 0, M.input.z = d ? dy / d * m : 0); const q = Math.min(d, 46) / (d || 1); kn.style.transform = `translate(${dx * q}px,${dy * q}px)`; st.classList.toggle('run', m > .93); };
  z.addEventListener('pointerdown', e => { if (id !== null) return; id = e.pointerId; try { z.setPointerCapture(id); } catch (x) { /* 합성 이벤트 */ } [bx, by] = pos(e); st.style.left = bx + 'px'; st.style.top = by + 'px'; st.classList.add('on'); }); z.addEventListener('pointermove', mv); const up = e => { if (e.pointerId !== id) return; id = null; M.input.x = M.input.z = 0; rest(); }; z.addEventListener('pointerup', up); z.addEventListener('pointercancel', up); z.addEventListener('lostpointercapture', up);
  document.querySelectorAll('.act [data-b]').forEach(b => { const n = +b.dataset.b; let pid = null, x0, y0; b.addEventListener('pointerdown', e => { if (pid !== null) return; e.preventDefault(); pid = e.pointerId; try { b.setPointerCapture(pid); } catch (x) { /* 합성 이벤트 */ } x0 = e.clientX; y0 = e.clientY; b.classList.add('dn'); press(n); }); b.addEventListener('pointermove', e => { if (e.pointerId !== pid || n > 2 || !G || !G.held || !G.held.a) return; const dy = e.clientY - y0, up = dy < -16 && -dy >= Math.abs(e.clientX - x0); if (b.classList.contains('up') !== up) { b.classList.toggle('up', up); if (up) S.play('tap'); } b.dataset.up = n === 1 ? (G.M.ctrl && G.M.ctrl.gk ? '길게' : '칩샷') : G.M.crossOk() ? '크로스' : '로빙'; }); const end = e => { if (e.pointerId !== pid) return; pid = null; b.classList.remove('dn', 'up'); const dx = e.clientX - x0, dy = e.clientY - y0, d = Math.hypot(dx, dy); release(n, d < 16 ? '' : Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'l' : 'r') : dy < 0 ? 'u' : 'd'); }; b.addEventListener('pointerup', end); b.addEventListener('pointercancel', end); });
}
const attacking = () => { const b = G.M.ball; return b.owner ? b.owner.side === 'us' : !(b.pass && b.pass.from.side === 'op'); };
function press(n) { if (!G || G.busy || G.paused) return; const M = G.M, a = attacking(); G.held = { n, a, t: performance.now() }; if (a) { if (n === 1) { G.chg = .001; } } else { if (n === 1) M.input.press = true; if (n === 2) M.cmd.poke(); if (n === 3) M.cmd.tackle(); } if (n === 4) M.cmd.swap(); }
function release(n, dir) { if (!G) return; const M = G.M, h = G.held; M.input.press = false; const c = G.chg; if (n === 1) { G.chg = 0; V.charge = 0; } if (!h || h.n !== n) return; G.held = null; if (G.busy || G.paused || !h.a) return; const long = performance.now() - h.t > 300; if (n === 1) M.cmd.shoot(clamp(c || .3, .12, 1), dir === 'u'); if (n === 2) M.cmd.pass(long || dir === 'u'); if (n === 3) M.cmd.trick(dir); S.buzz(12); }
const KB = { KeyJ: 1, KeyK: 2, KeyL: 3, KeyI: 4 }, AX = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd' }, held = {};
const keys = () => { if (!G) return; const x = (held.r ? 1 : 0) - (held.l ? 1 : 0), z = (held.d ? 1 : 0) - (held.u ? 1 : 0), m = Math.hypot(x, z) || 1; G.M.input.x = x / m * (held.walk ? .8 : 1); G.M.input.z = z / m * (held.walk ? .8 : 1); };
addEventListener('keydown', e => { if (/INPUT/.test(e.target.tagName) || e.repeat) return; if (G && AX[e.code]) { held[AX[e.code]] = 1; keys(); e.preventDefault(); } else if (G && KB[e.code] && G.mode === 'direct') press(KB[e.code]); else if (G && /Digit[1-4]/.test(e.code) && G.M.choice) { const o = G.M.choice.options[+e.code.slice(5) - 1]; if (o) G.M.choose(o.id); } else if (e.code === 'Space') { if (G && G.M.saveQ) A.save(); else if (G) A.ult(); else if (U.name === 'vn') U.vnext(); } else if (e.code === 'Escape' && G) G.paused ? A.resume() : A.pause(); });
addEventListener('keydown', e => { if (/^Shift/.test(e.code)) held.lift = 1; }); addEventListener('keyup', e => { if (/^Shift/.test(e.code)) held.lift = 0; if (AX[e.code]) { held[AX[e.code]] = 0; keys(); } else if (G && KB[e.code] && G.mode === 'direct') release(KB[e.code], KB[e.code] < 3 ? (held.lift ? 'u' : '') : held.l ? 'l' : held.r ? 'r' : held.d ? 'd' : held.u ? 'u' : ''); });
document.addEventListener('visibilitychange', () => { S.suspend(document.hidden); if (document.hidden && G && !G.busy) A.pause(); });
phone.addEventListener('pointerdown', () => { if (G && G.rp && G.t - (G.rpT || 0) > .5) V.stopReplay(); }); phone.addEventListener('contextmenu', e => e.preventDefault());

// ---- 매 프레임 ----
let slowN = 0, frames = 0;
FB.tick = dt => {
  if (Lb.jobs.length && !(G && G.cine)) Lb.jobs.shift()();
  if (G && !G.paused) {
    G.t += dt; let k = 1; if (G.slowT > 0) { G.slowT -= dt; k = G.slow; } if (G.stop > 0) { G.stop -= dt; k = 0; } if (fastOn() && !G.M.choice) k *= 1.8; const M = G.M, sim = G.busy || G.rp ? 0 : dt * k;
    if (!G.busy) { const n = Math.max(1, Math.ceil(sim * 60 - .01)); for (let i = 0; i < n && G && !G.busy && sim; i++) M.step(sim / n); }
    if (G && !G.busy) for (let i = G.later.length - 1; i >= 0; i--) { const l = G.later[i]; if (!G.rp && (l.t -= dt * (fastOn() ? 1.5 : 1)) <= 0) { G.later.splice(i, 1); l.f(); if (!G) break; } }
    if (G) {
      if (G.duelT > 0 && (G.duelT -= dt * Math.max(k, .3)) <= 0 && V.mode === 'duel') V.setMode('follow'); if (V.mode === 'shot' && !M.ball.shot && !M.ball.dead && M.phase === 'play' && V.mt > 1.1) V.setMode('follow'); if (V.mode === 'choice' && !M.choice) { if (!V.mtx) V.mtx = 1; V.setMode('follow'); U.choiceEnd(''); V.showPaths(null); }
      if (V.mode === 'flight' && (G.flyT -= sim) <= 0) V.setMode('follow');
      if (V.mode === 'duel' && !G.duelT && V.mt > 1.6) V.setMode('follow');
      if (M.choice) { const s = $('.sit u', over); if (s) s.style.setProperty('--t', clamp(M.choice.t / M.choice.T, 0, 1)); } else if ($('.cho:not([style*="none"])', over)) U.choiceEnd('');
      if (G.back && V.mode === 'shot' && !M.ball.shot && M.phase === 'play' && V.mt > .3 && (G.backT = (G.backT || 0) + dt) > .7) { G.back = G.backT = 0; V.cut('follow'); } if (G.back && V.mode !== 'shot') G.back = 0;
      if (G.sq && !M.saveQ) { G.sq = 0; U.eagle(false); } if (G.chg) { G.chg = Math.min(1, G.chg + dt * 1.35); V.charge = G.chg; const r = $('.ring'); if (r) { r.hidden = false; r.style.setProperty('--p', G.chg); r.style.setProperty('--rc', G.chg > .9 ? '#ff4d5e' : G.chg >= .72 ? '#5dff8f' : '#fff'); } } else { const r = $('.ring'); if (r && !r.hidden) r.hidden = true; }
      V.pad = G.mode === 'direct' ? .07 : .03; if (!G.rp) U.tick(M); V.frame(dt, sim);
    } return;
  }
  if (!G || G.paused) V.frame(dt, 0);
};
function loop(ts) { requestAnimationFrame(loop); if (FB.manual) return; const dt = Math.min(.05, (ts - last) / 1000 || .016); last = ts; FB.tick(dt); if (G && !G.busy && dt > .03) { if (++slowN > 50 && (V.scale || 1) > .6) { V.scale = (V.scale || 1) - .2; slowN = 0; fit(); } } else if (++frames % 4 === 0 && slowN > 0) slowN--; }

(async () => {
  V = FB.view = FB.createView(gl); fit(); Lb = FB.lobby = FB.createLobby(V); Me = FB.mem = FB.createMemory(V); addEventListener('resize', fit); vol(); $('#bar').style.width = '88%'; const v0 = FB.TOURS[FB.MATCHES[Math.min(save.next, FB.LAST)].tour].venue, bg = FB.loadBg(v0); await FB.loadPlayers(); try { await Promise.race([Promise.all([600, 800, 900].map(w => document.fonts.load(w + ' 40px Paperlogy', '우리동네1'))), new Promise(r => setTimeout(r, 3000))]); } catch (e) { /* 기본 글꼴로 진행 */ }
  $('#bar').style.width = '96%'; await Promise.race([bg, new Promise(r => setTimeout(r, 5000))]); await new Promise(r => setTimeout(r, 30)); Lb.show('title'); U.title(); FB.tick(.016); $('#bar').style.width = '100%'; requestAnimationFrame(loop); const b = $('#boot'); b.style.opacity = 0; setTimeout(() => b.remove(), 420); document.body.dataset.ready = 1;
  if ('serviceWorker' in navigator && /^http/.test(location.protocol) && !/WooriFive/.test(navigator.userAgent)) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
})();
