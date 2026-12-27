#!/usr/bin/env node
// T2422 — node tab22.js 이름=run.json(part-*.json 도 됨) … : 빈터 문 · 터 · 움집 · 가장자리 맴돎 분(토막) · 낮은 허기 · 쓰러짐
// 문 = 칸이 처음 "내어 주었습니다"를 말한 때(lot.jsonl 의 서버 장부와 따로 맞대 볼 것) · 맴돎 = 「사유지 터 잡기」 칸이 "옮기십시오/빈터 앞"을 말한 토막 합
'use strict';
const fs = require('fs');
const M = (s) => s == null ? '없음' : (s / 60).toFixed(1), row = (a) => console.log('| ' + a.join(' | ') + ' |');
row(['판', '잰 분', '빈터 문', '터 잡음', '움집', '터 잡기 칸 전체 분(토막)', '그 가운데 가장자리 맴돎 분(토막)', '처음 "옮기십시오" 뒤 터까지', '낮은 허기(분)', '쓰러짐']); row(Array(10).fill('---'));
for (const a of process.argv.slice(2)) {
  const i = a.indexOf('='), j = JSON.parse(fs.readFileSync(a.slice(i + 1))), r = j.guests ? j.guests[0] : j, S = r.segs;
  const lot = S.filter((s) => /사유지 터 잡기/.test(s.item)), mv = lot.filter((s) => /옮기십시오/.test(s.guide)), dur = (L) => L.reduce((t, s) => t + (s.dur || 0), 0);
  // 맴돎: 첫 "옮기십시오"부터 터를 잡을 때(없으면 끝)까지의 터 잡기 토막
  const t0 = mv.length ? mv[0].start : null, end = Math.max(...S.map((s) => (s.start || 0) + (s.dur || 0)));
  const claim = r.ms['집터'] ?? null, loop = t0 == null ? [] : lot.filter((s) => s.start >= t0 && s.start < (claim ?? Infinity));
  const door = (S.find((s) => /내어 주었습니다/.test(s.guide)) || {}).start;
  const k = (r.sick || []).filter((q) => q[1] && typeof q[1].hu === 'number'), lo = k.reduce((x, q) => !x || q[1].hu < x[1].hu ? q : x, null);
  row([a.slice(0, i), M(end), M(door), M(claim), M(r.ms['움집']), `${M(dur(lot))}(${lot.length})`, `${M(dur(loop))}(${loop.length})`, t0 == null ? '「옮기십시오」 없음' : claim == null ? `끝까지 못 잡음(${M(end - t0)})` : M(claim - t0), lo ? `${Math.floor(lo[1].hu)}(${M(lo[0])})` : '—', r.downs]);
  if (process.env.MS) console.log(JSON.stringify(r.ms));
}
