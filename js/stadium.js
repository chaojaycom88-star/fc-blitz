// 경기장 6곳: 골목 풋살장 · 시민 체육관 · 돔 아레나 · 월드 스타디움 · 월드컵 예선 경기장(qual) · 월드컵 본선 돔(cup)
//   배경은 Blender 로 렌더링한 실사풍 전경(art/bg/*.webp, 앞 180도 + 뒤 180도 + 바닥)을 단순한 입체 틀에 비춰서 쓴다 → 카메라가 움직이면 원근이 맞게 따라온다
//   골대와 그물 · 전광판 · 조명은 실시간으로 그린다
(() => {
const FB = window.FB, T = THREE, { W, L, GW, GH, canvas: cv } = FB;
const tex = (c, rep) => { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(...rep); } return t; };
const basic = o => new T.MeshBasicMaterial(o);
FB.VENUES = {
  street: { fog: '#cfdbe8', out: '#b0604f', line: '#ffffff', lit: '#fff3e2', shade: '#8b8fc6', rim: '#ffe0bd', L: [-.62, .66, .42], board: ['#ffffff', '#1f4fb4'], avg: ['#a9bdd2', '#8f9aa8'], refl: .05, det: .16, crowd: .3 },
  gym: { fog: '#d9c4ae', out: '#2c67a6', line: '#ffffff', lit: '#fffaf2', shade: '#a49cc0', rim: '#ffe9cf', L: [.25, .88, .4], board: ['#ffffff', '#174a94'], avg: ['#b58f70', '#8c6a50'], refl: .30, det: .10, crowd: .6 },
  arena: { fog: '#0f1330', out: '#1a2150', line: '#e8f2ff', lit: '#f6f4ff', shade: '#7270c4', rim: '#9fb8ff', L: [.3, .86, .42], board: ['#ffffff', '#3a22a8'], avg: ['#0c0f24', '#1c2150'], refl: .5, det: .10, crowd: 1 },
  world: { fog: '#2c2f55', out: '#2d6a34', line: '#ffffff', lit: '#fffdf2', shade: '#7f88bd', rim: '#ffedc4', L: [.3, .88, .38], board: ['#ffffff', '#0e2f66'], avg: ['#34345f', '#4a5560'], refl: 0, det: .30, crowd: 1.25 },
  qual: { fog: '#cfd6de', out: '#a8463c', line: '#f6fbf8', lit: '#fffdf8', shade: '#9aa2c8', rim: '#ffffff', L: [.25, .9, .36], board: ['#ffffff', '#b3202c'], avg: ['#c9cdd4', '#9c8f92'], refl: .22, det: .10, crowd: 1.1 },
  cup: { fog: '#141a3a', out: '#242c58', line: '#ffffff', lit: '#fffaf0', shade: '#6f78c6', rim: '#ffd58a', L: [.3, .88, .38], board: ['#fff2c8', '#0d1f63'], avg: ['#10142c', '#2a3050'], refl: .42, det: .08, crowd: 1.45 }
};
// ---- 배경 그림 불러오기 ----
const imgs = {}, CAP = 2.4; // 전경을 찍은 위치: 가운데 원 위 2.4m
const getImg = n => imgs[n] || (imgs[n] = new Promise(r => { const i = new Image(); i.decoding = 'async'; i.onload = () => (i.decode ? i.decode().catch(() => {}) : Promise.resolve()).then(() => r(i)); i.onerror = () => { delete imgs[n]; r(null); }; i.src = 'art/bg/' + n + '.webp'; }));
FB.loadBg = (v, mood) => Promise.all([...['f', 'b', 't'], ...(mood ? ['e_f', 'e_b', 'n_f', 'n_b', 'm_f', 'm_b'] : [])].map(k => getImg(v + '_' + k)));
const PANO = `uniform sampler2D fT, bT; uniform float uR; vec3 pano(vec3 d){ float la = clamp((atan(d.y, length(d.xz)) + 0.3141593) / 1.3962634, 0.002, 0.998), u = atan(d.x, -d.z) / 3.1415927; return abs(u) <= 0.5 ? texture2D(fT, vec2(clamp(u + 0.5, 0.0006, 0.9994), la)).rgb : texture2D(bT, vec2(clamp((u > 0.0 ? u - 1.0 : u + 1.0) + 0.5, 0.001, 0.999), la)).rgb; }`;
// 둥근 사각형 둘레를 따라 단면(prof: [바깥으로 거리, 높이, 관중석 여부])을 두른 틀
function shell(prof, rad, box) {
  const P = [], S = [], I = [], N = 7, cols = N * 4; for (const [d, y, st, dz] of prof) { const a = box ? d : W + d, b = box ? dz : L + d, r = Math.max(.02, Math.min(rad + (box ? 0 : d), a - .1)); for (let c = 0; c < 4; c++) for (let i = 0; i < N; i++) { const t = (c + i / (N - 1)) * Math.PI / 2, cx = (c === 0 || c === 3 ? 1 : -1) * (a - r), cz = (c < 2 ? 1 : -1) * (b - r); P.push(cx + Math.cos(t) * r, y, cz + Math.sin(t) * r); S.push(st || 0); } }
  for (let j = 0; j < prof.length - 1; j++) for (let i = 0; i < cols; i++) { const a = j * cols + i, b = j * cols + (i + 1) % cols; I.push(a, b, a + cols, b, b + cols, a + cols); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('st', new T.Float32BufferAttribute(S, 1)); g.setIndex(I); return g;
}
const quad = (pts, st = 0) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pts.flat(), 3)); g.setAttribute('st', new T.Float32BufferAttribute(pts.map(() => st), 1)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; };
const FORM = {
  street: () => [shell([[21.4, 0, 0, 27.9], [21.4, 34, 0, 27.9]], .5, true), ...[-1, 1].map(s => quad([[s * (W + 2.6), 0, -15], [s * (W + 2.6), 0, 15], [s * (W + 5), 1.9, 15], [s * (W + 5), 1.9, -15]], 1))],
  gym: () => [shell([[19, 0, 0, 30], [19, 14.6, 0, 30], [14, 15.9, 0, 30], [.2, 16, 0, 30]], .05, true), ...[-1, 1].map(s => quad([[s * (W + 3.3), 0, -22], [s * (W + 3.3), 0, 22], [s * (W + 8.6), 4.2, 22], [s * (W + 8.6), 4.2, -22]], 1))],
  arena: () => [shell([[3.3, 0], [3.3, 1.35], [3.4, 1.9, 1], [13.06, 7.6, 1], [14.3, 7.7], [14.3, 10.4], [15.2, 11.1, 1], [19.8, 13.9, 1], [20.8, 14], [20.8, 25], [-4, 25.2]], 1.5)],
  world: () => [shell([[3.3, 0], [3.3, 1.35], [3.4, 1.9, 1], [13.9, 8.1, 1], [14.8, 8.2], [14.8, 10.9], [16.1, 11.7, 1], [26.9, 19.8, 1], [28.7, 20], [29, 30], [17.9, 27.2]], 1.5)],
  qual: () => [shell([[3.3, 0], [3.3, 1.35], [3.4, 1.9, 1], [13.06, 7.6, 1], [14.3, 7.7], [14.3, 10.4], [15.2, 11.1, 1], [19.8, 13.9, 1], [20.8, 14], [20.8, 19.5], [13, 22.5], [2, 24.6], [-8, 25.4]], 1.5)],
  cup: () => [shell([[3.3, 0], [3.3, 1.35], [3.4, 1.9, 1], [13.9, 8.1, 1], [14.8, 8.2], [14.8, 10.9], [16.1, 11.7, 1], [26.9, 19.8, 1], [28.7, 20], [29, 30], [17.9, 34], [6.9, 36.2], [-8, 36.8]], 1.5)]
};
// 바닥에 얹는 잔무늬 (가까이서 봐도 뭉개지지 않게): 회색 0.5 기준으로 곱한다
function detailTex(id) {
  const n = 256, c = cv(n, n), x = c.getContext('2d'); x.fillStyle = '#808080'; x.fillRect(0, 0, n, n); let s = 9; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  if (id === 'gym') { for (let i = 0; i < 1100; i++) { x.fillStyle = `rgba(${R() < .5 ? '30,30,30' : '230,230,230'},${.05 + R() * .12})`; x.fillRect(R() * n, R() * n, .8 + R(), 14 + R() * 70); } x.fillStyle = 'rgba(0,0,0,.35)'; for (let i = 0; i < 4; i++) x.fillRect(i * 64, 0, 1.4, n); }
  else if (id !== 'world' && id !== 'street') { for (let i = 0; i < 9000; i++) { x.fillStyle = `rgba(${R() < .5 ? '20,20,20' : '240,240,240'},.10)`; x.fillRect(R() * n, R() * n, 1.4, 1.4); } x.strokeStyle = 'rgba(0,0,0,.30)'; x.strokeRect(.5, .5, n - 1, n - 1); }
  else if (id === 'world') { for (let i = 0; i < 9000; i++) { const X = R() * n, Y = R() * n; x.strokeStyle = `rgba(${R() < .52 ? '20,20,20' : '245,245,225'},${.10 + R() * .16})`; x.lineWidth = .8 + R() * .6; x.beginPath(); x.moveTo(X, Y); x.lineTo(X + R() * 5 - 2.5, Y - 4 - R() * 7); x.stroke(); } }
  else for (let i = 0; i < 16000; i++) { const g = R() < .5 ? 10 : 245; x.fillStyle = `rgba(${g},${g},${g},${.06 + R() * .14})`; const w = .7 + R() * 1.7; x.fillRect(R() * n, R() * n, w, w); }
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return t;
}
// ---- 이야기가 있는 경기의 골목 ---- 빈 관중석(e) · 밤(n) · 이웃의 순서표(m: 밝기 = 몇 번째로 오는 사람)를 겹쳐, 사람이 한 명씩 늘고 해가 진다
const PANO2 = PANO.replace('vec3 pano(vec3 d){', 'uniform sampler2D fE, bE, fN, bN, fM, bM; uniform float uC, uN, uX; vec3 pano(vec3 d){').replace(/return abs[\s\S]*$/, `bool f = abs(u) <= 0.5; vec2 q = f ? vec2(clamp(u + 0.5, 0.0006, 0.9994), la) : vec2(clamp((u > 0.0 ? u - 1.0 : u + 1.0) + 0.5, 0.001, 0.999), la);
 float id = f ? texture2D(fM, q).r : texture2D(bM, q).r; bool on = id > 0.002 && id <= uC; vec3 day = on ? (f ? texture2D(fT, q).rgb : texture2D(bT, q).rgb) : (f ? texture2D(fE, q).rgb : texture2D(bE, q).rgb), ngt = f ? texture2D(fN, q).rgb : texture2D(bN, q).rgb; if (on) ngt = day * mix(vec3(0.20, 0.22, 0.36), vec3(0.30, 0.26, 0.24), uX);
 float g = 4.0 * uN * (1.0 - uN); vec3 dusk = day * mix(vec3(1.0), vec3(1.06, 0.66, 0.50), min(1.0, uN * 2.0)); vec3 c = mix(dusk, ngt, smoothstep(0.35, 1.0, uN)); return c * (1.0 + 0.06 * g); }`);
