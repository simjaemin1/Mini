'use strict';
// T1637 표 만들기 2 — probe.js 원자료(JSON 또는 .gz) → 직업별 "저울 값 ÷ 번 값" 을 **합의 비**(저울 g 합 ÷ (먹힌 값 + 장이 쳐 준 팔린 값) 합 — 날마다 비의 평균이 아님)로.
// 쓰는 법: node mk_table2.js <후 원자료> [<전 원자료>] [창 시작날=150]   — 전 원자료가 있으면 "전 → 후" 표 · 장 축 마을 목록은 전 원자료(옛 max 식 · sell/eat > 1)에서 가져온다.
// 원자료 둘 다 같은 창(150~200)으로 합친다. 기타 = 들어온 − 먹힘 − 실림 − 썩음 − 남음 − 요리 곁재료(cook · 후 판만 있음).
const fs = require('fs'), zlib = require('zlib');
const JOBS = [['farmer', '농부'], ['fisher', '어부'], ['hunter', '사냥'], ['forager', '채집'], ['lumberjack', '나무꾼']];
const f2 = (x, d = 2) => (x === null || x === undefined || !isFinite(x)) ? '-' : (+x).toFixed(d);
const pct = (x) => (x === null || !isFinite(x)) ? '-' : (100 * x).toFixed(0) + '%';
function load(file, WFROM) {
let txt = fs.readFileSync(file); if (/\.gz$/.test(file)) txt = zlib.gunzipSync(txt);
const raw = JSON.parse(txt.toString());
const JOBS = [['farmer', '농부'], ['fisher', '어부'], ['hunter', '사냥'], ['forager', '채집'], ['lumberjack', '나무꾼']];
// ── 칸 합치기
const merge = (a, b) => { for (const k in b) { const x = b[k]; if (typeof x === 'number') a[k] = (a[k] || 0) + x; else if (Array.isArray(x)) a[k] = (a[k] || []).concat(x); else if (x && typeof x === 'object') merge(a[k] || (a[k] = {}), x); else if (a[k] === undefined) a[k] = x; } return a; };
const V = {};
for (const l of raw.villages) { if ((l.from === undefined ? WFROM : l.from) < WFROM) continue; merge(V[l.name] || (V[l.name] = {}), JSON.parse(JSON.stringify(l))); }
const names = Object.keys(V).filter((n) => V[n].days > 0 && V[n].Nsum / V[n].days >= 5);
// ── 식량 환산(품목) : 먹힌 양에서 역산
const SFP = {}; for (const n in V) { const l = V[n]; for (const r in l.eat) if (l.eat[r] > 0 && l.eatFood[r] > 0) SFP[r] = l.eatFood[r] / l.eat[r]; }
const sfp = (r) => SFP[r] || 0;
const f2 = (x, d = 2) => (x === null || x === undefined || !isFinite(x)) ? '-' : (+x).toFixed(d);
const pct = (x) => (x === null || !isFinite(x)) ? '-' : (100 * x).toFixed(0) + '%';
// ── 마을 · 직업 한 칸
function village(n) {
  const l = V[n]; for (const k of ['cook', 'bbVal', 'bbGc', 'saleGc', 'sale', 'bounce', 'ret', 'retVal', 'gc', 'dlv', 'imp', 'bb', 'out', 'out2', 'dS', 'rot', 'eat', 'eatVal', 'eatFood', 'alloc', 'iv', 'wk', 'prod']) l[k] = l[k] || {}; const N = l.Nsum / l.days, pc = l.feSum / l.Nsum, wf = l.wfN ? l.wfSum / l.wfN : 1;
  const res = { n, N, pc, wf, jobs: {} };
  // 품목 풀: 들어온 것 = 생산(모든 직업) + 받음(imp) + 사 옴(ret · 안 판 짐 bounce)
  const prodAll = {}; for (const j in l.prod) for (const r in l.prod[j]) prodAll[r] = (prodAll[r] || 0) + l.prod[j][r];
  const pool = (r) => { const inn = (prodAll[r] || 0) + (l.imp[r] || 0) + (l.ret[r] || 0) + (l.bounce[r] || 0);
    const eat = l.eat[r] || 0, rot = l.rot[r] || 0, out = (l.out[r] || 0) + (l.out2[r] || 0), bb = l.bb[r] || 0, dS = l.dS[r] || 0;
    const cook = l.cook[r] || 0; const other = inn - eat - rot - out - bb - dS - cook; return { inn, eat, rot, out, bb, dS, other, cook }; };
  for (const [j] of JOBS) {
    const wk = l.wk[j] || 0; const P = l.prod[j] || {}; if (!(wk > 0)) { continue; }
    const o = { wk, avgN: wk / l.days, prodFood: 0, prodRaw: {}, a: 0, c: 0, d: 0, e: 0, bb: 0, x: 0, ck: 0, eatVal: 0, sale: 0, saleGc: 0, saleV: 0, saleB: 0, items: {} };
    for (const r in P) {
      const p = P[r]; if (!(p > 0)) continue; const pl = pool(r); const f = sfp(r);
      const fr = pl.inn > 0 ? p / pl.inn : 0;     // 이 직업 몫(풀 들어온 양 중)
      const it = { p, a: fr * pl.eat, c: fr * pl.out, d: fr * pl.rot, e: fr * pl.dS, bb: fr * pl.bb, x: fr * pl.other, ck: fr * pl.cook, eatVal: fr * (l.eatVal[r] || 0), sale: fr * ((l.sale[r] || 0) + (l.bbVal[r] || 0)), saleGc: fr * ((l.saleGc[r] || 0) + (l.bbGc[r] || 0)), saleV: fr * (l.sale[r] || 0), saleB: fr * (l.bbVal[r] || 0), gc: fr * (l.gc[r] || 0), dlv: fr * (l.dlv[r] || 0), f };
      o.items[r] = it;
      if (f > 0) { o.prodFood += p * f; o.a += it.a * f; o.c += it.c * f; o.d += it.d * f; o.e += it.e * f; o.bb += it.bb * f; o.x += it.x * f; o.ck += it.ck * f; }
      else o.prodRaw[r] = p;
      o.eatVal += it.eatVal; o.sale += it.sale; o.saleGc += it.saleGc; o.saleV += it.saleV; o.saleB += it.saleB;
    }
    { const I = l.iv[j]; let c = 0, pe = 0, sellR = 0, wR = 0, wfS = 0; if (I) for (const r in I) { c += I[r].calls; pe += I[r].pickEat; sellR += I[r].sell; wR += I[r].wr; wfS += I[r].wf; } o.pickEat = c ? pe / c : null; o.sellOverEat = (I && c) ? sellR / Math.max(1e-9, Object.values(I).reduce((a, t) => a + t.eat, 0)) : null; o.wrOverWf = wfS ? wR / wfS : null; }
    const A = l.alloc[j]; if (A && A.calls) { o.g = A.sumG / A.calls; o.gF = o.g / wf; o.gN = A.sumN / A.calls; o.calls = A.calls; }
    o.earnedPD = (o.eatVal + o.sale) / wk; o.earnedF = o.earnedPD / wf; o.eatPD = o.eatVal / wk / wf; o.salePD = o.sale / wk / wf;
    o.ratio = (o.g !== undefined && o.earnedPD > 0) ? o.g / o.earnedPD : null;
    o.earnedGcF = (o.eatVal + o.saleGc) / wk / wf; o.ratioGc = (o.g !== undefined && o.earnedGcF > 0) ? o.gF / o.earnedGcF : null;
    res.jobs[j] = o;
  }
  return res;
}
const VV = names.map(village).sort((a, b) => a.pc - b.pc);
const hungry = VV.slice(0, 4), fed = VV.slice(-4).reverse();
const T1624 = ['농촌13', '농촌4', '농촌18', '광산7'];
// ── 그룹 합산
function group(G) { const R = {}; for (const [j] of JOBS) { const S = groupJob(G, j); if (S) R[j] = S; } return R; }
function groupJob(G, j) {
  {
    const gs = G.filter((v) => v.jobs[j]); if (!gs.length) return null;
    const S = { vill: gs.map((v) => v.n + '(' + f2(v.jobs[j].avgN, 1) + '명)').join(' '), wk: 0, prodFood: 0, a: 0, c: 0, d: 0, e: 0, bb: 0, x: 0, ck: 0, eatVal: 0, sale: 0, saleGc: 0, saleV: 0, saleB: 0, gw: 0, gSum: 0, eSum: 0, ewGcF: 0, gwF: 0, ew: 0, ewF: 0, wkG: 0, items: {}, prodRaw: {} };
    for (const v of gs) { const o = v.jobs[j]; S.wk += o.wk; for (const k of ['prodFood', 'a', 'c', 'd', 'e', 'bb', 'x', 'ck', 'eatVal', 'sale', 'saleGc', 'saleV', 'saleB']) S[k] += o[k]; S.ewGcF += o.earnedGcF * o.wk;
      if (o.g !== undefined) { S.gSum += o.g * o.wk; S.eSum += o.eatVal + o.saleGc; S.gw += o.g * o.wk; S.gwF += o.gF * o.wk; S.wkG += o.wk; S.ewF += o.earnedF * o.wk; S.ew += o.earnedPD * o.wk; }
      for (const r in o.items) { const t = S.items[r] || (S.items[r] = { ck: 0, p: 0, a: 0, c: 0, d: 0, e: 0, x: 0, bb: 0, sale: 0, gc: 0, dlv: 0, f: o.items[r].f }); for (const k of ['ck', 'p', 'a', 'c', 'd', 'e', 'x', 'bb', 'sale', 'gc', 'dlv']) t[k] += o.items[r][k]; }
      for (const r in o.prodRaw) S.prodRaw[r] = (S.prodRaw[r] || 0) + o.prodRaw[r]; }
    S.g = S.wkG ? S.gw / S.wkG : null; S.gF = S.wkG ? S.gwF / S.wkG : null; S.earn = S.wkG ? S.ew / S.wkG : null; S.earnF = S.wkG ? S.ewF / S.wkG : null;
    S.ratioSum = S.eSum > 0 ? S.gSum / S.eSum : null; S.ratio = (S.g !== null && S.earn > 0) ? S.g / S.earn : null; S.earnGcF = S.wkG ? S.ewGcF / S.wkG : null; S.ratioGc = (S.gF !== null && S.earnGcF > 0) ? S.gF / S.earnGcF : null;
    return S;
  }
}
const GH = group(hungry), GF = group(fed);
const ref24 = VV.filter((v) => T1624.includes(v.n)), G24 = group(ref24);
const mktOf = (j, win) => VV.filter((v) => v.jobs[j] && v.jobs[j].avgN >= 0.5 && v.jobs[j].pickEat !== null && (win ? v.jobs[j].sellOverEat > 1 : !(v.jobs[j].sellOverEat > 1)));
return { raw, V, VV, hungry, fed, ref24, GH, GF, G24, group, groupJob, mktOf, T1624 };
}
// ── main
const afterFile = process.argv[2], beforeFile = process.argv[3] && !/^\d+$/.test(process.argv[3]) ? process.argv[3] : null, WFROM = +(process.argv[beforeFile ? 4 : 3] || 150);
const A = load(afterFile, WFROM), B = beforeFile ? load(beforeFile, WFROM) : null;
const out = []; const P = (s = '') => out.push(s);
const J4 = JOBS.slice(0, 4);
const marketNames = (j) => (B ? B.mktOf(j, true) : A.mktOf(j, true)).map((v) => v.n);
const REF = B || A, byNames = (X, ns) => X.VV.filter((v) => ns.includes(v.n));
// 마을 묶음은 전 판(없으면 후 판)에서 고른 이름으로 고정 — 전 → 후 가 같은 마을끼리 비교되게
const sets = (X) => [['굶는 넷', () => byNames(X, REF.hungry.map((v) => v.n))], ['배부른 넷', () => byNames(X, REF.fed.map((v) => v.n))], ['T1624 넷(농촌13·4·18·광산7)', () => byNames(X, REF.T1624)], ['장 축 마을(전 판 기준 · 직업마다)', (j) => byNames(X, marketNames(j))], ['전 마을', () => X.VV]];
const cell = (S) => S ? { n: S.vill.split(' ').length, r: S.ratioSum, g: S.gSum / S.wk, eat: S.eatVal / S.wk, sale: S.saleGc / S.wk } : null;
P(`창 ${WFROM}~${A.raw.to}날 · 시드 1020 · 비 = Σ(저울 g × 일꾼-일수) ÷ Σ(먹힌 값 + 장이 쳐 준 팔린 값) — 합의 비(1인-일 · 가격 단위 그대로 · 날마다 비의 평균 아님)`);
P();
P('### 저울 값 ÷ 번 값 — 합의 비' + (B ? ' (전 → 후)' : ''));
P('굶는 넷 = ' + REF.hungry.map((v) => v.n).join(' · ') + ' / 배부른 넷 = ' + REF.fed.map((v) => v.n).join(' · ') + (B ? "  (전 판에서 고른 이름 고정)" : ''));
P();
P('| 묶음 | 농부 | 어부 | 사냥 | 채집 |'); P('|---|---:|---:|---:|---:|');
const setsA = sets(A), setsB = B ? sets(B) : null;
setsA.forEach(([lab, gA], i) => { const row = J4.map(([j]) => { const a = cell(A.groupJob(gA(j), j)); const b = B ? cell(B.groupJob(setsB[i][1](j), j)) : null; return B ? `${b ? f2(b.r) : '-'} → **${a ? f2(a.r) : '-'}**` : (a ? f2(a.r) : '-'); }); P(`| ${lab} | ${row.join(' | ')} |`); });
P();
P('### 분해(후 판 · 1인-일) — 저울 g · 먹힌 값 · 팔린 값(장이 쳐 준) · 마을 수' + (B ? ' / 전 판' : ''));
P('| 묶음 | 직업 | 마을 | g(후) | 먹힌 | 팔린 | 비(후) | g(전) | 먹힌 | 팔린 | 비(전) |'); P('|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|');
setsA.forEach(([lab, gA], i) => J4.forEach(([j, ko]) => { const a = cell(A.groupJob(gA(j), j)); const b = B ? cell(B.groupJob(setsB[i][1](j), j)) : null; const t = (c, k) => c ? f2(c[k], 3) : '-';
  P(`| ${lab} | ${ko} | ${a ? a.n : 0} | ${t(a, 'g')} | ${t(a, 'eat')} | ${t(a, 'sale')} | **${a ? f2(a.r) : '-'}** | ${t(b, 'g')} | ${t(b, 'eat')} | ${t(b, 'sale')} | ${b ? f2(b.r) : '-'} |`); }));
