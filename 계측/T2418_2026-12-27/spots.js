#!/usr/bin/env node
// T2418 — node spots.js 이름=run.json … : 불에 건 자리마다 물까지 걸음(낚은 물가에서 불로 나설 때 칸이 말한 걸음) · 걸린 것 다 익는 데 든 초 · 굽는 동안 선 칸
'use strict';
const fs = require('fs'), path = require('path');
const segs = new Function(fs.readFileSync(path.join(__dirname, '..', 'T2405_2026-12-26', 'tab05.js'), 'utf8').match(/const segs = .*\n/)[0] + 'return segs;')();
const BAKE = (s) => /다 되면 받기를 누르십시오|남이 받아 갈 수 없습니다|던져 둔 줄만 채고/.test(s.guide), STEP = /(?:불까지 |모닥불은 [^.]*?|화덕은 [^.]*?|모닥불이 바로 앞, [^.]*?|화덕이 바로 앞, [^.]*?)(\d+)걸음/;
for (const a of process.argv.slice(2)) {
  const i = a.indexOf('='), j = JSON.parse(fs.readFileSync(a.slice(i + 1))), S = segs(j.guests ? j.guests[0] : j), E = [];
  let w = null, cur = null;
  for (const s of S) {
    const m = s.guide.match(STEP);
    if (s.item === '물고기 낚기' && !BAKE(s)) { w = m ? +m[1] : null; cur = null; } else if (!BAKE(s) && m && /굽기$/.test(s.item)) w = Math.max(w || 0, +m[1]);
    if (!BAKE(s)) continue;
    if (!cur) E.push(cur = { t: s.start, w, idle: 0, side: {} });
    if (/다 되면 받기를/.test(s.guide)) cur.idle += s.dur; else cur.side[s.item] = (cur.side[s.item] || 0) + s.dur;
  }
  console.log(`\n${a.slice(0, i)} — 굽기 묶음 ${E.length} · 새 칸이 뜬 묶음 ${E.filter((e) => Object.keys(e.side).length).length}\n| 분 | 물까지 걸음 | 불 곁에 선 초 | 굽는 동안 선 칸(초) |\n| --- | --- | --- | --- |`);
  for (const e of E) console.log(`| ${(e.t / 60).toFixed(1)} | ${e.w == null ? '모름' : e.w} | ${e.idle} | ${Object.entries(e.side).map(([k, d]) => `${k} ${d}`).join(' · ') || '—'} |`);
}
