// 선수 3D 캐릭터: 애니메이션풍 모델(body-data.js)에 유니폼·머리·얼굴을 입히고, 뼈 13개 + 보조 뼈 10개로 움직인다. 동작 모음과 볼도 여기
//   발바닥 y=0, 얼굴 +Z, 왼팔 +X. 셰이더는 2단 음영 + 외곽선 (셀 셰이딩)
(() => {
const FB = window.FB, T = THREE, { clamp, lerp, smooth } = FB;
const cv = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
FB.canvas = cv;

// ---- 뼈대 ----
const B = { hips: 0, chest: 1, head: 2, aL: 3, fL: 4, aR: 5, fR: 6, tL: 7, sL: 8, oL: 9, tR: 10, sR: 11, oR: 12 };
const PARENT = [-1, 0, 1, 1, 3, 1, 5, 0, 7, 8, 0, 10, 11];
const NB = 13, PN = NB * 3 + 4, HIP = 1; // 자세 = 관절 각도 39개 + 엉덩이 이동 3개 + 몸 전체 회전
// ---- 모델 풀기 ----
const D = FB.BODY, J = D.J, bin = (() => { const s = atob(D.bin), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a.buffer; })();
D.bin = null;
const V = a => new T.Vector3(...a), flipX = a => [-a[0], a[1], a[2]];
const DROP = 1.475, dropM = s => { const sh = V(s > 0 ? J.aL : flipX(J.aL)); return new T.Matrix4().makeTranslation(sh.x, sh.y, sh.z).multiply(new T.Matrix4().makeRotationZ(-DROP * s)).multiply(new T.Matrix4().makeTranslation(-sh.x, -sh.y, -sh.z)); }; // T자로 벌린 팔을 내린 자세로
const DL = dropM(1), DR = dropM(-1), REST = (() => { const r = [[0, J.tL[1], 0], [0, 1.1, 0], [0, 1.4, 0], J.aL, V(J.fL).applyMatrix4(DL).toArray(), flipX(J.aL), 0, J.tL, J.sL, J.oL, 0, 0, 0]; r[6] = flipX(r[4]); r[10] = flipX(J.tL); r[11] = flipX(J.sL); r[12] = flipX(J.oL); return r.map(V); })();
const OFF = REST.map((v, i) => (PARENT[i] < 0 ? v.clone() : v.clone().sub(REST[PARENT[i]])));
const inv = (v, d) => { const m = new T.Matrix4().makeTranslation(-v.x, -v.y, -v.z); return d ? m.multiply(d) : m; };
const HELP = [[0, 1], [1, 2], [1, 3], [3, 4], [1, 5], [5, 6], [0, 7], [7, 8], [0, 10], [10, 11]]; // 보조 뼈: [부모, 절반만 따라 도는 뼈]
const INV = REST.map((v, i) => inv(v, i === 3 || i === 4 ? DL : i === 5 || i === 6 ? DR : null)).concat(HELP.map(([, c]) => inv(REST[c], c === 4 ? DL : c === 6 ? DR : null)));
const QD = { 3: new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), -DROP), 5: new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), DROP) };
FB.REST = REST;

const KIND = { skin: 1, hand: 1, palm: 1, face: 3, hair: 2, helm: 4, gog: 4, white: 5, iris: 5, hi: 5, line: 5, lash: 5, brow: 5, mouth: 1 };
const geoCache = {};
// 옷깃: 목둘레를 감싸는 띠 (모델의 목과 상의 사이 이음매를 덮음)
const COLLAR = (() => { const n = 28, P = [], N = [], U = [], I = []; const R3 = [[1.42, -.022, .96], [1.36, -.006, .8], [1.06, .012, .52], [.93, .03, .12], [.86, .03, .04], [.7, .004, .04], [.55, -.05, .04]];
  for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), y = 1.386 - .026 * Math.max(0, c) ** 2 - .012 * Math.max(0, -c) ** 2; R3.forEach(([r, dy, v], j) => { const f = j < 2 ? .74 + .26 * Math.abs(s) : 1; P.push(s * .06 * r * f, y + dy * (j < 2 ? 1 + .6 * Math.abs(s) : 1), -.004 + c * (c > 0 ? .056 : .05) * r * f); const m = Math.hypot(s, .7, c); N.push(s / m, (j < 2 ? .7 : .25) / m, c / m); U.push((964 + 56 * (i / n)) / 1024, 1 - (514 + 60 * v) / 1024); }); }
  for (let i = 0; i < n; i++) for (let j = 0; j < 6; j++) { const a = i * 7 + j; I.push(a, a + 7, a + 1, a + 1, a + 7, a + 8); } return { P, N, U, I, n: P.length / 3, bone: 1, k: 0, ol: .8 }; })();
