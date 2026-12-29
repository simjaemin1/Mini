// T2458 ① — 곧이 센 한 시간(earn.json · 되풀이 평균)에서 뺄 것을 뺀 수: 낚싯대(던짐 25번에 하나 · 45초) · 팔러 걷기(짐 한도마다 물가 → 마을 → 물가 · 초당 2칸 · 거래 10초) · 거래마다 받는 쪽 내림 0.5
//   45초 = 손님 판(T2455 봄 · 가을 · 겨울)에서 잔가지 1 · 풀 2 줍기 27 ~ 40초 + 만들어 손에 들기 5 ~ 6초. 칸은 곧은 거리 × 1.2(길이 굽은 몫 · 어림).
const o = require('./earn.json'), W = { spring: 32, autumn: 96, winter: 83 }, KO = { spring: '봄 강', autumn: '가을 호수', winter: '겨울 강' }, MO = { now: '지금', same: '같은 규칙', a: '큰 창', both: '둘 다', mix: '섞음', mixa: '섞음 + 큰 창' }, ROD = 45, F = 6.5;
const av = (r, k) => r.reduce((x, y) => x + (y[k] || 0), 0) / r.length, sd = (r, k) => { const m = av(r, k); return Math.sqrt(r.reduce((x, y) => x + (y[k] - m) ** 2, 0) / r.length); }, f = (x) => x.toFixed(1);
console.log('| 자리 | 규칙 | 던짐 | 낚음 | 놓침 | kg | 기다림 평균 초 | 한 마리 사이 초 | 곡식 곧이(흩어짐) | 뺀 뒤 25 kg | 뺀 뒤 45 kg | ÷ 농부 |'); console.log('|' + '---|'.repeat(12));
for (const s in KO) for (const m in MO) { const r = o[m].hour[s], c = av(r, 'casts'), kg = av(r, 'kg'), g = av(r, 'grain');
  const net = (cap) => { const trips = Math.max(1, kg / cap), h = (3600 + c / 25 * ROD + trips * (W[s] * 1.2 * 2 / 2 + 10)) / 3600; return Math.max(0, g / h - Math.max(1, trips / h) * 0.5); };
  console.log(`| ${KO[s]} | ${MO[m]} | ${c.toFixed(0)} | ${av(r, 'caught').toFixed(0)} | ${av(r, 'miss').toFixed(0)} | ${kg.toFixed(0)} | ${f(av(r, 'waitAvg'))} | ${f(av(r, 'gap'))} | ${f(g)} (${f(sd(r, 'grain'))}) | ${f(net(25))} | ${f(net(45))} | ${f(net(25) / F)} |`); }