FB.buildStadium = (id, teams, mood) => {
  const V = FB.VENUES[id], g = new T.Group(), trash = [], anim = [], add = (m, p = g) => { p.add(m); trash.push(m); return m; }; let dead = false;
  // ---- 전경 + 바닥 ----
  const px1 = c => { const k = cv(4, 4), q = k.getContext('2d'); q.fillStyle = c; q.fillRect(0, 0, 4, 4); return tex(k); }, uT = { value: 0 }, uJ = { value: 0 }, tx = { fT: { value: px1(V.avg[0]) }, bT: { value: px1(V.avg[0]) }, tT: { value: px1(V.out) } }, rT = { value: px1(V.avg[0]) }, det = detailTex(id);
  const MU = mood ? { fE: { value: px1(V.avg[0]) }, bE: { value: px1(V.avg[0]) }, fN: { value: px1('#0a1230') }, bN: { value: px1('#0a1230') }, fM: { value: px1('#000') }, bM: { value: px1('#000') }, uC: { value: 0 }, uN: { value: 0 }, uX: { value: 1 } } : {}, PA = mood ? PANO2 : PANO; Object.assign(tx, MU);
  const low = FB.save && FB.save.opt.q === 'low', put = (u, im, mip) => { if (dead || !im) return; let src = im; const mx = FB.maxTex || 4096, sc = Math.min(low ? .5 : 1, mx / im.width); if (sc < 1) { src = cv(Math.round(im.width * sc), Math.round(im.height * sc)); src.getContext('2d').drawImage(im, 0, 0, src.width, src.height); } const t = new T.Texture(src); t.colorSpace = T.SRGBColorSpace; t.generateMipmaps = !!mip; t.minFilter = mip ? T.LinearMipmapLinearFilter : T.LinearFilter; t.anisotropy = mip ? 8 : 1; t.needsUpdate = true; u.value.dispose(); u.value = t; };
  g.ready = FB.loadBg(id).then(([f, b, t]) => { put(tx.fT, f); put(tx.bT, b); put(tx.tT, t, true); if (dead || !f || !b) return; const c = cv(512, 128), q = c.getContext('2d'); q.filter = 'blur(2.5px)'; q.drawImage(f, 128, 0, 256, 128); q.drawImage(b, 0, 0, b.width / 2, b.height, 384, 0, 128, 128); q.drawImage(b, b.width / 2, 0, b.width / 2, b.height, 0, 0, 128, 128); rT.value.dispose(); rT.value = tex(c); }); // 바닥 반사용 흐린 전경 (한 바퀴)
  const bgMat = new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { ...tx, t: uT, j: uJ, uF: { value: { arena: 1, world: .7, qual: .5, cup: 1.5 }[id] || 0 } }, vertexShader: 'attribute float st; varying vec3 vP; varying float vS; void main(){ vP = (modelMatrix * vec4(position,1.0)).xyz; vS = st; gl_Position = projectionMatrix * viewMatrix * vec4(vP,1.0); }',
    fragmentShader: `varying vec3 vP; varying float vS; uniform float t, j, uF; ${PA.replace('uniform float uR;', '')}
float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
void main(){ vec3 d = vP - vec3(0.0,${CAP.toFixed(1)},0.0); float s = smoothstep(0.5, 1.0, vS); if (s > 0.0) { float q = vP.x * 1.1 + vP.z * 1.3; d.y += s * (0.012 + 0.075 * j) * sin(t * (3.0 + 5.0 * j) + q * 2.1 + sin(q * 5.0) * 2.0) * smoothstep(0.0, 1.0, abs(sin(q * 3.7 + vP.y * 4.0))); }
 vec3 c = pano(d); if (uF > 0.0 && s > 0.5) { vec2 kk = vec2(vP.x + vP.z * 1.37, vP.y * 1.6) * 1.4, k = floor(kk); float tm = floor(t * 7.0 + h2(k) * 5.0); c += vec3(0.9,0.95,1.0) * exp(-22.0 * dot(fract(kk) - 0.5, fract(kk) - 0.5)) * 1.6 * step(1.0 - 0.0016 * uF * (0.6 + 5.0 * j), h2(k + tm * 0.37)); }
 gl_FragColor = vec4(c, 1.0);
#include <colorspace_fragment>
}` });
  FORM[id]().forEach(q => { const m = add(new T.Mesh(q, bgMat)); m.frustumCulled = false; m.renderOrder = -8; });
  const dome = add(new T.Mesh(new T.SphereGeometry(120, 32, 20), bgMat)); dome.renderOrder = -10; dome.frustumCulled = false; dome.geometry.setAttribute('st', new T.BufferAttribute(new Float32Array(dome.geometry.attributes.position.count), 1));
  const FX = 10.7, FZ = 18.725, flMat = new T.ShaderMaterial({ uniforms: { ...tx, dT: { value: det }, rT, uD: { value: V.det }, uR: { value: V.refl } }, vertexShader: 'varying vec3 vP; void main(){ vP = (modelMatrix * vec4(position,1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP,1.0); }',
    fragmentShader: `varying vec3 vP; uniform sampler2D tT, dT, rT; uniform float uD; ${PA}
void main(){ vec2 a = vP.xz / vec2(${FX},${FZ}); float o = smoothstep(0.985, 1.0, max(abs(a.x), abs(a.y))); vec3 c = texture2D(tT, vec2(a.x, -a.y) * 0.5 + 0.5).rgb; if (o > 0.0) c = mix(c, pano(vP - vec3(0.0,${CAP.toFixed(1)},0.0)), o);
 float near = 1.0 - smoothstep(6.0, 26.0, distance(vP, cameraPosition)); float dt = texture2D(dT, vP.xz * ${id === 'gym' ? '1.35' : /arena|qual|cup/.test(id) ? '1.0' : '.9'}).r - 0.5; c *= 1.0 + dt * 2.0 * uD * near * (1.0 - o * 0.6);
 if (uR > 0.0) { vec3 v = normalize(vP - cameraPosition), r = reflect(v, vec3(0.0,1.0,0.0)); vec3 e = 1.0 / (abs(r) + 1e-4) * vec3(${id === 'gym' ? '19.0,15.0,30.0' : '19.0,20.0,27.0'}) - vP * sign(r) / (abs(r) + 1e-4); float m = min(e.x, min(e.y, e.z)); vec3 h = vP + r * m - vec3(0.0,${CAP.toFixed(1)},0.0); vec3 q = texture2D(rT, vec2(atan(h.x, -h.z) / 6.2831853 + 0.5, clamp((atan(h.y, length(h.xz)) + 0.3141593) / 1.3962634, 0.01, 0.99))).rgb; float f = pow(1.0 - max(dot(-v, vec3(0.0,1.0,0.0)), 0.0), 2.2); c = c * (1.0 - uR * f * 0.55) + q * uR * (0.10 + f); }
${mood ? ` float pl = 0.0; for (int i = 0; i < 4; i++) { vec2 w = vP.xz - vec2(i < 2 ? -8.0 : 8.0, mod(float(i), 2.0) < 0.5 ? -11.0 : 11.0); pl += exp(-dot(w, w) / 95.0); } float ph = (exp(-abs(abs(vP.x) - 13.0) / 7.0) * 1.3 + 0.18) * uC; c *= mix(vec3(1.0), mix(vec3(1.05, 0.70, 0.56), vec3(0.075, 0.095, 0.19) + uX * vec3(0.95, 0.82, 0.62) * pl * 0.62 + (1.0 - uX) * vec3(0.55, 0.66, 0.95) * ph, smoothstep(0.35, 1.0, uN)), min(1.0, uN * 2.0));` : ''} gl_FragColor = vec4(c, 1.0);
#include <colorspace_fragment>
}` });
  const floor = add(new T.Mesh(new T.PlaneGeometry(64, 76), flMat)); floor.rotation.x = -Math.PI / 2; floor.renderOrder = -7;
  // 킥오프 자리: 바닥에 칠한 게임 로고
  const lm = basic({ transparent: true, opacity: 0, depthWrite: false, fog: false }), em = add(new T.Mesh(new T.PlaneGeometry(5.3, 5.3 * 601 / 1080), lm)); em.rotation.x = -Math.PI / 2; em.position.y = .006; em.renderOrder = -6;
  const ads = []; g.plain = () => { em.visible = false; ads.forEach(m => { m.visible = false; }); }; const lg = getImg('../logo').then(im => { if (dead || !im) return; const c = cv(1024, 570); c.getContext('2d').drawImage(im, 0, 0, 1024, 570); const t = tex(c); t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = 8; lm.map = t; lm.opacity = .93; lm.needsUpdate = true; }); g.ready = Promise.all([g.ready, lg]);
  // ---- 광고판 (흐르는 전광판) ----
  const ad = cv(2048, 64), ax = ad.getContext('2d'); const ag = ax.createLinearGradient(0, 0, 0, 64); ag.addColorStop(0, V.board[1]); ag.addColorStop(1, FB.mixHex(V.board[1], '#000000', .38)); ax.fillStyle = ag; ax.fillRect(0, 0, 2048, 64); ax.font = '900 46px Paperlogy'; ax.textBaseline = 'middle'; const words = ['우리동네 파이브', '같이 뛰자, 끝까지', (teams && teams[0]) || '우리동네 파이브', '파이브 분식', (teams && teams[1]) || '도전자', '동네에서 세계로']; let wx = 20; for (let i = 0; wx < 2000; i++) { ax.fillStyle = i % 3 === 1 ? '#ffd54a' : V.board[0]; const w = words[i % 6]; ax.fillText(w, wx, 35); wx += ax.measureText(w).width + 34; ax.fillStyle = 'rgba(255,255,255,.55)'; ax.beginPath(); ax.arc(wx + 14, 32, 9, 0, 7); ax.fill(); wx += 62; }
  const adT = tex(ad, [1, 1]); anim.push(t => { adT.offset.x = t * .02; });
  const board = (w, px, pz, ry) => { const m = add(new T.Mesh(new T.PlaneGeometry(w, .95), basic({ map: adT, fog: false }))); ads.push(m); m.position.set(px, .5, pz); m.rotation.y = ry; const uv = m.geometry.attributes.uv; for (let i = 0; i < 4; i++) uv.setX(i, uv.getX(i) * w / 26); const t = add(new T.Mesh(new T.BoxGeometry(w, .1, .22), basic({ color: /arena|cup/.test(id) ? '#3a3f66' : '#c9ced6' }))); t.position.set(px, 1.02, pz); t.rotation.y = ry; ads.push(t); };
  board(36.5, -W - .55, 0, Math.PI / 2); board(36.5, W + .55, 0, -Math.PI / 2); for (const s of [-1, 1]) for (const k of [-1, 1]) board(W - GW + .3, k * (W + GW + .5) / 2, s * (L + .5), s < 0 ? 0 : Math.PI);
  // ---- 골대 ----
  const nc = cv(64, 64), nx = nc.getContext('2d'); nx.strokeStyle = '#fff'; nx.lineWidth = 5; nx.strokeRect(0, 0, 64, 64); const post = basic({ color: '#ffffff' }), red = basic({ color: '#e8384f' }), nets = [];
  for (const s of [-1, 1]) {
    const G = new T.Group(); G.position.z = s * L; g.add(G); const bar = (a, b, r = .065, mt = post) => { const d = new T.Vector3().subVectors(b, a), m = add(new T.Mesh(new T.CylinderGeometry(r, r, d.length(), 10), mt), G); m.position.addVectors(a, b).multiplyScalar(.5); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()); return m; }, v = (a, b, d) => new T.Vector3(a, b, d);
    for (const k of [-1, 1]) { for (let i = 0; i < 6; i++) bar(v(k * GW, GH * i / 6, 0), v(k * GW, GH * (i + 1) / 6, 0), .07, i % 2 ? red : post); bar(v(k * GW, GH, 0), v(k * GW, GH * .92, s * .6), .035); bar(v(k * GW, GH * .92, s * .6), v(k * GW, 0, s * 1.35), .035); } for (let i = 0; i < 10; i++) bar(v(-GW + 2 * GW * i / 10, GH, 0), v(-GW + 2 * GW * (i + 1) / 10, GH, 0), .07, i % 2 ? red : post);
    // 그물: 골이 들어가면 출렁
    const NX = 18, NY = 12, ng = new T.PlaneGeometry(2 * GW, 1, NX, NY), np = ng.attributes.position, base = []; const prof = u => (u < .28 ? [GH, u / .28 * .6] : [GH * .92 * (1 - (u - .28) / .72), .6 + (u - .28) / .72 * .75]);
    for (let i = 0; i < np.count; i++) { const [yy, zz] = prof(1 - (np.getY(i) + .5)); base.push([np.getX(i), yy, zz * s]); np.setXYZ(i, ...base[i]); } const nt = tex(nc, [22, 14]); const m = add(new T.Mesh(ng, basic({ map: nt, transparent: true, opacity: .62, side: T.DoubleSide, depthWrite: false, alphaTest: .05 })), G); m.renderOrder = 3;
    for (const k of [-1, 1]) { const sg2 = new T.BufferGeometry().setFromPoints([v(k * GW, GH, 0), v(k * GW, 0, 0), v(k * GW, GH * .92, s * .6), v(k * GW, 0, s * 1.35)]); sg2.setIndex([0, 1, 2, 1, 3, 2]); sg2.setAttribute('uv', new T.BufferAttribute(new Float32Array([0, 1, 0, 0, .13, .93, .3, 0]), 2)); add(new T.Mesh(sg2, m.material), G); }
    const N = { s, hit: null }; nets.push(N); anim.push((t, dt) => { if (!N.hit) return; N.hit.t += dt; const h = N.hit; for (let i = 0; i < np.count; i++) { const [bx, by, bz] = base[i], d = Math.hypot(bx - h.x, by - h.y), a = Math.exp(-d * d * .9) * Math.exp(-h.t * 2.2) * Math.cos(h.t * 13 - d * 2) * .75; np.setXYZ(i, bx, by + a * .15, bz + s * a); } np.needsUpdate = true; if (h.t > 2.5) N.hit = null; });
  }
  // ---- 장소별 소품 ----
  if (id === 'street') { // 골목 풋살장의 초록 철망
    const fc = cv(64, 64), fx = fc.getContext('2d'); fx.strokeStyle = 'rgba(214,232,222,.9)'; fx.lineWidth = 2.6; fx.beginPath(); fx.moveTo(0, 32); fx.lineTo(32, 0); fx.lineTo(64, 32); fx.lineTo(32, 64); fx.closePath(); fx.stroke(); const pm = basic({ color: '#2f6b52' });
    const fence = (w, px, pz, ry) => { const m = add(new T.Mesh(new T.PlaneGeometry(w, 3.4), basic({ map: tex(fc, [w * 2.4, 8.2]), transparent: true, opacity: .42, side: T.DoubleSide, depthWrite: false, fog: false }))); m.position.set(px, 2.75, pz); m.rotation.y = ry; m.renderOrder = 2; for (let i = 0; i <= Math.round(w / 6); i++) { const p = add(new T.Mesh(new T.CylinderGeometry(.045, .045, 4.5, 8), pm)); const q = -w / 2 + i * w / Math.round(w / 6); p.position.set(px + (ry ? 0 : q), 2.25, pz + (ry ? q : 0)); } for (const y of [4.45, 1.1]) { const b = add(new T.Mesh(new T.CylinderGeometry(.035, .035, w, 8), pm)); b.position.set(px, y, pz); if (ry) b.rotation.x = Math.PI / 2; else b.rotation.z = Math.PI / 2; } };
    fence(37, -W - .85, 0, Math.PI / 2); fence(37, W + .85, 0, Math.PI / 2); fence(21.7, 0, -L - 1.75, 0);
  } else {
    if (id !== 'gym' && id !== 'qual') { // 흔들리는 조명 빛기둥
      const lc = cv(64, 256), lx = lc.getContext('2d'), lg = lx.createLinearGradient(0, 0, 0, 256); lg.addColorStop(0, 'rgba(255,255,255,.5)'); lg.addColorStop(1, 'rgba(255,255,255,0)'); lx.filter = 'blur(5px)'; lx.fillStyle = lg; lx.beginPath(); lx.moveTo(28, 4); lx.lineTo(36, 4); lx.lineTo(56, 256); lx.lineTo(8, 256); lx.fill(); const lt = tex(lc);
      for (const sx2 of [-1, 1]) for (const zz of [-22, -8, 6]) { const b2 = add(new T.Mesh(new T.PlaneGeometry(9, 24), basic({ map: lt, transparent: true, opacity: id === 'world' ? .08 : .16, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, fog: false }))); b2.position.set(sx2 * 12, 7, zz); b2.renderOrder = -5; const f0 = Math.random() * 6; anim.push(t => { b2.rotation.z = sx2 * -.3 + Math.sin(t * .4 + f0) * .16; }); }
    }
    // 매달린 전광판
    const sc = cv(512, 256), se = sc.getContext('2d'), stx = tex(sc); g.score = (a, b, n0, n1) => { const bg = se.createLinearGradient(0, 0, 0, 256); bg.addColorStop(0, '#101528'); bg.addColorStop(1, '#05070f'); se.fillStyle = bg; se.fillRect(0, 0, 512, 256); se.fillStyle = V.board[1]; se.fillRect(0, 0, 512, 12); se.fillRect(0, 244, 512, 12); se.fillStyle = '#fff'; se.textAlign = 'center'; se.font = '900 38px Paperlogy'; se.fillText(n0, 128, 66, 210); se.fillText(n1, 384, 66, 210); se.fillStyle = '#ffd54a'; se.font = '900 140px Paperlogy'; se.fillText(`${a} : ${b}`, 256, 206); stx.needsUpdate = true; }; g.score(0, 0, (teams && teams[0]) || '', (teams && teams[1]) || ''); const dk = basic({ color: '#141823', fog: false }), fr = basic({ map: stx, fog: false }), cube = add(new T.Mesh(new T.BoxGeometry(8, 4, 3.4), [dk, dk, dk, dk, fr, fr])); cube.position.set(0, id === 'gym' || id === 'qual' ? 10.4 : 13.2, id === 'gym' || id === 'qual' ? -26.5 : -24); for (const k of [-3, 3]) { const w = add(new T.Mesh(new T.CylinderGeometry(.03, .03, 9, 5), dk)); w.position.set(k, cube.position.y + 6.4, cube.position.z); }
  }
  if (mood) { // 관중 수(0~168) · 어두운 정도(0 낮 ~ 1 밤) · 조명(1 켜짐, 0 꺼짐)
    const N = FB.PEOPLE.length, S = g.mood = { n: 0, night: 0, lamp: 1, cut: 0 }; let n = 0, k = 0, x = 1, ph = 0; const near = t => { t.minFilter = t.magFilter = T.NearestFilter; t.generateMipmaps = false; t.colorSpace = T.NoColorSpace; t.needsUpdate = true; };
    g.ready = Promise.all([g.ready, ...['e_f', 'e_b', 'n_f', 'n_b', 'm_f', 'm_b'].map((q, i) => getImg(id + '_' + q).then(im => { if (dead || !im) return; const u = MU[['fE', 'bE', 'fN', 'bN', 'fM', 'bM'][i]]; if (i > 3) { const t = new T.Texture(im); near(t); u.value.dispose(); u.value = t; } else put(u, im); }))]);
    const P = new Float32Array(N * 3), A = new Float32Array(N), pg = new T.BufferGeometry(); FB.PEOPLE.forEach((q, i) => P.set([q[0], q[2] + (Math.abs(q[1]) > L + 2 ? 1.25 : .75), q[1]], i * 3)); pg.setAttribute('position', new T.BufferAttribute(P, 3)); pg.setAttribute('a', new T.BufferAttribute(A, 1));
    const pm = new T.ShaderMaterial({ uniforms: { t: uT, h: { value: 900 } }, vertexShader: 'attribute float a; uniform float t, h; varying float v; void main(){ vec3 p = position; float q = p.x * 7.3 + p.z * 3.1; p.y += sin(t * 2.2 + q) * 0.06; p.x += sin(t * 1.7 + q * 2.0) * 0.08; vec4 e = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * e; v = a; gl_PointSize = a > 0.01 ? (0.95 + 0.15 * sin(t * 5.0 + q)) * h / max(1.0, -e.z) : 0.0; }', fragmentShader: 'varying float v; void main(){ vec2 d = gl_PointCoord - 0.5; float r = length(d) * 2.0, k = exp(-r * r * 22.0) * 1.5 + exp(-r * 4.2) * 0.42 * smoothstep(1.0, 0.6, r); gl_FragColor = vec4(vec3(0.86, 0.93, 1.0) * k * v, 1.0); }', transparent: true, depthWrite: false, blending: T.AdditiveBlending });
    const dim = [lm, ...new Set(ads.map(m => m.material))].map(m => ({ m, c: m.color.clone() })), pts = add(new T.Points(pg, pm)); pts.frustumCulled = false; pts.renderOrder = -4; const Lt = FB.light, c0 = new T.Color(), day = [V.lit, V.shade, V.rim], dusk = ['#ffc592', '#7a5f9c', '#ffb27a'], nite = ['#ffe9c8', '#4a4c8c', '#ffd9a0'], off = ['#8fa3dc', '#262c5c', '#cfe0ff'], mix = (o, a, b, u) => o.set(a).lerp(c0.set(b), u);
    anim.push((t, dt) => {
      const e = 1 - Math.exp(-dt * 2.4); n += (S.n - n) * (1 - Math.exp(-dt * 5)); k += (S.night - k) * (1 - Math.exp(-dt * (S.fast ? 5 : .5))); x += (S.lamp - x) * (1 - Math.exp(-dt * 16)); const flick = S.flick > 0 ? ((S.flick -= dt), Math.sin(t * 47) > 0 ? 1 : .15) : 1; ph += (S.cut - ph) * e;
      MU.uC.value = (Math.floor(n + .5) + .5) / 255; MU.uN.value = k; MU.uX.value = x * flick; for (let i = 0; i < N; i++) { const w = i < n && ph * 1.25 > ((i * 37) % 100) / 100 ? 1 : 0; A[i] += (w - A[i]) * Math.min(1, dt * 7); } pg.attributes.a.needsUpdate = true;
      const u = Math.min(1, k * 2), w = Math.max(0, k * 2 - 1), z = MU.uX.value, br = 1 - w * (1 - (.2 + z * .62)); dim.forEach(q => q.m.color.copy(q.c).multiplyScalar(br)); [Lt.lit, Lt.shade, Lt.rim].forEach((o, i) => { mix(o, day[i], dusk[i], u); o.lerp(c0.set(off[i]).lerp(new T.Color(nite[i]), z), w); });
    });
  }
  g.net = (z, px, py) => { const n = nets.find(k => k.s === Math.sign(z)); n.hit = { x: px, y: py, t: 0 }; };
  g.cheer = v => { uJ.value = v; }; let ch = 0; g.tick = (t, dt) => { uT.value = t; anim.forEach(f => f(t, dt)); ch = uJ.value; uJ.value = Math.max(.12 * V.crowd, ch - dt * .22); };
  g.apply = scene => { scene.fog = new T.Fog(V.fog, 34, 120); const Lt = FB.light; Lt.L.set(...V.L).normalize(); Lt.lit.set(V.lit); Lt.shade.set(V.shade); Lt.rim.set(V.rim); };
  g.dispose = () => { dead = true; for (const k in tx) tx[k].value.dispose && tx[k].value.dispose(); rT.value.dispose(); det.dispose(); trash.forEach(m => { m.geometry.dispose(); [].concat(m.material).forEach(mm => { if (mm.map) mm.map.dispose(); mm.dispose(); }); }); };
  return g;
};
})();
