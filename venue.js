// ==========================================
// 경기장 분위기 (index.html · play.html 공용): 대회 단계마다 다른 경기장
//   0 동네 연습경기 = 야외 풋살장 (낮, 인조잔디, 철망 울타리, 나무·아파트, 철망 밖 구경꾼 몇 명)
//   1 지역 대회 = 실내 체육관 (나무 바닥, 양옆 접이식 관중석, 파란 매트 벽, 현수막·농구 골대, 천장 철골·조명)
//   2 지역대표 선발전 = 실내 경기장 (어두운 관중석·조명)
//   3 세계대회 = 실내 경기장 + 왼쪽은 우리나라, 오른쪽은 상대 나라 국기를 흔드는 응원단 (큰 깃발 포함)
// 쓰는 쪽 페이지의 LEN · WID · proj · poly · path3 · arcPts 를 그대로 씀.
// S = 그 페이지의 화면 정보 (ctx · w · h · U · time · cam) — 여기에 venue · crowd · flags · scenery · banner · scoreText 를 붙임
// ==========================================
(() => {
const VENUE_OF_TOUR = ['outdoor', 'gym', 'arena', 'world'];
const mkCanvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
const hash = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };

// ---- 국기: 이름(설정에서 바꾼 나라 이름도)으로 찾음. 모르는 나라는 팀 색 3색기 ----
const hBands = (cols, ws) => (x, W, H) => { const tot = ws ? ws.reduce((s, v) => s + v, 0) : cols.length; let y = 0; cols.forEach((c, i) => { const bh = H * (ws ? ws[i] : 1) / tot; x.fillStyle = c; x.fillRect(0, y, W, bh + 0.5); y += bh; }); };
const vBands = (cols, ws) => (x, W, H) => { const tot = ws ? ws.reduce((s, v) => s + v, 0) : cols.length; let p = 0; cols.forEach((c, i) => { const bw = W * (ws ? ws[i] : 1) / tot; x.fillStyle = c; x.fillRect(p, 0, bw + 0.5, H); p += bw; }); };
const fDisc = (x, cx, cy, r, c) => { x.fillStyle = c; x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.fill(); };
const fStar = (x, cx, cy, r, c, rot = -Math.PI / 2) => { x.fillStyle = c; x.beginPath(); for (let i = 0; i < 10; i++) { const rr = i % 2 ? r * 0.4 : r, t = rot + i * Math.PI / 5; x.lineTo(cx + Math.cos(t) * rr, cy + Math.sin(t) * rr); } x.closePath(); x.fill(); };
const both = (...fs) => (x, W, H) => fs.forEach(f => f(x, W, H));
function drawKorea(x, W, H) { // 태극기: 태극(빨강 위·파랑 아래, 대각선으로 기울임) + 건·감·리·곤 4괘
  x.fillStyle = '#fff'; x.fillRect(0, 0, W, H);
  const R = H / 4;
  x.save(); x.translate(W / 2, H / 2); x.rotate(Math.atan2(2, 3));
  x.fillStyle = '#cd2e3a'; x.beginPath(); x.arc(0, 0, R, Math.PI, Math.PI * 2); x.fill();
  x.fillStyle = '#0047a0'; x.beginPath(); x.arc(0, 0, R, 0, Math.PI); x.fill();
  fDisc(x, -R / 2, 0, R / 2, '#cd2e3a'); fDisc(x, R / 2, 0, R / 2, '#0047a0');
  x.restore();
  [[-3, -2, '111'], [3, -2, '010'], [-3, 2, '101'], [3, 2, '000']].forEach(([dx, dy, bars]) => { // 1 = 이어진 막대, 0 = 가운데가 끊긴 막대
    x.save(); x.translate(W / 2, H / 2); x.rotate(Math.atan2(dy, dx));
    x.fillStyle = '#000';
    const bw = H / 24, bl = H / 4, gap = H / 48;
    for (let i = 0; i < 3; i++) {
      const px = H * 0.375 + i * (bw + gap);
      if (bars[i] === '1') x.fillRect(px, -bl / 2, bw, bl);
      else { x.fillRect(px, -bl / 2, bw, bl / 2 - gap); x.fillRect(px, gap, bw, bl / 2 - gap); }
    }
    x.restore();
  });
}
const FLAG_DEF = [ // [이름들, 응원단 옷 색, 그리기]
  [['대한민국', '한국', '코리아', 'korea'], ['#cd2e3a', '#cd2e3a', '#f8fafc', '#0047a0'], drawKorea],
  [['일본', 'japan'], ['#f8fafc', '#bc002d', '#1e3a8a'], both(hBands(['#fff']), (x, W, H) => fDisc(x, W / 2, H / 2, H * 0.3, '#bc002d'))],
  [['스페인', 'spain'], ['#aa151b', '#f1bf00', '#aa151b'], hBands(['#aa151b', '#f1bf00', '#aa151b'], [1, 2, 1])],
  [['브라질', 'brazil'], ['#ffdf00', '#009c3b', '#ffdf00', '#002776'], (x, W, H) => {
    x.fillStyle = '#009c3b'; x.fillRect(0, 0, W, H);
    x.fillStyle = '#ffdf00'; x.beginPath(); x.moveTo(W * 0.085, H / 2); x.lineTo(W / 2, H * 0.12); x.lineTo(W * 0.915, H / 2); x.lineTo(W / 2, H * 0.88); x.closePath(); x.fill();
    fDisc(x, W / 2, H / 2, H * 0.25, '#002776');
    x.save(); x.beginPath(); x.arc(W / 2, H / 2, H * 0.25, 0, Math.PI * 2); x.clip();
    x.strokeStyle = '#fff'; x.lineWidth = H * 0.04; x.beginPath(); x.arc(W * 0.45, H * 1.05, H * 0.62, -Math.PI * 0.75, -Math.PI * 0.3); x.stroke(); x.restore();
  }],
  [['포르투갈', 'portugal'], ['#ff0000', '#006600', '#ff0000', '#ffcc00'], both(vBands(['#006600', '#ff0000'], [2, 3]), (x, W, H) => { fDisc(x, W * 0.4, H / 2, H * 0.2, '#ffcc00'); fDisc(x, W * 0.4, H / 2, H * 0.11, '#ff0000'); })],
  [['아르헨티나', 'argentina'], ['#74acdf', '#f8fafc', '#74acdf'], both(hBands(['#74acdf', '#fff', '#74acdf']), (x, W, H) => fDisc(x, W / 2, H / 2, H * 0.1, '#f6b40e'))],
  [['이란', 'iran'], ['#239f40', '#f8fafc', '#da0000'], both(hBands(['#239f40', '#fff', '#da0000']), (x, W, H) => fDisc(x, W / 2, H / 2, H * 0.08, '#da0000'))],
  [['이탈리아', 'italy'], ['#1d4ed8', '#009246', '#f8fafc', '#ce2b37'], vBands(['#009246', '#fff', '#ce2b37'])],
  [['프랑스', 'france'], ['#0055a4', '#f8fafc', '#ef4135'], vBands(['#0055a4', '#fff', '#ef4135'])],
  [['독일', 'germany'], ['#111827', '#dd0000', '#ffce00', '#f8fafc'], hBands(['#000', '#dd0000', '#ffce00'])],
  [['잉글랜드', 'england'], ['#f8fafc', '#ce1124', '#1e3a8a'], both(hBands(['#fff']), (x, W, H) => { x.fillStyle = '#ce1124'; x.fillRect(W / 2 - H * 0.1, 0, H * 0.2, H); x.fillRect(0, H * 0.4, W, H * 0.2); })],
  [['영국', 'uk', 'britain'], ['#012169', '#c8102e', '#f8fafc'], (x, W, H) => {
    x.fillStyle = '#012169'; x.fillRect(0, 0, W, H);
    const X = (c, lw) => { x.strokeStyle = c; x.lineWidth = lw; x.beginPath(); x.moveTo(0, 0); x.lineTo(W, H); x.moveTo(W, 0); x.lineTo(0, H); x.stroke(); };
    X('#fff', H * 0.2); X('#c8102e', H * 0.07);
    x.fillStyle = '#fff'; x.fillRect(W / 2 - H * 0.17, 0, H * 0.34, H); x.fillRect(0, H * 0.33, W, H * 0.34);
    x.fillStyle = '#c8102e'; x.fillRect(W / 2 - H * 0.1, 0, H * 0.2, H); x.fillRect(0, H * 0.4, W, H * 0.2);
  }],
  [['미국', 'usa', 'america'], ['#b22234', '#f8fafc', '#3c3b6e'], (x, W, H) => {
    for (let i = 0; i < 13; i++) { x.fillStyle = i % 2 ? '#fff' : '#b22234'; x.fillRect(0, H * i / 13, W, H / 13 + 0.5); }
    x.fillStyle = '#3c3b6e'; x.fillRect(0, 0, W * 0.4, H * 7 / 13);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) fDisc(x, W * 0.04 + c * W * 0.08, H * 0.07 + r * H * 0.12, H * 0.018, '#fff');
  }],
  [['중국', 'china'], ['#de2910', '#ffde00', '#de2910'], both(hBands(['#de2910']), (x, W, H) => { fStar(x, W * 0.17, H * 0.27, H * 0.15, '#ffde00'); [[0.33, 0.1], [0.4, 0.2], [0.4, 0.35], [0.33, 0.45]].forEach(([u, v]) => fStar(x, W * u, H * v, H * 0.05, '#ffde00')); })],
  [['네덜란드', 'netherlands'], ['#f97316', '#ae1c28', '#f8fafc', '#21468b'], hBands(['#ae1c28', '#fff', '#21468b'])],
  [['베트남', 'vietnam'], ['#da251d', '#ffff00', '#da251d'], both(hBands(['#da251d']), (x, W, H) => fStar(x, W / 2, H / 2, H * 0.3, '#ffff00'))],
  [['태국', 'thailand'], ['#a51931', '#f4f5f8', '#2d2a4a'], hBands(['#a51931', '#f4f5f8', '#2d2a4a', '#f4f5f8', '#a51931'], [1, 1, 2, 1, 1])],
  [['멕시코', 'mexico'], ['#006847', '#f8fafc', '#ce1126'], both(vBands(['#006847', '#fff', '#ce1126']), (x, W, H) => fDisc(x, W / 2, H / 2, H * 0.11, '#8c5a2b'))],
  [['러시아', 'russia'], ['#f8fafc', '#0039a6', '#d52b1e'], hBands(['#fff', '#0039a6', '#d52b1e'])],
  [['벨기에', 'belgium'], ['#111827', '#fdda24', '#ef3340'], vBands(['#000', '#fdda24', '#ef3340'])],
  [['우크라이나', 'ukraine'], ['#0057b7', '#ffd700'], hBands(['#0057b7', '#ffd700'])]
];
// 나라 이름 → { img: 깃발 그림, c: 응원단 옷 색 }
function flagOf(name, team) {
  const key = String(name || '').toLowerCase().replace(/\s/g, '');
  const def = key && FLAG_DEF.find(([ks]) => ks.some(k => key.includes(k)));
  const cols = team ? [team.kit, '#f8fafc', team.trim] : ['#1e3a8a', '#f8fafc', '#facc15'];
  const img = mkCanvas(96, 64), x = img.getContext('2d');
  (def ? def[2] : hBands(cols))(x, 96, 64);
  x.strokeStyle = 'rgba(0, 0, 0, 0.25)'; x.lineWidth = 2; x.strokeRect(1, 1, 94, 62);
  return { img, c: def ? def[1] : cols };
}
// 깃발: 세로 띠로 나눠 물결치게 (깃대 쪽은 고정). x, y = 깃발 왼쪽 위(깃대 끝), w·h = 크기(px), pole = 깃대 길이(px)
function drawFlag(ctx, img, x, y, w, h, t, pole) {
  if (pole) { ctx.strokeStyle = '#e7e5e4'; ctx.lineWidth = Math.max(1, w * 0.04); ctx.beginPath(); ctx.moveTo(x, y - h * 0.08); ctx.lineTo(x, y + pole); ctx.stroke(); }
  const n = w > 36 ? 10 : 4, sw = img.width / n, dw = w / n;
  for (let i = 0; i < n; i++) {
    const u = (i + 1) / n, ph = t - u * 4.2, off = Math.sin(ph) * h * 0.14 * u, sh = -Math.cos(ph) * u;
    ctx.drawImage(img, i * sw, 0, sw, img.height, x + i * dw - 0.3, y + off, dw + 0.6, h);
    if (sh > 0.08) { ctx.fillStyle = `rgba(0, 0, 0, ${(0.3 * sh).toFixed(2)})`; ctx.fillRect(x + i * dw - 0.3, y + off, dw + 0.6, h); }
  }
}

