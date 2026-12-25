// 유니폼 디자인: 상의 무늬를 직접 그린다 (단위 cm, 가운데 0 · 어깨 위 0 → 밑단 54). 비쌀수록 손이 많이 간 그림 + 빛 반사
(() => {
const FB = window.FB, PI = Math.PI;
const mix = (a, b, t) => { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), A = p(a), B = p(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const rnd = s => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
const poly = (x, pts, c) => { x.beginPath(); pts.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); if (c) { x.fillStyle = c; x.fill(); } };
const line = (x, pts, c, w) => { x.beginPath(); pts.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.strokeStyle = c; x.lineWidth = w; x.lineJoin = 'round'; x.lineCap = 'round'; x.stroke(); };
const vgrad = (x, stops, y0 = 0, y1 = 54, x0 = 0, x1 = 0) => { const g = x.createLinearGradient(x0, y0, x1, y1); stops.forEach(([t, c]) => g.addColorStop(t, c)); x.fillStyle = g; x.fillRect(-36, -2, 72, 58); };
const gold = (x, y0 = 0, y1 = 54) => { const g = x.createLinearGradient(-14, y0, 14, y1); [[0, '#fff3b8'], [.22, '#e9b63c'], [.45, '#a86a14'], [.6, '#ffe48a'], [.8, '#d79a2a'], [1, '#fff0a8']].forEach(([t, c]) => g.addColorStop(t, c)); return g; };

const PAT = FB.PATTERNS = {
  side() {},
  hoop(x, c) { x.fillStyle = c.alt; for (let y = 9; y < 54; y += 11) x.fillRect(-36, y, 72, 5.2); x.fillStyle = c.trim; for (let y = 9; y < 54; y += 11) { x.fillRect(-36, y - 1.5, 72, .6); x.fillRect(-36, y + 6.1, 72, .6); } },
  stripe(x, c) { x.fillStyle = c.alt; for (let i = -4; i <= 4; i++) x.fillRect(i * 8.4 - 2.1, -2, 4.2, 58); x.fillStyle = c.trim; for (let i = -4; i <= 4; i++) { x.fillRect(i * 8.4 - 2.75, -2, .35, 58); x.fillRect(i * 8.4 + 2.4, -2, .35, 58); } },
  sash(x, c, bk) { const m = bk ? -1 : 1; poly(x, [[-22 * m, -2], [-9 * m, -2], [24 * m, 40], [24 * m, 55]], c.alt); poly(x, [[-25.5 * m, -2], [-23.8 * m, -2], [24 * m, 59], [24 * m, 61.5]], c.trim); poly(x, [[-7.2 * m, -2], [-5.6 * m, -2], [24 * m, 35.5], [24 * m, 37.6]], c.trim); },
  half(x, c) { x.fillStyle = c.alt; x.fillRect(0, -2, 36, 58); x.fillStyle = c.trim; x.fillRect(-.45, -2, .9, 58); },
  chev(x, c) { for (let i = 0; i < 4; i++) { const y = 11 + i * 7; poly(x, [[-36, y - 14], [0, y + 6], [36, y - 14], [36, y - 10.4], [0, y + 9.6], [-36, y - 10.4]], i % 2 ? c.trim : c.alt); } },
  check(x, c) { x.fillStyle = c.alt; for (let i = -5; i < 5; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2 === 0) x.fillRect(i * 7.2, j * 7.2 - 2, 7.2, 7.2); },
  fade(x, c) { vgrad(x, [[0, c.kit], [.35, c.kit], [1, c.alt]]); for (let r = 0; r < 9; r++) for (let i = -9; i <= 9; i++) { x.fillStyle = c.trim; x.globalAlpha = .5; x.beginPath(); x.arc(i * 4 + (r % 2) * 2, 52 - r * 3.4, 1.35 * (1 - r / 9), 0, 7); x.fill(); } x.globalAlpha = 1; },
  nation(x, c, bk) { // 국가대표: 붉은 바탕에 같은 색조의 호랑이 줄무늬, 가슴에 국기
    vgrad(x, [[0, mix(c.kit, '#ffffff', .1)], [.55, c.kit], [1, mix(c.kit, '#000000', .3)]]);
    for (const s of [-1, 1]) for (let i = 0; i < 8; i++) { const y = 3 + i * 6.4, l = [15, 21, 17, 23, 16, 20, 14, 18][i]; x.beginPath(); x.moveTo(s * 36, y - 3); x.bezierCurveTo(s * 27, y - 2.6, s * (36 - l * .7), y + 1.4, s * (36 - l), y + 5.6); x.bezierCurveTo(s * (37 - l * .7), y + 3.4, s * 29, y + .8, s * 36, y + 1.6); x.closePath(); x.fillStyle = mix(c.kit, '#000000', i % 2 ? .34 : .26); x.fill(); }
    for (const s of [-1, 1]) { poly(x, [[s * 14, -2], [s * 17.4, -2], [s * 19.6, 56], [s * 17.6, 56]], '#ffffff'); poly(x, [[s * 17.4, -2], [s * 19.4, -2], [s * 21.2, 56], [s * 19.6, 56]], c.alt); }
    if (!bk && FB.paintFlag) { x.save(); x.translate(8.2, 9.6); x.fillStyle = '#ffffff'; x.fillRect(-.35, -.35, 6.7, 4.7); FB.paintFlag(x, FB.save.country, 6, 4); x.restore(); }
  },
  // ---- 상점 전용 ----
  volt(x, c) { // 네온 그라데이션 + 그물 점 + 번개
    vgrad(x, [[0, '#f2ff4a'], [.5, '#c9f000'], [1, '#5fd400']]); x.fillStyle = 'rgba(20,28,8,.85)'; for (let r = 0; r < 12; r++) for (let i = -10; i <= 10; i++) { x.beginPath(); x.arc(i * 3.6 + (r % 2) * 1.8, 54 - r * 3, 1.5 * (1 - r / 12), 0, 7); x.fill(); }
    for (const s of [-1, 1]) { const b = [[22, -2], [13, 14], [18, 14], [9, 31], [15, 30], [7, 52], [27, 24], [20.5, 25], [28, 9], [23, 9], [31, -2]].map(([a, y]) => [a * s, y]); poly(x, b, '#11140a'); line(x, [...b, b[0]], '#ffffff', .7); }
  },
  petal(x, c, bk) { // 벚꽃: 흰색에서 분홍으로 물들고 꽃과 꽃잎이 흩날린다
    vgrad(x, [[0, '#fffafc'], [.45, '#ffe3ee'], [.8, '#ff9dc4'], [1, '#f0568f']]); const r = rnd(bk ? 77 : 41);
    x.strokeStyle = '#8a4660'; x.lineCap = 'round'; const m = bk ? -1 : 1; [[[36, 2], [24, 9], [15, 10], [8, 16]], [[24, 9], [20, 18], [21, 26]], [[-36, 34], [-24, 38], [-14, 37]]].forEach((b, i) => { x.lineWidth = [1.1, .8, 1][i]; x.beginPath(); b.forEach(([a, y], j) => (j ? x.lineTo(a * m, y) : x.moveTo(a * m, y))); x.stroke(); });
    const flower = (X, Y, s, a) => { x.save(); x.translate(X, Y); x.rotate(a); for (let i = 0; i < 5; i++) { x.rotate(PI * .4); const g = x.createRadialGradient(0, 0, 0, 0, -s, s * 1.3); g.addColorStop(0, '#ff5c98'); g.addColorStop(.5, '#ffb7d3'); g.addColorStop(1, '#fff1f7'); x.fillStyle = g; x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(-s * .8, -s * .4, -s * .6, -s * 1.15, -s * .1, -s * 1.05); x.lineTo(0, -s * .88); x.lineTo(s * .1, -s * 1.05); x.bezierCurveTo(s * .6, -s * 1.15, s * .8, -s * .4, 0, 0); x.fill(); x.lineWidth = .16; x.strokeStyle = '#e5467f'; x.stroke(); } x.fillStyle = '#ffd95e'; x.beginPath(); x.arc(0, 0, s * .2, 0, 7); x.fill(); x.restore(); };
    [[16, 9, 4], [23, 7, 3.4], [8, 16.5, 2.6], [21, 19, 3.2], [21, 27, 2.6], [29, 4, 3.2], [-15, 37, 3.6], [-22, 37, 4], [-29, 35, 3], [-10, 41, 2.2]].forEach(([a, y, s]) => flower(a * m, y, s, r() * 6));
    for (let i = 0; i < 34; i++) { x.save(); x.translate((r() - .5) * 60, r() * 52); x.rotate(r() * 6); x.fillStyle = ['#ff8fbb', '#ffc2da', '#ffffff'][i % 3]; x.beginPath(); x.ellipse(0, 0, 1.15, .6, 0, 0, 7); x.fill(); x.restore(); }
  },
  royal(x, c) { // 보라 벨벳: 금실 마름모 누빔 + 가슴 왕관 띠
    vgrad(x, [[0, '#7b2ff0'], [.4, '#4a16b0'], [1, '#1f0760']]); for (let j = -1; j < 9; j++) for (let i = -5; i < 6; i++) { const X = i * 7 + (j % 2 ? 3.5 : 0), Y = j * 6.4; poly(x, [[X, Y - 6.4], [X + 3.5, Y], [X, Y + 6.4], [X - 3.5, Y]], (i + j) % 2 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.12)'); }
    x.globalAlpha = .75; for (let i = -14; i < 15; i++) { line(x, [[i * 7 - 30, -2], [i * 7 + 2, 57]], '#d9a63a', .22); line(x, [[i * 7 + 30, -2], [i * 7 - 2, 57]], '#d9a63a', .22); } x.globalAlpha = 1; x.fillStyle = '#ffe9a0'; for (let j = -1; j < 9; j++) for (let i = -5; i < 6; i++) { x.beginPath(); x.arc(i * 7 + (j % 2 ? 0 : 3.5), j * 6.4 + .4, .42, 0, 7); x.fill(); }
    const g = gold(x, 0, 20); poly(x, [[-36, -2], [-22, -2], [-9, 10], [0, 17], [9, 10], [22, -2], [36, -2], [36, 2], [24, 3], [11, 14], [0, 22], [-11, 14], [-24, 3], [-36, 2]], '#2a0c78'); line(x, [[-34, 3], [-23, 3.6], [-11, 14.6], [0, 22.6], [11, 14.6], [23, 3.6], [34, 3]], g, .9); line(x, [[-24, -2], [-9.5, 9.4], [0, 16.4], [9.5, 9.4], [24, -2]], g, .6);
  },
  dragon(x, c, bk) { // 청룡: 비늘 + 파도 + 몸을 휘감은 금룡
    vgrad(x, [[0, '#04263f'], [.45, '#00627e'], [1, '#00b9b0']]); for (let j = 0; j < 17; j++) for (let i = -9; i < 10; i++) { const X = i * 4 + (j % 2) * 2, Y = j * 3.3; x.beginPath(); x.arc(X, Y, 2.3, 0, PI); x.strokeStyle = j < 8 ? 'rgba(120,240,255,.26)' : 'rgba(235,255,250,.34)'; x.lineWidth = .32; x.stroke(); }
    const m = bk ? -1 : 1, P = []; for (let i = 0; i <= 60; i++) { const t = i / 60; P.push([(Math.sin(t * PI * 2.35 + .5) * (21 - t * 5)) * m, 50 - t * 44]); }
    const body = (w, col) => { const L = [], Q = []; P.forEach(([a, y], i) => { const p = P[Math.max(0, i - 1)], n = P[Math.min(60, i + 1)], dx = n[0] - p[0], dy = n[1] - p[1], d = Math.hypot(dx, dy), t = i / 60, r = w * Math.min(1, t * 5 + .1) * (1 - Math.max(0, t - .8) * 1.1); L.push([a - dy / d * r, y + dx / d * r]); Q.unshift([a + dy / d * r, y - dx / d * r]); }); poly(x, [...L, ...Q], col); };
    body(3.9, '#022436'); body(3.1, gold(x)); body(1.5, '#0a8f9c'); for (let i = 5; i < 58; i += 3) { const [a, y] = P[i], n = P[i + 1], an = Math.atan2(n[1] - y, n[0] - a); x.save(); x.translate(a, y); x.rotate(an); poly(x, [[-1.5, -3], [1.6, -3], [-.4, -5.6]], '#ffd866'); x.restore(); }
    const [hx, hy] = P[60]; x.save(); x.translate(hx, hy); x.scale(m * 1.05, 1.05); poly(x, [[-5, 3], [-4, -3], [0, -5], [6, -3.6], [9, -.6], [8.4, 1], [4.4, 1.2], [8, 3], [4, 4.6], [0, 4]], '#022436'); poly(x, [[-4, 2.4], [-3.2, -2.3], [0, -4], [5.4, -2.9], [8, -.5], [3.4, .4], [6.6, 2.8], [3.4, 3.6], [0, 3]], gold(x, -5, 5)); poly(x, [[0, -4], [-6, -8], [-3.4, -2.4]], '#fff0a8'); poly(x, [[-3, -1.4], [-9.5, -3], [-4.2, 1]], '#ffd866'); poly(x, [[1.6, -2.2], [4.2, -1.7], [2, -.9]], '#ff3b30'); line(x, [[7.4, -1.6], [11, -4.4], [13.4, -3.4]], '#fff0a8', .5); x.restore();
    for (let k = 0; k < 3; k++) { x.fillStyle = ['rgba(255,255,255,.88)', 'rgba(130,236,232,.95)', '#04506a'][k]; x.beginPath(); x.moveTo(-36, 56); for (let X = -36; X <= 36; X += .5) x.lineTo(X, 45.5 + k * 3 - Math.abs(Math.sin(X * .3 + k * 1.1)) * 3.4); x.lineTo(36, 56); x.fill(); }
  },
  gold(x, c, bk) { // 블랙 골드: 검은 대리석 금맥 + 금빛 날개
    vgrad(x, [[0, '#26262e'], [.5, '#0f0f14'], [1, '#050507']]); const r = rnd(bk ? 19 : 7); for (let k = 0; k < 16; k++) { let X = (r() - .5) * 66, Y = r() * 50, a = r() * 6.3; const pts = [[X, Y]]; for (let i = 0; i < 9; i++) { a += (r() - .5) * 1.4; X += Math.cos(a) * 2.6; Y += Math.sin(a) * 2.6; pts.push([X, Y]); } line(x, pts, 'rgba(255,214,120,.16)', 1.1); line(x, pts, k % 3 ? '#8a6420' : '#f1c55a', .22); }
    for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const a = -.95 + i * .2, L = 27 - i * 1.7, X0 = 4.4 * s, Y0 = 20 + i * 1.25, e = [X0 + Math.cos(a) * L * s, Y0 + Math.sin(a) * L], n = [-Math.sin(a) * s, Math.cos(a)]; x.beginPath(); x.moveTo(X0, Y0); x.quadraticCurveTo(X0 + (e[0] - X0) * .55 - n[0] * 2.4, Y0 + (e[1] - Y0) * .55 - n[1] * 3, e[0], e[1]); x.quadraticCurveTo(X0 + (e[0] - X0) * .6 + n[0] * 1.2, Y0 + (e[1] - Y0) * .6 + n[1] * 1.6, X0, Y0 + 1.5); x.closePath(); x.fillStyle = gold(x, Y0 - 16, Y0 + 14); x.fill(); x.lineWidth = .35; x.strokeStyle = '#120c02'; x.stroke(); }
    x.fillStyle = '#0c0c11'; x.beginPath(); x.arc(0, 25.5, bk ? 11.4 : 8.2, 0, 7); x.fill(); x.lineWidth = .8; x.strokeStyle = gold(x, 14, 36); x.stroke(); for (const s of [-1, 1]) { line(x, [[s * 3, 54], [s * 12, 43], [s * 30, 38]], gold(x, 36, 56), .6); line(x, [[s * 7, 55], [s * 14, 46.5], [s * 30, 42]], gold(x, 36, 56), .35); }
  },
  town(x, c, bk) { // 우리동네 야경: 노을 하늘, 전깃줄, 불 켜진 골목 집들
    vgrad(x, [[0, '#121a52'], [.34, '#3b2f8f'], [.58, '#c8447a'], [.74, '#ff8a3d'], [1, '#ffd27a']]); const r = rnd(bk ? 58 : 23), m = bk ? -1 : 1;
    for (let i = 0; i < 60; i++) { x.fillStyle = '#ffffff'; x.globalAlpha = .3 + r() * .6; x.beginPath(); x.arc((r() - .5) * 70, r() * 22, .14 + r() * .24, 0, 7); x.fill(); } x.globalAlpha = 1;
    x.fillStyle = '#ffe9a8'; x.beginPath(); x.arc(9.5 * m, 9.5, 3.1, 0, 7); x.fill(); x.fillStyle = '#1a2160'; x.beginPath(); x.arc(10.9 * m, 8.7, 2.7, 0, 7); x.fill();
    const row = (y0, w, col, win, h) => { for (let X = -37; X < 37;) { const W = w * (.75 + r() * .6), H = h * (.65 + r() * .7), y = y0 - H, k = r(); x.fillStyle = col; x.fillRect(X, y, W + .1, 60); if (k < .6) poly(x, [[X - .7, y], [X + W * .5, y - W * .42], [X + W + .7, y]], col); else { x.fillRect(X + W * .2, y - 2, W * .28, 2); } for (let a = X + 1; a < X + W - 1.5; a += 2.3) for (let b = y + 1.4; b < y0 + 7; b += 2.8) if (r() < win) { x.fillStyle = r() < .75 ? '#ffd860' : '#ffffff'; x.fillRect(a, b, 1.15, 1.45); } X += W + .25; } };
    row(43, 6.5, '#6a2f77', .3, 5); row(48, 7.5, '#2b2263', .48, 6); row(55, 9, '#0f1440', .62, 6);
    for (const [a, b] of [[27.5, 3], [30, 4.4]]) { x.beginPath(); x.moveTo(-36, a); x.quadraticCurveTo(-18, a + b, 0, a); x.quadraticCurveTo(18, a + b, 36, a); x.strokeStyle = '#1a1348'; x.lineWidth = .3; x.stroke(); }
    for (let i = 0; i < 18; i++) { const X = -34 + i * 4, t = ((X + 36) % 36) / 36, Y = 27.5 + 6 * t * (1 - t); x.fillStyle = ['#ffd84a', '#ff7a4a', '#59d8ff'][i % 3]; x.beginPath(); x.arc(X, Y + .8, .62, 0, 7); x.fill(); }
  },
  phoenix(x, c, bk) { // 불사조: 어깨로 펼친 불꽃 날개와 꼬리 깃
    vgrad(x, [[0, '#22060c'], [.4, '#6d0a18'], [.8, '#c81a1e'], [1, '#ff6a1f']]); const r = rnd(bk ? 12 : 64);
    const fire = (y0, y1) => { const g = x.createLinearGradient(0, y1, 0, y0); g.addColorStop(0, '#fff2a8'); g.addColorStop(.35, '#ffc02e'); g.addColorStop(.7, '#ff6a1a'); g.addColorStop(1, '#d4141f'); return g; };
    const feather = (X, Y, a, L, w, f) => { x.save(); x.translate(X, Y); x.rotate(a); x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(-w, -L * .35, -w * .9, -L * .75, w * .5, -L); x.bezierCurveTo(w * .55, -L * .7, w * 1.1, -L * .35, 0, 0); x.fillStyle = f; x.fill(); x.lineWidth = .3; x.strokeStyle = '#5a0710'; x.stroke(); line(x, [[0, -L * .1], [w * .1, -L * .8]], 'rgba(255,250,210,.75)', .24); x.restore(); };
    for (const s of [-1, 1]) for (let k = 0; k < 2; k++) for (let i = 0; i < 8 - k; i++) { const a = s * (.22 + i * .21 + k * .08), L = (k ? 15 : 27) - i * (k ? .9 : 1.5); feather(s * (3 + i * .55), 24 + i * 1.2 + k * 1.5, a, L, k ? 2.1 : 2.7, fire(-L, 0)); }
    for (let i = -3; i <= 3; i++) feather(i * 1.5, 31, PI + i * -.17, 23 - Math.abs(i) * 2.6, 2.2, fire(-22, 0));
    x.fillStyle = '#3a0710'; x.beginPath(); x.arc(0, 26, bk ? 11 : 7.4, 0, 7); x.fill(); x.lineWidth = .9; x.strokeStyle = gold(x, 14, 38); x.stroke();
    if (!bk) { x.save(); x.translate(0, 12.5); poly(x, [[-2.3, 6], [-2.6, 0], [-1, -3.4], [1.4, -3.7], [4.6, -1.2], [1.9, -.6], [2.5, 6]], fire(-4, 6)); poly(x, [[-1, -3.2], [-4.2, -7.2], [.2, -4.8], [.4, -8.6], [1.6, -3.6]], '#ffd24a'); x.fillStyle = '#3a0710'; x.beginPath(); x.arc(1.1, -1.7, .5, 0, 7); x.fill(); x.restore(); }
    for (let i = 0; i < 46; i++) { x.fillStyle = ['#ffd84a', '#ff8a2a', '#fff3c0'][i % 3]; x.globalAlpha = .5 + r() * .5; x.beginPath(); x.arc((r() - .5) * 68, r() * 54, .15 + r() * .4, 0, 7); x.fill(); } x.globalAlpha = 1;
  },
  prism(x, c, bk) { // 레전드 프리즘: 보석 조각 + 금선
    vgrad(x, [[0, '#ffffff'], [1, '#dfe8ff']]); const r = rnd(bk ? 5 : 88), W = 9, H = 8, P = (i, j) => { const q = rnd(900 + i * 31 + j * 977 + (bk ? 13 : 0)); q(); return [i * W + (j % 2 ? W / 2 : 0) + (q() - .5) * 3.4, j * H - 3 + (q() - .5) * 3]; };
    const tri = (a, b, d) => { const X = (a[0] + b[0] + d[0]) / 3, Y = (a[1] + b[1] + d[1]) / 3, h = 190 + X * 3.4 + Y * 3.2 + (r() - .5) * 34, k = Math.min(1, Math.abs(X) / 26 + Math.max(0, Y - 30) / 44); poly(x, [a, b, d], `hsl(${h} ${62 + k * 30}% ${95 - k * 26 - r() * 9}%)`); };
    for (let j = 0; j < 8; j++) for (let i = -5; i < 5; i++) { const a = P(i, j), b = P(i + 1, j), o = j % 2 ? 1 : 0, d = P(i + o, j + 1), e = P(i + o + 1, j + 1); tri(a, b, d); tri(b, e, d); }
    for (let j = 0; j < 8; j++) for (let i = -5; i < 5; i++) { const a = P(i, j), o = j % 2 ? 1 : 0; line(x, [P(i + 1, j), a, P(i + o, j + 1)], 'rgba(255,255,255,.85)', .22); }
    const g = gold(x, 0, 54); for (const s of [-1, 1]) { line(x, [[s * 9, -2], [s * 14.5, 17], [s * 11, 36], [s * 15, 56]], g, .9); line(x, [[s * 11.4, -2], [s * 16.6, 17], [s * 13.2, 36], [s * 17, 56]], g, .35); }
    if (!bk) { const n = 10, p = []; for (let i = 0; i < n; i++) { const a = i * PI / 5, q = i % 2 ? 1.3 : 3.1; p.push([Math.sin(a) * q, 11 - Math.cos(a) * q]); } poly(x, p, gold(x, 7, 15)); line(x, [...p, p[0]], '#8a5a10', .22); }
  },
  // ---- 라이벌과 바꿔 입는 유니폼 ----
  brick(x, c, bk) { // 골목대장: 손때 묻은 벽돌담과 분필 자국
    vgrad(x, [[0, '#ff8a2e'], [.55, c.kit], [1, c.alt]]); const r = rnd(bk ? 31 : 17); for (let j = 0; j < 15; j++) for (let i = -6; i < 6; i++) { const X = i * 7.4 + (j % 2 ? 3.7 : 0), Y = j * 3.8, q = r(); x.fillStyle = q < .3 ? 'rgba(90,24,0,.34)' : q < .55 ? 'rgba(255,196,120,.24)' : 'rgba(150,48,6,.16)'; x.fillRect(X + .25, Y + .25, 6.9, 3.3); } x.strokeStyle = 'rgba(60,18,4,.5)'; x.lineWidth = .32; for (let j = 0; j < 16; j++) { x.beginPath(); x.moveTo(-36, j * 3.8); x.lineTo(36, j * 3.8); x.stroke(); }
    const m = bk ? -1 : 1; poly(x, [[-30 * m, 54], [-13 * m, 54], [30 * m, -2], [13 * m, -2]], 'rgba(28,25,23,.94)'); for (let i = 0; i < 14; i++) { const t = i / 14, X = (-21.5 + 43 * t) * m, Y = 54 - 56 * t; poly(x, [[X - 4 * m, Y], [X, Y - 3.4], [X + 4 * m, Y], [X, Y - 1.2]], '#ff9a3c'); } line(x, [[-31 * m, 54], [12 * m, -2]], '#ffe2b8', .5); line(x, [[-12 * m, 54], [31 * m, -2]], '#ffe2b8', .5);
  },
  steel(x, c, bk) { // 스틸 월: 리벳 박힌 강판 사이로 달궈진 쇳물
    vgrad(x, [[0, '#8494a8'], [.35, '#56647a'], [.7, '#3c4759'], [1, '#252d3a']]); const r = rnd(bk ? 44 : 29); for (let i = 0; i < 260; i++) { x.fillStyle = r() < .5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.06)'; x.fillRect((r() - .5) * 72, r() * 56 - 1, 5 + r() * 18, .16); }
    const seam = [[-36, 17], [-13, 17], [-7, 24], [7, 24], [13, 17], [36, 17]], s2 = seam.map(([a, y]) => [a, y + 21]), hot = (p) => { line(x, p, 'rgba(255,90,20,.35)', 3.4); line(x, p, '#d8430c', 1.7); line(x, p, '#ffb32a', .95); line(x, p, '#fff3c0', .36); }; hot(seam); hot(s2); [-25, 25].forEach(X => hot([[X, -2], [X, 17]])); hot([[0, 24], [0, 45]]); [-19, 19].forEach(X => hot([[X, 38], [X, 56]]));
    for (const [a, y] of [[-31, 3], [-20, 3], [20, 3], [31, 3], [-31, 13], [-20, 13], [20, 13], [31, 13], [-30, 22], [-16, 22], [16, 22], [30, 22], [-30, 34], [-5, 29], [5, 29], [30, 34], [-5, 41], [5, 41], [-24, 43], [24, 43], [-14, 50], [14, 50]]) { x.fillStyle = 'rgba(0,0,0,.45)'; x.beginPath(); x.arc(a + .2, y + .3, 1, 0, 7); x.fill(); x.fillStyle = '#aebccd'; x.beginPath(); x.arc(a, y, .9, 0, 7); x.fill(); x.fillStyle = '#ffffff'; x.beginPath(); x.arc(a - .25, y - .28, .32, 0, 7); x.fill(); }
  },
  ember(x, c, bk) { // 레드 피닉스: 잿더미에서 다시 타오르는 불길
    vgrad(x, [[0, '#2a0705'], [.4, '#5e0f08'], [.75, '#b32a0c'], [1, '#ff7a1c']]); const r = rnd(bk ? 71 : 53); const tongue = (X, h, w, f) => { x.beginPath(); x.moveTo(X - w, 57); x.bezierCurveTo(X - w * 1.3, 57 - h * .45, X + w * .3, 57 - h * .55, X - w * .15, 57 - h); x.bezierCurveTo(X + w * 1.1, 57 - h * .72, X + w * .7, 57 - h * .4, X + w, 57); x.closePath(); x.fillStyle = f; x.fill(); };
    for (let i = 0; i < 13; i++) tongue(-36 + i * 6, 32 + r() * 16, 4.6, 'rgba(216,60,14,.75)'); for (let i = 0; i < 13; i++) tongue(-34 + i * 6, 21 + r() * 14, 3.8, '#ff7a1c'); for (let i = 0; i < 14; i++) tongue(-36 + i * 5.6, 12 + r() * 10, 2.9, '#ffc02e'); for (let i = 0; i < 14; i++) tongue(-34 + i * 5.4, 5 + r() * 6, 1.9, '#fff2b0');
    for (let i = 0; i < 70; i++) { x.fillStyle = ['#ffd84a', '#ff9a3c', '#fff3c0'][i % 3]; x.globalAlpha = .35 + r() * .65; x.beginPath(); x.arc((r() - .5) * 70, r() * 34, .14 + r() * .42, 0, 7); x.fill(); } x.globalAlpha = 1;
  },
  cyclone(x, c, bk) { // 템페스트: 가슴에서 휘도는 회오리
    vgrad(x, [[0, '#c21a4b'], [.5, c.kit], [1, c.alt]]); const y0 = bk ? 27 : 22, sp = (a0, col, w0, k) => { x.beginPath(); for (let i = 0; i <= 90; i++) { const t = i / 90, a = a0 + t * PI * 2.5, q = 3.2 + t * t * 44; const X = Math.cos(a) * q, Y = y0 + Math.sin(a) * q * .8; i ? x.lineTo(X, Y) : x.moveTo(X, Y); } x.strokeStyle = col; x.lineWidth = w0; x.globalAlpha = k; x.lineCap = 'round'; x.stroke(); x.globalAlpha = 1; };
    for (let i = 0; i < 6; i++) sp(i * PI / 3 + .42, '#3d0719', 2.6, .42); for (let i = 0; i < 6; i++) sp(i * PI / 3, '#ffffff', i % 2 ? .5 : 1.25, i % 2 ? .75 : .95); x.fillStyle = '#ffffff'; x.beginPath(); x.arc(0, y0, 2.1, 0, 7); x.fill(); x.fillStyle = c.kit; x.beginPath(); x.arc(0, y0, 1.1, 0, 7); x.fill();
    for (const s of [-1, 1]) poly(x, [[s * 16, -2], [s * 24, -2], [s * 36, 11], [s * 36, 17]], '#ffffff');
  },
  blade(x, c, bk) { // 사쿠라 블레이드: 물결무늬를 가르는 붉은 칼날
    vgrad(x, [[0, '#ffffff'], [.7, '#eef1f8'], [1, '#cfd8ec']]); x.lineWidth = .3; for (let j = 0; j < 13; j++) for (let i = -7; i < 8; i++) { const X = i * 6 + (j % 2 ? 3 : 0), Y = 8 + j * 4; for (const q of [3, 2, 1]) { x.beginPath(); x.arc(X, Y, q, PI, 0); x.strokeStyle = `rgba(29,42,85,${.1 + j * .022})`; x.stroke(); } }
    const m = bk ? -1 : 1; poly(x, [[26 * m, -2], [36 * m, -2], [36 * m, 4], [-22 * m, 56], [-32 * m, 56], [-34 * m, 53]], '#be123c'); poly(x, [[31 * m, -2], [36 * m, -2], [36 * m, .6], [-29 * m, 56], [-32 * m, 56], [-33 * m, 54.6]], '#7a0826'); line(x, [[24 * m, -2], [-36 * m, 52.5]], '#1d2a55', .9); line(x, [[36 * m, 6.6], [-19 * m, 56]], '#d9b45a', .55);
    const r = rnd(bk ? 9 : 25); for (let i = 0; i < 16; i++) { const t = r(), X = (-30 + 60 * t + (r() - .5) * 26) * m, Y = 52 - 52 * t + (r() - .5) * 18; x.save(); x.translate(X, Y); x.rotate(r() * 6); x.fillStyle = i % 3 ? '#ff9dbb' : '#ffffff'; x.beginPath(); x.ellipse(0, 0, 1.25, .7, 0, 0, 7); x.fill(); x.restore(); }
  },
  allstar(x, c, bk) { // 라이벌 올스타: 다섯 색 빛줄기가 별 하나로 모인다
    vgrad(x, [[0, '#1c2468'], [.6, '#14194a'], [1, '#0a0d2c']]); const y0 = bk ? 27 : 23, C = ['#ff7a1c', '#aebccd', '#ff3b2a', '#e01b57', '#ff9dbb'], m = bk ? -1 : 1; const r = rnd(bk ? 81 : 61); for (let i = 0; i < 60; i++) { x.fillStyle = '#ffffff'; x.globalAlpha = .2 + r() * .6; x.beginPath(); x.arc((r() - .5) * 70, r() * 54, .1 + r() * .24, 0, 7); x.fill(); } x.globalAlpha = 1;
    C.forEach((q, i) => { const a = -PI / 2 + i * PI * .4, w = .16, L = 60; poly(x, [[0, y0], [Math.cos(a - w) * L, y0 + Math.sin(a - w) * L], [Math.cos(a + w) * L, y0 + Math.sin(a + w) * L]], q); poly(x, [[0, y0], [Math.cos(a - w * .3) * L, y0 + Math.sin(a - w * .3) * L], [Math.cos(a + w * .3) * L, y0 + Math.sin(a + w * .3) * L]], mix(q, '#ffffff', .4)); }); x.fillStyle = '#0a0d2c'; x.beginPath(); x.arc(0, y0, 11.6, 0, 7); x.fill(); x.lineWidth = .9; x.strokeStyle = gold(x, y0 - 12, y0 + 12); x.stroke();
    x.beginPath(); for (let i = 0; i < 10; i++) { const a = -PI / 2 + i * PI / 5, q = i % 2 ? 4.1 : 9.6; i ? x.lineTo(Math.cos(a) * q * m, y0 + Math.sin(a) * q) : x.moveTo(Math.cos(a) * q * m, y0 + Math.sin(a) * q); } x.closePath(); x.fillStyle = gold(x, y0 - 10, y0 + 9); x.fill();
  },
  galaxy(x, c, bk) { // 은하수: 성운 + 별 + 별자리 + 유성
    vgrad(x, [[0, '#0a0730'], [.4, '#2a1277'], [.75, '#7a1fa8'], [1, '#ff4f9a']]); const r = rnd(bk ? 91 : 33); x.globalCompositeOperation = 'lighter'; for (let i = 0; i < 46; i++) { const t = i / 45, X = -34 + t * 68 + (r() - .5) * 9, Y = 40 - t * 30 + (r() - .5) * 10, R = 4 + r() * 7, g = x.createRadialGradient(X, Y, 0, X, Y, R), col = ['70,170,255', '190,90,255', '255,110,190', '90,240,230'][i % 4]; g.addColorStop(0, `rgba(${col},.3)`); g.addColorStop(1, `rgba(${col},0)`); x.fillStyle = g; x.fillRect(X - R, Y - R, R * 2, R * 2); } x.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 190; i++) { x.fillStyle = ['#ffffff', '#ffe9b0', '#b9e4ff'][i % 3]; x.globalAlpha = .4 + r() * .6; x.beginPath(); x.arc((r() - .5) * 70, r() * 54, .12 + r() * r() * .42, 0, 7); x.fill(); } x.globalAlpha = 1;
    const star = (X, Y, s) => { x.fillStyle = '#ffffff'; x.beginPath(); for (let i = 0; i < 8; i++) { const a = i * PI / 4, q = i % 2 ? s * .2 : s; x.lineTo(X + Math.sin(a) * q, Y - Math.cos(a) * q); } x.fill(); }, m = bk ? -1 : 1, C = [[-19, 9], [-13, 13], [-15, 20], [-20, 26], [-13, 30]], D = [[19, 33], [13, 37], [16, 43], [22, 41], [19, 33]]; [C, D].forEach(q => { const p = q.map(([a, y]) => [a * m, y]); line(x, p, 'rgba(180,225,255,.75)', .25); p.forEach(([a, y]) => star(a, y, 1.6)); }); star(20 * m, 8, 3.4); star(-24 * m, 39, 2.8); star(8 * m, 47, 2.4);
    for (const [a, y, l] of [[24, 14, 15], [-3, 40, 11]]) { const X = a * m, g = x.createLinearGradient(X, y, X - l * m, y - l * .55); g.addColorStop(0, '#ffffff'); g.addColorStop(1, 'rgba(160,220,255,0)'); poly(x, [[X, y + .7], [X - l * m, y - l * .55], [X, y - .5]], g); star(X, y, 1.7); }
  }
};
FB.kitLook = K => ({ kit: K.kit, trim: K.trim, pat: K.pat || 'side', alt: K.alt || mix(K.kit, '#000000', .3), pants: K.pants, sock: K.sock, ink: K.ink, foil: K.foil || 0 });
// x: 캔버스, 원점이 가슴 위 가운데가 되고 1칸 = 1cm 이도록 맞춘 상태에서 부른다
FB.paintKit = (x, o, bk) => { x.save(); x.fillStyle = o.kit; x.fillRect(-36, -2, 72, 58); (PAT[o.pat] || PAT.side)(x, o, bk); if (o.dim) { x.fillStyle = `rgba(4,6,20,${o.dim})`; x.fillRect(-36, -2, 72, 58); } x.restore(); };
// 상점 목록용 유니폼 그림
const icons = {};
FB.kitIcon = id => {
  if (icons[id]) return icons[id]; const K = FB.kitLook(FB.KITS[id]), c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 176; c.height = 176; x.translate(88, 12); x.scale(2.72, 2.72);
  const p = new Path2D('M-8 0 C-5 4.500 5 4.500 8 0 L17 2 L30 15 L22.500 23 L17 18.500 L17 53 C10 55.500 -10 55.500 -17 53 L-17 18.500 L-22.500 23 L-30 15 L-17 2 Z'); x.save(); x.clip(p); FB.paintKit(x, K, 0);
  if (K.pat === 'side') { x.fillStyle = K.trim; x.fillRect(-15.6, 16, 1, 40); x.fillRect(14.6, 16, 1, 40); } x.fillStyle = 'rgba(0,0,0,.2)'; x.beginPath(); x.moveTo(17, 18); x.lineTo(17, 56); x.lineTo(8, 56); x.quadraticCurveTo(14, 38, 13.500, 14); x.fill(); x.fillStyle = 'rgba(255,255,255,.16)'; x.beginPath(); x.moveTo(-15, 4); x.lineTo(-9, 3); x.lineTo(-12, 50); x.lineTo(-16, 50); x.fill();
  x.font = '900 15px Paperlogy,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 2; x.lineJoin = 'round'; x.strokeStyle = mix(K.kit, '#000000', .5); x.strokeText('5', 0, 26); x.fillStyle = K.ink || K.trim; x.fillText('5', 0, 26);
  if (K.foil) { const g = x.createLinearGradient(-20, 0, 16, 50); g.addColorStop(.32, 'rgba(255,255,255,0)'); g.addColorStop(.42, 'rgba(255,255,255,.42)'); g.addColorStop(.5, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(-36, -2, 72, 58); } x.restore();
  x.lineWidth = 1.500; x.strokeStyle = '#0a1440'; x.lineJoin = 'round'; x.stroke(p); x.lineWidth = 1.8; x.strokeStyle = K.trim; x.beginPath(); x.moveTo(-7.4, .8); x.bezierCurveTo(-5, 5, 5, 5, 7.4, .8); x.stroke(); return (icons[id] = c.toDataURL('image/webp', .9));
};
})();
