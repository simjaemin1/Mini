#!/usr/bin/env node
// T2353 표 — node tab53.js <이름=run.json> …  (① 앞뒤 줄 ② "조금 걸어" 토막 ③ 3분 넘는 제자리 토막 ④ 고친 칸이 뜬 분)
'use strict';
const fs = require('fs'), M = (s) => s == null ? '없음' : (s / 60).toFixed(1), row = (a) => console.log('| ' + a.join(' | ') + ' |'), head = (a) => { row(a); row(a.map(() => '---')); };
const G = process.argv.slice(2).flatMap((a) => { const [n, p] = a.split('='); return JSON.parse(fs.readFileSync(p)).guests.map((r) => [n, r]); });
const WALK = /조금 걸어 보십시오/, FAM = [['㉠ 낚던 물가', /아까 낚던 물가/], ['㉡ 불까지 서버 길', /구워 드십시오\. 걸어서 닿는/], ['㉡ 내 모닥불 쪽', /구우려면 내 모닥불/], ['㉣ 광석 도구 걸음', /광맥에서 곡괭이로 캡니다\. ./], ['㉣ 광석 값 한 줄', /광맥에서 곡괭이로 캡니다( —|\.$)/], ['불 곁에 머무르십시오', /불 곁에 머무르/]];
const runs = (S, f) => { const o = []; let c = null; for (const s of S) { if (f(s)) { if (c && s.start - c.end <= 5) c.end = s.end; else o.push(c = { a: s.start, end: s.end, s }); } } return o; };
const sum = (S, re) => S.filter((s) => re.test(s.guide)).reduce((a, s) => a + (s.dur || 0), 0);
console.log('## 앞뒤 줄\n'); head(['판', '마을', '첫 먹기 분', '첫 허기 0 분(0 인 채 분)', '낮은 허기(언제)', '낮은 체력', '끝 허기', '"조금 걸어" 합 분', '이어 가장 긴 분(언제)', '낚음 %']);
for (const [n, r] of G) { if (r.err) { row([n, r.vname, r.err]); continue; }
  const sk = (r.sick || []).filter((q) => q[1] && typeof q[1].hu === 'number'), z = sk.filter((q) => q[1].hu <= 0), lo = sk.reduce((a, q) => (!a || q[1].hu < a[1].hu ? q : a), null), fe = r.notices.find((x) => /먹었습니다/.test(x[1]));
  const w = runs(r.segs, (s) => WALK.test(s.guide)).sort((a, b) => (b.end - b.a) - (a.end - a.a))[0], b = (r.fish || { bites: [] }).bites;
  row([n, r.vname, M(fe && fe[0]), z.length ? `${M(z[0][0])} (${M(z.length * 5)})` : '없음', `${lo[1].hu}(${M(lo[0])})`, Math.min(...sk.map((q) => q[1].hp)), r.end.hunger, M(sum(r.segs, WALK)), w ? `${M(w.end - w.a)}(${M(w.a)})` : '0', b.length ? Math.round(100 * b.filter((q) => (q.res || '').startsWith('낚음')).length / b.length) : '—']); }
console.log('\n## 칸 글이 선 분\n'); head(['판', '마을', ...FAM.map((x) => x[0])]);
for (const [n, r] of G) if (r.segs) row([n, r.vname, ...FAM.map((x) => M(sum(r.segs, x[1])))]);
console.log('\n## 3분 넘는 토막\n'); head(['판', '마을', '부터 분', '이어 분', '허기', '칸 글']);
for (const [n, r] of G) for (const s of r.segs || []) if (s.dur >= 180) row([n, r.vname, M(s.start), M(s.dur), s.body.hunger, s.guide.slice(0, 200)]);
