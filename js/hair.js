// 만화풍 머리카락: 두피 덮개 위에 끝이 뾰족한 머리 가닥을 여러 층으로 겹쳐 얹는다 (원화의 다섯 가지 머리 모양)
(() => {
const FB = window.FB, PI = Math.PI, D = PI / 180, { clamp, lerp, smooth } = FB;
const YC = 1.53, RY = .101, RX = .0815, RF = .0875, RB = .0885, CZ = -.004;
// 뒤통수에서 목덜미까지 실제 살갗의 반지름(높이, 반지름). 뒷머리는 이 굴곡을 따라 안으로 말려 들어간다
const NECK = [[1.53, .0755], [1.51, .0705], [1.495, .0655], [1.48, .0555], [1.465, .0425], [1.45, .032], [1.435, .0295], [1.40, .030]];
const SIDE = [[1.53, .0785], [1.51, .0765], [1.495, .0712], [1.48, .0665], [1.465, .0635], [1.44, .060]]; // 관자놀이에서 턱까지
const skinR = (Q, y) => { for (let i = 1; i < Q.length; i++) if (y >= Q[i][0]) { const [a, b] = [Q[i - 1], Q[i]]; return lerp(b[1], a[1], clamp((y - b[0]) / (a[0] - b[0]), 0, 1)); } return Q[Q.length - 1][1]; };
// 두개골 위의 점: a = 정면 0, +X 쪽이 +90도 / f = 정수리 0, 90 이후로는 목덜미로 내려감 / r = 표면에서 띄운 거리
const skull = (a, f, r) => {
  const sa = Math.sin(a), ca = Math.cos(a), rz = lerp(RB, RF, smooth((ca + .5) / 1)); let k, y, ny; if (f <= PI / 2) { k = Math.sin(f) + .105 * Math.pow(Math.sin(2 * f), 2); y = YC + RY * Math.cos(f); ny = Math.cos(f); } else { const d = f - PI / 2; k = 1 - .2 * d * d; y = YC - d * .1; ny = -.12 * d; }
  const w = f <= PI / 2 ? 0 : smooth(clamp((Math.abs(Math.atan2(sa, ca)) / D - 96) / 26, 0, 1)), ws = f <= PI / 2 ? 0 : smooth(clamp((Math.abs(Math.atan2(sa, ca)) / D - 40) / 18, 0, 1)), t = smooth(clamp((YC - y) / (w > 0 ? .05 : .035), 0, 1)) * ws; let bx = RX * k, bz = rz * k;
  if (t > 0) { const q = lerp(skinR(SIDE, y), skinR(NECK, y), w) + lerp(.0022, .013, Math.pow(clamp((y - 1.462) / .068, 0, 1), 1.5)); bx = lerp(bx, q, t); bz = lerp(bz, q, t); ny -= .5 * w * Math.sin(PI * clamp((YC - y - .012) / .085, 0, 1)); }
  const h = Math.sqrt(Math.max(0, 1 - ny * ny)); return [sa * (bx + r * h), y + ny * r, CZ + ca * (bz + r * h)];
};
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], nrm = a => { const m = Math.hypot(...a) || 1; return a.map(v => v / m); }, mad = (p, q, k) => [p[0] + q[0] * k, p[1] + q[1] * k, p[2] + q[2] * k];
const RINGS = [[[-1, 0], [0, 1.02], [1, 0]], [[-1, 0], [-.62, .62], [-.2, .94], [.12, 1.06], [.55, .7], [1, 0], [0, -.35]]];
function build(style, fine) {
  const RING = RINGS[+fine], SEG0 = fine ? 10 : 5;
  let seed = style.seed; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647, J = v => (R() - .5) * 2 * v; const P = [], N = [], U = [], I = [];
  // 한 가닥. a·f 는 뿌리(도), da = 옆으로 쓸리는 각, len = 흘러내리는 각, w = 폭, lift = 뜨는 정도, flick = 끝이 뻗치는 정도, wave = 물결
  const lock = o => {
    const SEG = o.fine ? (fine ? 5 : 3) : SEG0, tp = o.tp || .38;
    const b0 = P.length / 3, c0 = .06 + R() * .7, pts = [], ph = R() * 6; for (let i = 0; i <= SEG + 1; i++) { const s = Math.min(1.06, i / SEG), wv = (o.wave || 0) * Math.sin(s * PI * 1.35 + ph) * s; const q = skull((o.a + o.da * Math.pow(s, 1.25) + wv) * D, (o.f + o.len * s) * D, .006 + (o.r || 0) + o.lift * Math.sin(Math.min(1, s * 1.7) * PI / 2) * (1 - (o.hug || .55) * s * s) + o.flick * Math.pow(s, 3)); q[1] += (S.crown || 0) * Math.max(0, Math.cos((o.f + o.len * s) * D)) * (o.r > .0025 ? 1 : .6); if (o.up) { q[1] += o.up * Math.sin(s * PI * .62); q[0] += (o.ux || 0) * s * s; q[2] += (o.uz || 0) * s * s; } pts.push(q); }
    for (let i = 0; i <= SEG; i++) {
      const s = i / SEG, p = pts[i], tg = nrm(sub(pts[i + 1], pts[Math.max(0, i - 1)])), out = nrm([p[0] / RX, (p[1] - YC + .03) / RY * .9, (p[2] - CZ) / RB]), sd = nrm(cross(tg, out)), up = nrm(cross(sd, tg)); const w = o.w * (s < tp ? lerp(.62, 1, smooth(s / tp)) : Math.pow(Math.max(0, 1 - (s - tp) / (1 - tp)), .82)) + .0002, th = w * .42;
      for (const [u, h] of RING) { const q = mad(mad(p, sd, u * w), up, h * th - Math.abs(u) * th * .25); P.push(...q); const nl = nrm(mad(up.map(v => v * (h < 0 ? -1 : 1)), sd, u * 1.1)); N.push(...nrm(mad(nl.map(v => v * .42), out, .85))); U.push((768 + 256 * clamp(c0 + u * .055 + .05, .01, .99)) / 1024, 1 - (258 + 252 * (o.dk ? .02 + .10 * s : .04 + .92 * s)) / 1024); }
    }
    const k = RING.length; for (let i = 0; i < SEG; i++) for (let j = 0; j < k; j++) { const a = b0 + i * k + j, b = b0 + i * k + (j + 1) % k, c = a + k, d = b + k; I.push(a, c, b, b, c, d); }
  };
  const S = style, V = S.vol, F = S.flick, FL = (a, b) => (R() < .3 ? a + b * (.6 + R() * .7) : a + b * R() * .35) * F; // 몇 가닥만 뻗친다
  if (S.cap !== 0) { // 두피 덮개: 귀와 이마 선을 피해 두른다
    const nx = 48, ny = 18, b0 = 0, line = a => { a = Math.abs(a); const L0 = (S.line || 0) * (1 - smooth((a - 34) / 24)); const st = (v, p, q) => smooth((v - p) / (q - p)); return 62 + L0 + 16 * st(a, 30, 62) + 26 * st(a, 62, 74) - 24 * st(a, 78, 90) + 0 * a + 26 * st(a, 95, 106) + 29 * st(a, 108, 146); };
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) { const a = -180 + 360 * i / nx, f = line(a) * j / ny; const p = skull(a * D, f * D, .0045 - (j === ny ? .006 : 0)); p[1] += (S.crown || 0) * .55 * Math.max(0, Math.cos(f * D)); P.push(...p); N.push(...nrm([p[0] / RX, (p[1] - YC) / RY, (p[2] - CZ) / RB])); U.push((768 + 256 * (.05 + .9 * i / nx)) / 1024, 1 - (258 + 252 * (.03 + .3 * j / ny)) / 1024); }
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const a = i * (ny + 1) + j, b = a + ny + 1; I.push(a, a + 1, b, b, a + 1, b + 1); }
  }
  const ring = (n, a0, a1, fn) => { for (let i = 0; i < n; i++) { const t = n > 1 ? i / (n - 1) : .5; fn(lerp(a0, a1, t), t, i); } };
  // 목덜미 → 귀 뒤 → 뒤통수 → 정수리 → 앞머리 순서로 겹친다
  const mid = a => (180 - a) * .16, out = a => (R() < S.wild ? F * (.004 + R() * .010) : -.001); // mid = 아래로 갈수록 가운데로 모임, out = 몇 가닥만 살짝 뻗침
  if (S.short) ring(S.nape || 13, 106, 254, a => lock({ a: a + J(4), f: 92, da: J(9), len: (S.napeLen || 60) + J(8), w: .0155 + R() * .005, r: -.002, lift: .001, flick: 0 }));
  else { // 목덜미: 짧은 잔머리가 살에 붙어 아래로 갈수록 가늘고 성글어진다
    for (const [f, n, w, l] of [[122, 15, .0052, 21], [111, 17, .0068, 24], [99, 17, .0088, 27]]) ring(n, f > 115 ? 136 : f > 105 ? 122 : 110, f > 115 ? 224 : f > 105 ? 238 : 250, a => { const e = Math.abs(a - 180) / 70; lock({ fine: 1, a: a + J(3), f: f - 12 * e * e + J(3), da: mid(a) * .5 + J(5), len: l + J(6), w: w * (1 + J(.2)), r: .0012, lift: .0022, flick: .0005 }); });
    ring(S.nape || 13, 108, 252, a => lock({ a: a + J(4), f: 74 + J(5), da: mid(a) + J(5), len: (S.napeLen || 48) - 14 * Math.pow(Math.abs(a - 180) / 72, 2) + J(9), hug: .95, w: .0115 + R() * .004, r: .0008, lift: .0035 * V, flick: out(a), wave: 3 * S.wave })); }
  const sides = () => { // 짧게 다듬은 옆머리와 귀 둘레
    for (const s of [-1, 1]) { for (const [a, f, l, w] of [[58, 62, 26, .0085], [64, 64, 30, .0078], [69, 62, 34, .008], [74, 60, 33, .008], [79, 58, 28, .009], [86, 56, 27, .010], [93, 56, 30, .0105], [100, 56, 38, .0105], [107, 57, 44, .0105], [114, 58, 48, .0105]]) lock({ hug: .98, a: s * (a + J(1.5)), f: f + J(2), da: s * (4 + J(3)), len: l, w, r: .0006, lift: .0016 * (S.sideV || 1), flick: 0 });
      for (const [a, f, l, w] of [[65, 90, 13, .0058], [69, 91, 17, .006], [73, 92, 17, .0058], [100, 92, 20, .006], [106, 98, 20, .006]]) lock({ fine: 1, a: s * a, f, da: s * J(2), len: l, w, r: .0008, lift: .001, flick: 0 }); }
    ring(S.back || 17, 96, 264, a => lock({ a: a + J(4), f: 50 + J(6), da: mid(a) * .5 + J(5), len: 52 + J(8), hug: .96, w: .0125 + R() * .004, lift: .003 * (S.sideV || 1), flick: 0, r: .0012 }));
  };
  if (S.base) { sides(); return fin(); } // 가져온 윗머리 밑에 받치는 짧은 옆·뒷머리
  if (S.two) { // 투블록: 옆은 짧고 윗머리는 풍성하게 덮어 내린다
    sides(); ring(17, 74, 286, a => lock({ a: a + J(4), f: 28 + J(6), da: mid(a) * .3 + J(9), len: (S.topLen || 36) + J(8), hug: .75, w: .016 + R() * .005, lift: .011 * V, flick: out(a), wave: 5 * S.wave, r: .003 }));
    ring(15, 10, 350, a => lock({ a: a + J(9), f: 7 + J(4), da: J(16), len: (S.topLen || 36) + 4 + J(9), hug: .7, w: .018 + R() * .007, lift: .013 * V, flick: out(a), wave: 7 * S.wave, r: .006 })); bangs(); wisps(); return fin(); }
  if (S.buzz) { ring(40, 0, 351, a => { for (const f of [16, 34, 50]) lock({ fine: 1, a: a + J(5), f: f + J(5), da: J(8), len: 15 + J(3), w: .0085, lift: .002 * V, flick: 0, r: .0014 }); }); sides(); ring(15, -46, 46, a => lock({ fine: 1, a: a + J(2), f: 60 + (S.line || 0) * .8 + J(1), da: J(4), len: -11, w: .0075, lift: .003 * V, flick: 0, r: .0008 })); return fin(); }
  if (S.afro) { const n = S.afro; for (let i = 0; i < n; i++) { const y = 1 - (i + .5) / n * 1.28, a = i * 137.508, f = Math.acos(Math.max(-1, y)) / D, aa = Math.abs(((a + 180) % 360 + 360) % 360 - 180); if (f > (aa < 52 ? 60 + (S.line || 0) : aa < 78 ? 66 : 96)) continue; lock({ a: a + J(6), f: f + J(4), da: J(34), len: 20 + J(16), hug: .1, w: .0135 + R() * .006, lift: (.020 + R() * .012) * V, flick: .004 + R() * .010, wave: 16, r: .004, tp: .55 }); } sides(); return fin(); }
  if (S.up) { // 짧게 다듬은 옆·뒤, 이마를 드러내고 가르마에서 비스듬히 넘긴 윗머리
    ring(15, 92, 268, a => lock({ a: a + J(4), f: 24 + J(5), da: mid(a) * .4 + J(8), len: 46 + J(8), hug: .9, w: .0155 + R() * .004, lift: .007 * V, flick: 0, r: .002 }));
    sides();
    const pa = S.partA; for (const [n, f, l, li, rr] of [[15, 62 + (S.line || 0), -40 - (S.line || 0) * .5, .017, .001], [14, 52 + (S.line || 0) * .6, -42, .021, .004], [13, 40, -38, .021, .007], [11, 27, -34, .017, .009]]) ring(n, pa, 84, a => { const e = clamp((a - pa) / 40, 0, 1); lock({ a: a + J(3), f: f - 10 * smooth(clamp((a - 45) / 35, 0, 1)) + J(2.5), da: 26 + 16 * (1 - e) + J(6), len: l + J(5), w: .0145 + R() * .005, hug: .35, lift: li * V * (.75 + .35 * Math.sin(PI * clamp((a - pa) / 110, 0, 1))), flick: .002 * J(1), r: rr, wave: 3 * S.wave, tp: .5 }); });
    ring(6, pa - 4, -80, a => { for (const [f, l] of [[60 + (S.line || 0) * .8, -28], [46, -30]]) lock({ a: a + J(3), f: f + J(3), da: -16 + J(5), len: l, w: .0135 + R() * .003, hug: .7, lift: .0055 * V, flick: 0, r: .0015 }); }); // 가르마 반대쪽
    ring(13, 0, 340, a => lock({ a: a + J(8), f: 12 + J(4), da: 30 + J(10), len: 36 + J(8), w: .018 + R() * .006, hug: .85, lift: .011 * V, flick: 0, r: .006 }));
    bangs(1); wisps(); return fin(); }
  if (S.short) { for (const s of [-1, 1]) for (const [a, f, l, w] of [[64, 88, 28, .007]]) lock({ a: s * a, f, da: s * 3, len: l, w, lift: .001, flick: .002 }); return fin(); }
  for (const s of [-1, 1]) { // 구레나룻과 귀 위
    for (const [a, f, da, l, w] of [[62, 66, 3, 42, .0085], [68, 64, 2, 50, .0082], [74, 62, 1, 47, .0082], [80, 60, 2, 36, .0095], [88, 58, 4, 32, .011], [96, 56, 5, 44, .012], [103, 57, 6, 56, .0125], [110, 58, 7, 64, .0125], [117, 60, 7, 66, .0125]]) lock({ hug: .95, a: s * (a + J(2)), f: f + J(3), da: s * (da + J(4)), len: l * S.side + J(5), w: w * (1 + J(.14)), r: .0012, lift: .003 * V, flick: R() < S.wild ? .003 * F : 0, wave: 3 * S.wave }); }
  // 뒤통수: 가마에서 한 방향으로 흘러내려 목덜미 위에서 층지게 끝난다
  const sw = S.swirl || 7;
  for (const s of [-1, 1]) for (const [a, f, da, l, w] of [ // 구레나룻과 귀 둘레 잔머리: 살에 붙은 짧은 털이 경계를 흐린다
    [65, 88, 1, 18, .006], [69, 90, 1, 24, .0062], [73, 92, 1, 30, .0064], [76.5, 90, .5, 27, .006], [79, 86, 0, 18, .0055], [84, 79, 2, 12, .006], [89, 77, 3, 11, .006], [94, 80, 3, 16, .006], [98, 88, 3, 22, .0065], [102, 97, 3, 22, .0065], [106, 104, 4, 21, .0065], [111, 109, 5, 20, .0065], [117, 113, 5, 20, .0065], [124, 116, 5, 20, .0062]]) lock({ fine: 1, a: s * (a + J(1)), f: f + J(2), da: s * (da + J(3)), len: l + J(4), w: w * (1 + J(.2)), r: .0008, lift: .0018, flick: 0 });
  ring(S.back || 16, 100, 260, a => lock({ a: a + J(4), f: 46 + J(6), da: sw * .6 + mid(a) + J(6), len: 62 - 12 * Math.pow(Math.abs(a - 180) / 80, 2) + J(13), hug: .92, w: .0145 + R() * .006, lift: .0058 * V, flick: out(a), wave: 4 * S.wave, r: .002 }));
  ring(S.back2 || 14, 88, 272, a => lock({ a: a + J(6), f: 25 + J(6), da: sw + mid(a) * .7 + J(9), len: 60 + J(15), hug: .85, w: .0165 + R() * .006, lift: .0098 * V, flick: out(a) * 1.1, wave: 5 * S.wave, r: .0035 }));
  for (const s of [-1, 1]) for (const [n, f, l, li, rr] of [[7, 42, 44, .0045, .002], [6, 25, 56, .0075, .0035]]) ring(n, 46, 100, a => lock({ hug: .92, a: s * a + J(4), f: f + J(5), da: s * (7 + J(8)), len: l + J(9), w: .0125 + R() * .005, lift: li * V, flick: R() < S.wild ? .006 * F * R() : 0, wave: 4 * S.wave, r: rr })); // 옆머리: 관자놀이에 붙어 귀 위에서 끝난다
  ring(S.top || 15, 0, 336, a => { const b = a > 38 && a < 322, k = a > 100 && a < 260; lock({ a: a + J(b ? 6 : 9), f: 5 + J(3), da: k ? sw + J(9) : J(b ? 10 : 18), len: (k ? 58 : 48) + J(b ? 12 : 16), w: .019 + R() * .009, hug: b ? .85 : .55, lift: (k ? .0125 : b ? .0105 : .018) * V, flick: b ? out(a) * (k ? 1.2 : .8) : FL(.001, .008), wave: (b ? 5 : 8) * S.wave, r: .006 }); });
  // 앞머리: [뿌리 각, 쓸림, 길이, 폭]
  bangs(); wisps(); return fin();
  function bangs(thin) { if (!S.bang.length) return; // 밑겹: 이마를 빈틈없이 덮는 넓은 가닥 → 윗겹: 원화처럼 모양을 잡는 뾰족한 가닥
    if (!thin) ring(17, -60, 60, a => { const e = Math.abs(a); lock({ a: a + J(1.5), f: 25 + J(2), da: a * .06 + J(4), len: (e < 14 ? 66 : e < 38 ? 60 : 68) + (S.ub || 0) + J(4), w: .0145 + R() * .002, dk: 1, tp: .66, hug: .7, lift: .0065 * V, flick: 0, r: .0015, wave: 2 * S.wave }); });
    S.bang.forEach(([a, da, end, w, tp], i) => { const f = 24 + J(3), e = Math.abs(a); lock({ a, f, da, len: end - f, w: w * .84, tp: tp || .42, hug: e > 34 ? .85 : .5, lift: (e > 34 ? .0095 : .0125) * V + (i % 2) * .002, flick: S.bf || 0, wave: 3 * S.wave, r: .004 + (i % 3) * .0014 }); }); }
  // 원화의 삐침머리: 윗머리에서만 바깥으로 살짝 말려 나온다
  function wisps() { for (const s of [-1, 1]) (S.wisp || []).forEach(([a, f, l, fl]) => lock({ a: s * (a + J(7)), f: f + J(4), da: s * (6 + J(9)), len: l + J(5), w: .0088 + R() * .0032, lift: .009 * V, flick: fl * (1 + J(.25)), hug: .3, r: .006, tp: .3, wave: 2 }));
  (S.ahoge || []).forEach(q => lock(q)); }
  function fin() { return { P, N, U, I, n: P.length / 3, bone: 2, k: 2, ol: .75 }; }
}
const BANG = { // [뿌리 각, 쓸림, 끝나는 높이(90 = 눈썹 위, 108 = 미간), 폭]
  messy: [[-56, -4, 112, .0125], [-47, -8, 104, .0135], [-37, -10, 98, .0145], [-27, 8, 94, .0145], [-17, -9, 92, .014], [-9, 9, 99, .014], [-2, 3, 109, .0145, .46], [8, -8, 100, .0135], [17, 9, 93, .0145], [27, -8, 95, .014], [37, 10, 98, .0145], [47, 8, 105, .0135], [56, 4, 111, .0125], [-22, 15, 97, .0095], [13, -13, 104, .0095], [31, 13, 93, .010]],
  sweep: [[-56, -3, 113, .0125], [-47, -5, 106, .0135], [-37, -7, 99, .0145], [-28, -9, 94, .015], [-18, 9, 96, .0145], [-9, 10, 105, .0145], [1, 4, 108, .014, .46], [9, 10, 98, .0145], [19, 9, 93, .015], [29, 10, 95, .015], [39, 8, 100, .0145], [48, 5, 107, .013], [56, 3, 113, .012], [-13, 16, 101, .009], [24, 14, 97, .009]],
  fluffy: [[-56, -5, 111, .0125], [-47, -9, 104, .014], [-37, -11, 98, .015], [-27, -10, 94, .0145], [-18, 11, 95, .015], [-10, 14, 103, .015], [-1, 9, 110, .0145, .46], [8, 13, 100, .0145], [18, 12, 94, .015], [28, 13, 96, .015], [38, 10, 101, .014], [48, 7, 107, .013], [56, 4, 111, .012], [-22, 18, 99, .010], [3, -14, 98, .0095], [33, 15, 98, .0095]],
  part: [[-56, -3, 114, .0125], [-47, -6, 107, .0135], [-37, -8, 100, .0145], [-28, -9, 95, .015], [-19, -7, 93, .0145], [-10, 8, 101, .014], [-3, 2, 109, .014, .46], [7, -3, 103, .0135], [15, 9, 95, .0145], [25, 9, 93, .015], [35, 9, 97, .0145], [45, 7, 104, .0135], [55, 4, 113, .0125], [-15, 11, 97, .009], [20, 13, 98, .009]]
};
const tuft = (a, f, da, len, w, up, ux, uz) => ({ a, f, da, len, w, lift: .004, flick: .004, up, ux, uz, wave: 2 });
const STYLE = {
  BY: { wisp: [[28, 26, 40, .016], [48, 40, 42, .022], [66, 28, 46, .020], [84, 44, 40, .020], [106, 32, 44, .020], [132, 40, 42, .018], [158, 28, 44, .016]], wild: 0.34, seed: 4711, vol: 1.35, flick: 1.7, wave: 1.7, crown: .024, top: 19, side: 1, bang: BANG.messy, ahoge: [tuft(150, 6, 20, 26, .0085, .040, -.012, -.01), tuft(40, 8, 10, 22, .007, .030, .014, .004), tuft(230, 10, -10, 24, .007, .028, -.016, -.012), tuft(95, 12, 12, 26, .009, .026, .020, -.004), tuft(268, 12, -12, 26, .009, .028, -.022, -.004), tuft(185, 14, 8, 26, .009, .026, .004, -.022), tuft(320, 9, -14, 24, .008, .030, -.014, .010), tuft(12, 10, 14, 22, .0075, .026, .010, .012)] },
  HY: { wisp: [[44, 34, 42, .013], [74, 44, 40, .014], [104, 36, 40, .012], [140, 40, 40, .010]], wild: 0.12, seed: 911, vol: 1.12, flick: 1.1, wave: 1.0, crown: .016, side: 1.02, bang: BANG.sweep, ahoge: [tuft(170, 5, 14, 30, .0065, .045, .024, -.006), tuft(200, 8, -10, 26, .006, .030, -.018, -.010)] },
  KIRA: { wisp: [[36, 30, 42, .016], [58, 42, 40, .019], [78, 28, 46, .017], [98, 44, 38, .017], [122, 34, 42, .016], [150, 40, 40, .014]], wild: 0.26, seed: 2027, vol: 1.5, flick: 1.45, wave: 1.8, crown: .026, top: 18, side: 1.03, bang: BANG.fluffy, ahoge: [tuft(20, 5, 10, 34, .0075, .046, -.030, .012), tuft(190, 8, 10, 26, .0065, .030, .020, -.012), tuft(110, 12, 12, 26, .008, .022, .018, -.008), tuft(285, 11, -12, 24, .008, .022, -.018, .002)] },
  JW: { wisp: [[40, 32, 42, .014], [70, 42, 40, .015], [100, 34, 42, .013], [136, 42, 38, .011]], wild: 0.14, seed: 88, vol: 1.2, flick: 1.35, wave: 1.1, crown: .019, side: 1.05, bang: BANG.part, ahoge: [tuft(160, 6, -12, 28, .007, .042, .020, -.004), tuft(120, 10, 16, 22, .006, .026, .024, -.006)] },
  under: { base: 1, short: 1, seed: 640, vol: 1.1, flick: 1, wave: .6, wild: .1, crown: .002, side: 1, sideV: 1.5, nape: 15, napeLen: 34, bang: [] },
  underL: { base: 1, short: 1, seed: 640, vol: 1.1, flick: 1, wave: .6, wild: .1, line: 9, crown: .002, side: 1, sideV: 1.5, nape: 15, napeLen: 34, bang: [] },
  // 일러스트를 본뜬 우리 팀 다섯 명
  buzz: { buzz: 1, short: 1, seed: 91, vol: 1, flick: 1, wave: .5, line: 6, crown: .004, side: 1, nape: 15, napeLen: 26, bang: [] },
  afro: { afro: 230, short: 1, seed: 1201, vol: 1.6, flick: 1, wave: 1, line: 4, crown: .01, side: 1, nape: 15, napeLen: 26, bang: [] },
  curl: { afro: 170, short: 1, seed: 77, vol: .85, flick: 1, wave: 1, line: 6, crown: .008, side: 1, nape: 15, napeLen: 26, bang: [] },
  JAY: { seed: 31, vol: .8, flick: 1.3, wave: .8, side: 1, nape: 11, napeLen: 40, short: 1, bang: [], cap: 0 }
};
let buf = null; const baked = (h, fine) => { // 구워 둔 윗머리 + 그 밑을 받치는 짧은 옆·뒷머리
  if (!buf) { const s = atob(FB.HAIRS.bin), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); buf = a.buffer; }
  const [n, c, p, nn, uv, ii] = fine ? h.h : h.l, u = build(STYLE[h.u], fine), b = u.P.length / 3, P = new Int16Array(buf, p, n * 3), N = new Int8Array(buf, nn, n * 3), U = new Uint16Array(buf, uv, n * 2), I = new Uint16Array(buf, ii, c);
  for (let i = 0; i < n * 3; i++) { u.P.push(P[i] / 16000); u.N.push(N[i] / 127); } for (let i = 0; i < n * 2; i++) u.U.push(U[i] / 65535); for (let i = 0; i < c; i++) u.I.push(I[i] + b); u.n = b + n; return u;
};
const cache = {}; FB.hairPart = (k, fine = true) => cache[k + fine] || (cache[k + fine] = FB.HAIRS.s[k] ? baked(FB.HAIRS.s[k], fine) : build(STYLE[k], fine));
// 머리카락 그림판: 가닥을 따라 흐르는 결 (뿌리는 어둡고 끝으로 갈수록 밝게)
FB.hairTex = (x, X, Y, col) => {
  const mix = FB.mixHex, dk = mix(col, '#1a0618', .44), lt = mix(col, '#ffffff', .13); const g = x.createLinearGradient(0, Y, 0, Y + 256); g.addColorStop(0, dk); g.addColorStop(.12, mix(col, '#1a0618', .30)); g.addColorStop(.30, col); g.addColorStop(.7, col); g.addColorStop(1, lt); x.fillStyle = g; x.fillRect(X, Y, 256, 256);
  let s = 77; const R = () => (s = (s * 16807) % 2147483647) / 2147483647; x.save(); x.beginPath(); x.rect(X, Y, 256, 256); x.clip();
  for (let i = 0; i < 70; i++) { const u = X + R() * 256, a = Y + R() * 120, b = a + 60 + R() * 130, w = .7 + R() * 1.5; x.fillStyle = i % 3 ? mix(col, '#12041a', .34) : mix(col, '#ffffff', .3); x.globalAlpha = i % 3 ? .55 : .5; x.beginPath(); x.moveTo(u, a); x.quadraticCurveTo(u + w, (a + b) / 2, u + R() * 3 - 1.5, b); x.quadraticCurveTo(u - w, (a + b) / 2, u, a); x.fill(); } x.restore();
};
})();
