#!/usr/bin/env node
// T2418 — node tab18.js 이름=run.json(part-*.json 도 됨) … : 불 곁에 선 분 · 굽는 동안 다른 일 한 분 · 낚아 굽고 먹기 묶음 분 · 낮은 허기 · 움집
'use strict';
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '..', 'T2405_2026-12-26', 'tab05.js'), 'utf8');   // 묶음 가름 = T2405 글자 규칙 그대로
const { kind, segs } = new Function(src.match(/const segs = .*\n/)[0] + src.match(/const KS = .*\n/)[0] + src.match(/function kind[\s\S]*?\n}\n/)[0] + 'return { kind, segs };')();
const M = (s) => s == null ? '없음' : (s / 60).toFixed(1), row = (a) => console.log('| ' + a.join(' | ') + ' |');
row(['판', '잰 분', '불 곁에 선 분(다 되면 받기)', '굽는 동안 다른 일', '그 갈래', '낚아 굽고 먹기 묶음', '받은 번 · 구운 것', '낚음/던짐', '낮은 허기(분)', '끝 허기', '움집', '쓰러짐']); row(Array(12).fill('---'));
for (const a of process.argv.slice(2)) {
  const i = a.indexOf('='), j = JSON.parse(fs.readFileSync(a.slice(i + 1))), r = j.guests ? j.guests[0] : j, S = segs(r);
  const sum = (f) => S.filter(f).reduce((t, s) => t + s.dur, 0), side = (s) => /남이 받아 갈 수 없습니다/.test(s.guide), by = {};
  for (const s of S.filter(side)) by[s.item] = (by[s.item] || 0) + s.dur;
  const k = (r.sick || []).filter((q) => q[1] && typeof q[1].hu === 'number'), lo = k.reduce((x, q) => !x || q[1].hu < x[1].hu ? q : x, null);
  const got = r.notices.filter((x) => /모닥불에서 .*받았습니다|에서 구운.*받았습니다/.test(x[1])), n = got.reduce((t, x) => t + (x[1].match(/구운|삶은/g) || []).length, 0), c = r.casts || [];
  row([a.slice(0, i), M(S.reduce((t, s) => Math.max(t, (s.start || 0) + s.dur), 0)), M(sum((s) => /다 되면 받기를 누르십시오/.test(s.guide))), M(sum(side)), Object.entries(by).map(([x, d]) => `${x} ${M(d)}`).join(' · ') || '없음', M(sum((s) => kind(s, r.ms['움집']) === 0)), `${got.length} · ${n}`, `${c.filter((x) => x[1] === '낚음').length}/${c.length}`, lo ? `${Math.floor(lo[1].hu)}(${M(lo[0])})` : '—', (r.end || r.now || {}).hunger, M(r.ms['움집']), r.downs]);
}
