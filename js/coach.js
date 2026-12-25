// 감독 레벨: 경기로 오르고, 레벨마다 코인과 함께 칭호 · 팀 효과 · 전용 유니폼과 볼을 준다
(() => {
const FB = window.FB;
Object.assign(FB.KITS, { // lv = 감독 레벨 보상으로만 얻는다
  town: { name: '우리동네 야경', kit: '#1b2466', trim: '#ffb52e', alt: '#ff6a3d', pat: 'town', pants: '#12183f', sock: '#ff6a3d', ink: '#ffffff', foil: .3, lv: 8, tip: '노을 지는 골목과 불 켜진 창문. 감독 레벨 8 보상' },
  phoenix: { name: '불사조', kit: '#8c0d1c', trim: '#ffc83a', alt: '#22060c', pat: 'phoenix', pants: '#22060c', sock: '#8c0d1c', ink: '#ffffff', foil: .9, lv: 15, tip: '어깨까지 타오르는 불꽃 날개. 감독 레벨 15 보상' },
  prism: { name: '레전드 프리즘', kit: '#eef4ff', trim: '#d9a63a', alt: '#8f7bff', pat: 'prism', pants: '#ffffff', sock: '#eef4ff', ink: '#2a1a6e', foil: 1.5, lv: 20, tip: '빛에 따라 색이 바뀌는 보석 조각. 감독 레벨 20 보상' }
});
Object.assign(FB.BALLS, {
  town: { name: '골목대장', a: '#ffc93a', b: '#1c3fd8', trail: '#ffd866', lv: 4, tip: '우리 동네 색으로 칠한 볼. 감독 레벨 4 보상' },
  prism: { name: '프리즘', a: '#eaf2ff', b: '#9a4dff', trail: '#c9a4ff', lv: 13, tip: '보랏빛 궤적을 남기는 볼. 감독 레벨 13 보상' }
});
const T = { 1: '초보 감독', 3: '동네 감독', 6: '지역 대표 감독', 11: '명장', 16: '세계적인 명장', 20: '전설의 감독' };
FB.PERKS = { train: ['훈련비 할인', '%', 'up'], coin: ['경기 코인', '%', 'coin'], xp: ['선수 경험치', '%', 'star'], gauge: ['시작 게이지', '', 'bolt'] };
const P = { 2: ['train', 5], 5: ['coin', 10], 7: ['xp', 10], 9: ['train', 10], 10: ['gauge', 15], 12: ['coin', 20], 14: ['xp', 20], 17: ['train', 20], 18: ['coin', 30], 19: ['gauge', 25] };
const own = (C, n) => Object.keys(FB[C]).find(k => FB[C][k].lv === n);
FB.coachAt = n => ({ n, tp: FB.tpAt(n), coin: n > 20 ? 1500 : 100 + n * 50, title: n > 1 && T[n], perk: P[n], kit: own('KITS', n), ball: own('BALLS', n) });
FB.coachTitle = (n = FB.level().lv) => T[Math.max(...Object.keys(T).filter(k => k <= n))];
FB.coachPerk = (t, n = FB.level().lv) => Object.entries(P).reduce((m, [k, [a, v]]) => (a === t && k <= n ? Math.max(m, v) : m), 0); // 팀 효과는 레벨이 오르면 바로 적용
FB.coachReady = () => { const r = []; for (let n = (FB.save.coach || 1) + 1; n <= FB.level().lv; n++) r.push(FB.coachAt(n)); return r; };
FB.coachClaim = () => { const r = FB.coachReady(), s = FB.save; r.forEach(q => { s.coins += q.coin; if (q.kit && !s.kits.includes(q.kit)) s.kits.push(q.kit); if (q.ball && !s.balls.includes(q.ball)) s.balls.push(q.ball); s.coach = q.n; }); return r; };
const cost = FB.trainCost; FB.trainCost = (k, i) => Math.round(cost(k, i) * (1 - FB.coachPerk('train') / 100) / 5) * 5;
})();
