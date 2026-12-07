#!/usr/bin/env node
// (@regress 없음 — 표 셈 · 판정 0 · 제품 무접촉)
// === scripts/t1832-table.js — T1832 표 가(날 201 ~ 260 원정 고름) · 나(어촌14 · 임업5 · 광산5 사람 줄 · 광산5 들여옴) ===
// 쓰임: node scripts/t1832-table.js <out 폴더> 바탕=<판 폴더> 팔2=<판 폴더>   (T1829 판: path22 · probe · food70 · leave74)
//   먹을 것 남는 마을-날 = 'c' 줄의 먹을 것 surplusEMA > 0 · 첫 화물 = 'd' 줄 품목 · 후보 값은 기록에 없다(못 잼)
//   사람 줄: 출생 = probe born · 떠남 = probe out(`_emigTot` 차) · 굶어 죽음 = probe fdel + fdd · 늙어 죽음 = leave74 nat 누계 차 · 들어옴 = leave74 arr(걸어 닿은 사람 · 떠난 마을)
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const OUTD = process.argv[2]; const ARGS = process.argv.slice(3).map((a) => a.split('='));
const R2 = (x) => (x == null || !isFinite(x)) ? null : Math.round(x * 100) / 100;
const med = (a) => { const b = a.filter((x) => x != null && isFinite(x)).sort((x, y) => x - y); return b.length ? b[Math.floor(b.length / 2)] : null; };
const L = (p) => JSON.parse(zlib.gunzipSync(fs.readFileSync(p)));
const FOODR = new Set(['food', 'fish', 'meat', 'cooked_food']);
const A = 201, B = 260;
const VIL = ['어촌14', '임업5', '광산5'];
const BLK = []; for (let d = 181; d <= 320; d += 20) BLK.push([d, d + 19]);

