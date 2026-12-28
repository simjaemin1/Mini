#!/usr/bin/env node
// T2429 — node tab29.js [-v] 이름=run.json[,마을] … : 카드 4 의 표(앞뒤 판을 같은 자로)
//   물가 → 불 한 번 = 「물고기 낚기」 칸 뒤 처음 불 곁 칸(굽기 · 굽는 중 · 받기). 한 번에 구운 마리 = 그 한 번 동안 받은 구운 것(굽는 동안 더 낚아 온 것은 다음 번).
//   맴돎 = 「물가로 가기」 바로 뒤에 「… 마을로 가기」 가 선 번(마을 가에서 두 칸이 뒤집힘).
//   묶음 가름 = T2405 tab05.js 글자 규칙 그대로(T2418 · T2425 표와 같은 자)
'use strict';
const fs = require('fs'), path = require('path'), src = fs.readFileSync(path.join(__dirname, '..', 'T2405_2026-12-26', 'tab05.js'), 'utf8');
const { kind, segs } = new Function(src.match(/const segs = .*\n/)[0] + src.match(/const KS = .*\n/)[0] + src.match(/function kind[\s\S]*?\n}\n/)[0] + 'return { kind, segs };')();
const M = (s) => s == null ? '없음' : (s / 60).toFixed(1), row = (a) => console.log('| ' + a.join(' | ') + ' |'), V = process.argv.includes('-v'), log = [];
row(['판', '첫 먹기', '가입', '낚아 굽고 먹기', '불 곁 기다림', '물가 → 불', '한 번에 구운 마리(가운데값)', '구운 것 합', '낚음/던짐', '낮은 허기(분)', '끝 허기', '쓰러짐', '채운 부탁', '움집', '맴돎']); row(Array(15).fill('---'));
for (const a of process.argv.slice(2)) {
  if (a === '-v') continue;
  const i = a.indexOf('='), [f, vn] = a.slice(i + 1).split(','), j = JSON.parse(fs.readFileSync(f)), r = j.guests ? (j.guests.find((g) => g.vname === vn) || j.guests[0]) : j, S = segs(r);
  const sum = (q) => S.filter(q).reduce((t, s) => t + s.dur, 0), first = (re) => (r.notices.find((x) => re.test(x[1])) || [])[0];
  const got = r.notices.filter((x) => /모닥불에서 .*받았습니다|에서 구운.*받았습니다/.test(x[1])).map((x) => [x[0], (x[1].match(/구운|삶은/g) || []).length]);
  const trips = []; let at = null, flip = 0;
  for (let k = 0; k < S.length; k++) {
    const s = S[k]; if (k && /물가로 가기/.test(S[k - 1].item) && /마을로 가기/.test(s.item)) flip++;
    if (/물고기 낚기/.test(s.item)) at = 'w';
    else if (/굽는 중|받기$/.test(s.item) || (/굽기$/.test(s.item) && /불 곁입니다/.test(s.guide))) { if (at === 'w') trips.push([s.start, 0]); at = 'f'; }
  }
  for (const [t, n] of got) { const q = trips.filter((x) => x[0] <= t + 3).pop(); if (q) q[1] += n; }
  const ns = trips.map((x) => x[1]).filter(Boolean).sort((x, y) => x - y), med = ns.length ? (ns[(ns.length - 1) >> 1] + ns[ns.length >> 1]) / 2 : 0;
  const k = (r.sick || []).filter((q) => q[1] && typeof q[1].hu === 'number'), lo = k.reduce((x, q) => !x || q[1].hu < x[1].hu ? q : x, null), give = r.notices.filter((x) => /바쳤습니다/.test(x[1]));
  row([a.slice(0, i), M(first(/먹었습니다/)), M((r.ms || {})['가입']), M(sum((s) => kind(s) === 0)), M(sum((s) => /다 되면 받기를 누르십시오/.test(s.guide))), trips.length, med, got.reduce((t, x) => t + x[1], 0), `${((r.fish || {}).bites || []).filter((q) => String(q.res || '').startsWith('낚음')).length}/${(r.fish || {}).casts || 0}`, lo ? `${lo[1].hu.toFixed(1)}(${M(lo[0])})` : '—', (r.end || r.now || {}).hunger, r.downs, give.length, M((r.ms || {})['움집']), flip]);
  log.push(`${a.slice(0, i)}: ` + trips.map((x) => `${M(x[0])}분 ${x[1]}`).join(' · '));
}
if (V) console.log('\n' + log.join('\n'));
