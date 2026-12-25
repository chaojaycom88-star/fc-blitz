// 화면: 렌더러 · 선수 자세 연결 · 카메라 연출(따라가기/선택/대결/슛/세리머니/리플레이) · 이펙트
(() => {
const FB = window.FB, T = THREE, { clamp, lerp, smooth, W, L, GW, GH, canvas: cv } = FB, R = Math.random, PI = Math.PI;
const v1 = new T.Vector3(), v2 = new T.Vector3(), v3 = new T.Vector3(), col = new T.Color(), angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const FLAT = 'uniform mat4 uB[23]; attribute vec4 aJ; attribute vec4 aW; uniform float uInfl; varying vec2 vUv; varying float vR;\nvoid main(){ mat4 m = modelMatrix * (uB[int(aJ.x)]*aW.x + uB[int(aJ.y)]*aW.y + uB[int(aJ.z)]*aW.z + uB[int(aJ.w)]*aW.w); vec3 n = normalize(mat3(m)*normal); vec4 p = m * vec4(position,1.0); p.xyz += n * uInfl; vR = 1.0 - abs(dot(n, normalize(cameraPosition - p.xyz))); vUv = uv;';
const shadowMat = pl => new T.ShaderMaterial({ uniforms: { uB: pl.U.uB, uInfl: { value: 0 }, uL: { value: FB.light.L }, uA: { value: .3 } }, vertexShader: FLAT.replace('uniform mat4', 'uniform vec3 uL; uniform mat4') + ' p.xz -= uL.xz / uL.y * max(p.y, 0.0); p.y = 0.012; gl_Position = projectionMatrix * viewMatrix * p; }', fragmentShader: 'uniform float uA; void main(){ gl_FragColor = vec4(0.02,0.02,0.10,uA); }', transparent: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, stencilWrite: true, stencilRef: 1, stencilFunc: T.NotEqualStencilFunc, stencilZPass: T.ReplaceStencilOp });

// ---- 입자 ----
function dotTex() { const c = cv(64, 64), x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(.35, 'rgba(255,255,255,.85)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); }
FB.makeParticles = (N = 700) => {
  const P = new Float32Array(N * 3), C = new Float32Array(N * 4), S = new Float32Array(N), D = Array.from({ length: N }, () => ({ l: 0 })), g = new T.BufferGeometry(); let k = 0;
  g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('aC', new T.BufferAttribute(C, 4)); g.setAttribute('aS', new T.BufferAttribute(S, 1));
  const m = new T.ShaderMaterial({ uniforms: { map: { value: dotTex() }, h: { value: 844 } }, vertexShader: 'attribute vec4 aC; attribute float aS; uniform float h; varying vec4 vC; void main(){ vC = aC; vec4 e = modelViewMatrix * vec4(position,1.0); gl_Position = projectionMatrix * e; gl_PointSize = min(aS * h / max(-e.z, 0.2), h * 0.5); }', fragmentShader: 'uniform sampler2D map; varying vec4 vC; void main(){ float a = texture2D(map, gl_PointCoord).a * vC.a; gl_FragColor = vec4(vC.rgb * a, a * 0.35); }', transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor });
  const pts = new T.Points(g, m); pts.frustumCulled = false; pts.renderOrder = 6;
  return { pts, m, add(x, y, z, vx, vy, vz, c, size, life, grav = 0, drag = 0) { const d = D[k]; col.set(c); Object.assign(d, { x, y, z, vx, vy, vz, r: col.r, g: col.g, b: col.b, s: size, l: life, L: life, gr: grav, dr: drag }); k = (k + 1) % N; },
    burst(x, y, z, n, sp, c, size, life, grav = 6, up = 1) { const cs = [].concat(c); for (let i = 0; i < n; i++) { const a = R() * PI * 2, e = R() * PI / 2, v = sp * (.3 + R() * .7); this.add(x, y, z, Math.cos(a) * Math.cos(e) * v, Math.sin(e) * v * up, Math.sin(a) * Math.cos(e) * v, cs[R() * cs.length | 0], size * (.5 + R()), life * (.5 + R() * .7), grav, 1.5); } },
    tick(dt) { for (let i = 0; i < N; i++) { const d = D[i]; if (d.l > 0) { d.l -= dt; const f = Math.exp(-d.dr * dt); d.vx *= f; d.vz *= f; d.vy = d.vy * f - d.gr * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; if (d.y < .03 && d.gr > 0) { d.y = .03; d.vy *= -.3; } const u = Math.max(0, d.l / d.L); P[i * 3] = d.x; P[i * 3 + 1] = d.y; P[i * 3 + 2] = d.z; C[i * 4] = d.r; C[i * 4 + 1] = d.g; C[i * 4 + 2] = d.b; C[i * 4 + 3] = Math.min(1, u * 2.2); S[i] = d.s * (.4 + .6 * u); } else S[i] = 0; } for (const a of ['position', 'aC', 'aS']) g.attributes[a].needsUpdate = true; } };
};
// ---- 바닥 화살표(선택지 경로) ----
const ribbonMat = c => new T.ShaderMaterial({ uniforms: { t: { value: 0 }, c: { value: new T.Color(c) }, a: { value: 1 }, len: { value: 1 } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }', fragmentShader: 'uniform float t, a, len; uniform vec3 c; varying vec2 vUv; void main(){ float s = abs(vUv.x - 0.5) * 2.0; float ch = fract(vUv.y * len * 1.1 + s * 0.45 - t * 1.8); float k = smoothstep(0.42, 0.5, ch) * 0.75 + 0.28; float e = smoothstep(1.0, 0.82, s); float al = a * e * k * smoothstep(0.0, 0.12, vUv.y); gl_FragColor = vec4(mix(c, vec3(1.0), smoothstep(0.75, 0.95, s) * 0.8), al); }', transparent: true, depthWrite: false, side: T.DoubleSide });
function setRibbon(m, pts) {
  const q0 = pts[0], q1 = pts[1], dd = Math.hypot(q1.x - q0.x, q1.z - q0.z) || 1, sk = Math.min(.7, dd * .4) / dd, cu = new T.CatmullRomCurve3(pts.map((p, i) => new T.Vector3(i ? p.x : lerp(q0.x, q1.x, sk), .05, i ? p.z : lerp(q0.z, q1.z, sk))), false, 'centripetal'), n = 26, P = [], U = [], I = [], wd = .2; const len = cu.getLength();
  for (let i = 0; i <= n; i++) { const u = i / n, p = cu.getPointAt(u), t = cu.getTangentAt(u), head = u > .84, w = head ? wd * 2.3 * (1 - u) / .16 : wd * .8, nx = t.z, nz = -t.x, l = Math.hypot(nx, nz) || 1; P.push(p.x - nx / l * w, .05 + p.y * .0, p.z - nz / l * w, p.x + nx / l * w, .05, p.z + nz / l * w); U.push(0, u, 1, u); if (i < n) { const k = i * 2; I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
  m.geometry.setAttribute('position', new T.Float32BufferAttribute(P, 3)); m.geometry.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); m.geometry.setIndex(I); m.material.uniforms.len.value = len;
}
const ringTex = () => { const c = cv(128, 128), x = c.getContext('2d'); x.strokeStyle = '#fff'; x.lineWidth = 9; x.beginPath(); x.arc(64, 64, 50, 0, 7); x.stroke(); x.globalAlpha = .35; x.lineWidth = 16; x.beginPath(); x.arc(64, 64, 42, 0, 7); x.stroke(); return new T.CanvasTexture(c); };

// 우리 선수의 겉모습. 골레이로는 같은 디자인을 어둡게 입는다
FB.usLook = (slot, id) => { const K = id ? FB.KITS[id] : FB.nat ? FB.NATKIT : FB.KITS[FB.save.kit], gk = slot === 'JAY'; return { ...FB.LOOK[slot], body: slot, ...FB.kitLook(K), label: FB.nameOf(slot), ...(gk ? { base: K.kit, kit: FB.mixHex(K.kit, '#000000', .45), dim: .45 } : {}) }; };
FB.createView = canvas => {
  const r = new T.WebGLRenderer({ canvas, antialias: true, stencil: true, powerPreference: 'high-performance' }); r.outputColorSpace = T.SRGBColorSpace; r.autoClear = true;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(54, .46, .1, 260), ps = FB.makeParticles(), rt = ringTex(); scene.add(ps.pts);
  const V = { r, scene, cam, ps, players: [], M: null, stadium: null, t: 0, slow: 1, shake: 0, hide: false, w: 390, h: 844, mode: 'follow', focus: null, replay: null, rec: [] };
  const flat = (c, s = 1, tx = rt) => { const m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: tx, color: c, transparent: true, depthWrite: false, fog: false })); m.rotation.x = -PI / 2; m.scale.setScalar(s); m.position.y = .03; m.renderOrder = 1; m.visible = false; scene.add(m); return m; };
  const ctrlRing = flat('#ffe14a', 1.5), passRing = flat('#4fd8ff', 1.7), foeRing = flat('#ff4d5e', 1.6), rings = Array.from({ length: 8 }, () => { const m = flat('#ffffff'); m.material.blending = T.AdditiveBlending; m.life = 0; return m; });
  const arrow = new T.Mesh(new T.ConeGeometry(.17, .3, 4), new T.MeshBasicMaterial({ color: '#ffe14a', fog: false })); arrow.rotation.x = PI; arrow.visible = false; scene.add(arrow);
  const paths = ['#ff8a2a', '#38c8ff', '#c77dff', '#5fe08a'].map(c => { const m = new T.Mesh(new T.BufferGeometry(), ribbonMat(c)); m.frustumCulled = false; m.visible = false; m.renderOrder = 4; scene.add(m); return m; });
  const reticle = flat('#ff4d5e', .7); reticle.rotation.x = 0;
  const ghosts = Array.from({ length: 10 }, () => { const m = new T.Mesh(new T.BufferGeometry(), new T.ShaderMaterial({ uniforms: { uB: { value: Array.from({ length: 23 }, () => new T.Matrix4()) }, uInfl: { value: 0 }, c: { value: new T.Color() }, a: { value: 0 } }, vertexShader: FLAT + ' gl_Position = projectionMatrix * viewMatrix * p; }', fragmentShader: 'uniform vec3 c; uniform float a; varying float vR; void main(){ float k = a * (0.25 + 0.75 * vR); gl_FragColor = vec4(c * k, k * 0.4); }', transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor })); m.frustumCulled = false; m.visible = false; m.matrixAutoUpdate = false; m.life = 0; scene.add(m); return m; }); let gi = 0;
  // 볼 꼬리
  const TN = 22, tg = new T.BufferGeometry(), tp = new Float32Array(TN * 6), ta = new Float32Array(TN * 2), th = []; tg.setAttribute('position', new T.BufferAttribute(tp, 3)); tg.setAttribute('a', new T.BufferAttribute(ta, 1)); { const I = []; for (let i = 0; i < TN - 1; i++) { const k = i * 2; I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } tg.setIndex(I); }
  const trail = new T.Mesh(tg, new T.ShaderMaterial({ uniforms: { c: { value: new T.Color('#fff') } }, vertexShader: 'attribute float a; varying float v; void main(){ v = a; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }', fragmentShader: 'uniform vec3 c; varying float v; void main(){ gl_FragColor = vec4(mix(c, vec3(1.0), v * 0.5) * v, v * 0.3); }', transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor })); trail.frustumCulled = false; trail.renderOrder = 5; scene.add(trail);
  let ball = null, bshadow = flat('#000018', .55, dotTex()); bshadow.material.opacity = .5;

  V.resize = (w, h) => { V.lite = FB.save.opt.q === 'low' || (V.scale || 1) < .7; V.w = w; V.h = h; const q = FB.save.opt.q, d = Math.min(window.devicePixelRatio || 1, q === 'high' ? 2 : q === 'mid' ? 1.5 : 1) * (V.scale || 1); r.setPixelRatio(d); r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); FB.light.res.set(w * d, h * d); FB.light.out.value = 1.25 * d; ps.m.uniforms.h.value = h * d; };
  V.ring = (x, z, c, s = 3, y = .04, life = .5) => { const m = rings.find(k => k.life <= 0) || rings[0]; m.position.set(x, y, z); m.material.color.set(c); m.life = m.L = life; m.size = s; m.visible = true; };
  V.ghost = (pl, c, life = .32, a = .9) => { const m = ghosts[gi++ % ghosts.length], u = m.material.uniforms; m.geometry = pl.mesh.geometry; pl.root.updateMatrixWorld(); m.matrix.copy(pl.root.matrixWorld); m.matrixWorldNeedsUpdate = true; pl.U.uB.value.forEach((b, i) => u.uB.value[i].copy(b)); u.c.value.set(c); m.life = m.L = life; m.a0 = a; m.visible = true; };
  V.clear = () => { V.players.forEach(p => { scene.remove(p.root, p.sh); p.sh.material.dispose(); p.dispose(); }); V.players = []; if (V.stadium) { scene.remove(V.stadium); V.stadium.dispose(); V.stadium = null; } if (ball) { scene.remove(ball); ball = null; } V.M = null; V.rec = []; V.replay = null; [ctrlRing, passRing, foeRing, arrow, reticle, bshadow, ...paths, ...rings, ...ghosts].forEach(m => { m.visible = false; m.life = 0; }); th.length = 0; };
  V.addPlayer = o => { const p = FB.makePlayer(o); p.sh = new T.Mesh(p.mesh.geometry, shadowMat(p)); p.sh.frustumCulled = false; p.sh.renderOrder = 1; p.root.add(p.sh); scene.add(p.root); V.players.push(p); return p; };
  V.dropPlayer = p => { scene.remove(p.root); p.sh.material.dispose(); p.dispose(); const i = V.players.indexOf(p); if (i >= 0) V.players.splice(i, 1); };
  V.tickGhosts = dt => ghosts.forEach(m => { if (m.life > 0) { m.life -= dt; m.material.uniforms.a.value = Math.max(0, m.life / m.L) * m.a0; m.visible = m.life > 0; } });
  V.look = (side, slot, kits) => { const K = kits[side], base = FB.LOOK[slot]; if (side === 'us') return FB.usLook(slot); const h = K.hairs[FB.SLOTS.indexOf(slot)], body = slot === 'JAY' ? 'JAY' : K.bodies[FB.SLOTS.indexOf(slot)]; return { body, num: K.nums[FB.SLOTS.indexOf(slot)], dye: h, eye: '#6a4a3a', ...(slot === 'JAY' ? {} : FB.kitLook(K)), kit: slot === 'JAY' ? FB.mixHex(K.kit, K.kit > '#888888' ? '#000000' : '#ffffff', .4) : K.kit, trim: K.trim, label: K.names[slot] || '', shoe: '#30323c' }; };
  V.load = (venue, M, kits, mood) => {
    V.clear(); V.stadium = FB.buildStadium(venue, [kits.us.name, kits.op.name], mood); scene.add(V.stadium); V.stadium.apply(scene); V.M = M; V.mode = 'intro'; V.t0 = 0;
    M.P.forEach(p => { p.v = V.addPlayer({ ...V.look(p.side, p.slot, kits), scale: (p.gk ? 1.16 : p.slot === 'JW' ? 1.12 : 1.08) }); }); ball = FB.makeBall(FB.BALLS[FB.save.ball]); ball.scale.setScalar(.92); scene.add(ball); bshadow.visible = true; trail.material.uniforms.c.value.set(FB.BALLS[FB.save.ball].trail); V.ballTrail = FB.BALLS[FB.save.ball].trail;
  };
  V.pick = (sx, sy, z) => { v1.set(sx / V.w * 2 - 1, 1 - sy / V.h * 2, .5).unproject(cam).sub(cam.position); const t = (z - cam.position.z) / v1.z; return t > 0 ? [cam.position.x + v1.x * t, cam.position.y + v1.y * t] : null; }; // 화면의 한 점 → 골문 평면 위의 자리
  V.project = (x, y, z) => { v1.set(x, y, z).project(cam); return { x: (v1.x + 1) / 2 * V.w, y: (1 - v1.y) / 2 * V.h, on: v1.z < 1 && Math.abs(v1.x) < 1.1 && Math.abs(v1.y) < 1.1 }; };

  // ---- 자세 고르기 ----
  function pose(p, dt) {
    const M = V.M, b = M.ball, own = b.owner === p, pl = p.v; let a, k = 1 - Math.exp(-dt * 18);
    if (p.still) { a = FB.MEMKIT.P[p.still]; k = 1 - Math.exp(-V.real * 9); }
    else if (p.act) { a = FB.pose.sample(p.act, clamp(p.at / p.ad, 0, 1), p.flip); k = 1 - Math.exp(-dt * 34); }
    else if (M.phase === 'goal' && p.cel) { a = p.cel === 'plane' ? FB.pose.plane(p.ph) : p.cel === 'dance' ? FB.pose.dance(M.t) : p.cel === 'sad' ? FB.pose.sample('sad', (M.pt % 3) / 3) : FB.pose.sample(p.cel, clamp((p.celT += dt) / FB.ANIMS[p.cel].dur, 0, 1)); }
    else if (own && (!p.gk || p.fly || p.feet)) { const f = M.near(M.outfield(p.side === 'us' ? 'op' : 'us'), p), low = f ? clamp((4 - Math.hypot(f.x - p.x, f.z - p.z)) / 2.4, 0, 1) : 0; p.low = lerp(p.low || 0, low, Math.min(1, dt * 6)); a = FB.pose.dribble(p.ph, clamp(p.spd / 6, 0, 1), M.t, p.seed, p.lean, p.low); }
    else if (own && p.gk) { a = FB.pose.sample('catch', 1); if (p.spd > .4) a = FB.pose.carry(FB.pose.move(p.ph, clamp(p.spd / 6.2, 0, 1), M.t, p.seed, false), a); }
    else { const o = b.owner, near = o && o.side !== p.side && Math.hypot(o.x - p.x, o.z - p.z) < 5; a = near && p.spd < 4.2 || p.gk && Math.abs(b.z) > 6 && b.z * p.dir < 0 && p.spd < 3 ? FB.pose.guard(p.ph, clamp(p.spd / 6, 0, 1), M.t, p.seed) : FB.pose.move(p.ph, clamp(p.spd / 6.2, 0, 1.1), M.t, p.seed, p.back); if (p.lean) a[2] -= p.lean * .22; }
    if (p.cutT > .05) { a[40] -= .1; a[2] += p.lean * .3; }
    pl.apply(a, k);
  }
  // ---- 카메라 ----
  const cp = new T.Vector3(0, 12, 24), ct = new T.Vector3(), gp = new T.Vector3(), gt = new T.Vector3(); let fov = 54, off = 0;
  function aim(dt) {
    const M = V.M, b = M.ball, f = V.focus; let k = 3.4, F = 54, O = 0, m = V.mode; V.mt = (V.mt || 0) + dt;
    if (m === 'intro') { const u = V.mt; gp.set(Math.sin(u * .35) * 17, 3.2 + u * .9, 6 + Math.cos(u * .35) * 13); gt.set(0, 1.6, -4); k = V.mt < .1 ? 99 : 3; F = 58; }
    else if (m === 'choice' && f && f.sit === 'gk') { const p = f.p, s = f.side; gp.set(clamp(p.x + s * 1.5, -W, W), 1.55, p.z + p.dir * (4.3 - V.mt * .05)); gt.set(p.x + s * .1, .62, p.z); k = 7; F = 50; O = .1; } // 볼을 든 골레이로를 앞에서 본다 (뒤는 골망에 가린다)
    else if (m === 'choice' && f && f.sit === 'gk1' && f.foe) { const p = f.p, q = f.foe, a = Math.atan2(p.x - q.x, p.z - q.z), s = f.side; gp.set(q.x - Math.sin(a) * 3 + Math.cos(a) * 1.5 * s, 1.9, q.z - Math.cos(a) * 3 - Math.sin(a) * 1.5 * s); gt.set(lerp(q.x, p.x, .62), .55, lerp(q.z, p.z, .62)); k = 7; F = 48; O = .1; } // 상대 등 너머로 버티고 선 골레이로
    else if (m === 'choice' && f) { // 어깨 너머 대치 구도
      const p = f.p, q = f.foe, a = q ? Math.atan2(q.x - p.x, q.z - p.z) : p.dir > 0 ? 0 : PI, g = f.sit === 'solo' || f.sit === 'box', s = f.side; gp.set(p.x - Math.sin(a) * (3.4 - V.mt * .05) + Math.cos(a) * 2.8 * s, 2.3, p.z - Math.cos(a) * 3.4 - Math.sin(a) * 2.8 * s); const d = q ? clamp(Math.hypot(q.x - p.x, q.z - p.z), 1, 6) : 5; gt.set(p.x + Math.sin(a) * d * .62, g ? 1.1 : .85, p.z + Math.cos(a) * d * .62); k = 6.5; F = 50; O = .17; }
    else if (m === 'duel' && f) { const s = f.side, o = f.foe && Math.hypot(f.foe.x - f.p.x, f.foe.z - f.p.z) < 4.5 ? f.foe : null, p = o ? { x: (f.p.x + o.x) / 2, z: (f.p.z + o.z) / 2, dir: f.p.dir } : f.p; const cx = clamp(p.x + s * 4, -W - .25, W + .25); gp.set(cx, 1.3, p.z - p.dir * Math.max(1.5, 4.3 - Math.abs(cx - p.x))); gt.set(p.x, .8, p.z + p.dir * .55); k = 8; F = 50; O = .09; }
    else if (m === 'flight' && f && f.lob) { const q = f.q, p = f.p, dx = q.x - p.x, dz = q.z - p.z, l = Math.hypot(dx, dz) || 1; gp.set(clamp(q.x + dx / l * 3.6, -W - .3, W + .3), 2.1, clamp(q.z + dz / l * 3.6 - p.dir * 1.6, -L - 1.4, L + 1.4)); gt.set(lerp(b.x, q.x, .6), 1 + b.y * .3, lerp(b.z, q.z, .6)); k = 5; F = 56; }
    else if (m === 'flight' && f) { const q = f.q, s = f.side, d = f.p.dir; gp.set(clamp((b.x + q.x) / 2 + s * 4.6, -W - .3, W + .3), 2 + b.y * .3, lerp(b.z, q.z, .5) - d * 4.4); gt.set(lerp(b.x, q.x, .5), .9 + b.y * .3, lerp(b.z, q.z, .55)); k = 5.5; F = 54; }
    else if (m === 'shot' && b.shot || m === 'shot' && b.dead) { const d = b.shot ? b.shot.by.dir : Math.sign(b.z); gp.set(clamp(b.x * .75, -8, 8), 1.9 + Math.abs(b.y) * .35, b.z - d * 5.2); gt.set(b.x * .55, 1.15, d * (L + 1)); k = 6; F = 56; }
    else if (m === 'goal' && f) { const p = f.p, a = V.mt * .55 + (f.a0 || 0); gp.set(p.x + Math.sin(a) * 4.1, 1.5 + V.mt * .12, p.z + Math.cos(a) * 4.1); gt.set(p.x, 1.05, p.z); k = 4; F = 48; }
    else if (m === 'huddle' && f) { // 하프타임: 말하는 사람을 앞에서 비춘다. p가 없으면 다섯이 모인 자리 전체
      const c = f.c; if (f.p) { const p = f.p, a = p.h + (f.side || 1) * .42, d = (f.d || 1.75) - Math.min(.3, V.mt * .03), y = p.gk ? 1.78 : 1.62; gp.set(p.x + Math.sin(a) * d, y, p.z + Math.cos(a) * d); gt.set(p.x, y - .07, p.z); k = 5; F = 42; O = .13; } else { const a = (f.a || 0) + V.mt * .05; gp.set(c.x + Math.sin(a) * 5.4, 2.1, c.z + Math.cos(a) * 5.4); gt.set(c.x, .95, c.z); k = 3.4; F = 48; O = .12; } }
    else if (m === 'stand') { const u = Math.min(1, V.mt / 4); gp.set(lerp(-4.5, -2, u), 2.2, lerp(3, -1, u)); gt.set(lerp(-13.5, -12.5, u), 1.35, lerp(-9.5, -13.5, u)); k = 4; F = 40; O = .1; } // 관중석을 훑는다
    else if (m === 'final' && f) { const p = f.p; gp.set(p.x + (f.side || 1) * .5, 1.8, p.z - p.dir * 4.6); gt.set(p.x * .42, 1.1, p.dir * L); k = 4.5; F = 47; } // 마지막 슛 · 마지막 수비: 차는 선수 등 뒤에서 골문을 본다
    else if (m === 'opgoal') { gp.set(4, 3, 9); gt.set(b.x, 1, L); k = 3; }
    else { // 따라가기: 공격 방향 앞쪽을 넓게
      const o = b.owner, x = o ? lerp(b.x, o.x, .5) : b.x, dirz = o ? o.dir : 0; const lx = clamp(x * .8, -6.2, 6.2), z = clamp(b.z, -L + 1.5, L - 1); const cz = Math.min(z + 8.1, 20.6); gp.set(lx, 6.9 + (z + 8.1 - cz) * .55, cz); gt.set(lx, .5, z - 2.7 + dirz * .8); k = 4.2; F = 56; O = (V.pad || 0) + (V.pad && o && o.gk && o.side === 'us' ? clamp((o.z - 6) / 8, 0, 1) * .17 : 0); }
    const e = 1 - Math.exp(-dt * k); cp.lerp(gp, e); ct.lerp(gt, e); fov += (F - fov) * e; off += (O - off) * e; cam.position.copy(cp); if (V.shake > 0) { V.shake = Math.max(0, V.shake - dt * 1.7); const s = V.shake * V.shake * .3; cam.position.x += (R() - .5) * s; cam.position.y += (R() - .5) * s; }
    cam.fov = fov; if (Math.abs(off) > .001) cam.setViewOffset(V.w, V.h, 0, off * V.h, V.w, V.h); else if (cam.view) cam.clearViewOffset(); cam.updateProjectionMatrix(); cam.lookAt(ct); cam.updateMatrixWorld();
  }
  V.setMode = (m, f) => { V.mode = m; V.mt = 0; if (f !== undefined) V.focus = f; };
  V.cut = (m, f) => { V.setMode(m, f); V.snap(); };
  V.snap = () => { aim(0.0001); cp.copy(gp); ct.copy(gt); };
  V.showPaths = opts => { paths.forEach((m, i) => { const o = opts && opts[i]; m.visible = !!(o && o.path); if (m.visible) { setRibbon(m, o.path); m.material.uniforms.a.value = 0; m.want = .8; } }); };
  V.hotPath = i => paths.forEach((m, j) => { m.want = i < 0 ? .8 : i === j ? 1 : .12; });

  // ---- 한 프레임 ----
  function ballView(b, dt) {
    ball.visible = true; ball.position.set(b.x, b.y - .02, b.z); const kp = b.owner; if (kp && kp.gk && !kp.fly && !kp.feet && kp.v && !kp.wind) { V.hd = Math.min(1, (V.hd || 0) + dt * 9); kp.v.root.updateMatrixWorld(); kp.v.hands(v1); v2.copy(ball.position); ball.hold(v1); if (V.hd < 1) ball.position.lerpVectors(v2, ball.position.clone(), V.hd); } else V.hd = 0; // 골레이로가 잡은 볼은 두 손 사이에
    const sp = Math.hypot(b.vx, b.vz); v1.set(b.vz, 0, -b.vx); if (sp > .05) { v1.normalize(); ball.ball.rotateOnWorldAxis(v1, (b.spin || sp * 3) * dt * 1.5); } bshadow.position.set(b.x - FB.light.L.x * b.y * .6, .02, b.z - FB.light.L.z * b.y * .6); bshadow.scale.setScalar(.6 + b.y * .1); bshadow.material.opacity = clamp(.55 - b.y * .1, .12, .55);
    const s3 = Math.hypot(b.vx, b.vy || 0, b.vz), on = !b.owner && s3 > 7; th.unshift([b.x, b.y, b.z, on ? clamp((s3 - 6) / 14, .15, 1) : 0]); if (th.length > TN) th.pop(); v2.copy(cam.position);
    for (let i = 0; i < TN; i++) { const h = th[i] || th[th.length - 1], n = th[Math.min(i + 1, th.length - 1)]; v1.set(h[0] - n[0], h[1] - n[1], h[2] - n[2]); v3.set(v2.x - h[0], v2.y - h[1], v2.z - h[2]); v1.cross(v3).normalize().multiplyScalar(.17 * (1 - i / TN)); tp.set([h[0] + v1.x, h[1] + v1.y, h[2] + v1.z, h[0] - v1.x, h[1] - v1.y, h[2] - v1.z], i * 6); ta[i * 2] = ta[i * 2 + 1] = h[3] * (1 - i / TN) * .8; } tg.attributes.position.needsUpdate = tg.attributes.a.needsUpdate = true;
  }
  const FXC = { meteor: ['#ff5a1f', '#ffb52e', '#fff0a0'], phantom: ['#ffe14a', '#fff7c0', '#8ad8ff'], chrono: ['#59d0ff', '#c0f0ff'], arctic: ['#aef0ff', '#ffffff', '#59b8ff'], eagle: ['#b98aff', '#ffd54a'], blaze: ['#ff3d7a', '#ff9a2a', '#fff0a8'], bolt: ['#ffe23a', '#8ac4ff', '#ffffff'], route: ['#7dffce', '#59c8ff', '#ffffff'], cannon: ['#8fe6ff', '#ffffff', '#5b8cff'], wing: ['#ffd75a', '#c08aff', '#ffffff'], bull: ['#ffa63a', '#c9a07a', '#fff0cf'], iron: ['#ff8a2a', '#e6eefb', '#8d9db4'], phoenix: ['#ff5a1f', '#ffb21f', '#fff6bf'], cyclone: ['#ff9fc0', '#ffffff', '#d81e5b'], hana: ['#f07fa8', '#ffd3e2', '#ffffff'], pyre: ['#ff5a1f', '#ffb52a', '#ff9fc0'], thunder: ['#ffe14a', '#ff5a1f', '#ffffff'], time: ['#7de3ff', '#7a7dff', '#ffffff'], zero: ['#b9f4ff', '#ffffff', '#7f95ff'] };
  V.FXC = FXC; V.rv = FB.rvPitch(V);
  function fx(dt) {
    const M = V.M, b = M.ball; rings.forEach(m => { if (m.life > 0) { m.life -= dt; const u = 1 - m.life / m.L; m.scale.setScalar(m.size * (.2 + .8 * Math.sqrt(u))); m.material.opacity = 1 - u; m.visible = m.life > 0; } });
    V.tickGhosts(dt); V.rv.tick(dt, M);
    paths.forEach(m => { if (m.visible) { const u = m.material.uniforms; u.t.value += V.real; u.a.value += (m.want - u.a.value) * Math.min(1, V.real * 9); } });
    for (const p of M.P) {
      const pl = p.v; p.gt = (p.gt || 0) - dt; const fk = p.fxk || 'phantom', c = p.phantom > 0 || p.hana ? FXC[fk][0] : p.bull ? '#ffa63a' : p.trick ? (p.side === 'us' ? FB.SQUAD[p.slot].aura : '#ff6a6a') : p.burst > 0 && p.spd > 5 ? '#ffffff' : null;
      if (c && p.gt <= 0 && !M.choice) { const z = p.phantom > 0 || p.hana || p.bull; p.gt = z ? .045 : .06; V.ghost(pl, c, z ? .4 : .26, p.trick || z ? .75 : .28); }
      if (p.phantom > 0) for (let i = 0; i < 2; i++) ps.add(p.x + (R() - .5) * .7, R() * 1.7, p.z + (R() - .5) * .7, (R() - .5) * 3, R() * 2, (R() - .5) * 3, FXC[fk][R() * 3 | 0], p.fxk ? .2 : .09, .3);
      pl.U.uIce.value += ((p.frozen > 0 ? 1 : 0) - pl.U.uIce.value) * Math.min(1, dt * 10); const gl = p.phantom > 0 ? .5 : p.ultRun ? .6 : p.boost > 2.5 ? .22 : 0; col.set(p.side === 'us' ? FB.SQUAD[p.slot].aura : '#ff5a5a').multiplyScalar(gl); pl.glow.lerp(col, Math.min(1, dt * 8));
      if (p.act === 'slide' && p.at < .45) ps.add(p.x, .1, p.z, (R() - .5) * 2, 1 + R(), (R() - .5) * 2, '#dfe8f0', .16, .4, 3);
      if (p.sprint && p.spd > 5 && R() < .4) ps.add(p.x, .05, p.z, (R() - .5), .6, (R() - .5), '#ffffff', .1, .3, 1);
    }
    if (b.shot && b.shot.super) { const c = FXC[b.shot.kind || 'meteor']; for (let i = 0; i < 9; i++) ps.add(b.x + (R() - .5) * .3, b.y + (R() - .5) * .3, b.z + (R() - .5) * .3, (R() - .5) * 3 - b.vx * .1, (R() - .5) * 3 + 1, (R() - .5) * 3 - b.vz * .1, c[R() * c.length | 0], .34 + R() * .3, .35 + R() * .3, -1); }
    else if (b.shot && b.shot.op && /cyclone|pyre/.test(b.shot.kind)) { const c = FXC[b.shot.kind]; for (let i = 0; i < 6; i++) ps.add(b.x + (R() - .5) * .4, b.y + (R() - .5) * .4, b.z + (R() - .5) * .4, (R() - .5) * 3, (R() - .5) * 3 + .6, (R() - .5) * 3, c[R() * 3 | 0], .22, .4, -1); }
    else if (b.shot && (b.shot.perfect || b.shot.op)) for (let i = 0; i < 2; i++) ps.add(b.x, b.y, b.z, (R() - .5) * 2, (R() - .5) * 2, (R() - .5) * 2, b.shot.op ? '#ff5a5a' : V.ballTrail, .16, .3);
    if (M.chrono > 0 && R() < .5) ps.add((R() - .5) * 20, R() * 4, b.z + (R() - .5) * 20, 0, .3, 0, '#59d0ff', .1, .8);
  }
  function marks() {
    const M = V.M, b = M.ball, c = M.ctrl, dir = M.cfg.mode === 'direct' && !M.cfg.auto, play = M.phase === 'play' || M.phase === 'ready', ch = M.choice;
    ctrlRing.visible = !!(play && c && !V.replay); if (ctrlRing.visible) { ctrlRing.position.set(c.x, .03, c.z); ctrlRing.scale.setScalar(1.45 + Math.sin(V.t * 6) * .06); }
    arrow.visible = ctrlRing.visible && !ch && V.mode === 'follow'; if (arrow.visible) { arrow.position.set(c.x, 2.35 + Math.sin(V.t * 6) * .07, c.z); arrow.rotation.y = V.t * 2; }
    const q = dir && play && !ch ? M.aimReceiver() : null; passRing.visible = !!q; if (q) passRing.position.set(q.x, .03, q.z); foeRing.visible = !!(ch && ch.foe); if (foeRing.visible) foeRing.position.set(ch.foe.x, .03, ch.foe.z);
    reticle.visible = !!V.charge && !!c && b.owner === c; if (reticle.visible) { reticle.position.set(clamp((Math.abs(M.input.x) > .15 ? M.input.x : 0) * 1.25, -1, 1) * (GW - .3), .5 + V.charge * 1.5, c.dir * (L - .06)); reticle.rotation.y = c.dir < 0 ? 0 : PI; reticle.scale.setScalar(.75 + Math.sin(V.t * 14) * .06); reticle.material.color.set(V.charge > .72 && V.charge < .9 ? '#6dff8a' : V.charge >= .9 ? '#ff4d5e' : '#ffffff'); }
  }
  let recT = 0;
  const snapF = M => ({ b: [M.ball.x, M.ball.y, M.ball.z, M.ball.vx, M.ball.vy, M.ball.vz], p: M.P.map(p => ({ c: Float32Array.from(p.v.cur), x: p.x, z: p.z, h: p.h })) });
  V.startReplay = done => { const fr = V.rec.slice(-105); if (fr.length < 25) return done(); V.replay = { fr, i: 0, done, side: R() < .5 ? -1 : 1, d: Math.sign(fr[fr.length - 1].b[2]) || -1 }; th.length = 0; };
  V.stopReplay = () => { const q = V.replay; if (q) { V.replay = null; th.length = 0; q.done(); } };
  function replay(dt) {
    const q = V.replay, n = q.fr.length; q.i += dt * 30 * (q.i > n - 42 && q.i < n - 14 ? .42 : .95); if (q.i >= n - 1) return V.stopReplay();
    const i = q.i | 0, u = q.i - i, A = q.fr[i], B = q.fr[i + 1], mix = (a, b) => a + (b - a) * u; V.M.P.forEach((p, k) => { const a = A.p[k], b = B.p[k], c = p.v.cur; for (let j = 0; j < c.length; j++) c[j] = mix(a.c[j], b.c[j]); p.v.update(mix(a.x, b.x), 0, mix(a.z, b.z), a.h + angDiff(b.h, a.h) * u); });
    const b = { x: mix(A.b[0], B.b[0]), y: mix(A.b[1], B.b[1]), z: mix(A.b[2], B.b[2]), vx: B.b[3], vy: B.b[4], vz: B.b[5] }; ballView(b, dt);
    if (q.i < n - 60) { cp.set(b.x + q.side * 5.5, 1.7, b.z - q.d * 2.6); ct.set(b.x, .9, b.z); fov = 46; } else { cp.set(q.side * 2.9, 1.5, q.d * (L + 3.4)); ct.set(b.x * .8, .9 + b.y * .3, b.z); fov = 50; }
    cam.clearViewOffset(); cam.position.copy(cp); cam.fov = fov; cam.updateProjectionMatrix(); cam.lookAt(ct); cam.updateMatrixWorld(); off = 0;
  }
  V.frame = (dt, sim) => { // dt = 실제 시간, sim = 경기 시간(슬로 모션 반영)
    V.t += dt; V.real = dt; FB.light.t.value = V.t; const M = V.M; if (V.stadium) V.stadium.tick(V.t, dt);
    if (V.custom) { V.custom(dt); ps.tick(dt); return; }
    if (!M) return;
    if (V.replay) { [ctrlRing, passRing, foeRing, arrow, reticle].forEach(m => { m.visible = false; }); replay(dt); ps.tick(dt); r.render(scene, cam); return; }
    const sd = M.choice ? sim * .05 : sim; for (const p of M.P) { pose(p, sd); p.v.update(p.x, 0, p.z, p.h); const cd = Math.hypot(p.x - cam.position.x, p.z - cam.position.z); p.v.root.visible = cam.position.y > 3 || cd > (V.mode === 'huddle' ? .8 : 1.7); p.v.lod(cd); p.v.ol.visible = !V.lite || cd < 7; }
    ballView(M.ball, sd); fx(sd); marks(); ps.tick(M.choice ? dt * .1 : sim); aim(dt);
    if (M.phase === 'play' || M.phase === 'goal' && M.pt < 1) { recT += sd; if (recT > 1 / 30) { recT %= 1 / 30; V.rec.push(snapF(M)); if (V.rec.length > 130) V.rec.shift(); } }
    r.render(scene, cam);
  };
  return V;
};
})();