function one(dir) {
  const P = L(path.join(dir, 'path22.json.gz')), Q = L(path.join(dir, 'probe.json.gz')), F = L(path.join(dir, 'food70.json.gz')), V = L(path.join(dir, 'leave74.json.gz'));
  const sf = new Map(); for (const e of P.ev) if (e[0] === 'c') sf.set(e[2] + '|' + e[1], e[5]);
  // 가
  const ga = {}, byVil = new Map(); let nSurpDays = 0;
  for (const [k, x] of sf) { const d = +k.split('|')[1]; if (d >= A && d <= B && x > 0) nSurpDays++; }
  for (const e of P.ev) {
    if (e[0] !== 'd' || e[1] < A || e[1] > B) continue;
    const s = sf.get(e[3] + '|' + e[1]); if (!(s > 0)) continue;
    const r = FOODR.has(e[5]) ? '먹을 것' : e[5];
    const g = ga[r] || (ga[r] = { n: 0, q: 0, pr: [] }); g.n++; g.q += e[6]; g.pr.push(e[9]);
    const m = byVil.get(e[3]) || {}; m[r] = (m[r] || 0) + 1; byVil.set(e[3], m);
  }
  for (const r in ga) { ga[r].q = R2(ga[r].q); ga[r].pr = R2(med(ga[r].pr)); }
  // 나
  const ci = Object.fromEntries(Q.cols.map((c, i) => [c, i]));
  const pr = new Map(); for (const r of Q.rows) pr.set(Q.names[r[ci.v]] + '|' + r[ci.d], r);
  const fd = new Map(); for (const r of F.rows) fd.set(r.v + '|' + r.d, r);
  const lr = new Map(); for (const r of V.rows) lr.set(r.v + '|' + r.d, r);
  const nat = (v, d) => { const a = (V.nat || {})[v]; if (!a) return 0; let x = 0; for (const [dd, c] of a) { if (dd <= d) x = c; else break; } return x; };
  const ac = Object.fromEntries(V.arrCols.map((c, i) => [c, i]));
  const na = {};
  for (const v of VIL) na[v] = BLK.map(([a, b]) => {
    const o = { N: null, born: 0, inn: 0, out: 0, fd: 0, nat: nat(v, b) - nat(v, a - 1), src: {}, srcDays: [], srcC: [] };
    for (let d = a; d <= b; d++) { const r = pr.get(v + '|' + d); if (!r) continue; o.born += r[ci.born] || 0; o.out += r[ci.out] || 0; o.fd += (r[ci.fdel] || 0) + (r[ci.fdd] || 0); if (d === b) o.N = r[ci.pop2]; }
    for (const x of V.arr) {
      if (x[ac.to] !== v || x[ac.d] < a || x[ac.d] > b) continue; o.inn++; const f = x[ac.from]; o.src[f] = (o.src[f] || 0) + 1;
      const d0 = x[ac.d0], ff = fd.get(f + '|' + d0), ll = lr.get(f + '|' + d0);
      if (ff && ff.need > 0) o.srcDays.push(ff.F1 / ff.need); if (ll) o.srcC.push(ll.cN);
    }
    o.src = Object.entries(o.src).sort((p, q) => q[1] - p[1]).slice(0, 3).map(([k, n]) => k + ' ' + n).join(' · ');
    o.srcDays = R2(med(o.srcDays)); o.srcC = R2(med(o.srcC));
    return o;
  });
  // 광산5 들여옴
  const M5 = 'Gwang';
  const mine = BLK.map(([a, b]) => {
    const o = { imp: 0, own: 0, ownRes: {}, ownFoodHome: 0, vis: 0, visFood: 0 };
    for (let d = a; d <= b; d++) { const f = fd.get('광산5|' + d); if (f) o.imp += f.Imp || 0; }
    for (const e of P.ev) {
      if (e[1] < a || e[1] > b) continue;
      if (e[0] === 'd' && e[3] === '광산5') { o.own++; const r = FOODR.has(e[5]) ? '먹을 것' : e[5]; o.ownRes[r] = (o.ownRes[r] || 0) + 1; }
      else if (e[0] === 'h' && e[3] === '광산5' && FOODR.has(e[4])) o.ownFoodHome += e[5];
      else if (e[0] === 's' && e[4] === '광산5') { o.vis++; if (FOODR.has(e[5])) o.visFood += e[6]; }
    }
    o.imp = R2(o.imp); o.ownFoodHome = R2(o.ownFoodHome); o.visFood = R2(o.visFood);
    o.ownRes = Object.entries(o.ownRes).sort((p, q) => q[1] - p[1]).slice(0, 4).map(([k, n]) => k + ' ' + n).join(' · ');
    return o;
  });
  return { ga, byVil: Object.fromEntries(byVil), nSurpDays, na, mine };
}
const res = {}; for (const [t, d] of ARGS) res[t] = one(d);
const [T0, T1] = Object.keys(res);
const M = [`# T1832 표(시드 1020 · ${T0} ↔ ${T1} · T1829 판 둘의 기록)`, ''];
M.push(`## 가 — 날 ${A} ~ ${B} · 먹을 것 남는 마을이 낸 원정의 첫 화물`, '', `먹을 것 남는 마을-날: ${res[T0].nSurpDays} ↔ ${res[T1].nSurpDays}. 같은 마을-날의 먹을 것 후보 값: **못 잼**(기록에 후보 줄이 없다 · 뽑힌 품목만).`, '', `| 첫 화물 | 원정 ${T0} ↔ ${T1} | 실은 양 | 떠날 때 원정 값(이익) 가운데 |`, '|---|---|---|---|');
const ks = [...new Set([...Object.keys(res[T0].ga), ...Object.keys(res[T1].ga)])].sort((a, b) => ((res[T0].ga[b] || {}).n || 0) + ((res[T1].ga[b] || {}).n || 0) - ((res[T0].ga[a] || {}).n || 0) - ((res[T1].ga[a] || {}).n || 0));
const g = (t, r, k) => (res[t].ga[r] || {})[k] ?? 0;
for (const r of ks.slice(0, 14)) M.push(`| ${r} | ${g(T0, r, 'n')} ↔ ${g(T1, r, 'n')} | ${g(T0, r, 'q')} ↔ ${g(T1, r, 'q')} | ${g(T0, r, 'pr')} ↔ ${g(T1, r, 'pr')} |`);
const tot = (t) => Object.values(res[t].ga).reduce((s, x) => s + x.n, 0);
M.push(`| 합 | ${tot(T0)} ↔ ${tot(T1)} | | |`);
// 먹을 것 원정이 준 마을 위 다섯
const vs = [...new Set([...Object.keys(res[T0].byVil), ...Object.keys(res[T1].byVil)])].map((v) => [v, ((res[T0].byVil[v] || {})['먹을 것'] || 0) - ((res[T1].byVil[v] || {})['먹을 것'] || 0)]).sort((a, b) => b[1] - a[1]).slice(0, 5);
const fm = (o) => Object.entries(o || {}).sort((p, q) => q[1] - p[1]).slice(0, 4).map(([k, n]) => k + ' ' + n).join(' · ');
M.push('', `먹을 것 원정이 준 마을 위 다섯(남는 날 원정의 첫 화물 · ${T0} ↔ ${T1}):`, '', '| 마을 | 먹을 것 원정 준 수 | ' + T0 + ' | ' + T1 + ' |', '|---|---|---|---|');
for (const [v, dn] of vs) M.push(`| ${v} | ${dn} | ${fm(res[T0].byVil[v])} | ${fm(res[T1].byVil[v])} |`);
for (const v of VIL) {
  M.push('', `## 나 — ${v} 사람 줄(스무날 덩이 · ${T0} / ${T1})`, '', '| 날 | 사람(끝) | 출생 | 들어옴 | 떠남 | 굶어 죽음 · 늙어 죽음 | 들어온 사람의 떠난 마을 위 셋 | 떠난 마을 곳간 날 수 · 몫 c(떠난 날 · 가운데) |', '|---|---|---|---|---|---|---|---|');
  BLK.forEach(([a, b], i) => { const x = res[T0].na[v][i], y = res[T1].na[v][i]; M.push(`| ${a}–${b} | ${x.N} / ${y.N} | ${x.born} / ${y.born} | ${x.inn} / ${y.inn} | ${x.out} / ${y.out} | ${x.fd}·${x.nat} / ${y.fd}·${y.nat} | ${x.src || '—'} / ${y.src || '—'} | ${x.srcDays}·${x.srcC} / ${y.srcDays}·${y.srcC} |`); });
}
M.push('', `## 나 — 광산5 먹을 것 들여옴(스무날 덩이 · ${T0} / ${T1})`, '', '| 날 | 먹을 것 들여옴(food70 Imp) | 제 원정 수 | 제 원정이 싣고 나간 품목 위 넷 | 제 원정이 집에 들인 먹을 것 | 남이 와서 판 원정 · 그 먹을 것 |', '|---|---|---|---|---|---|');
BLK.forEach(([a, b], i) => { const x = res[T0].mine[i], y = res[T1].mine[i]; M.push(`| ${a}–${b} | ${x.imp} / ${y.imp} | ${x.own} / ${y.own} | ${x.ownRes} / ${y.ownRes} | ${x.ownFoodHome} / ${y.ownFoodHome} | ${x.vis}·${x.visFood} / ${y.vis}·${y.visFood} |`); });
fs.mkdirSync(OUTD, { recursive: true });
fs.writeFileSync(path.join(OUTD, 'tables.md'), M.join('\n') + '\n');
fs.writeFileSync(path.join(OUTD, 'tables.json'), JSON.stringify(res, null, 1));
console.log(M.join('\n'));
