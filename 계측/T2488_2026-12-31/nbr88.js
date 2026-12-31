#!/usr/bin/env node
// [T2488] 온 마을 셈 — 이웃에 낼 것(나무 6)을 다 지고 그 마을로 걷던 손님이 배고픔 · 목마름에 돌아서나. sim81.js(몸을 단 손님 · 지도의 물 · 화덕)에 'nbr' 한 갈래를 끼운다: 지도의 마을을 이웃 마을로 본다.
//   화덕 = 손님이 떠나온 쪽(마을 반대쪽) `BACK` 걸음 — 이웃 마을 화덕은 화면이 모른다. 돌아선 수 = 마을이 먹을 것 · 물보다 가까운데 먹을 것 · 물로 걷기 시작한 번
//   node nbr88.js <지도.json> <철> 이름=<70-lobby.js> …   (PART=0/4 · OUT=파일 · LOG=1)
'use strict';
const fs = require('fs'), path = require('path'), F = path.join(__dirname, '..', 'T2481_2026-12-31', 'sim81.js'); let s = fs.readFileSync(F, 'utf8').replace(/^#!.*/, '');
const sub = (a, b) => { if (s.split(a).length !== 2) throw new Error('끼울 자리: ' + a.slice(0, 60)); s = s.replace(a, () => b); };
sub("(o.kind === 'vill' && atV)) {", "((o.kind === 'vill' || o.kind === 'nbr') && atV)) {");
sub("if (o.kind !== 'vill') { for", "if (o.kind !== 'vill' && o.kind !== 'nbr') { for");
sub("return { claim, end: t, minH, minT, turns, lost, why: '끝' };", "return { claim, end: t, minH, minT, turns, lost, back, why: '끝' };");
sub("let me = o.me, H = o.H,", "let back = 0, me = o.me, H = o.H,");
sub("fishWater: () => null, nearRes: () => null, lotSpot: null, fed: true });", "fishWater: () => null, nearRes: () => null, lotSpot: null, fed: true }); if (o.kind === 'nbr') { I.state.vid = 1; I.state.lotOk = false; I.nearVid = atV ? 2 : null; I.anchor = (id) => (id === 2 ? { x: vil.x, y: vil.y, name: v.name } : { x: vil.x + 2e4, y: vil.y, name: '떠난 곳' }); I.trip = { vid: 2, name: v.name, item: 'wood', n: 6, t: 1, steps: 400 }; I.state.shelter = null; I.tripNo = {}; }");
sub("k === 'pile' && pile ? ans(k, item, pileF()) :", "k === 'trip' ? ans(k, item, G.vilF) : k === 'pile' && pile ? ans(k, item, pileF()) :");
sub("else if (p.askAgain) go = 'vilF';", "else if (p.askAgain || (o.kind === 'nbr' && p.tripStep)) go = 'vilF';");
sub("if (was && was !== go) turns++; was = go;", "if (was && was !== go) turns++; if (o.kind === 'nbr' && was !== go && go !== 'vilF' && dist(G.vilF, me) < dist(G[go], me)) back++; was = go;");
sub("for (const kind of ['lot', 'home', 'vill']) { const c = kind === 'vill' ? V : L;", "for (const kind of ['nbr']) { const c = V;");
sub("for (const r of [4, 15, 35, 70, 120, 200])", "for (const r of [20, 40, 80, 120, 140])");
sub("const x = { v: v.name, kind, r,", "const ck = snap(c[0] + Math.round(Math.cos(an) * Math.min(145, r + (+process.env.BACK || 60))), c[1] + Math.round(Math.sin(an) * Math.min(145, r + (+process.env.BACK || 60))), 5); if (!ck) continue; if (G.ck !== ck.join()) { G.ck = ck.join(); G.cookF = field(v, [ck]); } if (!(G.cookF[q[1] * N + q[0]] < 1e9)) continue; o.bag = { wood: 6, crucian: 3 };\n        const x = { v: v.name, kind, r,");
sub("if (!process.env.OUT) require('./tab81.js').tab(rows, season, SRC.map((s) => s[0]));", "");
new Function('require', '__dirname', 'module', 'process', 'console', s + '\n;module.exports = rows;')((p) => (p.startsWith('.') ? require(path.join(path.dirname(F), p)) : require(p)), path.dirname(F), module, process, console);
const rows = module.exports, season = process.argv[3], K = process.argv.slice(4).map((a) => a.split('=')[0]), med = (l) => { l = l.slice().sort((a, b) => a - b); return l[l.length >> 1]; };
const tab = (R) => { console.log('| 철 | 코드 | 손님 | 이웃 마을 앞에서 돌아선 수(손님) | 다 와 닿음 | 닿기까지 분(가운데 · 평균) | 닿고 몸까지 채우는 분 | 급한 단계로 내려간 손님 | 그 밖 |\n|' + ' --- |'.repeat(9));
  for (const k of K) { const A = R.map((r) => r[k]), E = A.filter((r) => r.why === '끝'), o = {}; for (const r of A) if (r.why !== '끝') o[r.why] = (o[r.why] | 0) + 1; const av = (q) => (E.reduce((a, r) => a + r[q], 0) / E.length / 60).toFixed(2); console.log(`| ${season} | ${k} | ${A.length} | ${E.reduce((a, r) => a + (r.back | 0), 0)}(${E.filter((r) => r.back).length}) | ${E.length} | ${(med(E.map((r) => r.claim)) / 60).toFixed(2)} · ${av('claim')} | ${av('end')} | ${A.filter((r) => r.minH < 26.25 || r.minT < 12.2).length} | ${Object.entries(o).map((z) => z.join(' ')).join(' · ') || '-'} |`); }
  if (K.length > 1) { const [a, b] = K, U = (r) => r.minH < 26.25 || r.minT < 12.2; console.log(`빨리 닿은 손님 ${R.filter((r) => r[b].claim < r[a].claim - 5).length} · 늦게 닿은 손님 ${R.filter((r) => r[b].claim > r[a].claim + 5).length} · 몸까지 늦은 손님 ${R.filter((r) => r[b].end > r[a].end + 5).length}(가장 크게 ${Math.max(...R.map((r) => r[b].end - r[a].end)).toFixed(0)}초) · 급한 단계로 새로 내려간 손님 ${R.filter((r) => U(r[b]) && !U(r[a])).length} · 벗어난 손님 ${R.filter((r) => !U(r[b]) && U(r[a])).length}`); } };
if (!process.env.OUT) tab(rows);
