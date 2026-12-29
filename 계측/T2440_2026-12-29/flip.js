#!/usr/bin/env node
// T2440 할 일 1 · 4 — 제 불을 이미 피운 손님에게 「모닥불에 나무」 칸이 다시 선 번(= 뒤집힘) · 그 맴돎에 선 분(다시 선 칸 사이가 1분 안이면 한 덩어리) · 그때 불까지 덩이 차 · 추위 · 첫 불 앞의 불 걸음.  node flip.js [-v] 이름=run.json …
'use strict';
const fs = require('fs'), a = process.argv.slice(2), V = a[0] === '-v' && a.shift(), CH = 1024, wood = (s) => /모닥불에 나무 \d+개가 듭니다|모닥불에 들 나무/.test(s.guide), ch = (p, q) => Math.max(Math.abs(Math.floor(p.x / CH) - Math.floor(q.x / CH)), Math.abs(Math.floor(p.y / CH) - Math.floor(q.y / CH)));
if (V) console.log('| 판 | 분 | 다시 선 칸 | 그 앞 칸 | 선 자리 | 덩이 차(앞 칸 → 이 칸) | 추위 | 허기 | 나무 |\n|' + ' --- |'.repeat(9)); const T = [];
for (const q of a) { const [nm, f] = q.split('='); for (const g of JSON.parse(fs.readFileSync(f)).guests) { const S = g.segs, L = []; let F = null, pre = 0, preH = [], at = null;
  for (let i = 0; i < S.length; i++) { const s = S[i], w = wood(s);
    if (w && !F) { pre += s.dur || 0; preH.push(s.body.hunger); }
    if (w && F && !wood(S[i - 1])) { L.push({ s, p: S[i - 1], c: ch(s.me, F), c0: ch(S[i - 1].me, F) }); }
    if (/^모닥불 피우기$/.test(s.item) && S[i + 1] && (S[i + 1].inv.wood || 0) < (s.inv.wood || 0)) { F = S[i + 1].me; if (at == null) at = S[i + 1].start; } }
  let min = 0; for (let i = 0; i < L.length; i++) { if (i && L[i].s.start - L[i - 1].s.start < 60) min += L[i].s.start - L[i - 1].s.start; else min += L[i].s.dur || 0; }
  if (V) for (const o of L) { const s = o.s; console.log(`| ${nm} ${g.vname} | ${(s.start / 60).toFixed(1)} | ${s.item} | ${o.p.item} | ${s.me.x >> 5},${s.me.y >> 5} | ${o.c0} → ${o.c} | ${s.body.cold} | ${s.body.hunger} | ${s.inv.wood || 0} |`); }
  T.push(`| ${nm} ${g.vname} | ${L.length} | ${(min / 60).toFixed(1)} | ${L.length ? (L[0].s.start / 60).toFixed(1) + ' ~ ' + (L[L.length - 1].s.start / 60).toFixed(1) : '—'} | ${L.filter((o) => o.c >= 3).length} ÷ ${L.length} | ${at == null ? '—' : (at / 60).toFixed(1)} | ${(pre / 60).toFixed(1)} | ${preH.length ? Math.min(...preH) + ' ~ ' + Math.max(...preH) : '—'} |`); } }
console.log('\n| 판 | 다시 선 번 | 맴돎에 선 분 | 언제(분) | 불에서 세 덩이 넘은 자리 | 첫 불(분) | 첫 불 앞 불 걸음(분) | 그때 허기 |\n|' + ' --- |'.repeat(8) + '\n' + T.join('\n'));
