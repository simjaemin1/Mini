'use strict';
// T1637 표 만들기 — probe.js 원자료(JSON 또는 .gz)를 읽어 표(마크다운)를 낸다.
// 쓰는 법: node mk_table.js <raw.json[.gz]> [창 시작날=150] > 표_본문.md     (창 시작날 ≥ 인 칸을 합친다: 150 → 150~200 · 100 → 100~200)
const fs = require('fs'), zlib = require('zlib');
const file = process.argv[2], WFROM = +(process.argv[3] || 150);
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
  const l = V[n]; for (const k of ['bbVal', 'bbGc', 'saleGc', 'sale', 'bounce', 'ret', 'retVal', 'gc', 'dlv', 'imp', 'bb', 'out', 'out2', 'dS', 'rot', 'eat', 'eatVal', 'eatFood', 'alloc', 'iv', 'wk', 'prod']) l[k] = l[k] || {}; const N = l.Nsum / l.days, pc = l.feSum / l.Nsum, wf = l.wfN ? l.wfSum / l.wfN : 1;
  const res = { n, N, pc, wf, jobs: {} };
  // 품목 풀: 들어온 것 = 생산(모든 직업) + 받음(imp) + 사 옴(ret · 안 판 짐 bounce)
  const prodAll = {}; for (const j in l.prod) for (const r in l.prod[j]) prodAll[r] = (prodAll[r] || 0) + l.prod[j][r];
  const pool = (r) => { const inn = (prodAll[r] || 0) + (l.imp[r] || 0) + (l.ret[r] || 0) + (l.bounce[r] || 0);
    const eat = l.eat[r] || 0, rot = l.rot[r] || 0, out = (l.out[r] || 0) + (l.out2[r] || 0), bb = l.bb[r] || 0, dS = l.dS[r] || 0;
    const other = inn - eat - rot - out - bb - dS; return { inn, eat, rot, out, bb, dS, other }; };
  for (const [j] of JOBS) {
    const wk = l.wk[j] || 0; const P = l.prod[j] || {}; if (!(wk > 0)) { continue; }
    const o = { wk, avgN: wk / l.days, prodFood: 0, prodRaw: {}, a: 0, c: 0, d: 0, e: 0, bb: 0, x: 0, eatVal: 0, sale: 0, saleGc: 0, saleV: 0, saleB: 0, items: {} };
    for (const r in P) {
      const p = P[r]; if (!(p > 0)) continue; const pl = pool(r); const f = sfp(r);
      const fr = pl.inn > 0 ? p / pl.inn : 0;     // 이 직업 몫(풀 들어온 양 중)
      const it = { p, a: fr * pl.eat, c: fr * pl.out, d: fr * pl.rot, e: fr * pl.dS, bb: fr * pl.bb, x: fr * pl.other, eatVal: fr * (l.eatVal[r] || 0), sale: fr * ((l.sale[r] || 0) + (l.bbVal[r] || 0)), saleGc: fr * ((l.saleGc[r] || 0) + (l.bbGc[r] || 0)), saleV: fr * (l.sale[r] || 0), saleB: fr * (l.bbVal[r] || 0), gc: fr * (l.gc[r] || 0), dlv: fr * (l.dlv[r] || 0), f };
      o.items[r] = it;
      if (f > 0) { o.prodFood += p * f; o.a += it.a * f; o.c += it.c * f; o.d += it.d * f; o.e += it.e * f; o.bb += it.bb * f; o.x += it.x * f; }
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
    const S = { vill: gs.map((v) => v.n + '(' + f2(v.jobs[j].avgN, 1) + '명)').join(' '), wk: 0, prodFood: 0, a: 0, c: 0, d: 0, e: 0, bb: 0, x: 0, eatVal: 0, sale: 0, saleGc: 0, saleV: 0, saleB: 0, gw: 0, ewGcF: 0, gwF: 0, ew: 0, ewF: 0, wkG: 0, items: {}, prodRaw: {} };
    for (const v of gs) { const o = v.jobs[j]; S.wk += o.wk; for (const k of ['prodFood', 'a', 'c', 'd', 'e', 'bb', 'x', 'eatVal', 'sale', 'saleGc', 'saleV', 'saleB']) S[k] += o[k]; S.ewGcF += o.earnedGcF * o.wk;
      if (o.g !== undefined) { S.gw += o.g * o.wk; S.gwF += o.gF * o.wk; S.wkG += o.wk; S.ewF += o.earnedF * o.wk; S.ew += o.earnedPD * o.wk; }
      for (const r in o.items) { const t = S.items[r] || (S.items[r] = { p: 0, a: 0, c: 0, d: 0, e: 0, x: 0, bb: 0, sale: 0, gc: 0, dlv: 0, f: o.items[r].f }); for (const k of ['p', 'a', 'c', 'd', 'e', 'x', 'bb', 'sale', 'gc', 'dlv']) t[k] += o.items[r][k]; }
      for (const r in o.prodRaw) S.prodRaw[r] = (S.prodRaw[r] || 0) + o.prodRaw[r]; }
    S.g = S.wkG ? S.gw / S.wkG : null; S.gF = S.wkG ? S.gwF / S.wkG : null; S.earn = S.wkG ? S.ew / S.wkG : null; S.earnF = S.wkG ? S.ewF / S.wkG : null;
    S.ratio = (S.g !== null && S.earn > 0) ? S.g / S.earn : null; S.earnGcF = S.wkG ? S.ewGcF / S.wkG : null; S.ratioGc = (S.gF !== null && S.earnGcF > 0) ? S.gF / S.earnGcF : null;
    return S;
  }
}
const GH = group(hungry), GF = group(fed);
const ref24 = VV.filter((v) => T1624.includes(v.n)), G24 = group(ref24);
const mktOf = (j, win) => VV.filter((v) => v.jobs[j] && v.jobs[j].avgN >= 0.5 && v.jobs[j].pickEat !== null && (win ? v.jobs[j].sellOverEat > 1 : !(v.jobs[j].sellOverEat > 1)));
// ── (f) 품목별 저울 읽기
function ivGroup(G) {
  const R = {};
  for (const v of G) { const l = V[v.n]; for (const j in l.iv) { for (const r in l.iv[j]) { const it = l.iv[j][r]; const t = (R[j] || (R[j] = {}))[r] || (R[j][r] = { calls: 0, eat: 0, sell: 0, wr: 0, wf: 0, pickEat: 0 }); for (const k in t) t[k] += it[k]; } } }
  return R;
}
const IH = ivGroup(hungry), IF = ivGroup(fed);
// ── 값표 분해(㉣)
function tgtGroup(G) {
  const R = {};
  for (const v of G) for (const row of (V[v.n].tgt || [])) for (const r in row.items) { const t = R[r] || (R[r] = { n: 0, price: 0, target: 0, sEff: 0, e: 0, base: 0, ratio: 0, W: 0, ratioFood: 0 }); const it = row.items[r]; const f = row.items.food;
    t.n++; t.price += it.price; t.target += it.target; t.sEff += it.sEff; t.e += it.e; t.base += it.base; t.W += it.W; t.ratio += it.price / f.price; t.ratioFood += it.W / Math.max(0.05, f.W); }
  for (const r in R) for (const k in R[r]) if (k !== 'n') R[r][k] /= R[r].n; return R;
}
const TH = tgtGroup(hungry), TF = tgtGroup(fed);

