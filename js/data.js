// 우리동네 파이브 — 선수·개인기·상점·미션·대회 데이터와 저장
(() => {
const FB = window.FB = window.FB || {};

// ---- 우리 팀 다섯 명 ----
//   base = 기본 능력치 [슛, 스피드, 패스, 수비, 기술], ult = 필살기 종류
FB.SLOTS = ['JAY', 'JW', 'KIRA', 'HY', 'BY'];
FB.STAT = ['슛', '스피드', '패스', '수비', '기술'];
FB.STATTIP = ['슛이 더 강하고 정확해진다', '더 빨리 달린다', '패스가 정확해진다', '볼을 더 잘 뺏는다', '개인기 성공률이 오른다'];
// 골레이로는 필드 선수와 다른 능력치를 쓴다 (칸 번호는 같아서 예전 저장도 그대로 이어진다)
FB.GKSTAT = ['1대1', '반응', '빌드업', '선방', '위치선정'];
FB.GKTIP = ['가까운 거리의 슛을 더 잘 막는다', '슛에 더 빨리 몸을 날린다', '볼을 빨리, 정확하게 던져 공격을 시작한다', '더 멀리 있는 슛까지 손이 닿는다', '좋은 자리를 먼저 잡고 흐른 볼을 챙긴다'];
FB.statNames = k => (k === 'JAY' ? FB.GKSTAT : FB.STAT); FB.statTips = k => (k === 'JAY' ? FB.GKTIP : FB.STATTIP);
FB.SQUAD = {
  BY: {
    name: '차영민', num: 9, pos: '피보', role: '스트라이커', color: '#ff5a1f', dark: '#7a1406', aura: '#ff7a2a', hair: '#b3323a', hairL: '#dd6468', style: 'spiky', skin: '#f3cfb2',
    base: [78, 70, 62, 52, 68], ult: 'meteor', skill: '메테오 임팩트 슛', skillTip: '불타는 강슛. 골키퍼까지 밀어내며 골문에 꽂힌다.',
    bio: '178cm · 왼발잡이 · 탄탄한 근육질의 골잡이', goal: '내 왼발이 답이다!', def: '앞에서부터 막는다!',
    lines: ['마무리는 내 왼발에 맡겨!', '오늘도 골망 한번 찢어 볼까?', '패스만 줘. 나머지는 내가 할게.', '벽에 적은 우리 이름, 아직 보여?', '스무 해 전에도 여기서 공 찼는데.']
  },
  HY: {
    name: '이기범', num: 11, pos: '아라', role: '스피드 윙어', color: '#f5b800', dark: '#6b4300', aura: '#ffe14a', hair: '#23262f', hairL: '#4b515f', style: 'messy', goggles: true, skin: '#f1ccab',
    base: [66, 82, 64, 56, 74], ult: 'phantom', skill: '라이트닝 팬텀 돌파', skillTip: '몇 초 동안 번개처럼 질주. 부딪힌 수비수는 나가떨어진다.',
    bio: '182cm · 오른발잡이 · 날렵한 체형', goal: '번개보다 빠르게!', def: '내 스피드에선 못 도망쳐!',
    lines: ['누구도 나를 못 따라와!', '몸은 다 풀렸어. 언제 시작해?', '측면은 내 전용 도로야.', '혼자 뛰는 것보다 백 배는 재밌어.', '꼴찌가 떡볶이 사기, 아직 유효해.']
  },
  KIRA: {
    name: '조찬영', num: 10, pos: '아라', role: '빌드업 윙어', color: '#22a7f0', dark: '#0a2f6b', aura: '#59d0ff', hair: '#c3c8d2', hairL: '#f6f8fc', style: 'fluffy', skin: '#f3dcc6',
    base: [66, 72, 80, 56, 76], ult: 'chrono', skill: '크로노 빌드업', skillTip: '시간의 흐름을 늦춰 상대 전원이 느려진다.',
    bio: '177cm · 균형 잡힌 민첩 체형 · 패스 마스터', goal: '전부 계산대로야.', def: '그 패스, 읽었어.',
    lines: ['세 수 앞까지 다 보여.', '리듬만 맞추면 이길 수 있어.', '빈 공간은 내가 만들게.', '멀리 갔다 와 보니 여기가 제일 좋더라.', '틀려도 돼. 떡볶이만 사면 되니까.']
  },
  JW: {
    name: '박재원', num: 8, pos: '픽소', role: '수비·빌드업', color: '#12b76a', dark: '#064a35', aura: '#4dffb0', hair: '#20232c', hairL: '#474e5e', style: 'short', skin: '#f6d9bc',
    base: [60, 64, 76, 80, 60], ult: 'arctic', skill: '아크틱 월', skillTip: '주변 상대를 얼려 버리고 볼을 되찾아 온다.',
    bio: '182cm · 단단한 체형 · 롱패스와 경기 조율', goal: '롱패스만 있는 줄 알았지?', def: '여긴 내 구역이야!',
    lines: ['뒤는 걱정 말고 올라가.', '긴장 풀어. 내가 있잖아.', '한 골 먹으면 두 골 넣자.', '꼬마 때 약속, 까먹기 없기랬지.', '새벽 일 끝나고 바로 왔어. 뛰자.']
  },
  JAY: {
    name: '노용진', num: 1, pos: '골레이로', role: '골키퍼', color: '#9b5cff', dark: '#32106e', aura: '#b98aff', hair: '#1b2f5e', hairL: '#2f4d8c', style: 'helmet', glove: true, skin: '#eecb9f',
    base: [60, 66, 70, 82, 58], ult: 'eagle', skill: '이글 아이 세이브', skillTip: '상대 슛 순간 세이브 버튼을 누르면 무조건 막아 낸다.',
    bio: '189cm · 긴 팔다리 · 반사신경과 롱스로', goal: '골레이로도 골 넣는다고!', def: '이글 아이는 못 속여!',
    lines: ['골문은 내가 지킨다.', '한 골도 허락하지 않아.', '뒤에서 다 보고 있다. 가자!', '다섯 명이어야 하잖아, 우리.', '이제 눈 안 감아. 거의.']
  }
};

// ---- 개인기: 방향 + 성격이 모두 다름 ----
FB.TRICKS = {
  step: { name: '헛다리 짚기', tip: '속인 뒤 그대로 치고 나가는 기본기', cost: 0, cd: 2.2, dash: 8.6, turn: 0.35, stars: 1 },
  sole: { name: '솔 롤', tip: '발바닥으로 굴려 옆으로 빠지기. 재사용이 가장 빠름', cost: 400, cd: 1.3, dash: 7.2, turn: 1.25, stars: 1 },
  vturn: { name: 'V턴', tip: '뒤로 끌었다가 방향 전환. 탈압박용', cost: 700, cd: 1.8, dash: 7.8, turn: 2.2, stars: 2 },
  croq: { name: '라 크로케타', tip: '좁은 틈을 순간 이동처럼 통과', cost: 1200, cd: 2.0, dash: 10.5, turn: 0.75, stars: 3 },
  elas: { name: '엘라스티코', tip: '성공하면 다음 슛이 훨씬 강해짐', cost: 1800, cd: 2.4, dash: 8.8, turn: 0.6, stars: 4, shot: 1 },
  mars: { name: '마르세유 턴', tip: '한 바퀴 돌며 주변 수비를 모두 따돌림', cost: 2600, cd: 2.8, dash: 8.2, turn: 0.2, stars: 5, area: 1 }
};

// ---- 전술 ----  각 자리 [앞뒤 0~1, 좌우 0~1] (공격 때 / 수비 때)
FB.TACTICS = {
  diamond: { name: '다이아몬드', code: '1-2-1', tip: '공수 균형. 양 윙이 넓게 벌립니다.',
    atk: { JW: [.34, .5], KIRA: [.58, .14], HY: [.6, .86], BY: [.8, .5] }, def: { JW: [.14, .5], KIRA: [.28, .28], HY: [.28, .72], BY: [.44, .5] } },
  box: { name: '박스', code: '2-2', tip: '뒤를 두 명이 지켜 역습에 강합니다.',
    atk: { JW: [.36, .3], KIRA: [.42, .72], HY: [.7, .8], BY: [.78, .28] }, def: { JW: [.14, .36], KIRA: [.15, .64], HY: [.34, .68], BY: [.36, .32] } },
  rot: { name: '4-0 로테이션', code: '4-0', tip: '피보 없이 네 명이 자리를 바꿉니다. 패스 길이 많아져요.',
    atk: { JW: [.36, .4], KIRA: [.5, .12], HY: [.52, .88], BY: [.6, .56] }, def: { JW: [.14, .42], KIRA: [.22, .22], HY: [.24, .78], BY: [.34, .56] } },
  power: { name: '파워 어택', code: '1-3', tip: '세 명이 전방으로. 골도 실점도 많아집니다.',
    atk: { JW: [.44, .5], KIRA: [.74, .16], HY: [.76, .84], BY: [.84, .46] }, def: { JW: [.16, .5], KIRA: [.38, .26], HY: [.38, .74], BY: [.5, .5] } }
};

// ---- 경기 운영 (감독의 작전) ----
//   line = 수비 라인, mark = 수비 방식, atk = 공격 방식, power = 막판 파워플레이(골레이로 전진)
FB.PLANOPT = {
  line: { name: '수비 라인', v: { high: ['하이 프레스', '상대 진영부터 둘이 달라붙는다. 뒷공간이 비고 후반에 지친다.'], mid: ['미들 블록', '중앙선 부근에서 자리를 잡고 끊을 때를 고른다.'], low: ['로우 블록', '골문 앞 10m에 좁게 내려선다. 중거리 슛은 내준다.'] } },
  mark: { name: '수비 방식', v: { man: ['대인', '맡은 선수를 끝까지 따라간다. 1대1에 자신 있을 때.'], mix: ['혼합', '볼 쪽은 대인, 반대쪽은 지역으로 지킨다.'], zone: ['지역', '자리를 지키며 패스 길을 막는다. 덜 지친다.'] } },
  atk: { name: '공격 방식', v: { free: ['자유롭게', '선수들의 판단에 맡긴다.'], poss: ['점유', '짧은 패스로 돌리며 확실한 찬스를 기다린다.'], fast: ['빠른 역습', '볼을 뺏으면 3초 안에 앞으로 내달린다.'], pivo: ['피보 플레이', '피보에게 붙이고 돌아서거나 내준다.'] } },
  power: { name: '막판 파워플레이', v: { off: ['쓰지 않음', '골레이로는 골문을 지킨다.'], on: ['지고 있으면', '후반 막판 골레이로까지 올라가 5대4로 몰아친다. 골문이 빈다.'] } }
};
FB.PLANS = {
  balance: { name: '균형', icon: 'swap', tip: '상대를 보며 유연하게 대응하는 기본 운영', line: 'mid', mark: 'mix', atk: 'free' },
  press: { name: '전방 압박', icon: 'press', tip: '라인을 올려 상대 진영에서 볼을 뺏는다', line: 'high', mark: 'man', atk: 'fast' },
  low: { name: '로우 블록', icon: 'eye', tip: '골문 앞을 잠그고 한 번의 역습을 노린다', line: 'low', mark: 'zone', atk: 'fast' },
  poss: { name: '점유율', icon: 'pass', tip: '볼을 오래 가지고 상대를 끌어낸다', line: 'mid', mark: 'zone', atk: 'poss' },
  fast: { name: '빠른 역습', icon: 'bolt', tip: '중원에서 끊어 바로 뒷공간으로', line: 'mid', mark: 'mix', atk: 'fast' },
  pivo: { name: '피보 플레이', icon: 'shoot', tip: '피보를 기둥 삼아 골문 앞에서 승부', line: 'mid', mark: 'man', atk: 'pivo' }
};
// ? 버튼 설명: 무엇인지, 어떻게 뛰는지, 강점, 약점, 언제 쓰는지
FB.HELP = {
  balance: { d: '한쪽으로 치우치지 않는 기본 운영입니다. 상대가 어떻게 나오는지 보고 맞춰 갑니다.', h: ['중앙선 부근에서 수비를 시작한다', '볼 가까이는 대인, 반대쪽은 지역으로 지킨다', '공격은 선수들이 그때그때 판단한다'], g: '크게 불리한 상대가 없고 체력 소모가 고르다', b: '크게 유리한 상대도 없다', w: '상대 스타일을 아직 모를 때, 앞서 있지도 뒤지지도 않을 때' },
  press: { d: '수비 라인을 끌어올려 상대 진영에서부터 볼을 뺏는 운영입니다.', h: ['볼을 가진 선수에게 둘이 달라붙는다', '한 명씩 맡아 끝까지 따라간다', '뺏으면 골문이 가까우니 바로 마무리한다'], g: '패스를 돌리는 점유율 팀이 실수하게 만든다', b: '뒷공간이 비어 빠른 역습에 약하고, 후반에 빨리 지친다', w: '상대가 점유율 스타일일 때, 지고 있어서 빨리 볼이 필요할 때' },
  low: { d: '골문 앞 10m에 네 명이 좁게 내려서서 잠그는 운영입니다.', h: ['무리하게 뺏지 않고 가운데 길을 막는다', '자리를 지키며 상대가 지치길 기다린다', '볼을 끊으면 빈 뒷공간으로 한 번에 나간다'], g: '달릴 공간을 주지 않아 빠른 역습 팀을 멈춘다', b: '중거리 슛을 내주고, 골문 앞에서 버티는 피보에게 약하다', w: '앞서고 있을 때, 상대가 우리보다 훨씬 강하고 빠를 때' },
  poss: { d: '짧은 패스를 이어 볼을 오래 가지고 있는 운영입니다.', h: ['볼 가진 선수 옆에 늘 패스 길 둘을 만든다', '무리한 슛 대신 확실한 찬스를 기다린다', '수비 때는 자리를 지켜 체력을 아낀다'], g: '중앙에 자리 잡은 미들 블록을 끌어내 틈을 만든다', b: '전방에서 강하게 압박하는 팀에게 볼을 뺏기기 쉽다', w: '상대가 미들 블록일 때, 앞선 채로 시간을 보내고 싶을 때' },
  fast: { d: '볼을 뺏은 직후 3초 안에 골문까지 가는 운영입니다.', h: ['중원에서 패스를 끊는다', '뺏는 순간 양쪽 아라가 앞으로 내달린다', '패스 횟수를 줄이고 곧장 앞으로 보낸다'], g: '라인을 올린 하이 프레스의 뒷공간을 찌른다', b: '내려서서 기다리는 로우 블록에는 달릴 공간이 없다', w: '상대가 라인을 높게 올릴 때, 우리 선수들이 더 빠를 때' },
  pivo: { d: '최전방 피보에게 볼을 붙이고 그 주변에서 승부를 보는 운영입니다.', h: ['피보가 골문을 등지고 볼을 지킨다', '직접 돌아서 슛을 하거나 뒤로 내준다', '달려드는 아라가 두 번째 슛을 노린다'], g: '골문 앞에 내려선 로우 블록을 안쪽에서 무너뜨린다', b: '피보에게 가는 길을 끊는 미들 블록에 약하다', w: '상대가 로우 블록일 때, 피보의 슛 능력치가 높을 때' },
  diamond: { d: '맨 뒤에 픽소, 양옆에 아라, 맨 앞에 피보가 서는 풋살의 기본 대형입니다.', h: ['픽소가 뒤에서 볼을 나눠 준다', '아라 둘이 넓게 벌려 옆길을 연다', '피보가 앞에서 볼을 받아 준다'], g: '패스 길이 고르게 생기고 역할이 분명하다', b: '한 명이 뚫리면 뒤에 픽소 혼자 남는다', w: '어떤 상대와도 무난하게. 처음이라면 이 대형' },
  box: { d: '뒤에 둘, 앞에 둘이 네모꼴로 서는 단단한 대형입니다.', h: ['뒤의 두 명이 항상 골문 앞을 지킨다', '앞의 두 명이 주고받으며 공격한다', '좌우 간격을 일정하게 유지한다'], g: '뒤가 든든해 역습을 잘 막는다', b: '가운데를 이어 줄 선수가 없어 공격이 단순해진다', w: '상대가 빠를 때, 앞선 점수를 지키고 싶을 때' },
  rot: { d: '피보를 따로 두지 않고 네 명이 나란히 서서 계속 자리를 바꾸는 대형입니다.', h: ['네 명이 돌아가며 앞으로 빠져나간다', '수비가 따라오면 그 빈자리로 패스한다', '짧은 패스를 빠르게 이어 간다'], g: '패스 길이 많고 대인 수비를 헷갈리게 한다', b: '골문 앞에 기다리는 선수가 적다', w: '점유율 운영과 함께 쓸 때, 패스 능력치가 높을 때' },
  power: { d: '픽소 한 명만 남기고 세 명이 전방으로 올라가는 공격 대형입니다.', h: ['세 명이 상대 골문 가까이에 선다', '슛 뒤에 흐른 볼까지 노린다', '볼을 잃으면 곧장 뒤로 뛰어야 한다'], g: '골문 앞에 우리 선수가 많아 골이 늘어난다', b: '뒤가 비어 실점도 함께 늘어난다', w: '지고 있어서 골이 꼭 필요할 때' }
};
FB.planOf = p => { const q = { line: 'mid', mark: 'mix', atk: 'free', power: 'off', ...(typeof p === 'string' ? FB.PLANS[p] : p) }; return { line: q.line, mark: q.mark, atk: q.atk, power: q.power }; };
FB.planKey = p => Object.keys(FB.PLANS).find(k => ['line', 'mark', 'atk'].every(q => FB.PLANS[k][q] === p[q])) || '';
// 상성 규칙: [수비 쪽 조건, 공격 쪽 조건, 점수(+면 수비가 유리), 이유]. 조건의 글자 = 라인·수비 방식·대형 / 공격 방식·대형
FB.DUELS = [
  [{ line: 'high' }, { atk: 'poss' }, 3, '하이 프레스가 짧은 패스를 돌릴 틈을 주지 않는다'],
  [{ line: 'high' }, { atk: 'fast' }, -2, '하이 프레스 뒤에 남은 빈 공간을 빠른 역습이 찌른다'],
  [{ line: 'high' }, { atk: 'pivo' }, -1, '피보에게 한 번에 붙이는 볼이 하이 프레스를 넘어간다'],
  [{ line: 'high' }, { atk: 'free' }, 1, '약속된 움직임이 없으면 하이 프레스에 당황한다'],
  [{ line: 'mid' }, { atk: 'poss' }, -1, '점유율 공격이 미들 블록을 끌어내 틈을 만든다'],
  [{ line: 'mid' }, { atk: 'pivo' }, 1, '미들 블록이 피보에게 가는 길목을 끊는다'],
  [{ line: 'low' }, { atk: 'fast' }, 2, '로우 블록 앞에서는 빠른 역습이 달릴 공간이 없다'],
  [{ line: 'low' }, { atk: 'pivo' }, -2, '피보가 로우 블록 바로 앞에서 버티고 돌아선다'],
  [{ line: 'low' }, { atk: 'free' }, -1, '로우 블록은 중거리 슛을 내준다'],
  [{ mark: 'man' }, { atk: 'poss' }, 1, '대인 수비가 패스 받을 선수마다 따라붙는다'],
  [{ mark: 'man' }, { atk: 'fast' }, -1, '대인 수비는 끌려 나가서 역습 때 뒤가 빈다'],
  [{ mark: 'man' }, { atk: 'pivo' }, -1, '피보가 대인 수비수를 등지고 1대1로 돌아선다'],
  [{ mark: 'zone' }, { atk: 'poss' }, -1, '지역 수비 사이사이로 짧은 패스가 이어진다'],
  [{ mark: 'zone' }, { atk: 'fast' }, 1, '지역 수비가 자리를 지켜 역습 길을 막는다'],
  [{ mark: 'man' }, { form: 'rot' }, -1, '4-0 로테이션의 자리 바꾸기가 대인 수비를 헷갈리게 한다'],
  [{ mark: 'zone' }, { form: 'rot' }, 1, '4-0 로테이션은 골문 앞이 비어 지역 수비가 편하다'],
  [{ line: 'low' }, { form: 'power' }, -1, '파워 어택의 세 명이 로우 블록을 골문까지 밀어붙인다'],
  [{ line: 'mid' }, { form: 'box' }, 1, '박스 대형은 가운데를 이을 선수가 없어 미들 블록에 막힌다'],
  [{ form: 'box' }, { atk: 'fast' }, 1, '뒤에 둘이 남는 박스 대형이 역습을 막는다'],
  [{ form: 'power' }, { atk: 'fast' }, -1, '파워 어택은 뒤에 한 명만 남아 역습에 약하다']
];
FB.LEVEL = { line: { high: .2, mid: -.3, low: 2.6 }, atk: { free: .4, poss: -3.1, fast: .9, pivo: 1.8 }, form: { diamond: [0, 0], box: [1.2, 1.1], rot: [.6, 1.9], power: [-.2, 0] } }; // 어느 운영도 그 자체로 이득이 되지 않게 맞춘 값(시뮬레이션으로 정함)
FB.OPFORM = { low: 'box', poss: 'rot' }; // 상대 팀이 운영에 맞춰 쓰는 대형 (나머지는 다이아몬드)
FB.duel = (d, df, a, af) => { // 수비 쪽 운영·대형 ↔ 공격 쪽 운영·대형. s > 0 이면 수비가 유리
  const D = { line: d.line, mark: d.mark, form: df }, A = { atk: a.atk, form: af }, ok = (c, q) => Object.keys(c).every(k => c[k] === q[k]), L = FB.DUELS.filter(r => ok(r[0], D) && ok(r[1], A)); return { s: L.reduce((n, r) => n + r[2], 0), why: L.map(r => [r[2], r[3]]) };
};
FB.edge = (d, df, a, af) => Math.max(-2, Math.min(2, FB.duel(d, df, a, af).s * .65)); // 경기 엔진에 쓰는 세기
FB.verdict = s => (s >= 2 ? 1 : s <= -2 ? -1 : 0); // 2점 이상 벌어져야 유리·불리
FB.matchup = (p, f, q, g) => { // 우리(p, f) 대 상대(q, g): 수비·공격·종합
  const d = FB.duel(p, f, q, g), a = FB.duel(q, g, p, f); return { def: d.s, atk: -a.s, all: d.s - a.s, why: [...d.why.map(([v, t]) => [v, t, '수비']), ...a.why.map(([v, t]) => [-v, t, '공격'])].sort((x, y) => Math.abs(y[0]) - Math.abs(x[0])) };
};

// ---- 상점: 유니폼·볼·세리머니 ----
FB.KITS = { // pat = 무늬(kits.js), foil = 빛 반사 정도, ink = 등번호 색
  navy: { name: '오리지널 네이비', kit: '#1e2850', trim: '#d9a648', cost: 0, tip: '첫 유니폼. 금색 옆선이 들어간 기본 디자인' },
  retro: { name: '골목 레트로', kit: '#f4ead0', trim: '#c8452d', alt: '#1f6b4a', pat: 'hoop', pants: '#1f6b4a', sock: '#1f6b4a', ink: '#123f2c', cost: 500, tip: '30년 전 골목 팀을 되살린 초록 가로줄' },
  white: { name: '화이트 나이트', kit: '#f3f6fb', trim: '#e8b43a', alt: '#1f4fd8', pat: 'sash', pants: '#14245c', sock: '#f3f6fb', ink: '#14245c', cost: 900, tip: '어깨에서 허리로 흐르는 푸른 기사단 띠' },
  crimson: { name: '크림슨 러시', kit: '#d0162f', trim: '#ffd9a0', alt: '#7c0a1c', pat: 'stripe', pants: '#ffffff', sock: '#7c0a1c', ink: '#ffffff', cost: 1500, tip: '붉은 세로줄과 흰 바지의 명문 클럽 스타일' },
  volt: { name: '볼트 옐로', kit: '#d9f020', trim: '#14161c', alt: '#5fd400', pat: 'volt', pants: '#11140a', sock: '#d9f020', ink: '#11140a', cost: 2300, tip: '네온빛 그라데이션을 가르는 검은 번개' },
  sakura: { name: '벚꽃 바람', kit: '#ffd3e4', trim: '#d63a78', alt: '#ffffff', pat: 'petal', pants: '#ffffff', sock: '#f0568f', ink: '#b3205c', foil: .25, cost: 3200, tip: '가지마다 핀 벚꽃과 흩날리는 꽃잎' },
  royal: { name: '로열 벨벳', kit: '#4a16b0', trim: '#ffd54a', alt: '#1f0760', pat: 'royal', pants: '#1f0760', sock: '#4a16b0', foil: .5, cost: 4500, tip: '보라 벨벳에 금실로 누빈 마름모. 은은하게 빛난다' },
  dragon: { name: '청룡', kit: '#00627e', trim: '#ffd866', alt: '#022436', pat: 'dragon', pants: '#04263f', sock: '#00627e', foil: .7, cost: 6500, tip: '비늘과 파도 위로 몸을 휘감은 황금 용' },
  black: { name: '블랙 골드 윙', kit: '#14141a', trim: '#ffcf3a', alt: '#000000', pat: 'gold', pants: '#0c0c11', sock: '#14141a', foil: 1, cost: 9000, tip: '검은 대리석에 새긴 금맥과 황금 날개' },
  galaxy: { name: '은하수', kit: '#2a1277', trim: '#9fe8ff', alt: '#ff4f9a', pat: 'galaxy', pants: '#150a48', sock: '#7a1fa8', ink: '#ffffff', foil: 1.4, cost: 14000, tip: '별자리와 유성이 흐르고, 움직일 때마다 오로라처럼 반짝인다' }
};
FB.BALLS = {
  classic: { name: '클래식', a: '#ffffff', b: '#17181d', trail: '#ffffff', cost: 0 },
  sunset: { name: '선셋', a: '#ffe7b0', b: '#ff5a1f', trail: '#ff9a3c', cost: 500 },
  neon: { name: '네온 블루', a: '#0c1c3c', b: '#28e0ff', trail: '#28e0ff', cost: 1000 },
  sakura: { name: '벚꽃', a: '#fff0f6', b: '#ff6fae', trail: '#ff9acb', cost: 1400 },
  gold: { name: '황금공', a: '#ffd54a', b: '#8a5a00', trail: '#ffe27a', cost: 3500 }
};
FB.CELEBS = {
  fist: { name: '주먹 불끈', cost: 0 },
  plane: { name: '비행기', cost: 300 },
  flip: { name: '백플립', cost: 900 },
  dance: { name: '댄스', cost: 1500 }
};

// ---- 대회 ----
FB.TOURS = [
  { name: '우리 동네', sub: '골목 풋살장', venue: 'street', color: '#ff8a3c' },
  { name: '지역 대회', sub: '시민 체육관', venue: 'gym', color: '#2fb7ff' },
  { name: '지역대표 선발전', sub: '돔 아레나', venue: 'arena', color: '#9b5cff' },
  { name: '세계 챔피언십', sub: '월드 스타디움', venue: 'world', color: '#ffc62e' }
];
// 경기별 별 목표 (첫 별 = 승리)
FB.GOALS = [
  [['win', '승리하기'], ['score2', '2골 이상 넣기'], ['trick2', '개인기 돌파 2번 성공']],
  [['win', '승리하기'], ['score2', '2골 이상 넣기'], ['steal3', '볼 3번 뺏기']],
  [['win', '승리하기'], ['concede1', '1실점 이하'], ['ult1', '필살기 쓰기']],
  [['win', '승리하기'], ['score3', '3골 이상 넣기'], ['steal4', '볼 4번 뺏기']],
  [['win', '승리하기'], ['pass8', '패스 8번 성공'], ['ultgoal', '필살기로 골 넣기']],
  [['win', '승리하기'], ['score3', '3골 이상 넣기'], ['trick2', '개인기 돌파 2번 성공']],
  [['win', '승리하기'], ['concede1', '1실점 이하'], ['steal5', '볼 5번 뺏기']],
  [['win', '승리하기'], ['pass10', '패스 10번 성공'], ['ult1', '필살기 쓰기']],
  [['win', '승리하기'], ['score3', '3골 이상 넣기'], ['trick3', '개인기 돌파 3번 성공']],
  [['win', '승리하기'], ['concede1', '1실점 이하'], ['ult1', '필살기 쓰기']],
  [['win', '승리하기'], ['by2', '2골 차 이상 승리'], ['ultgoal', '필살기로 골 넣기']],
  [['win', '승리하기'], ['score3', '3골 이상 넣기'], ['pass10', '패스 10번 성공']],
  [['win', '승리하기'], ['concede1', '1실점 이하'], ['trick3', '개인기 돌파 3번 성공']],
  [['win', '승리하기'], ['score4', '4골 이상 넣기'], ['steal5', '볼 5번 뺏기']],
  [['win', '승리하기'], ['by2', '2골 차 이상 승리'], ['trick3', '개인기 돌파 3번 성공']],
  [['win', '승리하기'], ['concede1', '1실점 이하'], ['steal6', '볼 6번 뺏기']],
  [['win', '승리하기'], ['score4', '4골 이상 넣기'], ['perfect1', 'PERFECT 슛으로 골 넣기']],
  [['win', '승리하기'], ['score3', '3골 이상 넣기'], ['ult1', '필살기 쓰기']],
  [['win', '승리하기'], ['pass12', '패스 12번 성공'], ['steal5', '볼 5번 뺏기']],
  [['win', '승리하기'], ['concede1', '1실점 이하'], ['ultgoal', '필살기로 골 넣기']],
  [['win', '승리하기'], ['score4', '4골 이상 넣기'], ['trick3', '개인기 돌파 3번 성공']],
  [['win', '승리하기'], ['by2', '2골 차 이상 승리'], ['pass15', '패스 15번 성공']],
  [['win', '승리하기'], ['score4', '4골 이상 넣기'], ['concede1', '1실점 이하']],
  [['win', '승리하기'], ['by2', '2골 차 이상 승리'], ['ultgoal', '필살기로 골 넣기']]
];

// ---- 미션 (누적 기록) ----
FB.MISSIONS = [
  { id: 'g', name: '골잡이의 길', key: 'goals', unit: '골', steps: [3, 10, 25, 50, 100], coin: [200, 400, 700, 1200, 2500] },
  { id: 'w', name: '승리의 맛', key: 'wins', unit: '승', steps: [1, 5, 12, 25, 50], coin: [200, 500, 900, 1500, 3000] },
  { id: 't', name: '화려한 발재간', key: 'tricks', unit: '회 돌파', steps: [5, 20, 50, 100, 200], coin: [150, 350, 700, 1200, 2000] },
  { id: 's', name: '끈질긴 수비', key: 'steals', unit: '회 탈취', steps: [10, 30, 80, 150, 300], coin: [150, 350, 700, 1200, 2000] },
  { id: 'p', name: '패스 마스터', key: 'passes', unit: '회 패스', steps: [20, 80, 200, 400, 800], coin: [150, 350, 700, 1200, 2000] },
  { id: 'u', name: '필살기 폭발', key: 'ults', unit: '회 발동', steps: [2, 10, 25, 50, 100], coin: [200, 400, 800, 1300, 2200] }
];

// ---- 저장 ----
const KEY = 'fc-blitz-v2';
const read = k => { try { return JSON.parse(localStorage.getItem(k)) || null; } catch (e) { return null; } };
FB.clean = (v, n) => Array.from(String(v || '').replace(/[<>&"'`\\]/g, '').trim()).slice(0, n).join('');
const fresh = () => ({
  v: 2, coins: 500, xp: 0, next: 0, stars: {}, seen: {}, team: '우리동네 파이브', country: '대한민국', region: '서울', captain: 'JW', names: {},
  lv: Object.fromEntries(FB.SLOTS.map(k => [k, [0, 0, 0, 0, 0]])),
  tricks: ['step'], equip: Object.fromEntries(FB.SLOTS.map(k => [k, 'step'])),
  mem: {}, kits: ['navy'], kit: 'navy', balls: ['classic'], ball: 'classic', celebs: ['fist'], celeb: 'fist', tactic: 'diamond', plan: { line: 'mid', mark: 'mix', atk: 'free', power: 'off' }, res: {}, v5: 1,
  rec: { goals: 0, wins: 0, losses: 0, tricks: 0, steals: 0, passes: 0, ults: 0, games: 0, by: {} }, claimed: {}, tut: false, champ: false, best: 0,
  opt: { bgm: 0.6, sfx: 0.9, vib: true, q: 'high', len: 60, auto: false, fast: false }
});
FB.freshSave = fresh;
FB.load = () => {
  const s = read(KEY), f = fresh();
  if (s) {
    FB.save = { ...f, ...s, lv: { ...f.lv, ...s.lv }, equip: { ...f.equip, ...s.equip }, rec: { ...f.rec, ...s.rec }, opt: { ...f.opt, ...s.opt }, plan: { ...f.plan, ...s.plan }, res: s.res || {} };
    if (!s.v5) { // 10경기 → 24경기 일정으로 옮기기: 이긴 상대는 그대로 두고, 그 사이에 생긴 경기는 열어 준다
      const q = FB.save, st = {}; q.v5 = 1; Object.entries(s.stars || {}).forEach(([i, a]) => { if (FB.OLD_IDX[i] !== undefined) st[FB.OLD_IDX[i]] = a; }); q.stars = st;
      q.next = s.next >= 10 ? 24 : s.next ? FB.OLD_IDX[s.next - 1] + 1 : 0; q.seen = { ...s.seen }; if (q.next <= 5) delete q.seen.t1; if (q.team === 'FC 블리츠') q.team = f.team;
      const was = { BY: 'B.Y', HY: 'H.Y', KIRA: 'KIRA', JW: 'J.W', JAY: 'JAY' }; q.names = { ...s.names }; FB.SLOTS.forEach(k => { if (q.names[k] === was[k]) delete q.names[k]; });
    }
  } else { // 예전 게임에서 지은 팀·선수 이름은 이어받음
    const old = read('fc-blitz-setup') || {};
    FB.save = f;
    if (old.team) f.team = FB.clean(old.team, 12);
    if (old.region) f.region = FB.clean(old.region, 10);
    if (FB.SQUAD[old.captain]) f.captain = old.captain;
    FB.SLOTS.forEach(k => { const n = FB.clean(old.names && old.names[k], 8); if (n) f.names[k] = n; });
  }
  FB.save.country = '대한민국'; // 이야기와 국가대표 유니폼이 한국 팀 기준이라 나라는 고정
  return FB.save;
};
FB.store = () => { try { localStorage.setItem(KEY, JSON.stringify(FB.save)); } catch (e) { /* 저장 불가 환경 */ } };

FB.nameOf = k => FB.save.names[k] || FB.SQUAD[k].name;
FB.statOf = (k, i) => FB.SQUAD[k].base[i] + FB.save.lv[k][i] * 3;
FB.ovr = k => Math.round(FB.SQUAD[k].base.reduce((s, _, i) => s + FB.statOf(k, i) * (i === main(k) ? 2 : 1), 0) / 6);
const main = k => ({ BY: 0, HY: 1, KIRA: 2, JW: 3, JAY: 3 }[k]);
FB.teamOvr = () => Math.round(FB.SLOTS.reduce((s, k) => s + FB.ovr(k), 0) / 5);
FB.trainCost = (k, i) => 80 + FB.save.lv[k][i] * 60;
FB.MAXLV = 10;
FB.oppOvr = i => FB.MATCHES[i].ovr || Math.round(60 + i * 28 / 23);
FB.level = () => { let lv = 1, x = FB.save.xp, need = 100; while (x >= need) { x -= need; lv++; need = 100 + (lv - 1) * 50; } return { lv, x, need }; };
FB.totalStars = () => Object.values(FB.save.stars).reduce((s, a) => s + a.filter(Boolean).length, 0);

// ---- 이름·조사 바꿔 넣기 (원래 게임 규칙) ----
const BASE = { 'B.Y': 'BY', 'H.Y': 'HY', KIRA: 'KIRA', 'J.W': 'JW', JAY: 'JAY' }; // 이야기 글에서 선수를 가리키는 표시
const NAME_RE = /(B\.Y|H\.Y|KIRA|J\.W|JAY)(가|를|는|와|랑)?/g;
const J = { 가: '이', 를: '을', 는: '은', 와: '과', 랑: '이랑' }, JP = { '이(가)': '가', '을(를)': '를', '은(는)': '는', '와(과)': '와' };
const batchim = s => { const c = s.replace(/[^0-9A-Za-z가-힣]+$/, '').slice(-1), k = c.charCodeAt(0) - 0xAC00; return k >= 0 && k < 11172 ? k % 28 > 0 : /[013678lmnr]/i.test(c); };
const josa = (w, j) => (j && batchim(w) ? J[j] : j);
FB.josa = josa;
FB.story = (t, i) => {
  const m = FB.MATCHES[i], s = FB.save, nations = [...new Set([s.country, '미국', '모로코', '이란', '아르헨티나', '일본', '스페인', '브라질'])].join(', ');
  const v = { country: s.country, region: s.region, team: s.team, captain: FB.nameOf(s.captain), opp: m.team.name, oppCountry: m.team.country || '', nations };
  return t.replace(NAME_RE, (_, b, j = '') => { const n = FB.nameOf(BASE[b]); return n + josa(n, j); })
    .replace(/\{(\w+)\}/g, (o, k) => v[k] ?? o)
    .replace(/(\S+?)(이\(가\)|을\(를\)|은\(는\)|와\(과\))/g, (_, w, p) => w + josa(w, JP[p]));
};
FB.esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
FB.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
FB.lerp = (a, b, t) => a + (b - a) * t;
FB.smooth = t => { t = FB.clamp(t, 0, 1); return t * t * (3 - 2 * t); };
})();
