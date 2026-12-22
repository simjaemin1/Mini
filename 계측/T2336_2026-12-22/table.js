#!/usr/bin/env node
// (T2336) casts.jsonl 여럿 → 갈래마다 「문 때 → 받음 → 보임 → 누름」 · 놓침 % · 물고기 창마다 낚음 % · 갈래(창 규칙)마다 한 시간 낚는 수
// 쓰는 법: node table.js <존 x,y> <casts.jsonl …>   (한 시간 수 = 제품 기다림 식 그대로 · 재고가 찬 물 · 낚고 놓친 뒤 1.5초에 다시 던짐)
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..', '..');
const T = require(path.join(ROOT, 'server/terrain')), Z = require(path.join(ROOT, 'server/zone-config')).ZONES; if (T.setZonesMeta) T.setZonesMeta(Z);
const F = require(path.join(ROOT, 'server/fishing')), LAT = F.CFG.WIN_LAT_MS;
const [px, py] = process.argv[2].split(',').map(Number);
let best = null, bv = -1; const R = F.CFG.REACH_PX;
for (let dy = -R; dy <= R; dy += 32) for (let dx = -R; dx <= R; dx += 32) { if (dx * dx + dy * dy > R * R || !T.isWaterCellLocal('hanbando', px + dx, py + dy)) continue; const sp = F.spotAt(T, 'hanbando', px + dx, py + dy); if (!sp.water) continue; const s = F.spotScore(sp), v = s.rate * s.size; if (v > bv) { bv = v; best = sp; } }
let seed = 1; const rng = () => (seed = (seed * 16807) % 2147483647) / 2147483647; let W = 0; for (let i = 0; i < 20000; i++) W += F.plan(best, 1, 0, rng, 0.3).waitMs; W /= 20000;
const rows = process.argv.slice(3).flatMap((f) => fs.readFileSync(f, 'utf8').trim().split('\n').map(JSON.parse));
const G = new Map(); for (const r of rows) { const k = `${r.mode}|${r.cpu}|${r.net}|${r.burn}`; if (!G.has(k)) G.set(k, []); G.get(k).push(r); }
const q = (a, p) => { a = a.filter((x) => x != null).sort((x, y) => x - y); return a.length ? Math.round(a[Math.floor((a.length - 1) * p)]) : '—'; };
const pct = (a) => a.length ? Math.round(100 * a.filter(Boolean).length / a.length) : '—';
console.log(`자리 ${JSON.stringify({ kind: best.kind, rate: +F.spotScore(best).rate.toFixed(2) })} · 평균 기다림 ${(W / 1000).toFixed(1)}초 · 여유 ${LAT}ms`);
const FISH = [['붕어 0.3', 0.3], ['쏘가리 0.75', 0.75], ['메기 1.5', 1.5], ['잉어 2.5', 2.5]].map(([n, k]) => [n, F.windowMsFor(k)]);
console.log('창(ms):', FISH.map(([n, w]) => `${n} kg ${w}+${LAT}`).join(' · '));
console.log('\n| 손 | 화면 배 | 왕복 ms | 곁짐 | 던짐 | 묾 | 낚음 | 놓침 % | 문→받음 50 | 문→보임 50 · 90 | 보임→누름 50 | 문→누름 50 · 90 | ' + FISH.slice(1).map((x) => x[0] + ' 낚음 %').join(' | ') + ' |\n|' + '---|'.repeat(15));
const H = [];
for (const [k, v] of G) { const [mode, cpu, net, burn] = k.split('|'), b = v.filter((r) => r.got), late = b.map((r) => r.press ? r.press - r.bite + +net / 2 : 1e9), hit = b.filter((r) => r.res === '낚음' || r.res === '빈바늘').length;
  console.log(`| ${mode === 'human' ? '사람 꼴' : 'guest27'} | ${cpu} | ${net} | ${burn} | ${v.length} | ${b.length} | ${hit} | ${Math.round(100 - 100 * hit / b.length)} | ${q(b.map((r) => r.got - r.bite), .5)} | ${q(b.map((r) => r.shown && r.shown - r.bite), .5)} · ${q(b.map((r) => r.shown && r.shown - r.bite), .9)} | ${q(b.map((r) => r.shown && r.press && r.press - r.shown), .5)} | ${q(b.map((r) => r.press && r.press - r.bite), .5)} · ${q(b.map((r) => r.press && r.press - r.bite), .9)} | ${FISH.slice(1).map(([, w]) => pct(late.map((l) => l <= w + LAT))).join(' | ')} |`);
  if (mode === 'human') { const scr = b.map((r) => r.shown && r.press ? r.press - r.shown : 1e9); H.push([cpu, net, burn, late, scr]); } }
const RULE = [['그대로', (l, s, w) => l <= w + LAT], ['여유 150 → 400', (l, s, w) => l <= w + 400], ['여유 150 → 700', (l, s, w) => l <= w + 700], ['화면에 뜬 때부터', (l, s, w) => s <= w + LAT]];
for (const [n, w] of [FISH[0], FISH[1], FISH[2]]) { console.log(`\n${n} kg — 낚음 %(한 시간 마리)\n| 화면 배 | 왕복 ms | 곁짐 | ${RULE.map((r) => r[0]).join(' | ')} |\n|${'---|'.repeat(7)}`);
  for (const [cpu, net, burn, late, scr] of H) console.log(`| ${cpu} | ${net} | ${burn} | ${RULE.map(([, f]) => { const p = pct(late.map((l, i) => f(l, scr[i], w))), cyc = W + Math.min(q(late, .5), w + 700) + 1500; return `${p}(${Math.round(36000 * p / cyc)})`; }).join(' | ')} |`); }
