// T1896 표: node table.js <trip.jsonl> <top.jsonl(T1699 다섯 마을 날 줄)> <PAN>  → <PAN>/원정표.tsv · 표.md · 표.json
'use strict';
const fs = require('fs'), path = require('path');
const [TRIP, TOPJ, PAN] = process.argv.slice(2);
const FIVE = ['광산1', '임업5', '농촌14', '광산3', '농촌6'];
const r1 = (x) => Math.round((+x || 0) * 10) / 10, r0 = (x) => Math.round(+x || 0);
const T = new Map(); const ARR_TO = [];
for (const ln of fs.readFileSync(TRIP, 'utf8').split('\n')) {
  if (!ln) continue; const o = JSON.parse(ln);
  let t = T.get(o.id); if (!t) T.set(o.id, t = { id: o.id, home: [], rer: [], kill: null, bail: null, arr: null, dep: null });
  if (o.e === 'dep') t.dep = o; else if (o.e === 'arr') { t.arr = o; ARR_TO.push(o); } else if (o.e === 'bail') t.bail = o; else if (o.e === 'rer') t.rer.push(o); else if (o.e === 'home') t.home.push(o); else if (o.e === 'kill') t.kill = o;
}
const top = new Map(); // name|d → {pop, fe, fd}
if (TOPJ && fs.existsSync(TOPJ)) for (const ln of fs.readFileSync(TOPJ, 'utf8').split('\n')) { if (!ln) continue; const o = JSON.parse(ln); top.set(o.name + '|' + o.d, o); }
const LASTD = Math.max(...[...T.values()].map((t) => Math.max(t.dep ? t.dep.d : 0, ...t.home.map((h) => h.d || 0))));
function trip(t) {
  const d = t.dep; const g = [d.g].concat(d.g2 ? [d.g2] : []);
  const outFE = g.reduce((s, x) => s + x[2], 0);
  const outFood = g.filter((x) => x[2] > 0), outOther = g.filter((x) => !(x[2] > 0));
  let backFE = 0; const backFood = {}, backOther = {}; let bounced = 0, retD = null;
  for (const h of t.home) { retD = Math.max(retD || 0, h.d || 0); if (h.ab) bounced = 1; if (h.fe > 0) { backFE += h.fe; backFood[h.res] = (backFood[h.res] || 0) + h.net; } else backOther[h.res] = (backOther[h.res] || 0) + h.net; }
  const lostOut = t.arr ? (t.dep.g[1] - t.arr.dg) : (t.bail ? t.dep.g[1] - t.bail.dg : 0);
  let kind;
  if (t.kill || (!t.home.length && t.dep.ra <= LASTD)) kind = 'ㄹ길에서잃음';
  else if (!t.home.length) kind = 'ㅁ길위(판끝)';
  else if (t.bail || bounced) kind = 'ㄹ되돌아옴';
  else if (!(backFE > 0)) kind = 'ㄷ먹을것아닌것만';
  else if (backFE - outFE > 0) kind = 'ㄱ순양수';
  else kind = 'ㄴ순음수';
  const fc = (d.fc || []).find((x) => x[0] === d.g[0]);
  return { id: t.id, d: d.d, from: d.from, to: (t.arr || t.bail || d).to, N: d.N, fePer: d.feB / Math.max(1, d.N), feB: d.feB, outFE, outFood, outOther, backFE, backFood, backOther, net: backFE - outFE, retD, kind, rule: fc ? fc[4] : '-', room: fc ? (d.feB - d.N) / fc[3] : null, cr: d.cr, bf: d.bf, ema: d.ema, ret: d.ret, rer: t.rer.length, lostOut, td: d.td, feAPer: d.feA / Math.max(1, d.N), endD: t.home.length ? retD : (t.kill ? t.kill.d : (t.dep.ra <= LASTD ? t.dep.ra : null)) };
}
const all = [...T.values()].filter((t) => t.dep).map(trip);
const food = all.filter((x) => x.outFE > 0);
const fmtI = (o) => Object.entries(o).filter(([, v]) => v > 0.05).map(([k, v]) => k + ' ' + r1(v)).join(' · ') || '—';
const fmtG = (a) => a.map((x) => x[0] + ' ' + r1(x[1]) + (x[2] > 0 ? ' (' + r1(x[2]) + ' FE)' : '')).join(' · ') || '—';
// ── 원정 표(다섯 · 날 60 ~ 119 · 먹을 것 실은 원정 + 안 실은 원정도 줄로) ──
const five = all.filter((x) => FIVE.includes(x.from) && x.d >= 60 && x.d <= 119).sort((p, q) => p.d - q.d || FIVE.indexOf(p.from) - FIVE.indexOf(q.from) || p.id - q.id);
const H = ['id', '떠난날', '마을', '사람', '곳간FE', '사람당FE(날치)', '실은먹을것', '실은다른것', '닿은마을', '받아온먹을것FE', '받아온먹을것', '받아온다른것', '순FE', '돌아온날', '갈래', '후보갈래', '내보낼몫(곳간기준)', '위기', '식량목적지', '다시길'];
const tsv = [H.join('\t')].concat(five.map((x) => [x.id, x.d, x.from, x.N, r1(x.feB), r1(x.fePer), fmtG(x.outFood), fmtG(x.outOther), x.to, r1(x.backFE), fmtI(x.backFood), fmtI(x.backOther), r1(x.net), x.retD, x.kind, x.rule, x.room == null ? '-' : r1(x.room), x.cr, x.bf, x.rer].join('\t')));
fs.writeFileSync(path.join(PAN, '원정표.tsv'), tsv.join('\n') + '\n');
// ── 몫 표 ──
const K = ['ㄱ순양수', 'ㄴ순음수', 'ㄷ먹을것아닌것만', 'ㄹ되돌아옴', 'ㄹ길에서잃음', 'ㅁ길위(판끝)'];
function share(rows) { const o = {}; for (const k of K) o[k] = { n: 0, out: 0, back: 0, net: 0 }; for (const x of rows) { const s = o[x.kind]; s.n++; s.out += x.outFE; s.back += x.backFE; s.net += x.net; } const tot = { n: rows.length, out: rows.reduce((s, x) => s + x.outFE, 0), back: rows.reduce((s, x) => s + x.backFE, 0) }; tot.net = tot.back - tot.out; return { o, tot }; }
const f6079 = food.filter((x) => FIVE.includes(x.from) && x.d >= 60 && x.d <= 79);
const f60119 = food.filter((x) => FIVE.includes(x.from) && x.d >= 60 && x.d <= 119);
// 되사 가는 짐(다섯이 B — 남의 캐러밴이 다섯 곳간에서 사 간 먹을 것)
const rb = (d0, d1) => ARR_TO.filter((a) => FIVE.includes(a.to) && a.d >= d0 && a.d <= d1 && a.r && a.r[2] > 0);
const rb6079 = rb(60, 79), rb60119 = rb(60, 119);
// 날 85 ~ 120 길 위(먹을 것 FE · 실은 짐 — 떠난 날 ≤ d < 돌아온 날)
const onRoad = {}; for (let d = 85; d <= 120; d++) onRoad[d] = 0;
for (const x of food.filter((x) => FIVE.includes(x.from))) { const end = x.endD == null ? 1e9 : x.endD; for (let d = Math.max(85, x.d); d <= Math.min(120, end - 1); d++) onRoad[d] += x.outFE; }
const of6079 = f6079.filter((x) => (x.endD == null ? 1e9 : x.endD) > 85).reduce((s, x) => s + x.outFE, 0);
// 마을별 · 창별
const byV = {}; for (const v of FIVE) { byV[v] = {}; for (const [a, b] of [[60, 69], [70, 79], [80, 89], [90, 99], [100, 109], [110, 119]]) { const rs = food.filter((x) => x.from === v && x.d >= a && x.d <= b); const nf = all.filter((x) => x.from === v && x.d >= a && x.d <= b && !(x.outFE > 0)).length; byV[v][a] = { n: rs.length, nNF: nf, out: rs.reduce((s, x) => s + x.outFE, 0), back: rs.reduce((s, x) => s + x.backFE, 0), fePer: rs.length ? rs.reduce((s, x) => s + x.fePer, 0) / rs.length : null, rb: rb(a, b).filter((q) => q.to === v).reduce((s, q) => s + q.r[2], 0) }; } }
// 후보 갈래 · 사람당 FE 칸(다섯 · 60 ~ 119 · 먹을 것 실은 원정)
const bins = [[-1e9, 1], [1, 3], [3, 10], [10, 30], [30, 1e9]];
const binOf = (p) => bins.findIndex(([a, b]) => p >= a && p < b);
const ruleT = {}; for (const x of f60119) { const k = x.rule + '|' + binOf(x.fePer); const s = ruleT[k] || (ruleT[k] = { n: 0, out: 0, net: 0 }); s.n++; s.out += x.outFE; s.net += x.net; }
// 덧붙임 — 세계 51마을 · 0 ~ 130 · 사람당 FE < 1 인 날 먹을 것 싣고 떠난 원정
const wAll = share(food);
const wLow = share(food.filter((x) => x.fePer < 1));
const wLow3 = share(food.filter((x) => x.fePer < 3));
const wCr = share(food.filter((x) => x.cr));
const wFloor = share(food.filter((x) => x.feAPer < 1.02));
const vills = new Set(all.map((x) => x.from));
const J = { LASTD, nTrips: all.length, nFood: food.length, villages: vills.size, s6079: share(f6079), s60119: share(f60119), rb6079: { n: rb6079.length, fe: rb6079.reduce((s, a) => s + a.r[2], 0), rows: rb6079.map((a) => [a.d, a.from, a.to, a.r[0], r1(a.r[1]), r1(a.r[2])]) }, rb60119: { n: rb60119.length, fe: rb60119.reduce((s, a) => s + a.r[2], 0) }, onRoad, of6079, byV, ruleT, wAll, wLow, wLow3, wCr, wFloor, minFePer5: Math.min(...f60119.map((x) => x.fePer)) };
fs.writeFileSync(path.join(PAN, '표.json'), JSON.stringify(J, null, 1));
// 표.md
const L = [];
const sh = (S, title) => { L.push('| ' + title + ' | 원정 | 나간 FE | 받아 온 FE | 순 FE |', '|---|--:|--:|--:|--:|'); for (const k of K) { const s = S.o[k]; if (!s.n) continue; L.push(`| ${k} | ${s.n} | ${r1(s.out)} | ${r1(s.back)} | ${r1(s.net)} |`); } L.push(`| 합 | ${S.tot.n} | ${r1(S.tot.out)} | ${r1(S.tot.back)} | ${r1(S.tot.net)} |`, ''); };
L.push('# T1896 표 (자동)', '', `원정 ${all.length} (먹을 것 실음 ${food.length}) · 마을 ${vills.size} · 마지막 날 ${LASTD}`, '');
L.push('## 몫 — 다섯 · 날 60 ~ 79 떠남'); sh(J.s6079, '갈래');
L.push(`되사 가는 짐(남의 캐러밴이 다섯 곳간에서 사 감 · 60 ~ 79): ${rb6079.length} 번 · ${r1(J.rb6079.fe)} FE`, '');
L.push('## 몫 — 다섯 · 날 60 ~ 119 떠남'); sh(J.s60119, '갈래');
L.push(`되사 가는 짐 60 ~ 119: ${rb60119.length} 번 · ${r1(J.rb60119.fe)} FE`, '', `60 ~ 79 에 떠나 날 85 에 아직 길 위: ${r1(of6079)} FE`, '');
L.push('날 85 ~ 120 다섯 마을 먹을 것 짐 길 위(FE): ' + Object.entries(onRoad).filter(([, v]) => v > 0).map(([d, v]) => d + ':' + r1(v)).join(' ') || '0', '');
L.push('## 마을 × 창(먹을 것 실은 원정 수 / 안 실은 / 나간 FE / 받아 온 FE / 그 원정 떠날 때 사람당 FE 평균 / 되사 가는 짐 FE)', '| 마을 | ' + Object.keys(byV[FIVE[0]]).map((a) => a + '~' + (+a + 9)).join(' | ') + ' |', '|---|' + '---|'.repeat(6));
for (const v of FIVE) L.push('| ' + v + ' | ' + Object.values(byV[v]).map((s) => `${s.n}/${s.nNF}/${r0(s.out)}/${r0(s.back)}/${s.fePer == null ? '-' : r1(s.fePer)}/${r0(s.rb)}`).join(' | ') + ' |');
L.push('', '## 후보 갈래 × 사람당 FE(다섯 · 60 ~ 119 · 먹을 것 실은 원정)', '| 갈래 | 칸 | 원정 | 나간 FE | 순 FE |', '|---|---|--:|--:|--:|');
for (const [k, s] of Object.entries(ruleT).sort()) { const [r, b] = k.split('|'); L.push(`| ${r} | ${bins[b][0] < -1e8 ? '<' + bins[b][1] : bins[b][1] > 1e8 ? '≥' + bins[b][0] : bins[b][0] + '~' + bins[b][1]} | ${s.n} | ${r1(s.out)} | ${r1(s.net)} |`); }
L.push('', '## 덧붙임 — 세계 · 0 ~ ' + LASTD + ' · 먹을 것 실은 원정 전부'); sh(wAll, '갈래');
L.push('### 사람당 FE < 1 인 날 떠남'); sh(wLow, '갈래');
L.push('### 사람당 FE < 3 인 날 떠남'); sh(wLow3, '갈래');
L.push('### 위기 깃발(surplusEMA.food < 0) 켜진 날 떠남'); sh(wCr, '갈래');
L.push('### 싣고 나니 곳간이 하루치(사람당 FE ≤ 1.02)'); sh(wFloor, '갈래');
fs.writeFileSync(path.join(PAN, '표.md'), L.join('\n') + '\n');
console.log(L.join('\n'));