// 골레이로 헤드기어: 도톰한 쿠션 조각, 구멍 난 귀 보호대, 턱끈 (원화의 스크럼캡). 쿠션 사이 홈까지의 거리로 두께와 그림을 함께 만든다
const DEG = Math.PI / 180, GEAR = {
  d(a, y) { // a = 정면에서 돌아간 각도(0~180), y = 높이 → 가장 가까운 홈까지 거리(m)
    const w = .096 * Math.sqrt(Math.max(.05, 1 - (Math.max(0, y - 1.53) / .116) ** 2)); let d = 9; const V = (t, y0, y1) => { if (y > y0 && y < y1) d = Math.min(d, Math.abs(a - t) * DEG * w); }, H = (h, a0, a1) => { if (a >= a0 && a <= a1) d = Math.min(d, Math.abs(y - h)); };
    H(1.578, 0, 180); H(1.618, 0, 180); for (const t of [24, 66, 104, 142, 180]) V(t, 1.578, 1.618); for (const t of [0, 45, 90, 135, 180]) V(t, 1.618, 1.7); for (const t of [0, 34]) V(t, 1.5, 1.578);
    const e = Math.max(Math.abs(a - 94) * DEG * .092 / .034, Math.abs(y - 1.499) / .046, (Math.abs(a - 94) * DEG * .092 / .034 + Math.abs(y - 1.499) / .046) * .72); d = Math.min(d, Math.abs(e - 1) * .036); // 귀 보호대 (팔각형)
    if (e > 1) { V(66, 1.4, 1.578); V(124, 1.4, 1.578); V(152, 1.4, 1.578); V(180, 1.4, 1.578); H(1.515, 124, 180); } return d; },
  hole(a, y) { const x = (a - 94) * DEG * .092; for (const [u, v] of [[0, .017], [0, -.017], [.013, 0], [-.013, 0]]) if (Math.abs(x - u) / .0065 + Math.abs(y - 1.499 - v) / .0105 < 1) return true; return false; },
  edge(a) { const s = (v, p, q) => { const t = clamp((v - p) / (q - p), 0, 1); return t * t * (3 - 2 * t); }; return 1.541 - .112 * s(a, 46, 60) + .03 * s(a, 118, 150); }
};
const surface = (cols, rows, at, o) => { // 격자 → 조각 (법선은 이웃 면으로 계산, 좌우 이음매는 이어 붙임)
  const P = [], U = [], I = [], w = rows + 1; for (let i = 0; i <= cols; i++) for (let j = 0; j <= rows; j++) { const q = at(i / cols, j / rows, j); P.push(q[0], q[1], q[2]); U.push(q[3] / 1024, 1 - q[4] / 1024); }
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { const a = i * w + j; I.push(a, a + 1, a + w, a + 1, a + w + 1, a + w); }
  const N = new Float32Array(P.length); for (let k = 0; k < I.length; k += 3) { const [a, b, c] = [I[k] * 3, I[k + 1] * 3, I[k + 2] * 3], u = [P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]], v = [P[c] - P[a], P[c + 1] - P[a + 1], P[c + 2] - P[a + 2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; for (const q of [a, b, c]) for (let e = 0; e < 3; e++) N[q + e] += n[e]; }
  if (o.wrap) for (let j = 0; j <= rows; j++) for (let e = 0; e < 3; e++) { const a = j * 3 + e, b = (cols * w + j) * 3 + e; N[a] = N[b] = N[a] + N[b]; }
  for (let i = 0; i < N.length; i += 3) { const m = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1; N[i] /= m; N[i + 1] /= m; N[i + 2] /= m; } return { P, N, U, I, n: P.length / 3, ...o };
};
const HELM = [surface(120, 40, (s, t, j) => {
  const th = (s * 360 - 180) * DEG, a = Math.abs(s * 360 - 180), ye = GEAR.edge(a), yc = 1.53, up = Math.max(yc, ye), last = j === 40; if (j === 40) t = 39 / 40; t = Math.min(1, t * 40 / 39);
  let y, k; if (t < .62) { const al = t / .62 * Math.acos((up - yc) / .116); y = yc + .116 * Math.cos(al); k = Math.sin(al); } else { y = lerp(up, ye, (t - .62) / .38); k = y >= yc ? Math.sin(Math.acos((y - yc) / .116)) : 1 - .22 * ((yc - y) / .116) ** 2; }
  const d = GEAR.d(a, y), q = clamp(d / .011, 0, 1), h = last ? -.012 : .0095 * (1 - (1 - q) ** 2) - (GEAR.hole(a, y) ? .004 : 0) - (t > .985 ? .003 : 0), c = Math.cos(th);
  return [Math.sin(th) * (.0945 * k + h * (.3 + .7 * k)), y + h * .9 * Math.max(0, (y - yc) / .116), -.004 + c * ((c > 0 ? .099 : .106) * k + h * (.3 + .7 * k)), 768 + a / 180 * 256, 704 + (1.66 - y) / .25 * 256];
}, { bone: 2, k: 4, ol: .9, wrap: 1 }), surface(24, 2, (s, t) => { const x = s * 2 - 1, q = 1 - x * x, u = t - .5; return [x * (.081 - .012 * q) + Math.sign(x) * u * .004, 1.462 - .058 * Math.pow(q, .62) - u * .017 * (1 - .75 * q), .022 + .05 * q + u * .02 * q, 928, 544]; }, { bone: 2, k: 0, ol: .8 })];
const drawGear = (x, X, Y, kit, Z) => { // 헤드기어 그림 (홈 · 구멍 · 테두리 · 윤기)
  const S = 256 * Z, c = cv(S, S), g = c.getContext('2d'), im = g.createImageData(S, S), rgb = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; }, mx = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t), K = rgb(kit), base = mx(K, [255, 255, 255], .1), sh = mx(K, [0, 0, 0], .3), ink = mx(K, [4, 6, 20], .82), hi = mx(K, [255, 255, 255], .42);
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const a = (i + .5) / S * 180, y = 1.66 - (j + .5) / S * .25, d = GEAR.d(a, y), e = y - GEAR.edge(a); let q = base; if (d < .0021 || e < .0035 || GEAR.hole(a, y)) q = ink; else if (d < .0045 || e < .0055) q = sh; else if (d < .0066 && GEAR.d(a, y + .002) < d) q = hi; const o = (j * S + i) * 4; im.data[o] = q[0]; im.data[o + 1] = q[1]; im.data[o + 2] = q[2]; im.data[o + 3] = 255; }
  g.putImageData(im, 0, 0); x.drawImage(c, X, Y, 256, 256);
};
// 가는 금속테 안경
const specs = (r0, rx, ry, e, uv, yc) => {
  const U = uv, tube = (pts, r0, loop) => { const n = pts.length, m = 6, P = [], N = [], I = [], UV = []; for (let i = 0; i < n; i++) { const a = pts[loop ? (i + n - 1) % n : Math.max(0, i - 1)], b = pts[loop ? (i + 1) % n : Math.min(n - 1, i + 1)], t = V([b[0] - a[0], b[1] - a[1], b[2] - a[2]]).normalize(), s = new T.Vector3(.13, .3, 1).cross(t).normalize(), u = t.clone().cross(s); for (let j = 0; j < m; j++) { const q = j / m * 6.2832, d = s.clone().multiplyScalar(Math.cos(q)).addScaledVector(u, Math.sin(q)); P.push(pts[i][0] + d.x * r0, pts[i][1] + d.y * r0, pts[i][2] + d.z * r0); N.push(d.x, d.y, d.z); UV.push(...U); } }
    for (let i = 0; i < (loop ? n : n - 1); i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + (j + 1) % m, c = (i + 1) % n * m + j, d = (i + 1) % n * m + (j + 1) % m; I.push(a, b, c, b, d, c); } return { P, N, U: UV, I, n: P.length / 3, bone: 2, k: 4, ol: .25 }; };
  const zf = x => .1005 - 5.2 * Math.max(0, Math.abs(x) - .008) ** 2, out = []; for (const s of [-1, 1]) { const rim = []; for (let i = 0; i < 28; i++) { const a = i / 28 * 6.2832, c = Math.cos(a), q = Math.sin(a), x = s * .0312 + Math.sign(c) * Math.abs(c) ** e * rx; rim.push([x, yc + Math.sign(q) * Math.abs(q) ** e * ry, zf(x)]); } out.push(tube(rim, r0, 1), tube([[s * .0548, 1.500, zf(.0548)], [s * .068, 1.501, .070], [s * .0765, 1.501, .045], [s * .080, 1.5, .012], [s * .081, 1.494, -.004]], r0)); }
  out.push(tube([[-.0078, 1.498, zf(.0078)], [-.003, 1.5005, .1045], [.003, 1.5005, .1045], [.0078, 1.498, zf(.0078)]], r0)); return out;
};
// 스포츠 고글: 눈을 하나씩 감싸며 바깥쪽으로 치켜 올라간 광택 있는 검은 테 + 비치는 주황 렌즈
const GOGGLE = (() => {
  const IN = [[.0090, 1.4985], [.0200, 1.5080], [.0350, 1.5138], [.0500, 1.5140], [.0640, 1.5105], [.0618, 1.5005], [.0535, 1.4895], [.0410, 1.4815], [.0240, 1.4788], [.0145, 1.4850]], OUT = [[.0035, 1.4995], [.0175, 1.5126], [.0350, 1.5186], [.0510, 1.5190], [.0725, 1.5140], [.0690, 1.4985], [.0585, 1.4845], [.0425, 1.4753], [.0215, 1.4724], [.0095, 1.4830]];
  const zf = x => .1065 - 6.4 * x * x - 420 * x ** 4, uv = [992 / 1024, 1 - 608 / 1024], curve = (Q, m) => { const n = Q.length, o = []; for (let i = 0; i < n; i++) for (let e = 0; e < m; e++) { const [a, b, c, d] = [Q[(i + n - 1) % n], Q[i], Q[(i + 1) % n], Q[(i + 2) % n]], t = e / m; o.push([0, 1].map(k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3))); } return o; };
  // 고리·띠를 잇는 면 (법선은 이웃 면으로 계산)
  const skin = (R, loop, k, ol, flip) => { const n = R.length, m = R[0].length, P = R.flat(2), I = []; for (let i = 0; i < (loop ? n : n - 1); i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j, c = (i + 1) % n * m + j; I.push(...(flip ? [a, a + 1, c, a + 1, c + 1, c] : [a, c, a + 1, a + 1, c, c + 1])); }
    const N = new Float32Array(P.length), A = new T.Vector3(), B = new T.Vector3(); for (let q = 0; q < I.length; q += 3) { const [x, y, z] = [I[q] * 3, I[q + 1] * 3, I[q + 2] * 3]; A.set(P[y] - P[x], P[y + 1] - P[x + 1], P[y + 2] - P[x + 2]); B.set(P[z] - P[x], P[z + 1] - P[x + 1], P[z + 2] - P[x + 2]); A.cross(B); for (const v of [x, y, z]) { N[v] += A.x; N[v + 1] += A.y; N[v + 2] += A.z; } }
    for (let i = 0; i < N.length; i += 3) { const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1; N[i] /= l; N[i + 1] /= l; N[i + 2] /= l; } const n1 = P.length / 3; return { P, N: [...N], U: Array.from({ length: n1 }, () => uv).flat(), I, n: n1, bone: 2, k, ol }; };
  const tube = (C, flat) => C.map(([x, y, z, r], i) => { const a = C[Math.max(0, i - 1)], b = C[Math.min(C.length - 1, i + 1)], t = V([b[0] - a[0], b[1] - a[1], b[2] - a[2]]).normalize(), s = new T.Vector3(0, 1, 0).cross(t).normalize(), u = t.clone().cross(s); return Array.from({ length: 9 }, (_, j) => { const q = j / 8 * 6.2832, c = Math.cos(q) * r * flat, e = Math.sin(q) * r; return [x + s.x * c + u.x * e, y + s.y * c + u.y * e, z + s.z * c + u.z * e]; }); });
  const i0 = curve(IN, 5), o0 = curve(OUT, 5), out = [], cx = .034, cy = 1.497;
  for (const s of [-1, 1]) {
    out.push(skin(i0.map((p, i) => [[0, -.0020], [.10, .0014], [.35, .0034], [.68, .0030], [.93, .0004], [1, -.0045]].map(([t, d]) => { const x = lerp(p[0], o0[i][0], t), y = lerp(p[1], o0[i][1], t); return [s * x, y, zf(x) + d]; })), 1, 9, .35, s > 0));
    out.push(skin(tube([[s * .0655, 1.5125, zf(.0655) + .001, .0050], [s * .0725, 1.5120, .0540, .0062], [s * .0785, 1.5105, .0380, .0050], [s * .0820, 1.5080, .0180, .0036], [s * .0828, 1.5040, -.0030, .0026], [s * .0815, 1.4960, -.0150, .0018]], .42), 0, 9, .35));
  }
  out.push(skin(tube([[-.0125, 1.5030, zf(.0125) + .001, .0030], [-.0050, 1.4990, .1080, .0030], [0, 1.4980, .1086, .0030], [.0050, 1.4990, .1080, .0030], [.0125, 1.5030, zf(.0125) + .001, .0030]], .7), 0, 9, .35));
  for (const s of [-1, 1]) out.push(skin(i0.map(p => [0, .5, .85, 1.03].map(t => { const x = lerp(cx, p[0], t); return [s * x, lerp(cy, p[1], t), zf(x) - .0012 + .0016 * (1 - t * t)]; })), 1, 7, 0, s > 0));
  return out;
})();
const GLASS = { sport: GOGGLE, round: specs(.0011, .0238, .0205, .8, [928 / 1024, 1 - 544 / 1024], 1.4945), square: specs(.0019, .0248, .0165, .5, [928 / 1024, 1 - 544 / 1024], 1.4965) };
const eyeUp = (x, y, z, q) => { const cx = Math.sign(x) * .0285, dx = x - cx, dy = y - 1.4965, r = Math.hypot(dx * .8, dy) / .034; if (r >= 1 || z < .05) return; const f = (1 - r * r) ** 2; q[0] = x + dx * .14 * f; q[1] = y + (dy * .30 + (Math.abs(x) - .0285) * .13) * f; }, EYE = { face: 1, white: 1, iris: 1, hi: 1, line: 1, lash: 1 }, eq = [0, 0]; // 만화처럼 눈을 크게
// 면을 매끄럽게 쪼갠다: 법선이 이루는 곡면 위로 새 정점을 밀어내므로 윤곽과 그림자가 둥글어진다
function backing(q) { // 이마 조각 사이의 실금으로 뒤가 비치지 않게 같은 살색을 한 겹 덧댄다
  const P = [], N = [], U = [], I = []; for (let i = 0; i < q.I.length; i += 3) { const t = [q.I[i], q.I[i + 1], q.I[i + 2]]; if (t.reduce((s, v) => s + q.P[v * 3 + 1], 0) / 3 < 1.512) continue; const c = [0, 1, 2].map(a => t.reduce((s, v) => s + q.P[v * 3 + a], 0) / 3); for (const v of t) { const d = [0, 1, 2].map(a => q.P[v * 3 + a] - c[a]), l = Math.hypot(...d) || 1, g = 1 + .003 / l; for (let a = 0; a < 3; a++) { P.push(c[a] + d[a] * g - q.N[v * 3 + a] * .0005); N.push(q.N[v * 3 + a]); } U.push(q.U[v * 2], q.U[v * 2 + 1]); I.push(I.length); } }
  return { P, N, U, I, n: P.length / 3, bone: 2, k: 0, ol: 0 };
}
function refine(q) {
  const { P, N, U, Jn, W, K } = q, I = q.I, n = P.length / 3, mid = new Map(), out = [], np = [], nn = [], nu = [], nj = [], nw = [], nk = [];
  const mp = (a, b) => { const key = a < b ? a * 65536 + b : b * 65536 + a; if (mid.has(key)) return mid.get(key); const A = a * 3, B = b * 3, m = [0, 1, 2].map(i => (P[A + i] + P[B + i]) / 2); let da = 0, db = 0; for (let i = 0; i < 3; i++) { da += (m[i] - P[A + i]) * N[A + i]; db += (m[i] - P[B + i]) * N[B + i]; }
    for (let i = 0; i < 3; i++) np.push(m[i] - (da * N[A + i] + db * N[B + i]) * .5 * .8); const v = [0, 1, 2].map(i => N[A + i] + N[B + i]), l = Math.hypot(...v) || 1; nn.push(v[0] / l, v[1] / l, v[2] / l); nu.push((U[a * 2] + U[b * 2]) / 2, (U[a * 2 + 1] + U[b * 2 + 1]) / 2); nk.push(K[a * 2], (K[a * 2 + 1] + K[b * 2 + 1]) / 2);
    const w = {}; for (const c of [a, b]) for (let i = 0; i < 4; i++) w[Jn[c * 4 + i]] = (w[Jn[c * 4 + i]] || 0) + W[c * 4 + i]; const e = Object.entries(w).sort((x, y) => y[1] - x[1]).slice(0, 4), t = e.reduce((s, x) => s + x[1], 0) || 1; let left = 255; for (let i = 0; i < 4; i++) { const x = e[i]; nj.push(x ? +x[0] : 0); const v2 = x ? (i === e.length - 1 ? left : Math.min(left, Math.round(x[1] / t * 255))) : 0; nw.push(v2); left -= v2; }
    const id = n + mid.size; mid.set(key, id); return id; };
  for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [I[i], I[i + 1], I[i + 2]], x = mp(a, b), y = mp(b, c), z = mp(c, a); out.push(a, x, z, x, b, y, z, y, c, x, y, z); }
  const cat = (A, B, C) => { const r = new C(A.length + B.length); r.set(A); r.set(B, A.length); return r; }; return { P: cat(P, np, Float32Array), N: cat(N, nn, Float32Array), U: cat(U, nu, Float32Array), Jn: cat(Jn, nj, Uint8Array), W: cat(W, nw, Uint8Array), K: cat(K, nk, Float32Array), I: out };
}
function weldNormals(q, it) { // 이음매를 이어 붙인 법선을 새로 구하고 살짝 펴서, 만화 그림자가 각지지 않게
  const { P, N, I } = q, n = P.length / 3, id = new Int32Array(n), key = new Map(); let m = 0; for (let i = 0; i < n; i++) { const k = `${Math.round(P[i * 3] * 4000)},${Math.round(P[i * 3 + 1] * 4000)},${Math.round(P[i * 3 + 2] * 4000)}`; if (!key.has(k)) key.set(k, m++); id[i] = key.get(k); }
  let A = new Float64Array(m * 3); for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3], u = [P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]], v = [P[c] - P[a], P[c + 1] - P[a + 1], P[c + 2] - P[a + 2]], f = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; for (const w of [I[i], I[i + 1], I[i + 2]]) for (let e = 0; e < 3; e++) A[id[w] * 3 + e] += f[e]; }
  const norm = B => { for (let i = 0; i < m; i++) { const l = Math.hypot(B[i * 3], B[i * 3 + 1], B[i * 3 + 2]) || 1; for (let e = 0; e < 3; e++) B[i * 3 + e] /= l; } }; norm(A);
  for (let k = 0; k < it; k++) { const B = Float64Array.from(A); for (let i = 0; i < I.length; i += 3) for (let j = 0; j < 3; j++) { const a = id[I[i + j]] * 3, b = id[I[i + (j + 1) % 3]] * 3; for (let e = 0; e < 3; e++) { B[a + e] += A[b + e] * .35; B[b + e] += A[a + e] * .35; } } norm(B); A = B; }
  for (let i = 0; i < n; i++) { const a = id[i] * 3; if (A[a] * N[i * 3] + A[a + 1] * N[i * 3 + 1] + A[a + 2] * N[i * 3 + 2] > .15) for (let e = 0; e < 3; e++) N[i * 3 + e] = A[a + e]; }
}
function weldWeights(q, it, fix) { // 뼈 가중치를 이웃끼리 고르게 펴서, 크게 움직여도 옷이 찢기거나 접혀 튀어나오지 않게
  const { P, I, Jn, W } = q, n = P.length / 3, id = new Int32Array(n), key = new Map(); let m = 0; for (let i = 0; i < n; i++) { const k = `${Math.round(P[i * 3] * 4000)},${Math.round(P[i * 3 + 1] * 4000)},${Math.round(P[i * 3 + 2] * 4000)}`; if (!key.has(k)) key.set(k, m++); id[i] = key.get(k); }
  const Z = 23; let A = new Float32Array(m * Z); const seen = new Uint8Array(m); for (let i = 0; i < n; i++) { const d = id[i]; if (seen[d]) continue; seen[d] = 1; for (let e = 0; e < 4; e++) A[d * Z + Jn[i * 4 + e]] += W[i * 4 + e] / 255; if (fix) fix(A.subarray(d * Z, d * Z + Z), P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); }
  const E = new Set(); for (let i = 0; i < I.length; i += 3) for (let j = 0; j < 3; j++) { const a = id[I[i + j]], b = id[I[i + (j + 1) % 3]]; if (a !== b) E.add(Math.min(a, b) * 65536 + Math.max(a, b)); }
  for (let k = 0; k < it; k++) { const B = new Float32Array(m * Z), cnt = new Float32Array(m); for (const e of E) { const a = Math.floor(e / 65536), b = e % 65536; cnt[a]++; cnt[b]++; for (let j = 0; j < Z; j++) { B[a * Z + j] += A[b * Z + j]; B[b * Z + j] += A[a * Z + j]; } } for (let i = 0; i < m; i++) if (cnt[i]) for (let j = 0; j < Z; j++) A[i * Z + j] = A[i * Z + j] * .5 + B[i * Z + j] / cnt[i] * .5; }
  for (let i = 0; i < n; i++) { const a = A.subarray(id[i] * Z, id[i] * Z + Z), o = [...a.keys()].sort((x, y) => a[y] - a[x]).slice(0, 4), t = o.reduce((s, j) => s + a[j], 0) || 1; let left = 255; for (let e = 3; e >= 0; e--) { const v = e ? Math.round(a[o[e]] / t * 255) : left; Jn[i * 4 + e] = o[e]; W[i * 4 + e] = v; left -= v; } }
}
const HEM = (w, x, y) => { const k = clamp((1.0 - y) / .06, 0, 1) * .72; for (const j of [7, 10, 19, 21, 20, 22]) { w[0] += w[j] * k; w[j] *= 1 - k; } }; // 상의 밑단은 허벅지보다 골반을 따라간다
const WAIST = (w, x, y) => { const k = smooth(clamp((y - .80) / .10, 0, 1)) * .8; for (const j of [7, 10, 19, 21, 20, 22]) { w[0] += w[j] * k; w[j] *= 1 - k; } }; // 바지 허리도 골반을 따라간다
// 체형·얼굴형: 같은 뼈대 위에서 선수마다 다른 몸과 얼굴을 만든다. arm·leg·body = 굵기, sh = 어깨 너비, neck = 목, jaw = 턱, eye = 눈 크기(위아래), brow = 눈썹 굵기
const SHAPE = {
  BY: { arm: 1.34, leg: 1.16, body: 1.07, sh: .018, neck: 1.26, jaw: .17, cheek: .07, eye: -.60, eyeW: .02, brow: 1.35, browY: 0, tilt: .16, mix: {} },
  HY: { arm: 1.10, leg: 1.04, body: 1.02, sh: .004, neck: 1.08, jaw: .08, cheek: .03, eye: -.30, eyeW: .02, brow: 1.1, browY: .004, tilt: .34, smile: 1.3, mix: { 23: .42 } },
  KIRA: { arm: 1.10, leg: 1.02, body: .99, sh: .004, neck: 1.10, jaw: .06, cheek: .01, eye: -.36, eyeW: .04, brow: 1.2, browY: .001, tilt: .27, smile: .35, mix: {} },
  JW: { arm: 1.20, leg: 1.12, body: 1.08, sh: .010, neck: 1.18, jaw: .13, cheek: .10, eye: -.44, eyeW: .02, brow: 1.25, browY: .004, tilt: .36, smile: 1.5, mix: {} },
  JAY: { arm: 1.32, leg: 1.16, body: 1.08, sh: .020, neck: 1.26, jaw: .11, cheek: .02, eye: -.38, eyeW: .06, brow: 1.45, browY: 0, tilt: .16, smile: .5, mix: {} }
}; FB.SHAPE = SHAPE;
function reshape(q, k, S) {
  const P = q.P, up = (v, a, b) => smooth(clamp((v - a) / (b - a), 0, 1));
  for (let i = 0; i < P.length; i += 3) {
    let x = P[i], y = P[i + 1], z = P[i + 2]; const ax = Math.abs(x), sg = Math.sign(x) || 1;
    if (y > 1.40 && ax < .12 && k !== 'jersey') { // 얼굴과 목
      if (S.smile && (k === 'face' || k === 'mouth') && ax < .045) y += S.smile * .0042 * (Math.min(ax, .022) / .022) ** 2 * up(y, 1.424, 1.440) * (1 - up(y, 1.458, 1.472)) * (1 - up(ax, .026, .045));
      const j = up(y, 1.415, 1.45) * (1 - up(y, 1.475, 1.53)); x *= 1 + S.jaw * j + S.cheek * (1 - up(y, 1.50, 1.545)) * up(y, 1.44, 1.47); if (k === 'skin') { const n = 1 - up(y, 1.415, 1.445); x *= 1 + (S.neck - 1) * n; z = z + (z + .005) * (S.neck - 1) * n * .8; }
    } else if (y > 1.18 && ax > .12) { // 팔: 어깨에서 손목까지의 가운데 선을 기준으로 굵게
      const t = up(ax, .13, .20), c = ax < J.fL[0] ? clamp((ax - J.aL[0]) / (J.fL[0] - J.aL[0]), 0, 1) : 1 + clamp((ax - J.fL[0]) / (J.hL[0] - J.fL[0]), 0, 1), A = c < 1 ? J.aL : J.fL, Z = c < 1 ? J.fL : J.hL, u = c < 1 ? c : c - 1, cy = lerp(A[1], Z[1], u), cz = lerp(A[2], Z[2], u);
      const w = 1 + (S.arm - 1) * t * (c < 1 ? 1 : lerp(1, k === 'hand' || k === 'palm' ? .30 : .45, up(u, .25, .95))) * (1 - .0 * u); y = cy + (y - cy) * w; z = cz + (z - cz) * w; x += sg * S.sh * (1 - .4 * up(ax, .2, .3));
    } else if (y > .93) { const t = up(y, .95, 1.12); x *= 1 + (S.body - 1) * lerp(.55, 1, t) + S.sh / .15 * up(y, 1.2, 1.3) * up(ax, .05, .13); z *= 1 + (S.body - 1) * lerp(.6, 1, t); }
    else if (y > .09 && k !== 'shoe') { const cx = sg * lerp(J.oL[0], J.tL[0], clamp((y - .1) / .85, 0, 1)), w = 1 + (S.leg - 1) * up(y, .10, .22) * (y > .9 ? lerp(1, .5, up(y, .9, .95)) : 1); x = cx + (x - cx) * w; z = z * w; }
    P[i] = x; P[i + 1] = y; P[i + 2] = z;
  }
}
const SMOOTH = { jersey: 3, shorts: 3, sock: 2, skin: 2, shoe: 0 };
function part(p, o, gk) { // 조각 하나 풀기 + 손질
  const a = new Int16Array(bin, p.p, p.n * 3), b = new Int8Array(bin, p.nn, p.n * 3), u = new Uint16Array(bin, p.uv, p.n * 2), q = { P: new Float32Array(p.n * 3), N: new Float32Array(p.n * 3), U: new Float32Array(p.n * 2), Jn: new Uint8Array(new Uint8Array(bin, p.j, p.n * 4)), W: new Uint8Array(new Uint8Array(bin, p.w, p.n * 4)), K: new Float32Array(p.n * 2), I: Array.from(new Uint16Array(bin, p.i, p.c)) };
  const mx = SHAPE[o.type] && p.t ? Object.entries(SHAPE[o.type].mix || {}).map(([k, v]) => [new Int16Array(bin, p.t[k], p.n * 3), v / 160000]) : []; for (let i = 0; i < p.n * 3; i++) { q.P[i] = a[i] / 16000; for (const [m, v] of mx) q.P[i] += m[i] * v; q.N[i] = b[i] / 127; } if (p.k in SMOOTH) weldNormals(q, SMOOTH[p.k]); if (p.k === 'jersey') weldWeights(q, 5, HEM); if (p.k === 'shorts') weldWeights(q, 3, WAIST);
  for (let i = 0; i < p.n; i++) {
    let x = q.P[i * 3], y = q.P[i * 3 + 1], z = q.P[i * 3 + 2], s = 0, uu = u[i * 2] / 65535, vv = u[i * 2 + 1] / 65535, k = KIND[p.k] || 0; const nx = q.N[i * 3], ny = q.N[i * 3 + 1], nz = q.N[i * 3 + 2];
    if (gk && (p.k === 'palm' || p.k === 'skin' && Math.abs(x) > .2)) { const h = p.k === 'palm' || Math.abs(x) > .5; s = h ? .013 : .004; k = 0; uu = (h ? 928 : 992) / 1024; vv = 608 / 1024; if (p.k === 'palm') { const hx = Math.sign(x) * (J.hL[0]); x = hx + (x - hx) * 1.12; z = J.hL[2] + (z - J.hL[2]) * 1.2; } }
    if (gk && p.k === 'skin' && y < .75 && y > .4) { k = 0; s = .003; uu = 992 / 1024; vv = 608 / 1024; }
    if (p.k === 'skin' && y < .7 && y > .4) s -= .009 * clamp((.468 - y) / .012, 0, 1); // 양말 속 다리는 안으로 넣어 살이 뚫고 나오지 않게
    if (p.k === 'jersey') s += .012 * smooth(clamp((1.02 - y) / .10, 0, 1)); if (p.k === 'sock' && y > .40) s += .0055 * smooth((y - .40) / .04); if (p.k === 'shoe') { if (y < .026) y *= .15; s += .001; }
    if (EYE[p.k]) { eq[0] = x; eq[1] = y; eyeUp(x, y, z, eq); x = eq[0]; y = eq[1]; const S = SHAPE[o.type]; if (S) { const cx = Math.sign(x) * .0285, d = Math.hypot((x - cx) * .8, y - 1.4965) / .038; if (d < 1 && z > .05) { const f = (1 - d * d) ** 2; y += (y - 1.4965) * S.eye * f; x += (x - cx) * S.eyeW * f; } } }
    if (p.k === 'brow') { y += (Math.abs(x) - .031) * .16 - .0035; z += .0025; const S = SHAPE[o.type]; if (S) { const cy = 1.5265; y = cy + (y - cy) * S.brow + S.browY - (Math.abs(x) - .031) * (S.tilt === undefined ? .10 : S.tilt); } }
    if (p.k === 'skin' && y > 1.4 || p.k === 'face') { const e = [x / .075, (y - 1.505) / .11, (z + .012) / .1], l = Math.hypot(...e) || 1, t = p.n === 188 ? .3 : .82; q.N[i * 3] = nx * (1 - t) + e[0] / l * t; q.N[i * 3 + 1] = ny * (1 - t) + e[1] / l * t; q.N[i * 3 + 2] = nz * (1 - t) + e[2] / l * t; }
    q.P[i * 3] = x + nx * s; q.P[i * 3 + 1] = y + ny * s; q.P[i * 3 + 2] = z + nz * s; q.U[i * 2] = uu; q.U[i * 2 + 1] = 1 - vv; q.K[i * 2] = k; q.K[i * 2 + 1] = p.ol;
  }
  if (SHAPE[o.type]) reshape(q, p.k, SHAPE[o.type]);
  if (p.k === 'jersey') q.hem = q.P.reduce((m, v, i) => (i % 3 === 1 && v < m ? v : m), 9);
  return q;
}
// 상의 속으로 들어간 하의와 살은 상의보다 안쪽으로 밀어 넣는다. 밑단이 바지에 파묻히거나 점처럼 비치지 않게
function tuck(q, jer) {
  const T3 = []; for (let i = 0; i < jer.I.length; i += 3) { const t = [0, 1, 2].map(e => { const v = jer.I[i + e] * 3; return [jer.P[v], jer.P[v + 1], jer.P[v + 2]]; }); if (Math.min(t[0][1], t[1][1], t[2][1]) < 1.2) T3.push(t); }
  const zc = .0, hit = (y, dx, dz) => { let best = 0; for (const [a, b, c] of T3) { if ((a[1] < y && b[1] < y && c[1] < y) || (a[1] > y && b[1] > y && c[1] > y)) continue; const L = []; for (const [u, v] of [[a, b], [b, c], [c, a]]) if ((u[1] - y) * (v[1] - y) <= 0 && u[1] !== v[1]) { const t = (y - u[1]) / (v[1] - u[1]); L.push([u[0] + (v[0] - u[0]) * t, u[2] + (v[2] - u[2]) * t - zc]); } if (L.length < 2) continue; const [p, r] = L, s0 = p[0] * dz - p[1] * dx, s1 = r[0] * dz - r[1] * dx; if (s0 * s1 > 0 || s0 === s1) continue; const t = s0 / (s0 - s1), d = (p[0] + (r[0] - p[0]) * t) * dx + (p[1] + (r[1] - p[1]) * t) * dz; if (d > best && d < .3) best = d; } return best; };
  for (let i = 0; i < q.P.length / 3; i++) { const x = q.P[i * 3], y = q.P[i * 3 + 1], z = q.P[i * 3 + 2] - zc; if (y < .8 || y > 1.2) continue; const r = Math.hypot(x, z); if (r < .02 || r > .26) continue; const dx = x / r, dz = z / r, R = hit(Math.max(y, jer.hem + .004), dx, dz); if (!R) continue; const lim = R - .010 - .014 * clamp((y - jer.hem) / .05, 0, 1) + .9 * Math.max(0, jer.hem - y); if (r > lim) { q.P[i * 3] = dx * lim; q.P[i * 3 + 2] = zc + dz * lim; } }
}
function geometry(o, fine) { // 머리 모양·골레이로 여부별로 조각을 합침. fine = 가까이 볼 때 쓰는 매끄러운 모델
  const key = [o.body, o.type || '', o.hairType || '', o.goggles || '', fine ? 1 : 0].join(); if (geoCache[key]) return geoCache[key];
  const gk = o.body === 'JAY', ps = D.parts.filter(p => (p.hair ? false : p.k === 'helm' ? false : p.k === 'gog' ? o.goggles === true : p.k === 'hand' ? !gk : p.k === 'palm' ? gk : true)), ex = [COLLAR, FB.hairPart(o.hairType || o.body, !!fine), ...(GLASS[o.goggles] || []), ...(gk && !o.type ? HELM : [])], jer = part(D.parts.find(p => p.k === 'jersey'), o, gk), Q = ps.map(p => { const q = part(p, o, gk); if (p.k === 'shorts' || p.k === 'skin') tuck(q, jer); return fine && p.k in SMOOTH ? refine(q) : q; }), morph = []; const fc = ps.findIndex(p => p.k === 'face' && p.n > 300); if (o.type && fc >= 0) ex.push(backing(Q[fc]));
  const n = Q.reduce((s, q) => s + q.P.length / 3, 0) + ex.reduce((s, e) => s + e.n, 0), c = Q.reduce((s, q) => s + q.I.length, 0) + ex.reduce((s, e) => s + e.I.length, 0); const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2), Jn = new Uint8Array(n * 4), W = new Uint8Array(n * 4), K = new Float32Array(n * 2), I = new Uint16Array(c); let v = 0, ii = 0;
  Q.forEach((q, i) => { const p = ps[i], m = q.P.length / 3; P.set(q.P, v * 3); N.set(q.N, v * 3); U.set(q.U, v * 2); Jn.set(q.Jn, v * 4); W.set(q.W, v * 4); K.set(q.K, v * 2); for (let e = 0; e < q.I.length; e++) I[ii + e] = q.I[e] + v; if (p.t) morph.push({ v, n: p.n, t: Object.fromEntries(Object.entries(p.t).map(([k, off]) => [k, new Int16Array(bin, off, p.n * 3)])) }); v += m; ii += q.I.length; });
  for (const e of ex) { P.set(e.P, v * 3); N.set(e.N, v * 3); U.set(e.U, v * 2); e.I.forEach((a, i) => { I[ii + i] = a + v; }); for (let i = v; i < v + e.n; i++) { Jn[i * 4] = e.bone; W[i * 4] = 255; K[i * 2] = e.k; K[i * 2 + 1] = e.ol; } v += e.n; ii += e.I.length; }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('uv', new T.BufferAttribute(U, 2)); g.setAttribute('aJ', new T.BufferAttribute(Jn, 4)); g.setAttribute('aW', new T.BufferAttribute(W, 4, true)); g.setAttribute('aK', new T.BufferAttribute(K, 2)); g.setIndex(new T.BufferAttribute(I, 1)); g.morph = morph;
  return (geoCache[key] = g);
}

