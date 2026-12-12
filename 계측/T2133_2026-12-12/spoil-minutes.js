#!/usr/bin/env node
// (@regress 없음 — 러너 밖 · T2137 덧 · 제품 무변) 철마다 날고기 · 익힌 고기 · 보리가 상하기까지 실제 분(하루 24분) — 하네스 셈 길
//   spoil.js 의 정본 `cumExposure`(소수 날 · 순간 로트와 같은 셈)로 노출이 보관일(SHELF_DAYS)에 닿는 첫 순간을 찾는다.
//   켬 = 화면 달력 날(econ 날 E)로 기온을 읽음(= 존이 `setSeasonShift` 로 빼 주는 것) · 끔 = 존 자 날 Z0 + E(오늘 만든 새 세계의 Z0 · T2137 기본 봇 표 ⓐ 줄).
//   자리: 몸에 지님(carry · 봉함 1 · 습기 0) · 상자(chest · 0.7 · 0) · 곳간(granary · 0.7 · 0.55). 고도 0 km.
//   ★실제 길(봇이 쥔 로트)은 못 씀: 벽시계를 0.1날씩 밀면 걸음마다 약 9초가 들고 하루 뒤에도 로트 신선도가 1 그대로였다(까닭 안 가름 · 보고 회부).
'use strict';
const S = require('../../server/spoil');
const Z0 = +process.argv[2] || 1247963;
const SEAS = [['봄 4월 15일', 45], ['여름 7월 15일', 136], ['가을 10월 15일', 228], ['겨울 1월 15일', 320]];
const ITEMS = ['meat_raw', 'meat_cooked', 'barley'];
function daysToSpoil(item, d0, place) {
  const p = S.placeOf(place), L = S.shelfOf(item), base = S.cumExposure(d0, 0, p.damp);
  let lo = 0, hi = 0.05;
  while ((S.cumExposure(d0 + hi, 0, p.damp) - base) * p.seal < L) { lo = hi; hi *= 1.5; if (hi > 5000) return null; }
  for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; if ((S.cumExposure(d0 + m, 0, p.damp) - base) * p.seal < L) lo = m; else hi = m; }
  return hi;
}
const out = [];
for (const [name, E] of SEAS) for (const it of ITEMS) for (const place of ['carry', 'chest', 'granary']) {
  if (it !== 'barley' && place === 'granary') continue;
  const on = daysToSpoil(it, E, place), off = daysToSpoil(it, Z0 + E, place);
  out.push({ season: name, item: it, place, onMin: on == null ? null : Math.round(on * 24), offMin: off == null ? null : Math.round(off * 24), onDays: +(on || 0).toFixed(2), offDays: +(off || 0).toFixed(2) });
}
console.log(JSON.stringify({ Z0, rows: out }, null, 0));
for (const r of out) console.log([r.season, r.item, r.place, '켬 ' + r.onMin + '분(' + r.onDays + '날)', '끔 ' + r.offMin + '분(' + r.offDays + '날)'].join(' · '));
