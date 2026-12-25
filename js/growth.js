// 선수 성장: 선수 레벨 · 성장 방향 · 필살기 단계 · 두 번째 필살기 · 합체 필살기
(() => {
const FB = window.FB;
FB.GMAX = 15; FB.GLV = { path: 3, st2: 5, ult2: 7, combo: 8, st3: 10, deep: 12 }; // 열리는 레벨
FB.GCOST = { st2: 600, st3: 2000, path: 500 };

// ---- 성장 방향 ----  add = 능력치 [슛, 스피드, 패스, 수비, 기술] (골레이로는 [1대1, 반응, 빌드업, 선방, 위치선정])
FB.PATHS = {
  BY: { a: { name: '강슛형', icon: 'shoot', add: [6, 0, 0, 0, 3], perk: '슛이 더 빠르고 정확해진다' }, b: { name: '침투형', icon: 'bolt', add: [0, 6, 0, 0, 3], perk: '패스를 받는 순간 앞으로 치고 나간다' } },
  HY: { a: { name: '질주형', icon: 'bolt', add: [0, 6, 0, 0, 3], perk: '개인기로 제친 뒤 더 오래 달린다' }, b: { name: '해결사형', icon: 'shoot', add: [6, 3, 0, 0, 0], perk: '골문 앞에서 슛이 더 정확해진다' } },
  KIRA: { a: { name: '설계자형', icon: 'pass', add: [0, 0, 6, 0, 3], perk: '패스가 이어질 때마다 필살기 게이지가 더 찬다' }, b: { name: '마술사형', icon: 'skill', add: [0, 3, 0, 0, 6], perk: '개인기 돌파에 성공하면 게이지가 크게 찬다' } },
  JW: { a: { name: '철벽형', icon: 'press', add: [0, 3, 0, 6, 0], perk: '볼을 뺏으면 필살기 게이지가 더 찬다' }, b: { name: '사령관형', icon: 'pass', add: [0, 0, 6, 0, 3], perk: '내 패스를 받은 동료가 빨라진다' } },
  JAY: { a: { name: '수호신형', icon: 'eye', add: [3, 0, 0, 6, 0], perk: '슛에 몸을 날리는 순간이 빨라진다' }, b: { name: '빌드업형', icon: 'pass', add: [0, 0, 6, 0, 3], perk: '내 패스를 받은 동료가 빨라진다' } }
};

// ---- 필살기 ----  st2 = 2단계 효과. 3단계는 모두 "쓰고 나서 게이지 일부가 돌아온다"
const back = '쓰고 나서 게이지 35를 돌려받는다';
FB.ULTS = {
  meteor: { who: 'BY', st2: '쓸 수 있는 거리 20m → 26m', st3: back },
  blaze: { who: 'BY', name: '블레이즈 토네이도', tip: '불꽃 회오리로 둘레의 수비수를 날려 버리고, 다음 슛이 강해진다.', st2: '회오리가 닿는 거리 5m → 7m', st3: back },
  phantom: { who: 'HY', st2: '질주 시간 3.6초 → 5.2초', st3: back },
  bolt: { who: 'HY', name: '썬더볼트 슛', tip: '번개를 실은 빠른 슛. 골문에 가까울수록 막기 어렵다.', st2: '쓸 수 있는 거리 16m → 21m', st3: back },
  chrono: { who: 'KIRA', st2: '시간이 느려지는 시간 5초 → 7초', st3: back },
  route: { who: 'KIRA', name: '스타라이트 패스', tip: '아무도 끊을 수 없는 패스. 받은 동료는 빨라지고 슛도 강해진다.', st2: '받은 동료의 질주 시간 2초 → 3.2초', st3: back },
  arctic: { who: 'JW', def: 1, st2: '얼어붙는 시간 3초 → 4.5초', st3: back },
  cannon: { who: 'JW', name: '프로스트 캐논', tip: '먼 거리에서 쏘는 얼음 대포. 우리가 볼을 가졌을 때 쓴다.', st2: '쓸 수 있는 거리 28m → 코트 어디서나', st3: back },
  eagle: { who: 'JAY', def: 1, st2: '필요한 게이지 50 → 45', st3: '필요한 게이지 45 → 40' },
  wing: { who: 'JAY', name: '이글 윙 스로', tip: '독수리처럼 날아가는 롱스로. 최전방 동료에게 바로 이어진다.', st2: '받은 동료의 질주 시간 2초 → 3.2초', st3: back }
};
for (const k of FB.SLOTS) { const s = FB.SQUAD[k]; Object.assign(FB.ULTS[s.ult], { name: s.skill, tip: s.skillTip }); }
FB.ULT2 = { BY: 'blaze', HY: 'bolt', KIRA: 'route', JW: 'cannon', JAY: 'wing' };
FB.BOTHULT = { JW: 1, JAY: 1 }; // 수비용과 공격용이라 둘 다 쓴다. 나머지는 하나를 골라 장착한다

// ---- 합체 필살기 ----  한 경기에 한 번
FB.COMBOS = {
  thunder: { pair: ['HY', 'BY'], name: '썬더 메테오', tip: '번개 질주가 불타는 슛으로 이어진다. 24m 안에서 쓰면 반드시 골.', when: '둘 중 한 명이 상대 골문 24m 안에서 볼을 잡았을 때' },
  time: { pair: ['KIRA', 'HY'], name: '타임 라이트닝', tip: '시간을 멈춘 사이 둘이 번개처럼 질주한다.', when: '둘 중 한 명이 볼을 잡았을 때' },
  zero: { pair: ['JW', 'JAY'], name: '앱솔루트 제로', tip: '코트 전체를 얼려 상대를 멈추고 볼을 되찾는다.', when: '상대가 볼을 가졌을 때' }
};

// ---- 레벨 ----
const need = l => 60 + (l - 1) * 25, g = k => FB.save.gr[k];
FB.plv = (k, xp = g(k).xp) => { let lv = 1; while (lv < FB.GMAX && xp >= need(lv)) { xp -= need(lv); lv++; } return { lv, x: lv >= FB.GMAX ? 1 : xp, need: lv >= FB.GMAX ? 1 : need(lv) }; };
const lv = k => FB.plv(k).lv;
FB.matchXp = (i, win, draw) => (win ? 60 + i * 2 : draw ? 40 + i : 30 + i);
FB.growInit = () => { // 예전 저장: 지금까지 이긴 경기만큼 자란 상태로 시작
  const s = FB.save; if (s.gr) return; let xp = 0; for (let i = 0; i < s.next; i++) xp += FB.matchXp(i, 1); s.gr = Object.fromEntries(FB.SLOTS.map(k => [k, { xp, path: '', st: 1, u: 0, seen: {} }]));
};
FB.pathAdd = (k, i) => { const q = FB.save.gr && g(k), p = q && q.path && FB.PATHS[k][q.path]; return p ? Math.round(p.add[i] * (lv(k) >= FB.GLV.deep ? 1.5 : 1)) : 0; };
const ovr0 = FB.oppOvr; FB.oppOvr = i => ovr0(i) + Math.round(FB.clamp((i - 4) / 19, 0, 1) * 6 + FB.clamp((i - 22) / 17, 0, 1) * 5); // 우리가 자라는 만큼 상대도 강해진다(시뮬레이션으로 맞춤)
const statOf0 = FB.statOf; FB.statOf = (k, i) => statOf0(k, i) + FB.pathAdd(k, i);

// ---- 지금 쓰는 필살기 ----
FB.hasUlt2 = k => lv(k) >= FB.GLV.ult2;
FB.ultKind = k => (g(k).u && FB.hasUlt2(k) && !FB.BOTHULT[k] ? FB.ULT2[k] : FB.SQUAD[k].ult);
FB.comboOpen = id => FB.COMBOS[id].pair.every(k => lv(k) >= FB.GLV.combo);
FB.growCfg = () => ({ // 경기 엔진에 넘기는 값
  ults: Object.fromEntries(FB.SLOTS.map(k => [k, { k: FB.ultKind(k), alt: FB.BOTHULT[k] && FB.hasUlt2(k) ? FB.ULT2[k] : null, st: g(k).st }])),
  perks: Object.fromEntries(FB.SLOTS.map(k => [k, g(k).path])), combos: Object.keys(FB.COMBOS).filter(FB.comboOpen)
});
// 아직 안 한 일: 성장 방향 고르기 · 살 수 있는 필살기 단계 · 새로 열린 기술
FB.nextStage = k => { const n = g(k).st + 1; return n > 3 ? null : { n, lv: FB.GLV['st' + n], cost: FB.GCOST['st' + n], ok: lv(k) >= FB.GLV['st' + n] }; };
FB.growTodo = k => {
  const q = g(k), n = FB.nextStage(k), L = []; if (!q.path && lv(k) >= FB.GLV.path) L.push('path'); if (n && n.ok && FB.save.coins >= n.cost) L.push('stage'); if (FB.hasUlt2(k) && !q.seen.u2) L.push('u2');
  for (const id in FB.COMBOS) if (FB.COMBOS[id].pair.includes(k) && FB.comboOpen(id) && !q.seen[id]) L.push(id); return L;
};
FB.growNext = l => { const A = [[FB.GLV.path, '성장 방향 선택'], [FB.GLV.st2, '필살기 2단계'], [FB.GLV.ult2, '두 번째 필살기'], [FB.GLV.combo, '합체 필살기'], [FB.GLV.st3, '필살기 3단계'], [FB.GLV.deep, '성장 방향 강화']]; return A.find(a => a[0] > l); };
FB.growAt = l => { const A = { [FB.GLV.path]: '성장 방향 선택', [FB.GLV.st2]: '필살기 2단계 가능', [FB.GLV.ult2]: '두 번째 필살기 해금', [FB.GLV.combo]: '합체 필살기 조건 달성', [FB.GLV.st3]: '필살기 3단계 가능', [FB.GLV.deep]: '성장 방향 강화' }; return A[l]; };
// 경기 뒤 경험치. 올라간 선수 목록을 돌려준다
FB.growMatch = (i, win, draw, by) => {
  const base = Math.round(FB.matchXp(i, win, draw) * (1 + (FB.coachPerk ? FB.coachPerk('xp') : 0) / 100)), up = []; for (const k of FB.SLOTS) { const a = lv(k); g(k).xp += base + (by[k] || 0) * 12; const b = lv(k); if (b > a) { let t = ''; for (let l = a + 1; l <= b; l++) t = FB.growAt(l) || t; up.push({ k, lv: b, t }); } } return { xp: base, up };
};
})();