// ---- 옷·얼굴 그리기 ----
let skinImg = null; const texCache = {};
FB.loadPlayers = () => new Promise(r => { skinImg = new Image(); skinImg.onload = skinImg.onerror = () => r(); skinImg.src = D.skin; });
const NAVY = '#1e2850', GOLD = '#d9a648', mixHex = (a, b, t) => '#' + new T.Color(a).lerp(new T.Color(b), t).getHexString();
FB.mixHex = mixHex;
const lum = h => [1, 3, 5].reduce((s, i, k) => s + parseInt(h.slice(i, i + 2), 16) / 255 * [.3, .59, .11][k], 0);
FB.playerTex = o => {
  const Z = o.hi ? 2 : 1, key = JSON.stringify([o.body, o.type, o.kit, o.trim, o.dye, o.num, o.label, o.eye, o.tan, Z, o.pat, o.alt, o.pants, o.sock, o.ink, o.dim, o.base, o.pat === 'nation' && FB.save.country]); if (texCache[key]) return texCache[key];
  const c = cv(1024 * Z, 1024 * Z), x = c.getContext('2d'); x.scale(Z, Z); x.drawImage(skinImg, 0, 0, 1024, 512);
  const tint = (X, Y, w, h, col, op = 'multiply') => { const t = cv(w * Z, h * Z), q = t.getContext('2d'); q.drawImage(c, X * Z, Y * Z, w * Z, h * Z, 0, 0, w * Z, h * Z); q.globalCompositeOperation = op; q.fillStyle = col; q.fillRect(0, 0, w * Z, h * Z); q.globalCompositeOperation = 'destination-in'; q.drawImage(c, X * Z, Y * Z, w * Z, h * Z, 0, 0, w * Z, h * Z); x.clearRect(X, Y, w, h); x.drawImage(t, X, Y, w, h); };
  const hair = o.dye; FB.hairTex(x, 768, 256, hair); drawEyes(x, c, Z, o.eye || '#7a5230', mixHex(hair, '#140a18', hair === '#e4e8f2' ? .5 : .55)); if (o.tan) { tint(0, 0, 512, 512, o.tan); tint(512, 256, 256, 256, o.tan); }
  const kit = o.kit, trim = o.trim, ink = o.ink || trim, side = !o.pat || o.pat === 'side', dim = v => (o.dim ? mixHex(v, '#04060f', o.dim) : v), pants = o.pants ? dim(o.pants) : kit, sock = o.sock ? dim(o.sock) : kit, dk = mixHex(kit, '#000000', .35), lt = mixHex(kit, '#ffffff', .1), KX = v => (v + .34) / .68 * 384, KY = v => 512 + (1.42 - v) / .54 * 304;
  const poly = (pts, col) => { x.fillStyle = col; x.beginPath(); pts.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); x.fill(); };
  const text = (s, X, Y, size, col, max, ol = 0) => { x.font = `900 ${size}px Paperlogy, Impact, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; if (ol) { x.lineWidth = ol; x.strokeStyle = o.pat && lum(ink) < .35 ? '#ffffff' : dk; x.strokeText(s, X, Y, max); } x.fillStyle = col; x.fillText(s, X, Y, max); };
  for (const bk of [0, 1]) { // 상의 앞·뒤
    x.save(); x.translate(bk * 384, 0); x.beginPath(); x.rect(0, 512, 384, 304); x.clip(); if (side) { x.fillStyle = kit; x.fillRect(0, 512, 384, 304); } else { x.save(); x.translate(192, 512); x.scale(5.64, 5.64); FB.paintKit(x, { ...o, kit: o.base || kit }, bk); x.restore(); }
    for (const s of side ? [-1, 1] : []) {
      const X = v => KX(v * s);
      poly([[X(.055), KY(1.42)], [X(.075), KY(1.42)], [X(.165), KY(1.24)], [X(.15), KY(1.235)]], trim); // 어깨 선
      poly([[X(.285), KY(1.5)], [X(.297), KY(1.5)], [X(.297), KY(1.2)], [X(.285), KY(1.2)]], trim); poly([[X(.304), KY(1.5)], [X(.34), KY(1.5)], [X(.34), KY(1.2)], [X(.304), KY(1.2)]], dk);
      poly([[X(.2), KY(1.365)], [X(.225), KY(1.33)], [X(.2), KY(1.295)], [X(.212), KY(1.295)], [X(.238), KY(1.33)], [X(.212), KY(1.365)]], trim);
    }
    x.fillStyle = trim; x.fillRect(0, KY(.876), 384, 9);
    if (!bk) { poly([[KX(-.075), KY(1.42)], [KX(0), KY(1.318)], [KX(.075), KY(1.42)]], trim); poly([[KX(-.06), KY(1.42)], [KX(0), KY(1.338)], [KX(.06), KY(1.42)]], dk); text(o.num, KX(0), KY(1.165), 62, ink, 90, side ? 6 : 11);
      const cx = KX(.085), cy = KY(1.255); poly([[cx - 13, cy - 14], [cx, cy - 18], [cx + 13, cy - 14], [cx + 12, cy + 5], [cx, cy + 17], [cx - 12, cy + 5]], trim); poly([[cx + 3, cy - 11], [cx - 7, cy + 2], [cx - 1, cy + 2], [cx - 3, cy + 11], [cx + 7, cy - 3], [cx + 1, cy - 3]], dk); }
    else { text(o.num, KX(0), KY(1.11), 112, ink, 150, side ? 8 : 15); if (o.label) text(o.label, KX(0), KY(1.285), 25, ink, 130, side ? 4 : 8); }
    x.restore();
    x.save(); x.translate(bk * 192, 0); x.beginPath(); x.rect(0, 816, 192, 160); x.clip(); x.fillStyle = pants; x.fillRect(0, 816, 192, 160); // 반바지
    if (o.foil) { const g = x.createLinearGradient(0, 900, 0, 976); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, dim(o.kit)); x.fillStyle = g; x.fillRect(0, 816, 192, 160); }
    for (const s of [-1, 1]) { const X = v => (v * s + .24) / .48 * 192, Y = v => 816 + (.99 - v) / .39 * 160; x.fillStyle = trim; x.fillRect(0, Y(.638), 192, 3); }
    if (!bk) text(o.num, 134, 915, 30, [trim, ink, kit].find(v => Math.abs(lum(v) - lum(pants)) > .22) || '#ffffff', 40); x.restore();
  }
  x.fillStyle = sock; x.fillRect(384, 816, 128, 160); x.fillStyle = trim; x.fillRect(384, 822, 128, 8); x.fillRect(384, 835, 128, 4); // 양말
  const sh = o.shoe || '#23262f'; x.fillStyle = sh; x.fillRect(512, 816, 160, 64); x.fillStyle = '#f3ead8'; x.fillRect(512, 863, 160, 17); poly([[572, 830], [586, 830], [566, 862], [552, 862]], trim); poly([[594, 834], [604, 834], [588, 862], [578, 862]], trim); x.fillStyle = 'rgba(255,255,255,.75)'; for (let i = 0; i < 4; i++) x.fillRect(610 + i * 9, 822 + i * 5, 5, 12);
  if (o.body === 'JAY') drawGear(x, 768, 704, kit === NAVY ? '#22356e' : o.gear || mixHex(kit, '#ffffff', .05), Z);
  x.fillStyle = kit; x.fillRect(960, 512, 64, 64); x.fillStyle = trim; x.fillRect(960, 562, 64, 14); x.fillStyle = trim; x.fillRect(960, 516, 64, 8); // 옷깃
  x.fillStyle = '#16181f'; x.fillRect(896, 512, 64, 64); x.fillStyle = '#f1f4fa'; x.fillRect(896, 576, 64, 64); x.fillStyle = '#15171f'; x.fillRect(960, 576, 64, 64);
  if (o.body === 'JAY' && !o.type) { x.fillStyle = mixHex(hair, '#000000', .2); x.beginPath(); x.moveTo(236, 418); x.quadraticCurveTo(256, 408, 276, 418); x.lineTo(268, 452); x.lineTo(256, 462); x.lineTo(244, 452); x.fill(); } // 수염
  if (o.beard) { const col = mixHex(o.beardCol || hair, '#1a0c0c', .25), q = cv(512 * Z, 512 * Z), y = q.getContext('2d'); y.scale(Z, Z); y.filter = `blur(${2.2 * Z}px)`; y.fillStyle = col; const full = o.beard === 'full', stub = o.beard === 'stub'; // 콧수염(must) · 턱수염(goat) · 까칠한 수염(stub) · 덥수룩한 수염(full)
    y.beginPath(); y.moveTo(206, 384); y.quadraticCurveTo(226, 358, 256, 364); y.quadraticCurveTo(286, 358, 306, 384); y.quadraticCurveTo(282, 370, 256, 374); y.quadraticCurveTo(230, 370, 206, 384); y.fill();
    if (o.beard === 'goat' || full || stub) { y.beginPath(); y.moveTo(222, 408); y.quadraticCurveTo(256, 400, 290, 408); y.quadraticCurveTo(292, 450, 256, 468); y.quadraticCurveTo(220, 450, 222, 408); y.fill(); }
    if (full || stub) { y.beginPath(); y.moveTo(30, 318); y.quadraticCurveTo(110, 372, 206, 380); y.quadraticCurveTo(204, 410, 256, 410); y.quadraticCurveTo(308, 410, 306, 380); y.quadraticCurveTo(402, 372, 482, 318); y.lineTo(470, 440); y.lineTo(256, 512); y.lineTo(42, 440); y.closePath(); y.fill(); }
    x.save(); x.globalAlpha = stub ? .30 : .86; x.drawImage(q, 0, 0, 512, 512); x.restore(); }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return (texCache[key] = t);
};
// 눈: 또렷한 홍채와 하이라이트, 굵은 윗속눈썹, 힘 있는 눈썹
function drawEyes(x, c, Z, eye, brow) {
  const solid = (X, Y, w, h, col, sp) => { const t = cv(w * Z, h * Z), q = t.getContext('2d'); for (const [dx, dy] of sp) { q.filter = `blur(${.9 * Z}px)`; q.drawImage(c, X * Z, Y * Z, w * Z, h * Z, dx * Z, dy * Z, w * Z, h * Z); } q.filter = 'none'; q.globalCompositeOperation = 'source-in'; q.fillStyle = col; q.fillRect(0, 0, w * Z, h * Z); x.clearRect(X, Y, w, h); x.drawImage(t, X, Y, w, h); };
  solid(768, 128, 256, 58, '#170f16', [[0, 0], [0, -2.5], [0, 1], [1, -1.5], [-1, -1.5]]); solid(768, 187, 256, 62, '#170f16', [[0, 0], [0, -1.5], [1, 0], [-1, 0]]); solid(512, 190, 128, 40, brow, [[0, 0], [0, 1.5], [0, -1], [1, 0]]); x.clearRect(768, 0, 256, 127);
  for (const s of [-1, 1]) { const g = x.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, 'rgba(247,228,209,1)'); g.addColorStop(.62, 'rgba(247,228,209,1)'); g.addColorStop(1, 'rgba(247,228,209,0)'); x.save(); x.translate(256 + s * 54, 236); x.scale(64, 14); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 1, 0, 7); x.fill(); x.restore(); } // 바탕 그림에 있던 가는 눈썹 자국 지우기
  x.clearRect(512, 0, 256, 127); const vv = new T.Color(eye).getHSL({}), sat = (l, k = 1.25) => '#' + new T.Color().setHSL(vv.h, clamp(vv.s * k, 0, 1), l).getHexString(), dk = sat(.09), lt = sat(.66), mid = sat(.46);
  for (const s of [-1, 1]) { const X = 640 + s * 65.500, Y = 64, el = (cx, cy, rx, ry, col) => { x.fillStyle = col; x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, 7); x.fill(); }; el(X, Y, 31, 35, dk); x.save(); x.beginPath(); x.ellipse(X, Y, 28, 32, 0, 0, 7); x.clip(); const g = x.createLinearGradient(0, Y - 32, 0, Y + 32); g.addColorStop(0, dk); g.addColorStop(.36, sat(.24)); g.addColorStop(.62, mid); g.addColorStop(1, lt); x.fillStyle = g; x.fillRect(X - 32, Y - 36, 64, 72); el(X, Y + 27, 19, 11, sat(.78)); el(X, Y + 2, 12, 14, '#0c0810'); x.globalAlpha = .55; el(X, Y - 30, 32, 17, '#0c0810'); x.globalAlpha = 1; x.restore(); el(X - 11, Y - 12, 8.5, 10, '#ffffff'); el(X + 12, Y + 15, 4.500, 5.500, '#ffffff'); }
}
FB.clearPlayers = () => { for (const k in texCache) { texCache[k].dispose(); delete texCache[k]; } };

// ---- 셀 셰이더 ----
const SKIN = 'uniform mat4 uB[23]; attribute vec4 aJ; attribute vec4 aW; attribute vec2 aK; varying vec2 vUv; varying vec3 vN; varying vec3 vP; varying vec3 vR; varying float vK;\nmat4 sk(){ return uB[int(aJ.x)]*aW.x + uB[int(aJ.y)]*aW.y + uB[int(aJ.z)]*aW.z + uB[int(aJ.w)]*aW.w; }\n';
const VS = SKIN + 'void main(){ mat4 m = modelMatrix * sk(); vec4 p = m * vec4(position,1.0); vN = normalize(mat3(m) * normal); vP = p.xyz; vUv = uv; vK = aK.x; vR = position; vec4 e = viewMatrix * p; if (vK > 4.5) e.xyz *= 1.0 - 0.0035 / max(-e.z, 0.1); gl_Position = projectionMatrix * e; }';
const FS = `uniform sampler2D map; uniform vec3 uL, uLit, uShade, uGlow, uRim, uTrim, uDark; uniform float uIce, uFlash, uAmb, uSide, uFoil, uT; varying vec2 vUv; varying vec3 vN; varying vec3 vP; varying vec3 vR; varying float vK;
float band(float d, float w){ float a = fwidth(d) + 1e-5; return 1.0 - smoothstep(w - a, w + a, abs(d)); }
void main(){ vec4 t = texture2D(map, vUv); float k = floor(vK + 0.5); if (k == 7.0) { float d = vR.x + (vR.y - 1.497) * 0.62, q = vR.x > 0.0 ? d - 0.026 : d + 0.040; vec3 l = mix(vec3(0.92, 0.17, 0.015), vec3(0.45, 0.03, 0.01), smoothstep(1.484, 1.512, vR.y)); float g = abs(q) < 0.0026 || abs(q - 0.0062) < 0.0010 ? 1.0 : 0.0; gl_FragColor = linearToOutputTexel(vec4(mix(mix(l, vec3(1.0, 0.86, 0.72), g * 0.75), vec3(1.0), uFlash), 1.0)); gl_FragColor.a = 0.66 + g * 0.12; return; } if (t.a < (k == 5.0 ? 0.5 : 0.42)) discard; vec3 c = k == 8.0 ? uTrim : k == 9.0 ? vec3(0.012, 0.013, 0.020) : t.rgb; vec3 N = normalize(vN), V = normalize(cameraPosition - vP); if (!gl_FrontFacing && k != 2.0) N = -N; float nl = dot(N, uL), fr = 1.0 - max(dot(N, V), 0.0);
 // 유니폼 옆선: 펼친 그림이 아니라 몸의 앞뒤 위치로 그려서 찢어지지 않는다
 if (k == 0.0 && uSide > 0.5 && vR.y > 0.6 && vR.y < 1.232 && abs(vR.x) > 0.085) { float z = vR.z + 0.004 - 0.02 * sin((vR.y - 0.62) * 5.0), m = 1.0 - smoothstep(1.205, 1.232, vR.y) * 0.0; c = mix(c, uDark, band(z, 0.034) * m); c = mix(c, uTrim, max(band(abs(z) - 0.036, 0.0045), 0.0) * m); }
 vec3 base = c; float lum = dot(c, vec3(0.3,0.6,0.1)), s, s2;
 if (k == 5.0) { s = 1.0; s2 = 1.0; } else if (k == 3.0) { s = smoothstep(-0.02, 0.07, nl + 0.52); s2 = smoothstep(0.0, 0.5, nl + 0.35); } else if (k == 2.0) { s = smoothstep(-0.02, 0.05, nl + 0.12); s2 = smoothstep(0.25, 0.9, nl); } else { s = smoothstep(-0.03, 0.075, nl); s2 = smoothstep(0.05, 0.75, nl); }
 vec3 sh = k == 1.0 || k == 3.0 ? mix(uShade, vec3(1.0,0.72,0.64), 0.74) : k == 2.0 ? mix(mix(uShade, vec3(0.74,0.60,0.78), 0.45), vec3(0.74,0.76,0.90), smoothstep(0.45, 0.8, lum) * 0.8) : mix(uShade, vec3(0.80,0.84,0.99), smoothstep(0.35, 0.8, lum) * 0.7);
 c *= mix(sh, uLit, s) * mix(0.93, 1.04, s2);
 if (k == 1.0 || k == 3.0) { c += base * vec3(0.30,0.06,0.03) * (1.0 - abs(s * 2.0 - 1.0)) * 0.8; } // 살결: 그림자 경계에 도는 붉은 기
 if (k == 2.0) { vec3 vn = normalize((viewMatrix * vec4(N,0.0)).xyz); float w = 0.5 + 0.5 * sin(vUv.x * 720.0), y = vn.y - 0.52 + 0.06 * w + 0.07 * sin(vUv.x * 97.0) + 0.05 * sin(vR.x * 60.0); float b = smoothstep(-0.045 - 0.05 * w, -0.02, y) * (1.0 - smoothstep(0.05, 0.075 + 0.06 * w, y)) * smoothstep(0.0, 0.3, vn.z); c += (base * 0.75 + 0.05) * b * (0.18 + s * 0.62); }
 if (k == 0.0 || k == 4.0) c *= 1.0 + 0.16 * smoothstep(0.62, 0.80, nl); if (k == 4.0) c *= 1.0 + 0.55 * smoothstep(0.955, 0.965, dot(N, normalize(uL + V)));
 if (k == 0.0 && uFoil > 0.0) { // 고급 유니폼: 천을 훑고 지나가는 빛줄기 + 보는 각도에 따라 바뀌는 반짝임
  float w = fract((vR.x * 0.8 + vR.y) * 0.55 - uT * 0.22), sw = smoothstep(0.0, 0.05, w) * (1.0 - smoothstep(0.05, 0.13, w)); vec3 hue = 0.5 + 0.5 * cos(6.2832 * (vec3(0.0,0.33,0.67) + fr * 1.6 + vR.y * 0.9 + uT * 0.05));
  float sp = pow(max(dot(N, normalize(uL + V)), 0.0), 14.0) * (0.25 + 0.75 * smoothstep(0.90, 1.04, vR.y)); vec3 tint = uFoil > 1.2 ? hue : uTrim; c += (sw * 0.42 + sp * 0.30) * min(uFoil, 1.0) * mix(tint, vec3(1.0), 0.35) * (0.07 + lum * 1.1); if (uFoil > 1.2) c += hue * 0.10 * smoothstep(0.25, 0.8, fr); }
 if (k == 9.0) { float h = dot(N, normalize(vec3(0.0, 0.86, 0.0) + V * 0.62)); c = vec3(0.012, 0.013, 0.020) + vec3(0.20, 0.25, 0.34) * smoothstep(0.86, 0.90, h) + vec3(0.50, 0.56, 0.62) * smoothstep(0.965, 0.98, h); }
 c += uRim * smoothstep(0.60, 0.74, fr * (0.74 + 0.36 * nl)) * (k == 5.0 || k == 9.0 ? 0.0 : 1.0) * (base * 0.42 + 0.012);
 float g = dot(c, vec3(0.3,0.6,0.1)); c = max(vec3(0.0), mix(vec3(g), c, 1.08)); c = mix(c, mix(vec3(0.10,0.38,0.75), vec3(0.85,0.97,1.0), smoothstep(0.0,0.5,g + fr * 0.35)), uIce);
 c += uGlow * (0.10 + 0.9 * smoothstep(0.35, 0.85, fr)); c = mix(c, vec3(1.0), uFlash); gl_FragColor = vec4(c, 1.0);
#include <colorspace_fragment>
}`;
const VO = SKIN + 'uniform float uO; uniform vec2 uRes; void main(){ mat4 m = modelMatrix * sk(); vec4 e = viewMatrix * m * vec4(position,1.0); e.xyz *= 1.0 + (aK.x > 1.5 && aK.x < 2.5 ? 0.0055 : aK.x > 2.5 && aK.x < 3.5 ? 0.012 : 0.003) / max(-e.z, 0.1); vec4 p = projectionMatrix * e; vec3 n = normalize(mat3(projectionMatrix * viewMatrix) * mat3(m) * normal); float w = min(uO * 1.45 * aK.y, 0.015 * aK.y * uRes.y / max(p.w, 0.1)); p.xy += normalize(n.xy + 1e-5) * w * 2.0 / uRes * p.w * step(0.01, aK.y); if (aK.y < 0.01) p = vec4(2.0,2.0,2.0,1.0); vUv = uv; vK = aK.x; vN = normal; vP = p.xyz; gl_Position = p; }';
const FO = 'uniform sampler2D map; uniform vec3 uOC; uniform float uOM, uIce; varying vec2 vUv; varying float vK; void main(){ vec3 c = mix(vec3(0.012,0.010,0.035), texture2D(map, vUv).rgb * vec3(0.30,0.16,0.18), vK > 0.5 && vK < 3.5 ? 0.75 : 0.25); c = mix(c, vec3(0.1,0.3,0.6), uIce); gl_FragColor = vec4(mix(c, uOC, uOM), 1.0);\n#include <colorspace_fragment>\n}';
FB.light = { L: new T.Vector3(.45, .8, .5).normalize(), lit: new T.Color(1.04, 1.02, 1), shade: new T.Color(.56, .56, .84), rim: new T.Color(.55, .6, .7), res: new T.Vector2(390, 844), out: { value: 1.6 }, bounce: { value: new T.Color(.42, .4, .4) }, t: { value: 0 } };

const eu = new T.Euler(), qI = new T.Quaternion(), q2 = new T.Quaternion(), one = new T.Vector3(1, 1, 1), W = Array.from({ length: 13 }, () => new T.Matrix4()), Q = Array.from({ length: 13 }, () => new T.Quaternion()), mt = new T.Matrix4(), pv = new T.Vector3();
// o: {body: 머리·체형, kit, trim, dye(머리색), num, label, eye, tan, goggles, scale, hi}
FB.makePlayer = o => {
  const G = geometry(o, FB.fine !== false || o.own), Glo = o.own || FB.fine === false ? null : geometry(o, false), L = FB.light, geo = o.own ? G.clone() : G; geo.morph = G.morph;
  const U = { map: { value: FB.playerTex(o) }, uB: { value: Array.from({ length: 23 }, () => new T.Matrix4()) }, uL: { value: L.L }, uLit: { value: L.lit }, uShade: { value: L.shade }, uRim: { value: L.rim }, uGlow: { value: new T.Color(0, 0, 0) }, uIce: { value: 0 }, uFlash: { value: 0 }, uAmb: { value: 0 }, uTrim: { value: new T.Color(o.trim) }, uDark: { value: new T.Color(mixHex(o.kit, '#000000', .35)) }, uSide: { value: !o.pat || o.pat === 'side' ? 1 : 0 }, uFoil: { value: o.foil || 0 }, uT: FB.light.t };
  const UO = { map: U.map, uB: U.uB, uIce: U.uIce, uO: L.out, uRes: { value: L.res }, uOC: { value: new T.Color(1, 1, 1) }, uOM: { value: 0 } };
  const mat = new T.ShaderMaterial({ uniforms: U, vertexShader: VS, fragmentShader: FS, side: T.DoubleSide, ...(o.goggles === 'sport' ? { blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor } : {}) }), mo = new T.ShaderMaterial({ uniforms: UO, vertexShader: VO, fragmentShader: FO, side: T.BackSide });
  const mesh = new T.Mesh(geo, mat), ol = new T.Mesh(geo, mo), root = new T.Group(); mesh.frustumCulled = ol.frustumCulled = false; root.add(mesh, ol); root.scale.setScalar(o.scale || 1);
  const cur = new Float32Array(PN), me = {
    root, mesh, ol, U, UO, cur, o, glow: U.uGlow.value, W: Array.from({ length: 13 }, () => new T.Matrix4()), foot: 0,
    apply(p, k = 1) { for (const i of [0, 1, 2, 42]) cur[i] += Math.round((p[i] - cur[i]) / (2 * Math.PI)) * 2 * Math.PI; for (let i = 0; i < PN; i++) cur[i] += (p[i] - cur[i]) * k; },
    update(x = 0, y = 0, z = 0, h = 0) {
      for (let i = 0; i < NB; i++) { Q[i].setFromEuler(eu.set(cur[i * 3], cur[i * 3 + 1], cur[i * 3 + 2])); pv.copy(OFF[i]); if (!i) { pv.x += cur[39] * HIP; pv.y += cur[40] * HIP; pv.z += cur[41] * HIP; } mt.compose(pv, Q[i], one); if (PARENT[i] < 0) W[i].copy(mt); else W[i].multiplyMatrices(W[PARENT[i]], mt); }
      // 발이 바닥을 뚫지 않게 (낮은 쪽 발 기준)
      let low = 9; for (const [b, z0] of [[9, .12], [9, -.06], [12, .12], [12, -.06]]) { pv.set(0, -.1, z0).applyMatrix4(W[b]); if (pv.y < low) low = pv.y; } pv.set(0, .1, 0).applyMatrix4(W[2]); const lift = low < 0 ? -low : 0; me.lift = lift;
      const u = U.uB.value; for (let i = 0; i < 13; i++) { u[i].multiplyMatrices(W[i], i === 2 ? (o.kid ? HEADK : o.type ? HEADT : HEADM) : INV[i]); me.W[i].copy(W[i]); }
      HELP.forEach(([p, c], i) => { q2.copy(Q[c]); if (QD[c]) q2.multiply(QD[c]); q2.slerp(qI, .5); mt.compose(OFF[c], q2, one); u[13 + i].multiplyMatrices(W[p], mt).multiply(QD[c] ? INV_T[c] : INV[13 + i]); });
      root.position.set(x, y + lift * (o.scale || 1), z); root.rotation.y = h + cur[42];
    },
    lod(d) { if (Glo) { const q = d > 10.5 ? Glo : G; if (mesh.geometry !== q) mesh.geometry = ol.geometry = q; } }, // 멀리 있는 선수는 가벼운 모델로
    at(b, v, off) { v.set(...(off || [0, 0, 0])); if (b === 2) v.multiplyScalar(o.kid ? HEAD * 1.2 : HEAD); return v.applyMatrix4(me.W[b]).applyMatrix4(root.matrixWorld); },
    hands(v) { me.at(4, v, [0, -.3, .02]); return v.add(me.at(6, hv, [0, -.3, .02])).multiplyScalar(.5); }, // 두 손바닥의 한가운데 = 잡은 볼의 중심
    // 표정: {2: 화남, 3: 웃음, 10: 눈 감기, 23: 입 벌림} (0~1). own: true 로 만든 선수만
    face(e) { if (!o.own) return; const P = geo.attributes.position.array, P0 = G.attributes.position.array; for (const m of geo.morph) for (let i = 0; i < m.n * 3; i++) { let v = P0[m.v * 3 + i]; for (const k in e) v += m.t[k][i] / 160000 * e[k]; P[m.v * 3 + i] = v; } geo.attributes.position.needsUpdate = true; },
    dispose() { if (o.own) geo.dispose(); mat.dispose(); mo.dispose(); }
  };
  return me;
};
const hv = new T.Vector3(), HEAD = 1.13, HEADT = new T.Matrix4().makeScale(1.07, 1.07, 1.07).multiply(INV[2]), HEADM = new T.Matrix4().makeScale(HEAD, HEAD, HEAD).multiply(INV[2]), HEADK = new T.Matrix4().makeScale(HEAD * 1.2, HEAD * 1.2, HEAD * 1.2).multiply(INV[2]); // 만화 비율: 머리를 조금 크게. 어린 시절은 더 크게
const INV_T = { 3: inv(REST[3]), 5: inv(REST[5]) };
FB.LOOK = { // 우리 팀 다섯 명: type = 얼굴형·체형, hairType = 머리 모양
  BY: { type: 'BY', hairType: 'cha', dye: '#1d1f29', eye: '#46302a', tan: '#fae3c8', num: 9 }, HY: { type: 'HY', hairType: 'lee', dye: '#23242c', eye: '#46302a', num: 11, goggles: 'sport', shoe: '#2a2d3a' }, KIRA: { type: 'KIRA', hairType: 'jo', dye: '#2a2422', eye: '#46302a', num: 10, goggles: 'round', shoe: '#23305c' },
  JW: { type: 'JW', hairType: 'park', dye: '#2e2624', eye: '#46302a', num: 8, shoe: '#eef1f7' }, JAY: { type: 'JAY', hairType: 'no', dye: '#1c1d24', eye: '#503626', num: 1, shoe: '#eef1f7', tan: '#fdeedd' } };

// ---- 자세·동작 ----
//   P({관절: [x, y, z]}) — 다리는 x 가 음수면 앞으로, 무릎(sL·sR)은 양수면 접힘, 팔꿈치(fL·fR)는 음수면 앞으로 접힘, 왼팔 z 양수 = 옆으로 벌림
const P = o => { const a = new Float32Array(PN); for (const k in o) { if (k === 'p') a.set(o.p, 39); else a.set(Array.isArray(o[k]) ? o[k] : [o[k], 0, 0], B[k] * 3); } return a; };
const PAIR = [[B.aL, B.aR], [B.fL, B.fR], [B.tL, B.tR], [B.sL, B.sR], [B.oL, B.oR]];
const mirror = a => {
  const m = new Float32Array(a), f = (d, s) => { m[d * 3] = a[s * 3]; m[d * 3 + 1] = -a[s * 3 + 1]; m[d * 3 + 2] = -a[s * 3 + 2]; };
  PAIR.forEach(([l, r]) => { f(l, r); f(r, l); }); [0, 1, 2].forEach(i => f(i, i)); m[39] = -a[39]; m[42] = -a[42];
  return m;
};
const READY = { hips: .12, chest: .14, head: -.2, aL: [.12, .22, .34], fL: -.62, aR: [.12, -.22, -.34], fR: -.62, tL: [-.42, 0, .14], sL: .62, oL: -.18, tR: [-.42, 0, -.14], sR: .62, oR: -.18, p: [0, -.05, 0] };
const tmp = new Float32Array(PN), PI = Math.PI;
// 볼을 두 손으로 잡는 팔 (양 손바닥 사이가 정확히 볼 하나 너비가 되도록 계산한 각도): 가슴에 안기 · 얼굴 앞에서 잡기 · 머리 위로 뻗어 잡기
const both = (a, f) => ({ aL: a, aR: [a[0], -a[1], -a[2]], fL: [f[0], 0, f[1]], fR: [f[0], 0, -f[1]] }), HOLD = both([-.12, -.16, .32], [-1.3, -.14]), HIGH = both([-.80, .02, .01], [-1.05, -.06]), OVER = both([-2.16, -.68, .42], [-.69, 0]);
const A = { // 동작: 길이(초) + 키프레임 [시간, 자세]
  kick: { dur: .5, keys: [[0, P(READY)], [.3, P({ hips: [.05, .35, 0], chest: [-.1, -.45, 0], aL: [-.7, 0, 1.3], fL: -.4, aR: [.8, 0, -.7], fR: -.5, tR: [.95, 0, -.15], sR: 1.5, oR: .5, tL: -.3, sL: .4, p: [0, -.04, 0] })],
    [.5, P({ hips: [-.12, -.3, 0], chest: [.25, .35, 0], aL: [.8, 0, .8], fL: -.4, aR: [-.7, 0, -.9], fR: -.3, tR: [-1.35, 0, .1], sR: .12, oR: .5, tL: [.18, 0, .05], sL: .22, p: [0, .02, 0] })], [.72, P({ hips: [-.15, -.35, 0], chest: [.2, .4, 0], aL: [.7, 0, .8], fL: -.5, aR: [-.6, 0, -.8], fR: -.4, tR: [-1.5, 0, .2], sR: .5, tL: .2, sL: .25, p: [0, .05, 0] })], [1, P(READY)]] },
  super: { dur: .85, keys: [[0, P(READY)], [.35, P({ hips: [-.35, .6, 0], chest: [-.35, -.6, 0], aL: [-1.6, 0, 1.5], fL: -.2, aR: [1.2, 0, -1.2], fR: -.3, tR: [1.5, 0, -.3], sR: 1.9, oR: .6, tL: -.5, sL: .9, p: [0, .55, 0] })],
    [.55, P({ hips: [.2, -.6, .2], chest: [.45, .5, 0], aL: [1.2, 0, 1], fL: -.3, aR: [-1.2, 0, -1.2], fR: -.2, tR: [-1.7, 0, .2], sR: .05, oR: .6, tL: [.5, 0, .1], sL: .9, p: [0, .5, 0] })], [.8, P({ hips: [.25, -.5, .1], chest: [.4, .3, 0], aL: [1, 0, 1], aR: [-1, 0, -1], tR: -1.2, sR: .6, tL: -.5, sL: 1.1, p: [0, -.12, 0] })], [1, P(READY)]] },
  pass: { dur: .34, keys: [[0, P(READY)], [.3, P({ hips: [.08, .2, 0], chest: [.05, -.25, 0], aL: [-.3, 0, .8], fL: -.6, aR: [.5, 0, -.6], fR: -.6, tR: [.55, .5, -.2], sR: .8, tL: -.3, sL: .45, p: [0, -.04, 0] })], [.55, P({ hips: [.05, -.1, 0], chest: [.12, .2, 0], aL: [.4, 0, .7], fL: -.6, aR: [-.3, 0, -.7], fR: -.6, tR: [-.85, .6, -.1], sR: .2, tL: [0, 0, .05], sL: .3, p: [0, -.02, 0] })], [1, P(READY)]] },
  throw: { dur: .55, keys: [[0, P({ ...READY, ...HOLD })], [.4, P({ hips: [-.1, -.5, 0], chest: [-.25, -.5, 0], aR: [-2.9, 0, -.4], fR: -.9, aL: [-1.2, 0, .4], fL: -.2, tL: -.7, sL: .4, tR: .3, sR: .3 })], [.62, P({ hips: [.25, .4, 0], chest: [.35, .45, 0], aR: [-1.2, 0, -.1], fR: -.1, aL: [.7, 0, .4], fL: -.6, tL: -.5, sL: .5, tR: .5, sR: .5, p: [0, -.05, 0] })], [1, P(READY)]] },
  slide: { dur: .72, keys: [[0, P(READY)], [.16, P({ hips: [-1.0, 0, .15], chest: [.35, 0, 0], head: .4, aL: [.9, 0, 1.1], fL: -.2, aR: [-.6, 0, -1.2], fR: -.3, tR: [-.62, 0, -.05], sR: .06, oR: -.3, tL: [-1.1, .3, .4], sL: 1.9, p: [0, -.58, .1] })], [.7, P({ hips: [-1.05, 0, .15], chest: [.4, 0, 0], head: .45, aL: [.9, 0, 1.1], fL: -.2, aR: [-.6, 0, -1.2], fR: -.3, tR: [-.58, 0, -.05], sR: .06, oR: -.3, tL: [-1.1, .3, .4], sL: 1.9, p: [0, -.6, .1] })], [1, P({ ...READY, p: [0, -.16, 0], sL: 1.1, sR: 1.1, tL: -.8, tR: -.8 })]] },
  fall: { dur: 1.15, keys: [[0, P(READY)], [.22, P({ hips: [1.15, 0, .2], chest: .1, head: -.5, aL: [-2.2, 0, .5], fL: -.5, aR: [-2.2, 0, -.5], fR: -.5, tL: [.2, 0, .15], sL: .8, tR: [.4, 0, -.1], sR: 1.1, p: [0, -.5, .15] })], [.36, P({ hips: [1.5, 0, .1], chest: -.15, head: -.45, aL: [-2.6, 0, .5], fL: -.7, aR: [-2.6, 0, -.5], fR: -.7, tL: [.12, 0, .15], sL: .25, tR: [.12, 0, -.1], sR: .6, p: [0, -.64, .2] })], [.62, P({ hips: [1.5, 0, 0], chest: -.2, head: -.45, aL: [-2.6, 0, .5], fL: -.7, aR: [-2.6, 0, -.5], fR: -.7, tL: [.1, 0, .15], sL: .1, tR: [.1, 0, -.1], sR: .3, p: [0, -.64, .2] })], [.84, P({ hips: .7, chest: .2, aL: -.9, aR: -.9, tL: -1.4, sL: 1.7, tR: -.1, sR: 1.6, p: [0, -.36, 0] })], [1, P(READY)]] },
  hop: { dur: .56, keys: [[0, P(READY)], [.16, P({ hips: .3, chest: .25, tL: -.9, sL: 1.3, tR: -.6, sR: 1.2, aL: [.5, 0, .7], aR: [.5, 0, -.7], p: [0, -.16, 0] })], [.45, P({ hips: .12, chest: .3, head: -.1, aL: [-.5, 0, 1.4], fL: -.6, aR: [-.5, 0, -1.4], fR: -.6, tL: [-1.35, 0, .2], sL: 1.55, tR: [-1.0, 0, -.2], sR: 1.75, p: [0, .42, 0] })], [.8, P({ hips: .2, chest: .22, aL: [.1, 0, .8], aR: [.1, 0, -.8], tL: -.75, sL: .9, tR: -.4, sR: .8, p: [0, -.08, 0] })], [1, P(READY)]] },
  stumble: { dur: .8, keys: [[0, P(READY)], [.3, P({ hips: [-.4, .5, .35], chest: [.1, .5, .2], head: [.1, .5, 0], aL: [-1, 0, 1.6], fL: -.3, aR: [-.6, 0, -1.7], fR: -.3, tL: [-.7, 0, .3], sL: .4, tR: [.5, 0, -.2], sR: .8, p: [0, -.08, 0] })], [.65, P({ hips: [.3, -.3, -.25], chest: .3, aL: [.6, 0, 1.4], aR: [-1, 0, -1.4], tL: [.4, 0, .2], sL: .8, tR: [-.8, 0, -.3], sR: .6, p: [0, -.12, 0] })], [1, P(READY)]] },
  dive: { dur: .95, keys: [[0, P(READY)], [.09, P({ hips: [.1, 0, -.35], chest: .2, ...HIGH, tL: -.9, sL: 1.3, tR: -.7, sR: 1.2, p: [0, -.2, 0] })], [.24, P({ hips: [0, 0, -1.3], chest: [0, 0, -.12], head: [0, .2, .25], ...OVER, tL: [.15, 0, .3], sL: .35, tR: [-.35, 0, -.05], sR: .75, p: [0, .1, 0] })], [.6, P({ hips: [0, 0, -1.55], chest: [0, 0, -.05], head: [0, .2, .3], ...OVER, tL: [.1, 0, .2], sL: .3, tR: [-.5, 0, 0], sR: .9, p: [0, -.62, 0] })], [.8, P({ hips: [.3, 0, -1.3], chest: .2, ...HOLD, tL: -.8, sL: 1.2, tR: -.9, sR: 1.3, p: [0, -.55, 0] })], [1, P({ ...READY, ...HOLD })]] },
  kblock: { dur: .8, keys: [[0, P(READY)], [.16, P({ hips: [.12, 0, 0], chest: .16, aL: [-.5, 0, 1.0], fL: -.35, aR: [-.5, 0, -1.0], fR: -.35, tL: [-.75, 0, .35], sL: 1.0, tR: [-.6, 0, -.35], sR: 1.0, p: [0, -.2, 0] })], [.4, P({ hips: [.06, .12, 0], chest: [.02, -.1, 0], head: -.06, aL: [-.42, 0, 1.38], fL: -.12, aR: [-.42, 0, -1.38], fR: -.12, tL: [-1.05, 0, .82], sL: .95, tR: [-.1, 0, -.42], sR: 1.85, oR: .5, p: [0, -.5, 0] })], [.7, P({ hips: [.08, .12, 0], chest: [.04, -.1, 0], head: -.04, aL: [-.4, 0, 1.3], fL: -.15, aR: [-.4, 0, -1.3], fR: -.15, tL: [-1.05, 0, .8], sL: 1.0, tR: [-.1, 0, -.42], sR: 1.85, oR: .5, p: [0, -.5, 0] })], [1, P(READY)]] }, // 1대1 막기: 한 무릎을 세우고 두 팔을 벌려 몸을 크게
  catch: { dur: .5, keys: [[0, P(READY)], [.3, P({ hips: .1, chest: .1, ...HIGH, tL: -.5, sL: .7, tR: -.5, sR: .7, p: [0, -.08, 0] })], [1, P({ ...READY, ...HOLD })]] },
  header: { dur: .62, hit: .5, keys: [[0, P(READY)], [.28, P({ hips: [-.25, 0, 0], chest: [-.35, 0, 0], head: -.35, aL: [.5, 0, 1.2], fL: -.7, aR: [.5, 0, -1.2], fR: -.7, tL: [.35, 0, .1], sL: 1.1, tR: [.1, 0, -.1], sR: .9, p: [0, .42, 0] })], [.5, P({ hips: [.3, 0, 0], chest: [.5, 0, 0], head: .35, aL: [.9, 0, .8], fL: -.6, aR: [.9, 0, -.8], fR: -.6, tL: [-.5, 0, .1], sL: .5, tR: [-.3, 0, -.1], sR: .5, p: [0, .46, 0] })], [.75, P({ ...READY, p: [0, -.12, 0] })], [1, P(READY)]] },
  poke: { dur: .5, hit: .42, keys: [[0, P(READY)], [.42, P({ hips: [-.12, -.35, .1], chest: [.3, .3, 0], aL: [.3, 0, 1.3], fL: -.4, aR: [.4, 0, -1.2], fR: -.4, tL: [-.15, 0, .15], sL: 1.0, tR: [-1.12, 0, -.05], sR: .1, oR: .2, p: [0, -.2, .12] })], [.6, P({ hips: [-.1, -.3, .1], chest: [.3, .25, 0], aL: [.3, 0, 1.2], fL: -.4, aR: [.4, 0, -1.1], fR: -.4, tL: [-.15, 0, .15], sL: 1.0, tR: [-1.05, 0, -.05], sR: .15, oR: .1, p: [0, -.2, .1] })], [1, P(READY)]] },
  wall: { dur: .75, keys: [[0, P(READY)], [.3, P({ hips: [-.2, 0, .5], chest: [.1, 0, .1], aL: [-.4, 0, 2.2], fL: -.3, aR: [.2, 0, -1.4], fR: -.4, tL: [-.7, 0, .75], sL: .15, tR: [.1, 0, -.2], sR: .9, p: [0, -.22, 0] })], [.65, P({ hips: [-.3, 0, .9], chest: [.1, 0, .1], aL: [-.4, 0, 2.2], fL: -.3, aR: [.2, 0, -1.2], fR: -.6, tL: [-.6, 0, .6], sL: .1, tR: [-.2, 0, .1], sR: 1.2, p: [0, -.5, 0] })], [1, P({ ...READY, p: [0, -.16, 0], sL: 1.1, sR: 1.1, tL: -.8, tR: -.8 })]] },
  // 개인기
  step: { dur: .46, keys: [[0, P(READY)], [.25, P({ hips: [.15, -.3, -.2], chest: [.1, .35, -.15], aL: [.2, 0, 1.1], fL: -.7, aR: [.1, 0, -.9], fR: -.7, tL: [-.9, 0, .7], sL: .6, tR: -.45, sR: .75, p: [.05, -.1, 0] })], [.55, P({ hips: [.15, .3, .25], chest: [.1, -.35, .2], aL: [.1, 0, .9], fL: -.7, aR: [.2, 0, -1.1], fR: -.7, tL: -.45, sL: .8, tR: [-.9, 0, -.7], sR: .55, p: [-.08, -.12, 0] })], [1, P({ ...READY, hips: .35 })]] },
  sole: { dur: .32, keys: [[0, P(READY)], [.5, P({ hips: [0, 0, -.18], chest: .1, aL: [0, 0, 1], fL: -.6, aR: [0, 0, -.8], fR: -.6, tL: [-.65, 0, .4], sL: .6, oL: -.3, tR: -.35, sR: .6, p: [.04, -.06, 0] })], [1, P(READY)]] },
  vturn: { dur: .4, keys: [[0, P(READY)], [.35, P({ hips: [-.25, .3, 0], chest: .3, aL: [-.6, 0, 1], aR: [.4, 0, -1], fL: -.6, fR: -.6, tR: [-1, 0, 0], sR: .3, oR: -.4, tL: -.2, sL: .6, p: [0, -.1, -.05] })], [.7, P({ hips: [.2, -1.2, 0], chest: [.1, -.4, 0], aL: [.4, 0, .9], aR: [-.4, 0, -.9], fL: -.8, fR: -.8, tR: .4, sR: 1, tL: -.5, sL: .7, p: [0, -.12, 0] })], [1, P(READY)]] },
  croq: { dur: .3, keys: [[0, P(READY)], [.5, P({ hips: [.15, 0, .28], chest: [0, 0, -.2], aL: [0, 0, 1.2], fL: -.5, aR: [0, 0, -1], fR: -.5, tL: [-.5, 0, -.35], sL: .5, tR: [-.3, 0, -.55], sR: .4, p: [0, .06, 0] })], [1, P(READY)]] },
  elas: { dur: .42, keys: [[0, P(READY)], [.35, P({ hips: [.1, .35, .22], chest: [.1, -.3, .15], aL: [0, 0, 1.2], fL: -.6, aR: [.2, 0, -1], fR: -.5, tR: [-.8, 0, -.75], sR: .35, tL: -.45, sL: .75, p: [-.06, -.1, 0] })], [.65, P({ hips: [.15, -.35, -.2], chest: [.1, .3, -.15], aL: [.2, 0, 1], fL: -.6, aR: [0, 0, -1.1], fR: -.5, tR: [-.85, 0, .45], sR: .4, tL: -.4, sL: .7, p: [.06, -.08, 0] })], [1, P({ ...READY, hips: .35 })]] },
  mars: { dur: .56, keys: [[0, P(READY)], [.25, P({ hips: [.05, 0, 0], aL: [0, 0, 1.5], aR: [0, 0, -1.5], fL: -.4, fR: -.4, tR: -.8, sR: .7, tL: -.2, sL: .4 })], [.6, P({ hips: [.05, 0, 0], aL: [0, 0, 1.6], aR: [0, 0, -1.6], fL: -.3, fR: -.3, tL: -.7, sL: .8, tR: .2, sR: .6 })], [1, P(READY)]] },
  // 세리머니
  fist: { dur: 2.4, keys: [[0, P(READY)], [.12, P({ ...READY, p: [0, -.18, 0], tL: -.9, sL: 1.3, tR: -.9, sR: 1.3, aR: [.5, 0, -.3], fR: -1.9 })], [.24, P({ chest: -.2, head: -.25, aR: [-2.9, 0, -.15], fR: -.2, aL: [.2, 0, .5], fL: -1.7, tL: -.6, sL: 1.2, tR: .1, sR: .5, p: [0, .5, 0] })], [.4, P({ hips: .1, chest: .1, aR: [-2.4, 0, -.2], fR: -1.2, aL: [.2, 0, .4], fL: -1.7, tL: -.5, sL: .9, tR: -.5, sR: .9, p: [0, -.12, 0] })], [.55, P({ chest: -.15, head: -.2, aR: [-2.95, 0, -.1], fR: -.1, aL: [.2, 0, .4], fL: -1.7, tL: [-.1, 0, .2], tR: [-.1, 0, -.2], sL: .1, sR: .1 })], [1, P({ chest: -.15, head: -.2, aR: [-2.95, 0, -.1], fR: -.1, aL: [.2, 0, .4], fL: -1.7, tL: [-.1, 0, .2], tR: [-.1, 0, -.2], sL: .1, sR: .1 })]] },
  flip: { dur: 1.5, keys: [[0, P(READY)], [.18, P({ hips: .3, chest: .3, aL: [.9, 0, .3], aR: [.9, 0, -.3], tL: -1, sL: 1.5, tR: -1, sR: 1.5, p: [0, -.24, 0] })], [.34, P({ hips: -1.4, aL: [-2.8, 0, .3], aR: [-2.8, 0, -.3], tL: -.8, sL: 1, tR: -.8, sR: 1, p: [0, .9, 0] })], [.5, P({ hips: -3.5, chest: .4, aL: -1.2, aR: -1.2, tL: -1.8, sL: 2, tR: -1.8, sR: 2, p: [0, 1.15, 0] })], [.66, P({ hips: -5.6, aL: [-1, 0, .8], aR: [-1, 0, -.8], tL: -.6, sL: .8, tR: -.6, sR: .8, p: [0, .5, 0] })], [.76, P({ hips: -6.1, chest: .3, aL: [-1.2, 0, .9], aR: [-1.2, 0, -.9], tL: -1, sL: 1.4, tR: -1, sR: 1.4, p: [0, -.2, 0] })], [1, P({ hips: -6.283, chest: -.15, aL: [-.2, 0, 2.5], aR: [-.2, 0, -2.5], tL: [0, 0, .2], tR: [0, 0, -.2] })]] },
  sad: { dur: 3, keys: [[0, P({ hips: .1, chest: .4, head: .5, aL: [.1, 0, .12], aR: [.1, 0, -.12], tL: -.1, sL: .15, tR: -.1, sR: .15 })], [1, P({ hips: .1, chest: .45, head: .6, aL: [.1, 0, .12], aR: [.1, 0, -.12], tL: -.1, sL: .15, tR: -.1, sR: .15 })]] }
};
// 모션캡처 동작 얹기: 실제 축구 킥·스핀·페인트. 시작과 끝은 준비 자세로 이어 붙임
const MC = FB.MOCAP, dec = k => { const a = new Float32Array(PN); k.forEach((v, i) => { a[i] = v / 100; }); return a; };
// 모션캡처의 팔은 손이 배 앞으로 모이는 편이라 팔꿈치 비틀림을 줄이고 바깥으로 연다
const openArms = a => { for (const [u, f, s] of [[B.aL, B.fL, 1], [B.aR, B.fR, -1]]) { a[f * 3 + 1] *= .2; a[f * 3 + 2] *= .2; a[f * 3] = Math.max(-1.5, a[f * 3]); a[u * 3 + 1] = s * Math.max(.12, s * a[u * 3 + 1] * .4 + .1); a[u * 3 + 2] = s * Math.max(.3, s * a[u * 3 + 2]); } };
const mocap = (name, src, dur, head = .1, tail = .16, fix) => {
  const K = MC[src].k.map(dec), n = K.length - 1, R0 = P(READY), end = K[n];
  if (fix) K.forEach((a, i) => fix(a, i / n)); K.forEach(openArms);
  A[name] = { dur, lin: true, hit: MC[src].hit ? head + (1 - head - tail) * MC[src].hit : 0, keys: [[0, R0], ...K.map((a, i) => [head + (1 - head - tail) * i / n, a]), [1, (() => { const e = new Float32Array(R0); e[42] = end[42]; return e; })()]] };
};
const pump = k => (a, u) => { a[39] = 0; a[B.aL * 3 + 2] += .25 * k; a[B.aR * 3 + 2] -= .25 * k; a[B.tR * 3] *= 1 + .22 * k; }; // 팔·차는 다리를 조금 더 크게 (만화적 과장)
mocap('kick', 'shot', .62, .06, .2, pump(1)); mocap('cross', 'cross', .62, .06, .2, pump(.8)); mocap('pass', 'pass', .42, .08, .2, pump(.4));
mocap('mars', 'mars', .74, .05, .1); mocap('feint', 'feint', .62, .08, .12);
const CYC = { sprint: MC.sprint.k.map(dec), jog: MC.jog.k.map(dec) };
const cyc = (o, K, u) => { const f = (u - Math.floor(u)) * K.length, i = f | 0, a = K[i], b = K[(i + 1) % K.length], t = f - i; for (let j = 0; j < PN; j++) o[j] = a[j] + (b[j] - a[j]) * t; return o; };
const mirrored = {}, t1 = new Float32Array(PN), t2 = new Float32Array(PN);
FB.ANIMS = A;
FB.pose = {
  ready: P(READY), mirror,
  sample(name, k, flip) {
    let a = A[name].keys;
    if (flip) a = mirrored[name] || (mirrored[name] = a.map(([t, p]) => [t, mirror(p)]));
    let i = 0; while (i < a.length - 2 && k > a[i + 1][0]) i++;
    const [t0, p0] = a[i], [t1, p1] = a[i + 1], u = A[name].lin ? clamp((k - t0) / (t1 - t0), 0, 1) : smooth((k - t0) / (t1 - t0));
    for (let j = 0; j < PN; j++) tmp[j] = p0[j] + (p1[j] - p0[j]) * u;
    return tmp;
  },
  // 이동: k = 0 서 있기 → 1 전력 질주 (모션캡처 조깅·질주를 섞음), back = 뒷걸음
  move(ph, k, time, seed, back) {
    const R = FB.pose.ready, w = Math.min(1, k * 1.8), br = Math.sin(time * 2.4 + seed) * (1 - w), a = tmp, u = (back ? -ph : ph) / (2 * PI);
    cyc(t1, CYC.jog, u); cyc(t2, CYC.sprint, u); const q = clamp((k - .35) / .5, 0, 1), amp = lerp(.62, 1.06, clamp(k * 1.1, 0, 1));
    for (let j = 0; j < PN; j++) { let v = t1[j] + (t2[j] - t1[j]) * q; if (j >= B.aL * 3 && j < 39) v *= amp; a[j] = R[j] + (v - R[j]) * w; }
    const sw = clamp((a[B.tL * 3] - a[B.tR * 3]) / 1.25, -1, 1), f = lerp(.5, .92, k), A = (s, i, j) => { // 팔: 반대쪽 다리와 함께 앞뒤로만 흔들고, 팔꿈치는 접어 옆구리 밖에 둔다
      const v = sw * s; a[i * 3] = lerp(a[i * 3], .14 - v * f * (v > 0 ? .8 : 1), w); a[i * 3 + 1] = lerp(a[i * 3 + 1], s * .16, w); a[i * 3 + 2] = lerp(a[i * 3 + 2], s * (.24 + .1 * k), w); a[j * 3] = lerp(a[j * 3], -lerp(.8, 1.5, k) - v * .22, w); a[j * 3 + 1] = a[j * 3 + 2] = 0; }; A(1, B.aL, B.fL); A(-1, B.aR, B.fR); a[4] = lerp(a[4], -sw * .16 * (.4 + k), w);
    a[3] += br * .03; a[B.aL * 3] += br * .05; a[B.aR * 3] += br * .05; a[40] += br * .012; if (back) a[0] = lerp(a[0], -.05, w);
    return a;
  },
  // 볼을 달고 뛰기: 자세를 낮추고 팔로 균형을 잡으며, 걸음마다 앞발로 볼을 툭 민다. lean = 좌우 기울기, low = 수비와 맞섰을 때 1
  dribble(ph, k, time, seed, lean = 0, low = 0) {
    const a = FB.pose.move(ph, k * .86, time, seed), w = clamp(k * 2, 0, 1), s = Math.sin(ph), c = Math.cos(ph);
    a[0] = lerp(a[0], .2 + .1 * low, .6); a[1] += s * .16 * w; a[2] += lean * .28; a[3] = lerp(a[3], .18 + .16 * low, .6); a[5] -= lean * .16; a[6] = lerp(a[6], .12, .75); // 시선은 볼
    a[B.aL * 3 + 2] = lerp(a[B.aL * 3 + 2], .85 + .35 * low + lean * .3, .7); a[B.aR * 3 + 2] = lerp(a[B.aR * 3 + 2], -.85 - .35 * low + lean * .3, .7); a[B.fL * 3] = lerp(a[B.fL * 3], -.75, .4); a[B.fR * 3] = lerp(a[B.fR * 3], -.75, .4);
    const t = Math.max(0, c) ** 3 * w, q = Math.max(0, -c) ** 3 * w; // 볼 터치 순간: 발을 뻗고 발끝을 안쪽으로
    a[B.tL * 3] -= .28 * t; a[B.sL * 3] = lerp(a[B.sL * 3], .22, t * .8); a[B.tL * 3 + 1] -= .3 * t; a[B.tR * 3] -= .28 * q; a[B.sR * 3] = lerp(a[B.sR * 3], .22, q * .8); a[B.tR * 3 + 1] += .3 * q;
    const d = low * .5 + .28; a[40] -= .07 * d * 2; a[B.tL * 3] -= .3 * d; a[B.sL * 3] += .55 * d; a[B.tR * 3] -= .3 * d; a[B.sR * 3] += .55 * d;
    return a;
  },
  // 수비 자세: 무릎을 굽히고 팔을 벌려 상대를 보며 잔걸음
  guard(ph, k, time, seed) {
    const a = FB.pose.move(ph, Math.min(.4, k), time, seed), b = Math.sin(time * 9 + seed) * .03; a[0] = .22; a[3] = .25; a[6] = -.3; a[40] = -.13 + Math.abs(b);
    a[B.aL * 3] = lerp(a[B.aL * 3], -.25, .7); a[B.aR * 3] = lerp(a[B.aR * 3], -.25, .7); a[B.aL * 3 + 2] = .95; a[B.aR * 3 + 2] = -.95; a[B.fL * 3] = a[B.fR * 3] = -.75; a[B.aL * 3 + 1] = .3; a[B.aR * 3 + 1] = -.3;
    a[B.tL * 3] -= .35; a[B.tR * 3] -= .35; a[B.sL * 3] += .5; a[B.sR * 3] += .5; a[B.tL * 3 + 2] += .16; a[B.tR * 3 + 2] -= .16; return a;
  },
  carry(m, c) { const a = m.slice(); for (const k of ['aL', 'aR', 'fL', 'fR']) for (let i = 0; i < 3; i++) a[B[k] * 3 + i] = c[B[k] * 3 + i]; return a; }, // 볼을 안고 걷기: 다리는 걷고 팔은 볼을 감싼다
  plane(ph) { const a = FB.pose.move(ph, .75, 0, 0), t = Math.sin(ph * .5) * .3; a[B.aL * 3] = a[B.aR * 3] = 0; a[B.aL * 3 + 2] = 1.5 + t; a[B.aR * 3 + 2] = -1.5 + t; a[B.fL * 3] = a[B.fR * 3] = -.05; a[2] = t * .5; return a; },
  dance(t) {
    const b = t * 7, s = Math.sin(b), c = Math.cos(b), a = tmp; a.set(FB.pose.ready);
    a[1] = s * .35; a[2] = s * .16; a[4] = -s * .5; a[7] = s * .3; a[39] = s * .07; a[40] = -.06 - Math.abs(c) * .07;
    const up = Math.sin(b * .5) > 0; a[B.aL * 3] = -2.1 - s * .5; a[B.aL * 3 + 2] = .5; a[B.fL * 3] = -1 - c * .5; a[B.aR * 3] = -2.1 + s * .5; a[B.aR * 3 + 2] = -.5; a[B.fR * 3] = -1 + c * .5;
    a[B.tL * 3] = -.5 - (up ? Math.max(0, s) * .6 : 0); a[B.sL * 3] = .8; a[B.tR * 3] = -.5 - (up ? 0 : Math.max(0, -s) * .6); a[B.sR * 3] = .8;
    return a;
  }
};

// ---- 볼 ----
// 차는 순간 발이 닿는 자리 [옆, 높이, 앞] (오른발 기준. 왼발은 옆을 뒤집음). 왼발잡이는 BY 자리뿐
FB.CONTACT = { kick: [.39, .2, .3], super: [.17, 1.02, .84], pass: [.43, .2, .38], cross: [.5, .2, .36] };
FB.lefty = slot => slot === 'BY';
const ballTex = {}; // 정오각형 12장 + 정육각형 20장. 색 + 조각이 부푼 높이(이음매는 움푹)를 함께 굽는다
function ballMap(skin) {
  const key = skin.a + skin.b; if (ballTex[key]) return ballTex[key]; const w = 768, h = 384, D = new Uint8Array(w * h * 4), g = (1 + Math.sqrt(5)) / 2, F = [];
  for (const [a, b, d] of [[0, 1, g], [0, -1, g], [0, 1, -g], [0, -1, -g]]) for (const v of [[a, b, d], [b, d, a], [d, a, b]]) F.push([...v.map(q => q / Math.hypot(1, g)), 2.3274, 1]);
  const f = 1 / g; for (const x of [-1, 1]) for (const y of [-1, 1]) { for (const z of [-1, 1]) F.push([x / Math.sqrt(3), y / Math.sqrt(3), z / Math.sqrt(3), 2.2673, 0]); for (const v of [[x * f, 0, y * g], [0, y * g, x * f], [y * g, x * f, 0]]) F.push([...v.map(q => q / Math.sqrt(3)), 2.2673, 0]); }
  const rgb = c => { const n = parseInt(c.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; }, A = rgb(skin.a), B = rgb(skin.b);
  for (let j = 0; j < h; j++) { const v = (j + .5) / h * PI, sv = Math.sin(v), y = Math.cos(v); for (let i = 0; i < w; i++) { const u = (i + .5) / w * PI * 2, x = -Math.cos(u) * sv, z = Math.sin(u) * sv; let m1 = 0, m2 = 0, p = 0; for (const q of F) { const d = (q[0] * x + q[1] * y + q[2] * z) / q[3]; if (d > m1) { m2 = m1; m1 = d; p = q[4]; } else if (d > m2) m2 = d; }
    const e = Math.min(1, (m1 - m2) / .05), seam = clamp((m1 - m2 - .003) / .006, 0, 1), C = p ? B : A, k = ((h - 1 - j) * w + i) * 4, s = .45 + .55 * seam; D[k] = C[0] * s; D[k + 1] = C[1] * s; D[k + 2] = C[2] * s; D[k + 3] = 255 * (.25 * seam + .75 * Math.sqrt(1 - (1 - e) * (1 - e))); } }
  const t = new T.DataTexture(D, w, h); t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.wrapS = T.RepeatWrapping; t.anisotropy = 4; t.needsUpdate = true; return ballTex[key] = t;
}
const BALLR = .13; // 실제 풋살공 비율에 가깝게 (자리 계산은 예전처럼 중심 높이 .2 기준이라 그만큼 내려 놓는다)
FB.makeBall = skin => {
  const g2 = new T.Group(), L = FB.light, m = new T.Mesh(new T.SphereGeometry(BALLR, 40, 28), new T.ShaderMaterial({ uniforms: { map: { value: ballMap(skin) }, uL: { value: L.L }, uLit: { value: L.lit }, uS: { value: L.shade }, uG: L.bounce },
    vertexShader: 'varying vec2 vUv; varying vec3 vN, vT, vP; void main(){ vUv = uv; vN = mat3(modelMatrix) * normal; vT = mat3(modelMatrix) * vec3(normal.z, 0.0, -normal.x); vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform sampler2D map; uniform vec3 uL, uLit, uS, uG; varying vec2 vUv; varying vec3 vN, vT, vP; vec3 lin(vec3 c){ return pow(c, vec3(2.2)); }
void main(){ vec4 t = texture2D(map, vUv); vec2 e = vec2(1.0 / 768.0, 1.0 / 384.0); float hx = texture2D(map, vUv + vec2(e.x, 0.0)).a - texture2D(map, vUv - vec2(e.x, 0.0)).a, hy = texture2D(map, vUv + vec2(0.0, e.y)).a - texture2D(map, vUv - vec2(0.0, e.y)).a;
 vec3 n0 = normalize(vN), T1 = normalize(vT + 1e-5), B1 = cross(T1, n0); vec3 N = normalize(n0 + T1 * hx * 0.9 + B1 * hy * 0.9), Vw = normalize(cameraPosition - vP), H = normalize(uL + Vw); float d = dot(N, uL), v = max(dot(N, Vw), 0.0);
 vec3 amb = mix(uG, uS * 0.95, N.y * 0.5 + 0.5); vec3 c = lin(t.rgb) * (amb * 0.62 + uLit * 0.98 * smoothstep(-0.12, 0.95, d)); float ao = mix(0.5, 1.0, smoothstep(-0.95, -0.1, n0.y)); c *= ao;
 c += uLit * (0.55 * pow(max(dot(N, H), 0.0), 60.0) + 0.10 * pow(max(dot(N, H), 0.0), 9.0)) * step(0.0, d + 0.1); c += uS * 0.30 * pow(1.0 - v, 3.5); gl_FragColor = vec4(c, 1.0);\n#include <colorspace_fragment>\n}` })), o = new T.Mesh(new T.SphereGeometry(BALLR + .005, 24, 16), new T.MeshBasicMaterial({ color: '#0d0f18', side: T.BackSide }));
  m.position.y = o.position.y = BALLR - .2; g2.hold = v => { g2.position.copy(v); g2.position.y += (.2 - BALLR) * g2.scale.y; }; m.material.map = null; g2.add(m, o); g2.ball = m; return g2;
};
})();