// ── 출력
const out = [];
const P = (s = '') => out.push(s);
P(`창 ${WFROM}~${raw.to}날 · 마을 ${VV.length}곳(평균 인구 ≥ 5)`);
P();
P('### 마을 고른 법');
P(`1인당 곳간(식량 환산 합 ÷ 인구, 창 안 날마다의 평균) 오름차순 — 가장 낮은 넷 = **굶는 마을**, 가장 높은 넷 = **배부른 마을**. T1624 의 굶는 넷(${T1624.join(' · ')})과 겹침: ${hungry.filter((v) => T1624.includes(v.n)).map((v) => v.n).join(' · ') || '없음'}.`);
P();
P('| 묶음 | 마을 | 인구 | 1인당 곳간(식량날) | W(food) 평균 |');
P('|---|---|---:|---:|---:|');
for (const [lab, G] of [['굶는', hungry], ['배부른', fed]]) for (const v of G) P(`| ${lab} | ${v.n} | ${f2(v.N, 1)} | ${f2(v.pc, 1)} | ${f2(v.wf, 2)} |`);
P();
function tableFate(lab, R) {
  P(`### ${lab} — 직업마다 하루 가져온 것이 간 곳 (식량 환산 몫 · 품목 풀 비례)`);
  P('| 직업 | 마을(직업 인원) | 1인 하루 가져옴(식량날) | (a) 그 마을에서 먹힘 | (c) 캐러밴에 실림 | (d) 곳간에서 썩음 | (e) 곳간에 남음 | (b) 방문 상인에게 팔림 | 기타(공정 · 씀 · 못 찾음) |');
  P('|---|---|---:|---:|---:|---:|---:|---:|---:|');
  for (const [j, ko] of JOBS) { const S = R[j]; if (!S) { P(`| ${ko} | (없음) | | | | | | | |`); continue; } const t = S.prodFood || 1;
    P(`| ${ko} | ${S.vill} | ${f2(S.prodFood / S.wk, 3)} | ${pct(S.a / t)} | ${pct(S.c / t)} | ${pct(S.d / t)} | ${pct(S.e / t)} | ${pct(S.bb / t)} | ${pct(S.x / t)} |`); }
  P();
}
function tableSell(lab, R) {
  P(`### ${lab} — (b) 장 · 캐러밴으로 팔려 받은 값 · (g) 번 값 · 저울 값 (모두 1인-일 · 식량날 = W(food) 로 나눔 · 팔린 값 = 장 값(credit))`);
  P('| 직업 | 먹힌 값 | 팔려 받은 값(장 값) | 번 값 = 합 | 저울 g | **저울 ÷ 번 값** | (참고) 받은 짐을 우리 값표로 센 팔린 값 | (참고) 그 때 비 |');
  P('|---|---:|---:|---:|---:|---:|---:|---:|');
  for (const [j, ko] of JOBS) { const S = R[j]; if (!S) continue; const k = S.earn > 0 ? S.earnF / S.earn : 0; const wkk = S.wk;
    P(`| ${ko} | ${f2(S.eatVal / wkk * k, 3)} | ${f2(S.saleGc / wkk * k, 3)} | ${f2(S.earnGcF, 3)} | ${f2(S.gF, 3)} | **${f2(S.ratioGc, 2)}** | ${f2(S.sale / wkk * k, 3)} | ${f2(S.ratio, 2)} |`); }
  P();
}
function tableItems(lab, R) {
  P(`### ${lab} — 직업마다 품목 단위(1인 하루 가져온 양 순 상위 · 풀 비례 몫)`);
  P('| 직업 | 품목 | 가져옴(근) 합 | 먹힘 | 캐러밴 실림 | 썩음 | 남음 | 방문 상인에게 | 기타 | 장에 닿은 몫 | 닿은 값(받는 마을 값표) | 팔려 받은 값(우리 값표 W) |');
  P('|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|');
  for (const [j, ko] of JOBS) { const S = R[j]; if (!S) continue; const its = Object.entries(S.items).sort((a, b) => b[1].p * (b[1].f || 0.001) - a[1].p * (a[1].f || 0.001)).slice(0, 5);
    for (const [r, t] of its) P(`| ${ko} | ${r} | ${f2(t.p, 1)} | ${f2(t.a, 1)} | ${f2(t.c, 1)} | ${f2(t.d, 1)} | ${f2(t.e, 1)} | ${f2(t.bb, 1)} | ${f2(t.x, 1)} | ${f2(t.dlv, 1)} | ${f2(t.gc, 1)} | ${f2(t.sale, 1)} |`); }
  P();
}
function tableIv(lab, I, T) {
  P(`### ${lab} — (f) 저울이 품목마다 고른 쪽 (eat = storageFoodPer × W(food) · sell = 종전 시장 값식 · 비는 W(food) 대비)`);
  P('| 직업 | 품목 | eat/W(food) | sell/W(food) | 먹는 쪽을 고른 몫 | W(품목)/W(food) |');
  P('|---|---|---:|---:|---:|---:|');
  for (const [j, ko] of JOBS) { if (!I[j]) continue; for (const r in I[j]) { const t = I[j][r]; if (!t.calls) continue; const wf = t.wf / t.calls;
    P(`| ${ko} | ${r} | ${f2(t.eat / t.calls / wf, 2)} | ${f2(t.sell / t.calls / wf, 2)} | ${pct(t.pickEat / t.calls)} | ${f2(t.wr / t.calls / wf, 2)} |`); } }
  P();
}
for (const [lab, R, I] of [['굶는 마을 넷', GH, IH], ['배부른 마을 넷', GF, IF]]) { tableFate(lab, R); tableSell(lab, R); tableItems(lab, R); tableIv(lab, I, null); }
tableFate('참고 — T1624 의 굶는 넷', G24); tableSell('참고 — T1624 의 굶는 넷', G24);
// 장 축이 이긴 마을 / 먹는 축이 이긴 마을 (직업마다 · 그 직업 품목 호출의 절반 넘게 sell > eat)
P('### 직업마다 — 저울이 장(시장) 값을 고른 마을 대 먹는 값을 고른 마을 (그 직업 품목 값 합이 sell > eat 이면 장 축 · sell/eat 는 호출 평균의 합비)');
P('| 직업 | 축 | 마을 수 | 마을 | 1인 하루 가져옴 | (a) 먹힘 | (c) 캐러밴 | (b) 방문 상인 | (d) 썩음 | (e) 남음 | 기타 | 먹힌 값 | 팔려 받은 값 | 번 값 | 저울 g | **저울 ÷ 번 값** | 같은 비 · 받은 짐을 우리 값표로 |');
P('|---|---|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|');
for (const [j, ko] of JOBS.slice(0, 4)) for (const win of [true, false]) { const G = mktOf(j, win); const S = groupJob(G, j); if (!S) { P(`| ${ko} | ${win ? '장 축' : '먹는 축'} | 0 | | | | | | | | | | | | | | |`); continue; } const t = S.prodFood || 1; const wk = S.wk; const k = S.earnF / S.earn || 0;
  P(`| ${ko} | ${win ? '장 축' : '먹는 축'} | ${G.length} | ${G.map((v) => v.n).join(' ')} | ${f2(S.prodFood / wk, 3)} | ${pct(S.a / t)} | ${pct(S.c / t)} | ${pct(S.bb / t)} | ${pct(S.d / t)} | ${pct(S.e / t)} | ${pct(S.x / t)} | ${f2(S.eatVal / wk * k, 3)} | ${f2(S.saleGc / wk * k, 3)} | ${f2(S.earnGcF, 3)} | ${f2(S.gF, 3)} | **${f2(S.ratioGc, 2)}** | ${f2(S.ratio, 2)} |`); }
