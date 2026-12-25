// 이야기가 있는 경기: 한 판이 만화 한 화처럼 흐른다. 이웃이 모이고 · 하프타임에 말을 건네고 · 불이 꺼지고 · 마지막 한 번을 직접 찬다. 져도 이야기가 이어진다
(() => {
const FB = window.FB, { clamp, lerp } = FB, $ = (s, e = document) => e.querySelector(s), R = Math.random;
// 골목 관중석의 자리 [x, z, 높이]: 앞에서부터 차례로 온다 (배경 그림 art/bg/street_m_*.webp 의 순서표와 같은 순서)
FB.PEOPLE = [[-13,-22.1,0],[-13.7,-13.8,0.7],[-14.5,-11.5,1.1],[-12.9,-7.3,0.3],[-14.5,-3.6,1.1],[-14.5,-1.3,1.1],[13.7,-9,0.7],[-14.5,-12.5,1.1],[13.7,-7.1,0.7],[-13.7,-10.1,0.7],[12.9,-13.8,0.3],[12.9,-1.2,0.3],[13.7,-13.8,0.7],[-12.9,-0.5,0.3],[13.7,-10.9,0.7],[-12.9,-13.7,0.3],[-13.7,-9.5,0.7],[14.5,-7.2,1.1],[-12.9,-11.4,0.3],[-13.7,-8.4,0.7],[12.9,-22.9,0],[12.9,-13.2,0.3],[-5.7,-23.5,0],[-14.5,-13.8,1.1],[13.2,23,0],[-12.9,-8.3,0.3],[-8.3,-22.7,0],[-12.9,-2.4,0.3],[12.9,-23.2,0],[6.4,-21.6,0],[-12.9,-9.5,0.3],[-13.7,12,0.7],[14.5,-3,1.1],[-13.7,-6.5,0.7],[-13.7,-11.9,0.7],[-12.9,5.4,0.3],[12.9,-9.6,0.3],[12.9,1.8,0.3],[12.9,-12.5,0.3],[13.7,7.9,0.7],[-14.5,1.2,1.1],[12.9,-4.2,0.3],[12.9,-2.5,0.3],[-13.7,-7.2,0.7],[-14.5,-7.2,1.1],[14.5,-10.7,1.1],[-5.3,-22,0],[12.9,4.1,0.3],[1.2,-22.8,0],[14.5,-4.8,1.1],[-13.7,12.6,0.7],[13.7,-5.5,0.7],[13.7,13.2,0.7],[14.5,13.2,1.1],[2.9,22.5,0],[13.7,10.1,0.7],[13.7,-4.8,0.7],[-12.9,-1.3,0.3],[-0.2,22,0],[12.9,11.9,0.3],[14.5,-1.2,1.1],[-13.7,0.7,0.7],[-13.7,8.4,0.7],[13.7,-9.5,0.7],[-13.7,7.9,0.7],[13.7,3.6,0.7],[-12.9,-5.3,0.3],[12.9,-8.4,0.3],[-0.5,-23.2,0],[-13.7,5.3,0.7],[-12.9,-6,0.3],[14.5,12,1.1],[-14.5,-7.8,1.1],[-14.5,12,1.1],[-9.5,-21.7,0],[-14.5,4.7,1.1],[-13.7,-12.5,0.7],[12.7,-22.5,0],[12.9,-3,0.3],[-14.5,12.6,1.1],[12.9,8.9,0.3],[14.5,-13.2,1.1],[13.7,-12.6,0.7],[12.9,6.7,0.3],[-11.9,23,0],[-6.4,-22.9,0],[-3.4,-22.9,0],[9,-22.2,0],[13.7,4.2,0.7],[-3.9,-21.9,0],[-13.7,-0.6,0.7],[14.5,13.7,1.1],[-5.4,22.9,0],[14.5,-0.1,1.1],[13.7,-11.5,0.7],[14.5,9.6,1.1],[14.5,2.4,1.1],[-12.9,3.5,0.3],[-14.5,-2.5,1.1],[-10.2,23,0],[-14.5,6.7,1.1],[-14.5,3.1,1.1],[-12.9,-10.9,0.3],[7.8,-23,0],[14.5,1.7,1.1],[-14.5,-6.6,1.1],[13.7,-13.1,0.7],[-12.9,-13.2,0.3],[12.9,6.1,0.3],[13.7,5.5,0.7],[-13.7,3,0.7],[13.7,-0.6,0.7],[-15.1,22,0],[-6.7,23.3,0],[13.7,-10.2,0.7],[-14.5,-3,1.1],[-15.8,23.3,0],[-12.3,22.5,0],[13.7,1.9,0.7],[-13.7,-3.7,0.7],[-13.7,14.5,0.7],[-12.9,-0.1,0.3],[-12.9,12,0.3],[13.7,-7.8,0.7],[-12.9,-10.2,0.3],[12.9,-3.5,0.3],[12.9,-5.3,0.3],[-12.9,1.8,0.3],[7.3,23.5,0],[13.7,-11.9,0.7],[-13.7,1.3,0.7],[-14.5,14.4,1.1],[14.5,-12.6,1.1],[-13.7,-1.3,0.7],[13.7,12.6,0.7],[-14.5,-0.6,1.1],[1.9,22.4,0],[-14.5,2.5,1.1],[14.5,-11.9,1.1],[-12.7,23.4,0],[-12.9,7.1,0.3],[-12.9,11.3,0.3],[12.9,3.5,0.3],[12.9,10.7,0.3],[12.9,5.4,0.3],[-12.9,9.6,0.3],[12.9,2.9,0.3],[-14.5,8.4,1.1],[14.5,12.5,1.1],[3.7,23,0],[14.5,6,1.1],[12.9,2.5,0.3],[-13.7,8.9,0.7],[-13.7,6.6,0.7],[-12.9,6,0.3],[12.9,10.2,0.3],[-13.7,0.1,0.7],[12.9,9.5,0.3],[-12.9,8.9,0.3],[-12.9,3.1,0.3],[12.9,1.2,0.3],[12.9,14.4,0.3],[-13.7,4.1,0.7],[14.5,4.8,1.1],[-13.7,7.2,0.7],[13.7,6.6,0.7],[13.7,12,0.7],[14.5,8.9,1.1]];
// ---- 말하는 사람들 ---- 하프타임에 주장이 한 사람을 붙잡고 건네는 말. why: 전반에 무엇이 안 풀렸나 · a/b: 어떤 말을 건네나(st는 후반에 달라지는 능력치)
const TALK = FB.DRTALK = {
  BY: { sign: '말없이 벽만 보고 있다', pose: 'down', kid: '우리 어른 되면 진짜 팀 하자!', now: '...지금 하고 있잖아, 그 팀. 그러니까 넣는다!', thx: '하프타임에 그 말 듣고 나서 발이 가벼워졌어. 진짜로.', sorry: '말까지 걸어 줬는데 못 넣었네. 다음엔 꼭 넣을게.',
    why: { shot: '찰 때마다 막혀. 발끝에 자꾸 힘이 들어가나 봐.', lose: '볼만 오면 둘이 붙어. 등을 못 돌리겠어.', etc: '저 벽이 자꾸 보여. 지면 진짜 없어지는 거잖아.' },
    a: { t: '왼발 하나로 여기까지 왔잖아. 끝까지 왼발로 가.', r: '...맞네. 나 그거 하나로 버텼지. 하나만 와라, 진짜!', h: '후반에 슛이 강해져요', st: [14, 4, 0, 0, 0], pay: '이게 내 왼발이야!' },
    b: { t: '혼자 넣으려고 하지 마. 등지고 기다리면 우리가 간다.', r: '알았어. 앞에서 버티고 있을게. 빨리 와야 돼?', h: '후반에 볼을 잘 지키고 이어 줘요', st: [5, 0, 12, 0, 13], pay: '봤지? 혼자가 아니라니까!' } },
  HY: { sign: '제자리에서 발만 구르고 있다', pose: 'hips', kid: '제일 늦게 오는 사람이 떡볶이 사기다?', now: '이번에도 내가 제일 먼저 간다!', thx: '뒤에서 누가 불러 주니까 다리가 저절로 나가더라.', sorry: '달리는 건 했는데... 다음엔 끝까지 달릴게.',
    why: { shot: '뛰는 건 자신 있는데 마지막이 자꾸 급해.', lose: '달리려고 하면 벌써 와 있어. 나, 읽히나 봐.', etc: '숨이 차서가 아니라 마음이 급해. 혼자 뛸 때처럼.' },
    a: { t: '읽혀도 못 따라오면 되잖아. 그냥 달려.', r: '하하, 그건 또 내 전문이지!', h: '후반에 더 빨라져요', st: [2, 14, 0, 0, 9], pay: '따라와 보라니까!' },
    b: { t: '한 번만 옆을 봐. 네 옆에는 늘 넷이 있어.', r: '...그러네. 트랙에는 없던 거다.', h: '후반에 패스와 슛이 침착해져요', st: [9, 4, 13, 0, 4], pay: '거기 있을 줄 알았어!' } },
  KIRA: { sign: '노트만 앞뒤로 넘기고 있다', pose: 'note', kid: '그럼 이름부터 적어 두자. 다섯 명이니까.', now: '그 이름, 지워지게 둘 수는 없어.', thx: '오늘 경기는 노트 맨 앞장에 적을 거야.', sorry: '적어 둘게. 왜 안 됐는지. 다음 주에는 될 거야.',
    why: { shot: '각은 맞았어. 그런데 골레이로가 한 발 빨랐어.', lose: '적어 둔 대로 했는데 길이 자꾸 막혀.', etc: '저쪽은 규칙대로만 움직여. 그래서 더 어려워.' },
    a: { t: '틀려도 돼. 제일 위험한 패스를 넣어 봐.', r: '...알았어. 틀리면 떡볶이는 내가 살게.', h: '후반에 패스가 날카로워져요', st: [4, 2, 16, 0, 4], pay: '노트에 없던 길이야.' },
    b: { t: '노트는 덮어. 이번엔 네가 직접 들어가.', r: '내가? ...한번 적어 볼 만하겠네.', h: '후반에 직접 돌파해요', st: [8, 8, 0, 0, 14], pay: '이건 새로 적어야겠다.' } },
  JW: { sign: '물병을 든 채 바닥만 보고 있다', pose: 'cross', kid: '약속한 거다. 까먹기 없기.', now: '안 까먹었어. 한 번도.', thx: '...말 걸어 줘서 고마웠다. 티는 안 냈지만.', sorry: '내가 한 발만 빨랐으면. 다음엔 안 늦는다.',
    why: { shot: '나까지 올라가도 되나 싶어서 자꾸 멈칫해.', lose: '내가 한 발씩 늦었어. 미안하다.', etc: '뒤에서 보면 다들 급해 보여. 나부터 그래.' },
    a: { t: '뒤는 우리가 볼게. 보이면 올라와서 때려.', r: '그럼... 한 번만 욕심낼게.', h: '후반에 공격까지 올라와요', st: [15, 7, 3, 0, 7], pay: '한 번은 욕심내도 되지?' },
    b: { t: '네가 버텨 주니까 앞에서 넷이 웃는 거야.', r: '무거운 건 내가 들게. 늘 하던 거야.', h: '후반에 수비가 단단해져요', st: [0, 7, 4, 14, 0], pay: '여기는 못 지나가.' } },
  JAY: { sign: '장갑을 벗었다 꼈다 하고 있다', pose: 'look', kid: '나, 나도 적어 줘! 나는 골레이로 할래!', now: '골레이로도 넣을 수 있어. 다섯 명이 한 팀이니까!', thx: '나 끝까지 눈 안 감았어. 진짜야!', sorry: '또 눈이 감겼어. ...그래도 다음 주에도 서 있을 거야.',
    why: { shot: '공이 날아오는데... 또 눈이 감겼어.', lose: '발로 하는 건 아직 떨려. 뒤에 아무도 없잖아.', etc: '조용하니까 더 무서워. 차라리 공이 왔으면 좋겠어.' },
    a: { t: '무서워도 거기 서 있었잖아. 그거면 돼. 끝까지 봐.', r: '...응. 끝까지 볼게. 안 감을게.', h: '후반에 선방이 좋아져요', st: [4, 12, 0, 12, 5], pay: '눈, 뜨고 있었어!' },
    b: { t: '앞으로 나와. 네가 다섯 번째 선수야.', r: '내가 나가도 돼? ...그럼 나갈게!', h: '후반에 앞으로 나와 함께 뛰어요', st: [10, 6, 12, 3, 12], pay: '나도 같이 뛰고 있어!' } }
};

// ---- 이야기 ---- c = { n 모인 이웃, d 점수 차, k 말을 건넨 선수, paid 그 선수가 해냈나, lost 지금까지 진 횟수, last 지난번 모인 이웃, dark 정전을 함께 겪었나, who(이름) 오늘 온 손님인가 }
const D4 = 100;
FB.DRAMA = {
  4: {
    unit: '모인 이웃', big: D4,
    n0: c => 8 + Math.min(30, c.lost * 12),
    open: { i: 4, j: 0, t: c => (c.lost ? '다시 세겠습니다. 처음부터요.' : '몇 명이나 오는지 세어 보겠습니다.') },
    guests: [
      { at: 22, i: 0, j: 0, t: '가게 문 닫고 왔다! 시장 사람들 다 온다!', add: 6 },
      { at: 40, i: 1, j: 0, t: '야, H.Y! 그거밖에 못 달려?', who: 'HY', gauge: 12 },
      { at: 58, i: 2, j: 0, t: '밤일 나가기 전에 구경 좀 하자고.', gauge: 12, add: 4 },
      { at: 78, i: 3, j: 1, t: '여기 없어지면 우리 목요일도 없어지잖아.', gauge: 20, add: 6 }
    ],
    pre: c => c.lost === 1 ? [['', '일주일 뒤 토요일 저녁. 현수막 옆에 손글씨 종이가 한 장 더 붙었습니다. 「풋살 구경 오세요. 시장 상인회」'], ['HY', '이거 누가 붙인 거야?'], ['@도 사장', '누구긴. 떡볶이 값은 해야 할 거 아니냐.'], ['OPP0', '지난주에는 {last}명이었습니다. 오늘은... 줄을 세우셔야겠는데요.'], ['CAP', '이번에는 저희가 이길 거라서요.']]
      : [['', '다시 토요일 저녁. 경기 전인데 벌써 {n}명이 철망 앞에 와 있습니다.'], ['@박 할아버지', '자리 맡아 둔 사람들이란다. 내 자리까지 뺏겼어.'], ['OPP0', '지난주에 센 {last}명은 잊었습니다. 처음부터 다시 셀 테니 시작하시죠.']],
    half: c => [c.d > 0 ? ['HY', '이대로면 진짜 이기겠는데?'] : c.d < 0 ? ['HY', '저 사람들 진짜 잘한다. 자리가 안 무너져.'] : ['HY', '구청 아저씨들, 장난 아닌데?'], ['', '어느새 철망 둘레에 {n}명이 서 있습니다. 다들 저녁도 안 먹고 나온 얼굴입니다.', { cam: 'stand' }], ['CAP', '잠깐만. 후반 가기 전에 한 명만 붙잡고 얘기할게.']],
    ready: () => ['CAP', '자, 손 모아. 여기 우리 이름 적힌 데잖아.'],
    foe: c => [['OPP1', '과장님, 사람이 계속 오는데요.'], ['OPP0', c.n >= 45 ? '세고 있습니다. ...후반은 위에서부터 막죠. 대충 하는 건 저분들께 실례예요.' : '아직 예상 범위입니다. 후반은 위에서부터 막으세요.']], foePlan: 'press',
    dark: c => [['', '툭. 풋살장의 불이 한꺼번에 꺼졌습니다.', { cam: 'wide' }], ['OPP1', '과장님, 여기 철거 예정지로 올라가서 저녁 전기가 자동으로 끊기나 본데요.'], ['OPP0', '...오늘은 아니에요. 저는 그런 결재 한 적 없습니다.'], [c.who(0) ? '@도 사장' : '@박 할아버지', '다들 휴대폰 꺼내! 이쪽으로 비춰!', { cam: 'stand', x: 'lights' }], ['', '하나, 둘... {n}개의 불빛이 골목 풋살장을 비춥니다.', { cam: 'stand' }], ['CAP', '이 골목은 눈 감고도 알아. 계속 가자!', { cam: 'self' }]],
    lamp: ['박 할아버지', '두꺼비집은 내가 안다!'],
    last: c => c.d >= 2 ? [['', '승부는 기울었습니다. 그런데 아무도 자리를 뜨지 않습니다.', { cam: 'stand' }], ['OPP0', '한 번만 더 보여 주시죠. 보고서에 쓸 장면이 필요합니다.']] : c.d <= -2 ? [['', '점수는 벌어졌습니다. 그런데 골목은 조용해지지 않습니다.', { cam: 'stand' }], ['@박 할아버지', '괜찮다! 한 골만 더 보고 가자!']] : [['', '남은 시간은 얼마 없습니다. 골목이 숨을 죽입니다.', { cam: 'wide' }], ['OPP0', c.d < 0 ? '여기까지입니다. ...라고 보고서에는 쓰겠지만요.' : '비긴 경기도 기록에는 남습니다. 여기서 막겠습니다.']],
    wall: () => [['', '남은 시간은 얼마 없습니다. 마지막 볼이 민 과장 앞에 떨어졌습니다.', { cam: 'wide' }], ['OPP0', '마지막입니다. 저도 대충 차지는 않겠습니다.']],
    gold: ['OPP0', '연장 신청, 승인하겠습니다.'],
    win: c => [...(c.n >= D4 ? [['', '종료 휘슬이 울렸는데 아무도 집에 가지 않습니다. 모인 이웃, {n}명.'], ['OPP0', '증거를 가져오라고 했더니 정말로 데려오셨네요. {n}명. 제 눈으로 셌습니다.'], ['OPP1', '과장님, 세시다가 두 번 박수 치셨어요.'], ['OPP0', '...그건 기록에서 빼세요.']]
      : [['OPP0', '오늘 모인 이웃은 {n}명. 서류로는 솔직히 부족합니다.'], ['OPP0', c.dark ? '그런데 불이 꺼졌을 때 한 분도 집에 안 가시더군요. 그건 어느 칸에 적어야 할지 모르겠습니다.' : '그런데 그 {n}명이 한 분도 먼저 안 가시더군요. 그건 어느 칸에 적어야 할지 모르겠습니다.']]), ...c.word, ...(c.lost ? [['BY', '지고도 다시 온 보람이 있네. 결국 이겼다!']] : []), ['OPP0', '약속대로 심의는 지역 대회가 끝난 뒤로 미루죠.'], ['@박 할아버지', '너희가... 정말로 해 볼 셈이냐.'], ['CAP', '네. 이제부터 우리는 이 풋살장의 대표예요. {team}, 지역 대회로!']],
    lose: c => c.lost === 1 ? [['', '종료 휘슬. 졌습니다. 그런데 아무도 움직이지 않습니다.'], ['BY', '죄송해요. 다 모여 주셨는데, 우리가...'], [c.who(0) ? '@도 사장' : '@박 할아버지', '뭘 죄송해. 나는 오랜만에 목이 다 쉬었다.'], ['OPP0', '약속은 약속이니 결재는 올려야 합니다.'], ['OPP0', '...다만 서류에 「하루 이용자 수」 칸이 비어 있네요. 다음 주 토요일 저녁에 다시 세러 오겠습니다.'], ['OPP1', '저희, 또 나온다는 뜻입니다.'], ...c.word, ['CAP', '들었지? 아직 안 끝났어.']]
      : c.lost === 2 ? [['@박 할아버지', '두 번 졌다고 이 벽이 무너지더냐. 30년을 버틴 벽이다.'], ['OPP0', '지난주보다 말이 많아졌네요. 이 동네. ...곤란하게.'], ['HY', '지금 곤란하다고 한 거 맞지?'], ...c.word, ['CAP', '다음 주에도 여기서 보자.']]
      : [['OPP1', '이 말 해도 되나 모르겠는데... 저희 과장님, 토요일만 기다리십니다.'], ['OPP0', '차 주무관.'], ...c.word, ['CAP', '다음 토요일, 같은 시간이에요!']]
  }
};
FB.GOALS[4] = [['win', '승리하기'], ['crowd100', '이웃 100명 모으기'], ['awake', '하프타임에 말을 건넨 선수가 해내기']]; // 횟수 채우기 대신 이 경기의 장면으로
FB.drSave = i => { const s = FB.save; s.dr = s.dr || {}; return s.dr[i] || (s.dr[i] = { lost: 0, last: 0, best: 0, won: 0, pre: 0 }); };
FB.drPre = i => { const D = FB.DRAMA[i], s = D && FB.drSave(i); if (!D || s.won || !s.lost || s.pre === s.lost) return null; s.pre = s.lost; const c = { lost: s.lost, last: s.last }; return fill(D.pre(c), { n: D.n0(c), last: s.last }); }; // 지고 다시 온 날의 이야기
const fill = (L, v) => L.map(l => (typeof l[1] === 'string' ? [l[0], l[1].replace(/\{(n|last)\}/g, (_, k) => v[k]), ...l.slice(2)] : l));

FB.createDrama = (G, H) => {
  const { V, U, S } = H, M = G.M, i = G.i, D = FB.DRAMA[i], sv = FB.drSave(i), over = $('#over'), esc = FB.esc, L = FB.L, GW = FB.GW, GH = FB.GH, half = M.cfg.half, cap = FB.save.captain, mood = () => V.stadium && V.stadium.mood || {};
  const c = { n: 0, d: 0, k: '', w: '', paid: false, lost: sv.lost, last: sv.last, dark: false, who: g => came.has(g), word: [] }, came = new Set(), bad = Object.fromEntries(FB.SLOTS.map(k => [k, { shot: 0, lose: 0, n: 0 }]));
  let T = null, X = null, dark = 0, fin = 0, passes = 0, lastP = null, ringT = 0, ring = null; const me = { live: 0, busy: () => !!(T || X), c };
  c.n = D.n0(c); const us = k => M.find('us', k), op = j => M.P.find(p => p.side === 'op' && p.named && p.named.k === j), nm = k => FB.nameOf(k), tx = t => FB.story(t.replace(/\{(n|last)\}/g, (_, k) => c[k]), i);

  // ---- 이웃 ----
  const chip = pop => { const e = $('.crw'); if (!e) return; $('b', e).textContent = c.n; if (pop) { e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); } };
  me.hud = () => { const h = $('.hud'); if (!h) return; const d = document.createElement('div'); d.className = 'crw'; d.innerHTML = `<small>${D.unit}</small><b>${c.n}</b>명`; h.append(d); mood().n = c.n; };
  const add = n => { const v = Math.max(1, Math.round(n * Math.sqrt(45 / half))); c.n = Math.min(FB.PEOPLE.length, c.n + v); mood().n = c.n; chip(1); };
  const guest = (i, j, t) => { const w = U.who('OPP' + j, i); document.querySelectorAll('.gst').forEach(e => e.remove()); const d = document.createElement('div'); d.className = 'gst'; d.innerHTML = `<i style="--c:${FB.MATCHES[i].team.kit}"><img src="${w.src}" alt=""></i><span><b>${esc(w.name)}</b>${esc(tx(t))}</span>`; $('#fx').append(d); setTimeout(() => d.remove(), 3400); S.play('open'); };
  const guests = () => { const q = D.guests.find((q, n) => !came.has(n) && c.n >= q.at); if (!q) return; came.add(D.guests.indexOf(q)); guest(q.i, q.j, q.t); if (q.add) add(q.add); if (q.gauge) M.gauge = Math.min(100, M.gauge + q.gauge); if (q.who) { const p = us(q.who); p.burst = Math.max(p.burst, 2.5); p.s[1] += 3; V.ring(p.x, p.z, FB.SQUAD[q.who].aura, 3); } S.play('cheer'); if (V.stadium.cheer) V.stadium.cheer(.7); };

  // ---- 대화 ---- 경기를 멈추고 말하는 사람을 비춘다. [누가, 말, { cam, x }] · ['?', 물음, 고르기] · ['#', 추억 사진] · ['!', 할 일]
  const calm = () => { G.held = null; G.chg = 0; V.charge = 0; M.input.x = M.input.z = 0; M.input.press = false; };
  const talk = (lines, done, o = {}) => { G.busy = true; calm(); U.clearFx(); V.showPaths(null); const h = $('.hud'); if (h) h.style.visibility = 'hidden'; T = { lines, n: -1, done, o, c: 0, t: 0 }; over.innerHTML = `<section class="tk ${o.soft ? 'soft' : ''}" data-a="drnext"><div class="tkp" hidden></div><div class="tkb"></div></section><button class="btn w s tks" data-a="drskip">건너뛰기</button>`; next(); };
  const speaker = (k, o) => { const q = k === 'CAP' ? cap : k === 'MATE' ? FB.SLOTS.slice().reverse().find(z => z !== cap) : k, p = FB.SLOTS.includes(q) ? us(q) : /^OPP/.test(q) ? op(+q[3]) : null; return p; };
  const shotOf = (k, o) => { const cm = o.cam; if (cm === 'stand') return V.cut('stand'); if (cm === 'ring') return V.cut('huddle', { c: C, a: .5 }); if (cm === 'wide') return V.cut('huddle', { c: { x: 0, z: 0 }, a: 1.1 + R() * .4 }); const p = speaker(k); if (!p) return; const face = T.o.ring || T.o.keep; if (!face) p.h = p.side === 'us' ? .25 : -.25; V.cut('huddle', { c: T.o.ring || p, p, side: (T.n % 2 ? 1 : -1), d: p.gk ? 2 : 1.85 }); };
  const next = () => {
    const q = T; if (!q) return; if (q.txt && q.c < q.txt.length) { q.c = q.txt.length; $('.tkb span', over).textContent = q.txt.join(''); return; } if (q.ask) return;
    if (++q.n >= q.lines.length) return endTalk(); const l = q.lines[q.n], [w, t] = l, o = l[2] || {}, box = $('.tkb', over), pic = $('.tkp', over); q.t = 0; q.txt = null; if (o.x) acts[o.x](); if (o.pose) for (const k in o.pose) us(k).still = o.pose[k];
    if (w === '!') { t(); return T === q && next(); } if (w === '#') { pic.hidden = !t; if (t) { pic.innerHTML = `<img src="art/mem-${t}.webp" alt=""><small>${esc(FB.MEMS[t].when)}</small>`; S.play('petal'); } return next(); }
    if (w === '?') { q.ask = o.list; box.className = 'tkb ask'; box.innerHTML = `<p>${esc(tx(t))}</p>${o.list.map((z, j) => `<button data-a="drpick:${j}" style="--c:${z.c}">${z.f ? `<img src="art/face-${z.f}.webp" alt="">` : ''}<span><b>${esc(tx(z.t))}</b><small>${esc(z.h)}</small></span></button>`).join('')}`; S.play('charge'); if (o.shot) o.shot(); return; }
    const s = U.who(w, i); box.className = 'tkb ' + (s ? s.cls : 'nar'); box.innerHTML = `${s && s.src ? `<i style="--c:${/^OPP/.test(w) ? FB.MATCHES[i].team.kit : FB.SQUAD[s.k].color}"><img src="${/^OPP/.test(w) ? s.src : `art/face-${s.k}.webp`}" alt=""></i>` : ''}<div>${s ? `<b>${esc(s.name)}</b>` : ''}<span></span></div>`; q.txt = Array.from(tx(t)); q.c = 0; S.play('tap'); shotOf(w, o);
  };
  const endTalk = () => { const q = T; T = null; over.innerHTML = ''; if (!q.o.stay) { M.P.forEach(p => { p.still = ''; }); const h = $('.hud'); if (h) h.style.visibility = ''; G.busy = false; V.cut('follow'); } q.done(); };
  me.next = () => { if (T) next(); }; me.pick = j => { if (!T || !T.ask) return; const z = T.ask[j], q = T; q.ask = null; S.play('choice'); q.lines = [...q.lines.slice(0, q.n + 1), ...z.go(), ...q.lines.slice(q.n + 1)]; next(); };
  me.skip = () => { const q = T; if (!q || q.ask) return; q.txt = null; let k = q.n; while (++k < q.lines.length) { const l = q.lines[k]; if (l[0] === '?') break; if (l[0] === '!') l[1](); else if (l[2] && l[2].x) acts[l[2].x](); if (T !== q) return; } $('.tkp', over).hidden = true; q.n = k - 1; next(); };
  me.back = () => { if (T) { me.skip(); return true; } return !!X; };
  const acts = { lights() { const m = mood(); m.cut = 1; S.play('cheer'); S.crowd(.9); } };

  // ---- 하프타임 ----
  const RING = ['JW', 'HY', 'BY', 'KIRA', 'JAY'], C = { x: 0, z: 8.5 };
  const huddle = () => { RING.forEach((k, n) => { const p = us(k), a = n / 5 * Math.PI * 2 + .3; Object.assign(p, { x: C.x + Math.sin(a) * 1.25, z: C.z + Math.cos(a) * 1.25, h: a + Math.PI, vx: 0, vz: 0, spd: 0, act: null, stun: 0, frozen: 0, cel: null, still: k === cap ? 'hips' : TALK[k].pose }); }); FB.SLOTS.forEach((k, n) => Object.assign(M.find('op', k), { x: -3 + n * 1.5, z: -8 - (n % 2) * .9, h: .15 * (n - 2), vx: 0, vz: 0, spd: 0, act: null, stun: 0, frozen: 0, cel: null, still: ['stand', 'hips', 'look', 'cross', 'stand'][n] })); Object.assign(M.ball, { owner: null, x: 2.6, y: .2, z: 8.2, vx: 0, vy: 0, vz: 0, shot: null, pass: null }); M.ctrl = null; };
  const why = k => { const b = bad[k]; return b.shot && b.shot >= b.lose ? 'shot' : b.lose ? 'lose' : 'etc'; };
  me.half = go => {
    huddle(); mood().night = .8; mood().lamp = 1; c.d = M.score[0] - M.score[1]; const ls = FB.SLOTS.filter(k => k !== cap).sort((a, b) => (bad[b].shot * 1.2 + bad[b].lose + R() * .9) - (bad[a].shot * 1.2 + bad[a].lose + R() * .9)).slice(0, 3);
    const say = (k, w) => { const q = TALK[k][w]; c.k = k; c.w = w; return [['CAP', q.t, { pose: { [cap]: 'give' } }], [k, q.r, { pose: { [k]: 'fistUp', [cap]: 'hips' } }], ['!', () => { const p = us(k); q.st.forEach((v, j) => { p.s[j] += v; }); p.awake = true; }]]; };
    talk([...D.half(c), ['?', '누구에게 말을 걸까?', { shot: () => V.cut('huddle', { c: C, a: .5 }), list: ls.map(k => ({ t: nm(k), h: TALK[k].sign, f: k, c: FB.SQUAD[k].color, go: () => [[k, TALK[k].why[why(k)]], ['?', '뭐라고 말할까?', { list: ['a', 'b'].map(w => ({ t: `「${TALK[k][w].t}」`, h: TALK[k][w].h, c: FB.SQUAD[k].color, go: () => say(k, w) })) }]] })) }],
      D.ready(c).concat({ cam: 'ring', pose: Object.fromEntries(FB.SLOTS.map(k => [k, 'stack'])) }), ...D.foe(c)], () => { if (D.foePlan) M.opPlan(D.foePlan); const up = clamp(c.d * 5, 0, 14); if (up) M.team('op').forEach(p => { p.s = p.s.map(v => v + up); }); /* 앞서고 있으면 상대도 진심이 된다 */ go(); }, { ring: C });
  };

  // ---- 정전 ----
  const blackout = () => { dark = 1; c.dark = true; const m = mood(); m.night = 1; m.flick = .5; S.play('deny'); S.crowd(.15); setTimeout(() => { m.lamp = 0; S.play('hit'); }, 420); M.P.forEach(p => { p.still = p.gk ? 'hips' : 'look'; }); const v = M.P.map(p => [p.x, p.z, p.h]); talk(D.dark(c), () => { M.P.forEach((p, n) => { [p.x, p.z, p.h] = v[n]; }); M.home = true; add(6); U.call('', '불이 꺼져도 우리 골목', { k: 'gold', p: 3, d: 1.8 }); }); };
  const relight = () => { dark = 2; const m = mood(); m.lamp = 1; m.flick = .35; m.cut = 0; M.home = false; S.play('clang'); S.crowd(1); S.play('cheer'); V.stadium.cheer(1); U.call(...D.lamp, { k: 'gold', p: 3, d: 2.2 }); M.gauge = Math.min(100, M.gauge + 15); add(8); };

  // ---- 결정적 순간 ---- 시간을 붙잡고 직접 겨눈다
  const set = (p, x, z, h) => Object.assign(p, { x, z, h, vx: 0, vz: 0, spd: 0, act: null, wind: null, stun: 0, frozen: 0, dive: null, trick: null, after: null, duel: null, run: null, tgt: null, still: '', cel: null, safe: 0 });
  const spread = (dir, main, gk) => { const o = M.P.filter(p => p !== main && p !== gk), z = main.z; let a = 0, b = 0; o.forEach(p => { if (p.side === main.side) { const q = [[-6.4, 2.4], [6.2, 1.2], [-4.6, -5.5], [3.8, -6.5]][a++]; set(p, q[0], z + dir * q[1], dir > 0 ? 0 : Math.PI); } else if (p.gk) set(p, 0, -dir * (L - 1.2), dir > 0 ? 0 : Math.PI); else { const q = [[-2.5, 1.6], [2.7, .5], [5.4, 3.4], [-5.2, 4]][b++]; set(p, clamp(main.x + q[0], -9, 9), z + dir * q[1], Math.atan2(main.x - (main.x + q[0]), -dir * q[1])); } }); };
  const give = p => { const b = M.ball; b.pass = null; b.shot = null; b.loose = null; M._give(p); M.buf = null; M.saveQ = null; if (p.gk) p.fly = p.feet = true; M.ctrl = p.side === 'us' ? p : us('JAY'); };
  const ready = () => { const h = $('.hud'); if (h) h.style.visibility = 'hidden'; calm(); M.sinceChoice = -9; M.gkA = M.gkD = M.t; M.opG = Math.min(M.opG, 50); };
  const aimUI = (t, s, cls) => { over.innerHTML = `<section class="aim ${cls}"><div class="at"><b>${t}</b><span>${s}</span></div><i class="ret"></i><u class="atm"></u></section>`; const e = $('.aim', over); let id = null; e.addEventListener('pointerdown', v => { if (id !== null || !X) return; id = v.pointerId; try { e.setPointerCapture(id); } catch (x) { /* 합성 이벤트 */ } X.touch = true; X.px = X.sx = v.clientX; X.py = X.sy = v.clientY; X.moved = 0; }); e.addEventListener('pointermove', v => { if (v.pointerId === id && X) X.drag(v.clientX, v.clientY); }); const up = v => { if (v.pointerId !== id) return; id = null; if (X) { X.touch = false; X.up(); } }; e.addEventListener('pointerup', up); e.addEventListener('pointercancel', up); S.play('slow'); };
  const place = (q, x, y) => { const e = $('.ret', over); if (!e) return; const s = V.project(x, y, q); e.style.transform = `translate(${s.x}px,${s.y}px)`; };
  const shootScene = () => {
    const k = c.k || 'BY', p = us(k), gk = M.find('op', 'JAY'); set(p, R() < .5 ? -1.5 : 1.5, -(L - 8.6), Math.PI); give(p); spread(-1, p, gk); set(gk, 0, -(L - 1), 0); gk.still = ''; const b = M.ball; ready(); G.busy = true; me.live = .3; V.cut('final', { p, side: p.x > 0 ? -1 : 1 });
    X = { t: 0, T: M.cfg.auto ? 3 : 8, x: 0, y: .9, moved: 0, side: R() < .5 ? -1 : 1,
      drag(x, y) { const s = 5.4 / V.w; X.x = clamp(X.x + (x - X.px) * s, -GW - .55, GW + .55); X.y = clamp(X.y - (y - X.py) * s, .2, GH + .5); X.moved += Math.abs(x - X.px) + Math.abs(y - X.py); X.px = x; X.py = y; }, up() { if (X.moved > 14) kick(); },
      tick(dt) { X.t += dt; b.x = p.x + .12; b.y = .19; b.z = p.z - .55; const auto = !X.moved && X.t > X.T - 1.6; if (auto) { X.x += (X.side * 1.8 - X.x) * Math.min(1, dt * 5); X.y += (1.2 - X.y) * dt * 3; }
        const w = Math.min(.34, .08 + X.t * .035) * clamp(1.5 - p.s[0] / 140, .5, 1.1); X.ax = X.x + Math.sin(X.t * 4.1) * w; X.ay = X.y + Math.cos(X.t * 3.3) * w * .6; const gx = clamp(X.ax * .72 + Math.sin(X.t * 1.7) * .35, -1.55, 1.55), v = clamp((gx - gk.x) * 3.2, -2.7, 2.7); gk.x += v * dt; gk.vx = v; gk.h = Math.atan2(p.x - gk.x, p.z - gk.z);
        place(-L, X.ax, X.ay); const e = $('.atm', over); if (e) e.style.setProperty('--t', clamp(1 - X.t / X.T, 0, 1)); if (X.t >= X.T) kick(); } };
    const kick = () => {
      if (!X || X.done) return; X.done = 1; const x = X.ax, y = Math.max(.2, X.ay), d = Math.abs(x - gk.x) + (y > 1.55 ? .3 : 0), out = Math.abs(x) > GW + .1 || y > GH + .08, post = !out && (Math.abs(x) > GW - .07 || y > GH - .07), ok = d > 1.45 || d > .8 && R() < (d - .8) / .65, f = out ? 'miss' : post ? 'post' : ok ? 'goal' : 'save';
      X = null; over.innerHTML = ''; me.live = 0; fin = 2; G.busy = false; M.clock = Math.max(M.clock, 3.5); M.P.forEach(q => { if (q !== p && q !== gk) { q.stun = 1.3; } }); p.safe = 3; H.slow(.6, .8); M._shoot(p, { power: .9, aim: post ? [Math.sign(x) * GW, Math.min(y, GH)] : [x, y], v: 24, force: f, perfect: true }); const h = $('.hud'); if (h) { h.style.visibility = ''; h.classList.add('off'); }
    };
    aimUI(`${esc(nm(k))}의 마지막 슛`, '밀어서 겨누고, 손을 떼면 찹니다.<br>골레이로는 겨눈 쪽을 따라옵니다', '');
  };
  const saveScene = () => {
    const a = op(0), gk = us('JAY'), s = R() < .5 ? -1 : 1; let tx0 = s * (1.5 + R() * .35), y = .5 + R() * 1.1; const fake = R() < .55 ? -s : s, K = 2; set(a, R() < .5 ? -1.2 : 1.2, L - 10.4, 0); give(a); spread(1, a, gk); set(gk, 0, L - .8, Math.PI); ready(); G.busy = true; me.live = .55; V.cut('final', { p: { x: a.x, z: L - 8.9, dir: 1 }, side: a.x > 0 ? -1 : 1 }); const b = M.ball, bx = a.x + .1;
    X = { t: 0, dir: 0, moved: 0, gone: 0, drag(x) { if (X.dir || Math.abs(x - X.sx) < 26) return; X.dir = -Math.sign(x - X.sx); X.at = X.t; /* 우리 골문을 보는 카메라라 화면의 오른쪽이 -x */ S.play('whoosh'); const e = $('.ret', over); if (e) e.textContent = X.dir > 0 ? '‹' : '›'; if (!X.gone && K - X.t > .6 && R() < .65) { tx0 = -X.dir * Math.abs(tx0); } }, up() {},
      tick(dt) { X.t += dt; const u = X.t; if (!X.gone) {
          const m = clamp((u - (K - .55)) / .55, 0, 1), look = u < .85 ? fake * 2.2 : tx0 * 1.7; a.z = lerp(L - 10.4, L - 9.45, m); a.vz = m > 0 && m < 1 ? 3.4 : 0; a.h += (Math.atan2(look - a.x, 8.6) * 1.5 - a.h) * Math.min(1, dt * 5); b.x = bx; b.y = .19; b.z = L - 8.9; gk.vx = Math.sin(u * 5) * .7; gk.x += gk.vx * dt; gk.h = Math.atan2(a.x - gk.x, a.z - gk.z); place(L, X.dir ? X.dir * 1.5 : 0, 1);
          if (u >= K) { X.gone = u; me.live = 0; G.busy = false; M.clock = Math.max(M.clock, 3.5); M.P.forEach(q => { if (q !== a && q !== gk) q.stun = 1.5; }); a.safe = 3; H.slow(.5, .25); M._shoot(a, { power: .9, aim: [tx0, y], v: 20, force: 'xs', quick: true, perfect: true }); } return; }
        const sh = b.shot; if (!sh) { if (u - X.gone > 1.2) done(); return; } if (!X.slow && u - X.gone > .02) { X.slow = 1; H.slow(.3, 1.6); V.setMode('shot', { p: a }); }
        const left = Math.abs(gk.z - b.z) / Math.max(1, Math.abs(b.vz)); if (!X.dir && left < .16) X.dir = R() < (M.cfg.auto ? .5 + (gk.s[3] - 62) * .007 : .3) ? Math.sign(tx0) : -Math.sign(tx0); if (X.dir && !X.go) { X.go = 1; const good = X.dir === Math.sign(tx0), ok = good && Math.abs(tx0 - gk.x) <= 9 * left + .85 + (gk.awake ? .4 : 0); M.reach(ok ? tx0 : X.dir * (good ? .9 : 1.7), y, ok); S.play('whoosh'); }
      } };
    const done = () => { X = null; over.innerHTML = ''; fin = 2; G.slowT = 0; }; me.done = done; aimUI(`${esc(nm('JAY'))}의 마지막 선방`, `${esc(M.nm(a))}의 몸이 어디를 향하는지 보고<br>그쪽으로 미세요`, 'sv');
  };
  const last = () => {
    fin = 1; c.d = M.score[0] - M.score[1]; const sv = c.d === 1, k = sv ? 'JAY' : c.k || (c.k = 'BY'), q = TALK[k]; M.P.forEach(p => { p.still = 'stand'; }); S.crowd(.1);
    talk([...(sv ? D.wall(c) : D.last(c)), ['#', 'promise'], ['k' + k, q.kid], ['#', ''], [k, sv ? (c.k === 'JAY' ? '끝까지 본다. 끝까지.' : '온다... 눈 감지 마, JAY.') : q.now]], () => { M.P.forEach(p => { p.still = ''; }); if (sv) saveScene(); else shootScene(); }, { stay: true });
  };

  // ---- 경기 안의 일들 ----
  const payoff = p => { if (c.paid || c.k !== p.slot || M.half < 2 && !M.golden) return; c.paid = true; add(8); M.gauge = Math.min(100, M.gauge + 25); };
  const beat = p => { if (c.paid || c.k !== p.slot || M.half < 2) return; payoff(p); const q = TALK[p.slot][c.w]; H.slow(.35, .7); U.cutin(`art/ult-${p.slot}.webp`, true, nm(p.slot), q.pay, FB.SQUAD[p.slot].color); S.play('cutin'); S.play('cheer'); V.ring(p.x, p.z, FB.SQUAD[p.slot].aura, 5); };
  me.quote = k => (c.k === k && c.paid && M.half > 1 ? TALK[k][c.w].pay : '');
  me.on = (t, d) => {
    const p = d.p, u = p && p.side === 'us'; if (t === 'pass' && p) lastP = p;
    if (t === 'goal') { if (d.side === 'us') { add(7); payoff(d.p); } else { add(3); bad.JAY.shot += 1.5; } if (fin === 2) M.clock = Math.min(M.clock, 2.5); }
    else if (t === 'trickok') { if (u) { add(1); beat(p); } } else if (t === 'trickfail') { if (u) bad[p.slot].lose++; }
    else if (t === 'steal') { if (u) { add(1); beat(p); } else if (d.c) bad[d.c.slot].lose++; }
    else if (t === 'cut') { if (u) { if (/JW|JAY/.test(p.slot)) beat(p); } else if (lastP && lastP.side === 'us') bad[lastP.slot].lose++; }
    else if (t === 'save') { if (u) { add(3); beat(p); if (fin === 2 || X) { if (X && me.done) me.done(); M.clock = Math.min(M.clock, 2.5); } } else { add(1); if (d.by) bad[d.by.slot].shot++; } }
    else if (t === 'miss' || t === 'post') { if (t === 'post') add(2); if (u) bad[p.slot].shot++; } else if (t === 'block') { if (u) { add(1); beat(p); } } else if (t === 'ult') add(4); else if (t === 'passok') { if (u && ++passes % 4 === 0) add(1); if (u && M.half > 1 && lastP && lastP.slot === c.k && ++bad[c.k].n >= 4) beat(lastP); }
    if (X && me.done && /^(goal|miss|post)$/.test(t)) me.done();
    if (t === 'golden') { mood().lamp = 1; mood().cut = 0; M.home = false; setTimeout(() => { if (FB.game === G) { const w = +D.gold[0][3]; guest(i, w, D.gold[1]); } }, 2300); }
  };
  me.tick = dt => {
    if (T) { if (T.txt) { if (T.c < T.txt.length) { T.c = Math.min(T.txt.length, T.c + dt * 42); const e = $('.tkb span', over); if (e) e.textContent = T.txt.slice(0, Math.floor(T.c)).join(''); } else if ((T.t += dt) > 3.6 + T.txt.length * .06) { T.t = 0; next(); } } return; }
    if (X) { X.tick(dt); return; } if (G.busy || G.rp) return; const m = mood(), q = M.clock / half; if (!M.golden) m.night = M.half < 2 ? (1 - q) * .42 : Math.max(.9, 1 - q * .1); if (M.golden) m.night = 1;
    if (!me.opened && M.half < 2 && M.phase === 'play' && M.t > 2) { me.opened = 1; guest(D.open.i, D.open.j, D.open.t(c)); chip(1); } if (M.phase !== 'play') return; const b = M.ball, o = b.owner, free = !b.shot && !M.choice && !M.saveQ && !M.chrono && !M.P.some(p => p.ultRun || p.wind && q > .16 || p.bull) && !G.cine;
    if (free) guestT(dt); if (o && o.awake && o !== ring && M.t > ringT) { ringT = M.t + 6; V.ring(o.x, o.z, FB.SQUAD[o.slot].aura, 2.6, .04, .5); } ring = o; if (M.half < 2 || M.golden) return;
    if (!dark && q < .8 && free) return blackout(); if (dark === 1 && q < .46) relight(); if (!fin && q < .27 && dark !== 1 && free) return last();
  }; let gT = 0; const guestT = dt => { if ((gT -= dt) < 0) { gT = 2.6; guests(); } };
  me.skipDark = () => { dark = 2; }; me.fin = () => fin; // 확인용
  me.met = k => (/^crowd/.test(k) ? c.n >= +k.slice(5) : k === 'awake' ? c.paid : undefined);
  me.end = win => { c.d = M.score[0] - M.score[1]; if (!win && !sv.won) sv.lost++; const q = c.k && TALK[c.k]; c.word = q ? [[c.k, c.paid ? q.thx : win ? '후반에 한 건 못 했지만... 말 걸어 줘서 고마웠어.' : q.sorry]] : []; c.lost = win ? sv.won ? 0 : sv.lost : sv.lost || 1; const L = fill(win ? D.win(c) : D.lose(c), c); sv.last = c.n; sv.best = Math.max(sv.best, c.n); if (win) sv.won = 1; return L; };
  return me;
};
})();
