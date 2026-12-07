#!/usr/bin/env node
// (@regress 없음 — 표 셈 · 판정 0 · 제품 무접촉)
// === scripts/t1829-table.js — T1829 표 가(돌 원정의 다녀온 값) · 나(팔 '2' 는 왜 굶었나) · 덧붙임(품목별 나가는 다리) ===
// 쓰임: node scripts/t1829-table.js <out 폴더> 바탕=<판 폴더> 팔2=<판 폴더>
//   판 폴더: path22.json.gz(T1829 칸 — 'b' 치른 값 · 'h' 집 값 · 'c' 남는 일손 · 'v' 직업 수 · 'd'/'s' 받는 마을 곳간 · 목표) · stone96 · food70 · probe
// 다녀온 값 = 나가는 다리 정산(판 값 × (1 − TAU) − 양 × 산 값 × (1 + TAU) − 낱개 운반비 × 양)
//           + 받아 온 짐의 집 값(집 곳간에 더하기 앞 `_impactSellV2(집, 품목, 닿은 양)`) − 치른 값 × (1 + TAU)
//           − 돌아오는 다리 품(낱개 운반비 × 닿은 양 — 세계는 이 품을 안 뗀다 · 어림) − 상인 하루 몫 × 왕복 날
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const OUTD = process.argv[2]; const ARGS = process.argv.slice(3).map((a) => a.split('='));
const CUT = 400;
const R2 = (x) => (x == null || !isFinite(x)) ? null : Math.round(x * 100) / 100;
const R3 = (x) => (x == null || !isFinite(x)) ? null : Math.round(x * 1000) / 1000;
const med = (a) => { const b = a.filter((x) => x != null && isFinite(x)).sort((x, y) => x - y); return b.length ? b[Math.floor(b.length / 2)] : null; };
const FOODR = new Set(['food', 'fish', 'meat', 'cooked_food']);
const GROUP = (k) => (['food', 'wheat', 'rice', 'barley', 'vegetable'].includes(k) ? '밭' : ['fish', 'salmon', 'shrimp', 'crab', 'oyster', 'seaweed', 'dried_fish'].includes(k) ? '물' : ['meat', 'smoked_meat'].includes(k) ? '고기' : '그 밖');
const L = (p) => JSON.parse(zlib.gunzipSync(fs.readFileSync(p)));
const VIL = ['어촌14', '광산5', '임업5'];
const BLK = []; for (let d = 201; d <= 400; d += 20) BLK.push([d, d + 19]);

