// T2203 표 — node t203.js [t2191=/home/user/t2191] [t2203=/home/user/t2203]
//   팔: off = 끔(T2203 `=0` 판이 있으면 그것 · 없으면 T2191 끔 · 42 는 정본 수) · woff = `T1725_WOOD_NEED=1`(T2191) · nw = `T2203_SUBSIST_NO_WOOD=1`(당김만 끔)
//   팔: off 손잡이 다 끔 · on 평년값 켬 · woff `T1725_WOOD_NEED=1` · won 그것 + 평년값 켬 · pon 평년값 켬 + 당김만 끔(목표 · 값 종전) · wa won + `T2177_WOOD_AHEAD=1`
//   집: 날 200 까지 집에 든 나무 누계(k house) · 날 365 마을 주거 합(sbc diag365 housing) — 날 200 집 수 칸은 관찰기에 없어 이 둘로 갈음.
'use strict';
const fs = require('fs'), path = require('path');
const A0 = process.argv[2] || '/home/user/t2191', B0 = process.argv[3] || '/home/user/t2203';
const dirOf = (arm, s) => (arm === 'nw' || arm === 'z') ? B0 : A0;
const W0 = 275, W1 = 364;
const ld = (p) => { try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch (e) { return null; } };
const ix = (X) => { const o = {}; X.cols.forEach((c, i) => (o[c] = i)); return o; };
const dk = (X) => Object.keys(X.days).filter((k) => /^\d+$/.test(k)).map(Number).sort((a, b) => a - b);
const f0 = (x) => (x == null || !isFinite(x)) ? '—' : Math.round(x).toLocaleString('en-US');
const pc = (x) => (x == null || !isFinite(x)) ? '—' : (Math.round(x * 1000) / 10) + ' %';
function stat(arm0, s) {
  let arm = arm0; if (arm0 === 'off' && fs.existsSync(`${B0}/sbc-z-${s}.json`)) arm = 'z'; const A = dirOf(arm, s);
  const k = ld(`${A}/k-${arm}-${s}.json`), d = ld(`${A}/d-${arm}-${s}.json`), w = ld(`${A}/w-${arm}-${s}.json`), sbc = ld(`${A}/sbc-${arm}-${s}.json`), fd = ld(`${A}/fd-${arm}-${s}.json`);
  if (!sbc) return (arm === 'off' && FOUR[s]) ? { pop: FOUR[s], fd: 0, empty: 0, four: true } : null; const o = { pop: sbc.eight.pop, empty: sbc.empty, fd: fd ? fd.fdDeadTot : null };
  if (sbc.diag365) o.h365 = sbc.diag365.reduce((a, v) => a + (v.housing || 0), 0);
  if (d) { const I = ix(d), r = d.days[Math.max(...dk(d))]; let f = 0, nat = 0, dead = 0, war = 0; for (const v in r) { if (v[0] === '_') continue; f += r[v][I.fd]; nat += r[v][I.nat]; dead += r[v][I.dead]; war += r[v][I.war]; } o.dead = dead; o.popD = dead - f - nat; o.war = war; }
  if (k) { const I = ix(k); let low = 0, lj = 0, fa = 0, h200 = 0, resid = 0, prev = null; const want = {}, d1 = {}, dec1 = [];
    for (const dd of dk(k)) { const row = k.days[dd]; for (const v in row) { if (v[0] === '_') continue; const q = row[v], p = prev && prev[v];
      if (dd >= W0 && dd <= W1) { if (q[I.fuelCov] < 1) low++; want[v] = (want[v] || 0) + q[I.want]; }
      if (dd === W0 - 1) d1[v] = q[I.wood]; if (dd === 300) { lj += q[I.lj]; fa += q[I.farmer]; } if (dd <= 200) h200 += q[I.house];
      if (p) { const imp = Math.max(0, q[I.impCum] - p[I.impCum]); resid += (q[I.wood] - p[I.wood]) - (q[I.prod] * 0.97 - q[I.cons] - q[I.dec] + imp); } }
      prev = row; }
    for (const v in want) if (want[v] > 0 && d1[v] != null) dec1.push(d1[v] / want[v]); dec1.sort((a, b) => a - b);
    Object.assign(o, { low, lj, fa, h200, gone: -resid, d1: dec1.length ? dec1[Math.floor(dec1.length / 2)] : null, d1n: dec1.filter((x) => x < 0.1).length }); }
  if (w) { const I = ix(w); let g5 = 0, g10 = 0; for (const dd of dk(w)) { const row = w.days[dd]; for (const v in row) { if (v[0] === '_') continue; const q = row[v]; if (q[I.N] > 0) { const f = q[I.food] / q[I.N]; if (f < 5) g5++; if (f < 10) g10++; } } } o.g5 = g5; o.g10 = g10; }
  return o;
}
// 끔 대조가 없는 시드 = 넷 켬 정본 `계측/서버기준선_2026-12-12_four.json`(S2 가지 · 사람 · 굶어 0 · 빈 0 만 · 1020 · 7 은 이 판틀 끔 팔과 같음 확인)
const FOUR = { 1020: 7352, 7: 7179, 42: 7485 };
const NAME = { nw: '당김만 끔(T2203)',  off: '끔', on: '평년값 켬', woff: '자급 나무 끔', won: '평년값 켬 + 자급 나무 끔', pon: '평년값 켬 + 당김만 끔(덧)', wa: '평년값 켬 + 자급 나무 끔 + 미리 쌓기(덧)' };
const arms = ['off', 'woff', 'nw'];
console.log('| 시드 | 팔 | 사람 | 끔 대비 | 평년값 켬 대비 | 굶어 죽음 | 빈 | 모든 죽음 | 인구식 죽음 | 싸움 | 겨울 화덕 1 밑 마을-날 | 12월 첫날 곳간 ÷ 겨울 바람(가운데 · 10 % 밑) | 날 200 까지 집에 든 나무 | 날 365 주거 | 곳간 5날 밑 · 10날 밑 마을-날 | 나무꾼 · 농부(날 300) | 곳간 셈 밖 나무 |');
console.log('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
const R = {};
for (const s of ['1020', '7', '42']) { R[s] = {}; for (const a of arms) R[s][a] = stat(a, s);
  for (const a of arms) { const o = R[s][a]; if (!o) continue; const off = R[s].off, on = R[s].on;
    console.log(`| ${s} | ${NAME[a]} | ${f0(o.pop)} | ${off ? pc(o.pop / off.pop - 1) : '—'} | ${on && /on|wa/.test(a) && a !== 'on' ? pc(o.pop / on.pop - 1) : ''} | ${f0(o.fd)} | ${o.empty} | ${f0(o.dead)} | ${f0(o.popD)} | ${f0(o.war)} | ${f0(o.low)} | ${pc(o.d1)} · ${o.d1n ?? "—"} | ${f0(o.h200)} | ${f0(o.h365)} | ${f0(o.g5)} · ${f0(o.g10)} | ${f0(o.lj)} · ${f0(o.fa)} | ${f0(o.gone)} |`); } }

console.log('\n### 당김만 끔 ↔ T1725 (사람 · PM 규칙)');
for (const s in R) { const { off, woff, nw } = R[s]; if (nw && woff) console.log(`- ${s}: 끔 ${f0(off && off.pop)} · T1725 ${f0(woff.pop)} · 당김만 끔 ${f0(nw.pop)} → ${nw.pop >= woff.pop ? '당김만 끔 ≥ T1725' : '당김만 끔 < T1725'} · 굶어 ${nw.fd} · 빈 ${nw.empty}`); }
// 덧: 싸움 죽음 — 존 로그 ⚔️ 줄(날마다 그날 누계 꼴인지 첫 줄로 확인) + war-hook(전사 · 사냥꾼)
console.log('\n### 덧: 싸움 죽음이 느는 까닭');
console.log('| 시드 | 팔 | 싸움 죽음(d-hook) | 선포(누계) | 전투(누계) | 사상(누계) | 전투당 사상 | 전사(날 300) | 사람(날 300) | 전사 ÷ 사람 |');
console.log('|---|---|---|---|---|---|---|---|---|---|');
for (const s of ['1020', '7', '42']) for (const a of ['off', 'woff', 'nw']) { const arm = a === 'off' ? 'z0' : a === 'woff' ? 'wn' : a; const t = (() => { try { return fs.readFileSync(`${B0}/war-${arm}-${s}.txt`, 'utf8'); } catch (e) { return null; } })(); const q = ld(`${B0}/q-${arm}-${s}.json`) || (arm === 'z0' ? ld(`${B0}/q-z0b-${s}.json`) : null); if (!t && !q) continue;
  let dec = 0, bat = 0, cas = 0; const seen = new Set();
  for (const l of (t || '').split('\n')) { const m = /전쟁 day (\d+): 선포 (\d+)\S* 전투 (\d+)\S* 사상 (\d+)/.exec(l); if (!m) continue; dec = +m[2]; bat = +m[3]; cas = +m[4]; }   // 존 로그 줄은 누계 — 마지막 줄
  const r = q && q.days[300]; const qd = q && q.days[Math.max(...Object.keys(q.days).filter((k) => /^\d+$/.test(k)).map(Number))]; if (qd && qd[4] != null) { dec = qd[4]; bat = qd[5]; cas = qd[6]; } const o = R[s][a] || {};
  console.log(`| ${s} | ${NAME[a]} | ${f0(o.war)} | ${f0(dec)} | ${f0(bat)} | ${f0(cas)} | ${bat ? (cas / bat).toFixed(1) : '—'} | ${r ? f0(r[1]) : '—'} | ${r ? f0(r[0]) : '—'} | ${r ? pc(r[1] / r[0]) : '—'} |`); }