P();
function tableRet(lab, G) {
  const R = {}, O = {}; let tot = 0;
  for (const v of G) { const l = V[v.n]; for (const r in l.ret) { const t = R[r] || (R[r] = { q: 0, val: 0 }); t.q += l.ret[r]; t.val += l.retVal[r] || 0; tot += l.retVal[r] || 0; } for (const r in l.out) O[r] = (O[r] || 0) + l.out[r]; for (const r in l.out2) O[r] = (O[r] || 0) + l.out2[r]; }
  P(`### ${lab} — 캐러밴이 받아 온 짐(상위) · 실려 나간 짐(상위)`);
  P('| 받아 온 품목 | 양 | 값(우리 값표) | 몫 |'); P('|---|---:|---:|---:|');
  for (const [r, t] of Object.entries(R).sort((a, b) => b[1].val - a[1].val).slice(0, 6)) P(`| ${r} | ${f2(t.q, 1)} | ${f2(t.val, 1)} | ${pct(t.val / (tot || 1))} |`);
  P(`실려 나간 짐 상위: ${Object.entries(O).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([r, q]) => r + ' ' + f2(q, 0)).join(' · ')}`); P();
}
for (const [lab, G] of [['굶는 마을 넷', hungry], ['배부른 마을 넷', fed]]) tableRet(lab, G);