function one(dir) {
  const P = L(path.join(dir, 'path22.json.gz')), S = L(path.join(dir, 'stone96.json.gz')), F = L(path.join(dir, 'food70.json.gz')), Q = L(path.join(dir, 'probe.json.gz'));
  const dep = new Map(), set = new Map(), buy = new Map(), home = new Map();
  for (const e of P.ev) {
    if (e[1] > CUT) continue;
    if (e[0] === 'd') dep.set(e[2], e); else if (e[0] === 's') set.set(e[2], e); else if (e[0] === 'b') buy.set(e[2], e); else if (e[0] === 'h' && (e[6] === 'ret' || !e[6])) home.set(e[2], e);
  }
  // ── 가: 다녀온 값
  const trips = (pred) => {
    const T = [];
    for (const [id, D] of dep) {
      if (!pred(D[5])) continue; const s = set.get(id), h = home.get(id); if (!s || !h) continue;
      const b = buy.get(id); const tau = s[13] || 0.03;
      const n = D[6], pFrom = D[7], tc = D[10], trip = D[13], mv = D[14] || 0;
      const out = s[7] * (1 - tau) - n * pFrom * (1 + tau) - tc * n;
      const hv = h[7] || 0, cost = b ? (b[7] || 0) * (1 + tau) : 0, tcRet = tc * (h[5] || 0), mvT = mv * trip;
      const round = out + hv - cost - tcRet - mvT, round0 = out + hv - cost - mvT;
      T.push({ out, hv, cost, tcRet, mvT, round, round0, res: h[4] });
    }
    const by = {}; for (const t of T) by[t.res] = (by[t.res] || 0) + t.hv;
    const on = T.filter((t) => t.out < 0);
    return { n: T.length, outNeg: R3(on.length / T.length), outMed: R2(med(T.map((t) => t.out))), hvMed: R2(med(T.map((t) => t.hv))), costMed: R2(med(T.map((t) => t.cost))), hvOverCost: R3(T.reduce((s, t) => s + t.hv, 0) / T.reduce((s, t) => s + t.cost, 0)),
      roundMed: R2(med(T.map((t) => t.round))), roundSum: R2(T.reduce((s, t) => s + t.round, 0)), roundNeg: R3(T.filter((t) => t.round < 0).length / T.length),
      round0Med: R2(med(T.map((t) => t.round0))), round0Neg: R3(T.filter((t) => t.round0 < 0).length / T.length),
      flip: R3(on.filter((t) => t.round >= 0).length / Math.max(1, on.length)), flip0: R3(on.filter((t) => t.round0 >= 0).length / Math.max(1, on.length)),
      top: Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, v]) => k + ' ' + R2(v)) };
  };
  const ga = { stone: trips((r) => r === 'stone'), food: trips((r) => FOODR.has(r)) };
  // ── 덧붙임: 품목별 나가는 다리
  const cnt = {}; for (const D of dep.values()) cnt[D[5]] = (cnt[D[5]] || 0) + 1;
  const top8 = Object.entries(cnt).sort((a, b) => b[1] - a[1]).slice(0, 8).map((x) => x[0]); if (!top8.includes('stone')) top8.push('stone');
  const add = top8.map((r) => {
    const rows = []; for (const [id, D] of dep) { if (D[5] !== r) continue; const s = set.get(id); if (!s || !(s[6] > 0)) continue; const tau = s[13] || 0.03; rows.push({ read: D[8], got: s[7] / s[6], readT: D[8] * D[6], gotT: s[7], out: s[7] * (1 - tau) - D[6] * D[7] * (1 + tau) - D[10] * D[6], cov0: D[16] > 0 ? D[15] / D[16] : null, cov1: s[16] > 0 ? s[15] / s[16] : null }); }
    return { r, n: rows.length, readMed: R2(med(rows.map((x) => x.read))), gotMed: R3(med(rows.map((x) => x.got))), ratio: R3(rows.reduce((s, x) => s + x.gotT, 0) / rows.reduce((s, x) => s + x.readT, 0)), outNeg: R3(rows.filter((x) => x.out < 0).length / rows.length), cov0: R2(med(rows.map((x) => x.cov0))), cov1: R2(med(rows.map((x) => x.cov1))) };
  });
  // ── 나: 마을 · 세계 스무날 덩이
  const ci = Object.fromEntries(Q.cols.map((c, i) => [c, i]));
  const deaths = new Map(); for (const r of Q.rows) { const k = (r[ci.fdel] || 0) + (r[ci.fdd] || 0); if (!k) continue; const key = Q.names[r[ci.v]] + '|' + r[ci.d]; deaths.set(key, (deaths.get(key) || 0) + k); }
  const vd = new Map(), cap = new Map(); for (const e of P.ev) { if (e[0] === 'v') vd.set(e[2] + '|' + e[1], e); else if (e[0] === 'c') cap.set(e[2] + '|' + e[1], e); }
  const st = new Map(); for (const r of S.rows) st.set(r.v + '|' + r.d, r);
  const fd = new Map(); for (const r of F.rows) fd.set(r.v + '|' + r.d, r);
  const names = [...new Set(F.rows.map((r) => r.v))];
  const blk = (v, a, b) => {
    const o = { N: null, job: {}, tr: 0, tgt: null, s: null, sIn: 0, prod: { 밭: 0, 물: 0, 고기: 0, '그 밖': 0 }, imp: 0, days: null, dead: 0, nd: 0 };
    for (let d = a; d <= b; d++) {
      const V = vd.get(v + '|' + d); if (V) { o.nd++; for (const k in V[4]) o.job[k] = (o.job[k] || 0) + V[4][k]; }
      const C = cap.get(v + '|' + d); if (C) o.tr += C[4];
      const r = st.get(v + '|' + d); if (r) { o.sIn += (r.inOwn || 0) + (r.inVis || 0); if (d === b) { o.s = r.s; o.tgt = r.t ? r.t[5] : null; } }
      const f = fd.get(v + '|' + d); if (f) { for (const k in f.prod || {}) o.prod[GROUP(k)] += f.prod[k]; o.imp += f.Imp || 0; if (d === b) { o.N = f.N1; o.days = f.need > 0 ? f.F1 / f.need : null; } }
      o.dead += deaths.get(v + '|' + d) || 0;
    }
    const nd = Math.max(1, o.nd); for (const k in o.job) o.job[k] = R2(o.job[k] / nd); o.tr = R2(o.tr / Math.max(1, b - a + 1));
    for (const k in o.prod) o.prod[k] = R2(o.prod[k]); o.imp = R2(o.imp); o.sIn = R2(o.sIn); o.days = R2(o.days); o.s = R2(o.s); o.tgt = R2(o.tgt);
    return o;
  };
  const na = {}; for (const v of VIL) na[v] = BLK.map(([a, b]) => blk(v, a, b));
  // 세계 줄
  const world = BLK.map(([a, b]) => {
    let mason = 0, foodW = 0, prod = 0, pop = 0, surp = 0, spare = 0, fc = 0, fq = 0, nd = 0;
    for (let d = a; d <= b; d++) {
      nd++;
      for (const v of names) {
        const V = vd.get(v + '|' + d); if (V) { mason += V[4].mason || 0; foodW += (V[4].farmer || 0) + (V[4].fisher || 0) + (V[4].hunter || 0) + (V[4].gatherer || 0); }
        const f = fd.get(v + '|' + d); if (f) { for (const k in f.prod || {}) prod += f.prod[k]; pop += f.N1 || 0; }
        const C = cap.get(v + '|' + d); if (C && C[5] > 0) { surp++; spare += C[3]; }
      }
    }
    for (const D of dep.values()) if (D[1] >= a && D[1] <= b && FOODR.has(D[5])) { fc++; fq += D[6]; }
    return { mason: R2(mason / nd), foodW: R2(foodW / nd), prodPc: R3(prod / Math.max(1, pop)), surp: R2(surp / nd), spare: R2(spare / nd), fc, fq: R2(fq) };
  });
  return { ga, add, na, world };
}
const res = {}; for (const [t, d] of ARGS) res[t] = one(d);
const tags = Object.keys(res);
const M = ['# T1829 표(시드 1020 · 날 1 ~ 400 · Ⓑ 판틀 · 바탕 ↔ 팔 \'2\')', ''];
M.push('## 가 — 다녀온 값(첫 화물 · 집에 닿은 원정)', '', '다녀온 값 = 나가는 다리 정산 + 받아 온 짐 집 값(적분) − 치른 값 × (1 + TAU) − 돌아오는 품(어림) − 상인 하루 몫 × 왕복 날 · "품 뺌 0" = 돌아오는 품 어림을 뺀 값', '');
const cols = []; for (const t of tags) for (const g of ['stone', 'food']) cols.push([t, g]);
M.push('| 칸 | ' + cols.map(([t, g]) => `${t} ${g === 'stone' ? '돌' : '먹을 것'}`).join(' | ') + ' |', '|---|' + cols.map(() => '---|').join(''));
const G = (name, f) => M.push('| ' + name + ' | ' + cols.map(([t, g]) => f(res[t].ga[g])).join(' | ') + ' |');
G('원정 수', (x) => x.n); G('나가는 다리만 음인 몫 · 가운데', (x) => `${x.outNeg} · ${x.outMed}`); G('받아 온 짐 집 값 가운데 · 치른 값 가운데 · 집 값 합 ÷ 치른 값 합', (x) => `${x.hvMed} · ${x.costMed} · ${x.hvOverCost}`);
G('다녀온 값 가운데 · 합', (x) => `${x.roundMed} · ${x.roundSum}`); G('**다녀온 값이 음인 몫**(품 뺌 0)', (x) => `**${x.roundNeg}** (${x.round0Neg})`); G('나가는 다리만 음이던 원정 중 다녀와서 양(품 뺌 0)', (x) => `${x.flip} (${x.flip0})`);
G('받아 온 짐 위 다섯(집 값 합)', (x) => x.top.join(' · '));
for (const v of VIL) {
  M.push('', `## 나 — ${v}(스무날 덩이 · 바탕 / 팔 '2')`, '', '| 날 | 사람 | 농 · 어 · 석공 · 채집 · 사냥 | 원정 중 | 돌 목표 · 곳간 | 돌 받음 | 먹을 것 낸 양 밭 · 물 · 고기 · 그 밖 | 먹을 것 들여옴 | 곳간 날 수 | 굶어 죽음 |', '|---|---|---|---|---|---|---|---|---|---|');
  BLK.forEach(([a, b], i) => {
    const c = (f) => tags.map((t) => f(res[t].na[v][i])).join(' / ');
    M.push(`| ${a}–${b} | ${c((o) => o.N)} | ${c((o) => [o.job.farmer || 0, o.job.fisher || 0, o.job.mason || 0, o.job.gatherer || 0, o.job.hunter || 0].join('·'))} | ${c((o) => o.tr)} | ${c((o) => o.tgt + '·' + o.s)} | ${c((o) => o.sIn)} | ${c((o) => [o.prod['밭'], o.prod['물'], o.prod['고기'], o.prod['그 밖']].join('·'))} | ${c((o) => o.imp)} | ${c((o) => o.days)} | ${c((o) => o.dead)} |`);
  });
}
M.push('', '## 나 — 세계 줄(스무날 덩이 · 날마다 가운데 아닌 평균 · 바탕 / 팔 \'2\')', '', '| 날 | 석공 | 먹을 것 일손(농 · 어 · 사냥 · 채집) | 먹을 것 낸 양 ÷ 사람 | 먹을 것 남는 마을 수 | 그 마을들 spareCap 합 | 먹을 것 원정 수 | 실어 낸 먹을 것 |', '|---|---|---|---|---|---|---|---|');
BLK.forEach(([a, b], i) => { const c = (f) => tags.map((t) => f(res[t].world[i])).join(' / '); M.push(`| ${a}–${b} | ${c((o) => o.mason)} | ${c((o) => o.foodW)} | ${c((o) => o.prodPc)} | ${c((o) => o.surp)} | ${c((o) => o.spare)} | ${c((o) => o.fc)} | ${c((o) => o.fq)} |`); });
for (const t of tags.slice(0, 1)) {
  M.push('', `## 덧붙임 — 품목별 나가는 다리(${t} · 첫 화물 위 여덟 + 돌)`, '', '| 품목 | 원정 | 읽은 낱개 값 가운데 | 받은 낱개 값 가운데 | 받은 합 ÷ 읽은 합 | 나가는 다리 음인 몫 | 받는 마을 곳간 ÷ 목표 — 떠나기 앞 ↔ 닿기 앞(가운데) |', '|---|---|---|---|---|---|---|');
  for (const a of res[t].add) M.push(`| ${a.r} | ${a.n} | ${a.readMed} | ${a.gotMed} | ${a.ratio} | ${a.outNeg} | ${a.cov0} ↔ ${a.cov1} |`);
}
fs.mkdirSync(OUTD, { recursive: true });
fs.writeFileSync(path.join(OUTD, 'tables.md'), M.join('\n') + '\n');
fs.writeFileSync(path.join(OUTD, 'tables.json'), JSON.stringify(res, null, 1));
console.log(M.join('\n'));
