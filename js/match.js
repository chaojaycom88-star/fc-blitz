// 경기 엔진 (그리기와 분리): 선수 이동 · 볼 물리 · AI · 태클/세이브 판정 · 선택지 · 경기 흐름
//   좌표: x = 폭(-10~10), z = 길이(-18~18, 우리 골문 +18, 상대 골문 -18), y = 높이. 단위 m, 초당 60번 step
(() => {
const FB = window.FB, { clamp, lerp } = FB;
const W = 10, L = 18, GW = 2.3, GH = 2.35, GRAV = 14;
Object.assign(FB, { W, L, GW, GH });
const hyp = Math.hypot, R = Math.random, dist = (a, b) => hyp(a.x - b.x, a.z - b.z);
const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

// cfg: {tactic, plan(운영), stats:{slot:[5]}, opp:{ovr, plan, named:{slot:{name,skill,ult}}}, idx, mode:'choice'|'direct', half(초), equip}
FB.createMatch = cfg => {
  const RU = cfg.rule || {}; // 라이벌전 특별 규칙(js/rival.js): first 먼저 넣기 · behind 뒤진 채 시작 · storm 게이지 두 배 · link 이어서 넣으면 2점 · far 멀리서 넣으면 2점
  const M = {
    cfg, t: 0, phase: 'intro', pt: 0, half: 1, clock: cfg.half, score: [0, RU.behind || 0], link: 0, lkS: '', golden: false, ctrl: null, gauge: cfg.gauge || 40, opG: cfg.opG || 0, chrono: 0, buf: null, chain: null,
    input: { x: 0, z: 0, press: false }, choice: null, sinceChoice: 0, saveQ: null, swT: -9, poss: [0, 0], freeze: 0, comboUsed: false,
    st: { shots: [0, 0], tricks: 0, steals: 0, ults: 0, ultgoals: 0, perfects: 0, passes: 0, saves: 0, by: {}, gk: { us: { sweep: 0, build: 0, thr: 0 }, op: { sweep: 0, build: 0, thr: 0 } } }, ev: [], on: () => {}
  };
  const diff = Math.min(1, cfg.idx / 23), PL = { us: FB.planOf(cfg.plan), op: FB.planOf(cfg.opp.plan) }, K0 = FB.boostOf({}, '', null), K = { us: K0, op: K0 };
  M.plan = PL; M.brk = { us: -9, op: -9 }; // brk: 볼을 뺏은 뒤 3초 동안의 역습
  // adv: s가 수비할 때의 상성 + 운영별 기본 보정
  const FM = s => (s === 'us' ? M.form || cfg.tactic : cfg.opp.tactic || 'diamond'), edge = s => { const o = s === 'us' ? 'op' : 'us'; return FB.edge(PL[s], FM(s), PL[o], FM(o)); }, adv = s => { const o = s === 'us' ? 'op' : 'us'; return edge(s) + FB.LEVEL.line[PL[s].line] + FB.LEVEL.atk[PL[o].atk] + (s === 'us' ? FB.LEVEL.form[FM(s)][0] : -FB.LEVEL.form[FM(o)][1]); }, tired = s => (M.half < 2 ? 1 : (K[s].stam ? 1.01 : 1) * (K[s].stam ? 1 : (PL[s].line === 'high' ? .955 : 1) * (PL[s].press === 'hard' ? .98 : 1) * (PL[s].tempo === 'fast' ? .99 : 1)) * (PL[s].mark === 'zone' && PL[s].line !== 'high' ? 1.015 : 1)), lost = s => M.t < M.lostT[s];
  const flying = s => PL[s].power === 'on' && M.half === 2 && !M.golden && M.clock < cfg.half * .36 && M.score[s === 'us' ? 0 : 1] < M.score[s === 'us' ? 1 : 0], breaking = s => PL[s].atk === 'fast' && M.t < M.brk[s];
  M.flying = flying; M.lostT = { us: -9, op: -9 }; M.shout = null; M.shoutCd = 0;
  // 지금 쓰는 작전 = 감독이 짠 작전 ← 상황별 전환(후반) ← 즉석 지시
  let plan0 = PL.us, mode0 = '';
  const replan = quiet => {
    const d = M.score ? M.score[0] - M.score[1] : 0, k = M.half > 1 && !M.golden && d ? (d > 0 ? 'lead' : 'behind') : '', S = k && FB.SITU[k].v[plan0[k]], on = S && S[2] ? k + plan0[k] : '', q = { ...plan0, ...(on ? S[2] : {}), ...(M.shout ? FB.SHOUT[M.shout.k].o : {}) };
    PL.us = q; M.form = on && S[3] || cfg.tactic; K.us = FB.boostOf(q, M.form, cfg.boost); (M.P || []).forEach(p => { p.tgt = null; }); if (on !== mode0) { mode0 = on; if (on && !quiet) emit('order', { text: S[0], sub: FB.SITU[k].name }); }
  };
  M.opPlan = k => { PL.op = { ...FB.planOf(k), power: PL.op.power }; M.P.forEach(p => { p.tgt = null; }); }; // 상대가 후반에 작전을 바꾼다
  M.setPlan = (p, t) => { plan0 = FB.planOf(p); if (t) cfg.tactic = t; mode0 = ''; replan(); }; M.bonus = () => K.us;
  M.doShout = k => { if (M.shout || M.shoutCd > 0 || M.phase !== 'play') return false; M.shout = { k, t: FB.SHOUT_T }; replan(1); emit('shout', { k }); return true; };
  const emit = (type, d = {}) => M.on(type, d);
  const mk = (side, slot) => {
    const o = cfg.opp.ovr, s = side === 'us' ? cfg.stats[slot] : { BY: [8, 0, -6, -10, 2], HY: [-2, 8, -4, -8, 5], KIRA: [-2, 2, 8, -6, 6], JW: [-8, -3, 3, 9, -4], JAY: [-12, -7, 0, 9, -14] }[slot].map(v => v + o);
    return {
      id: side + slot, side, slot, gk: slot === 'JAY', dir: side === 'us' ? -1 : 1, s, x: 0, z: 0, vx: 0, vz: 0, h: side === 'us' ? Math.PI : 0, ph: R() * 6, spd: 0,
      act: null, at: 0, ad: 1, flip: false, stun: 0, frozen: 0, burst: 0, safe: 0, cd: 0, think: R() * .3, hold: 0, boost: 0, phantom: 0, run: null, tgt: null, tgtT: 0, dive: null, seed: R() * 9, drib: 0, stam: 1, lean: 0, wind: null,
      named: side === 'op' && cfg.opp.named[slot]
    };
  };
  M.P = []; ['us', 'op'].forEach(s => FB.SLOTS.forEach(k => M.P.push(mk(s, k))));
  const b = M.ball = { x: 0, y: .2, z: 0, vx: 0, vy: 0, vz: 0, curve: 0, owner: null, last: null, lastT: -9, shot: null, pass: null, dead: false, spin: 0, foot: 1 };
  const team = s => M.P.filter(p => p.side === s), out = s => M.P.filter(p => p.side === s && !p.gk), other = s => (s === 'us' ? 'op' : 'us');
  const gkOf = s => M.P.find(p => p.side === s && p.gk), goalZ = p => p.dir * L, ownZ = p => -p.dir * L;
  const able = p => p.stun <= 0 && p.frozen <= 0 && p.act !== 'fall' && p.act !== 'stumble' && p.act !== 'slide';
  const near = (list, q, f) => { let m = null, d = 1e9; for (const p of list) { if (f && !f(p)) continue; const k = dist(p, q); if (k < d) { d = k; m = p; } } return m; };
  const act = (p, a, flip = false, dur) => { p.act = a; p.at = 0; p.ad = dur || FB.ANIMS[a].dur; p.flip = flip; };
  M.find = (s, k) => M.P.find(p => p.side === s && p.slot === k); M.near = near; M.team = team; M.outfield = out;
  const swing = (p, a, flip, lead, fn) => { act(p, a, flip); p.at = lead; p.wind = { t: Math.max(.02, (FB.ANIMS[a].hit || .5) * p.ad - lead), fn }; }; // 다리를 휘두르고, 발이 볼에 닿는 순간 fn
  M.nm = p => (p.side === 'us' ? FB.nameOf(p.slot) : p.named ? p.named.name : '상대 ' + FB.SQUAD[p.slot].pos);
  const UL = cfg.ults || Object.fromEntries(FB.SLOTS.map(k => [k, { k: FB.SQUAD[k].ult, alt: null, st: 1 }])), perk = (p, v) => p.side === 'us' && !!cfg.perks && cfg.perks[p.slot] === v; // 선수 성장: 필살기 종류·단계, 성장 방향의 특기
  M.eagleCost = [50, 45, 40][UL.JAY.st - 1];
  const gauge = n => { M.gauge = clamp(M.gauge + n * (1 + K.us.gauge) * (RU.storm ? 1.9 : 1), 0, 100); };
  replan(1);
  const direct = () => cfg.mode === 'direct' && !cfg.auto;

  // ---- 볼 ----
  // ---- 골레이로 ----  골문에만 서 있지 않는다: 볼이 멀면 앞으로 나와 뒷공간을 지우고, 우리 볼이면 다섯 번째 선수로 빌드업을 돕는다
  const gkOff = p => Math.abs(p.z - ownZ(p)), gkUp = s => ({ high: 1.2, mid: 1, low: .8 }[PL[s].line]) * ({ sweep: 1.28, stay: .5 }[PL[s].rJAY] || 1) * (1 + (gkOf(s).s[4] - 70) * .004);
  const exposed = (gk, d) => gk.fly || gkOff(gk) > Math.max(6.4, d * .36); // 골문이 정말 비어 있나
  const outlet = p => { // 역습 스로: 수비보다 앞에 있는 동료
    const foes = out(other(p.side)); let g = null, bs = 0; for (const q of out(p.side)) { if (!able(q)) continue; const up = (q.z - p.z) * p.dir; if (up < 9 || dist(p, q) > 25) continue; const n = foes.filter(f => able(f) && (f.z - q.z) * p.dir > .3 && Math.abs(f.x - q.x) < 6).length, f = near(foes, q), s = up * .1 - n * .8 + Math.min(2.5, f ? dist(f, q) : 3) * .5; if (s > bs + .6) { bs = s; g = q; } } return g; };
  const solo = c => { const s = other(c.side), gz = ownZ(gkOf(s)), dz = Math.abs(c.z - gz); return !out(s).some(q => able(q) && Math.abs(q.z - gz) < dz - .2 && Math.abs(q.x - c.x * Math.abs(q.z - gz) / (dz || 1)) < 1.5); }; // 수비를 다 벗겨 냈나
  const hands = p => p.gk && !p.fly && !p.feet; // 골레이로가 손으로 볼을 든 상태. 백패스는 발로만 다룬다
  const two = (s, d) => !!(RU.far && d >= RU.far || RU.link && M.lkS === s && M.link >= RU.link); M.two = two; // 이 자리에서 넣으면 2점인가
  function release(p) { b.owner = null; b.last = p; b.lastT = M.t; b.curve = 0; b.shot = null; b.pass = null; }
  function give(p) {
    if (M.lkS !== p.side) { M.lkS = p.side; M.link = 0; }
    const prev = b.owner, ps = b.pass, by = b.y, sh0 = b.shot; b.owner = p; b.shot = null; b.loose = null; p.wind = null; b.vx = b.vy = b.vz = 0; b.curve = 0;
    if (b.pass) { const from = b.pass.from; if (from.side === p.side && from !== p) { M.link++; if (p.side === 'us') { M.st.passes++; gauge(from.slot === 'KIRA' && perk(from, 'a') || p.slot === 'KIRA' && perk(p, 'a') ? 7 : 4); if (p.slot === 'BY' && perk(p, 'b') || /JW|JAY/.test(from.slot) && perk(from, 'b')) { p.burst = Math.max(p.burst, .9); } } emit('passok', { p }); } else if (from.side !== p.side) { emit('cut', { p }); if (p.side === 'us') { M.st.steals++; gauge(12); } } b.pass = null; }
    if (M.gkU) M.gkU[other(p.side)] = 0; if (p.gk) p.feet = !!(ps && ps.from.side === p.side) || gkOff(p) > 6.2; if (p.gk && !p.fly && !prev && b.last && b.last.side !== p.side && !sh0 && gkOff(p) > 3.2) { M.st.gk[p.side].sweep++; emit('word', { p, text: '뒷공간 차단', good: p.side === 'us' ? 1 : 0 }); } if (p.gk && p.side === 'us' && direct()) p.hold = 4; else if (p.gk) p.hold = p.fly ? .45 : p.feet ? 1.7 : clamp(.9 - (p.s[2] - 70) * .014, .45, 1.05); p.think = .35; p.drib = 0; if (prev ? prev.side !== p.side : b.last && b.last.side !== p.side) { M.brk[p.side] = M.t + 3 + K[p.side].brk; M.lostT[other(p.side)] = M.t + 3; if (PL[p.side].atk === 'fast' && M.phase === 'play') { p.think = .12; M.P.forEach(q => { if (q.side === p.side) q.tgt = null; }); } }
    if (p.side === 'us') { M.ctrl = p; if (!prev || prev.side !== 'us') M.sinceChoice = .9; } else if (!prev || prev.side !== 'op') M.sinceChoice = 0;
    if (ps && ps.from.side === p.side && p === ps.to && p.side === 'us') {
      if (ps.wall && able(ps.wall)) { const w = ps.wall; M.sinceChoice = -1.2; pass(p, w, { safe: ps.wok, cut: !ps.wok, lead: 4.5, quick: true }); emit('word', { p, text: '원투 패스', good: 1 }); return; }
      if (ps.cross && cfg.mode === 'choice' && !cfg.auto && hyp(p.x, goalZ(p) - p.z) < 11) M.chain = { p, y: by };
    }
    if (M.buf && p === M.ctrl && direct()) { const u = M.buf; M.buf = null; if (M.t < u.t) { if (u.k === 'shoot') { shoot(p, { power: u.pw, ax: M.input.x, volley: by > .5, quick: true }); emit('word', { p, text: by > .5 ? '발리 슛' : '원터치 슛', good: 1 }); } else M.cmd.pass(u.lob, true); } }
  }
  function kick(p, tx, ty, tz, T) { // T초 뒤 (tx,ty,tz) 에 닿게 차기
    release(p); T = Math.max(.12, T);
    b.vx = (tx - b.x) / T; b.vz = (tz - b.z) / T; b.vy = (ty - b.y) / T + .5 * GRAV * T;
  }
  const laneBlock = (p, q, foes) => { let m = 0; const dx = q.x - p.x, dz = q.z - p.z, d2 = dx * dx + dz * dz || 1; for (const f of foes) { const t = ((f.x - p.x) * dx + (f.z - p.z) * dz) / d2; if (t < .08 || t > 1.02) continue; const o = hyp(p.x + dx * t - f.x, p.z + dz * t - f.z); if (o < 1.5) m = Math.max(m, 1.5 - o); } return m; };
  const gkCost = p => { const Z = PL[p.side], f = near(out(other(p.side)), p, able), hot = f && dist(f, p) < 2.7; return (p.z * p.dir < -1 ? hot ? -1.7 : .1 : hot ? -.4 : 1.1) - (Z.atk === 'poss' ? .5 : 0) - (Z.rJAY === 'sweep' ? .7 : 0); }; // 우리 진영에서 압박을 받으면 골레이로가 가장 좋은 출구다
  function receiver(p, dx, dz, lob) {
    const foes = team(other(p.side)); let best = null, bs = -1e9;
    const Z = PL[p.side], A = Z.atk, bk = breaking(p.side);
    for (const q of team(p.side)) {
      if (q === p || !able(q) || (q.gk && !q.fly && !dx && !dz && (M.gkU[p.side] || PL[p.side].rJAY === 'stay' || p.z * p.dir > 3 || laneBlock(p, q, foes) > .5))) continue; // 규칙: 골레이로는 상대가 볼을 건드리기 전에 두 번 받을 수 없다
      const ax = q.x - p.x, az = q.z - p.z, d = hyp(ax, az); if (d < 1.8 || d > 24) continue;
      let s = az * p.dir * (bk ? .26 : A === 'poss' ? .05 : .12) - d * (A === 'poss' ? .09 : .05) - (q.gk ? q.fly ? .4 : gkCost(p) : 0) + (A === 'pivo' && q.slot === 'BY' ? 1.3 : 0) + az * p.dir * (Z.tempo === 'fast' ? .05 : Z.tempo === 'slow' ? -.04 : 0) + (Z.ace === q.slot ? 1.2 : 0) + (q.slot === 'KIRA' && Z.rKIRA === 'play' ? .6 : 0) + (p.gk && Z.rJAY ? (Z.rJAY === 'long' ? .16 : -.16) * d : 0);
      if (dx || dz) s += (ax * dx + az * dz) / d * 3.4;
      s -= laneBlock(p, q, foes) * (lob ? .5 : 2.2); const f = near(foes, q); if (f) s += clamp(dist(f, q) - 1.2, -1, 2) * .5;
      if (s > bs) { bs = s; best = q; }
    }
    return best;
  }
  // 직접 조작: 조이스틱을 민 방향에서 가장 가까운 동료. 방향에서 벗어날수록 멀리 있는 것으로 친다
  function aimed(p, dx, dz) {
    const l = hyp(dx, dz); if (l < .15) return null; let best = null, bs = 1e9;
    for (const q of team(p.side)) {
      if (q === p || !able(q)) continue; const ax = q.x - p.x, az = q.z - p.z, d = hyp(ax, az); if (d < 1.2) continue;
      const g = Math.acos(clamp((ax * dx + az * dz) / d / l, -1, 1)), c = (d + 1.5) * (1 + 1.6 * g * g) + (g > .8 ? 14 + (g - .8) * 30 : 0) + (q.gk && !q.fly ? 2.5 : 0); if (c < bs) { bs = c; best = q; }
    }
    return best;
  }
  // 측면 깊은 곳에서 띄우면 크로스: 골문 앞에 있거나 곧 들어올 동료에게
  const inCross = p => !p.gk && Math.abs(p.x) > 3.6 && Math.abs(goalZ(p) - p.z) < 10.5, crossTo = p => { let g = null, bs = 1e9; for (const q of out(p.side)) { if (q === p || !able(q)) continue; const c = hyp(q.x + Math.sign(p.x) * 1.2, goalZ(p) - p.dir * 5 - q.z); if (c < 7.5 && c < bs) { bs = c; g = q; } } return g; };
  M.crossOk = () => { const p = M.ctrl; return !!(p && b.owner === p && inCross(p) && crossTo(p)); };
  const target = (p, lob) => aimed(p, M.input.x, M.input.z) || receiver(p, 0, 0, lob);
  M.aimReceiver = () => { const p = M.ctrl; return p && b.owner === p && !p.wind ? target(p) : null; };
  M.gkU = { us: 0, op: 0 };
  function pass(p, q, o = {}) {
    if (p.gk && !p.fly) { M.gkU[p.side] = 1; M.st.gk[p.side][hands(p) && dist(p, q) > 11 ? 'thr' : 'build']++; }
    p.h = Math.atan2(q.x - p.x, q.z - p.z); emit('windup', { p, q, kind: o.lob ? 'lob' : 'pass' });
    if (o.quick) { act(p, 'pass', FB.lefty(p.slot)); p.at = .1; doPass(p, q, o); } else swing(p, hands(p) ? 'throw' : o.lob ? 'cross' : 'pass', FB.lefty(p.slot), hands(p) ? .12 : o.lob ? .1 : .05, () => doPass(p, q, o));
  }
  function doPass(p, q, o) {
    const d0 = dist(p, q), v = 9.5 + d0 * .55; let T = d0 / v;
    let tx = q.x + q.vx * T * .9, tz = q.z + q.vz * T * .9;
    if (o.lob) { T = clamp(.55 + d0 * .035, .7, 1.25); const adv = (o.aim ? 1.2 : clamp(3 + q.s[1] * .02, 2, 5)) * p.dir; tx = clamp(q.x + q.vx * T * .5, -W + 1.2, W - 1.2); tz = clamp(q.z + q.vz * T * .4 + adv, -L + 2.5, L - 2.5); }
    if (o.lead) { tz += p.dir * o.lead; } if (o.cross) { tx = clamp(-Math.sign(p.x) * (1 + R() * 1.4), -W + 1, W - 1); tz = p.dir * (L - 4.2 - R() * 1.6); T = clamp(.6 + hyp(tx - p.x, tz - p.z) * .04, .75, 1.15); }
    tx = clamp(tx, -W + .4, W - .4); tz = clamp(tz, -L + .6, L - .6); p.h = Math.atan2(tx - p.x, tz - p.z);
    const err = o.safe || M.chrono > 0 ? 0 : (1 - p.s[2] / 110) * d0 * (o.aim ? .035 : .1) * (PL[p.side].tempo === 'fast' ? 1.15 : PL[p.side].tempo === 'slow' ? .8 : 1); tx += (R() - .5) * err; tz += (R() - .5) * err;
    if (o.lob) kick(p, tx, o.cross ? .95 : .3, tz, T); else { T = hyp(tx - b.x, tz - b.z) / v; kick(p, tx, .2, tz, T); b.vy = Math.min(b.vy, 1.4); b.vx *= 1.12; b.vz *= 1.12; }
    b.pass = { from: p, to: q, lob: !!o.lob, safe: !!o.safe || (p.side === 'us' && M.chrono > 0), cut: null, x: tx, z: tz, t: M.t + T };
    b.pass.aim = !!o.aim; b.pass.cross = o.cross; b.pass.wall = o.wall; b.pass.wok = o.wok;
    q.run = { x: tx, z: tz, until: M.t + T + .25, v: o.cross ? Math.max(7, hyp(q.x - tx, q.z - tz) / T * 1.08) : o.aim ? clamp(hyp(q.x - tx, q.z - tz) / T * 1.15, 4, 8) : 0 };
    if (o.wall) o.wall.run = { x: clamp(o.wall.x + (o.wside || 1) * 1.6, -W + 1, W - 1), z: clamp(o.wall.z + p.dir * 6.5, -L + 3, L - 3), until: M.t + 2, v: 8 };
    if (o.cut) { // 읽힌 패스: 수비수가 길목으로 뛰어들어 끊음
      const f = near(out(other(p.side)), { x: lerp(p.x, tx, .6), z: lerp(p.z, tz, .6) }, able);
      if (f) { const k = clamp(((f.x - p.x) * (tx - p.x) + (f.z - p.z) * (tz - p.z)) / (hyp(tx - p.x, tz - p.z) ** 2 || 1), .35, .92); b.pass.cut = f; f.run = { x: lerp(p.x, tx, k), z: lerp(p.z, tz, k), until: M.t + T * k + .35, v: 13 }; }
    }
    if (p.side === 'us' && !q.gk) M.ctrl = q;
    emit('pass', { p, q, lob: !!o.lob });
  }
  // 슛: power 0~1.15, ax = 좌우 겨냥 -1~1. 초록 구간(.72~.9) = PERFECT
  function shoot(p, o = {}) {
    p.h = Math.atan2((o.ax || 0) * 1.5 - p.x, goalZ(p) - p.z); emit('windup', { p, kind: 'shoot' });
    if (o.quick) { act(p, o.head ? 'header' : 'kick', FB.lefty(p.slot)); p.at = p.ad * .4; doShoot(p, o); } else swing(p, o.head ? 'header' : o.super ? 'super' : 'kick', FB.lefty(p.slot), o.super ? .2 : .08, () => doShoot(p, o));
  }
  function doShoot(p, o) {
    const gz = goalZ(p), gk = gkOf(other(p.side)), pw = o.power ?? .8, d = hyp(p.x, gz - p.z), perfect = o.perfect ?? (pw >= .72 && pw <= .9);
    let tx = o.ax != null && Math.abs(o.ax) > .15 ? clamp(o.ax * 1.25, -1, 1) * (GW - .3) : (gk.x > .15 ? -1 : gk.x < -.15 ? 1 : R() < .5 ? -1 : 1) * (GW - .35 - R() * .7);
    let ty = pw > .93 ? 1.6 + (pw - .93) * 7 : .25 + pw * 1.7 * (.5 + R() * .6), sig = perfect ? .1 : clamp((.18 + d * .035 + (80 - p.s[0]) * .008) * Math.max(.45, 1 + adv(other(p.side)) * .15) * (1 - K[p.side].shot - (p.slot === 'BY' ? K[p.side].pivo : 0)) * (d > 8 ? 1 + K[other(p.side)].far : 1), .12, 1.1);
    const f = near(out(other(p.side)), p); if (f && dist(f, p) < 1.3 && !perfect) sig += .3;
    if (o.boost || p.boost > 0) sig *= .5; const hard = p.slot === 'BY' && perk(p, 'a'); if (hard || p.slot === 'HY' && perk(p, 'b') && d < 9) sig *= .75;
    tx += (R() - .5) * 2 * sig; ty = Math.max(.15, ty + (R() - .5) * sig);
    let v = 15 + Math.min(pw, 1) * 7 + (p.s[0] - 60) * .11 + (perfect ? 3 : 0) + (p.boost > 0 ? 3 : 0) + (hard ? 1.5 : 0);
    if (o.force) { // 선택 모드: 정해진 결과가 물리로 자연스럽게 보이도록 겨냥
      const s = tx < 0 ? -1 : 1;
      if (o.force === 'goal') { tx = s * (GW - .35); ty = R() < .5 ? .35 : 1.75; v = Math.max(v, 21); }
      if (o.force === 'save') { tx = s * (.5 + R() * 1.1); ty = .4 + R() * 1.2; }
      if (o.force === 'post') { tx = s * GW; ty = .9 + R() * .8; }
      if (o.force === 'miss') { if (R() < .5) { tx = s * (GW + .5 + R()); } else ty = GH + .5 + R(); }
    }
    if (o.super) { tx = (gk.x > 0 ? -1 : 1) * (GW - .4); ty = 1 + R() * .8; v = 30; }
    if (o.aim) { [tx, ty] = o.aim; v = o.v || v; } // 직접 겨눈 마지막 슛(js/drama.js)
    p.h = Math.atan2(tx - p.x, gz - p.z); p.boost = 0;
    const chip = o.style === 'chip' && !o.force; if (chip) { v = hyp(tx - b.x, gz - b.z) / clamp(.62 + d * .038, .72, 1.35); ty = .75 + pw * .75 + (R() - .5) * sig * .8; } // 칩샷: 높이 띄워 골레이로 머리 위로. 힘이 너무 세면 골대를 넘긴다
    else if (o.style === 'chip') { v = 11; if (o.force === 'goal') ty = 1.2; } if (o.style === 'curl') v = Math.min(v, 19); if (o.style === 'power') v += 4; if (o.op) v *= 1.15;
    const D = hyp(tx - b.x, gz - b.z), T = D / v; kick(p, tx, ty, gz, T);
    if (o.aim) { b.curve = o.curve || 0; b.vx -= b.curve * T / 2; }
    else if (o.style === 'cyc') { b.curve = -Math.sign(tx || 1) * 21; b.vx -= b.curve * T / 2; }
    else if (o.style === 'curl') { b.curve = -Math.sign(tx || 1) * 16; b.vx -= b.curve * T / 2; }
    else if (!o.super && !chip && D > 7 && !o.force) { b.curve = (R() - .5) * 5; b.vx -= b.curve * T / 2; }
    b.shot = { by: p, side: p.side, super: !!o.super, kind: o.kind || 'meteor', perfect, t0: M.t, T, tx, ty, op: !!o.op, force: o.force || null, style: o.style || (o.volley ? 'volley' : ''), gkT: 0, done: false, d };
    M.st.shots[p.side === 'us' ? 0 : 1]++; if (p.side === 'us') gauge(6);
    emit('shot', { p, super: !!o.super, perfect, d, style: b.shot.style });
    planSave(gk, o.super);
  }
  function planSave(gk, sup) {
    const s = b.shot, on = Math.abs(s.tx) < GW + .1 && s.ty < GH + .1, up = (gk.side === 'us' ? 0 : diff * 4) / 100 + adv(gk.side) * .1 + K[gk.side].save, skill = gk.s[3] / 100 + up + (s.d < 8 ? (gk.s[0] - 60) * .008 : 0), react = (gk.s[1] + 16) / 100 + up; // 선방·1대1 = 손이 닿는 범위, 반응 = 출발
    s.on = on; const T = Math.abs(gk.z - b.z) / Math.max(1, Math.abs(b.vz)), cross = b.x + b.vx * T + .5 * b.curve * T * T, slow = M.chrono > 0 && gk.side === 'op' ? .5 : 1;
    let rd = clamp(.34 - react * .16 + R() * .07, .12, .4), v = (2.6 + skill * 4.6) * slow, will;
    const need = Math.abs(cross - gk.x) - .5 - (gk.s[4] - 58) * .005 - (s.style === 'chip' ? 0 : clamp((Math.abs(gk.z - ownZ(gk)) - 1.9) / 1.3, 0, 1) * .5), can = v * Math.max(0, T - rd) + .12;
    will = need <= can && !(s.ty > 1.95 && R() < .5);
    if (exposed(gk, s.d)) { s.will = false; s.cross = cross; return; } if (gk.slot === 'JAY' && perk(gk, 'a')) rd *= .8; // 파워플레이로 골문을 비웠다
    if (s.style === 'chip' && !s.force) { const hz = b.y + b.vy * T - .5 * GRAV * T * T; if (hz > 1.95) will = false; else if (will && s.d > 6) will = R() < .75; } // 앞으로 나온 골레이로는 칩샷을 못 막는다
    if (sup) will = R() < (s.kind === 'bolt' ? clamp((s.d - 6) * .045, .08, .5) : s.kind === 'cannon' ? clamp((s.d - 10) * .02, .06, .5) : clamp((s.d - 13) * .06, .03, .4)) * (skill + .1);
    if (s.force) { will = s.force === 'save'; if (will) { rd = Math.min(rd, T * .4); v = Math.max(v, need / Math.max(.08, T - rd) + 1); } }
    s.will = will && on; s.cross = cross; if (gk.side === 'op') ironTry(gk, s);
    // 우리 골레이로가 못 막을 슛이면 이글 아이 기회
    if (gk.side === 'us' && on && !s.will && M.gauge >= M.eagleCost && !s.force?.startsWith('x')) { M.saveQ = { t: 1.15 }; emit('saveq', {}); if (cfg.auto) M.doSave(); }
    gk.dive = { t0: M.t + rd, tx: s.will ? cross : gk.x + Math.sign(cross - gk.x || 1) * Math.min(can + .3, Math.max(.4, Math.abs(cross - gk.x) - .75)), v: s.will ? Math.max(v, need / Math.max(.05, T - rd)) : v, low: s.ty < 1.1, small: Math.abs(cross - gk.x) < .55, k: s.d < 7.5 && gkOff(gk) > 1.7 && Math.abs(cross - gk.x) < 1.15 && s.style !== 'chip' }; if (M.after0) { const f = M.after0; M.after0 = null; f(); } // k: 가까운 1대1은 몸을 벌려 막는다
  }
  M.reach = (tx, ty, sure) => { // 마지막 수비: 플레이어가 고른 쪽으로 골레이로가 몸을 날린다
    const s = b.shot, gk = gkOf('us'); if (!s) return; const T = Math.max(.05, Math.abs(gk.z - b.z) / Math.max(1, Math.abs(b.vz))), ok = sure ?? Math.abs(s.cross - tx) < .95; s.force = 'xs'; s.will = s.sure = ok; gk.act = null;
    const x = ok ? s.cross : clamp(tx, -GW, GW); gk.dive = { t0: M.t, tx: x, v: Math.max(7, Math.abs(x - gk.x) / Math.max(.05, T * .85)), low: ty < 1, small: Math.abs(x - gk.x) < .4 }; return ok;
  };
  M.doSave = () => {
    if (!M.saveQ || !b.shot) return false;
    M.saveQ = null; M.gauge -= M.eagleCost; const gk = gkOf('us'), s = b.shot; s.will = true; s.sure = true;
    const T = Math.abs(gk.z - b.z) / Math.max(1, Math.abs(b.vz)); gk.act = null; gk.dive = { t0: M.t, tx: s.cross, v: Math.max(8, Math.abs(s.cross - gk.x) / Math.max(.04, T * .8)), low: s.ty < 1.1, small: Math.abs(s.cross - gk.x) < .4 };
    emit('eagle', { p: gk }); return true;
  };
  function steal(f, c, word) {
    give(f); f.safe = .7; act(c, 'stumble', R() < .5); c.stun = .7; c.wind = null;
    if (f.side === 'us') { M.st.steals++; gauge(f.slot === 'JW' && perk(f, 'a') ? 20 : 12); }
    emit('steal', { p: f, c, word });
  }
  function knock(f, p, kind = 'fall', st = 1.2) { act(f, kind, f.x > p.x); f.stun = st; f.wind = null; const d = dist(f, p) || 1; f.vx = (f.x - p.x) / d * 3.5; f.vz = (f.z - p.z) / d * 3.5; if (b.owner === f) { release(f); b.vx = (R() - .5) * 4; b.vz = (R() - .5) * 4; } }

  // ---- 개인기 ----  ok: 선택 모드에서 미리 정한 결과 (직접 조작이면 undefined)
  function trick(p, id, o = {}) {
    if (p.cd > 0 && o.ok === undefined || !able(p) || b.owner !== p || p.wind) return false;
    const t = FB.TRICKS[id], ix = M.input.x, iz = M.input.z, foe = o.foe || near(out(other(p.side)), p, able);
    let side = p === M.ctrl && direct() && hyp(ix, iz) > .2 ? Math.sign(angDiff(Math.atan2(ix, iz), p.h)) || 1 : foe ? (Math.sign(angDiff(p.h, Math.atan2(foe.x - p.x, foe.z - p.z))) || (R() < .5 ? -1 : 1)) : (R() < .5 ? -1 : 1);
    if (o.side) side = o.side; else if (Math.abs(p.x + Math.cos(p.h) * side * 2.5) > W - .6) side = -side;
    const an = o.anim || id; act(p, an, side < 0); p.cd = t.cd; p.safe = t.cd < 1.5 ? .5 : .62; p.vx *= .35; p.vz *= .35;
    const sp = t.dash * (.86 + p.s[4] / 500), want = p === M.ctrl && direct() && hyp(ix, iz) > .3 ? Math.atan2(ix, iz) : Math.atan2(clamp(-p.x * .15, -.6, .6), p.dir), h = want + side * t.turn * (o.ok === undefined ? .55 : .62);
    p.trick = { id, an, t, side, foe, ok: o.ok, h, sp, then: o.then, go: FB.ANIMS[an].dur * .52, done: false, w: p.h };
    emit('trick', { p, id, foe, duel: o.ok !== undefined }); return true;
  }
  function trickGo(p) { // 동작 중반: 치고 나가며 판정
    const k = p.trick, t = k.t; k.done = true;
    if (b.owner !== p) return;
    if (k.ok === false) { const f = k.foe; emit('trickfail', { p, f }); if (f && dist(f, p) < 4) { f.x = lerp(f.x, p.x, .5); f.z = lerp(f.z, p.z, .5); steal(f, p, '읽혔다!'); } else { release(p); b.vx = (R() - .5) * 6; b.vz = p.dir * 5; } return; }
    p.vx = Math.sin(k.h) * k.sp; p.vz = Math.cos(k.h) * k.sp; p.h = k.h; p.burst = .75; p.safe = Math.max(p.safe, k.ok ? 1 : .35);
    let n = 0;
    for (const f of out(other(p.side))) {
      const d = dist(f, p); if (!able(f) && f.act !== 'slide') continue;
      const front = Math.abs(angDiff(Math.atan2(f.x - p.x, f.z - p.z), k.w)) < 1.3;
      if (k.ok ? f === k.foe || d < 1.3 : d < (t.area ? 2.4 : 1.9) && (front || t.area) && (f.act === 'slide' || R() < .5 + (p.s[4] - f.s[3]) * .012 + t.stars * .04)) { act(f, f.act === 'slide' ? 'slide' : R() < .5 ? 'stumble' : 'fall', R() < .5); f.stun = 1.1; n++; }
    }
    if (n || k.ok) { if (p.side === 'us') { M.st.tricks++; gauge(p.slot === 'KIRA' && perk(p, 'b') ? 22 : 12); if (p.slot === 'HY' && perk(p, 'a')) p.burst = 1.5; } p.boost = t.shot ? 4 : 2; emit('trickok', { p, n }); if (k.then) p.after = { t: .34, fn: k.then }; }
  }
  // ---- 태클 ----
  function tackle(p, o = {}) {
    if (!able(p) || p.act) return false;
    const c = b.owner && b.owner.side !== p.side ? b.owner : null, q = c && dist(c, p) < 5 ? aimFoot(c, .2) : !b.owner && dist(b, p) < 5 ? { x: b.x + b.vx * .16, z: b.z + b.vz * .16 } : { x: p.x + Math.sin(p.h) * 2, z: p.z + Math.cos(p.h) * 2 };
    p.h = Math.atan2(q.x - p.x, q.z - p.z); const v = o.ok !== undefined ? clamp((dist(p, q) - .8) / .2 * 1.3, 6.5, 13) : 9;
    p.vx = Math.sin(p.h) * v; p.vz = Math.cos(p.h) * v; act(p, 'slide', R() < .5); p.tk = { ok: o.ok, hit: false }; emit('tackle', { p }); return true;
  }
  const aimFoot = (c, t) => ({ x: c.x + c.vx * t + Math.sin(c.h) * .35, z: c.z + c.vz * t + Math.cos(c.h) * .35 }); // 태클은 몸이 아니라 발 앞의 볼을 겨눈다
  // 태클 성공: 1) 발끝이 볼을 걷어 내고 2) 상대는 다리에 걸려 넘어지고 3) 미끄러짐이 끝나면 일어나 볼을 챙긴다
  function hook(p, o, word) {
    if (o) release(o); else { b.pass = null; b.shot = null; b.curve = 0; }
    p.vx *= .6; p.vz *= .6; const T = Math.max(.2, p.ad - p.at) + .08, sl = (1 - Math.exp(-2.6 * T)) / 2.6, tx = clamp(p.x + p.vx * sl + Math.sin(p.h) * .75, -W + .7, W - .7), tz = clamp(p.z + p.vz * sl + Math.cos(p.h) * .75, -L + 1.4, L - 1.4), k = .9 / (1 - Math.exp(-.9 * T));
    b.vx = (tx - b.x) * k; b.vz = (tz - b.z) * k; b.vy = 1.5; b.loose = { p, t: M.t + T + .7 }; p.stun = 0;
    if (o) { o.wind = o.trick = null; o.act = null; o.burst = o.safe = 0; o.stun = 1.4; const fl = Math.cos(p.h) * (o.x - p.x) - Math.sin(p.h) * (o.z - p.z) > 0; const run = Math.max(3.4, o.spd); o.vx = Math.sin(o.h) * run; o.vz = Math.cos(o.h) * run; o.after = { t: .07, fn: () => act(o, 'fall', fl) }; }
    if (p.side === 'us') { M.st.steals++; gauge(p.slot === 'JW' && perk(p, 'a') ? 20 : 12); M.ctrl = p; } emit('steal', { p, c: o, word });
  }
  const slid = (p, o) => { const m = 1.15; p.at *= m / p.ad; p.ad = m; p.stun = 1.05; if (!o.act && !o.trick) act(o, 'hop'); }; // 헛친 태클: 상대는 볼과 함께 뛰어넘고, 태클한 선수는 바닥에 남는다

  // ---- 필살기 ----
  // 공격 기술은 볼을 가진 선수만, 수비 기술(아크틱 월)은 상대가 볼을 가졌을 때만, 이글 아이는 상대 슛 순간(doSave)에만 나간다
  M.attacking = () => (b.owner ? b.owner.side === 'us' : !(b.pass && b.pass.from.side === 'op'));
  M.ultWhy = () => { // 지금 쓸 수 있으면 { p, kind }, 아니면 { p(버튼에 보일 선수), why(이유) }
    const o = b.owner, wall = M.find('us', 'JW');
    if (M.attacking()) {
      const p = o || M.ctrl, d = p ? hyp(p.x, goalZ(p) - p.z) : 99; if (!p) return { why: '지금은 쓸 수 없어요' }; const U = UL[p.slot], kind = /JW|JAY/.test(p.slot) ? U.alt : U.k, st = U.st > 1; // 픽소·골레이로는 두 번째 기술이 공격용
      if (!kind) return p.gk ? { p, why: `${FB.SQUAD.JAY.skill}는 상대 슛 순간에 써요` } : { p, why: `${FB.SQUAD.JW.skill}은 상대가 볼을 잡았을 때 써요` };
      if (o !== p || !able(p) || p.ultRun) return { p, kind, why: '볼을 잡은 뒤에 쓸 수 있어요' }; if (d > ({ meteor: st ? 26 : 20, bolt: st ? 21 : 16, cannon: st ? 99 : 28 }[kind] || 99)) return { p, kind, why: '상대 골대에 더 가까이 가야 해요' };
      if ((kind === 'route' || kind === 'wing') && !ahead(p)) return { p, kind, why: '앞에 패스를 받을 동료가 없어요' }; return { p, kind };
    }
    if (!able(wall) || wall.ultRun || o && o.gk) return { p: wall, why: '지금은 쓸 수 없어요' }; if (dist(wall, b) > 12) return { p: wall, why: `${M.nm(wall)}${FB.josa(M.nm(wall), '가')} 볼에서 너무 멀어요` }; return { p: wall, kind: 'arctic' };
  };
  const ahead = p => { let m = null, s = 1e9; for (const q of out(p.side)) { if (q === p || !able(q) || q.z > p.z + 2 || dist(p, q) < 3) continue; const f = near(out(other(p.side)), q), v = q.z - Math.min(3, f ? dist(f, q) : 3) * 1.5; if (v < s) { s = v; m = q; } } return m; }; // 가장 앞에 있으면서 비어 있는 동료
  // 합체 필살기: 한 경기에 한 번. 쓸 수 있으면 { id, p, q }
  M.combo = () => {
    if (M.comboUsed || M.gauge < 100 || !cfg.combos || !cfg.combos.length || M.phase !== 'play' || b.dead || b.shot || !b.owner || b.owner.ultRun || b.owner.gk) return null; const o = b.owner, us = o.side === 'us', d = hyp(o.x, goalZ(o) - o.z);
    for (const id of ['thunder', 'time', 'zero']) {
      if (!cfg.combos.includes(id) || (id === 'zero') === us) continue; const [p, q] = FB.COMBOS[id].pair.map(k => M.find('us', k)); if (!able(p) || !able(q) || p.ultRun || q.ultRun) continue;
      if (us && (o !== p && o !== q || id === 'thunder' && d > 24)) continue; return { id, p, q };
    } return null;
  };
  M.runCombo = () => { const c = M.combo(); if (!c) return false; M.comboUsed = true; M.gauge = 0; M.st.ults++; M.choice = null; M.sinceChoice = -.6; for (const p of [c.p, c.q]) { p.wind = p.after = p.duel = p.keep = p.trick = null; p.ultRun = true; } emit('ult', { p: c.p, q: c.q, kind: c.id, combo: FB.COMBOS[c.id], go: () => fireCombo(c) }); return true; };
  function fireCombo({ id, p, q }) {
    p.ultRun = q.ultRun = false; emit('ultgo', { p: id === 'thunder' ? q : p, kind: id }); const o = b.owner;
    if (id === 'thunder') { if (o !== q) { if (o) { release(o); q.x = clamp(o.x + (o.x > 0 ? -1.1 : 1.1), -W + .6, W - .6); q.z = clamp(o.z - .4, -L + 1.2, L); } give(q); } M.ctrl = q; shoot(q, { super: true, perfect: true, force: 'goal', kind: 'thunder' }); }
    if (id === 'time') { M.chrono = 6; for (const k of [p, q]) k.phantom = k.burst = k.safe = 4.5; }
    if (id === 'zero') { for (const f of out('op')) { f.frozen = 4; f.vx = f.vz = 0; f.act = null; } const j = p; if (o && o.side !== 'us') { release(o); j.x = clamp(b.x + .5, -W + .5, W - .5); j.z = clamp(b.z + .3, -L + .8, L - .8); give(j); M.st.steals++; j.burst = 1.5; } }
  }
  M._foe = { foeUlt, bullHit }; M._tackle = tackle; M._give = give; M._shoot = shoot;
  M.canUlt = () => { if (M.gauge < 100 || M.phase !== 'play' || b.dead || b.shot || b.owner && b.owner.ultRun) return null; const u = M.ultWhy(); return u.why ? null : u.p; };
  M.ult = () => { const p = M.canUlt(); if (!p) return false; const kind = M.ultWhy().kind; M.ctrl = p; M.gauge = UL[p.slot].st > 2 ? 35 : 0; M.st.ults++; M.choice = null; M.sinceChoice = -.6; p.wind = p.after = p.duel = p.keep = null; p.ultRun = true; emit('ult', { p, kind, go: () => fireUlt(p, kind) }); return true; };
  let autoT = 1; // 자동 모드: 기술마다 제값을 하는 순간에만 쓴다
  function autoUlt(dt) {
    if (!cfg.auto || M.gauge < 100 || (autoT -= dt) > 0) return; autoT = .2; const c = M.combo(); if (c) { const o = b.owner, d = hyp(o.x, goalZ(o) - o.z); if (R() < .5 && { thunder: d < 15, time: d > 6 && d < 24, zero: o.z > 5 }[c.id]) { M.runCombo(); return; } }
    const p = M.canUlt(); if (!p) return; const d = hyp(p.x, goalZ(p) - p.z), f = near(out('op'), p, able), df = f ? dist(f, p) : 9, o = b.owner, kind = M.ultWhy().kind;
    const good = { meteor: d < 13 && Math.abs(p.x) < d, bolt: d < 10 && Math.abs(p.x) < d, blaze: df < 2.6 && d < 16, phantom: df < 3.4 && d > 5, chrono: d > 8 && d < 26, route: d > 9, cannon: d < 20 && Math.abs(p.x) < d * .7, wing: ahead(p) && ahead(p).z < 1, arctic: o && o.z > 2 && dist(p, o) < 9 }[kind]; if (good && R() < (kind === 'arctic' && o.z > 9 ? .7 : .3)) M.ult();
  }
  // ---- 라이벌 전용 필살기 ---- named.ult 이 FB.RVU 의 이름이면 여기서 처리한다
  const RVK = p => p && p.named && p.named.ult || '', okRv = p => able(p) && !p.act && !p.wind && !p.ultRun && !p.trick;
  M.foe = null; // 컷신이 끝난 뒤 이어질 일
  function foeUlt(p, kind, q, fn) { M.opG = 0; if (kind === 'pyre') M.pyre = 1; p.ultRun = true; if (q) q.ultRun = true; M.st.foe = (M.st.foe || 0) + 1; emit('opult', { p, q, kind, go: () => { p.ultRun = false; if (q) q.ultRun = false; emit('foego', { p, q, kind }); fn(); } }); }
  function foeAtk(p, dg, df) { // 볼을 가진 상대가 지금 쓸까
    const k = RVK(p), U = FB.RVU && FB.RVU[k]; if (!U || U.def || M.opG < 100 || !okRv(p)) return false;
    const mate = /phoenix|cyclone/.test(k) && !M.pyre && M.half > 1 && dg < 18 && out('op').find(m => m !== p && /phoenix|cyclone/.test(RVK(m)) && able(m));
    if (mate && Math.abs(p.x) < dg) { foeUlt(p, 'pyre', mate, () => { if (b.owner === p) shoot(p, { power: .9, perfect: true, boost: true, op: true, quick: true, kind: 'pyre', style: 'cyc' }); }); return true; }
    if (k === 'cyclone' && dg < U.dist && Math.abs(p.x) < dg) { foeUlt(p, k, null, () => { if (b.owner === p) shoot(p, { power: .85, perfect: true, boost: true, op: true, quick: true, kind: k, style: 'cyc' }); }); return true; }
    if (k === 'phoenix' && dg < U.dist && dg > 6) { foeUlt(p, k, null, () => { if (b.owner !== p) return; const behind = M.score[1] < M.score[0]; p.phantom = p.burst = p.safe = behind ? 3.2 : 2.3; p.boost = 3.5; p.fxk = k; }); return true; }
    if (k === 'hana' && dg < U.dist && dg > 8 && df < 5) { foeUlt(p, k, null, () => { if (b.owner !== p) return; p.hana = { n: 3, t: 0, s: p.x > 0 ? -1 : 1 }; p.safe = 1.6; p.fxk = k; }); return true; }
    return false;
  }
  function hanaStep(p, dt) { // 한 걸음마다 옆으로 스치며 가까운 수비 한 명을 제친다
    const h = p.hana, gz = goalZ(p); h.t -= dt; p.safe = Math.max(p.safe, .3);
    if (h.t <= 0) { if (!h.n || hyp(p.x, gz - p.z) < 6) { p.hana = null; p.burst = .8; p.safe = .5; p.boost = 2.5; return [p.vx * .5, p.vz * .5]; } h.n--; h.t = .3; h.s = p.x > W - 2.4 ? -1 : p.x < 2.4 - W ? 1 : -h.s; const f = near(out(other(p.side)), p, able); if (f && dist(f, p) < 3.2) { act(f, 'stumble', R() < .5); f.stun = .8; emit('hana', { p, f }); } else emit('hana', { p }); }
    const v = h.t > .1 ? 11 : 4, a = h.s * .8 + Math.atan2(-p.x * .4, 9); return [Math.sin(a) * v, Math.cos(a) * v * p.dir];
  }
  function bullTry(dt) { // 볼을 가진 우리 선수가 가까이 오면 어깨로 돌진한다
    const o = b.owner, w = M.opG >= 100 && o && o.side === 'us' && !o.gk && !M.choice && !b.shot && M.find('op', 'JW'); if (!w || RVK(w) !== 'bull' || !okRv(w) || !okRv(o) || o.phantom > 0 || o.duel || o.after || o.safe > .3 || dist(w, o) > FB.RVU.bull.dist || R() > dt * 2.4) return;
    foeUlt(w, 'bull', null, () => { if (b.owner !== o) return; const d = dist(w, o); if (d > 3.6) { w.x = o.x + (w.x - o.x) / d * 3.6; w.z = o.z + (w.z - o.z) / d * 3.6; } w.h = Math.atan2(o.x - w.x, o.z - w.z);
      if (cfg.mode === 'choice' && !cfg.auto) return openChoice(bullSit(o, w)); w.bull = { k: o, t: direct() ? 1.3 : 1.1 }; });
  }
  function bullHit(w, o) { w.bull = null; knock(o, w, 'fall', 1.6); for (const f of out('us')) if (f !== o && able(f) && dist(f, w) < 1.5) knock(f, w, 'stumble', .8); w.vx *= .3; w.vz *= .3; give(w); w.safe = 1; emit('smash', { p: w, f: o }); emit('steal', { p: w, c: o, word: '' }); }
  function bullMiss(w, o, t) { w.bull = null; act(w, 'fall', R() < .5); w.stun = 1.9; w.vx = Math.sin(w.h) * 6; w.vz = Math.cos(w.h) * 6; gauge(18); if (o) { o.safe = Math.max(o.safe, 1.2); o.burst = Math.max(o.burst, 1.2); emit('dodge', { p: o, f: w }); } emit('word', { p: o || w, text: t, good: 1 }); }
  function bullStep(w, dt) { const B = w.bull, o = B.k; B.t -= dt; if (b.owner !== o) { if (b.owner !== w) bullMiss(w, b.pass && b.pass.from === o ? o : null, '돌진을 피했다'); return [w.vx, w.vz]; } if (B.t < 0) { w.bull = null; return [0, 0]; } if (dist(w, o) < 1.05) { if (o.trick || o.phantom > 0 || o.safe > 0) bullMiss(w, o, '돌진을 흘려 냈다'); else bullHit(w, o); return [w.vx, w.vz]; } const d = dist(w, o); return [(o.x + o.vx * .1 - w.x) / d * 9.5, (o.z + o.vz * .1 - w.z) / d * 9.5]; }
  function bullSit(p, w) {
    bonus = 0; const n = M.nm(w), ms = out('us').filter(m => m !== p && able(m)).sort((x, y) => laneBlock(p, x, out('op')) * 5 + dist(p, x) - laneBlock(p, y, out('op')) * 5 - dist(p, y)), m = ms[0], hit = () => { w.bull = { k: p, t: 1.1 }; p.safe = 0; p.stun = .5; };
    return { kind: 'atk', p, foe: w, sit: 'bull', title: `${n}${FB.josa(n, '가')} 돌진해 온다`, text: '어깨에 걸리면 볼을 뺏긴다. 부딪히기 전에 움직여야 한다!', options: [
      opt('bull-turn', '몸을 돌려 흘리기', '성공하면 상대 혼자 넘어진다', 62 + sk(p, 4, .8), '보통', 'vturn', [pt(p), { x: clamp(p.x + (p.x > 0 ? -2 : 2), -W + 1, W - 1), z: p.z - 1 }], ok => { if (!ok) return hit(); p.safe = 1.4; w.x = lerp(w.x, p.x, .55); w.z = lerp(w.z, p.z, .55); trick(p, 'vturn', { ok: true, foe: null }); bullMiss(w, p, '돌진을 흘려 냈다'); }),
      m && opt('bull-pass', '먼저 내주기', `${M.nm(m)}에게 한 박자 빨리`, 74 + sk(p, 2, .5) - laneBlock(p, m, out('op')) * 9, '안전', 'pass', [pt(p), pt(m)], ok => { if (!ok) return hit(); pass(p, m, { safe: true, quick: true }); bullMiss(w, null, '돌진을 피했다'); }, m),
      opt('bull-hold', '버텨서 튕겨 내기', '성공하면 필살기 게이지가 크게 찬다', 46 + sk(p, 3, .9), '위험', 'wall', [pt(p), pt(w)], ok => { if (!ok) return hit(); bullMiss(w, p, '정면으로 버텼다'); gauge(30); })] };
  }
  function ironTry(gk, s) { // 들어갈 슛을 강철 벽으로 막는다. 필살기 슛은 벽을 뚫는다
    if (RVK(gk) !== 'iron' || M.opG < 100 || !s.on || s.will || exposed(gk, s.d) || !able(gk)) return; M.opG = 0; M.st.foe = (M.st.foe || 0) + 1;
    if (s.super) { M.after0 = () => emit('ironbreak', { p: gk }); return; }
    s.will = s.sure = true; s.force = null; s.iron = 1; const T = Math.abs(gk.z - b.z) / Math.max(1, Math.abs(b.vz)); gk.act = null; M.after0 = () => { gk.dive = { t0: M.t, tx: s.cross, v: Math.max(8, Math.abs(s.cross - gk.x) / Math.max(.04, T * .8)), low: s.ty < 1.1, small: true }; emit('opult', { p: gk, kind: 'iron', go: () => emit('foego', { p: gk, kind: 'iron' }) }); };
  }
  function fireUlt(p, kind) {
    p.ultRun = false; const own = b.owner === p; emit('ultgo', { p, kind });
    const st = UL[p.slot].st > 1;
    if (/meteor|bolt|cannon/.test(kind) && own) shoot(p, { super: true, perfect: true, kind });
    if (kind === 'phantom') p.phantom = p.burst = p.safe = st ? 5.2 : 3.6;
    if (kind === 'chrono') M.chrono = st ? 7 : 5;
    if (kind === 'blaze') { let n = 0; for (const f of out(other(p.side))) if (dist(f, p) < (st ? 7 : 5)) { knock(f, p, 'fall', 1.7); n++; } if (n) emit('smash', { p, f: near(out(other(p.side)), p) }); p.burst = p.safe = 3; p.boost = 5; }
    if ((kind === 'route' || kind === 'wing') && own) { const q = ahead(p); if (q) { pass(p, q, { safe: true, lob: kind === 'wing', lead: kind === 'wing' ? 0 : 2.5, quick: kind === 'route' }); q.burst = q.safe = st ? 4 : 2.8; q.boost = 6; } }
    if (kind === 'arctic') { for (const f of team(other(p.side))) if (dist(f, p) < 10 && !f.gk) { f.frozen = st ? 4.5 : 3; f.phantom = 0; f.hana = f.bull = null; f.vx = f.vz = 0; f.act = null; } const c = b.owner; if (!own && !(c && c.side === p.side)) { if (c) release(c); p.x = clamp(b.x + .5, -W + .5, W - .5); p.z = clamp(b.z + .3, -L + .8, L - .8); give(p); M.st.steals++; } }
  }

  // ---- 선택 모드: 확률과 실행 ----
  const oppOf = s => { const f = out(other(s)); return f; };
  const pctClamp = v => Math.round(clamp(v, 8, 96));
  // 지금 그라운드 상황을 읽어 이름 · 설명 · 선택지를 만든다
  //   선택지 = {id, name, sub(결과 설명), pct, risk('안전'|'보통'|'위험'), art(미리보기 동작), path(바닥 화살표), run()}
  const pick = a => a[R() * a.length | 0];
  const sideWord = s => (s < 0 ? '왼쪽' : '오른쪽'); // 화면 기준
  let bonus = 0; // 작전 상성이 확률에 주는 영향
  const opt = (id, name, sub, pct, risk, art, path, run, q) => ({ id, name, sub, pct: pctClamp(pct + bonus), risk, art, path, run, q });
  const sk = (p, i, k = .85) => (p.s[i] - cfg.opp.ovr) * k;
  const pt = q => ({ x: q.x, z: q.z });
  const goalPt = (p, s = 0) => ({ x: s * (GW - .4), z: goalZ(p) });
  const FAILS = ['save', 'save', 'save', 'post', 'miss'];
  const fire = (p, ok, style, o = {}) => shoot(p, { power: .8, perfect: ok, force: ok ? 'goal' : pick(FAILS), style, ...o });
  function laneOpen(p, foes, s) { // 그쪽 옆 공간이 얼마나 비었나 (0~1)
    const x = p.x + s * 2.6, z = p.z + p.dir * 1.8; if (Math.abs(x) > W - .5) return 0;
    const f = near(foes, { x, z }); return clamp(((f ? hyp(f.x - x, f.z - z) : 5) - .6) / 2.6, 0, 1);
  }
  function shotPct(p, f, d) { return 82 - Math.max(0, d - 4) * 4.6 + sk(p, 0, .9) - Math.max(0, Math.abs(p.x) / Math.max(1, d) - .55) * 40 - (f && dist(f, p) < 1.6 ? 9 : 0) + (p.boost > 0 ? 14 : 0) + (p.slot === 'BY' && perk(p, 'a') || p.slot === 'HY' && perk(p, 'b') ? 4 : 0) + (K.us.shot + (p.slot === 'BY' ? K.us.pivo : 0)) * 30 + (PL.us.shoot === 'sure' && d < 8 ? 3 : PL.us.shoot === 'early' && d > 8 ? 3 : 0); }

  function atkSit(p) {
    bonus = -edge('op') * 4 + K.us.duel;
    const foes = oppOf('us').filter(able), f = near(foes, p), df = f ? dist(f, p) : 9, d = hyp(p.x, goalZ(p) - p.z), gk = gkOf('op'), mates = out('us').filter(m => m !== p && able(m));
    const ahead = foes.filter(m => (m.z - p.z) * p.dir > .3 && Math.abs(m.x - p.x) < 7), fwd = mates.filter(m => (m.z - p.z) * p.dir > -2), crowd = foes.filter(m => dist(m, p) < 3.4).length;
    const tid = cfg.equip[p.slot], tk = FB.TRICKS[tid], q = receiver(p, 0, 0) || mates[0], back = mates.slice().sort((x, y) => (x.z - y.z) * p.dir)[0], far = mates.slice().sort((x, y) => (y.z - x.z) * p.dir)[0], fn = f ? M.nm(f) : '';
    const passP = (m, base = 87) => base + sk(p, 2, .7) - dist(p, m) * .9 - laneBlock(p, m, foes) * 15, nmm = m => FB.nameOf(m.slot);
    const wide = Math.sign(p.x) || 1, L0 = laneOpen(p, foes, -1), R0 = laneOpen(p, foes, 1);
    // 각 선택지
    const drib = s => { const o = s < 0 ? L0 : R0, w = laneOpen(p, foes, -s), wsh = Math.sign(Math.cos(p.h) * s) || 1; return opt(s < 0 ? 'dribL' : 'dribR', `${sideWord(s)}으로 제치기`, `${tk.name} · ${o > .62 ? '공간이 넓다' : o > .3 ? '틈이 있다' : '막혀 있다'}`, 56 + o * 26 - w * 4 + sk(p, 4, .9) + tk.stars * 2.2 - Math.max(0, crowd - 1) * 8, o > .5 ? '보통' : '위험', tid, [pt(p), f ? { x: f.x + s * .9, z: f.z } : { x: p.x + s, z: p.z + p.dir * 2 }, { x: clamp(p.x + s * 2.4, -W + 1, W - 1), z: p.z + p.dir * 5 }], ok => { p.duel = { f, ok, t: 1.4, side: wsh }; }); };
    const pas = (m, name = '패스', sub) => opt('pass', name, sub || `${nmm(m)}에게 연결`, passP(m), '안전', 'pass', [pt(p), pt(m)], ok => pass(p, m, { safe: ok, cut: !ok }), m);
    const onetwo = m => opt('onetwo', '원투 패스', `${nmm(m)}에게 주고 뒷공간으로`, passP(m, 80), '보통', 'pass', [pt(p), pt(m), { x: p.x, z: clamp(p.z + p.dir * 6.5, -L + 3, L - 3) }], ok => pass(p, m, { safe: true, wall: p, wok: ok, wside: Math.sign(p.x - (f ? f.x : 0)) || 1 }), m);
    const thr = m => opt('through', '킬패스', `${nmm(m)}의 뒷공간으로 띄운다`, 66 + sk(p, 2, .9) - dist(p, m) * .8 - (near(foes, m) ? clamp(2 - dist(near(foes, m), m), 0, 2) * 6 : 0), '보통', 'cross', [pt(p), { x: m.x, z: clamp(m.z + p.dir * 3.5, -L + 2, L - 2) }], ok => pass(p, m, { lob: true, safe: ok, cut: !ok }), m);
    const sh = (style, name, sub, add, risk) => opt('shoot-' + style, name, sub + (two('us', d) ? ' · 2점' : ''), shotPct(p, f, d) + add, risk, style === 'power' ? 'super' : 'kick', [pt(p), goalPt(p, gk.x > 0 ? -1 : 1)], ok => fire(p, ok, style));
    const recycle = m => opt('back', '뒤로 돌리기', `${nmm(m)}과 다시 만들어 간다`.replace(/(\S+)과 /, (_, w) => w + FB.josa(w, '와') + ' '), 95 - laneBlock(p, m, foes) * 8, '안전', 'pass', [pt(p), pt(m)], ok => { pass(p, m, { safe: ok, cut: !ok }); gauge(4); }, m);
    const go = (name, sub, tx, base, m) => opt('carry', name, sub, base + sk(p, 1, .7), m ? '보통' : '안전', 'run', [pt(p), { x: tx, z: clamp(p.z + p.dir * 6, -L + 4, L - 4) }], ok => { p.keep = { x: tx, z: p.dir * (L - 5), t: M.t + (m ? 1.6 : 1.1), ok, pass: m }; p.burst = .6; });
    const line = (...a) => pick(a);

    if (exposed(gk, d) && d < 26) { // 상대 골레이로가 올라왔다
      const m = fwd[0] || q, o = [opt('shoot-far', '빈 골문으로 길게', `${Math.round(d)}m · 골레이로가 자리를 비웠다`, 88 - d * 1.1 + sk(p, 0, .5) - (df < 1.6 ? 10 : 0), '보통', 'super', [pt(p), goalPt(p, 0)], ok => shoot(p, { power: .8, perfect: ok, force: ok ? 'goal' : pick(['miss', 'post', 'miss']), style: 'power' })), go('몰고 가기', '아무도 없는 골문까지', clamp(p.x * .5, -3, 3), 82), pas(m)];
      return { kind: 'atk', p, foe: f, sit: 'empty', title: '골문이 비었다!', text: line('상대 골레이로가 공격에 가담했다. 텅 빈 골문이 보인다!', gk.fly ? '파워플레이의 대가다. 지금 차면 들어간다!' : '골레이로가 너무 앞으로 나와 있다. 지금 차면 들어간다!'), options: o };
    }
    if (d < 11.5 && !ahead.some(m => Math.abs(m.x - p.x) < 2.6)) { // 골레이로와 1대1
      const out1 = Math.abs(gk.z - goalZ(p)) > 1.3, m = fwd.find(k => dist(k, p) < 9 && (k.z - p.z) * p.dir > -1.5), s = gk.x > p.x ? -1 : 1;
      const o = [opt('shoot-place', '구석으로 밀어 넣기', '침착하게 골문 구석을 노린다', shotPct(p, null, d) + 6, '보통', 'kick', [pt(p), goalPt(p, gk.x > 0 ? -1 : 1)], ok => fire(p, ok, 'place')),
        opt('shoot-chip', '칩슛', out1 ? '골레이로가 나왔다! 머리 위로' : '골레이로가 골문에 붙어 있다', 48 + (out1 ? 16 : -8) + sk(p, 4, .7), '위험', 'cross', [pt(p), goalPt(p, 0)], ok => fire(p, ok, 'chip')),
        opt('round', '골레이로 제치기', '속이고 빈 골문으로', 50 + sk(p, 4, .9) + tk.stars * 2 - Math.max(0, d - 6) * 2, '위험', tid, [pt(p), { x: gk.x + s * 1.6, z: gk.z - p.dir * .8 }, goalPt(p, s * .5)], ok => { p.duel = { f: gk, ok, t: 1.3, side: Math.sign(Math.cos(p.h) * s) || 1, then: () => { if (b.owner === p) shoot(p, { power: .7, perfect: true, force: 'goal', style: 'place', quick: true }); } }; })];
      if (m) o.push(opt('pass', '옆으로 내주기', `${nmm(m)}에게 완벽한 찬스를`, passP(m, 90), '안전', 'pass', [pt(p), pt(m)], ok => pass(p, m, { safe: ok, cut: !ok }), m));
      return { kind: 'atk', p, foe: gk, sit: 'solo', title: '골레이로와 1대1', text: line('수비 라인이 무너졌다! 남은 건 골레이로뿐.', '결정적인 찬스! 골레이로가 각을 좁히고 있다.'), options: o };
    }
    if (Math.abs(p.x) > 4.1 && d < 15) { // 측면 깊숙이
      const tgt = mates.slice().sort((x, y) => hyp(x.x, goalZ(p) - x.z) - hyp(y.x, goalZ(p) - y.z))[0], rear = mates.filter(m => m !== tgt).sort((x, y) => (Math.abs(x.x) + Math.abs(Math.abs(goalZ(p) - x.z) - 8)) - (Math.abs(y.x) + Math.abs(Math.abs(goalZ(p) - y.z) - 8)))[0], ins = laneOpen(p, foes, -wide);
      const o = [opt('cross', '크로스', `${nmm(tgt)}${FB.josa(nmm(tgt), '가')} 골문 앞으로 뛰어든다`, 66 + sk(p, 2, .9) - Math.max(0, ahead.length - 1) * 4, '보통', 'cross', [pt(p), { x: -wide * 1.6, z: p.dir * (L - 4.6) }], ok => pass(p, tgt, { lob: true, cross: true, safe: ok, cut: !ok }), tgt),
        opt('cutback', '컷백', `뒤에서 들어오는 ${nmm(rear)}에게 낮게`, passP(rear, 82), '안전', 'pass', [pt(p), pt(rear)], ok => { pass(p, rear, { safe: ok, cut: !ok }); rear.boost = 2.5; }, rear),
        opt(wide > 0 ? 'dribL' : 'dribR', '안으로 파고들기', `${tk.name} · ${ins > .5 ? '안쪽이 비었다' : '안쪽도 좁다'}`, 52 + ins * 24 + sk(p, 4, .9) + tk.stars * 2, ins > .5 ? '보통' : '위험', tid, [pt(p), { x: p.x - wide * 2.4, z: p.z + p.dir * 1.4 }, { x: p.x - wide * 5, z: p.z + p.dir * 3 }], ok => { p.duel = { f: df < 6 ? f : null, ok, t: 1.4, side: Math.sign(Math.cos(p.h) * -wide) || 1 }; })];
      if (d < 10) o.push(sh('power', '니어 포스트 강슛', '각도는 좁지만 허를 찌른다', -8, '위험'));
      return { kind: 'atk', p, foe: f, sit: 'wide', title: '측면을 무너뜨렸다', text: line(`${sideWord(wide)} 라인을 탔다. 골문 앞이 어수선하다!`, `수비가 ${sideWord(wide)}으로 쏠린다. 반대쪽이 비고 있어.`), options: o };
    }
    const mate = fwd.filter(m => dist(m, p) > 2.5).sort((x, y) => (dist(near(foes, y) || p, y)) - (dist(near(foes, x) || p, x)))[0];
    if (ahead.length <= 1 && mate && d > 7) { // 수적 우세 역습
      const o = [go('끌고 가다 내주기', `수비를 붙인 뒤 ${nmm(mate)}에게`, clamp(p.x * .7, -4, 4), 74, mate), pas(mate, '바로 패스', `${nmm(mate)}${FB.josa(nmm(mate), '가')} 앞이 비었다`), f && df < 5 ? drib(L0 > R0 ? -1 : 1) : thr(mate)];
      if (d < 15) o.push(sh('power', '강하게 때리기', `${Math.round(d)}m · 수비가 물러선다`, -4, '위험'));
      return { kind: 'atk', p, foe: f, sit: 'counter', title: `역습! ${fwd.length + 1} 대 ${Math.max(1, ahead.length)}`, text: line('수비 숫자가 부족하다. 지금이 기회야!', `${nmm(mate)}${FB.josa(nmm(mate), '와')} 함께 달린다. 수비는 ${ahead.length || '없'}${ahead.length ? '명뿐!' : '다!'}`), options: o };
    }
    const pressed = f && df < 2.2 && ((f.z - p.z) * p.dir < .2 || crowd >= 2);
    if (pressed) { // 압박당함
      const ts = L0 > R0 ? -1 : 1, o = [opt('turn', '등지고 돌아서기', `${sideWord(ts)}으로 몸을 돌려 벗어난다`, 54 + Math.max(L0, R0) * 18 + sk(p, 4, .95) - (crowd - 1) * 7, '위험', 'mars', [pt(p), { x: p.x + ts * 1.4, z: p.z + .6 }, { x: clamp(p.x + ts * 2.4, -W + 1, W - 1), z: p.z + p.dir * 3.4 }], ok => { p.duel = { f, ok, t: .4, id: tid === 'step' ? 'vturn' : tid, anim: 'mars', side: Math.sign(Math.cos(p.h) * ts) || 1 }; }), onetwo(q), recycle(back)];
      if (d < 12) o.push(sh('curl', '돌아서며 감아차기', `${Math.round(d)}m · 수비가 붙어 있다`, -10, '위험'));
      return { kind: 'atk', p, foe: f, sit: 'press', title: crowd >= 2 ? '두 명이 에워쌌다' : '등 뒤에서 붙었다', text: crowd >= 2 ? line('좁은 공간에 둘이 달려든다. 빨리 결정해!', '압박이 거세다. 어디로 빠져나가지?') : line(`${fn}${FB.josa(fn, '가')} 유니폼을 잡을 듯 붙어 온다.`, `${fn}의 숨소리가 들린다. 버티면서 풀어내자.`), options: o };
    }
    if (f && df < 4.4) { // 정면 대치
      const s = L0 > R0 ? -1 : 1, near1 = Math.max(L0, R0) - Math.min(L0, R0) > .2, o = [drib(s), drib(-s), d < 13 ? sh('curl', '감아차기', `${Math.round(d)}m · 수비 옆으로 휘어 들어간다`, 0, d < 9 ? '보통' : '위험') : onetwo(q)];
      o.push(far && (far.z - p.z) * p.dir > 2 ? thr(far) : pas(q));
      return { kind: 'atk', p, foe: f, sit: 'duel', title: `${fn}${FB.josa(fn, '와')} 1대1`, text: near1 ? line(`${fn}의 무게중심이 ${sideWord(-s)}으로 쏠렸다. ${sideWord(s)}이 보인다!`, `${sideWord(-s)}은 커버가 있다. ${sideWord(s)} 공간을 노려 볼까?`) : line(`${fn}${FB.josa(fn, '가')} 정면을 막아섰다. 좀처럼 발을 뻗지 않는다.`, '수비가 거리를 두고 기다린다. 먼저 움직이는 쪽이 진다.'), options: o };
    }
    const sw = mates.slice().sort((x, y) => Math.abs(y.x - p.x) - Math.abs(x.x - p.x))[0], o = [go('치고 올라가기', '앞 공간으로 몰고 간다', clamp(p.x * .8, -6, 6), 88), sw && Math.abs(sw.x - p.x) > 5 ? pas(sw, '반대로 전환', `${nmm(sw)} 쪽이 넓다`) : pas(q)];
    if (far && (far.z - p.z) * p.dir > 1.5) o.push(thr(far)); if (d < 16) o.push(sh('power', '중거리 슛', `${Math.round(d)}m · 과감하게`, 0, '위험'));
    return { kind: 'atk', p, foe: f, sit: 'build', title: d < 15 ? '슛 거리다' : '천천히 만들어 가자', text: d < 15 ? line('수비가 물러선다. 한 방 노려 볼 만해.', '골문이 보인다. 때릴까, 더 들어갈까?') : line('압박이 없다. 고개를 들고 넓게 보자.', '상대가 진영을 갖췄다. 빈틈을 찾아야 해.'), options: o };
  }
  function boxSit(p, y) { // 크로스가 골문 앞 동료에게 도착
    const hi = y > .75, m = out('us').filter(k => k !== p && able(k)).sort((a, c) => dist(a, p) - dist(c, p))[0], d = hyp(p.x, goalZ(p) - p.z);
    b.y = Math.max(b.y, hi ? 1.2 : .5);
    return { kind: 'atk', p, foe: near(oppOf('us'), p), sit: 'box', y, title: '크로스가 올라왔다!', text: pick([`${M.nm(p)} 앞으로 볼이 떨어진다. 순간의 판단!`, '골문 앞! 골레이로가 튀어나온다!']), options: [
      opt('volley', '다이렉트 발리', '맞으면 막을 수 없다', 52 + sk(p, 0, .95), '위험', 'kick', [pt(p), goalPt(p, 1)], ok => { shoot(p, { power: .85, perfect: ok, force: ok ? 'goal' : pick(FAILS), style: 'volley', quick: true }); }),
      opt('head', '다이빙 헤딩', '정확하게 방향만 바꾼다', 63 + sk(p, 0, .7), '보통', 'header', [pt(p), goalPt(p, -1)], ok => { shoot(p, { power: .7, perfect: ok, force: ok ? 'goal' : pick(FAILS), style: 'head', head: true, quick: true }); }),
      opt('touch', '가슴으로 잡고 슛', '한 박자 늦지만 안정적', 70 + sk(p, 4, .7) - d, '보통', 'step', [pt(p), goalPt(p, 0)], ok => { trick(p, 'step', { ok: true, side: R() < .5 ? 1 : -1, then: () => { if (b.owner === p) fire(p, ok, 'place'); } }); })].concat(m ? [opt('pass', '떨궈 주기', `${M.nm(m)}에게 살짝`, 84 + sk(p, 2, .6), '안전', 'pass', [pt(p), pt(m)], ok => { pass(p, m, { safe: ok, cut: !ok, quick: true }); m.boost = 3; }, m)] : []) };
  }

  function defSit(p, c) {
    bonus = edge('us') * 4 + K.us.def + K.us.steal * 8;
    const cn = M.nm(c), d = hyp(c.x, L - c.z), foes = out('op').filter(m => m !== c), ours = out('us').filter(m => m !== p && able(m)), behind = ours.filter(m => m.z > c.z + .5).length, run = foes.filter(m => m.z > c.z - 2).length;
    const base = sk(p, 3) - (c.named ? 5 : 0), tgt = foes.slice().sort((x, y) => y.z - x.z)[0], s = Math.sign(c.vx || c.x || 1) || 1, face = Math.cos(c.h) < -.15, line = (...a) => pick(a);
    const press = (kind, ok, side) => { p.duelD = { k: c, ok, kind, t: 1.4, side }; };
    const slide = (add = 0) => opt('tackle', '슬라이딩 태클', '성공하면 바로 역습, 실패하면 뚫린다', 60 + base + add, '위험', 'slide', [pt(p), pt(c)], ok => press('tackle', ok));
    const delay = opt('delay', '물러서며 지연', '시간을 벌고 동료를 기다린다', 85 + (p.s[1] - cfg.opp.ovr) * .5, '안전', 'guard', [pt(p), { x: lerp(p.x, 0, .3), z: Math.min(L - 3, p.z + 3) }], ok => { if (ok) { c.slow = 1.7; c.wantPass = true; gauge(8); emit('word', { p, text: '지연 성공', good: 1 }); } else { c.burst = .8; emit('word', { p: c, text: '', good: 0 }); } });
    const poke = (sd, hint) => opt(sd < 0 ? 'pokeL' : 'pokeR', `${sideWord(sd)}으로 발 뻗기`, hint ? '그쪽으로 볼을 칠 것 같다' : '반대로 속일 수도 있다', (hint ? 64 : 36) + base, hint ? '보통' : '위험', 'poke', [pt(p), { x: c.x + sd * 1.1, z: c.z + .8 }], ok => press('poke', ok, sd));
    const lane = tgt && opt('lane', '패스 길 끊기', `${M.nm(tgt)}에게 가는 길목을 노린다`, 55 + base + run * 3, '보통', 'poke', [pt(p), { x: (c.x + tgt.x) / 2, z: (c.z + tgt.z) / 2 }], ok => { const m = dist(tgt, c); if (m > 1.5) pass(c, tgt, { safe: !ok, cut: ok }); if (!ok) tgt.boost = 1; });
    if (d < 9.5) {
      const near0 = near(ours, c);
      return { kind: 'def', p, foe: c, sit: 'shot', title: '슛 각도가 열렸다', text: line(`${cn}${FB.josa(cn, '가')} 골문을 노려본다. 슛이 온다!`, `위험한 위치다! ${cn}의 다리가 올라간다.`), options: [
        opt('block', '몸 던져 막기', '슛 코스를 온몸으로 가린다', 62 + base, '위험', 'wall', [pt(p), { x: lerp(c.x, 0, .25), z: lerp(c.z, L, .25) }], ok => { act(p, 'wall', R() < .5); p.x = lerp(c.x, 0, .16); p.z = lerp(c.z, L, .16); p.h = Math.atan2(c.x - p.x, c.z - p.z); shoot(c, { power: .8, force: ok ? 'save' : undefined }); const t0 = M.t; p.after = null; c.wind && (c.wind.fn = (g => () => { g(); if (ok && b.shot) b.shot.blk = p; })(c.wind.fn)); return t0; }),
        opt('close', '각도 좁히기', `${FB.nameOf('JAY')}${FB.josa(FB.nameOf('JAY'), '와')} 함께 코스를 지운다`, 72 + base * .8 + (gkOf('us').s[0] - 60) * .3, '보통', 'guard', [pt(p), { x: lerp(c.x, 0, .3), z: lerp(c.z, L, .3) }], ok => { p.run = null; shoot(c, { power: .7, force: ok ? pick(['save', 'miss', 'save']) : undefined }); }),
        slide(-2)].concat(near0 && dist(near0, c) < 6 ? [opt('double', '둘이서 에워싸기', `${M.nm(near0)}${FB.josa(M.nm(near0), '와')} 협력 수비`, 66 + base, '보통', 'poke', [pt(near0), pt(c), pt(p)], ok => { near0.duelD = { k: c, ok: false, kind: 'press', t: .9 }; press('poke', ok, s); })] : []) };
    }
    if (face) return { kind: 'def', p, foe: c, sit: 'back', title: '상대가 등을 돌렸다', text: line(`${cn}${FB.josa(cn, '가')} 등지고 볼을 받았다. 돌아서면 위험하다.`, '지금 뒤에서 붙으면 앞을 못 본다!'), options: [opt('press', '바짝 붙기', '돌아서지 못하게 밀어붙인다', 66 + base, '보통', 'guard', [pt(p), pt(c)], ok => press('press', ok)), opt('tackle', '앞으로 돌아 뺏기', '성공하면 완전한 역습 찬스', 48 + base, '위험', 'slide', [pt(p), { x: c.x + s, z: c.z - .6 }], ok => press('tackle', ok)), delay] };
    if (run >= behind + 1) return { kind: 'def', p, foe: c, sit: 'less', title: `수비 숫자가 부족하다`, text: line(`${cn}${FB.josa(cn, '와')} ${M.nm(tgt)}, 두 명이 달려온다!`, '역습을 맞았다. 섣불리 덤비면 끝장이다.'), options: [delay, lane, slide(-6)] };
    return { kind: 'def', p, foe: c, sit: 'front', title: `${cn}${FB.josa(cn, '와')} 1대1`, text: line(`${cn}의 시선이 ${sideWord(s)}을 향한다. 진짜일까?`, `${cn}${FB.josa(cn, '가')} 볼을 ${sideWord(s)}으로 살짝 밀었다. 노림수가 뭘까?`), options: [poke(s, true), poke(-s, false), delay, lane && run ? lane : slide()] };
  }
  // 골레이로의 판단: 볼을 잡았을 때와 상대가 혼자 달려들 때
  function gkAtk(p) {
    bonus = -edge('op') * 3; const foes = oppOf('us').filter(able), ms = out('us').filter(able), far = outlet(p) || ms.slice().sort((x, y) => (y.z - x.z) * p.dir)[0], nr = ms.filter(m => m !== far).sort((x, y) => laneBlock(p, x, foes) * 6 + dist(p, x) - laneBlock(p, y, foes) * 6 - dist(p, y))[0] || far, f = near(foes, p), df = f ? dist(f, p) : 9, hd = hands(p), nm = m => FB.nameOf(m.slot), dg = hyp(p.x, goalZ(p) - p.z);
    const o = [opt('gk-long', hd ? '역습 스로' : '길게 띄우기', `${nm(far)}에게 한 번에`, 66 + sk(p, 2, .8) - dist(p, far) * .7 - Math.max(0, 2 - dist(near(foes, far) || p, far)) * 7 + (breaking('us') ? 8 : 0), '보통', hd ? 'throw' : 'cross', [pt(p), { x: far.x, z: clamp(far.z + p.dir * 3, -L + 2, L - 2) }], ok => { emit('word', { p, text: hd ? '역습 스로' : '', good: 1 }); pass(p, far, { lob: true, safe: ok, cut: !ok }); }, far),
      opt('gk-short', '짧게 풀어 가기', `${nm(nr)}부터 차근차근`, 95 - laneBlock(p, nr, foes) * 9, '안전', hd ? 'throw' : 'pass', [pt(p), pt(nr)], ok => { pass(p, nr, { safe: ok, cut: !ok }); gauge(3); }, nr),
      opt('gk-go', '직접 몰고 나가기', '다섯 번째 선수가 되어 5대4로', 74 + sk(p, 4, .6) + Math.min(4, df) * 3, '보통', 'run', [pt(p), { x: p.x * .5, z: clamp(p.z + p.dir * 8, -L + 4, L - 4) }], ok => { p.feet = true; p.hold = 2.3; p.gkGo = 2.3; p.safe = ok ? 2.4 : 0; if (ok) ms.forEach(m => { m.burst = Math.max(m.burst, .9); }); gauge(5); })];
    if (!hd && gkOff(p) > 8) o.push(opt('gk-shoot', '골레이로 중거리 슛', `${Math.round(dg)}m · 아무도 예상 못 한 한 방`, 34 + sk(p, 2, .6) - (dg - 18) * 1.6 + (exposed(gkOf('op'), dg) ? 34 : 0), '위험', 'super', [pt(p), goalPt(p, 0)], ok => shoot(p, { power: .85, perfect: ok, force: ok ? 'goal' : pick(['save', 'miss', 'save']), style: 'power' })));
    const nk = FB.nameOf('JAY'); return { kind: 'atk', p, foe: f, sit: 'gk', title: hd ? `${nk}의 손에서 시작` : `${nk}${FB.josa(nk, '가')} 발로 잡았다`, text: pick(hd ? ['상대 진형이 아직 흐트러져 있다. 어디로 보낼까?', '골레이로는 첫 번째 공격수다. 다음 한 수는?'] : ['골레이로까지 다섯 명. 숫자는 우리가 많다!', '상대 한 명을 끌어내면 어딘가 빈다.']), options: o };
  }
  function gkDef(p, c) {
    bonus = edge('us') * 4 + K.us.save * 40; const d = hyp(c.x, ownZ(p) - c.z), cn = M.nm(c), v = (p.s[0] - c.s[0]) * .5, q = (p.s[1] - c.s[4]) * .5, gz = ownZ(p), mid = k => ({ x: lerp(c.x, 0, k), z: lerp(c.z, gz, k) }), face = () => { p.h = Math.atan2(c.x - p.x, c.z - p.z); };
    const fire1 = (ok, z) => { const m = mid(z); p.x = lerp(p.x, m.x, .55); p.z = lerp(p.z, m.z, .55); face(); shoot(c, { power: .78, force: ok ? 'save' : undefined }); };
    return { kind: 'def', p, foe: c, sit: 'gk1', title: `${cn}${FB.josa(cn, '와')} 1대1`, text: pick(['수비가 다 뚫렸다. 마지막은 골레이로다!', `${cn}${FB.josa(cn, '가')} 고개를 숙였다. 지금 움직여야 한다!`]), options: [
      opt('gk-k', '나가서 K 블록', '무릎을 세우고 몸을 크게 벌린다', 50 + v + (d < 7 ? 6 : -4), '보통', 'kblock', [pt(p), mid(.35)], ok => fire1(ok, .42)),
      opt('gk-dive', '발밑으로 덮치기', '차기 전에 볼을 끌어안는다', 40 + q + (d < 6 ? 8 : 0), '위험', 'dive', [pt(p), pt(c)], ok => { face(); act(p, 'dive', c.x > p.x); p.vx = (c.x - p.x) * 2.2; p.vz = (c.z - p.z) * 2.2; c.slow = .5; p.after = { t: .34, fn: () => { if (b.owner !== c) return; if (ok) { p.x = lerp(p.x, c.x, .7); p.z = lerp(p.z, c.z, .7); steal(p, c, ''); p.feet = false; M.st.saves++; emit('word', { p, text: '발밑에서 잡았다', good: 1 }); } else { p.stun = 1; c.burst = 1; c.safe = 1; } } }; }),
      opt('gk-wait', '골문에서 반응하기', '끝까지 보고 몸을 던진다', 41 + (p.s[3] - c.s[0]) * .5 + (d > 7.5 ? 10 : 0), '보통', 'catch', [pt(p), mid(.86)], ok => { face(); shoot(c, { power: .74, force: ok ? 'save' : undefined }); }),
      opt('gk-side', '한쪽으로 몰기', `${sideWord(Math.sign(c.x) || 1)} 각을 닫고 수비를 기다린다`, 50 + v * .6 - (d < 6 ? 12 : 0), '보통', 'guard', [pt(p), mid(.6)], ok => { p.x = lerp(p.x, mid(.6).x, .5); p.z = lerp(p.z, mid(.6).z, .5); c.slow = ok ? 1.5 : .3; if (ok) { const f = near(out('us'), c, able); if (f) f.duelD = { k: c, ok: true, kind: 'press', t: 1.5 }; } else shoot(c, { power: .8 }); })] };
  }
  function openChoice(c) { c.options = c.options.filter(Boolean).slice(0, 4); c.t = c.T = c.sit === 'box' ? 4 : c.sit === 'gk1' ? 6 : 8; M.choice = c; emit('choice', c); }
  M.choose = id => {
    const c = M.choice; if (!c) return; const p = c.p, o = c.options.find(k => k.id === id) || c.options[0], ok = R() * 100 < o.pct; M.choice = null; M.sinceChoice = c.kind === 'atk' ? 0 : -.4;
    if (b.owner !== (c.kind === 'atk' ? p : c.foe)) return;
    emit('chosen', { id: o.id, o, c, p, foe: c.foe, ok }); o.run(ok);
  };
  const best = c => { if (c.sit) { const w = c.options.slice().sort((x, y) => y.pct - x.pct); return (R() < .6 ? w[0] : w[R() * w.length | 0]).id; } if (c.kind === 'def') return R() < .5 ? 'tackle' : 'press'; const s = c.options.find(o => o.id === 'shoot'); if (s && (s.pct > 52 || R() < .15)) return 'shoot'; const w = c.options.filter(o => o.id !== 'shoot'); return w[R() * w.length | 0].id; };

  // ---- 직접 조작 명령 ----
  const mine = () => M.ctrl && b.owner === M.ctrl, ready = () => M.phase === 'play' && able(M.ctrl) && !M.ctrl.wind;
  const wait = u => { if (M.phase === 'play' && M.ctrl && !mine() && b.owner?.side !== 'op') { M.buf = { ...u, t: M.t + .7 }; emit('buffer', u); } }; // 볼이 오기 전에 누르면 기억했다가 원터치로
  M.gkShot = () => { const p = M.ctrl; return !!(p && p.gk && b.owner === p && p.feet && gkOff(p) > 9); }; // 발로 몰고 나오면 직접 때릴 수 있다
  M.cmd = {
    pass(lob, quick) { const o = b.owner; if (M.off && o && o.side === 'us' && o !== M.ctrl) { if (M.phase === 'play' && able(o) && !o.wind && !o.act) { const q = M.ctrl; M.off = null; emit('word', { p: q, text: '', pin: 1 }); pass(o, q, { lob, aim: true }); } return; } if (!mine()) return wait({ k: 'pass', lob }); if (!ready()) return; const p = M.ctrl, c = lob && inCross(p) ? crossTo(p) : null, q = c || target(p, lob); if (q) { const x = !!c; if (x) emit('word', { p, text: '크로스', good: 1 }); pass(p, q, { lob, quick, cross: x, aim: true }); } },
    shoot(pw, chip) { if (!mine()) return wait({ k: 'shoot', pw }); if (!ready()) return; const p = M.ctrl; if (p.gk && !M.gkShot()) return M.cmd.pass(true); if (p.gk) emit('word', { p, text: '골레이로 슛', good: 1 }); shoot(p, chip ? { power: pw, ax: M.input.x, style: 'chip', perfect: false } : { power: pw, ax: M.input.x }); },
    // dir: 버튼을 민 방향. 좌우 = 장착 개인기를 그쪽으로, 아래 = 끌어 돌기, 위 = 치고 나가기
    trick(dir) { if (!mine() || !ready() || M.ctrl.gk) { if (mine() && M.ctrl.gk && ready()) { const p = M.ctrl; if (!p.feet) p.feet = true; else trick(p, dir === 'd' ? 'vturn' : 'step'); } return; } const p = M.ctrl, s = dir === 'l' ? -1 : dir === 'r' ? 1 : 0, side = s ? Math.sign(Math.cos(p.h) * s) || 1 : 0; if (dir === 'd') trick(p, 'vturn'); else if (dir === 'u') trick(p, 'step', { anim: 'feint' }); else trick(p, cfg.equip[p.slot], side ? { side } : {}); },
    tackle() { if (M.phase === 'play' && M.ctrl && !mine()) tackle(M.ctrl); },
    poke() { const p = M.ctrl, c = b.owner; if (M.phase !== 'play' || !p || p.act || !able(p) || !c || c.side === 'us') return; act(p, 'poke', R() < .5); p.h = Math.atan2(c.x - p.x, c.z - p.z); p.after = { t: .16, fn: () => { if (b.owner === c && !hands(c) && dist(c, p) < 1.55) { if (c.safe <= 0 && R() < clamp(.5 + (p.s[3] - c.s[4]) * .01 + (c.sprint ? .15 : 0), .2, .85)) steal(p, c, '뺏었다!'); else { p.stun = .28; emit('word', { p: c, text: '', good: 0 }); } } } }; },
    swap() { // 수비: 볼에 가까운 순서로. 공격: 볼 없는 동료를 직접 움직인다(볼은 원래 선수가 알아서 지킨다)
      const o = b.owner; if (M.phase !== 'play') return;
      if (o && o.side === 'us') { if (o.gk || o.wind || o.ultRun) return; const ls = out('us').filter(p => p !== o && able(p)).sort((x, y) => dist(x, o) - dist(y, o)); if (!ls.length) return; const i = ls.indexOf(M.ctrl); M.ctrl = i === ls.length - 1 ? o : ls[i + 1]; M.off = M.ctrl === o ? null : { o, p: M.ctrl, t: M.t + 8 }; M.swT = M.t; emit('swap', {}); return; }
      if (b.pass && b.pass.from.side === 'us') return; const ls = out('us').sort((x, y) => dist(x, b) - dist(y, b)), i = ls.indexOf(M.ctrl); M.ctrl = M.t - M.swT < 1.2 ? ls[(i + 1) % 4] : ls[0] === M.ctrl ? ls[1] : ls[0]; M.swT = M.t; emit('swap', {}); }
  };

  // ---- AI ----
  const vmax = p => (4.5 + (p.s[1] - 50) * .034) * (p.burst > 0 ? 1.4 : 1) * (p.phantom > 0 ? 1.2 : 1) * (b.owner === p ? .9 : 1) * (p.slow > 0 ? .45 : 1) * (p.sprint ? 1.26 : 1) * tired(p.side) * (b.owner && b.owner.side === p.side && breaking(p.side) ? ({ high: 1.15, mid: 1.06, low: .97 }[PL[other(p.side)].line]) * (1 + K[p.side].run - K[other(p.side)].slowb) : 1) * (p.side === 'us' && M.shout ? 1.025 : 1) * (M.home && p.side === 'op' ? .93 : 1) * (lost(p.side) && b.owner && b.owner.side !== p.side && PL[p.side].trans !== 'mid' ? 1.05 : 1);
  function home(p, atk) {
    if (p.fly) return { x: clamp(-b.x * .35, -4, 4), z: clamp(b.z - p.dir * 6.5, -L + 6, L - 6) };
    if (p.gk && b.owner && b.owner.side === p.side) { // 우리 볼: 볼 뒤를 받치며 4대3을 만들고, 볼이 넘어가면 하프라인 앞까지 올라가 역습에 대비한다
      if (p.tgt && M.t < p.tgtT) return p.tgt; const a = b.z * p.dir + L, up = gkUp(p.side), z = ownZ(p) + p.dir * clamp((a - 5.5) * .78 * up, PL[p.side].rJAY === 'stay' ? 2 : 3.2, Math.min(13.5, 11 * up)), foes = out(other(p.side)); let g = null, bs = 1e9;
      for (const x of [clamp(-b.x * .4, -3.6, 3.6), clamp(b.x * .3, -3, 3), -Math.sign(b.x || 1) * 4.4]) { const q = { x, z }, s = laneBlock(b.owner, q, foes) * 2 + Math.abs(x) * .12; if (s < bs) { bs = s; g = q; } } p.tgt = g; p.tgtT = M.t + .45; return g; }
    if (p.gk) { const gz = ownZ(p), dx = b.x, dz = b.z - gz, d = hyp(dx, dz) || 1, rush = b.owner && b.owner.side !== p.side && d < 10.5 && PL[p.side].rJAY !== 'stay' && solo(b.owner) ? clamp(d * .28, .9, 2.4) : 0, o = (d > 12.5 ? Math.min(lerp(1.9, 8.6, clamp((d - 12.5) / 15, 0, 1)) * gkUp(p.side), Math.max(5.6, d * .33)) : clamp(d * .14, .5, 1.9)) + rush; // rush: 1대1이면 앞으로 나와 각을 좁힌다
      return { x: clamp(dx / d * o, -2.4, 2.4), z: gz + p.dir * Math.max(.45, Math.abs(dz / d) * o) }; }
    const T = FB.TACTICS[FM(p.side)], Q = PL[p.side], ro = Q['r' + p.slot], ln = atk ? (Q.atk === 'pivo' && p.slot === 'BY' ? .05 : breaking(p.side) && p.slot !== 'JW' ? .09 : 0) : { high: M.half > 1 ? .12 : .16, mid: 0, low: -.07 }[Q.line], [f0, s0] = (atk ? T.atk : T.def)[p.slot], [f, s] = atk ? FB.rolePos(p.slot, ro, f0, s0, Q.width) : [f0, s0], bz = (b.z * p.dir + L) / (2 * L), u = clamp(f + ln + (bz - .5) * (atk ? .5 : Q.line === 'low' ? .24 : .42), .06, .93), wx = (s - .5) * 2 * W * .92 * -p.dir;
    return { x: clamp(wx * (atk ? 1 : Q.line === 'low' ? .6 : Q.press === 'soft' ? .72 : .8) + b.x * (atk ? .08 : Q.line === 'low' ? .22 : .28), -W + .8, W - .8), z: (u * 2 - 1) * L * p.dir };
  }
  const seek = (p, q, v, stop = .12) => { const dx = q.x - p.x, dz = q.z - p.z, d = hyp(dx, dz); if (d < stop) return [0, 0]; const k = Math.min(v, d * 3.4) / d; return [dx * k, dz * k]; };
  const meet = (p, v) => { let q = b; for (let i = 0; i < 3; i++) { const t = Math.min(1.6, dist(p, q) / v), s = b.y > .4 ? t : (1 - Math.exp(-.9 * t)) / .9; q = { x: clamp(b.x + b.vx * s, -W + .3, W - .3), z: clamp(b.z + b.vz * s, -L + .3, L - .3) }; } return q; };
  function openSpot(p) { // 공격 때 빈 공간 찾기
    if (p.tgt && M.t < p.tgtT) return p.tgt;
    const h = home(p, true), foes = out(other(p.side)); let bs = -1e9, bq = h;
    for (let i = 0; i < 7; i++) { const q = i ? { x: clamp(h.x + (R() - .5) * 6, -W + .8, W - .8), z: clamp(h.z + (R() - .5) * 5 + p.dir * .6, -L + 2.4, L - 2.4) } : h, f = near(foes, q); const s = Math.min(3.5, dist(f, q)) - laneBlock(b.owner || p, q, foes) * 1.4 - dist(q, h) * .22; if (s > bs) { bs = s; bq = q; } }
    p.tgt = bq; p.tgtT = M.t + .7 + R() * .6; return bq;
  }
  function carry(p, dt) {
    const foes = out(other(p.side)).filter(able), f = near(foes, p), df = f ? dist(f, p) : 99, gz = goalZ(p), dg = hyp(p.x, gz - p.z), us = p.side === 'us', V = vmax(p);
    if (p.after || p.wind) return [p.vx * .92, p.vz * .92]; if (p.hana) return hanaStep(p, dt);
    if (p.keep) { const K = p.keep; if (M.t > K.t || (K.pass && df < 2.3)) { p.keep = null; if (K.pass && able(K.pass)) pass(p, K.pass, { safe: K.ok, cut: !K.ok }); return [p.vx, p.vz]; } if (!K.pass && !K.ok && f && df < 1.6) { p.keep = null; steal(f, p, '읽혔다!'); return [0, 0]; } let ax = K.x - p.x, az = K.z - p.z; if (!K.pass && f && df < 2.4) { ax += (p.x - f.x) / df * 3; az += (p.z - f.z) / df * 1.5; } const m = hyp(ax, az) || 1; return [ax / m * V * 1.08, az / m * V * 1.08]; }
    if (p.duel) { // 선택한 드리블: 수비에게 다가가 개인기
      const D = p.duel; D.t -= dt; const F = D.f;
      if (!F || dist(F, p) < (F.gk ? 2.6 : 2.1) || D.t < 0) { p.duel = null; if (F) p.h = Math.atan2(F.x - p.x, F.z - p.z); M.sinceChoice = -.35; if (F && dist(F, p) > 2.6) { F.x = p.x + (F.x - p.x) / dist(F, p) * 2.1; F.z = p.z + (F.z - p.z) / dist(F, p) * 2.1; } trick(p, D.id || cfg.equip[p.slot], { ok: F ? D.ok : true, foe: F, side: D.side, anim: D.anim, then: D.then }); return [0, 0]; }
      return seek(p, F, V * 1.12, 0);
    }
    if (!(us && cfg.mode === 'choice' && !cfg.auto) && (p.think -= dt) <= 0) {
      const Z = PL[p.side], A = Z.atk, ez = { early: 1.7, mid: 1, sure: .4 }[Z.shoot], ace = Z.ace === p.slot ? 1.25 : 1; p.think = (us ? .22 : .34 - diff * .14) * ({ slow: 1.25, mid: 1, fast: .85 }[Z.tempo]);
      const sk = (us ? .29 : .3 + diff * .42) + (A === 'poss' ? .09 : 0);
      if (!us && foeAtk(p, dg, df)) return [0, 0];
      if (!us && p.named && p.named.ult && !(FB.RVU && FB.RVU[p.named.ult]) && M.opG >= 100 && dg < (p.named.ult === 'meteor' ? 14 : 20)) { M.opG = 0; emit('opult', { p, go: () => { if (b.owner !== p) return; if (p.named.ult === 'phantom') { p.phantom = 2.4; p.burst = 2.4; p.safe = 2.4; } else if (p.named.ult === 'chrono') { out('us').forEach(q => { q.slow = 2.2; }); const q = out('op').filter(k => k !== p && able(k)).sort((x, y) => y.z - x.z)[0]; if (q) { pass(p, q, { lob: true, safe: true }); q.boost = 4; q.burst = 1.6; } } else { shoot(p, { power: .85, perfect: true, boost: true, op: true, quick: true }); } } }); return [0, 0]; }
      const ang = Math.abs(p.x) / Math.max(1, Math.abs(gz - p.z)), bk = breaking(p.side), piv = A === 'pivo' && p.slot === 'BY';
      if (exposed(gkOf(other(p.side)), dg) && dg < 25 && R() < .5) { shoot(p, { power: .8, ax: (R() - .5) * .8 }); return [0, 0]; }
      if (dg < (Z.shoot === 'early' || RU.far ? 14.5 : 12) && ang < 1.3 && !p.slow && R() < ace * (two(p.side, dg) ? (RU.far && dg >= RU.far ? 2.2 : 1.3) : 1) * (dg < 6 ? 1 : dg < 7 ? (ez < 1 ? .85 : 1) : ez) * (dg < 7 ? .75 : dg < 9.5 ? (A === 'poss' ? .42 : piv ? .4 : .36) : A === 'poss' ? .09 : bk ? .16 : .1) * (df > 1.4 ? 1.2 : piv ? .85 : .65) * (.6 + sk)) { shoot(p, { power: R() < sk * .7 ? .8 : .45 + R() * .5, ax: (R() < .5 ? -1 : 1) * (.55 + R() * .4) }); return [0, 0]; }
      if (df < 2 && p.cd <= 0 && R() < sk * (piv ? .4 : A === 'poss' ? .24 : .34)) { trick(p, us ? cfg.equip[p.slot] : ['step', 'sole', 'croq', 'vturn'][R() * 4 | 0]); if (p.trick) return [0, 0]; }
      if ((df < 2.4 && R() < (A === 'poss' ? .52 : .4)) || (RU.link && M.link < RU.link && dg > 8 && R() < .1) || R() < (A === 'poss' ? .11 : bk ? .1 : A === 'pivo' && p.slot !== 'BY' ? .1 : .06) * (Z.tempo === 'fast' ? 1.7 : 1) * (p.slot === 'KIRA' && Z.rKIRA === 'play' ? 1.6 : 1) || (p.wantPass && R() < .7)) { const q = receiver(p, 0, 0); p.wantPass = false; if (q) { pass(p, q, { lob: laneBlock(p, q, foes) > .7 && R() < .5 }); return [0, 0]; } }
    }
    let wing = us && dg > 8.5 && (p.slot === 'KIRA' || p.slot === 'HY') ? (p.slot === 'KIRA' ? -1 : 1) : 0, ro = PL[p.side]['r' + p.slot], wd = ro === 'in' || ro === 'play' ? 2.4 : ro === 'wide' ? 7.4 : { narrow: 4, mid: 6.6, wide: 7.4 }[PL[p.side].width], ax = wing ? (wing * wd - p.x) * 1.2 : -p.x * .5 + Math.sin(M.t * 1.3 + p.seed) * 2.6, az = gz - p.z; const m = hyp(ax, az) || 1; ax /= m; az /= m;
    if (f && df < 3) { const w = (3 - df) / 3, ex = (p.x - f.x) / df, ez = (p.z - f.z) / df; ax += ex * w * 1.5; az += ez * w * .7; }
    if (Math.abs(p.x) > W - 1.6) ax -= Math.sign(p.x) * .8;
    const n = hyp(ax, az) || 1; return [ax / n * V * .92, az / n * V * .92];
  }
  const throwOut = p => { const g = !p.fly && PL[p.side].rJAY !== 'short' && outlet(p); if (g && (breaking(p.side) || PL[p.side].rJAY === 'long' || R() < .45)) { if (hands(p)) emit('word', { p, text: '역습 스로', good: p.side === 'us' ? 1 : 0 }); pass(p, g, { lob: dist(p, g) > 13 || laneBlock(p, g, out(other(p.side))) > .4 }); return; }
    if (p.feet && !p.fly && gkOff(p) > 10 && PL[p.side].rJAY !== 'stay') { const o = gkOf(other(p.side)), d = hyp(p.x, goalZ(p) - p.z); if (laneBlock(p, { x: 0, z: goalZ(p) }, out(other(p.side))) < .5 && R() < (exposed(o, d) ? .8 : .12)) { emit('word', { p, text: '골레이로 슛', good: p.side === 'us' ? 1 : 0 }); shoot(p, { power: .84, ax: (R() - .5) * 1.4 }); return; } }
    const q = receiver(p, 0, p.dir * .4); if (q) pass(p, q, { lob: dist(p, q) > 11, safe: p.side === 'us' || R() < .7 }); else p.hold = .3; };
  function keeper(p, dt) {
    const fl = flying(p.side) && !b.shot; if (fl && (b.owner ? b.owner.side === p.side : b.last && b.last.side === p.side)) { if (!p.fly) { p.fly = true; emit('fly', { p }); } } else p.fly = false;
    if (b.owner === p) { if (p.wind || p.after) return [0, 0]; const f = near(out(other(p.side)), p, able), df = f ? dist(f, p) : 9; if (p.gkGo > 0) p.gkGo -= dt;
      if ((p.hold -= dt) <= 0 || p.feet && !p.fly && df < (p.gkGo > 0 ? 2 : 3)) { throwOut(p); return [0, 0]; }
      if (p.feet && !p.fly && PL[p.side].rJAY !== 'stay' && gkOff(p) < 15.5) { const v = vmax(p) * (p.gkGo > 0 ? 1.05 : .72), ax = f && df < 6 ? (p.x - f.x) / df * .7 : -p.x * .08, m = hyp(ax, 1); return [ax / m * v, p.dir / m * v]; } // 발로 몰고 나와 상대 한 명을 끌어낸다
      return [0, 0]; }
    if (!b.owner && p.run && b.pass && b.pass.to === p && M.t < p.run.until) return seek(p, M.t < b.pass.t - .1 ? p.run : b, 6.5, .05); // 백패스 받으러 나온다
    if (p.dive && b.shot) return null;
    const ps = b.pass; if (!b.owner && !b.shot && !b.loose && PL[p.side].rJAY !== 'stay' && (!b.last || b.last.side !== p.side) && !(ps && (ps.safe || ps.cut))) { // 스위핑: 수비 뒤로 흐른 볼에 상대보다 먼저 닿으면 뛰쳐나간다
      const q = ps && ps.lob ? ps : meet(p, 6.6), off = Math.abs(q.z - ownZ(p)), e = near(out(other(p.side)), q, able); if (off < 11.5 * gkUp(p.side) && Math.abs(q.x) < 7.5 && b.y < 3 && dist(p, q) < (e ? dist(e, q) : 9) * (ps ? 1.05 : 1.1) && dist(p, q) < (ps && ps.lob ? Math.max(.4, ps.t - M.t + .15) * 6.8 : 9)) return seek(p, q, 6.9, 0); }
    if (!b.owner && !b.shot && Math.abs(b.z - ownZ(p)) < 5 && Math.abs(b.x) < 5.5 && b.y < 2) { const f = near(M.P, b, q => !q.gk && able(q)); if (!f || dist(p, b) < dist(f, b) + .8 + (p.s[4] - 58) * .02) return seek(p, meet(p, 6), 6.5, 0); }
    const h = home(p), back = (p.z - h.z) * p.dir; return seek(p, h, p.fly || back > 1.2 && gkOff(p) > 2.6 ? (PL[p.side].rJAY === 'sweep' ? 7.8 : 7.2) : gkOff(p) > 3 ? 5 : 4.4); // 볼을 잃으면 골문으로 전력 질주
  }
  function want(p, dt, role) {
    if (p.gk) return keeper(p, dt);
    const V = vmax(p) * (p.side === 'op' ? .93 + diff * .1 : 1);
    if (p.run) { if (M.t < p.run.until && !b.owner) return seek(p, p.run, p.run.v || V * 1.12, .05); p.run = null; }
    if (p.duelD) { const D = p.duelD; D.t -= dt; if (b.owner !== D.k || D.t < 0) p.duelD = null; else { const d = dist(p, D.k); if (D.kind === 'tackle' && d < 3) { p.duelD = null; tackle(p, { ok: D.ok }); return [0, 0]; }
      if (D.kind === 'poke' && d < 1.7) { p.duelD = null; const c = D.k; act(p, 'poke', D.side < 0); p.h = Math.atan2(c.x - p.x, c.z - p.z); p.after = { t: .2, fn: () => { if (b.owner !== c) return; if (D.ok) steal(p, c, '정확히 읽었다!'); else { c.burst = .8; c.safe = 1; p.stun = .7; c.vx = -Math.cos(c.h) * (D.side || 1) * 5; emit('word', { p: c, text: '탈압박', good: 0 }); } } }; return [0, 0]; } if (D.kind === 'press' && d < 1.05) { p.duelD = null; if (D.ok) steal(p, D.k, '뺏었다!'); else { D.k.burst = .5; D.k.safe = .6; emit('word', { p: D.k, text: '', good: 0 }); } return [0, 0]; } D.k.slow = .2; return seek(p, D.k, 8.5, 0); } }
    const o = b.owner;
    if (o === p) return carry(p, dt); if (p.bull) return bullStep(p, dt);
    if (b.loose && b.loose.p === p) return seek(p, b, V * 1.05, 0);
    if (!o) { if (role.chase[p.side] === p) return seek(p, meet(p, V), V * 1.05, 0); return seek(p, home(p, b.last && b.last.side === p.side), V * .85); }
    if (o.side === p.side) return seek(p, openSpot(p), V * .92, .3);
    const gz = ownZ(p);
    if (role.press[p.side] === p) { const d = hyp(o.x, gz - o.z) || 1, gap = cfg.mode === 'choice' && !cfg.auto ? (p.side === 'us' ? 1.7 : p.seed % 1 > .35 ? 2 : 1.25) : { soft: 1.05, mid: .5, hard: .35 }[PL[p.side].press]; return seek(p, { x: o.x - o.x / d * gap + o.vx * .12, z: o.z + (gz - o.z) / d * gap + o.vz * .12 }, V, .05); }
    if (role.press2[p.side] === p) { const d = hyp(o.x, gz - o.z) || 1, sx = Math.sign(p.x - o.x) || 1; return seek(p, { x: o.x + sx * 1.3 + o.vx * .15, z: o.z + (gz - o.z) / d * .9 + o.vz * .15 }, V, .05); } // 하이 프레스: 둘째 선수가 옆길을 막는다
    const mk = { man: .78, mix: .5, zone: .28 }[PL[p.side].mark], q = near(out(other(p.side)), home(p, false), m => m !== o) || o, h = home(p, false), d = hyp(q.x, gz - q.z) || 1;
    return seek(p, { x: lerp(h.x, q.x - q.x / d * 1.5, mk), z: lerp(h.z, q.z + (gz - q.z) / d * 1.5, mk) }, V * .9, .25);
  }

  // ---- 한 스텝 ----
  M.step = dt => {
    if (M.choice && M.phase === 'play') { const c = M.choice; if ((c.t -= dt) <= 0) M.choose(best(c)); }
    M.t += dt; M.pt += dt;
    if (M.saveQ && (M.saveQ.t -= dt) <= 0) M.saveQ = null;
    if (M.saveQ && !b.shot) M.saveQ = null;
    const play = M.phase === 'play';
    if (play) {
      if (M.shout && (M.shout.t -= dt) <= 0) { M.shout = null; M.shoutCd = FB.SHOUT_CD; replan(1); } else if (M.shoutCd > 0) M.shoutCd -= dt;
      gauge(dt * 1.7); M.opG = Math.min(100, M.opG + dt * (1.6 + diff * 2.6) * (RU.storm ? 1.9 : 1)); if (M.chrono > 0) M.chrono -= dt;
      if (b.owner) M.poss[b.owner.side === 'us' ? 0 : 1] += dt;
      if (!M.golden && !b.shot && !M.choice && (M.clock -= dt) <= 0) { M.clock = 0; return halfEnd(); }
      autoSwitch(); if (cfg.mode === 'choice') choices(dt); autoUlt(dt); bullTry(dt);
      if (M.choice) dt *= .045; // 생각하는 동안 세상이 아주 느리게 흐름
    }
    // 역할: 볼 쫓기 · 압박
    const role = { chase: {}, press: {}, press2: {} }, steer = direct() && hyp(M.input.x, M.input.z) > .12;
    for (const s of ['us', 'op']) {
      const ls = out(s).filter(p => able(p) && !(s === 'us' && direct() && p === M.ctrl && steer));
      if (!b.owner) role.chase[s] = near(ls, b); else if (b.owner.side !== s) {
        const o = b.owner, up = Math.abs(o.z - (s === 'us' ? L : -L)); if (PL[s].line === 'low' && up > 19) continue; // 로우 블록은 우리 진영까지 기다린다
        if (lost(s) && PL[s].trans === 'drop' && up > 14) continue; const Pq = PL[s].press, two = PL[s].line === 'high' && up > 15 && Pq !== 'soft' || Pq === 'hard' && up < 26 || lost(s) && PL[s].trans === 'hunt'; role.press[s] = near(ls, { x: o.x, z: o.z - o.dir * -.8 }); if (two) role.press2[s] = near(ls, o, p => p !== role.press[s] && p.slot !== 'JW');
      }
    }
    for (const p of M.P) {
      const k = p.side === 'op' && M.chrono > 0 ? dt * .32 : dt;
      for (const f of ['cutT', 'stun', 'frozen', 'burst', 'safe', 'cd', 'boost', 'phantom', 'slow']) if (p[f] > 0) p[f] -= k; if (p.fxk && !(p.phantom > 0) && !p.hana) p.fxk = '';
      if (p.act) { p.at += k; if (p.trick && !p.trick.done && p.act === p.trick.an && p.at > p.trick.go) trickGo(p); if (p.at >= p.ad) { p.act = null; p.trick = null; p.tk = null; } }
      if (p.wind && (p.wind.t -= k) <= 0) { const w = p.wind; p.wind = null; if (b.owner === p && play) w.fn(); }
      if (p.after && (p.after.t -= k) <= 0) { const w = p.after; p.after = null; if (play) w.fn(); }
      const me = direct() && p === M.ctrl; let mag = 0; p.sprint = false; if (me) { mag = hyp(M.input.x, M.input.z); p.sprint = mag > .93 && p.stam > .02 && !p.wind; } p.stam = clamp(p.stam + (p.sprint && p.spd > 3 ? -.2 : .14) * k, 0, 1);
      let v = null; const rcv = me && !b.owner && b.pass && b.pass.aim && b.pass.to === p && M.t < b.pass.t + .5; // 패스를 받으러 가는 동안은 조이스틱이 밀지 않는다
      const lock = p.frozen > 0 || p.stun > 0 || p.ultRun || ['slide', 'fall', 'stumble', 'dive'].includes(p.act) || (p.trick && !p.trick.done);
      if (!lock && (play || M.phase === 'goal')) {
        if (M.phase === 'goal') v = p.cele ? p.cele(p, dt) : [0, 0];
        else if (me && b.loose && b.loose.p === p) v = seek(p, b, vmax(p) * 1.1, 0);
        else if (rcv) { const s = M.t < b.pass.t - .12 && p.run ? p.run : { x: b.x + b.vx * .1, z: b.z + b.vz * .1 }; v = seek(p, s, Math.max(vmax(p) * 1.1, p.run ? p.run.v : 0), .05); p.sprint = false; }
        else if (me && p.gk && b.owner === p) { // 골레이로는 볼을 가졌을 때만 직접 조작. 4초 안에 내줘야 한다
          const V = vmax(p) * (hands(p) ? .95 : 1.05), g = steer && !p.wind ? (mag > .93 ? 1 : .3 + .62 * (mag / .93)) : 0; v = [steer ? M.input.x / mag * V * g : 0, steer ? M.input.z / mag * V * g : 0]; p.sprint = false;
          if (v[1] * p.dir > 0 && p.z * p.dir > -.6) v[1] = 0; if (hands(p) && (Math.abs(p.z - ownZ(p)) > 6 || Math.abs(p.x) > 6)) p.feet = true; // 구역을 벗어나면 볼을 발밑에 내려놓는다
          const h0 = p.hold; if (!p.wind) p.hold -= k; if (h0 > 1.3 && p.hold <= 1.3) emit('word', { p, text: '4초 안에 플레이', warn: 1 }); if (p.hold <= 0 && !p.wind) throwOut(p);
        }
        else if (direct() && p === M.ctrl && !p.gk && (steer || b.owner === p || M.input.press)) {
          const V = vmax(p) * 1.08; if (p.wind) v = [p.vx * .8, p.vz * .8]; else if (steer) { const g = mag > .93 ? 1 : .3 + .62 * (mag / .93); v = [M.input.x / mag * V * g, M.input.z / mag * V * g]; } else if (M.input.press && b.owner && b.owner.side === 'op') v = seek(p, b.owner, V * 1.05, 0); else v = [0, 0];
          if (p.burst > 0 && p.act === null && !steer && b.owner === p) v = [Math.sin(p.h) * V, Math.cos(p.h) * V];
        } else v = want(p, k, role);
      }
      if (p.dive && b.shot && !b.dead) { // 골키퍼 다이빙
        const D = p.dive; if (M.t >= D.t0) { if (!p.act) act(p, D.k ? 'kblock' : D.small ? 'catch' : 'dive', (D.tx - p.x) * -p.dir > 0, D.k ? .8 : D.small ? .6 : .95); const d = D.tx - p.x; p.vx = Math.abs(d) < .05 ? 0 : Math.sign(d) * Math.min(D.v, Math.abs(d) * 14); p.vz = 0; v = null; } else v = [0, 0];
        if (v === null) { p.x += p.vx * k; continue; }
      }
      if (v && me && steer && !rcv && !p.act) { // 급방향 전환: 한 발로 버티고 꺾기. 바로 앞 수비는 역동작에 걸림
        const vs = hyp(p.vx, p.vz); if (vs > 3 && p.cutT <= 0 && Math.abs(angDiff(Math.atan2(v[0], v[1]), Math.atan2(p.vx, p.vz))) > 1.25) {
          p.cutT = .3; p.vx *= .22; p.vz *= .22; p.burst = Math.max(p.burst, .28); const f = near(out(other(p.side)), p, able), own = b.owner === p; emit('cutmove', { p });
          if (own && f && dist(f, p) < 1.9) { p.safe = Math.max(p.safe, .32); if (R() < .26 + (p.s[4] - f.s[3]) * .008) { act(f, 'stumble', R() < .5); f.stun = .55; gauge(5); emit('word', { p, text: '방향 전환', good: 1 }); } }
        }
      }
      if (v) { const a = 1 - Math.exp(-k * (me ? (mag > .1 ? 13 : 16) : b.owner === p ? 8 : 10)); p.vx += (v[0] - p.vx) * a; p.vz += (v[1] - p.vz) * a; }
      else { const f = Math.exp(-k * (p.act === 'slide' ? 2.6 : p.act === 'fall' || p.after && p.stun > 1 ? 2.1 : p.trick && p.trick.done ? 1.5 : 6)); p.vx *= f; p.vz *= f; }
      p.x = clamp(p.x + p.vx * k, -W + .3, W - .3); p.z = clamp(p.z + p.vz * k, -L + .25, L - .25);
      const sp = hyp(p.vx, p.vz); p.spd = sp; p.ph += k * (b.owner === p ? 4.2 + sp * 1.2 : 3.4 + sp * 1.08) * (sp > .25 ? 1 : 0) * (p.back ? 1.3 : 1);
      { const tl = clamp(angDiff(Math.atan2(p.vx, p.vz), p.h) * (sp > 1 ? .9 : 0), -1, 1); p.lean += (tl - p.lean) * Math.min(1, k * 9); }
      if (!p.act && p.frozen <= 0) { let th = sp > .5 ? Math.atan2(p.vx, p.vz) : Math.atan2(b.x - p.x, b.z - p.z); p.back = false; if (sp > .5 && sp < 3.4 && b.owner !== p) { const tb = Math.atan2(b.x - p.x, b.z - p.z); if (Math.abs(angDiff(tb, th)) > 1.9) { th += Math.PI; p.back = true; } } if (b.owner === p && sp < .5) th = Math.atan2(-p.x, goalZ(p) - p.z); p.h += angDiff(th, p.h) * Math.min(1, k * (me ? 17 : 11)); }
      if (p.phantom > 0) for (const f of out(other(p.side))) if (dist(f, p) < 1.25 && able(f)) { knock(f, p); emit('smash', { p, f }); }
    }
    for (let i = 0; i < 10; i++) for (let j = i + 1; j < 10; j++) { const A = M.P[i], C = M.P[j]; if ((A.act === 'slide' || C.act === 'slide') && [A.act, C.act].some(a => a === 'hop' || a === 'fall')) continue; const dx = C.x - A.x, dz = C.z - A.z, d = hyp(dx, dz); if (d > .001 && d < .62) { const q = (.62 - d) / 2 / d; A.x -= dx * q; A.z -= dz * q; C.x += dx * q; C.z += dz * q; } }
    stepBall(dt); if (M.phase === 'play' && !b.dead) contest(dt);
    if (M.phase === 'ready' && M.pt > 1.1) setPhase('play');
  };
  const setPhase = p => { M.phase = p; M.pt = 0; emit('phase', { p }); };

  function stepBall(dt) {
    const o = b.owner;
    if (o) { // 발끝 드리블: 걸음에 맞춰 양발로 툭툭
      const k = clamp(o.spd / 5, 0, 1), tap = Math.max(0, Math.cos(o.ph * 2)), u0 = ((o.ph / Math.PI) % 1 + 1) % 1; let fw = .44 + (.34 + (o.sprint ? .34 : 0)) * k * Math.sin(Math.PI * Math.pow(u0, .6)), sd = Math.cos(o.ph) * .13 * k;
      if (hands(o)) { fw = .3; }
      if (o.trick && !o.trick.done) { const u = o.at / o.trick.go, S = o.trick.side, id = o.trick.id; [fw, sd] = { step: [.45, .05 * S], sole: [.4 - .1 * Math.sin(u * 3), S * (.25 * u - .1)], vturn: [.55 - .75 * u, .1 * S], croq: [.4, S * (.45 * u - .22)], elas: [.45, u < .6 ? -S * .5 * u : S * (.9 * (u - .6) - .3)], mars: [.4 * Math.cos(u * 5), .35 * Math.sin(u * 5) * S] }[id]; }
      let up = 0; const ct = o.wind && FB.CONTACT && FB.CONTACT[o.act]; if (ct) { fw = ct[2]; sd = ct[0] * (o.flip ? 1 : -1); up = (ct[1] - .2) * clamp(1 - o.wind.t / .24, 0, 1); } // 차기 직전: 볼이 차는 발 앞에 놓인다
      const h = o.h, tx = o.x + Math.sin(h) * fw + Math.cos(h) * sd, tz = o.z + Math.cos(h) * fw - Math.sin(h) * sd, a = 1 - Math.exp(-dt * 20), ty = hands(o) ? (o.act ? 1.5 : 1.05) : .2 + up + (o.trick || ct ? 0 : .03 * tap * k);
      const px = b.x, pz = b.z; b.x += (tx - b.x) * a; b.z += (tz - b.z) * a; b.y += (ty - b.y) * a; b.vx = (b.x - px) / dt * .2; b.vz = (b.z - pz) / dt * .2; b.vy = 0; b.spin = o.spd * 3;
      if (tap > .97 && k > .3 && !o.tapd) { o.tapd = true; emit('tap', { p: o }); } else if (tap < .5) o.tapd = false; if (o.act === 'hop') b.y = .2 + .5 * Math.sin(Math.PI * clamp(o.at / o.ad * 1.1, 0, 1));
      return;
    }
    const pz = b.z; b.vx += b.curve * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.vy -= GRAV * dt;
    if (b.y < .2) { b.y = .2; if (b.vy < -1.5) { b.vy *= -.55; emit('bounce', { v: -b.vy }); } else b.vy = 0; }
    const f = Math.exp(-dt * (b.y < .25 ? .9 : .06)); b.vx *= f; b.vz *= f; b.spin = hyp(b.vx, b.vz) * 3;
    if (b.dead) { const zz = Math.sign(b.z); if (Math.abs(b.z) > L + 1.25) { b.z = zz * (L + 1.25); b.vz *= -.12; b.vx *= .4; } if (Math.abs(b.x) > GW - .2 && Math.abs(b.z) > L) { b.x = Math.sign(b.x) * (GW - .2); b.vx *= -.2; } if (b.y > GH - .2) { b.y = GH - .2; b.vy = Math.min(0, b.vy); } return; }
    const wall = () => { if (b.shot) b.shot = null; emit('wall', { x: b.x, y: b.y, z: b.z, v: hyp(b.vx, b.vz) }); };
    if (Math.abs(b.x) > W - .2) { b.x = Math.sign(b.x) * (W - .2); b.vx *= -.62; b.curve = 0; wall(); }
    if (b.y > 7) { b.y = 7; b.vy *= -.4; }
    if (Math.abs(b.z) > L && Math.abs(pz) <= L + .01) {
      const s = Math.sign(b.z), ax = Math.abs(b.x);
      if (ax < GW - .08 && b.y < GH - .08) return goal(s < 0 ? 'us' : 'op');
      if ((ax < GW + .16 && b.y < GH + .16)) { b.z = s * (L - .1); b.vz *= -.55; b.vx = (R() - .5) * 8; b.vy = Math.abs(b.vy) * .5 + 1; const sh = b.shot; b.shot = null; b.pass = null; emit('post', { p: sh && sh.by, x: b.x, y: b.y, z: b.z }); return; }
    }
    if (Math.abs(b.z) > L - .2 && !(Math.abs(b.x) < GW + .2 && b.y < GH + .2)) { b.z = Math.sign(b.z) * (L - .2); b.vz *= -.55; const sh = b.shot; if (sh) emit('miss', { p: sh.by }); wall(); }
  }

  const footD = (p, q) => hyp(p.x + Math.sin(p.h) * .9 - q.x, p.z + Math.cos(p.h) * .9 - q.z); // 뻗은 발끝에서의 거리
  function contest(dt) {
    const s = b.shot, o = b.owner; if (M.choice) return;
    if (s) {
      const gk = gkOf(other(s.side)), toZ = (gk.z - b.z) * s.by.dir;
      if (!s.done && toZ < .25) { s.done = true;
        const reach = gk.act === 'dive' ? 1.05 : .62;
        if (s.on && (s.sure || (s.will && Math.abs(b.x - gk.x) < reach + .5 && b.y < 2.4))) {
          const hold = s.sure || R() < (gk.act === 'kblock' ? .2 : .55); if (gk.side === 'us') M.st.saves++; b.shot = null;
          if (hold) { give(gk); if (!(gk.side === 'us' && direct())) gk.hold = 1.2; } else { b.vz = -s.by.dir * (3 + R() * 4); b.vx = Math.sign(b.x || R() - .5) * (4 + R() * 5); b.vy = 3 + R() * 3; b.last = gk; b.lastT = M.t; }
          emit('save', { p: gk, by: s.by, hold, sure: s.sure }); return;
        }
        if (s.super && Math.abs(b.x - gk.x) < 1.6) { knock(gk, { x: b.x, z: b.z + s.by.dir * -1 }, 'fall', 1.4); emit('smash', { p: s.by, f: gk }); }
      }
      if (s.blk && dist(s.blk, b) < 1.15) { const p = s.blk; b.shot = null; b.vz *= -.3; b.vx = (R() < .5 ? -1 : 1) * (4 + R() * 4); b.vy = 4; b.last = p; b.lastT = M.t; M.st.steals++; gauge(14); emit('block', { p }); return; }
      if (M.t - s.t0 > .05 && !s.force) for (const p of out(other(s.side))) if (able(p) && b.y < 1.5 && hyp(p.x - b.x, p.z - b.z) < .5 && !s['h' + p.id]) {
        s['h' + p.id] = 1; if (s.super) { knock(p, s.by); emit('smash', { p: s.by, f: p }); continue; }
        if (R() < .55) { b.shot = null; b.vz *= -.25; b.vx = (R() - .5) * 9; b.vy = 3; b.last = p; b.lastT = M.t; act(p, 'stumble'); p.stun = .3; emit('block', { p }); return; }
      }
      if (M.t - s.t0 > 2.2) b.shot = null; return;
    }
    if (b.loose && M.t > b.loose.t) b.loose = null;
    if (!o) {
      const sp = hyp(b.vx, b.vz), ps = b.pass, lo = b.loose;
      if (!lo && b.y < .8 && !(ps && ps.safe)) for (const p of M.P) if (p.act === 'slide' && p.tk && !p.tk.hit && p.tk.ok === undefined && p.at > .12 && p.at < .5 && p !== b.last && footD(p, b) < .6) { p.tk.hit = true; hook(p, null, '태클로 끊었다!'); return; }
      const ls = M.P.filter(p => able(p) && !(lo && p !== lo.p) && b.y < (p.gk ? 2.1 : 1.35) && dist(p, b) < (p.gk ? 1 : ps && ps.aim && p === ps.to ? 1.1 : p === M.ctrl && direct() ? .95 : .78) && !(p === b.last && M.t - b.lastT < .4)).sort((x, y) => dist(x, b) - dist(y, b));
      for (const p of ls) {
        if (ps && ps.aim && p !== ps.to && p.side === ps.from.side && M.t < ps.t + .35) continue; // 겨눈 선수에게 가는 패스는 다른 동료가 건드리지 않는다
        if (ps) { if (ps.cut) { if (p !== ps.cut && p.side !== ps.from.side) continue; if (p === ps.to && M.t < ps.t - .05) continue; } if (p.side !== ps.from.side) { if (ps.safe) continue; if (p !== ps.cut) { const kk = 'r' + p.id; if (ps[kk]) continue; ps[kk] = 1; if (R() > (sp > 11 ? .42 : .7) * (.7 + diff * .4) * (PL[p.side].mark === 'zone' ? 1.12 : 1) * (1 + adv(p.side) * .2) * (1 + K[p.side].cut - K[other(p.side)].pass) * (PL[p.side].press === 'soft' ? 1.1 : 1) * (PL[ps.from.side].ace && PL[ps.from.side].ace === ps.to.slot ? 1.1 : 1)) continue; } } }
        give(p); break;
      }
      if (ps && M.t > ps.t + 1.4) b.pass = null; return;
    }
    // 슬라이딩 태클
    for (const p of M.P) if (p.act === 'slide' && p.tk && !p.tk.hit && p.at < .5) {
      const set = p.tk.ok !== undefined; if (o.side === p.side || hands(o)) continue;
      if (set && p.at < .3) { const q = aimFoot(o, .05), v = hyp(p.vx, p.vz); p.h += clamp(angDiff(Math.atan2(q.x - p.x, q.z - p.z), p.h), -7 * dt, 7 * dt); p.vx = Math.sin(p.h) * v; p.vz = Math.cos(p.h) * v; }
      if (p.at > .13 && (footD(p, b) < (set ? .5 : .55) || dist(o, p) < .8 || (set && p.at > .32 && dist(o, p) < 2.2))) {
        p.tk.hit = true;
        if (o.safe > 0 && p.tk.ok === undefined) { slid(p, o); if (o.side === 'us') gauge(15); emit('dodge', { p: o, f: p }); continue; }
        const win = p.tk.ok ?? R() < .72 + (p.s[3] - o.s[4]) * .008;
        if (win) { hook(p, o, '태클 성공!'); return; }
        slid(p, o); o.burst = 1; o.safe = .8; emit('word', { p: o, text: '탈압박', good: o.side === 'us' ? 1 : 0 });
      }
    }
    // 몸싸움
    if (hands(o) || o.safe > 0 || o.trick) return;
    for (const f of out(other(o.side))) {
      if (!able(f) || f.act || dist(f, o) > .92) continue;
      const me = f === M.ctrl && direct(), noAuto = cfg.mode === 'choice' && !cfg.auto; let r = clamp(.6 + (f.s[3] - o.s[4]) * .014, .1, 1.6) * (f.side === 'op' ? .62 + diff * .45 : me ? (M.input.press ? 1.5 : 1.0) : .6);
      r *= Math.max(.4, 1 + adv(f.side) * .22) * (PL[f.side].mark === 'man' ? 1.05 : PL[f.side].mark === 'zone' ? .95 : 1) * (PL[f.side].line === 'high' ? .6 : PL[f.side].line === 'low' ? 1.22 : 1) * (PL[o.side].atk === 'poss' ? .8 : 1) * (1 + K[f.side].steal) * (1 - K[o.side].keep - (o.slot === 'BY' ? K[o.side].pkeep : 0)) * ({ soft: .8, mid: 1, hard: 1.1 }[PL[f.side].press]) * (PL[o.side].tempo === 'slow' ? .95 : 1);
      if (noAuto) r *= f.side === 'us' ? .25 : .45;
      if (R() < r * dt) { steal(f, o); return; }
      if (f.side === 'op' && !noAuto && R() < (.25 + diff * .35) * dt) { tackle(f); return; }
    }
  }
  function autoSwitch() {
    const o = b.owner; if (b.loose && !o) { if (b.loose.p.side === 'us') { M.ctrl = b.loose.p; return; } } if (o && o.side === 'us') { if (!(M.off && M.off.o === o && direct() && M.off.p === M.ctrl && !o.gk && M.t < M.off.t)) { M.ctrl = o; M.off = null; } return; } M.off = null;
    if (M.t - M.swT < 1.6 || (b.pass && b.pass.from.side === 'us')) return;
    const q = o ? { x: o.x * .9, z: o.z + (L - o.z) * .12 } : b, n = near(out('us'), q, able); if (n && (!M.ctrl || M.ctrl.gk || !able(M.ctrl) || dist(M.ctrl, q) > dist(n, q) + (direct() ? 2.2 : .8))) M.ctrl = n;
  }
  function choices(dt) {
    if (M.choice || cfg.auto) return;
    const o = b.owner; if (o && o.gk && !o.fly && o.side === 'us' && !b.shot && !o.wind && !o.after && !o.act && able(o) && !(o.gkGo > 0) && M.t - (M.gkA || -99) > 9) { M.gkA = M.t; return openChoice(gkAtk(o)); }
    if (!o || b.shot || o.gk || o.ultRun || o.wind || o.after) return; M.sinceChoice += dt;
    if (M.chain) { const c = M.chain; M.chain = null; if (c.p === o) return openChoice(boxSit(o, c.y)); }
    const f = near(out(other(o.side)), o, able), d = f ? dist(f, o) : 99, dg = hyp(o.x, goalZ(o) - o.z);
    if (o.side === 'op' && dg < 10.5 && dg > 3.2 && M.t - (M.gkD || -99) > 7 && !o.act && able(gkOf('us')) && gkOff(gkOf('us')) < 6 && solo(o)) { M.gkD = M.t; M.ctrl = gkOf('us'); return openChoice(gkDef(gkOf('us'), o)); }
    if (o.side === 'us') { if (o.act || o.duel || o.keep || !able(o) || o.phantom > 0 && dg > 8) return; if ((M.sinceChoice > 1.15 && d < 3.1) || (M.sinceChoice > .8 && dg < 7.5) || M.sinceChoice > 2.7) openChoice(atkSit(o)); }
    else if (M.sinceChoice > 1.7 && f && d < 3.6 && !o.act && !o.hana && !(o.phantom > 0) && !o.ultRun && o.z > -3) { M.ctrl = f; openChoice(defSit(f, o)); }
  }
  M.realK = 1;

  // ---- 흐름 ----
  function place(side) {
    for (const p of M.P) {
      const T = FB.TACTICS.diamond.def[p.slot]; Object.assign(p, { vx: 0, vz: 0, act: null, stun: 0, frozen: 0, burst: 0, safe: 0, cd: 0, phantom: 0, slow: 0, run: null, tgt: null, dive: null, duel: null, duelD: null, trick: null, wind: null, after: null, keep: null, cutT: 0, stam: 1, lean: 0, sprint: false, tk: null, cele: null, ultRun: false, hana: null, bull: null, fxk: '', still: '', wantPass: false, boost: 0, back: false, fly: false });
      if (p.gk) { p.x = 0; p.z = ownZ(p) + p.dir * .8; } else { p.z = -p.dir * lerp(L * .86, 1.6, clamp(T[0] * 1.9, 0, 1)); p.x = (T[1] - .5) * 2 * W * -p.dir * .9; if (p.side !== side && hyp(p.x, p.z) < 3.4) p.z = -p.dir * 3.6; }
      p.h = p.dir > 0 ? 0 : Math.PI;
    }
    const k = M.find(side, 'BY'), m = M.find(side, 'KIRA'); k.x = 0; k.z = -k.dir * .5; m.x = -2.8 * -m.dir; m.z = -m.dir * 1.6;
    M.lkS = ''; M.link = 0; Object.assign(b, { x: 0, y: .2, z: 0, vx: 0, vy: 0, vz: 0, shot: null, pass: null, dead: false, last: null, curve: 0, owner: null }); give(k); M.sinceChoice = .4; M.chrono = 0; M.choice = null; M.saveQ = null;
    if (side === 'op') M.ctrl = M.find('us', 'BY');
  }
  M.kickoff = side => { replan(); place(side); setPhase('ready'); emit('kickoff', { side }); };
  M.place = place;
  function goal(side) {
    const s = b.shot, p = s ? s.by : b.last || M.find(side, 'BY'), own = p.side !== side; b.dead = true; b.shot = null; M.saveQ = null; M.choice = null;
    const pts = !own && two(side, s ? s.d : 0) ? 2 : 1; M.score[side === 'us' ? 0 : 1] += pts; if (side === 'us') { if (!own) M.st.by[p.slot] = (M.st.by[p.slot] || 0) + 1; if (s && s.super) M.st.ultgoals++; if (s && s.perfect) M.st.perfects++; } else gauge(20);
    M.scorer = own ? near(out(side), b) : p; setPhase('goal'); emit('goal', { side, p, own, pts, why: pts > 1 ? (RU.far && s && s.d >= RU.far ? '먼 거리' : '연결') : '', super: !!(s && s.super), perfect: !!(s && s.perfect) });
  }
  M.afterGoal = side => { if (M.golden || RU.first && Math.max(...M.score) >= RU.first) return finish(); M.kickoff(other(side)); };
  function halfEnd() {
    M.choice = null;
    if (M.half === 1) { setPhase('half'); emit('half', {}); }
    else if (M.score[0] === M.score[1] && !cfg.draw) { M.golden = true; setPhase('half'); emit('golden', {}); }
    else finish();
  }
  M.nextHalf = () => { if (!M.golden) { M.half = 2; M.clock = cfg.half; } M.kickoff(M.golden ? 'us' : 'op'); };
  function finish() { setPhase('end'); emit('end', { win: M.score[0] > M.score[1] }); }
  M.finish = finish;
  M.goalMet = k => { const [u, o] = M.score, s = M.st, n = +(/\d+$/.exec(k) || [0])[0], key = k.replace(/\d+$/, ''); return { win: u > o, score: u >= n, trick: s.tricks >= n, steal: s.steals >= n, concede: u > o && o <= n, ult: s.ults >= n, ultgoal: s.ultgoals > 0, by: u - o >= n, perfect: s.perfects >= n, pass: s.passes >= n }[key]; };
  place('us');
  return M;
};
})();