// ── 갭 가르기: 저울이 읽은 값(품목 양 × max(먹는 값, 장 값))과 번 값의 차이가 어디서 나나 (식량날 · 1인-일 · 품목 풀 비례)
function gapOf(G, j) {
  const P_ = { pot: 0, eatGap: 0, rot: 0, rem: 0, oth: 0, soldGap: 0, sold: 0, eatV: 0, wk: 0, g: 0, gw: 0, q: 0, qa: 0, qs: 0, qd: 0, qe: 0, qx: 0, Ws: 0, WsQ: 0 };
  for (const v of G) { const l = V[v.n], o = v.jobs[j]; if (!o) continue; const wf = v.wf; P_.wk += o.wk; if (o.g !== undefined) { P_.gw += o.gF * o.wk; }
    for (const r in o.items) { const iv = l.iv[j] && l.iv[j][r]; if (!iv || !iv.calls) continue; const it = o.items[r]; const Ws = iv.sell / iv.calls / (iv.wf / iv.calls), Ea = iv.eat / iv.calls / (iv.wf / iv.calls); const U = Math.max(Ws, Ea);
      P_.pot += it.p * U; P_.eatGap += it.a * (U - Ea); P_.rot += it.d * U; P_.rem += it.e * U; P_.oth += it.x * U; P_.sold += (it.saleGc / wf); P_.soldGap += (it.c + it.bb) * U - it.saleGc / wf; P_.eatV += it.eatVal / wf;
      P_.q += it.p; P_.qa += it.a; P_.qs += it.c + it.bb; P_.qd += it.d; P_.qe += it.e; P_.qx += it.x; P_.WsQ += it.p * Ws; } }
  return P_;
}
function tableGap(lab, getG) {
  P(`### ${lab} — 갭 가르기(저울 읽은 값 − 번 값을 원인별로 · 식량날/1인-일 · 품목 양 × max(eat, sell) 로 센 값 = 읽은 값)`);
  P('| 직업 | 마을 수 | 읽은 값(양 × max) | 번 값 | 갭 | 먹혀서(먹는 값만 받음) | 썩어서 | 곳간에 남아서 | 기타로 빠져서 | 팔렸으나 값이 모자라서 | 팔린 몫(양 %) | 품목 평균 sell/eat |');
  P('|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|');
  for (const [j, ko] of JOBS.slice(0, 4)) { const G = getG(j); const x = gapOf(G, j); if (!x.wk) { P(`| ${ko} | 0 | | | | | | | | | | |`); continue; }
    const w = x.wk, earn = (x.eatV + x.sold) / w, pot = x.pot / w, gap = pot - earn; const sh = (y) => pct((y / w) / (gap || 1));
    P(`| ${ko} | ${G.length} | ${f2(pot, 3)} | ${f2(earn, 3)} | ${f2(gap, 3)} | ${sh(x.eatGap)} | ${sh(x.rot)} | ${sh(x.rem)} | ${sh(x.oth)} | ${sh(x.soldGap)} | ${pct(x.qs / (x.q || 1))} | ${f2(x.WsQ / (x.q || 1), 2)} |`); }
  P();
}
tableGap('참고 — T1624 의 굶는 넷', () => ref24); tableGap('굶는 마을 넷', () => hungry); tableGap('배부른 마을 넷', () => fed);
tableGap('장 축이 이긴 마을(직업마다 · 그 직업 sell/eat > 1)', (j) => mktOf(j, true)); tableGap('먹는 축이 이긴 마을(직업마다)', (j) => mktOf(j, false));
P('### ㉣ 값표 분해 — 그림자 값(식량 대비)과 목표 · 유효 재고');
P('| 묶음 | 품목 | 값/식량 값 | 목표 | 유효 재고 | 목표÷재고 | 탄력 e | 값 |');
P('|---|---|---:|---:|---:|---:|---:|---:|');
for (const [lab, T] of [['굶는', TH], ['배부른', TF]]) for (const r of ['food', 'fish', 'meat', 'vegetable', 'herb']) { const t = T[r]; if (!t) continue; P(`| ${lab} | ${r} | ${f2(t.ratio, 2)} | ${f2(t.target, 1)} | ${f2(t.sEff, 1)} | ${f2(t.target / t.sEff, 2)} | ${f2(t.e, 2)} | ${f2(t.price, 2)} |`); }
P();

