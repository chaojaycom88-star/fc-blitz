// 감독의 전술: 세부 지시 · 선수 역할 · 상황별 전환 · 즉석 지시 · 전술 강화(감독 레벨마다 받는 전술 포인트)
(() => {
const FB = window.FB;
// ---- 세부 지시: [이름, 설명] ----
FB.DETAIL = {
  tempo: { name: '경기 템포', v: { slow: ['천천히', '볼을 오래 간수하며 정확하게 돌린다. 앞으로 가는 속도는 느리다.'], mid: ['보통', '상황에 맞춰 속도를 바꾼다.'], fast: ['빠르게', '한두 번 만지고 바로 앞으로 보낸다. 패스가 조금 거칠어진다.'] } },
  width: { name: '공격 폭', v: { narrow: ['좁게', '가운데에 모여 짧게 주고받는다. 볼을 잃어도 바로 붙는다.'], mid: ['보통', '대형 그대로 간격을 지킨다.'], wide: ['넓게', '옆줄까지 벌려 수비 사이를 넓힌다. 뺏기면 가운데가 빈다.'] } },
  press: { name: '압박 강도', v: { soft: ['거리 두기', '쉽게 덤비지 않고 패스 길을 막는다. 덜 뚫린다.'], mid: ['보통', '가까운 한 명이 붙는다.'], hard: ['강하게', '둘이 함께 달라붙는다. 더 많이 뺏지만 후반에 지친다.'] } },
  trans: { name: '볼을 뺏긴 뒤', v: { drop: ['바로 내려서기', '모두 제자리로 돌아가 역습을 막는다.'], mid: ['상황에 맞게', '가까운 선수만 붙고 나머지는 돌아간다.'], hunt: ['곧바로 되찾기', '3초 동안 둘이 달려들어 되찾는다. 뚫리면 뒤가 빈다.'] } },
  shoot: { name: '슛 선택', v: { early: ['과감하게', '조금 멀어도 보이면 때린다. 슛이 늘고 정확도는 떨어진다.'], mid: ['보통', '선수의 판단에 맡긴다.'], sure: ['확실할 때만', '골문 가까이까지 들어가서 때린다. 슛은 줄고 성공률은 오른다.'] } }
};
// ---- 선수 역할 ----
FB.ROLES = {
  BY: { '': ['기본', '대형의 자리를 지킨다.'], top: ['최전방 고정', '상대 골문 앞에 머물며 마무리만 노린다.'], drop: ['내려와 연결', '중원까지 내려와 볼을 받아 준다. 수비수가 끌려 나온다.'] },
  HY: { '': ['기본', '대형의 자리를 지킨다.'], wide: ['측면 질주', '옆줄을 따라 달리며 크로스를 노린다.'], in: ['안쪽 침투', '측면에서 골문 앞으로 파고들어 직접 때린다.'] },
  KIRA: { '': ['기본', '대형의 자리를 지킨다.'], play: ['지휘자', '가운데로 내려와 볼을 가장 많이 받고 나눠 준다.'], in: ['두 번째 공격수', '피보 옆까지 올라가 슛을 노린다.'] },
  JW: { '': ['기본', '대형의 자리를 지킨다.'], stay: ['뒤를 지킨다', '공격 때도 올라가지 않고 역습에 대비한다.'], join: ['공격 가담', '공격 때 앞으로 올라간다. 볼을 잃으면 뒤가 빈다.'] },
  JAY: { '': ['균형', '볼이 멀면 앞으로 나와 뒷공간을 지우고, 우리 볼이면 빌드업을 거든다.'], short: ['짧게 연결', '가까운 동료에게 굴려 주고 천천히 올라간다.'], long: ['긴 스로', '맨 앞 동료에게 한 번에 보낸다.'], sweep: ['스위퍼', '높은 자리에서 뒷공간을 지우고, 발로 몰고 나와 공격 숫자를 늘린다. 볼을 잃으면 골문이 빈다.'], stay: ['골문 사수', '골문 가까이에 머문다. 중거리 슛에 강하지만 공격은 넷이 풀어야 한다.'] }
};
FB.rolePos = (k, ro, f, s, w) => { // 공격 때 선수 역할과 공격 폭에 따라 서는 자리가 바뀐다 (f 0 우리 골문 ~ 1 상대 골문, s 좌우)
  const L = (a, b, t) => a + (b - a) * t;
  if (k === 'BY') { if (ro === 'top') { f += .07; s = L(s, .5, .5); } if (ro === 'drop') { f -= .13; s = L(s, .5, .4); } }
  if (k === 'HY') { if (ro === 'wide') s = s > .5 ? .97 : .03; if (ro === 'in') { f += .1; s = L(s, .5, .62); } }
  if (k === 'KIRA') { if (ro === 'play') { f -= .1; s = L(s, .5, .7); } if (ro === 'in') { f += .16; s = L(s, .5, .5); } }
  if (k === 'JW') { if (ro === 'stay') f -= .14; if (ro === 'join') { f += .2; s = s === .5 ? .58 : s; } }
  return [f, Math.max(.02, Math.min(.98, .5 + (s - .5) * (w === 'wide' ? 1.22 : w === 'narrow' ? .62 : 1)))];
};
FB.ACE = { '': '모두 고르게' }; // 공격 중심 선수: 패스가 몰리지만, 상대도 그 길을 읽는다
// ---- 상황별 전환 (후반부터) ----
FB.SITU = {
  lead: { name: '이기고 있을 때', v: { keep: ['그대로', '짠 작전을 유지한다.'], lock: ['잠그기', '라인을 내리고 천천히 돌리며 시간을 보낸다.', { line: 'low', press: 'soft', tempo: 'slow', trans: 'drop' }], more: ['한 골 더', '압박을 올려 쐐기 골을 노린다.', { line: 'high', press: 'hard', trans: 'hunt' }] } },
  behind: { name: '지고 있을 때', v: { keep: ['그대로', '짠 작전을 유지한다.'], push: ['몰아치기', '라인을 올리고 빠르게 밀어붙인다.', { line: 'high', press: 'hard', tempo: 'fast', shoot: 'early' }], all: ['총공세', '대형까지 파워 어택으로 바꿔 골만 노린다.', { line: 'high', press: 'hard', tempo: 'fast', shoot: 'early', trans: 'hunt' }, 'power'] } }
};
// ---- 감독 모드 즉석 지시: 10초 동안 작전을 덮어쓴다 ----
FB.SHOUT = {
  press: { name: '압박', icon: 'press', say: '앞에서부터 붙어!', o: { line: 'high', press: 'hard', trans: 'hunt' } },
  calm: { name: '침착하게', icon: 'pass', say: '천천히, 볼 돌려!', o: { atk: 'poss', tempo: 'slow', shoot: 'sure' } },
  run: { name: '뒷공간', icon: 'bolt', say: '뒷공간으로 뛰어!', o: { atk: 'fast', tempo: 'fast', width: 'wide' } },
  shoot: { name: '때려', icon: 'shoot', say: '보이면 바로 때려!', o: { shoot: 'early', tempo: 'fast' } },
  lock: { name: '잠가', icon: 'lock', say: '내려서서 막아!', o: { line: 'low', press: 'soft', trans: 'drop' } }
};
FB.SHOUT_T = 10; FB.SHOUT_CD = 6;
// 운영마다 어울리는 세부 지시. 우리 팀은 운영을 고르면 이 값으로 시작하고, 상대 팀도 이대로 뛴다
const STYLE = { balance: {}, press: { press: 'hard', trans: 'hunt', tempo: 'fast' }, low: { press: 'soft', trans: 'drop' }, poss: { tempo: 'slow', width: 'wide', shoot: 'sure' }, fast: { tempo: 'fast', width: 'wide' }, pivo: { width: 'narrow' } };
Object.entries(STYLE).forEach(([k, v]) => Object.assign(FB.PLANS[k], v));
const D0 = { tempo: 'mid', width: 'mid', press: 'mid', trans: 'mid', shoot: 'mid', ace: '', rBY: '', rHY: '', rKIRA: '', rJW: '', rJAY: '', lead: 'keep', behind: 'keep' };
const base = FB.planOf; FB.planOf = p => { const q = typeof p === 'string' ? FB.PLANS[p] : p || {}, r = base(p); for (const k in D0) r[k] = q[k] ?? D0[k]; return r; };
FB.applyPreset = (k, old) => { const n = FB.planOf(k), o = FB.planOf(old); for (const q of ['power', 'ace', 'lead', 'behind', 'rBY', 'rHY', 'rKIRA', 'rJW', 'rJAY']) n[q] = o[q]; return n; }; // 운영만 바꾸고 역할과 상황별 지시는 남긴다

// ---- 전술 강화 ----
//   a = 단계마다 더해지는 효과, m = 3단계(완성)에 붙는 효과
//   steal 볼 뺏기 · cut 패스 차단 · save 선방 · duel 돌파(%p) · def 수비 대결(%p) · pass 패스 안전 · keep 볼 간수 · shot 슛 정확 · run 역습 속도 · brk 역습 시간(초) · gauge 게이지 · stam 후반 체력 · far 상대 중거리 슛 방해
FB.BOOST = {
  'line.high': { name: '전방 사냥', a: { steal: .08 }, m: { stam: 1 }, t: '볼 뺏기 확률 +8%', mt: '후반에도 지치지 않는다' },
  'line.mid': { name: '중원 장악', a: { cut: .05 }, m: { gauge: .15 }, t: '패스 차단 확률 +5%', mt: '필살기 게이지가 15% 빨리 찬다' },
  'line.low': { name: '골문 잠금', a: { save: .02 }, m: { far: .3 }, t: '골레이로 선방 범위 +2%', mt: '상대 중거리 슛이 부정확해진다' },
  'mark.man': { name: '그림자 수비', a: { steal: .06, def: 1 }, m: { def: 4 }, t: '볼 뺏기 +6%, 수비 대결 +1%p', mt: '수비 대결 성공률 +4%p 더' },
  'mark.mix': { name: '읽는 수비', a: { steal: .03, cut: .03 }, m: { gauge: .1 }, t: '볼 뺏기와 패스 차단 +3%', mt: '필살기 게이지가 10% 빨리 찬다' },
  'mark.zone': { name: '길목 차단', a: { cut: .08 }, m: { stam: 1 }, t: '패스 차단 확률 +8%', mt: '후반에도 지치지 않는다' },
  'atk.free': { name: '번뜩임', a: { duel: 1.5 }, m: { gauge: .2 }, t: '돌파 성공률 +1.5%p', mt: '필살기 게이지가 20% 빨리 찬다' },
  'atk.poss': { name: '볼 간수', a: { pass: .08, keep: .06 }, m: { shot: .08 }, t: '패스 차단 -8%, 볼 뺏김 -6%', mt: '슛 정확도 +8%' },
  'atk.fast': { name: '번개 역습', a: { run: .02 }, m: { brk: 2 }, t: '역습 때 달리는 속도 +2%', mt: '역습 시간이 3초에서 5초로' },
  'atk.pivo': { name: '피보 연계', a: { pivo: .07 }, m: { pkeep: .3 }, t: '피보의 슛 정확도 +7%', mt: '피보가 볼을 잘 뺏기지 않는다' },
  'form.diamond': { name: '단단한 간격', a: { pass: .04, duel: .5 }, m: { gauge: .1 }, t: '패스 차단 -4%, 돌파 +0.5%p', mt: '필살기 게이지가 10% 빨리 찬다' },
  'form.box': { name: '두 줄 수비', a: { save: .012, steal: .04 }, m: { slowb: .06 }, t: '선방 범위 +1.2%, 볼 뺏기 +4%', mt: '상대 역습이 느려진다' },
  'form.rot': { name: '자리 바꾸기', a: { pass: .08 }, m: { run: .03 }, t: '패스 차단 -8%', mt: '역습 때 달리는 속도 +3%' },
  'form.power': { name: '화력 집중', a: { shot: .05 }, m: { duel: 3 }, t: '슛 정확도 +5%', mt: '돌파 성공률 +3%p' }
};
FB.BMAX = 3; FB.bcost = r => r + 1; // 1 · 2 · 3 포인트
FB.boostName = k => { const [g, v] = k.split('.'); return g === 'form' ? `${FB.TACTICS[v].name} 대형` : `${FB.PLANOPT[g].v[v][0]}`; };
FB.tpAll = (n = FB.level().lv) => n - 1 + Math.floor(n / 5); FB.tpAt = n => FB.tpAll(n) - FB.tpAll(n - 1);
const tb = () => FB.save.tb || (FB.save.tb = {});
FB.tpUsed = () => Object.values(tb()).reduce((s, r) => s + r * (r + 1) / 2, 0); FB.tpLeft = () => FB.tpAll() - FB.tpUsed();
FB.boostUp = k => { const r = tb()[k] || 0; if (r >= FB.BMAX || FB.tpLeft() < FB.bcost(r)) return false; tb()[k] = r + 1; return true; };
FB.boostOf = (p, form, T) => { // 지금 쓰는 전술에 걸린 강화를 모두 더한 값
  const K = { steal: 0, cut: 0, save: 0, duel: 0, def: 0, pass: 0, keep: 0, shot: 0, run: 0, brk: 0, gauge: 0, stam: 0, far: 0, pivo: 0, pkeep: 0, slowb: 0 }; if (!T) return K;
  for (const k of ['line.' + p.line, 'mark.' + p.mark, 'atk.' + p.atk, 'form.' + form]) { const r = T[k] || 0, B = FB.BOOST[k]; if (!r || !B) continue; for (const q in B.a) K[q] += B.a[q] * r; if (r >= FB.BMAX) for (const q in B.m) K[q] += B.m[q]; } return K;
};
})();