// ---- 관중 배치 ----
function makeCrowd(team, venue, flags) {
  if (venue === 'outdoor') { // 철망 밖에서 선 채로 구경하는 동네 사람들
    const C = ['#f8fafc', '#fca5a5', '#93c5fd', '#fde68a', '#86efac', '#c4b5fd', '#475569', team.kit];
    return Array.from({ length: 30 }, (_, i) => {
      const s = i % 3, u = Math.random();
      const pt = s === 0 ? { a: LEN + 9 + u * 1.6, l: -3 + Math.random() * (WID + 6) } : { a: 6 + Math.random() * (LEN - 2), l: s === 1 ? -7 - u * 1.8 : WID + 7 + u * 1.8 };
      return { ...pt, h: 0, c: C[i % C.length], ph: Math.random() * 6.3, stand: true };
    });
  }
  if (venue === 'gym') { // 양옆 접이식 관중석에 앉은 관중 (6줄)
    const C = ['#f8fafc', '#1e3a8a', '#facc15', '#ef4444', '#64748b', '#38bdf8', '#334155', team.kit, team.aura];
    return Array.from({ length: 260 }, (_, i) => {
      const row = (Math.random() * 6) | 0, s = i % 2;
      return { a: -8 + Math.random() * (LEN + 14), l: s ? WID + 7.5 + row * 0.95 : -7.5 - row * 0.95, h: 1.0 + row * 0.62, c: C[(Math.random() * C.length) | 0], ph: Math.random() * 6.3, head: true };
    });
  }
  const world = venue === 'world', C = ['#38bdf8', '#facc15', '#f8fafc', '#334155', '#64748b', team.kit, team.aura, team.trim];
  return Array.from({ length: world ? 620 : 420 }, (_, i) => {
    const u = 0.07 + 0.9 * Math.random(), v = Math.random(), side = i % 3;
    const pt = side === 0
      ? { a: LEN + 8 + 6 * u, l: -11 + v * (WID + 22), h: 1.15 + 7.6 * u }
      : { a: -12 + v * (LEN + 20), l: side === 1 ? -6 - 6 * u : WID + 6 + 6 * u, h: 1.15 + 6.6 * u };
    if (!world) return { ...pt, c: C[(Math.random() * C.length) | 0], ph: Math.random() * 6.3 };
    const fan = side === 1 || (side === 0 && pt.l < WID / 2) ? 'us' : 'op', pal = flags[fan].c; // 왼쪽 = 우리 응원단, 오른쪽 = 상대 응원단
    return { ...pt, fan, c: pal[(Math.random() * pal.length) | 0], ph: Math.random() * 6.3, flag: Math.random() < 0.16 };
  });
}
// 야외 풋살장 주변 (늘 같은 배치): 아파트, 나무, 구름
function makeScenery() {
  const blds = [], trees = [], clouds = [];
  for (let l = -70, i = 0; l < WID + 70; i++) {
    const w = 8 + hash(i, 1) * 10;
    blds.push({ a: LEN + 32 + hash(i, 2) * 22, l0: l, l1: l + w, h: 16 + hash(i, 3) * 28, c: ['#cfd8e2', '#bfcad6', '#dbe2ea', '#c6d0db', '#e5dccd'][i % 5] });
    l += w + 3 + hash(i, 4) * 7;
  }
  blds.sort((x, y) => y.a - x.a);
  for (let i = 0; i < 18; i++) trees.push({ a: LEN + 12.5 + hash(i, 5) * 7, l: -20 + i * ((WID + 40) / 17) + hash(i, 6) * 2, r: 1.9 + hash(i, 7) * 1.3 });
  for (let i = 0; i < 10; i++) trees.push({ a: -4 + i * 5 + hash(i, 8) * 2, l: i % 2 ? -11.5 - hash(i, 9) * 2.5 : WID + 11.5 + hash(i, 9) * 2.5, r: 1.8 + hash(i, 10) * 1.2 });
  trees.sort((x, y) => y.a - x.a);
  for (let i = 0; i < 6; i++) clouds.push({ x: hash(i, 11), y: 0.12 + hash(i, 12) * 0.5, s: 0.6 + hash(i, 13) * 0.9, v: 0.3 + hash(i, 14) * 0.6 });
  return { blds, trees, clouds };
}

