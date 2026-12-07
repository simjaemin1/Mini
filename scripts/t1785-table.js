// (@regress 없음 — 표 스크립트 · 제품 무접촉 · T1785 할 일 3 ~ 5) Ⓑ 판 ↔ Bi0 판(같은 판틀 · 탐침 그대로)
// 쓰는 법: node scripts/t1785-table.js <Ⓑ 판 폴더> <Bi0 판 폴더> <Ⓑ t1770 표 폴더> <Bi0 t1770 표 폴더> <내보낼 폴더>
//   (앞에 `t1770-table.js` · `t1770-cuts.js` 를 두 판에 돌려 rows.json · cuts.json · births-after-empty.json 을 만든다)
//   떠난 사람이 간 곳의 곳간 날치 = 닿은 날(arr d) 받는 마을 떠남 줄의 F ÷ N(가운데)
//   여섯 마을: 몫(c(N)) < 1 첫날 · 그날 곳간 날치(F ÷ N) · 겨울(날 275 ~) 떠남 · 굶어 죽음(식 + 빚) · 날 400 사람
//   들여옴으로 사는 마을: Ⓑ 판에서 들여온 먹을 것(farm78 `foodImported` 누계 끝 − 처음) ÷ 먹은 양(food70 끼니 앞 − 뒤 합) 위 다섯
'use strict';
const fs = require('fs'), zlib = require('zlib'), path = require('path');
const [DB, DI, TB, TI, OUTD] = process.argv.slice(2);
const gz = (d, f) => JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(d, f))));
const js = (d, f) => JSON.parse(fs.readFileSync(path.join(d, f), 'utf8'));
const R2 = (x) => x == null || !isFinite(x) ? null : Math.round(x * 100) / 100;
const med = (a) => { const s = a.filter((x) => x != null && isFinite(x)).sort((x, y) => x - y); return s.length ? s[s.length >> 1] : null; };
function load(D, T) {
  const P = gz(D, 'probe.json.gz'), ci = Object.fromEntries(P.cols.map((c, i) => [c, i]));
  const pr = new Map(); const V = {};
  for (const r of P.rows) { const v = P.names[r[ci.v]], d = r[ci.d]; pr.set(v + '|' + d, r); (V[v] || (V[v] = { out: 0, win: 0, st: 0, pop: 0 })); V[v].out += r[ci.out] || 0; if (d >= 275) V[v].win += r[ci.out] || 0; V[v].st += (r[ci.fdel] || 0) + (r[ci.fdd] || 0); if (d === 400) V[v].pop = r[ci.pop2]; }
  const lvj = gz(D, 'leave74.json.gz'); const lv = new Map(); for (const r of lvj.rows) lv.set(r.v + '|' + r.d, r);
  const arr = gz(D, 'arr.json.gz');
  const destD = arr.rows.map((a) => { const l = lv.get(a[2] + '|' + a[0]); return l ? l.F / Math.max(1, l.N) : null; });
  const cN1 = {}; for (const r of lvj.rows) if (r.cN != null && r.cN < 1) cN1[r.v] = (cN1[r.v] || 0) + 1;
  return { P, ci, pr, V, lv, destD, cN1, rows: js(T, 'rows.json'), cuts: js(T, 'cuts.json'), bae: js(T, 'births-after-empty.json') };
}
const B = load(DB, TB), I = load(DI, TI);
const L = [], out = {};
L.push('# T1785 표 — Ⓑ ↔ Bi0(Ⓑ − 들여옴 EMA 항 · 시드 1020 · 400날)', '');
// 곳간 0 → 몫 꺾임 · 흐름 꺾임 → 몫 꺾임(여섯 마을 가운데) · 곳간 0 뒤 출생 · 간 곳 곳간 날치
const cutMed = (X, k) => med(Object.values(X.cuts).map((c) => c[k]));
for (const [t, X] of [['Ⓑ', B], ['Bi0', I]]) out[t] = { lag0: cutMed(X, 'lag0'), lagIn: cutMed(X, 'lagIn'), bae: [X.bae.b, X.bae.bg, X.bae.bd], dest: R2(med(X.destD)), arrN: X.destD.length };
L.push('| 판 | 곳간 0 → 몫 꺾임(여섯 마을 가운데) | 실제 흐름 꺾임 → 몫 꺾임 | 곳간 0 뒤 출생(못 먹은 날 / 빚 진 사람 있는 날) | 떠난 사람이 간 곳의 곳간 날치(가운데 · 닿음 수) |', '|---|---|---|---|---|');
for (const t of ['Ⓑ', 'Bi0']) { const o = out[t]; L.push(`| ${t} | ${o.lag0} | ${o.lagIn} | ${o.bae[0]} (${o.bae[1]} / ${o.bae[2]}) | ${o.dest} (${o.arrN}) |`); }
// 여섯 마을
const SIX = ['광산5', '농촌11', '농촌17', '어촌8', '광산6', '농촌10'];
L.push('', '## 여섯 마을(Ⓑ ↔ Bi0)', '', '| 마을 | 몫 < 1 첫날 | 그날 곳간 날치 | 곳간 0 첫날 | 곳간 0 → 몫 꺾임 | 겨울 떠남 | 굶어 죽음 | 날 400 사람 |', '|---|---|---|---|---|---|---|---|');
out.six = {};
for (const v of SIX) {
  const f = (X) => { const c = X.cuts[v] || {}; const l = c.dc != null ? X.lv.get(v + '|' + c.dc) : null; return { dc: c.dc, fd: l ? R2(l.F / Math.max(1, l.N)) : null, d0: c.d0, lag0: c.lag0, win: X.V[v].win, st: X.V[v].st, pop: X.V[v].pop }; };
  const b = f(B), i = f(I); out.six[v] = { B: b, I: i };
  L.push(`| ${v} | ${b.dc} ↔ ${i.dc} | ${b.fd} ↔ ${i.fd} | ${b.d0} ↔ ${i.d0} | ${b.lag0} ↔ ${i.lag0} | ${b.win} ↔ ${i.win} | ${b.st} ↔ ${i.st} | ${b.pop} ↔ ${i.pop} |`);
}
// 농촌11 330 ~ 362
L.push('', '## 농촌11 날 330 ~ 362(Ⓑ ↔ Bi0)', '', '| 날 | 사람 | 곳간÷H÷N | 흐름EMA÷N | 들여옴÷N(몫이 읽은 값 · Bi0 = 0) | 몫 c(N) | 빚 진 사람 · 빚 합 | 못 먹은 몫 | 떠남 | 출생 | 굶어 죽음 |', '|---|---|---|---|---|---|---|---|---|---|---|');
const r11 = (X) => new Map((X.rows.vil['농촌11'] || { rows: [] }).rows.map((r) => [r.d, r]));
const b11 = r11(B), i11 = r11(I); out.n11 = [];
for (let d = 330; d <= 362; d++) { const b = b11.get(d) || {}, i = i11.get(d) || {}; out.n11.push({ d, b, i }); if ((d - 330) % 2 && d !== 362) continue; L.push(`| ${d} | ${b.N} ↔ ${i.N} | ${b.FH} ↔ ${i.FH} | ${b.Pema} ↔ ${i.Pema} | ${b.Imp} ↔ ${i.Imp} | ${b.c} ↔ ${i.c} | ${b.dn} · ${b.ds} ↔ ${i.dn} · ${i.ds} | ${R2(b.gap)} ↔ ${R2(i.gap)} | ${b.out} ↔ ${i.out} | ${b.born} ↔ ${i.born} | ${b.starve} ↔ ${i.starve} |`); }
// 들여옴으로 사는 마을 위 다섯(Ⓑ)
const fm = new Map(), first = {}, last = {};
for (const r of gz(DB, 'farm78.json.gz').rows) { if (!(r.v in first) || r.d < first[r.v].d) first[r.v] = r; if (!(r.v in last) || r.d > last[r.v].d) last[r.v] = r; }
const eat = {}; for (const r of gz(DB, 'food70.json.gz').rows) if (r.Fb != null && r.Fc != null) eat[r.v] = (eat[r.v] || 0) + Math.max(0, r.Fb - r.Fc);
const dep = Object.keys(last).map((v) => ({ v, imp: (last[v].I1 || 0) - (first[v].I0 || 0), eat: eat[v] || 0 })).map((o) => ({ ...o, ratio: o.eat > 0 ? o.imp / o.eat : 0 })).sort((a, b) => b.ratio - a.ratio).slice(0, 5);
L.push('', '## 들여옴 ÷ 먹은 것 위 다섯 마을(Ⓑ 판 순 · Ⓑ ↔ Bi0)', '', '| 마을 | 들여옴 ÷ 먹은 것(Ⓑ) | 떠남 | 날 400 사람 | Bi0 ÷ Ⓑ 사람 | 몫 < 1 이던 날 |', '|---|---|---|---|---|---|');
out.dep = [];
for (const o of dep) { const b = B.V[o.v], i = I.V[o.v]; const x = { v: o.v, ratio: R2(o.ratio), outB: b.out, outI: i.out, popB: b.pop, popI: i.pop, pct: b.pop ? R2(100 * i.pop / b.pop) : null, cB: B.cN1[o.v] || 0, cI: I.cN1[o.v] || 0 }; out.dep.push(x); L.push(`| ${x.v} | ${x.ratio} | ${x.outB} ↔ ${x.outI} | ${x.popB} ↔ ${x.popI} | ${x.pct} % | ${x.cB} ↔ ${x.cI} |`); }
const sp = out.dep.reduce((s, x) => s + x.popB, 0), si = out.dep.reduce((s, x) => s + x.popI, 0); out.depPct = R2(100 * si / sp);
L.push('', `다섯 마을 날 400 사람 합 ${sp} ↔ ${si}(${out.depPct} %) · 가장 낮은 마을 ${R2(Math.min(...out.dep.map((x) => x.pct)))} %`);
fs.mkdirSync(OUTD, { recursive: true });
fs.writeFileSync(path.join(OUTD, 'bi0.md'), L.join('\n') + '\n');
fs.writeFileSync(path.join(OUTD, 'bi0.json'), JSON.stringify(out, null, 1));
console.log(L.join('\n'));
