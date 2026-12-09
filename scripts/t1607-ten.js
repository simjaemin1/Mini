#!/usr/bin/env node
'use strict';
// (@regress 없음 — 러너 밖 · T1607 표 만들기 · 제품 무변 · 읽기만)
// === scripts/t1607-ten.js — 빨리 감은 시계 T1589 판(200날 · 날 줄 gz)의 날 1–N 과 운영 시계 N날 판(p89/days.jsonl)의 깔때기 · 시간 쓰임을 나란히 ===
//   쓰는 법: node scripts/t1607-ten.js <T1589 days.jsonl.gz> <운영 p89/days.jsonl> <N> [--out <md>]
const fs = require('fs'), zlib = require('zlib');
const [GZ, OP, NS] = process.argv.slice(2); const N = +NS; const oi = process.argv.indexOf('--out');
const rd = (t) => t.split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch (e) { return null; } }).filter((r) => r && r.t === 'v');
const A = rd(zlib.gunzipSync(fs.readFileSync(GZ)).toString('utf8')), B = rd(fs.readFileSync(OP, 'utf8'));
const out = []; const P = (s = '') => out.push(s);
const pc = (a, b) => (b > 0 ? (100 * a / b).toFixed(1) + ' %' : '-');
const CATS = ['home', 'to_ground', 'search', 'stalk', 'chase', 'retrieve', 'butcher', 'field_return', 'ground_other', 'walk_home', 'rest', 'away_other'];
function agg(V, d0, d1) { const f = Array(7).fill(0), tu = Array(12).fill(0), why = {}; let n = 0; for (const r of V) if (r.d >= d0 && r.d <= d1) { r.fun.forEach((x, i) => { f[i] += x; }); r.tu.forEach((x, i) => { tu[i] += x; }); n += r.fun[0]; for (const k in r.why) why[k] = (why[k] || 0) + r.why[k]; } return { f, tu: tu.map((x) => (n ? x / n : 0)), why, n }; }
P(`## 날 1–${N} 깔때기 · 시간 쓰임 — 빨리 감은 시계(T1589 판 앞 ${N}날) ↔ 운영 시계(${N}날 판)`);
P('| 시계 · 날 | 몸-날 | 나섬 | 닿음 | 봄 | 쫓음 | 잡음 | 넣음 |'); P('|---|---|---|---|---|---|---|---|');
const R = [];
for (const [nm, V] of [['빨리 감은', A], ['운영', B]]) for (const [lab, a] of [[`날 1–${N}`, 1], [`날 2–${N}`, 2]]) { const g = agg(V, a, N); R.push({ nm, lab, g }); P(`| ${nm} · ${lab} | ${g.f[0]} | ` + g.f.slice(1).map((x) => `${x} (${pc(x, g.f[0])})`).join(' | ') + ' |'); }
P(); P(`단계 건너기(날 2–${N}):`); P('| 시계 | 나섬→닿음 | 닿음→봄 | 쫓음→잡음 |'); P('|---|---|---|---|');
for (const r of R.filter((x) => x.lab.startsWith('날 2'))) P(`| ${r.nm} | ${pc(r.g.f[2], r.g.f[1])} | ${pc(r.g.f[3], r.g.f[2])} | ${pc(r.g.f[5], r.g.f[4])} |`);
P(); P('몸-날이 멈춘 까닭(날 1–' + N + '):'); const ks = new Set(); for (const r of R.filter((x) => x.lab.startsWith('날 1'))) Object.keys(r.g.why).forEach((k) => ks.add(k));
P('| 까닭 | 빨리 감은 | 운영 |'); P('|---|---|---|'); const [r0, r1] = R.filter((x) => x.lab.startsWith('날 1'));
for (const k of ks) P(`| ${k} | ${r0.g.why[k] || 0} (${pc(r0.g.why[k] || 0, r0.g.n)}) | ${r1.g.why[k] || 0} (${pc(r1.g.why[k] || 0, r1.g.n)}) |`);
P(); P(`시간 쓰임(몸-날당 게임 시간 · 날 1–${N}):`); P('| 칸 | 빨리 감은 | 운영 |'); P('|---|---|---|');
CATS.forEach((c, i) => P(`| ${c} | ${r0.g.tu[i].toFixed(2)} | ${r1.g.tu[i].toFixed(2)} |`));
if (oi >= 0) fs.writeFileSync(process.argv[oi + 1], out.join('\n') + '\n'); else console.log(out.join('\n'));
