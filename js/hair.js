// 만화풍 머리카락: 두피 덮개 위에 끝이 뾰족한 머리 가닥을 여러 층으로 겹쳐 얹는다 (원화의 다섯 가지 머리 모양)
(() => {
const FB = window.FB, PI = Math.PI, D = PI / 180, { clamp, lerp, smooth } = FB;
const YC = 1.53, RY = .101, RX = .0845, RF = .0875, RB = .0885, CZ = -.004;
// 뒤통수에서 목덜미까지 실제 살갗의 반지름(높이, 반지름). 뒷머리는 이 굴곡을 따라 안으로 말려 들어간다
const NECK = [[1.53, .0755], [1.51, .0705], [1.495, .0655], [1.48, .0555], [1.465, .0425], [1.45, .032], [1.435, .0295], [1.40, .030]];
const neckR = y => { for (let i = 1; i < NECK.length; i++) if (y >= NECK[i][0]) { const [a, b] = [NECK[i - 1], NECK[i]]; return lerp(b[1], a[1], clamp((y - b[0]) / (a[0] - b[0]), 0, 1)); } return .030; };
// 두개골 위의 점: a = 정면 0, +X 쪽이 +90도 / f = 정수리 0, 90 이후로는 목덜미로 내려감 / r = 표면에서 띄운 거리
const skull = (a, f, r) => {
  const sa = Math.sin(a), ca = Math.cos(a), rz = lerp(RB, RF, smooth((ca + .5) / 1)); let k, y, ny; if (f <= PI / 2) { k = Math.sin(f); y = YC + RY * Math.cos(f); ny = Math.cos(f); } else { const d = f - PI / 2; k = 1 - .2 * d * d; y = YC - d * .1; ny = -.12 * d; }
  const w = f <= PI / 2 ? 0 : smooth(clamp((Math.abs(Math.atan2(sa, ca)) / D - 96) / 26, 0, 1)), t = smooth(clamp((YC - y) / .05, 0, 1)) * w; let bx = RX * k, bz = rz * k;
  if (t > 0) { const q = neckR(y) + lerp(.0022, .013, Math.pow(clamp((y - 1.462) / .068, 0, 1), 1.5)); bx = lerp(bx, q, t); bz = lerp(bz, q, t); ny -= .5 * w * Math.sin(PI * clamp((YC - y - .012) / .085, 0, 1)); }
  const h = Math.sqrt(Math.max(0, 1 - ny * ny)); return [sa * (bx + r * h), y + ny * r, CZ + ca * (bz + r * h)];
};
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], nrm = a => { const m = Math.hypot(...a) || 1; return a.map(v => v / m); }, mad = (p, q, k) => [p[0] + q[0] * k, p[1] + q[1] * k, p[2] + q[2] * k];
const RINGS = [[[-1, 0], [0, 1.02], [1, 0]], [[-1, 0], [-.62, .62], [-.2, .94], [.12, 1.06], [.55, .7], [1, 0], [0, -.35]]];
function build(style, fine) {
  const RING = RINGS[+fine], SEG0 = fine ? 10 : 5;
  let seed = style.seed; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647, J = v => (R() - .5) * 2 * v; const P = [], N = [], U = [], I = [];
  // 한 가닥. a·f 는 뿌리(도), da = 옆으로 쓸리는 각, len = 흘러내리는 각, w = 폭, lift = 뜨는 정도, flick = 끝이 뻗치는 정도, wave = 물결
  const lock = o => {
    const SEG = o.fine ? (fine ? 5 : 3) : SEG0;
    const b0 = P.length / 3, c0 = .06 + R() * .7, pts = [], ph = R() * 6; for (let i = 0; i <= SEG + 1; i++) { const s = Math.min(1.06, i / SEG), wv = (o.wave || 0) * Math.sin(s * PI * 1.35 + ph) * s; const q = skull((o.a + o.da * Math.pow(s, 1.25) + wv) * D, (o.f + o.len * s) * D, .006 + (o.r || 0) + o.lift * Math.sin(Math.min(1, s * 1.7) * PI / 2) * (1 - (o.hug || .55) * s * s) + o.flick * Math.pow(s, 3)); q[1] += (S.crown || 0) * Math.max(0, Math.cos((o.f + o.len * s) * D)) * (o.r > .0025 ? 1 : .6); if (o.up) { q[1] += o.up * Math.sin(s * PI * .62); q[0] += (o.ux || 0) * s * s; q[2] += (o.uz || 0) * s * s; } pts.push(q); }
    for (let i = 0; i <= SEG; i++) {
      const s = i / SEG, p = pts[i], tg = nrm(sub(pts[i + 1], pts[Math.max(0, i - 1)])), out = nrm([p[0] / RX, (p[1] - YC + .03) / RY * .9, (p[2] - CZ) / RB]), sd = nrm(cross(tg, out)), up = nrm(cross(sd, tg)); const w = o.w * (s < .38 ? lerp(.62, 1, smooth(s / .38)) : Math.pow(Math.max(0, 1 - (s - .38) / .62), .82)) + .0002, th = w * .42;
      for (const [u, h] of RING) { const q = mad(mad(p, sd, u * w), up, h * th - Math.abs(u) * th * .25); P.push(...q); const nl = nrm(mad(up.map(v => v * (h < 0 ? -1 : 1)), sd, u * 1.1)); N.push(...nrm(mad(nl.map(v => v * .42), out, .85))); U.push((768 + 256 * clamp(c0 + u * .055 + .05, .01, .99)) / 1024, 1 - (258 + 252 * (.04 + .92 * s)) / 1024); }
    }
    const k = RING.length; for (let i = 0; i < SEG; i++) for (let j = 0; j < k; j++) { const a = b0 + i * k + j, b = b0 + i * k + (j + 1) % k, c = a + k, d = b + k; I.push(a, c, b, b, c, d); }
  };
  const S = style, V = S.vol, F = S.flick, FL = (a, b) => (R() < .3 ? a + b * (.6 + R() * .7) : a + b * R() * .35) * F; // 몇 가닥만 뻗친다
  if (S.cap !== 0) { // 두피 덮개: 귀와 이마 선을 피해 두른다
    const nx = 48, ny = 18, b0 = 0, line = a => { a = Math.abs(a); const st = (v, p, q) => smooth((v - p) / (q - p)); return 62 + 16 * st(a, 30, 62) + 26 * st(a, 62, 74) - 24 * st(a, 78, 90) + 0 * a + 8 * st(a, 98, 108) + 47 * st(a, 106, 146); };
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
  if (S.short) { for (const s of [-1, 1]) for (const [a, f, l, w] of [[64, 88, 28, .007]]) lock({ a: s * a, f, da: s * 3, len: l, w, lift: .001, flick: .002 }); return fin(); }
  for (const s of [-1, 1]) { // 구레나룻과 귀 위
    for (const [a, f, da, l, w] of [[66, 62, 2, 64, .0125], [73, 58, 3, 60, .013], [80, 52, 5, 46, .015], [90, 50, 7, 44, .016], [101, 52, 8, 54, .017], [113, 56, 8, 62, .017]]) lock({ a: s * (a + J(3)), f: f + J(3), da: s * (da + J(5)), len: l * S.side + J(6), w: w * (1 + J(.12)), lift: .005 * V, flick: FL(.001, .008), wave: 4 * S.wave }); }
  // 뒤통수: 가마에서 한 방향으로 흘러내려 목덜미 위에서 층지게 끝난다
  const sw = S.swirl || 7;
  ring(S.back || 16, 100, 260, a => lock({ a: a + J(4), f: 46 + J(6), da: sw * .6 + mid(a) + J(6), len: 62 - 12 * Math.pow(Math.abs(a - 180) / 80, 2) + J(13), hug: .92, w: .0145 + R() * .006, lift: .0058 * V, flick: out(a), wave: 4 * S.wave, r: .002 }));
  ring(S.back2 || 14, 88, 272, a => lock({ a: a + J(6), f: 25 + J(6), da: sw + mid(a) * .7 + J(9), len: 60 + J(15), hug: .85, w: .0165 + R() * .006, lift: .0098 * V, flick: out(a) * 1.1, wave: 5 * S.wave, r: .0035 }));
  for (const s of [-1, 1]) ring(5, 44, 86, (a, t) => lock({ a: s * a + J(4), f: 26 + J(5), da: s * (10 + J(10)), len: 58 + t * 8 + J(6), w: .019 + R() * .005, lift: .0125 * V, flick: FL(.001, .011), wave: 7 * S.wave, r: .003 }));
  ring(S.top || 15, 0, 336, a => { const b = a > 100 && a < 260; lock({ a: a + J(b ? 6 : 9), f: 5 + J(3), da: b ? sw + J(9) : J(18), len: (b ? 58 : 50) + J(16), w: .019 + R() * .009, hug: b ? .8 : .55, lift: (b ? .0125 : .018) * V, flick: b ? out(a) * 1.2 : FL(.001, .017), wave: (b ? 5 : 8) * S.wave, r: .006 }); });
  // 앞머리: [뿌리 각, 쓸림, 길이, 폭]
  S.bang.forEach(([a, da, l, w], i) => lock({ a, f: 27 + J(3), da, len: l, w, lift: .0135 * V + (i % 2) * .0025, flick: (S.bf ?? .004), wave: 3 * S.wave, r: .004 + (i % 3) * .0016 }));
  (S.ahoge || []).forEach(q => lock(q));
  return fin();
  function fin() { return { P, N, U, I, n: P.length / 3, bone: 2, k: 2, ol: .75 }; }
}
const BANG = { // 이마 위로 떨어지는 가닥들
  messy: [[-52, -10, 66, .0125], [-40, -12, 70, .0145], [-29, -9, 65, .0145], [-19, 6, 74, .0135], [-8, 9, 62, .015], [3, -9, 72, .0135], [14, 6, 64, .0145], [25, 10, 72, .0145], [37, 12, 66, .0145], [49, 12, 68, .013], [-24, -16, 58, .010], [9, 15, 60, .010], [31, 2, 60, .009]],
  sweep: [[-50, -10, 70, .013], [-38, -9, 74, .0155], [-26, -12, 70, .0155], [-14, -13, 73, .015], [-3, -12, 69, .0145], [7, -7, 75, .0135], [17, 9, 68, .015], [28, 11, 74, .015], [40, 11, 69, .0145], [51, 10, 70, .013], [-8, 12, 58, .010], [22, -10, 60, .010]],
  fluffy: [[-53, -12, 66, .0135], [-42, -14, 72, .0155], [-31, -8, 66, .0155], [-20, -12, 75, .015], [-9, -8, 65, .015], [1, 9, 74, .014], [11, 12, 67, .015], [22, 8, 74, .0155], [33, 14, 68, .0155], [44, 12, 71, .015], [54, 12, 66, .013], [-15, 14, 60, .011], [17, -12, 60, .011]],
  part: [[-50, -12, 70, .013], [-38, -16, 73, .0155], [-26, -18, 71, .0155], [-15, -16, 74, .0145], [-6, -6, 76, .0135], [5, 14, 66, .015], [16, 16, 70, .0155], [28, 15, 74, .0155], [40, 13, 70, .015], [51, 11, 72, .013], [0, -14, 60, .010], [11, 2, 62, .010]]
};
const tuft = (a, f, da, len, w, up, ux, uz) => ({ a, f, da, len, w, lift: .004, flick: .004, up, ux, uz, wave: 2 });
const STYLE = {
  BY: { wild: 0.34, seed: 4711, vol: 1.35, flick: 1.7, wave: 1.7, crown: .024, top: 19, side: 1, bang: BANG.messy, ahoge: [tuft(150, 6, 20, 26, .0085, .040, -.012, -.01), tuft(40, 8, 10, 22, .007, .030, .014, .004), tuft(230, 10, -10, 24, .007, .028, -.016, -.012)] },
  HY: { wild: 0.12, seed: 911, vol: 1.12, flick: 1.1, wave: 1.0, crown: .016, side: 1.02, bang: BANG.sweep, ahoge: [tuft(170, 5, 14, 30, .0065, .045, .024, -.006), tuft(200, 8, -10, 26, .006, .030, -.018, -.010)] },
  KIRA: { wild: 0.26, seed: 2027, vol: 1.5, flick: 1.45, wave: 1.8, crown: .026, top: 18, side: 1.03, bang: BANG.fluffy, ahoge: [tuft(20, 5, 10, 34, .0075, .046, -.030, .012), tuft(190, 8, 10, 26, .0065, .030, .020, -.012)] },
  JW: { wild: 0.14, seed: 88, vol: 1.2, flick: 1.35, wave: 1.1, crown: .019, side: 1.05, bang: BANG.part, ahoge: [tuft(160, 6, -12, 28, .007, .042, .020, -.004), tuft(120, 10, 16, 22, .006, .026, .024, -.006)] },
  JAY: { seed: 31, vol: .8, flick: 1.3, wave: .8, side: 1, nape: 11, napeLen: 40, short: 1, bang: [], cap: 0 }
};
const cache = {}; FB.hairPart = (k, fine = true) => cache[k + fine] || (cache[k + fine] = build(STYLE[k], fine));
// 머리카락 그림판: 가닥을 따라 흐르는 결 (뿌리는 어둡고 끝으로 갈수록 밝게)
FB.hairTex = (x, X, Y, col) => {
  const mix = FB.mixHex, dk = mix(col, '#1a0618', .30), lt = mix(col, '#ffffff', .13); const g = x.createLinearGradient(0, Y, 0, Y + 256); g.addColorStop(0, dk); g.addColorStop(.28, col); g.addColorStop(.7, col); g.addColorStop(1, lt); x.fillStyle = g; x.fillRect(X, Y, 256, 256);
  let s = 77; const R = () => (s = (s * 16807) % 2147483647) / 2147483647; x.save(); x.beginPath(); x.rect(X, Y, 256, 256); x.clip();
  for (let i = 0; i < 70; i++) { const u = X + R() * 256, a = Y + R() * 120, b = a + 60 + R() * 130, w = .7 + R() * 1.5; x.fillStyle = i % 3 ? mix(col, '#12041a', .34) : mix(col, '#ffffff', .3); x.globalAlpha = i % 3 ? .55 : .5; x.beginPath(); x.moveTo(u, a); x.quadraticCurveTo(u + w, (a + b) / 2, u + R() * 3 - 1.5, b); x.quadraticCurveTo(u - w, (a + b) / 2, u, a); x.fill(); } x.restore();
};
})();