P();
// 가져온 것이 간 곳(식량 환산) — 직업마다 전 마을 합
function fate(X, lab) {
  P(`### ${lab} — 직업마다 하루 가져온 것이 간 곳(전 마을 합 · 식량 환산 · 품목 풀 비례)`);
  P('| 직업 | 1인 하루 가져옴 | 먹힘 | 실림 | 방문 상인 | 썩음 | 남음 | 요리 곁재료 | 기타 |'); P('|---|---:|---:|---:|---:|---:|---:|---:|---:|');
  for (const [j, ko] of J4) { const S = X.groupJob(X.VV, j); if (!S) continue; const t = S.prodFood || 1; P(`| ${ko} | ${f2(S.prodFood / S.wk, 3)} | ${pct(S.a / t)} | ${pct(S.c / t)} | ${pct(S.bb / t)} | ${pct(S.d / t)} | ${pct(S.e / t)} | ${pct(S.ck / t)} | ${pct(S.x / t)} |`); }
  P();
}
fate(A, '후'); if (B) fate(B, '전(요리 곁재료 칸 없음 = 기타 안에)');
// 채집 품목별 기타 · 요리
P('### 채집 — 품목별 간 곳(후 판 · 전 마을 합 · 근/양 단위 · 식량 환산 아님)');
P('| 품목 | 가져옴 | 먹힘 | 실림 | 썩음 | 남음 | 요리 곁재료 | 기타(나머지) |'); P('|---|---:|---:|---:|---:|---:|---:|---:|');
const S4 = A.groupJob(A.VV, 'forager'); if (S4) for (const [r, t] of Object.entries(S4.items).sort((a, b) => b[1].p - a[1].p).slice(0, 12)) P(`| ${r} | ${f2(t.p, 0)} | ${pct(t.a / t.p)} | ${pct(t.c / t.p)} | ${pct(t.d / t.p)} | ${pct(t.e / t.p)} | ${pct(t.ck / t.p)} | ${pct(t.x / t.p)} |`);