// ---- 야외 풋살장 ----
function drawOutdoorBack(S) {
  const { ctx, w, h } = S, hz = proj(LEN + 600, WID / 2, 0), hy = hz ? Math.max(20, hz.y) : h * 0.35, SC = S.scenery;
  const g = ctx.createLinearGradient(0, 0, 0, hy);
  g.addColorStop(0, '#3f8fd6'); g.addColorStop(0.7, '#93cbef'); g.addColorStop(1, '#e8f3f8');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  for (const c of SC.clouds) {
    const x = ((c.x * (w + 300) + S.time * 0.006 * c.v) % (w + 300)) - 150, y = c.y * hy, s = c.s * 34 * S.U;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    [[0, 0, 1], [0.95, 0.2, 0.72], [-0.95, 0.22, 0.68], [0.35, -0.38, 0.7]].forEach(([dx, dy, r]) => { ctx.beginPath(); ctx.ellipse(x + dx * s, y + dy * s, s * r * 1.35, s * r * 0.8, 0, 0, Math.PI * 2); ctx.fill(); });
  }
  poly([[-80, -80], [LEN + 90, -80], [LEN + 90, WID + 80], [-80, WID + 80]], '#c4beb2'); // 풋살장 밖 보도
  poly([[-20, -24], [LEN + 20, -24], [LEN + 20, WID + 24], [-20, WID + 24]], '#86b36f'); // 풋살장을 둘러싼 공원 잔디
  poly([[LEN + 22, -80], [LEN + 29, -80], [LEN + 29, WID + 80], [LEN + 22, WID + 80]], '#6b7280'); // 찻길
  for (const b of SC.blds) { // 아파트: 정면 + 층마다 줄 + 창문 세로줄
    poly([[b.a, b.l0, 0], [b.a, b.l1, 0], [b.a, b.l1, b.h], [b.a, b.l0, b.h]], b.c);
    ctx.strokeStyle = 'rgba(71, 85, 105, 0.28)'; ctx.lineWidth = 1;
    ctx.beginPath();
    for (let y = 2.8; y < b.h - 0.5; y += 2.8) path3([[b.a, b.l0, y], [b.a, b.l1, y]]);
    for (let x = b.l0 + 1.6; x < b.l1 - 1; x += 2.4) path3([[b.a, x, 1.2], [b.a, x, b.h - 1]]);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(51, 65, 85, 0.45)'; ctx.lineWidth = 2; ctx.beginPath(); path3([[b.a, b.l0, b.h], [b.a, b.l1, b.h]]); ctx.stroke();
  }
  for (const t of SC.trees) { // 나무 (빌보드)
    const q = proj(t.a, t.l, t.r + 1.7), q0 = proj(t.a, t.l, 0);
    if (!q || !q0) continue;
    const r = t.r * q.s;
    if (q.x < -r || q.x > w + r) continue;
    ctx.strokeStyle = '#6b4f3a'; ctx.lineWidth = Math.max(1.5, 0.35 * q.s); ctx.beginPath(); ctx.moveTo(q0.x, q0.y); ctx.lineTo(q.x, q.y); ctx.stroke();
    fDisc(ctx, q.x, q.y, r, '#2f6b3d');
    fDisc(ctx, q.x - r * 0.25, q.y - r * 0.28, r * 0.62, '#3f8a4f');
    fDisc(ctx, q.x + r * 0.35, q.y + r * 0.1, r * 0.45, '#2a5f37');
  }
}
// 철망 밖 구경꾼 (선 사람) + 초록 철망 울타리 + 조명탑 (낮이라 꺼져 있음)
function drawOutdoorSurround(S, party) {
  const ctx = S.ctx, x0 = -12, x1 = LEN + 8, y0 = -6, y1 = WID + 6, H = 4.5;
  for (const c of S.crowd) {
    const jump = Math.max(0, Math.sin(S.time * (party ? 0.02 : 0.004) + c.ph)) * (party ? 0.45 : 0.06);
    const q = proj(c.a, c.l, jump);
    if (!q || q.x < -10 || q.x > S.w + 10) continue;
    const s = q.s;
    ctx.fillStyle = '#334155'; ctx.fillRect(q.x - 0.17 * s, q.y - 0.85 * s, 0.34 * s, 0.85 * s);
    ctx.fillStyle = c.c; ctx.fillRect(q.x - 0.24 * s, q.y - 1.45 * s, 0.48 * s, 0.65 * s);
    fDisc(ctx, q.x, q.y - 1.6 * s, 0.14 * s, '#f1c9a5');
    fDisc(ctx, q.x, q.y - 1.66 * s, 0.11 * s, '#292524');
  }
  ctx.strokeStyle = 'rgba(20, 83, 45, 0.22)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let l = y0; l <= y1 + 0.01; l += 0.8) path3([[x1, l, 0], [x1, l, H]]);
  for (let a = x0; a <= x1 + 0.01; a += 0.8) { path3([[a, y0, 0], [a, y0, H]]); path3([[a, y1, 0], [a, y1, H]]); }
  for (let hh = 0.5; hh < H; hh += 0.5) path3([[x0, y0, hh], [x1, y0, hh], [x1, y1, hh], [x0, y1, hh]]);
  ctx.stroke();
  ctx.strokeStyle = '#166534';
  ctx.lineWidth = 2.2 * S.U;
  ctx.beginPath();
  for (let l = y0; l <= y1 + 0.01; l += 4) path3([[x1, l, 0], [x1, l, H]]);
  for (let a = x0; a <= x1 + 0.01; a += 4) { path3([[a, y0, 0], [a, y0, H]]); path3([[a, y1, 0], [a, y1, H]]); }
  path3([[x0, y0, H], [x1, y0, H], [x1, y1, H], [x0, y1, H]]);
  ctx.stroke();
  ctx.lineWidth = 3 * S.U; // 조명탑
  [[x1 + 1, y0 - 1], [x1 + 1, y1 + 1], [LEN / 2, y0 - 1], [LEN / 2, y1 + 1]].forEach(([a, l]) => {
    ctx.strokeStyle = '#9ca3af'; ctx.beginPath(); path3([[a, l, 0], [a, l, 10]]); ctx.stroke();
    poly([[a, l - 0.8, 9.6], [a, l + 0.8, 9.6], [a, l + 0.8, 10.5], [a, l - 0.8, 10.5]], '#e5e7eb');
  });
}

