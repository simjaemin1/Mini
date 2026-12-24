#!/usr/bin/env node
// T2358 표 — node five.js 앞겨울=run.json 뒤겨울=run.json …  (다섯 글마다 3분 넘게 이어 선 토막 수 · 합 분 · 가장 긴 분 — 몸 걸음이 잠깐 끼어도 5초 안이면 이어 셈)
'use strict';
const fs = require('fs'), M = (s) => (s / 60).toFixed(1), row = (a) => console.log('| ' + a.join(' | ') + ' |');
const FIVE = [['㉠ 가방의 구운 것 먹기', /가방의 .{1,30}(드십시오|먹기)/], ['㉡ 물 건너 잔가지 자리', /(덤불|잔가지).{0,40}(닿지 않습니다|없습니다)\. 조금 걸어/], ['㉢ 광맥에서 곡괭이로 캡니다', /광맥에서 곡괭이로 캡니다\.\s*$/], ['㉣ 낮 불 곁', /불 곁에 머무르십시오/], ['㉤ 갈대 자리 찾는 중', /재료 자리를 찾고 있습니다/]];
const NEW = [['광맥 쪽 · 걸음', /걸어서 닿는 .{1,12} 광맥은/], ['여기가 광맥', /여기가 .{1,12} 광맥입니다/], ['광맥 없음', /이 둘레에는 .{1,12} 광맥이 없습니다/]];
const hr = (s) => +String(s.sky || '').split(':')[0], day = (s) => { const h = hr(s); return h >= 7 && h < 18; };
row(['판', '마을', ...FIVE.concat(NEW).map((x) => x[0])]); row(['---', '---', ...FIVE.concat(NEW).map(() => '---')]);
for (const a of process.argv.slice(2)) { const [n, p] = a.split('='), J = JSON.parse(fs.readFileSync(p));
  for (const r of (J.guests || [J])) { if (!r.segs) { row([n, r.vname, r.err]); continue; }
    row([n, r.vname, ...FIVE.concat(NEW).map(([k, re]) => {
      const S = r.segs.filter((s) => re.test(s.guide) && (k[0] !== '㉣' || day(s))), o = []; let c = null;
      for (const s of S) { if (c && s.start - c.end <= 5) c.end = s.start + s.dur; else o.push(c = { a: s.start, end: s.start + s.dur }); }
      const L = o.map((q) => q.end - q.a), big = L.filter((x) => x >= 180);
      return `${big.length} (합 ${M(L.reduce((x, y) => x + y, 0))} · 긴 ${M(Math.max(0, ...L))})`; })]); } }
