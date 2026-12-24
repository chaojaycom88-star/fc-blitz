// 메뉴 뒤에 깔리는 3D 무대: 타이틀(다섯 명) · 로비/선수단/상점(한 명) · 카드용 동작 미리보기 굽기
(() => {
const FB = window.FB, T = THREE, { lerp, clamp, smooth, canvas: cv } = FB, R = Math.random;
FB.createLobby = V => {
  const Lb = { on: false, kind: '', slot: null, spin: 0, drag: 0, jobs: [] }; let heroes = [], t = 0, act = null, at = 0, cam = [0, 1, 5, 0, 1, 0, 40], want = cam.slice(), venue = '';
  const kitOf = o => { const k = FB.KITS[(o && o.kit) || FB.save.kit]; return { kit: k.kit, trim: k.trim }; };
  const mk = (slot, o) => { const p = V.addPlayer({ ...FB.LOOK[slot], body: slot, label: FB.nameOf(slot), ...kitOf(o), kit: slot === 'JAY' ? FB.mixHex(kitOf(o).kit, '#000000', .45) : kitOf(o).kit, own: true, hi: true, scale: 1.08 }); p.slot = slot; p.face({ 23: 0 }); return p; };
  const drop = p => V.dropPlayer(p);
  let ball = null;
  Lb.show = (kind, o = {}) => { // kind: title | lobby | squad | shop
    const ven = o.venue || FB.TOURS[FB.MATCHES[Math.min(FB.save.next, 9)].tour].venue;
    if (!Lb.on || venue !== ven || kind === 'title' || Lb.kind === 'title') { V.clear(); heroes = []; if (ball) V.scene.remove(ball); venue = ven; V.stadium = FB.buildStadium(ven, [FB.save.team, 'FUTSAL WORLD']); V.scene.add(V.stadium); V.stadium.apply(V.scene); ball = FB.makeBall(FB.BALLS[FB.save.ball]); ball.scale.setScalar(.85); V.scene.add(ball); Lb.on = true; Lb.slot = null; }
    Lb.kind = kind; Lb.opt = o; t = 0; V.custom = frame;
    if (kind === 'title') { heroes = ['BY', 'HY', 'KIRA', 'JW', 'JAY'].map(s => mk(s, o)); const X = [[0, 0], [-.92, -.55], [.92, -.5], [-1.75, -1.35], [1.75, -1.3]]; heroes.forEach((p, i) => { p.px = X[i][0]; p.pz = X[i][1]; p.ph0 = R() * 6; }); ball.position.set(.34, .2, .5); cam = [1.4, .5, 4.4, 0, 1.2, 0, 50]; want = [0, .62, 4.5, 0, 1.52, 0, 54]; }
    else if (kind === 'vn') { heroes.forEach(drop); heroes = []; Lb.key = ''; ball.position.y = -9; want = [-5, 1.6, 8, 2, 2.2, -8, 50]; }
    else { Lb.hero(o.slot || Lb.slot || FB.save.captain, o); want = kind === 'lobby' ? [0, 1.0, 4.7, 0, .72, 0, 42] : kind === 'squad' ? [0, 1.05, 5, 0, .86, 0, 42] : [0, 1.05, 5.7, 0, .16, 0, 42]; if (!cam[6]) cam = want.slice(); }
  };
  Lb.hero = (slot, o) => { const key = slot + (o && o.kit || FB.save.kit) + FB.nameOf(slot); if (Lb.key !== key || !heroes.length || heroes.length > 1) { heroes.forEach(drop); heroes = [mk(slot, o)]; heroes[0].px = heroes[0].pz = 0; heroes[0].ph0 = 0; Lb.key = key; } if (Lb.slot !== slot) { Lb.spin = -1.2; act = null; } Lb.slot = slot; };
  Lb.react = name => { act = name || ['fist', 'mars', 'elas', 'step', 'super'][R() * 5 | 0]; at = 0; Lb.spin = 0; const p = heroes[0]; if (p) p.face({ 3: act === 'fist' ? 1 : 0, 2: act === 'fist' ? 0 : .7, 23: act === 'fist' ? .4 : 0 }); };
  Lb.ball = id => { V.scene.remove(ball); ball = FB.makeBall(FB.BALLS[id || FB.save.ball]); V.scene.add(ball); ball.position.set(.38, .2, .3); };
  Lb.stop = () => { Lb.on = false; V.custom = null; heroes = []; Lb.key = ''; Lb.kind = ''; if (ball) { V.scene.remove(ball); ball = null; } venue = ''; cam = [0, 1, 5, 0, 1, 0, 0]; };
  Lb.pause = v => { Lb.hidden = v; };
  function idle(p, i, tt) { // 서 있는 자세: 숨쉬기 + 가끔 주위를 둘러봄
    const a = FB.pose.ready.slice(), b = Math.sin(tt * 1.7 + p.ph0); a[0] = .02 + b * .018; a[3] = b * .02; a[6] = -.04 - b * .02; a[7] = Math.sin(tt * .5 + p.ph0) * .16; a[9] = .05; a[11] = .22 + b * .02; a[12] = -.25; a[15] = .05; a[17] = -.22 - b * .02; a[18] = -.25; a[21] = -.06; a[23] = .1; a[24] = .1; a[27] = -.04; a[30] = -.06; a[32] = -.1; a[33] = .1; a[36] = -.04; a[39] = 0; a[40] = -.005; a[41] = 0;
    const k = Lb.kind === 'title' ? i : { BY: 0, HY: 1, KIRA: 2, JW: 3, JAY: 4 }[p.slot];
    if (k === 0) { a[30] = -.62; a[33] = .95; a[36] = -.25; a[1] = -.1; a[11] = .3; a[12] = -.45; a[17] = -.34; a[18] = -.4; } // 볼을 밟고 허리에 손
    if (k === 1) { a[11] = .3; a[12] = -.35; a[17] = -.3; a[18] = -.35; a[4] = .12; a[23] = .22; a[32] = -.22; a[21] = a[30] = -.1; } if (k === 2) { a[15] = -.5; a[17] = -.16; a[18] = -1.95; a[6] = .06; a[8] = .08; a[1] = .2; a[12] = -.3; } if (k === 3) { a[11] = .26; a[17] = -.26; a[12] = -.3; a[18] = -.3; a[1] = -.12; a[23] = .16; a[32] = -.16; } if (k === 4) { a[9] = -.35; a[11] = .5; a[12] = -1.1; a[15] = -.35; a[17] = -.5; a[18] = -1.1; a[23] = .3; a[32] = -.3; a[21] = a[30] = -.3; a[24] = a[33] = .5; a[40] = -.05; }
    return a;
  }
  function frame(dt) {
    if (Lb.hidden) return; t += dt; const k = 1 - Math.exp(-dt * 4); for (let i = 0; i < 7; i++) cam[i] += (want[i] - cam[i]) * k;
    heroes.forEach((p, i) => {
      let a = idle(p, i, V.t), y = 0, h = Lb.kind === 'title' ? [0, .28, -.28, .4, -.4][i] : .22; if (!Lb.held) Lb.spin += (0 - Lb.spin) * Math.min(1, dt * 3.5); h += Lb.kind === 'title' ? 0 : Lb.spin;
      if (act && i === 0) { at += dt; const d = FB.ANIMS[act].dur * 1.15; if (at > d) { act = null; p.face({}); } else a = FB.pose.sample(act, at / d, FB.lefty(p.slot) && !!FB.CONTACT[act]); }
      p.apply(a, 1 - Math.exp(-dt * (act ? 26 : 9))); p.update(p.px, y, p.pz, h); p.blink = (p.blink === undefined ? 2 : p.blink) - dt; if (p.blink < 0) { p.blink = 2 + R() * 3; } if (!act) { const b = p.blink < .14 ? 1 - Math.abs(p.blink - .07) / .07 : 0; if (b !== p.bl) { p.bl = b; p.face({ 10: b, ...(Lb.kind === 'title' ? { 2: i % 2 ? .35 : .6 } : { 3: .25 }) }); } }
    });
    const solo = heroes.length === 1, h0 = heroes[0]; if (ball && h0) { if (act && FB.ANIMS[act]) { const f = Math.sin(at * 9) * .2; ball.position.lerp(new T.Vector3(f, .2, .42), Math.min(1, dt * 10)); ball.ball.rotation.x += dt * 9; } else if (h0.slot === 'BY') { ball.position.lerp(new T.Vector3(solo ? -.1 : -.1, .19, .42), Math.min(1, dt * 6)); } else ball.position.lerp(new T.Vector3(.42, .19, .32), Math.min(1, dt * 6)); }
    const c = V.cam; c.clearViewOffset(); c.fov = cam[6]; c.position.set(cam[0] + Math.sin(V.t * .3) * .06, cam[1], cam[2]); c.updateProjectionMatrix(); c.lookAt(cam[3], cam[4], cam[5]); c.updateMatrixWorld();
    if (R() < dt * 9) V.ps.add((R() - .5) * 5, R() * .4, (R() - .5) * 4 - 1, (R() - .5) * .2, .35 + R() * .4, 0, ['#ffffff', '#ffe27a', '#9fe0ff'][R() * 3 | 0], .035, 4);
    V.stadium.cheer(.2); V.r.render(V.scene, c);
  }

  // ---- 카드 속 동작 미리보기: 8장짜리 띠 그림으로 구워 CSS로 돌린다 ----
  const strips = new Map(), sc = new T.Scene(), pc = new T.PerspectiveCamera(30, 1, .1, 30); let baker = null, bkey = '', bb = null;
  Lb.strip = (look, anim, color, flip) => {
    const key = [look.body, look.kit, look.dye, anim, color, flip ? 1 : 0].join(); if (strips.has(key)) return strips.get(key); const n = 8, S = 132;
    const lk = look.body + look.kit + look.dye; if (bkey !== lk) { if (baker) { sc.remove(baker.root); baker.dispose(); } baker = FB.makePlayer({ ...look, scale: 1 }); sc.add(baker.root); bkey = lk; } if (!bb) { bb = FB.makeBall(FB.BALLS[FB.save.ball]); sc.add(bb); }
    const c = cv(S * n, S), x = c.getContext('2d'), q = V.r.getPixelRatio(), s = Math.min(V.w, V.h, 160), out = FB.light.out.value, gl = V.r.domElement; sc.background = new T.Color(color); FB.light.out.value = q * .8; V.r.setViewport(0, 0, s, s); V.r.setScissor(0, 0, s, s); V.r.setScissorTest(true);
    const A = FB.ANIMS[anim], foot = { slide: 1, poke: 1, guard: 1, wall: 0 };
    for (let i = 0; i < n; i++) {
      const u = (i + .5) / n, w = i / n * Math.PI * 2; let a = A ? FB.pose.sample(anim, .06 + u * .88, flip) : anim === 'guard' ? FB.pose.guard(w, .35, 0, 0) : anim === 'run' ? FB.pose.dribble(w, 1, 0, 0, 0, 0) : FB.pose.dribble(w, .5, 0, 0, 0, .6);
      baker.apply(a, 1); baker.update(0, 0, 0, anim === 'mars' ? 0 : anim === 'guard' ? .5 : .75); bb.visible = anim !== 'guard'; const hit = A && A.hit !== undefined ? A.hit / A.dur : .5, f = (u - hit) * 3; const sx = flip ? -1 : 1;
      if (FB.CONTACT[anim]) { const ct = FB.CONTACT[anim], lx = -ct[0] * sx, g = Math.max(0, f), lz = ct[2] + g * 1.7, c7 = Math.cos(.75), s7 = Math.sin(.75); bb.position.set(lx * c7 + lz * s7, ct[1] + g * (anim === 'pass' ? 0 : .55), lz * c7 - lx * s7); } else if (anim === 'header') bb.position.set(.3 + Math.abs(f) * .5, 1.7 + (u < hit ? -f * .5 : -f * .3), .4 + Math.abs(f) * .5); else if (foot[anim] !== undefined) bb.position.set(.55, .2, .95); else bb.position.set(Math.sin(w) * .22 * sx, .2, .42 + Math.cos(w) * .08);
      pc.position.set(0, 1.05, 4.6); pc.lookAt(anim === 'slide' ? .2 : .12, anim === 'slide' ? .55 : .86, 0); if (anim === 'slide') { pc.position.z = 4; } V.r.render(sc, pc); x.drawImage(gl, 0, gl.height - s * q, s * q, s * q, i * S, 0, S, S);
    }
    V.r.setScissorTest(false); V.r.setViewport(0, 0, V.w, V.h); FB.light.out.value = out; const url = c.toDataURL('image/webp', .85); strips.set(key, url); if (strips.size > 60) strips.delete(strips.keys().next().value); return url;
  };
  return Lb;
};
})();
