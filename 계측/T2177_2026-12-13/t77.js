// T2177 표 — node t77.js <dir=/home/user/t2177> · k-<arm>.json(wood-hook) · d-<arm>.json(death-hook) · sbc-<arm>.json · fd-<arm>.json
'use strict';
const fs = require('fs'), path = require('path');
const DIR = process.argv[2] || '/home/user/t2177';
const MO = require('./daymonth.json');   // 날 → 달(1020 판 달력 · 날 1 = 3월 · 12월 1일 = 날 275 · 겨울 = 날 275 ~ 364)
const W0 = 275, W1 = 364;
const ld = (f) => { try { return JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8')); } catch (e) { return null; } };
const arms = ['off', 'on', 'ahead'].filter((a) => ld('k-' + a + '.json'));
const NAME = { off: '평년값 끔', on: '평년값 켬', ahead: '평년값 켬 + 겨울 미리 읽음(훅)' };
const R = {};
for (const a of arms) R[a] = { k: ld('k-' + a + '.json'), d: ld('d-' + a + '.json'), sbc: ld('sbc-' + a + '.json'), fd: ld('fd-' + a + '.json') };
const f0 = (x) => (x == null || !isFinite(x)) ? '—' : Math.round(x).toLocaleString('en-US');
const f1 = (x) => (x == null || !isFinite(x)) ? '—' : (Math.round(x * 10) / 10).toLocaleString('en-US');
const f2 = (x) => (x == null || !isFinite(x)) ? '—' : (Math.round(x * 100) / 100).toString();
const pct = (x) => (x == null || !isFinite(x)) ? '—' : (Math.round(x * 1000) / 10) + ' %';
function cols(K) { const C = K.cols, o = {}; C.forEach((c, i) => (o[c] = i)); return o; }
const days = (K) => Object.keys(K.days).filter((k) => /^\d+$/.test(k)).map(Number).sort((a, b) => a - b);
// 마을-날 줄: 그날 몫(벤 · 바란 · 땐 · 집 · 수리 · 쓰임 합 · 썩음 · 들여옴) + 차(곳간 변화로 맞춘 나머지 = 내보냄 · 그 밖)
function rows(a) {
  const K = R[a].k, ix = cols(K), out = {}; const ds = days(K); let prev = null;
  for (const d of ds) { const row = K.days[d];
    for (const v in row) { if (v[0] === '_') continue; const q = row[v]; const p = prev && prev[v];
      const o = { d, N: q[ix.N], wood: q[ix.wood], lj: q[ix.lj], farmer: q[ix.farmer], prod: q[ix.prod], want: q[ix.want], burn: q[ix.burn], house: q[ix.house], rep: q[ix.rep], cons: q[ix.cons], dec: q[ix.dec], fuelCov: q[ix.fuelCov], cold: q[ix.cold] };
      o.imp = p ? Math.max(0, q[ix.impCum] - p[ix.impCum]) : 0;
      o.other = Math.max(0, o.cons - o.burn - o.house - o.rep);
      o.resid = p ? (q[ix.wood] - p[ix.wood]) - (o.prod * 0.97 - o.cons - o.dec + o.imp) : 0;   // 세금 3 % 는 금고로
      (out[v] = out[v] || []).push(o); }
    prev = row; }
  return out;
}
for (const a of arms) R[a].V = rows(a);
// 겨울에 가장 모자란 열 마을 = 평년값 켬 팔 겨울 땔감 덮음 < 1 마을-날이 많은 열
const ref = R.on ? 'on' : arms[0];
const low = (V, v) => V[v].filter((o) => o.d >= W0 && o.d <= W1 && o.fuelCov < 1).length;
const TEN = Object.keys(R[ref].V).sort((x, y) => low(R[ref].V, y) - low(R[ref].V, x)).slice(0, 10);
const MONTHS = [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 1, 2];
function month(a, set) { const V = R[a].V, res = [];
  for (const m of MONTHS) { const ds = Object.keys(MO).filter((d) => MO[d] === m && +d >= 1 && +d <= W1).map(Number); if (!ds.length) continue; const d0 = Math.min(...ds);
    const s = { prod: 0, want: 0, burn: 0, house: 0, rep: 0, other: 0, dec: 0, imp: 0, resid: 0, ljd: 0, low: 0, n: 0, stock0: 0, N0: 0 };
    for (const v of set) for (const o of V[v] || []) { if (MO[o.d] !== m || o.d > W1) continue; for (const k of ['prod', 'want', 'burn', 'house', 'rep', 'other', 'dec', 'imp', 'resid']) s[k] += o[k]; s.ljd += o.lj; s.n++; if (o.fuelCov < 1) s.low++; }
    for (const v of set) { const o = (V[v] || []).find((x) => x.d === d0 - 1) || (V[v] || []).find((x) => x.d === d0); if (o) { s.stock0 += o.wood; s.N0 += o.N; } }
    s.m = m; s.days = ds.length; res.push(s); }
  return res; }
function tblMonth(a, set, tag) {
  console.log(`\n#### ${NAME[a]} — ${tag}`);
  console.log('| 달 | 벤 | 바란 땔감 | 땐 땔감 | 집 · 수리 | 그 밖 쓰임(연장 등) | 썩음 | 들여옴 | 내보냄 · 그 밖(차) | 달 첫날 곳간 | 곳간 = 그 달 땔감 바람의 날치 | 나무꾼(평균) | 나무꾼 한 사람 하루 벤 양 | 벤 ÷ 땐 | 땔감 덮음 < 1 마을-날 |');
  console.log('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
  for (const s of month(a, set)) { const dd = s.n / set.length; const wantPerDay = s.want / Math.max(1, s.days);
    console.log(`| ${s.m}월 | ${f0(s.prod)} | ${f0(s.want)} | ${f0(s.burn)} | ${f0(s.house + s.rep)} | ${f0(s.other)} | ${f0(s.dec)} | ${f0(s.imp)} | ${f0(-s.resid)} | ${f0(s.stock0)} | ${f1(s.stock0 / Math.max(1e-9, wantPerDay))} | ${f1(s.ljd / Math.max(1, dd))} | ${f2(s.prod / Math.max(1, s.ljd))} | ${f2(s.prod / Math.max(1e-9, s.burn))} | ${s.low} |`); } }
// ① 12월 첫날 곳간 ÷ 겨울 석 달 바란 땔감(마을마다 · 가운데)
function dec1(a) { const V = R[a].V, r = [];
  for (const v in V) { const o = V[v].find((x) => x.d === W0 - 1); const w = V[v].filter((x) => x.d >= W0 && x.d <= W1).reduce((t, x) => t + x.want, 0); if (o && w > 0) r.push([v, o.wood / w]); }
  r.sort((x, y) => x[1] - y[1]); const med = r.length ? (r.length % 2 ? r[(r.length - 1) / 2][1] : (r[r.length / 2 - 1][1] + r[r.length / 2][1]) / 2) : null;
  return { med, n10: r.filter((x) => x[1] < 0.1).length, n: r.length, lo: r.slice(0, 3), hi: r.slice(-3) }; }
// 요약
console.log('### 표 ㉮-0 요약(1020 · 넷 켬 · 400날 · 판 JSON 날 400 · 관찰기 날 399)');
console.log('| 팔 | 사람 | 굶어 | 빈 | 인구식 죽음 | 겨울 화덕 1 밑 마을-날(4,590 가운데) | 12월 첫날 곳간 ÷ 겨울 석 달 땔감 바람(가운데 · 10 % 밑 마을) | 농부(날 300) | 나무꾼(날 300) |');
console.log('|---|---|---|---|---|---|---|---|---|');
for (const a of arms) { const S = R[a], V = S.V; let popD = null;
  if (S.d) { const C = S.d.cols, ix = (c) => C.indexOf(c), ks = Object.keys(S.d.days).filter((k) => /^\d+$/.test(k)).map(Number), r = S.d.days[Math.max(...ks)]; let fd = 0, nat = 0, dead = 0; for (const v in r) { fd += r[v][ix('fd')]; nat += r[v][ix('nat')]; dead += r[v][ix('dead')]; } popD = dead - fd - nat; }
  let lowW = 0, fa = 0, lj = 0; for (const v in V) for (const o of V[v]) { if (o.d >= W0 && o.d <= W1 && o.fuelCov < 1) lowW++; if (o.d === 300) { fa += o.farmer; lj += o.lj; } }
  const D1 = dec1(a);
  console.log(`| ${NAME[a]} | ${S.sbc ? f0(S.sbc.eight.pop) : '—'} | ${S.fd ? S.fd.fdDeadTot : '—'} | ${S.sbc ? S.sbc.empty : '—'} | ${f0(popD)} | ${lowW} | ${pct(D1.med)} · ${D1.n10}/${D1.n} | ${f0(fa)} | ${f0(lj)} |`); }
console.log('\n### 표 ㉮ 달마다 나무 장부 (마을 합 · 단위 = econ 통나무 · 날 1 = 3월 · 겨울 = 날 275 ~ 364)');
console.log(`- 열 마을(평년값 켬 팔 겨울 땔감 덮음 < 1 마을-날이 많은 열): ${TEN.join(' · ')}`);
for (const a of arms) { tblMonth(a, Object.keys(R[a].V), '세계(51 마을)'); tblMonth(a, TEN, '열 마을'); }
// 가을 · 겨울 벤 ÷ 땐 · 교역 몫
console.log('\n### 철 묶음 — 벤 ÷ 땐 · 들여옴 ÷ 모자람');
for (const a of arms) { const V = R[a].V; const agg = (lo, hi) => { const s = { prod: 0, burn: 0, want: 0, imp: 0, out: 0 }; for (const v in V) for (const o of V[v]) if (o.d >= lo && o.d <= hi) { s.prod += o.prod; s.burn += o.burn; s.want += o.want; s.imp += o.imp; s.out += Math.max(0, -o.resid); } return s; };
  const au = agg(184, 274), wi = agg(W0, W1);
  console.log(`- ${NAME[a]}: 가을(9 ~ 11월) 벤 ${f0(au.prod)} ÷ 땐 ${f0(au.burn)} = ${f2(au.prod / au.burn)} · 들여옴 ${f0(au.imp)} / 겨울 벤 ${f0(wi.prod)} ÷ 땐 ${f0(wi.burn)} = ${f2(wi.prod / wi.burn)} · 바란 ${f0(wi.want)} · 못 땐 ${f0(wi.want - wi.burn)} · 들여옴 ${f0(wi.imp)} · 내보냄 · 그 밖 ${f0(wi.out)}`); }
for (const a of arms) { const D1 = dec1(a); console.log(`- ${NAME[a]} 12월 첫날 곳간 ÷ 겨울 바람: 가운데 ${pct(D1.med)} · 10 % 밑 ${D1.n10}/${D1.n} · 낮은 셋 ${D1.lo.map((x) => x[0] + ' ' + pct(x[1])).join(', ')} · 높은 셋 ${D1.hi.map((x) => x[0] + ' ' + pct(x[1])).join(', ')}`); }
