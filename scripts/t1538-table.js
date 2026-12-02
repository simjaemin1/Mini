#!/usr/bin/env node
// === scripts/t1538-table.js — T1538 표(판 자료만 읽는다 · 제품 무변 · 손으로 셈 0) ===
// 읽는 것: $R/done.txt · $R/runs/<태그>.json(판 지문) · $R/runs/t1538-<팔>-<시드>.json(관찰기) · $R/runs/funnel-<팔>-<시드>.json(깔때기 사본 · 마을마다)
// 내는 것: $OUTDIR/table.txt · table.json · table-wood-<시드>.txt · table-winter-<시드>.txt
// 쓰는 법: R=<판 자료 폴더> OUTDIR=<표 폴더> node scripts/t1538-table.js
'use strict';
const fs = require('fs'), path = require('path');
const R = process.env.R || '/home/user/t1538/main', OUTDIR = process.env.OUTDIR || path.join(__dirname, '..', '계측', 'T1538_2026-11-30');
const SEEDS = [1020, 7, 42], ARMS = [['off', '끔'], ['fish', '어부'], ['wood', '나무꾼']];
const CLIFF = ['농촌9', '농촌10', '농촌18', '농촌20'];
const T1522 = { 'off-1020': 'c6de036ea65df647', 'off-7': 'd6c87cb6d388916c', 'off-42': '92025f6453e923c6', 'fish-1020': '4bfb7c3b63564475', 'wood-1020': 'bc90d69d30f9d075' };
const W0 = 275, W1 = 364, WDAYS = 90;   // 겨울 = 달력 정본 275 ~ 364날 · 나흘 90
const rd = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return null; } };
const done = new Map();
try { for (const l of fs.readFileSync(path.join(R, 'done.txt'), 'utf8').split('\n')) { const [t, rc, sec] = l.trim().split(/\s+/); if (t) done.set(t, { rc: +rc, sec: +sec }); } } catch (e) {}
const med = (a) => { a = a.filter((v) => v != null && isFinite(v)); if (!a.length) return null; a.sort((x, y) => x - y); const n = a.length; return n % 2 ? a[n >> 1] : (a[n / 2 - 1] + a[n / 2]) / 2; };
const qnt = (a, p) => { a = a.filter((v) => v != null && isFinite(v)); if (!a.length) return null; a.sort((x, y) => x - y); return a[Math.min(a.length - 1, Math.floor(a.length * p))]; };
const sum = (a) => a.reduce((x, y) => x + (y || 0), 0);
const f0 = (x) => x == null ? '—' : Math.round(x).toLocaleString('en-US'), f1 = (x) => x == null ? '—' : x.toFixed(1), f2 = (x) => x == null ? '—' : x.toFixed(2);
const pc = (a, b) => b > 0 ? (100 * a / b).toFixed(1) : '—';
function rank(a) { const idx = a.map((v, i) => [v, i]).sort((x, y) => x[0] - y[0]); const r = new Array(a.length); let i = 0; while (i < idx.length) { let j = i; while (j + 1 < idx.length && idx[j + 1][0] === idx[i][0]) j++; const m = (i + j) / 2 + 1; for (let k = i; k <= j; k++) r[idx[k][1]] = m; i = j + 1; } return r; }
function spearman(x, y) { const p = []; for (let i = 0; i < x.length; i++) if (x[i] != null && y[i] != null && isFinite(x[i]) && isFinite(y[i])) p.push([x[i], y[i]]); if (p.length < 5) return null; const a = rank(p.map((q) => q[0])), b = rank(p.map((q) => q[1])); const ma = sum(a) / a.length, mb = sum(b) / b.length; let sab = 0, saa = 0, sbb = 0; for (let i = 0; i < a.length; i++) { sab += (a[i] - ma) * (b[i] - mb); saa += (a[i] - ma) ** 2; sbb += (b[i] - mb) ** 2; } return saa && sbb ? sab / Math.sqrt(saa * sbb) : null; }
// ---- 읽기 -----------------------------------------------------------------------------------------------
const RUN = {};
for (const [arm] of ARMS) for (const s of SEEDS) {
  const tag = `${arm}-${s}`, d = done.get(tag) || null;
  const ob = rd(path.join(R, 'runs', `t1538-${arm}-${s}.json`)), fu = rd(path.join(R, 'runs', `funnel-${arm}-${s}.json`)), mk = rd(path.join(R, 'runs', `${tag}.json`));
  RUN[tag] = { arm, seed: s, d, ob, fu, mk, hash: mk && mk.byseed && mk.byseed[s] ? mk.byseed[s].runHash : null, pop: mk && mk.byseed && mk.byseed[s] && mk.byseed[s].eight ? mk.byseed[s].eight.pop : null };
}
const LONG = {};
for (const [arm] of ARMS) { const tag = `${arm}730-1020`, d = done.get(tag) || null; LONG[arm] = { d, ob: rd(path.join(R, 'runs', `t1538-${arm}730-1020.json`)), fu: rd(path.join(R, 'runs', `funnel-${arm}730-1020.json`)), mk: rd(path.join(R, 'runs', `${tag}.json`)) }; }
const CTL = rd(path.join(R, 'runs', 'ctl-1020.json')); const ctlHash = CTL && CTL.byseed && CTL.byseed[1020] ? CTL.byseed[1020].runHash : null;
const L = [], J = { hash: {}, wood: {}, winter: {}, long: {} };
// ---- ① 끔 판 같음 ------------------------------------------------------------------------------------------
L.push('## ① 끔 판 같음(관찰기 · 읽기만)'); L.push('');
L.push('| 판 | 이번 runHash(관찰기 붙임) | T1522 본판 runHash | 같음 | 이번 400날 인구 | rc | 초 |'); L.push('|---|---|---|---|---|---|---|');
let same = 0, cmp = 0;
for (const tag of Object.keys(T1522)) { const r = RUN[tag]; const ok = r.hash ? r.hash === T1522[tag] : null; if (ok != null) { cmp++; if (ok) same++; } L.push(`| ${tag} | ${r.hash ? '`' + r.hash + '`' : '—'} | \`${T1522[tag]}\` | ${ok == null ? '—' : ok ? '○' : '✗'} | ${f0(r.pop)} | ${r.d ? r.d.rc : '—'} | ${r.d ? r.d.sec : '—'} |`); }
L.push(`| ctl-1020(관찰기 뗌) | ${ctlHash ? '`' + ctlHash + '`' : '—'} | \`${T1522['off-1020']}\` | ${ctlHash ? (ctlHash === T1522['off-1020'] ? '○' : '✗') : '—'} | ${CTL && CTL.byseed && CTL.byseed[1020] ? f0(CTL.byseed[1020].eight.pop) : '—'} | ${done.get('ctl-1020') ? done.get('ctl-1020').rc : '—'} | ${done.get('ctl-1020') ? done.get('ctl-1020').sec : '—'} |`);
for (const tag of ['off-7', 'off-42', 'wood-7', 'wood-42', 'fish-7', 'fish-42']) { const r = RUN[tag]; if (!T1522[tag] && r.hash) L.push(`| ${tag} | \`${r.hash}\` | (T1522 보고에 없음) | — | ${f0(r.pop)} | ${r.d ? r.d.rc : '—'} | ${r.d ? r.d.sec : '—'} |`); }
const obsOffSame = RUN['off-1020'].hash && ctlHash ? RUN['off-1020'].hash === ctlHash : null;
J.hash = { same, cmp, obsOffSame, ctlHash, ctlEqT1522: ctlHash === T1522['off-1020'] };
L.push(''); L.push(`- 관찰기 붙인 판 = 뗀 판 = T1522: ${obsOffSame == null ? '—' : obsOffSame ? '○' : '✗'} · T1522 대비 같음 ${same}/${cmp}.`); L.push('');
const sameStr = (cmp && same === cmp && obsOffSame !== false && ctlHash === T1522['off-1020']) ? '○' : (cmp ? `${same}/${cmp}` : '—');
// ---- ② 나무꾼 표 -------------------------------------------------------------------------------------------
const TH = [2, 4, 8, 12, 16, 24, 32, 48, 64];
function treeAt(ob, day) { return ob && ob.tree && ob.tree[day] ? ob.tree[day] : null; }
const villagesOf = (ob) => { const t = ob && (treeAt(ob, 1) || treeAt(ob, 100)); return t ? Object.keys(t) : []; };
const DAYS = [1, 100, 200, 300, 365, 400];
const wood = {};   // 시드 → 마을 → …
const pool = { treeMed400: [], treeP90_400: [], c64zero: 0, c16zero: 0, c32zero: 0, nVil: 0, grow: [], growOff: [], grow2: [], d1: [], noTree: 0 };
for (const s of SEEDS) {
  const w = RUN[`wood-${s}`], o = RUN[`off-${s}`]; if (!w.ob || !o.ob) continue;
  const ids = villagesOf(w.ob), rows = [];
  const pvL = (w.fu && w.fu.pv && w.fu.pv.lumberjack) || {};
  for (const id of ids) {
    const t = (arm, d) => { const x = treeAt(arm.ob, d); return x ? x[id] : null; };
    const name = (t(w, 1) || t(w, 100) || {}).name;
    const row = { id, name, wood: {}, off: {} };
    for (const d of DAYS) { const a = t(w, d), b = t(o, d); row.wood[d] = a ? { med: a.treeMed, p90: a.treeP90, hall: a.hall && a.hall.tree, cT: a.hall && a.hall.cT, N: a.N, K: a.K, back: a.backlog, noTree: a.nStartNoTree, nStart: a.nStart, pop: a.pop } : null; row.off[d] = b ? { med: b.treeMed, p90: b.treeP90, hall: b.hall && b.hall.tree, cT: b.hall && b.hall.cT, N: b.N, K: b.K } : null; }
    let bd = 0, tick = 0, out = 0, reach = 0, far = 0, noSite = 0, noTick = 0;
    for (const wi of Object.keys(pvL)) { const q = pvL[wi][id]; if (q) { bd += q.bd; tick += q.tick; out += q.out; reach += q.reach; far += q.far; noSite += q.noSite; noTick += q.noTick; } }
    row.fun = { bd, tick, out, reach, far, noSite, noTick };
    rows.push(row);
  }
  wood[s] = rows;
}
J.wood = wood;
function woodSeedTable(s) {
  const rows = wood[s]; if (!rows) return [];
  const o = [];
  o.push(`### 시드 ${s} — 나무꾼 판(마을 51 · 길 칸 = 4방향 걸음 칸 수 · 1칸 = 32 px · 가운데/열에 아홉 = 그 마을 출발 아홉 곳(회관 + 영토 여덟)의 값)`); o.push('');
  o.push('| 마을 | 길 가운데 날1 | 100 | 200 | 300 | 365 | 400 | 400 열에 아홉 | 끔 판 400 | 회관에서 나무 수(≤16 · ≤32 · ≤64칸 · 400날) | N/K 1날 | N/K 400날 | 벤 뒤 안 자란 수(400) | 나섬 | 멂 | 멂/나섬 % |');
  o.push('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
  for (const r of rows.slice().sort((a, b) => (b.wood[400] ? b.wood[400].med || 0 : 0) - (a.wood[400] ? a.wood[400].med || 0 : 0))) {
    const g = (d) => r.wood[d] ? (r.wood[d].med == null ? '∅' : r.wood[d].med) : '—';
    const w4 = r.wood[400], c = w4 && w4.cT ? `${w4.cT[4]} · ${w4.cT[6]} · ${w4.cT[8]}` : '—';
    o.push(`| ${r.name} | ${g(1)} | ${g(100)} | ${g(200)} | ${g(300)} | ${g(365)} | ${g(400)} | ${w4 ? (w4.p90 == null ? '∅' : w4.p90) : '—'} | ${r.off[400] ? (r.off[400].med == null ? '∅' : r.off[400].med) : '—'} | ${c} | ${r.wood[1] ? r.wood[1].N + '/' + r.wood[1].K : '—'} | ${w4 ? w4.N + '/' + w4.K : '—'} | ${w4 ? w4.back : '—'} | ${r.fun.out} | ${r.fun.far} | ${pc(r.fun.far, r.fun.out)} |`);
  }
  o.push(''); o.push('∅ = 상자(±64칸) 안 걸어 닿는 나무 없음.'); o.push('');
  return o;
}
// 요약(시드 합)
const sumRows = [];
let farAll = 0, outAll = 0; const farByVil = [];
for (const s of SEEDS) {
  const rows = wood[s]; if (!rows) continue;
  const d4 = rows.map((r) => r.wood[400] && r.wood[400].med), d1 = rows.map((r) => r.wood[1] && r.wood[1].med), d365 = rows.map((r) => r.wood[365] && r.wood[365].med);
  const dOff4 = rows.map((r) => r.off[400] && r.off[400].med), dOff1 = rows.map((r) => r.off[1] && r.off[1].med), dOff365 = rows.map((r) => r.off[365] && r.off[365].med);
  const p90s = rows.map((r) => r.wood[400] && r.wood[400].p90);
  const zero = (k) => rows.filter((r) => r.wood[400] && r.wood[400].cT && r.wood[400].cT[k] === 0).length;
  const growW = rows.map((r) => r.wood[365] && r.wood[1] && r.wood[365].med != null && r.wood[1].med != null ? r.wood[365].med - r.wood[1].med : null);
  const growO = rows.map((r) => r.off[365] && r.off[1] && r.off[365].med != null && r.off[1].med != null ? r.off[365].med - r.off[1].med : null);
  const grow4 = rows.map((r) => r.wood[400] && r.wood[1] && r.wood[400].med != null && r.wood[1].med != null ? r.wood[400].med - r.wood[1].med : null);
  const fars = rows.map((r) => r.fun.far), outs = rows.map((r) => r.fun.out), rate = rows.map((r) => r.fun.out ? r.fun.far / r.fun.out : null);
  const farTot = sum(fars), outTot = sum(outs); farAll += farTot; outAll += outTot;
  const sorted = rows.map((r, i) => ({ name: r.name, far: r.fun.far, out: r.fun.out, d1: r.wood[1] && r.wood[1].med })).sort((a, b) => b.far - a.far);
  let acc = 0, top = []; for (const x of sorted) { if (acc >= farTot * 0.5) break; acc += x.far; top.push(x); }
  const nzero = rows.filter((r) => r.fun.far === 0).length;
  sumRows.push({ seed: s, n: rows.length, med1: med(d1), med365: med(d365), med400: med(d4), p90_400: qnt(d4, 0.9), p90Start: med(p90s), offMed1: med(dOff1), offMed365: med(dOff365), offMed400: med(dOff4),
    zero16: zero(4), zero32: zero(6), zero64: zero(8), growW: med(growW), growO: med(growO), growMeanW: sum(growW.filter((v) => v != null)) / (growW.filter((v) => v != null).length || 1), grow400: med(grow4),
    farTot, outTot, top, nTop: top.length, nzero, rhoD1: spearman(rows.map((r) => r.wood[1] && r.wood[1].med), rate), rhoD400: spearman(d4, rate), rhoGrow: spearman(growW, rate),
    shareFarInFarForest: null, N1: sum(rows.map((r) => (r.wood[1] || {}).N || 0)), N365: sum(rows.map((r) => (r.wood[365] || {}).N || 0)), N400: sum(rows.map((r) => (r.wood[400] || {}).N || 0)), K1: sum(rows.map((r) => (r.wood[1] || {}).K || 0)),
    back365: sum(rows.map((r) => (r.wood[365] || {}).back || 0)), back400: sum(rows.map((r) => (r.wood[400] || {}).back || 0)),
    offN1: sum(rows.map((r) => (r.off[1] || {}).N || 0)), offN365: sum(rows.map((r) => (r.off[365] || {}).N || 0)), offN400: sum(rows.map((r) => (r.off[400] || {}).N || 0)) });
  // 멂이 먼 숲에 몰렸나 — 날1 길 거리(끔 판 = 안 벤 숲)가 큰 마을 절반 vs 작은 절반의 멂 몫
  const ord = rows.map((r) => ({ d: r.off[1] && r.off[1].med != null ? r.off[1].med : 1e9, far: r.fun.far })).sort((a, b) => a.d - b.d);
  const h = ord.length >> 1, nearF = sum(ord.slice(0, h).map((x) => x.far)), farF = sum(ord.slice(h).map((x) => x.far));
  sumRows[sumRows.length - 1].farInFarHalf = farF / Math.max(1, nearF + farF);
  sumRows[sumRows.length - 1].medNearHalf = ord[h >> 1] && ord[h >> 1].d; sumRows[sumRows.length - 1].medFarHalf = ord[h + (ord.length - h >> 1)] && ord[h + (ord.length - h >> 1)].d;
  for (const r of rows) farByVil.push({ seed: s, name: r.name, far: r.fun.far, out: r.fun.out });
  pool.treeMed400.push(...d4.filter((v) => v != null)); pool.d1.push(...d1.filter((v) => v != null)); pool.grow.push(...growW.filter((v) => v != null)); pool.growOff.push(...growO.filter((v) => v != null));
  pool.c64zero += zero(8); pool.c16zero += zero(4); pool.c32zero += zero(6); pool.nVil += rows.length; pool.noTree += rows.filter((r) => r.wood[400] && r.wood[400].med == null).length;
}
J.woodSum = sumRows;
L.push('## ② 나무꾼 — 나무까지 길 거리(마을 51 × 세 시드 · 나무꾼 판 · 끔 판 나란히)'); L.push('');
if (sumRows.length) {
  L.push('| 시드 | 마을 | 길 가운데 날1(끔=벤 것 없음) | 365 | 400 | 열에 아홉(마을 가운데 값) 400 | 끔 판 날1 | 365 | 400 | 하루 거리 안 나무 0 마을(≤16 · ≤32 · ≤64칸) | 해마다 +칸(가운데 · 나무꾼 | 끔) | 날1 → 400 +칸 |');
  L.push('|---|---|---|---|---|---|---|---|---|---|---|---|');
  for (const x of sumRows) L.push(`| ${x.seed} | ${x.n} | ${f1(x.med1)} | ${f1(x.med365)} | ${f1(x.med400)} | ${f1(x.p90_400)} | ${f1(x.offMed1)} | ${f1(x.offMed365)} | ${f1(x.offMed400)} | ${x.zero16} · ${x.zero32} · ${x.zero64} / ${x.n} | ${f1(x.growW)} | ${f1(x.growO)} | ${f1(x.grow400)} |`);
  L.push('');
  L.push('| 시드 | 나무 N 날1 → 365 → 400(나무꾼) | 끔 N 날1 → 365 → 400 | K(교란 전) | 벤 뒤 안 자란 수 365 · 400 | 나섬 | 멂 | 멂 % | 멂 없는 마을 | 멂 절반이 몰린 마을 수 · 이름 | 멂 몫: 끔 날1 길 먼 절반 마을 | 길 거리 ↔ 멂률(스피어먼 · 날1 · 400 · 해마다 늘어난 칸) |');
  L.push('|---|---|---|---|---|---|---|---|---|---|---|---|');
  for (const x of sumRows) L.push(`| ${x.seed} | ${f0(x.N1)} → ${f0(x.N365)} → ${f0(x.N400)} | ${f0(x.offN1)} → ${f0(x.offN365)} → ${f0(x.offN400)} | ${f0(x.K1)} | ${f0(x.back365)} · ${f0(x.back400)} | ${f0(x.outTot)} | ${f0(x.farTot)} | ${pc(x.farTot, x.outTot)} | ${x.nzero} | ${x.nTop} · ${x.top.map((t) => `${t.name}(${t.far})`).join(' ')} | ${pc(x.farInFarHalf * 100, 100)} % (가운데 ${f1(x.medNearHalf)} ↔ ${f1(x.medFarHalf)}칸) | ${f2(x.rhoD1)} · ${f2(x.rhoD400)} · ${f2(x.rhoGrow)} |`);
  L.push('');
}
// 하루 거리 = 몸이 하루 걷는 길(깔때기 사본에 든 walkPx · 나섬 몸-날당)
const dayWalk = [];
for (const s of SEEDS) { const f = RUN[`wood-${s}`].fu; const r = f && f.rows && f.rows.lumberjack; if (r) dayWalk.push({ seed: s, bd: r.bd, tick: r.tick, out: r.out, reach: r.reach, work: r.work, far: r.why.far, noSite: r.why.noSite, noTick: r.why.noTick, walkPerTick: r.tick ? r.walkPx / r.tick : null, d0: r.d0N ? r.d0Sum / r.d0N : null, farHist: r.farHist }); }
J.dayWalk = dayWalk;
if (dayWalk.length) {
  L.push('나무꾼 몸의 하루(깔때기 사본 · 나무꾼 판): '); L.push('');
  L.push('| 시드 | 몸-날 | 틱 받음 | 나섬 | 닿음 | 일함 | 멂 | 일터 없음 | 하루 걸은 길 평균(px) | 나선 날 일터까지 평균(px) | 멂 거리비(일터까지 ÷ 하루 걸음) <1 · 1~2 · 2~5 · 5~20 · 20~100 · 100+ |'); L.push('|---|---|---|---|---|---|---|---|---|---|---|');
  for (const x of dayWalk) L.push(`| ${x.seed} | ${f0(x.bd)} | ${f0(x.tick)} | ${f0(x.out)} | ${f0(x.reach)} | ${f0(x.work)} | ${f0(x.far)} | ${f0(x.noSite)} | ${f0(x.walkPerTick)} | ${f0(x.d0)} | ${x.farHist.join(' · ')} |`);
  L.push('');
}
const woodOne = (() => {
  if (!sumRows.length) return '—';
  const m1 = med(sumRows.map((x) => x.offMed1)), m400w = med(sumRows.map((x) => x.med400)), m400o = med(sumRows.map((x) => x.offMed400)), gW = med(sumRows.map((x) => x.growW)), gO = med(sumRows.map((x) => x.growO));
  return `날1 길 가운데 ${f1(m1)}칸(안 벤 숲) → 400날 나무꾼 판 ${f1(m400w)}칸 · 끔 판 ${f1(m400o)}칸 · 해마다 +${f1(gW)}칸(끔 판 +${f1(gO)}칸)`;
})();
J.woodOne = woodOne;
// ---- ③ 겨울 -------------------------------------------------------------------------------------------------
function winterOf(ob, id, y) {   // y = 0 첫 겨울 · 1 둘째(730날 판)
  const r = ob && ob.day && ob.day[id]; if (!r) return null;
  const a = W0 + 365 * y, b = W1 + 365 * y, e0 = a - 1;
  const pop0 = r.pop[e0], fe0 = r.fe[e0], popE = r.pop[b], feE = r.fe[b];
  if (pop0 == null || popE == null) return null;
  let eat = 0, imp = 0; for (let d = a; d <= b; d++) { eat += r.eat[d] || 0; const p = r.imp[d - 1] || 0, c = r.imp[d] || 0; imp += c >= p ? c - p : c; }
  const gain = {}; let gFE = 0, gWood = 0;
  for (const J2 of Object.keys(r.g)) { let fe = 0, u = 0; for (let d = a; d <= b; d++) { const x = r.g[J2][d]; if (x) { fe += x[0]; u += x[1]; } } gain[J2] = { fe, u }; if (J2 === 'lumberjack') gWood += u; else gFE += fe; }
  const dead = (r.fd[b] || 0) - (r.fd[e0] || 0);
  return { name: r.name, pop0, popE, fe0, feE, nal0: pop0 ? fe0 / pop0 : null, nalE: popE ? feE / popE : null, eat, imp, gain, gFE, gWood, dead, lost: pop0 - popE, income: gFE + imp };
}
function waterOf(ob, id) { const t = treeAt(ob, 274) || treeAt(ob, 300) || treeAt(ob, 1); const x = t && t[id]; return x ? { hall: x.hall && x.hall.water, hallT: x.hall && x.hall.waterT, med: x.waterMed, medT: x.waterTMed, nBank: x.hall && x.hall.nWaterT, nAny: x.hall && x.hall.nWaterAny } : null; }
const winter = {};
for (const [arm] of ARMS) for (const s of SEEDS) {
  const r = RUN[`${arm}-${s}`]; if (!r.ob) continue;
  const rows = Object.keys(r.ob.day || {}).map((id) => { const w = winterOf(r.ob, id, 0); if (!w) return null; w.id = id; w.water = waterOf(r.ob, id); return w; }).filter(Boolean);
  winter[`${arm}-${s}`] = rows;
}
J.winter = winter;
// 굶는 마을 가르기 — 같은 판의 안 굶는 마을 가운데 값에 견준다
function classify(rows) {
  const ok = rows.filter((w) => w.dead === 0), bad = rows.filter((w) => w.dead > 0);
  const mNal = med(ok.map((w) => w.nal0)), mInc = med(ok.map((w) => w.pop0 ? w.income / w.pop0 : null));
  for (const w of bad) { w.lowStock = w.nal0 != null && mNal != null && w.nal0 < mNal; w.lowIn = w.pop0 > 0 && mInc != null && (w.income / w.pop0) < mInc; w.cls = w.lowStock && w.lowIn ? '둘 다' : w.lowStock ? '덜 쌓음' : w.lowIn ? '길 없음' : '둘 다 아님'; }
  return { ok: ok.length, bad: bad.length, mNal, mInc };
}
const wcls = {};
for (const k of Object.keys(winter)) wcls[k] = classify(winter[k]);
J.wcls = wcls;
function winterSeedTable(arm, s) {
  const rows = winter[`${arm}-${s}`]; if (!rows) return [];
  const o = []; const nm = ARMS.find((a) => a[0] === arm)[1];
  o.push(`### ${nm} · 시드 ${s} — 첫 겨울(275 ~ 364날 · 날치 = 식량등가 ÷ 사람)`); o.push('');
  o.push('| 마을 | 들머리 사람 | 들머리 곳간 날치 | 겨울 든 것(농부 · 어부 · 나무꾼 · 채집 · 사냥 식량등가 / 나무 단위) | 이웃에서 | 먹은 것 | 끝 곳간 날치 | 끝 사람 | 굶어 죽음 | 까닭 | 물까지 길(회관 · 영토 안 · 마을 가운데) 칸 · 영토 물가 칸 수 |'); o.push('|---|---|---|---|---|---|---|---|---|---|---|');
  for (const w of rows.slice().sort((a, b) => b.dead - a.dead || (a.nal0 || 0) - (b.nal0 || 0))) {
    const g = (j) => w.gain[j] ? f0(w.gain[j].fe) : '0'; const wt = w.water;
    o.push(`| ${w.name} | ${w.pop0} | ${f1(w.nal0)} | ${g('farmer')} · ${g('fisher')} · ${g('lumberjack')}(나무 ${w.gain.lumberjack ? f0(w.gain.lumberjack.u) : 0}) · ${g('forager')} · ${g('hunter')} | ${f0(w.imp)} | ${f0(w.eat)} | ${f1(w.nalE)} | ${w.popE} | ${w.dead} | ${w.cls || '—'} | ${wt ? `${wt.hall == null ? '∅' : wt.hall} · ${wt.hallT == null ? '∅' : wt.hallT} · ${wt.med == null ? '∅' : wt.med}칸 · ${wt.nBank == null ? '—' : wt.nBank}` : '—'} |`);
  }
  o.push(''); return o;
}
L.push('## ③ 겨울 — 마을마다(굶는 마을 = 그 겨울 굶어 죽음 ≥ 1 · 같은 판 안 굶는 마을의 가운데 값에 견줘 가른다)'); L.push('');
L.push('| 팔 | 시드 | 마을 | 굶는 마을 | 들머리 곳간 날치 가운데(전 마을) | 안 굶는 마을 가운데 | 굶는 마을 가운데 | 겨울 든 것(식량등가/사람 · 안 굶는 가운데) | 굶는 마을 | 굶어 죽음 합 | 들머리 사람 합 → 끝 | 덜 쌓음 | 길 없음 | 둘 다 | 둘 다 아님 |'); L.push('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
const wsum = {};
for (const [arm, nm] of ARMS) for (const s of SEEDS) {
  const rows = winter[`${arm}-${s}`]; if (!rows) continue; const c = wcls[`${arm}-${s}`]; const bad = rows.filter((w) => w.dead > 0), ok = rows.filter((w) => w.dead === 0);
  const cnt = (k) => bad.filter((w) => w.cls === k).length;
  wsum[`${arm}-${s}`] = { arm, seed: s, n: rows.length, nBad: bad.length, nal0Med: med(rows.map((w) => w.nal0)), nal0Ok: med(ok.map((w) => w.nal0)), nal0Bad: med(bad.map((w) => w.nal0)), incOk: c.mInc, incBad: med(bad.map((w) => w.pop0 ? w.income / w.pop0 : null)), deadSum: sum(bad.map((w) => w.dead)), pop0: sum(rows.map((w) => w.pop0)), popE: sum(rows.map((w) => w.popE)), less: cnt('덜 쌓음'), noRoad: cnt('길 없음'), both: cnt('둘 다'), neither: cnt('둘 다 아님') };
  const x = wsum[`${arm}-${s}`];
  L.push(`| ${nm} | ${s} | ${x.n} | ${x.nBad} | ${f1(x.nal0Med)} | ${f1(x.nal0Ok)} | ${f1(x.nal0Bad)} | ${f2(x.incOk)} | ${f2(x.incBad)} | ${f0(x.deadSum)} | ${f0(x.pop0)} → ${f0(x.popE)} | ${x.less} | ${x.noRoad} | ${x.both} | ${x.neither} |`);
}
J.wsum = wsum; L.push('');
// 굶는 마을 ↔ 물까지 길
L.push('굶는 마을과 물까지 길(회관 → 물가 칸 · 칸): '); L.push('');
L.push('| 팔 | 시드 | 굶는 마을 물까지(가운데) | 안 굶는 마을 물까지(가운데) | 굶는 마을 중 물 없음(상자 안 ∅) | 안 굶는 중 물 없음 | 굶는 마을 영토 물가 칸 수(가운데) | 안 굶는(가운데) |'); L.push('|---|---|---|---|---|---|---|---|');
for (const [arm, nm] of ARMS) for (const s of SEEDS) {
  const rows = winter[`${arm}-${s}`]; if (!rows) continue; const bad = rows.filter((w) => w.dead > 0), ok = rows.filter((w) => w.dead === 0);
  const wd = (a) => med(a.map((w) => w.water && w.water.hall)), nn = (a) => a.filter((w) => !w.water || w.water.hall == null).length;
  L.push(`| ${nm} | ${s} | ${f1(wd(bad))} | ${f1(wd(ok))} | ${nn(bad)}/${bad.length} | ${nn(ok)}/${ok.length} | ${f1(med(bad.map((w) => w.water && w.water.nBank)))} | ${f1(med(ok.map((w) => w.water && w.water.nBank)))} |`);
}
L.push('');
// ---- ④ 벼랑 마을 ---------------------------------------------------------------------------------------------
L.push('## ④ 벼랑 마을 — 농촌9 · 10 · 18 · 20'); L.push('');
L.push('나무(나무꾼 판 · 400날 · 끔 판 길 칸 나란히):'); L.push('');
L.push('| 시드 | 마을 | 길 가운데 날1 | 100 | 200 | 300 | 365 | 400 | 열에 아홉 400 | 끔 판 400 | 회관에서 나무 수 ≤16 · ≤32 · ≤64(400날) | N/K 1 → 400 | 나섬 | 멂 | 멂 % |'); L.push('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
for (const s of SEEDS) for (const nm of CLIFF) { const r = (wood[s] || []).find((x) => x.name === nm); if (!r) { L.push(`| ${s} | ${nm} | (이 시드에 없음) |`); continue; } const g = (d) => r.wood[d] ? (r.wood[d].med == null ? '∅' : r.wood[d].med) : '—'; const w4 = r.wood[400]; L.push(`| ${s} | ${nm} | ${g(1)} | ${g(100)} | ${g(200)} | ${g(300)} | ${g(365)} | ${g(400)} | ${w4 ? (w4.p90 == null ? '∅' : w4.p90) : '—'} | ${r.off[400] ? (r.off[400].med == null ? '∅' : r.off[400].med) : '—'} | ${w4 && w4.cT ? `${w4.cT[4]} · ${w4.cT[6]} · ${w4.cT[8]}` : '—'} | ${r.wood[1] ? r.wood[1].N + '/' + r.wood[1].K : '—'} → ${w4 ? w4.N + '/' + w4.K : '—'} | ${r.fun.out} | ${r.fun.far} | ${pc(r.fun.far, r.fun.out)} |`); }
L.push(''); L.push('겨울(첫 겨울 · 팔마다):'); L.push('');
L.push('| 시드 | 마을 | 팔 | 들머리 사람 | 들머리 곳간 날치 | 겨울 든 식량등가(나무 단위 따로) | 이웃에서 | 먹은 것 | 끝 곳간 날치 | 끝 사람 | 굶어 죽음 | 까닭 | 물까지 길(회관 칸) · 영토 물가 칸 수 |'); L.push('|---|---|---|---|---|---|---|---|---|---|---|---|---|');
for (const s of SEEDS) for (const nm of CLIFF) for (const [arm, an] of ARMS) { const w = (winter[`${arm}-${s}`] || []).find((x) => x.name === nm); if (!w) { L.push(`| ${s} | ${nm} | ${an} | — |`); continue; } const wt = w.water; L.push(`| ${s} | ${nm} | ${an} | ${w.pop0} | ${f1(w.nal0)} | ${f0(w.gFE)}(나무 ${f0(w.gWood)}) | ${f0(w.imp)} | ${f0(w.eat)} | ${f1(w.nalE)} | ${w.popE} | ${w.dead} | ${w.cls || (w.dead ? '—' : '안 굶음')} | ${wt ? `${wt.hall == null ? '∅' : wt.hall} · ${wt.nBank == null ? '—' : wt.nBank}` : '—'} |`); }
L.push('');
// 730 날 판(두 번째 겨울 · 둘째 해)
L.push('## ⑤ 730날 판(시드 1020 · 겨울 둘)'); L.push('');
const l2 = [];
for (const [arm, nm] of ARMS) {
  const lg = LONG[arm]; if (!lg.ob) continue; const ob = lg.ob; const ids = Object.keys(ob.day || {});
  const w1 = ids.map((id) => winterOf(ob, id, 0)).filter(Boolean), w2 = ids.map((id) => winterOf(ob, id, 1)).filter(Boolean);
  const dm = (d) => { const t = treeAt(ob, d); return t ? med(Object.values(t).map((x) => x.treeMed)) : null; };
  const g365 = ids.map((id) => { const a = treeAt(ob, 365), b = treeAt(ob, 1), c = treeAt(ob, 730); const x = a && a[id], y = b && b[id], z = c && c[id]; return { g1: x && y && x.treeMed != null && y.treeMed != null ? x.treeMed - y.treeMed : null, g2: z && x && z.treeMed != null && x.treeMed != null ? z.treeMed - x.treeMed : null }; });
  const Ns = (d) => { const t = treeAt(ob, d); return t ? sum(Object.values(t).map((x) => x.N)) : null; };
  const rec2 = { arm, nm, rc: lg.d ? lg.d.rc : null, hash: lg.mk && lg.mk.byseed && lg.mk.byseed[1020] ? lg.mk.byseed[1020].runHash : null, pop: lg.mk && lg.mk.byseed && lg.mk.byseed[1020] && lg.mk.byseed[1020].eight ? lg.mk.byseed[1020].eight.pop : null,
    d1: dm(1), d365: dm(365), d730: dm(730), g1: med(g365.map((x) => x.g1)), g2: med(g365.map((x) => x.g2)), N1: Ns(1), N365: Ns(365), N730: Ns(730),
    dead1: sum(w1.map((w) => w.dead)), dead2: sum(w2.map((w) => w.dead)), bad1: w1.filter((w) => w.dead > 0).length, bad2: w2.filter((w) => w.dead > 0).length, nal1: med(w1.map((w) => w.nal0)), nal2: med(w2.map((w) => w.nal0)), pop1: sum(w1.map((w) => w.pop0)), pop1E: sum(w1.map((w) => w.popE)), pop2: sum(w2.map((w) => w.pop0)), pop2E: sum(w2.map((w) => w.popE)) };
  l2.push(rec2);
}
J.long = l2;
if (l2.length) {
  L.push('| 팔 | rc | 730날 인구 | runHash | 길 가운데 날1 → 365 → 730(칸) | 첫 해 +칸 · 둘째 해 +칸(가운데) | 나무 N 날1 → 365 → 730 | 곳간 날치 가운데 겨울1 · 겨울2 | 굶는 마을 1 · 2 | 굶어 죽음 1 · 2 | 사람 첫 겨울 들머리 → 끝 · 둘째 → 끝 |'); L.push('|---|---|---|---|---|---|---|---|---|---|---|');
  for (const x of l2) L.push(`| ${x.nm} | ${x.rc == null ? '—' : x.rc} | ${f0(x.pop)} | ${x.hash ? '`' + x.hash + '`' : '—'} | ${f1(x.d1)} → ${f1(x.d365)} → ${f1(x.d730)} | ${f1(x.g1)} · ${f1(x.g2)} | ${f0(x.N1)} → ${f0(x.N365)} → ${f0(x.N730)} | ${f1(x.nal1)} · ${f1(x.nal2)} | ${x.bad1} · ${x.bad2} | ${f0(x.dead1)} · ${f0(x.dead2)} | ${f0(x.pop1)} → ${f0(x.pop1E)} · ${f0(x.pop2)} → ${f0(x.pop2E)} |`);
  L.push('');
}
// ---- 한 줄 요약(첫 줄 재료) ----------------------------------------------------------------------------------
const wsOff = Object.values(wsum).filter((x) => x.arm === 'off'), wsFish = Object.values(wsum).filter((x) => x.arm === 'fish'), wsWood = Object.values(wsum).filter((x) => x.arm === 'wood');
const sumK = (a, k) => sum(a.map((x) => x[k]));
const nalAll = []; for (const s of SEEDS) for (const w of winter[`off-${s}`] || []) nalAll.push(w.nal0);
const head = {
  treeMed: med(sumRows.map((x) => x.med400)), treeP90: med(sumRows.map((x) => x.p90_400)), zero64: pool.c64zero, zero16: pool.c16zero, zero32: pool.c32zero, nVil: pool.nVil,
  growW: med(pool.grow), growO: med(pool.growOff), nalMed: med(nalAll), nBadOff: sumK(wsOff, 'nBad'), nOff: sumK(wsOff, 'n'), lessOff: sumK(wsOff, 'less') + sumK(wsOff, 'both'), roadOff: sumK(wsOff, 'noRoad') + sumK(wsOff, 'both'), bothOff: sumK(wsOff, 'both'), neitherOff: sumK(wsOff, 'neither'),
  nBadFish: sumK(wsFish, 'nBad'), nFish: sumK(wsFish, 'n'), lessFish: sumK(wsFish, 'less') + sumK(wsFish, 'both'), roadFish: sumK(wsFish, 'noRoad') + sumK(wsFish, 'both'),
  nBadWood: sumK(wsWood, 'nBad'), nWood: sumK(wsWood, 'n'), lessWood: sumK(wsWood, 'less') + sumK(wsWood, 'both'), roadWood: sumK(wsWood, 'noRoad') + sumK(wsWood, 'both'),
  farAll, outAll, sameStr
};
const byV = new Map(); for (const x of farByVil) { const k = x.name; const a = byV.get(k) || { name: k, far: 0, out: 0, n: 0 }; a.far += x.far; a.out += x.out; a.n++; byV.set(k, a); }
head.topFar = [...byV.values()].sort((a, b) => b.far - a.far).slice(0, 6).map((x) => `${x.name}(${x.far})`);
J.head = head;
const OUT_TXT = [`# T1538 표 — 나무꾼은 왜 멀리 가나 · 겨울에 먼 물 마을은 왜 굶나 (판 자료 ${R})`, '', `- 끝난 판: ${[...done.keys()].join(' · ')}`, ''];
fs.mkdirSync(OUTDIR, { recursive: true });
fs.writeFileSync(path.join(OUTDIR, 'table.txt'), OUT_TXT.concat(L).join('\n') + '\n');
fs.writeFileSync(path.join(OUTDIR, 'table.json'), JSON.stringify({ head, sumRows, wsum, dayWalk, long: l2, hash: J.hash }, null, 1));
for (const s of SEEDS) { fs.writeFileSync(path.join(OUTDIR, `table-wood-${s}.txt`), woodSeedTable(s).join('\n') + '\n'); const o = []; for (const [arm] of ARMS) o.push(...winterSeedTable(arm, s)); fs.writeFileSync(path.join(OUTDIR, `table-winter-${s}.txt`), o.join('\n') + '\n'); }
console.log(JSON.stringify(head));
