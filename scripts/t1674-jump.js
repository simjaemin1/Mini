// (@regress 없음 — 표 스크립트 · 제품 무접촉 · T1674 할 일 1 · 2 · 4) 켬 판(가) 의 떠남 셈 속 칸(t1674-leave 탐침)으로 큰 날 · 흉년 몫 아닌 떠남 · 짐 넣은 넘침을 가른다
// 쓰는 법: node scripts/t1674-jump.js <판 폴더(probe · leave74 · stat)> <내보낼 JSON> <제품 나무(economy-sim 을 읽을 곳)>
//   큰 날 = 그날 떠남 > N/10(t1652-after 와 같은 자) · 흉년 몫 = (곳간/H + 거둠 + 들여옴) / (N × 하루치) < 1(t1652-after 그대로)
//   전날 → 그날 첫 사람 득(k = 0) g = max_받는 곳 MB(H · 들은 몫 · 걸음 날 · 짐) − MC(H · 집 몫 c(N)) 를 가른다:
//     전날 줄의 칸을 하나씩 그날 값으로 바꿔 끼워(나머지는 전날 값) 득이 얼마나 오르나 — H(집 · 받는 곳 둘 다) · 곳간 F(+짐) · 거둠 P(+들여옴 · 식량 일자리) · 침상 · 사람 N · 받는 곳 소식(후보 줄 통째)
//     까닭 줄 = 가장 크게 올린 칸(F 가 하루에 15 % 넘게 줄면 "곳간 꺼짐") · 따로 "차례 n 식" 칸 = 첫 득 · 가운데 · q 번째 사람 득 · 사람당 준 득 · 고른 받는 곳 수
//   흉년 몫 아닌 날의 떠남: 큰 날 꼬리(같은 마을 큰 날 뒤 5날 안) · 셈 탓(식의 집 몫 c(N) < 1 — 흉년 몫 자는 침상 · 거둠 n 을 안 본다) · 따로(나머지)
//   넘침: 떠날 때 짐 넣은 들은 몫(식과 같은 n · 남은 짐을 받는 곳 곳간에) ↔ 닿은 날 짐 넣은 몫
'use strict';
const fs = require('fs'), zlib = require('zlib'), path = require('path');
const [DIR, OUTF, TREE] = process.argv.slice(2);
const E = require(path.join(TREE, 'sim', 'economy-sim.js'));
const U = E.DAILY_FOOD_CONSUMPTION || 1, D = E.t1197DieDays();
const gz = (f) => JSON.parse(zlib.gunzipSync(fs.readFileSync(f)));
const P = gz(path.join(DIR, 'probe.json.gz')), ci = Object.fromEntries(P.cols.map((c, i) => [c, i]));
const L = gz(path.join(DIR, 'leave74.json.gz'));
const R3 = (x) => (x == null || !isFinite(x)) ? null : Math.round(x * 1000) / 1000;
// 탐침 줄(마을 · 날)
const pr = new Map(); for (const r of P.rows) { const o = {}; for (const c of P.cols) o[c] = r[ci[c]]; o.name = P.names[o.v]; pr.set(o.name + '|' + o.d, o); }
const lv = new Map(); for (const r of L.rows) lv.set(r.v + '|' + r.d, r);
const famineOf = (o) => { const N = o.N || 0, H = Math.max(1, o.nd || 1); return ((o.fe || 0) / H + Math.max(0, o.prod || 0) + Math.max(0, o.imp || 0)) / (N * U) < 1; };
const model = (x) => E.t1652Model({ N: x.N, H: x.H, F: x.F * U, P: x.P * U, Imp: x.Imp * U, cntF: x.cntF, capF: x.capF, beds: x.beds == null ? undefined : x.beds }, U);
function gOf(x, dd) {   // 첫 사람 득 = 받는 곳 가운데 가장 큰 MB(H · 들은 몫 · 걸음 날 · 짐) − 집 MC(H · 몫 c(N))
  const M = model(x), mc = E.t1641Fed(x.H, dd, D, M.c(M.N, 0));
  let mb = -Infinity, to = null;
  for (const c of x.cs || []) { const v = E.t1641MB(x.H, dd, D, c[1], x.pack, c[5], null, true); if (v > mb) { mb = v; to = c[0]; } }
  return { g: mb - mc, mb, mc, to };
}
function split(a, b) {   // a = 전날 줄 · b = 그날 줄(leave74) — 한 줄씩 그날 값으로 바꿔 끼운 첫 득의 차
  if (!a || !b || !a.cs || !b.cs) return null;
  const dd = b.gs && b.gs.length ? (b.gs[0][3] || 0) : 0;
  const ga = gOf(a, dd), gb = gOf(b, dd);
  const sw = (k) => { const x = Object.assign({}, a); for (const f of k) x[f] = b[f]; return R3(gOf(x, dd).g - ga.g); };
  const parts = { H: sw(['H']), F: sw(['F', 'pack']), P: sw(['P', 'Imp', 'cntF', 'capF']), beds: sw(['beds']), N: sw(['N']), news: sw(['cs']) };
  return { gA: R3(ga.g), gB: R3(gb.g), toA: ga.to, toB: gb.to, mcA: R3(ga.mc), mcB: R3(gb.mc), mbA: R3(ga.mb), mbB: R3(gb.mb), dG: R3(gb.g - ga.g), parts, gRec: b.gs && b.gs.length ? b.gs[0][0] : null };
}
const LAB = { H: 'H 계단', F: '곳간 줄', P: '거둠 줄', beds: '침상 줄', N: '사람 수', news: '받는 곳 소식' };
function why(a, b, s) {
  if (!s) return a ? '전날 셈 줄 없음' : '전날 줄 없음(후보 0)';
  const e = Object.entries(s.parts).filter(([, v]) => v != null).sort((x, y) => y[1] - x[1]);
  if (!e.length || !(e[0][1] > 0)) return '그 밖(한 줄로 안 갈림)';
  let lab = LAB[e[0][0]];
  if (e[0][0] === 'F' && b.F < a.F * 0.85) lab = '곳간 꺼짐';
  return lab;
}
const flat = (b) => {   // 차례 n 식 — 첫 득 · q 번째 득 · 사람당 득이 준 몫 · 고른 받는 곳 수
  if (!b || !b.gs || !b.gs.length) return null;
  const g = b.gs.map((x) => x[0]), q = Math.floor(b.q), last = g[Math.min(g.length - 1, Math.max(0, q - 1))];
  const dests = new Set(b.gs.slice(0, Math.max(1, q)).map((x) => x[2]));
  const mid = g[Math.min(g.length - 1, Math.floor(q / 2))];
  // 짐 줄: 떠나는 사람이 곳간에서 제 몫(짐 = F/N 까지)을 들고 나가 집 몫 c(N − k, k·짐)이 거의 안 오른다 — q 번째의 집 몫에 짐을 안 빼고 닿는 k(어림)
  const M = model(b), cq = M.c(M.N - q, q * b.pack); let k0 = q; for (let k = 0; k <= q; k++) if (M.c(M.N - k, 0) >= cq - 1e-9) { k0 = k; break; }
  const ck = (k) => R3(M.c(M.N - k, k * b.pack));
  return { foodShare: R3(b.cntF / b.N), cK: [ck(0), ck(Math.floor(q / 4)), ck(Math.floor(q / 2)), ck(q)], cNoPackK: [R3(M.c(M.N, 0)), R3(M.c(M.N - Math.floor(q / 4), 0)), R3(M.c(M.N - Math.floor(q / 2), 0)), R3(M.c(M.N - q, 0))], kNoPack: k0, g0: R3(g[0]), gMid: R3(mid), gLast: R3(last), perPerson: q > 1 ? R3((g[0] - last) / (q - 1)) : null, dests: dests.size, mc0: R3(b.gs[0][1]), mcLast: R3(b.gs[Math.min(b.gs.length - 1, Math.max(0, q - 1))][1]) };
};
const row = (name, d) => {
  const o = pr.get(name + '|' + d), b = lv.get(name + '|' + d), a = lv.get(name + '|' + (d - 1));
  if (!o) return null;
  const s = split(a, b);
  const nPos = b && b.cs ? b.cs.filter((c) => c[6] > 0).length : null;
  const best = b && b.cs ? b.cs.slice().sort((x, y) => y[6] - x[6])[0] : null;
  return { v: name, d, season: b && b.season, N: o.N, out: o.out || 0, born: o.born || 0, q: b ? b.q : null, H: b ? b.H : R3(o.nd), F: b ? b.F : R3(o.fe / U), P: b ? b.P : R3(o.prod), Imp: b ? b.Imp : R3(o.imp),
    beds: b ? b.beds : o.mapBeds, cN: b ? b.cN : null, cF: b ? b.cF : null, cB: b ? b.cB : null, inH: b && b.lead ? b.lead.inH : null, rotH: b && b.lead ? R3(b.lead.rho * b.F * U * b.H) : null, rotToday: b && b.lead ? b.lead.rot : null,
    nPos, best: best ? { to: best[0], t: best[1], heard: best[2], share: best[5], g: best[6] } : null, famine: famineOf(o), split: s, why: o.out > 0 ? why(a, b, s) : null, flat: flat(b) };
};
// 1) 큰 날
const big = [];
for (const o of pr.values()) if ((o.N || 0) > 1 && (o.out || 0) > o.N / 10) big.push(o);
big.sort((x, y) => x.d - y.d || x.name.localeCompare(y.name));
const bigRows = big.map((o) => row(o.name, o.d));
const tally = {}; for (const r of bigRows) { const t = tally[r.why] || (tally[r.why] = { n: 0, out: 0, days: [] }); t.n++; t.out += r.out; t.days.push(r.v + ' ' + r.d); }
// 어촌3 291 · 393 앞뒤 닷새
const win = {}; for (const d0 of [291, 393]) { win[d0] = []; for (let d = d0 - 5; d <= d0 + 5; d++) { const r = row('어촌3', d); if (r) win[d0].push(r); } }
// 2) 흉년 몫 아닌 날의 떠남
const bigSet = new Map(); for (const o of big) { if (!bigSet.has(o.name)) bigSet.set(o.name, []); bigSet.get(o.name).push(o.d); }
const nf = { tail: { n: 0, out: 0 }, calc: { n: 0, out: 0, beds: 0, food: 0 }, alone: { n: 0, out: 0 }, rows: [] };
for (const o of pr.values()) {
  if (!((o.out || 0) > 0) || famineOf(o)) continue;
  const b = lv.get(o.name + '|' + o.d);
  const bd = bigSet.get(o.name) || [];
  let k;
  if (bd.some((d) => o.d > d && o.d - d <= 5)) k = 'tail';
  else if (b && b.cN != null && b.cN < 1 - 1e-9) { k = 'calc'; if (b.cB < b.cF) nf.calc.beds += o.out; else nf.calc.food += o.out; }
  else k = 'alone';
  nf[k].n++; nf[k].out += o.out;
  nf.rows.push({ v: o.name, d: o.d, out: o.out, N: o.N, kind: k, cN: b && b.cN, cF: b && b.cF, cB: b && b.cB, H: b && b.H, nPos: b && b.cs ? b.cs.filter((c) => c[6] > 0).length : null, share: R3(((o.fe || 0) / Math.max(1, o.nd || 1) + Math.max(0, o.prod || 0) + Math.max(0, o.imp || 0)) / ((o.N || 1) * U)) });
}
// 4) 넘침 — 짐 넣은 들은 몫 · 짐 넣은 닿은 몫
const A = L.arr; const over = { arrived: A.length, over1: A.filter((x) => x[9]).length, over2: A.filter((x) => x[8]).length, both: A.filter((x) => x[8] && x[9]).length, only1: A.filter((x) => x[9] && !x[8]).length, only2: A.filter((x) => x[8] && !x[9]).length };
const stat = JSON.parse(fs.readFileSync(path.join(DIR, 'stat.json'), 'utf8'));
const worldOut = [...pr.values()].reduce((s, o) => s + (o.out || 0), 0);
const res = { worldOut, stat, D, tally, big: bigRows, win, nf: { tail: nf.tail, calc: nf.calc, alone: nf.alone, total: nf.tail.out + nf.calc.out + nf.alone.out }, nfRows: nf.rows, over };
fs.writeFileSync(OUTF, JSON.stringify(res, null, 1));
console.log(JSON.stringify({ worldOut, big: bigRows.length, bigOut: bigRows.reduce((s, r) => s + r.out, 0), tally: Object.fromEntries(Object.entries(tally).map(([k, v]) => [k, [v.n, v.out]])), nf: res.nf, over }));
// 마크다운 표
{
  const M = [], f = (x) => x == null ? '—' : x;
  M.push('## 1. 하루에 마을 1/10 넘게 떠난 마을-날 ' + bigRows.length + ' (떠남 ' + bigRows.reduce((s, r) => s + r.out, 0) + '명)', '',
    '| 까닭 줄(전날 → 그날 첫 득을 가장 크게 올린 칸) | 마을-날 | 명 | 마을-날 |', '|---|---|---|---|');
  for (const [k, v] of Object.entries(tally).sort((a, b) => b[1].out - a[1].out)) M.push(`| ${k} | ${v.n} | ${v.out} | ${v.days.join(' · ')} |`);
  M.push('', '| 마을 | 날 | 철 | N | 떠남 | q* | H(전날) | 곳간 F 사람-날(전날) | 오늘 거둠 P(전날) | 침상 | 집 몫 c(N) | 첫 득 전날 → 그날 | 칸 바꿔 끼운 득 차 H · F · P · 침상 · N · 소식 | 까닭 | 식량 일꾼 몫 | 집 몫 c(N−k, k·짐) k = 0 · q/4 · q/2 · q | 짐 안 빼면 닿는 k(어림) | 고른 받는 곳 수 |',
    '|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
  for (const r of bigRows) {
    const a = lv.get(r.v + '|' + (r.d - 1)), s = r.split, p = s ? s.parts : {};
    M.push(`| ${r.v} | ${r.d} | ${f(r.season)} | ${r.N} | ${r.out} | ${f(r.q)} | ${f(r.H)}(${a ? a.H : '—'}) | ${f(r.F)}(${a ? a.F : '—'}) | ${f(r.P)}(${a ? a.P : '—'}) | ${f(r.beds)} | ${f(r.cN)} | ${s ? s.gA + ' → ' + s.gB : '—'} | ${s ? [p.H, p.F, p.P, p.beds, p.N, p.news].join(' · ') : '—'} | ${r.why} | ${r.flat ? r.flat.foodShare : '—'} | ${r.flat ? r.flat.cK.join(' · ') : '—'} | ${r.flat ? r.flat.kNoPack : '—'} | ${r.flat ? r.flat.dests : '—'} |`);
  }
  for (const d0 of Object.keys(win)) {
    M.push('', `### 어촌3 ${d0}날 앞뒤 닷새`, '', '| 날 | 철 | N | 떠남 | q* | H | 곳간 F | 장부 H 날 들어올 것 | H 날 썩을 것(율 × F × H) | 오늘 썩음 | 오늘 거둠 P | 들여옴 | 침상 | c(N) · cF · cB | 첫 득 | 득 > 0 받는 곳 수 | 가장 나은 받는 곳(걸음 날 · 들은 날 · 몫) |', '|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
    for (const r of win[d0]) M.push(`| ${r.d} | ${f(r.season)} | ${r.N} | ${r.out} | ${f(r.q)} | ${f(r.H)} | ${f(r.F)} | ${f(r.inH)} | ${f(r.rotH)} | ${f(r.rotToday)} | ${f(r.P)} | ${f(r.Imp)} | ${f(r.beds)} | ${f(r.cN)} · ${f(r.cF)} · ${f(r.cB)} | ${r.flat ? r.flat.g0 : '—'} | ${f(r.nPos)} | ${r.best ? `${r.best.to}(${r.best.t} · ${r.best.heard} · ${r.best.share})` : '—'} |`);
  }
  M.push('', '## 2. 흉년 몫 아닌 날의 떠남 ' + res.nf.total, '', '| 갈래 | 마을-날 | 명 | 그 가운데 침상 몫(cB < cF) | 먹을 몫 |', '|---|---|---|---|---|',
    `| 큰 날 꼬리(같은 마을 큰 날 뒤 5날 안) | ${nf.tail.n} | ${nf.tail.out} | — | — |`, `| 셈 탓(식의 집 몫 c(N) < 1 인데 흉년 몫 자는 1 넘음) | ${nf.calc.n} | ${nf.calc.out} | ${nf.calc.beds} | ${nf.calc.food} |`, `| 따로 | ${nf.alone.n} | ${nf.alone.out} | — | — |`);
  const byV = {}; for (const r of nf.rows) { const o = byV[r.v] || (byV[r.v] = { n: 0, out: 0, cB: [] }); o.n++; o.out += r.out; o.cB.push(r.cB); }
  M.push('', '| 마을 | 마을-날 | 명 | 그날 침상 몫 cB(가장 낮은 · 높은) |', '|---|---|---|---|');
  for (const [v, o] of Object.entries(byV).sort((a, b) => b[1].out - a[1].out)) M.push(`| ${v} | ${o.n} | ${o.out} | ${Math.min(...o.cB)} · ${Math.max(...o.cB)} |`);
  M.push('', '## 4. 넘침 — 짐 넣은 몫으로(계측만)', '', '| 칸 | 수 |', '|---|---|', `| 닿음 | ${over.arrived} |`, `| 넘침 — 옛 자(들은 몫 = 짐 없는 cF(n)) | ${over.over1} |`, `| 넘침 — 짐 넣은 자(들은 몫 · 닿은 몫 둘 다 남은 짐을 받는 곳 곳간에 · 식과 같은 n) | ${over.over2} |`, `| 둘 다 | ${over.both} |`, `| 옛 자만 | ${over.only1} |`, `| 새 자만 | ${over.only2} |`);
  fs.writeFileSync(OUTF.replace(/\.json$/, '.md'), M.join('\n') + '\n');
}
