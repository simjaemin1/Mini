// T2428(T2426 stall.js 사본 · 갈래에 터 · 쉼터 더함) — 판 기록에서 마을 쪽 · 내려놓은 재료 쪽 · 내 터(집터 · 움집터) 쪽 · 쉼터 쪽 안내 앞에 선 분(판 기록만 읽음). 선 것 = 그 안내가 떠 있는데 다음 토막까지 1분 넘게 두 칸도 못 옮김(같은 자리 토막은 잇는다)
//   node stall.js 이름=<run.json> …   (-v = 선 자리마다 한 줄 · 새 말이 처음 뜬 분)
'use strict';
const fs = require('fs'), V = process.argv.includes('-v'), m1 = (s) => (s / 60).toFixed(1), T = 32;
for (const a of process.argv.slice(2).filter((x) => x !== '-v')) {
  const i = a.indexOf('='), g = JSON.parse(fs.readFileSync(a.slice(i + 1))), r = (g.guests || [g])[0], S = r.segs.slice().sort((x, y) => x.start - y.start), end = (r.sick.length ? r.sick[r.sick.length - 1][0] : 3600);
  const kind = (s) => (/(?:집터|움집터|내 터)(?:는|은|가) (?!바로)[^.]*걸음/.test(s.guide || '') ? '터' : /쉼터(?:는|가) (?!바로)[^.]*걸음/.test(s.guide || '') ? '쉼터' : /내려놓은 재료(?:는|가) /.test(s.guide || '') ? '재료' : /마을(?:은|까지) (?!바로)[^.]*걸음/.test(s.guide || '') ? '마을' : ''), sum = { 마을: 0, 재료: 0, 터: 0, 쉼터: 0 }, say = { 마을: 0, 재료: 0, 터: 0, 쉼터: 0 }, out = [], neu = [];
  for (let k = 0; k < S.length; k++) {
    const s = S[k], K = kind(s); if (!K) continue; let e = k; const at = s.me, far = (q) => !q.me || !at || Math.hypot(q.me.x - at.x, q.me.y - at.y) > 2 * T;
    if (/걸어서 모두 \d+걸음/.test(s.guide)) neu.push(`${m1(s.start)} ${/[^.]*걸어서 모두[^.]*\./.exec(s.guide)[0].trim()}`);
    while (e + 1 < S.length && kind(S[e + 1]) === K && !far(S[e + 1])) e++;
    const t1 = e + 1 < S.length ? S[e + 1].start : end, moved = e + 1 < S.length && far(S[e + 1]); say[K] += t1 - s.start;
    //   다음 토막 자리가 멀어졌으면 걸어간 몫(한 걸음 0.2초쯤 = 초당 5칸)은 뺀다
    const walk = moved && S[e + 1].me ? Math.hypot(S[e + 1].me.x - at.x, S[e + 1].me.y - at.y) / T / 5 : 0, d = t1 - s.start - walk; if (d >= 60) { sum[K] += d; out.push(`${m1(s.start)}분부터 ${m1(d)}분 [${Math.floor(at.x / T)}, ${Math.floor(at.y / T)}] ${(s.guide || '').slice(0, 60)}`); }
    k = e;
  }
  console.log(`${a.slice(0, i)} | ${Object.keys(sum).map((k) => `${k} 쪽 안내 ${m1(say[k])}분 가운데 선 것 ${m1(sum[k])}분`).join(' | ')} | 새 말 ${neu.length}번`);
  if (V) { out.forEach((x) => console.log('   선 자리', x)); neu.forEach((x) => console.log('   새 말', x)); }
}
