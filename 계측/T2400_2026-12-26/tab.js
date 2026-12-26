#!/usr/bin/env node
// T2400 표 — node tab.js <이름=run.json> … : 물 찾기 + 마시기 분 · 못 찾은 분(번) · 낡은 걸음 수 · 불 곁 분 · 쉬어 가기 · 칸 이름별 합
'use strict';
const fs = require('fs'), M = (s) => (s / 60).toFixed(1), row = (a) => console.log('| ' + a.join(' | ') + ' |'), head = (a) => { row(a); row(a.map(() => '---')); };
const G = process.argv.slice(2).flatMap((a) => { const i = a.indexOf('='); return JSON.parse(fs.readFileSync(a.slice(i + 1))).guests.map((r) => [a.slice(0, i), r]); });
const segs = (r) => (r.segs || []).map((s, i, a) => Object.assign({}, s, { dur: s.dur != null ? s.dur : ((a[i + 1] || {}).start || s.start) - s.start }));
const sum = (S, f) => S.filter(f).reduce((a, s) => a + s.dur, 0);
head(['판', '마을', '물 칸 합 분', '물 나들이 번', '한 번에 초', '"본 마실 물이 없습니다" 분(번)', '아까 마신 물가 분', '불 곁 분', '쉬어 가기 분', '먹는 일 분', '낮은 허기', '끝 허기', '가장 큰 추위', '낮은 체력', '쓰러짐', '부탁 채움 분']);
for (const [n, r] of G) {
  const S = segs(r), W = (s) => /목이 마릅니다/.test(s.guide), none = (s) => /본 마실 물이 없습니다/.test(s.guide), F = (s) => /불 곁에 머무르십시오/.test(s.guide), sk = (r.sick || []).map((q) => q[1]);
  let trips = 0, last = -999; for (const s of S) if (W(s)) { if (s.start - last > 60) trips++; last = s.start + s.dur; }
  const w = sum(S, W);
  row([n, r.vname, M(w), trips, trips ? Math.round(w / trips) : 0, `${M(sum(S, none))}(${S.filter(none).length})`, M(sum(S, (s) => /아까 마신 물가|둘러본 곳 가운데 걸어서 닿는 마실/.test(s.guide))), M(sum(S, F)), M(sum(S, (s) => /^쉬어 가기/.test(s.item))), M(sum(S, (s) => /낚기|굽|받기|받으러|물가로 가기|먹을 것|먹기/.test(s.item) && !W(s))),
    Math.min(...sk.map((q) => q.hu)), r.end ? r.end.hunger : '—', Math.max(...S.map((s) => +(s.body || {}).cold || 0)).toFixed(2), Math.min(...sk.map((q) => q.hp)), r.downs, r.ms['부탁 채움'] ? M(r.ms['부탁 채움']) : '없음']);
}