P('### ㉣ 값표 분해(장 축 마을 · 그 직업 품목의 값표 표본) — 목표 · 유효 재고 · 값이 상한에 붙은 표본 몫');
P('| 직업 · 품목 | 마을 수 | 표본 | 값/식량 값(평균) | 목표 평균 | 유효 재고 평균 | 목표 ÷ 재고 평균 | 유효 재고 ≤ 1 인 표본 | 값이 상한(≥ 150)에 붙은 표본 | 인구 평균 | 목표 ÷ 인구 |');
P('|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|');
for (const [j, r, ko] of [['fisher', 'fish', '어부 · fish'], ['hunter', 'meat', '사냥 · meat']]) for (const win of [true, false]) { const G = mktOf(j, win); let n = 0, ra = 0, tg = 0, st = 0, low = 0, cap = 0, N = 0;
  for (const v of G) for (const row of (V[v.n].tgt || [])) { const it = row.items[r], fd = row.items.food; n++; ra += it.W / Math.max(0.05, fd.W); tg += it.target; st += it.sEff; if (it.sEff <= 1) low++; if (it.price >= 150) cap++; N += row.N; }
  P(`| ${ko} · ${win ? '장 축' : '먹는 축'} | ${G.length} | ${n} | ${f2(ra / (n || 1), 1)} | ${f2(tg / (n || 1), 1)} | ${f2(st / (n || 1), 1)} | ${f2(tg / Math.max(1e-9, st), 2)} | ${pct(low / (n || 1))} | ${pct(cap / (n || 1))} | ${f2(N / (n || 1), 0)} | ${f2(tg / Math.max(1e-9, N), 2)} |`); }
P();
P('### 마을별 저울 ÷ 번 값(1인-일 · 식량날)');
P('| 묶음 | 마을 | 직업 | 인원 | g | 번 값 | 먹힌 | 팔린 | g ÷ 번 값 |');
P('|---|---|---|---:|---:|---:|---:|---:|---:|');
for (const [lab, G] of [['굶는', hungry], ['배부른', fed]]) for (const v of G) for (const [j, ko] of JOBS) { const o = v.jobs[j]; if (!o) continue; P(`| ${lab} | ${v.n} | ${ko} | ${f2(o.avgN, 1)} | ${f2(o.gF, 3)} | ${f2(o.earnedF, 3)} | ${f2(o.eatPD, 3)} | ${f2(o.salePD, 3)} | ${f2(o.ratio, 2)} |`); }
P();
const s = out.join('\n'); console.log(s);