// ── D: 채집 "기타" — 전 판(옛 max 값) 장 축 채집 마을에서 갭(읽은 값 − 번 값) 중 기타 몫이 어느 품목인지 · 후 판의 품목별 요리 곁재료 몫으로 쪼갠다
if (B) {
  const G = B.VV.filter((v) => marketNames('forager').includes(v.n)), item = {}; let gapTot = 0, wk = 0;
  for (const v of G) { const l = B.V[v.n], o = v.jobs.forager; if (!o) continue; wk += o.wk; const wf = v.wf;
    for (const r in o.items) { const iv = l.iv.forager && l.iv.forager[r]; if (!iv || !iv.calls) continue; const it = o.items[r]; const Ws = iv.sell / iv.calls / (iv.wf / iv.calls), Ea = iv.eat / iv.calls / (iv.wf / iv.calls), U = Math.max(Ws, Ea);
      const t = item[r] || (item[r] = { x: 0, xv: 0, p: 0 }); t.x += it.x; t.xv += it.x * U; t.p += it.p; gapTot += it.p * U - (it.eatVal / wf + it.saleGc / wf); } }
  const Ia = A.groupJob(A.VV.filter((v) => marketNames('forager').includes(v.n)), 'forager').items;
  P('### D — 채집 기타(전 판 · 장 축 채집 마을 ' + G.length + '곳): 갭 = 읽은 값 − 번 값 = ' + f2(gapTot / wk, 3) + ' (1인-일 · 식량날)');
  P('| 품목 | 가져옴 | 기타 양 | 기타 ÷ 가져옴 | 기타 × 읽은 값 ÷ 갭 | 후 판 요리 곁재료 ÷ 가져옴 | 후 판 기타(요리 뺀 나머지) ÷ 가져옴 |'); P('|---|---:|---:|---:|---:|---:|---:|');
  for (const [r, t] of Object.entries(item).sort((a, b) => b[1].xv - a[1].xv).slice(0, 8)) { const a = Ia[r]; P(`| ${r} | ${f2(t.p, 0)} | ${f2(t.x, 0)} | ${pct(t.x / t.p)} | ${pct(t.xv / wk / (gapTot / wk))} | ${a ? pct(a.ck / a.p) : '-'} | ${a ? pct(a.x / a.p) : '-'} |`); }
  P();
}
console.log(out.join('\n'));
