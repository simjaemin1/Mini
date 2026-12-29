'use strict';
// T2445 — 손님 판 표: node tab45.js 이름=<run.json> …  「사유지 터 잡기」 ↔ 「…터에 쓸 …모으기」 가 바로 뒤바뀐 번 · 그 짧은 줄(20초 밑)에 선 분 · 불 거절 번
const fs = require('fs'), path = require('path'), src = fs.readFileSync(path.join(__dirname, '..', 'T2405_2026-12-26', 'tab05.js'), 'utf8');
const { segs } = new Function(src.match(/const segs = .*\n/)[0] + 'return { segs };')(), M = (s) => (s / 60).toFixed(1);
console.log('| 판 | 두 칸 뒤바뀐 번 | 그 짧은 줄에 선 분 | 언제(분) | 「모닥불 피우기」 앞 분 | 불 거절 알림 번 | 거절 언제(분) |\n|---|---|---|---|---|---|---|');
for (const a of process.argv.slice(2)) {
  const i = a.indexOf('='), j = JSON.parse(fs.readFileSync(a.slice(i + 1))), r = j.guests ? j.guests[0] : j, S = segs(r);
  const k = (s) => (/사유지 터 잡기/.test(s.item) ? 1 : /모으기/.test(s.item) && !/모닥불/.test(s.item) ? 2 : 0);
  let n = 0; const hit = new Set();
  for (let q = 1; q < S.length; q++) if (k(S[q]) && k(S[q - 1]) && k(S[q]) !== k(S[q - 1])) { n++; for (const s of [S[q - 1], S[q]]) if (s.dur < 20) hit.add(s); }
  const h = [...hit], no = r.notices.filter((x) => /이미 .*건축물이 있습니다/.test(x[1]));
  console.log(`| ${a.slice(0, i)} | ${n} | ${M(h.reduce((t, s) => t + s.dur, 0))} | ${h.length ? `${M(h[0].start)} ~ ${M(h[h.length - 1].start)}` : '-'} | ${M(S.filter((s) => /모닥불 피우기/.test(s.item)).reduce((t, s) => t + s.dur, 0))} | ${no.length} | ${no.length ? `${M(no[0][0])} ~ ${M(no[no.length - 1][0])}` : '-'} |`);
  if (process.env.V) for (const s of S) console.log(M(s.start), Math.round(s.dur), s.item, '·', String(s.guide).slice(0, 90));
}