// ---- 실내 체육관 ----
function drawGymBack(S) {
  const { ctx, w, h } = S, A = LEN + 13, L0 = -15, L1 = WID + 15, TOP = 15;
  ctx.fillStyle = '#2b3039'; ctx.fillRect(0, 0, w, h); // 천장
  const wall = (pts, c) => poly(pts, c);
  wall([[-14, L0], [A, L0], [A, L1], [-14, L1]], '#a06b38'); // 벽까지 이어지는 나무 바닥
  wall([[A, L0, 0], [A, L1, 0], [A, L1, TOP], [A, L0, TOP]], '#e9dfcb');
  wall([[-14, L0, 0], [A, L0, 0], [A, L0, TOP], [-14, L0, TOP]], '#dccfb6');
  wall([[-14, L1, 0], [A, L1, 0], [A, L1, TOP], [-14, L1, TOP]], '#dccfb6');
  wall([[A, L0, 0], [A, L1, 0], [A, L1, 1.8], [A, L0, 1.8]], '#1e40af'); // 벽 아래 파란 보호 매트
  wall([[-14, L0, 0], [A, L0, 0], [A, L0, 1.8], [-14, L0, 1.8]], '#1e3a8a');
  wall([[-14, L1, 0], [A, L1, 0], [A, L1, 1.8], [-14, L1, 1.8]], '#1e3a8a');
  for (let l = L0 + 1.5; l < L1 - 3; l += 5.2) wall([[A, l, 8.5], [A, l + 3.6, 8.5], [A, l + 3.6, 12], [A, l, 12]], '#bfe0f5'); // 높은 창
  for (let a = -10; a < A - 4; a += 6) { wall([[a, L0, 8.5], [a + 3.8, L0, 8.5], [a + 3.8, L0, 12], [a, L0, 12]], '#b4d6ec'); wall([[a, L1, 8.5], [a + 3.8, L1, 8.5], [a + 3.8, L1, 12], [a, L1, 12]], '#b4d6ec'); }
  // 현수막 (대회 이름)
  wall([[A - 0.05, WID / 2 - 7.5, 2.4], [A - 0.05, WID / 2 + 7.5, 2.4], [A - 0.05, WID / 2 + 7.5, 4.2], [A - 0.05, WID / 2 - 7.5, 4.2]], '#b91c1c');
  const qb = proj(A - 0.1, WID / 2, 3.3);
  if (qb) {
    const title = S.banner || '🏆 지역 대회';
    ctx.font = `900 ${Math.max(8, 1.05 * qb.s)}px sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fef3c7';
    ctx.fillText(title, qb.x, qb.y, 14 * qb.s);
  }
  // 농구 골대 (양쪽 끝 위로 접어 올린 백보드) + 점수판
  wall([[A - 0.1, WID / 2 - 0.9, 5.4], [A - 0.1, WID / 2 + 0.9, 5.4], [A - 0.1, WID / 2 + 0.9, 6.45], [A - 0.1, WID / 2 - 0.9, 6.45]], '#f8fafc');
  ctx.strokeStyle = '#ea580c'; ctx.lineWidth = 2 * S.U; ctx.beginPath();
  path3([[A - 0.12, WID / 2 - 0.3, 5.55], [A - 0.12, WID / 2 + 0.3, 5.55], [A - 0.12, WID / 2 + 0.3, 6.0], [A - 0.12, WID / 2 - 0.3, 6.0]], true); ctx.stroke();
  wall([[A - 0.1, L0 + 3, 4.8], [A - 0.1, L0 + 8.5, 4.8], [A - 0.1, L0 + 8.5, 6.6], [A - 0.1, L0 + 3, 6.6]], '#111827');
  const qs = proj(A - 0.15, L0 + 5.75, 5.7);
  if (qs) { ctx.font = `800 ${Math.max(6, 0.75 * qs.s)}px monospace`; ctx.fillStyle = '#f87171'; ctx.fillText(S.scoreText ? S.scoreText() : '0 : 0', qs.x, qs.y); }
  // 천장 철골 + 매달린 조명
  ctx.strokeStyle = '#161b22'; ctx.lineWidth = 2.5 * S.U;
  ctx.beginPath();
  for (let a = -12; a <= A; a += 6) {
    path3([[a, L0, TOP], [a, L1, TOP]]);
    path3([[a, L0, TOP - 1.2], [a, L1, TOP - 1.2]]);
    const zz = []; for (let l = L0, k = 0; l <= L1; l += 2.5, k++) zz.push([a, l, k % 2 ? TOP : TOP - 1.2]);
    path3(zz);
  }
  ctx.stroke();
  ctx.globalCompositeOperation = 'lighter';
  for (let a = -4; a <= LEN + 6; a += 8) for (const l of [2, WID / 2, WID - 2]) {
    const q = proj(a, l, TOP - 1.6);
    if (!q) continue;
    const r = Math.max(10, 2.4 * q.s), g = ctx.createRadialGradient(q.x, q.y, 0, q.x, q.y, r);
    g.addColorStop(0, 'rgba(255, 255, 245, 0.95)'); g.addColorStop(0.25, 'rgba(254, 249, 195, 0.35)'); g.addColorStop(1, 'rgba(254, 249, 195, 0)');
    ctx.fillStyle = g; ctx.fillRect(q.x - r, q.y - r, r * 2, r * 2);
  }
  ctx.globalCompositeOperation = 'source-over';
}
function drawGymStands(S, party) { // 양옆 접이식 관중석 (계단) + 앉은 관중
  const ctx = S.ctx;
  [[-7, -1], [WID + 7, 1]].forEach(([l0, s]) => {
    for (let r = 0; r < 6; r++) { // 줄마다 발판 + 의자 (뒤로 갈수록 높게)
      const la = l0 + s * r * 0.95, lb = la + s * 0.95, hh = 0.4 + r * 0.62;
      poly([[-9, la, hh], [LEN + 9, la, hh], [LEN + 9, lb, hh], [-9, lb, hh]], r % 2 ? '#8b95a5' : '#7b8596');
      poly([[-9, la, hh - 0.62], [LEN + 9, la, hh - 0.62], [LEN + 9, la, hh], [-9, la, hh]], '#4b5563');
      poly([[-9, lb - s * 0.3, hh], [LEN + 9, lb - s * 0.3, hh], [LEN + 9, lb - s * 0.3, hh + 0.45], [-9, lb - s * 0.3, hh + 0.45]], r % 2 ? '#2563eb' : '#1d4ed8');
    }
  });
  for (const c of S.crowd) {
    const q = proj(c.a, c.l, c.h + Math.max(0, Math.sin(S.time * (party ? 0.02 : 0.005) + c.ph)) * (party ? 0.55 : 0.12));
    if (!q || q.x < -4 || q.x > S.w + 4 || q.y < -4 || q.y > S.h + 4) continue;
    const s = Math.max(1.2, 0.36 * q.s);
    ctx.fillStyle = party && Math.random() < 0.05 ? '#fff' : c.c;
    ctx.fillRect(q.x - s / 2, q.y - s * 0.9, s, s * 1.1);
    fDisc(ctx, q.x, q.y - s * 1.2, s * 0.32, '#e8c3a0');
  }
}

// ---- 경기장 그리기 ----
function back(S) {
  const { ctx, w, h } = S;
  if (S.venue === 'outdoor') return drawOutdoorBack(S);
  if (S.venue === 'gym') return drawGymBack(S);
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#03060d');
  g.addColorStop(1, '#0b1a33');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

function stands(S, party) {
  const ctx = S.ctx;
  if (S.venue === 'outdoor') return drawOutdoorSurround(S, party);
  if (S.venue === 'gym') return drawGymStands(S, party);
  poly([[LEN + 8, -12, 0.8], [LEN + 8, WID + 12, 0.8], [LEN + 14, WID + 12, 8.4], [LEN + 14, -12, 8.4]], '#0b1322');
  poly([[-12, -6, 0.8], [LEN + 8, -6, 0.8], [LEN + 8, -12, 7.4], [-12, -12, 7.4]], '#0d1628');
  poly([[-12, WID + 6, 0.8], [LEN + 8, WID + 6, 0.8], [LEN + 8, WID + 12, 7.4], [-12, WID + 12, 7.4]], '#0d1628');
  [[[-12, -6], [LEN + 8, -6]], [[-12, WID + 6], [LEN + 8, WID + 6]], [[LEN + 8, -6], [LEN + 8, WID + 6]]]
    .forEach(([p, q]) => poly([[...p, 0], [...q, 0], [...q, 0.8], [...p, 0.8]], '#12305a')); // 광고판
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 1.5 * S.U;
  ctx.beginPath();
  path3([[-12, -6, 0.8], [LEN + 8, -6, 0.8], [LEN + 8, WID + 6, 0.8], [-12, WID + 6, 0.8]]);
  ctx.stroke();
  for (const c of S.crowd) {
    const q = proj(c.a, c.l, c.h + Math.max(0, Math.sin(S.time * (party ? 0.02 : 0.006) + c.ph)) * (party ? 0.6 : 0.2));
    if (!q || q.x < -4 || q.x > S.w + 4 || q.y < -4 || q.y > S.h + 4) continue;
    const s = Math.max(1, 0.2 * q.s);
    ctx.fillStyle = party && Math.random() < 0.05 ? '#fff' : c.c;
    ctx.fillRect(q.x - s / 2, q.y - s, s, s * 1.4);
    if (c.flag) { // 세계대회: 응원단이 흔드는 작은 국기
      const fw = 1.1 * q.s;
      if (fw > 5) drawFlag(ctx, S.flags[c.fan].img, q.x, q.y - 1.25 * q.s, fw, fw * 0.66, S.time * (party ? 0.016 : 0.008) + c.ph, 0.9 * q.s);
    }
  }
  if (S.venue === 'world') { // 양쪽 응원석의 큰 국기 (여럿이 함께 든 깃발)
    [['us', LEN + 9.5, 0, 5.4, 6], ['op', LEN + 9.5, WID - 6, 5.4, 6], ['us', LEN - 8, -9, 5, 5], ['op', LEN - 8, WID + 9, 5, 5]].forEach(([fan, a, l, hh, fwm], i) => {
      const q = proj(a, l, hh);
      if (!q) return;
      drawFlag(ctx, S.flags[fan].img, q.x, q.y, fwm * q.s, fwm * 0.66 * q.s, S.time * (party ? 0.009 : 0.004) + i * 1.7, 0);
    });
  }
  ctx.globalCompositeOperation = 'lighter'; // 조명
  [[LEN + 14, -10, 12], [LEN + 14, WID + 10, 12]].forEach(([a, l, h]) => {
    const q = proj(a, l, h);
    if (!q) return;
    const r = Math.max(24, 7 * q.s), g = ctx.createRadialGradient(q.x, q.y, 0, q.x, q.y, r);
    g.addColorStop(0, 'rgba(255, 255, 255, 0.9)');
    g.addColorStop(0.2, 'rgba(186, 230, 253, 0.35)');
    g.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(q.x - r, q.y - r, r * 2, r * 2);
  });
  ctx.globalCompositeOperation = 'source-over';
}

function floor(S) {
  const ctx = S.ctx, v = S.venue;
  if (v === 'gym') { // 나무 바닥: 길이 방향 마루 판 (경기장 안은 밝게) + 천장 조명 반사
    poly([[-9, -7], [LEN + 9, -7], [LEN + 9, WID + 7], [-9, WID + 7]], '#a9733f');
    for (let i = 0; i < 20; i++) poly([[0, i], [LEN, i], [LEN, i + 1], [0, i + 1]], ['#d8a46a', '#d19c60', '#dcaa71', '#cf985c'][i % 4]);
    ctx.globalCompositeOperation = 'lighter';
    for (let a = 4; a <= LEN - 4; a += 8) {
      const q = proj(a, WID / 2, 0);
      if (!q) continue;
      const r = 3.5 * q.s, g = ctx.createRadialGradient(q.x, q.y, 0, q.x, q.y, r);
      g.addColorStop(0, 'rgba(255, 250, 235, 0.16)'); g.addColorStop(1, 'rgba(255, 250, 235, 0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(q.x, q.y, r, r * S.cam.squash, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
  } else {
    const out = v === 'outdoor' ? '#226b38' : '#0a2224', st = v === 'outdoor' ? ['#2e9a52', '#2a8c4a'] : ['#0f6849', '#127352'];
    poly([[-12, -6], [LEN + 8, -6], [LEN + 8, WID + 6], [-12, WID + 6]], out);
    for (let i = 0; i < 10; i++) poly([[i * 4, 0], [i * 4 + 4, 0], [i * 4 + 4, WID], [i * 4, WID]], st[i % 2]);
  }
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.lineWidth = 2 * S.U;
  ctx.beginPath();
  path3([[0, 0], [LEN, 0], [LEN, WID], [0, WID]], true);
  path3([[LEN / 2, 0], [LEN / 2, WID]]);
  path3(arcPts(LEN / 2, WID / 2, 3, 0, Math.PI * 2, 28));
  [0, LEN].forEach(e => { // 6m 페널티 구역
    const s = e ? -1 : 1, base = e ? Math.PI : 0;
    path3([...arcPts(e, 8.42, 6, base - s * Math.PI / 2, base, 10), ...arcPts(e, 11.58, 6, base, base + s * Math.PI / 2, 10)]);
  });
  ctx.stroke();
  ctx.fillStyle = '#fff';
  [[LEN / 2, WID / 2], [6, WID / 2], [LEN - 6, WID / 2], [10, WID / 2], [LEN - 10, WID / 2]].forEach(([a, l]) => {
    const q = proj(a, l, 0.01);
    if (q) { ctx.beginPath(); ctx.arc(q.x, q.y, Math.max(1.5, 0.12 * q.s), 0, Math.PI * 2); ctx.fill(); }
  });
}

// 경기마다 한 번: 대회 단계(tour) → 경기장, 관중, 국기. home = 우리나라 이름, team = 상대 팀 (name · country · kit · trim · aura)
function setup(S, { tour, team, home, banner, scoreText }) {
  S.venue = VENUE_OF_TOUR[tour] || 'arena';
  S.flags = S.venue === 'world' ? { us: flagOf(home, null), op: flagOf(team.country, team) } : null;
  S.crowd = makeCrowd(team, S.venue, S.flags);
  S.scenery = S.venue === 'outdoor' ? makeScenery() : null;
  S.banner = banner;
  S.scoreText = scoreText;
}
window.Venue = { setup, back, stands, floor };
})();
