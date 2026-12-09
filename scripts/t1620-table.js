#!/usr/bin/env node
// (@regress 없음 — 표 기계 · 러너 밖 · T1620 · 판정 0)
// === scripts/t1620-table.js — 탐침 판(t1620-run.sh · probe.json.gz)에서 이탈 문 표를 뽑는다 ===
//   node scripts/t1620-table.js [--runs /root/t1620runs/srv] [--out 계측/T1620_2026-12-04] [--t1586 /root/t1586runs/srv]
//   낸다: 판-목록.md · 표-이탈문.md · 표-큰마을.md · 탐침-<마을>.json · 요약-탐침.json
//   같음 확인: 탐침 판 곡선(curve.json.gz)이 T1586 판 곡선과 마을 × 날 × 열 그대로 같은지(+ run JSON 끝 인구) — 다르면 첫 어긋남을 적고 0 이 아닌 값으로 끝난다.
//   갈고리 확인: 탐침이 센 떠난 수 합(Σ out)이 곡선의 떠남 누계(열 18)와 마을마다 같은지 · 굶지 않는 마을에서 떠남 있는 날이 잡히는지.
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const RUNS = arg('--runs', '/root/t1620runs/srv'), OUT = arg('--out', path.join(__dirname, '..', '계측', 'T1620_2026-12-04')), OLD = arg('--t1586', '/root/t1586runs/srv');
const gz = (f) => JSON.parse(zlib.gunzipSync(fs.readFileSync(f)).toString());
// 고른 판 · 마을(첫째 = 그 마을의 정본 판 · 곁 = 같은 판에서 같이 빈 마을)
const PICK = [
  { run: 'new-1020-on-base', vils: ['농촌10', '농촌15', '농촌20'] },
  { run: 'new-42-on-v02', vils: ['농촌6', '농촌9', '농촌18'] },
  { run: 'old-1020-on-v02', vils: ['농촌14'], side: ['농촌6', '농촌10', '농촌18'] },
];
const BIG_POP = 100;
fs.mkdirSync(OUT, { recursive: true });
const md = []; const mdBig = []; const mdList = [];
const summary = { same: {}, hook: {}, vil: {}, big: {} };
let failed = 0;

const R2 = (x) => x == null ? '-' : (Math.round(x * 100) / 100);
function load(run) {
  const probe = gz(path.join(RUNS, run, 'probe.json.gz')), curve = gz(path.join(RUNS, run, 'curve.json.gz'));
  const idx = new Map(probe.names.map((n, i) => [n, i]));
  const byV = new Map();   // 마을 이름 → 날 → 줄
  for (const r of probe.rows) { const n = probe.names[r.v]; if (!byV.has(n)) byV.set(n, new Map()); byV.get(n).set(r.d, r); }
  return { probe, curve, byV };
}
function sameCheck(run, curve) {
  const o = path.join(OLD, run, 'curve.json.gz');
  const res = { run, ok: null, diff: null, popEnd: null, popEndOld: null };
  if (!fs.existsSync(o)) { res.ok = null; res.diff = 'T1586 곡선 없음'; return res; }
  const A = gz(o); let diff = null;
  if (A.names.join() !== curve.names.join()) diff = '마을 이름 줄이 다르다';
  else if (A.days.length !== curve.days.length) diff = `날 수 ${A.days.length} ↔ ${curve.days.length}`;
  else outer: for (let i = 0; i < A.days.length; i++) {
    const [d, ra] = A.days[i], [d2, rb] = curve.days[i];
    if (d !== d2) { diff = `날 ${d} ↔ ${d2}`; break; }
    for (let j = 0; j < ra.length; j++) {
      const a = JSON.stringify(ra[j]), b = JSON.stringify(rb[j]);
      if (a !== b) { diff = `날 ${d} ${A.names[j]} 칸: ${a.slice(0, 120)} ↔ ${b.slice(0, 120)}`; break outer; }
    }
  }
  res.ok = diff == null; res.diff = diff;
  const sum = (c) => c.days[c.days.length - 1][1].reduce((a, r) => a + r[0], 0);
  res.popEnd = sum(curve); res.popEndOld = sum(A);
  // 판 JSON(끝 인구)
  try { const j = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '계측', 'T1586_2026-12-03', '판', run + '.json'), 'utf8')); res.pop400T1586 = j.pop400; } catch (e) { res.pop400T1586 = null; }
  return res;
}
function fzDay(curve, vi) { for (const [d, rows] of curve.days) { if (d <= 60) continue; const r = rows[vi]; if (r && r[1] < 1) return [d, r[0]]; } return [null, null]; }
function emptyDay(curve, vi) { let seen = false; for (const [d, rows] of curve.days) { const r = rows[vi]; if (r && r[0] > 0) seen = true; else if (r && r[0] === 0 && seen) return d; } return null; }
function popAt(curve, vi, d) { for (const [dd, rows] of curve.days) if (dd === d) return rows[vi][0]; return null; }
// 줄 하나 → 갈래 표지
function classify(r) {
  const c = { raw: r.raw || 0, a1: r.a1 || 0, out: r.out || 0, fail: 0, way: 0, nH: 0, nBF: 0, mid: 0, floor0: 0, need: 0, nogo: 0, h25: 0, hOK: 0 };
  const h = r.h;
  if (h != null && h >= 0.25) c.h25 = 1;
  if (c.raw > 0 && c.a1 < 1) c.floor0 = 1;                                                    // (다) 쌓기 뒤 1 미만 → 내림 0
  if (c.a1 >= 1 && !(r.att && r.att.length)) { if (!r.go) c.nogo = 1; else if (r.need != null && r.need <= 0) c.need = 1; }
  if (r.att && r.att.some((x) => !x)) {
    c.fail = 1; const k = r.cand && r.cand.cnt;
    if (!k) c.mid = 1;
    else if (k.ok > 0) c.mid = 1;                                                              // 후보가 있다고 되짚었는데 안 갔다(어긋남 · 라)
    else { const reach = k.notHappier + k.noBeds + k.noFood; if (reach === 0) c.way = 1; else if (k.noBeds + k.noFood === 0) c.nH = 1; else c.nBF = 1; }
  }
  if (r.need != null && r.need > 0 && r.out >= r.need && r.a2 >= 1) c.need = 1;               // 0.25 에 닿아 그날 멈춤
  return c;
}
function windowTable(L, name, vi, d0, d1) {
  const rows = [], byD = L.byV.get(name) || new Map();
  for (let d = d0; d <= d1; d++) { const r = byD.get(d); if (r) rows.push(r); }
  const T = { days: rows.length, raw: 0, out: 0, rawDays: 0, a1Max: 0, floor0: 0, fail: 0, way: 0, nH: 0, nBF: 0, mid: 0, need: 0, nogo: 0, h25: 0, starveDays: 0, hsDays: 0, fd: 0, left: 0, att: 0, tookN: 0 };
  let prev = null;
  for (const r of rows) {
    const c = classify(r);
    T.raw += c.raw; T.out += c.out; if (c.raw > 0) T.rawDays++; T.a1Max = Math.max(T.a1Max, c.a1);
    T.floor0 += c.floor0; T.fail += c.fail; T.way += c.way; T.nH += c.nH; T.nBF += c.nBF; T.mid += c.mid; T.need += c.need; T.nogo += c.nogo; T.h25 += c.h25;
    if ((r.hs || 0) > 0) T.hsDays++;
    if (r.att) { T.att += r.att.length; T.tookN += r.att.filter((x) => x).length; }
    if (prev) T.fd += Math.max(0, (r.fd0 || 0) - (prev.fd0 || 0)); prev = r;
  }
  return { T, rows };
}
function dayLine(r, prevFd, curve, vi) {
  const k = r.cand && r.cand.cnt ? r.cand.cnt : null;
  const cs = k ? `ok${k.ok}·행복${k.notHappier}·침상${k.noBeds}·곳간${k.noFood}·멂${k.far + k.unreach}` : '-';
  const nb = r.cand && r.cand.near ? r.cand.near.slice(0, 2).map((x) => `${x.n}(${x.days}일 h${x.h == null ? '-' : x.h} 곳간${x.fe == null ? '-' : x.fe})`).join(' ') : '';
  return `| ${r.d} | ${r.N}/${r.pop} | ${R2(r.fe)} | ${r.h} | ${r.E} | ${R2(r.raw)} | ${R2(r.a1)} | ${r.att ? r.att.length : 0}/${r.att ? r.att.filter((x) => x).length : 0} | ${cs} | ${nb} | ${prevFd == null ? '-' : Math.max(0, (r.fd0 || 0) - prevFd)} | ${(r.et1 || 0) - (r.et0 || 0)} |`;
}
const HEAD = '| 날 | 사람(그날 앞/문 앞) | 곳간 | 행복 h | E(굶주림 기억) | 떠나려는 수 raw | 쌓은 몫 | 시도/성공 | 후보(되짚음) | 가장 가까운 이웃 둘 | 굶어 죽음 | 떠남 |\n|---|---|---|---|---|---|---|---|---|---|---|---|';

const hookAll = [];
for (const P of PICK) {
  if (!fs.existsSync(path.join(RUNS, P.run, 'probe.json.gz'))) { console.error('없음: ' + P.run); failed = 1; continue; }
  const L = load(P.run), names = L.curve.names;
  const same = sameCheck(P.run, L.curve); summary.same[P.run] = same; if (same.ok === false) failed = 1;
  // 갈고리: Σ out == 곡선 떠남 누계
  let sumOut = 0, sumCurve = 0, mism = [], nonStarveEmig = [];
  for (let vi = 0; vi < names.length; vi++) {
    const byD = L.byV.get(names[vi]) || new Map(); let so = 0, days = 0;
    for (const r of byD.values()) { so += r.out || 0; if (r.out > 0) days++; }
    const last = L.curve.days[L.curve.days.length - 1][1][vi]; const cum = last ? last[18] : 0, fdc = last ? last[16] : 0;
    sumOut += so; sumCurve += cum; if (so !== cum) mism.push(`${names[vi]}: 탐침 ${so} ↔ 곡선 ${cum}`);
    if (so > 0 && fdc === 0) nonStarveEmig.push({ v: names[vi], out: so, days });
  }
  const hook = { run: P.run, sumOut, sumCurve, mism, nonStarveEmig, probeRows: L.probe.rows.length, calls: L.probe.stat.calls, took: L.probe.stat.took, mismatch: L.probe.stat.mismatch, mismatchRows: L.probe.stat.mismatchRows.slice(0, 10) };
  summary.hook[P.run] = hook; hookAll.push(hook);
  if (mism.length) failed = 1;
  mdList.push(`## ${P.run}\n\n- 같음 확인: 곡선 ${same.ok === true ? '**마을 × 날 × 열 전부 같다**' : same.ok === false ? '**다르다 — ' + same.diff + '**' : same.diff} · 끝 인구 탐침 판 ${same.popEnd} ↔ T1586 곡선 ${same.popEndOld}${same.pop400T1586 != null ? ` ↔ T1586 판 JSON pop400 ${same.pop400T1586}` : ''}`);
  mdList.push(`- 갈고리 확인: 탐침이 센 떠난 수 합 ${sumOut} ↔ 곡선 떠남 누계 합 ${sumCurve}${mism.length ? ' **어긋남: ' + mism.slice(0, 6).join(' · ') + '**' : ' (마을마다 같다)'} · 탐침 줄 ${hook.probeRows} · 호스트 문 호출 ${hook.calls}(성공 ${hook.took}) · 후보표 되짚음 ↔ 실제 어긋남 ${hook.mismatch}`);
  mdList.push(`- 굶지 않는 마을(굶어 죽음 누계 0)에서 떠남이 잡힌 마을: ${nonStarveEmig.length ? nonStarveEmig.map((x) => `${x.v} 떠남 ${x.out}(${x.days}날)`).join(' · ') : '없음'}`);
  mdList.push('');
  const targets = P.vils.map((v) => [v, false]).concat((P.side || []).map((v) => [v, true]));
  mdList.push('| 마을 | 곳간 0 날(첫 날 > 60 · 곳간 < 1) | 그날 사람 | 빈 날 | 창(곳간 0 날 − 30 ~ 빈 날) | 곁? |\n|---|---|---|---|---|---|');
  for (const [name, side] of targets) {
    const vi = names.indexOf(name); if (vi < 0) continue;
    const [fz, fzPop] = fzDay(L.curve, vi), ed = emptyDay(L.curve, vi);
    const d0 = Math.max(1, fz - 30), d1 = ed != null ? ed : Math.min(400, fz + 60);
    mdList.push(`| ${name} | ${fz} | ${fzPop} | ${ed == null ? '안 빔' : ed} | ${d0} ~ ${d1} | ${side ? '곁' : '정본'} |`);
    const { T, rows } = windowTable(L, name, vi, d0, d1);
    const key = side ? `${name}_${P.run}` : name;
    const rec = { run: P.run, village: name, side, fz, fzPop, empty: ed, d0, d1, T };
    summary.vil[key] = rec;
    // 탐침 JSON(날마다 줄 · 200 KB 아래)
    const slim = rows.map((r) => ({ d: r.d, N: r.N, pop: r.pop, fe: r.fe, fs: r.fs, h: r.h, S: r.S, E: r.E, B: r.B, hs: r.hs, ht: r.ht, raw: r.raw, a0: r.a0, a1: r.a1, a2: r.a2, need: r.need, go: r.go, att: r.att, out: r.out, fd0: r.fd0, nd0: r.nd0, et0: r.et0, et1: r.et1, cand: r.cand }));
    const J = JSON.stringify({ run: P.run, village: name, fz, empty: ed, window: [d0, d1], total: T, rows: slim });
    const f = path.join(OUT, side ? `탐침-${name}_${P.run}.json` : `탐침-${name}.json`);
    fs.writeFileSync(f, J); if (J.length > 200000) { console.error('200KB 넘음: ' + f + ' ' + J.length); const J2 = JSON.stringify({ run: P.run, village: name, fz, empty: ed, window: [d0, d1], total: T, rows: slim.map((r) => Object.assign({}, r, { cand: r.cand ? { h0: r.cand.h0, cnt: r.cand.cnt, best: r.cand.best, near: (r.cand.near || []).slice(0, 2) } : null })) }); fs.writeFileSync(f, J2); }
    rec.rows = rows;
  }
  mdList.push('');
  L.targets = targets;
  P._L = L;
}
fs.writeFileSync(path.join(OUT, '판-목록.md'), '# T1620 판 목록 — 탐침 판 · 어느 마을 · 곳간 0 날 · 빈 날 · 같음 확인\n\n판틀 `scripts/t1620-run.sh`(T1586 판틀 srv.sh 와 같은 env · 같은 나무 `/root/t1586w/{old,new}` · 같은 시드 · 탐침 `scripts/t1620-probe.cjs` 만 더 실었다) · 문 켬(`T1297_BIRTH_FOOD=1 T1306_BIRTH_GRADE=1`) · 400날.\n\n' + mdList.join('\n') + '\n');

// ── 표-이탈문.md ──
md.push('# T1620 표 — 이탈 문 속 값(마을 일곱 · 곳간 0 날 − 30 ~ 빈 날)\n');
md.push('읽는 법: 이탈 블록(`sim/economy-sim.js` `tickVillage`)의 하루 — **raw** = `_t1075Emig`(= 인구 × k₂ × (0.25 − h) · h ≥ 0.25 면 0 — 문 앞 · 내림 전 소수) → **쌓은 몫** `_emigAccum`(어제 남은 몫 + raw · raw 0 이면 비운다) → 정수 몫 `floor(쌓은 몫)` 만큼 한 사람씩 호스트 문(`_t1075Leave` → `_t1147Pick` · `walkToVillage`)을 부른다. 문마다 깎임: **(다)** 쌓은 몫 < 1 이라 내림으로 0 · **(가)** 받는 후보가 길(거리 — 교역로 4일 · 닿는 길)에서 하나도 안 닿음 · **(나)** 닿는 이웃은 있는데 행복 · 침상 · 곳간 문턱을 못 지남 · **(라)** 그 밖(0.25 멈춤 `t1205NeedOut` · 호스트 문 없음 · 후보가 있다고 되짚었는데 안 감). 상한 `N × POP_MAX_DELTA_PCT` 는 T1205 켬 길에서 걸리지 않는다(코드: `T1205_HAPPY` 이면 상한 줄을 안 탄다 — 아래 「코드 갈래」).\n');
md.push('후보 되짚음 = 시도 때(없으면 그날 앞) `_t1147Pick` 끔 세계 길을 읽기만 되짚은 갈래 수(ok = 받을 이웃 · 행복 = 떠나는 마을보다 안 행복 · 침상 · 곳간 · 멂 = 교역로 4일 밖/안 닿음).\n');
const sumRows = [];
for (const P of PICK) {
  if (!P._L) continue;
  const L = P._L;
  for (const [name, side] of L.targets) {
    const key = side ? `${name}_${P.run}` : name, rec = summary.vil[key]; if (!rec) continue;
    const T = rec.T;
    sumRows.push(`| ${name}${side ? '(곁)' : ''} | ${P.run} | ${rec.fz} | ${rec.empty == null ? '안 빔' : rec.empty} | ${rec.d0}~${rec.d1}(${T.days}) | ${R2(T.raw)} | ${T.rawDays} | ${R2(T.a1Max)} | ${T.floor0} | ${T.att}/${T.tookN} | ${T.way} | ${T.nH} | ${T.nBF} | ${T.mid} | ${T.need + T.nogo} | ${T.out} | ${T.fd} | ${T.h25}/${T.days} | ${T.hsDays} |`);
  }
}
md.push('## 창 안 합계(마을마다)\n');
md.push('| 마을 | 판 | 곳간 0 날 | 빈 날 | 창(날 수) | Σ raw(떠나려는 수 · 내림 전) | raw>0 인 날 | 쌓은 몫 최대 | (다) 쌓은 몫<1 날 | 시도/성공 | (가) 길 | (나) 행복 | (나) 침상·곳간 | (라) 후보 있는데 안 감 | (라) 0.25 멈춤·문 없음 | 떠난 수 | 굶어 죽음 | h ≥ 0.25 인 날 | 굶는 몫 hs>0 인 날 |\n|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
md.push(sumRows.join('\n'));
md.push('');
for (const P of PICK) {
  if (!P._L) continue;
  for (const [name, side] of P._L.targets) {
    const key = side ? `${name}_${P.run}` : name, rec = summary.vil[key]; if (!rec) continue;
    md.push(`## ${name}${side ? '(곁)' : ''} · ${P.run} — 곳간 0 날 ${rec.fz} · 빈 날 ${rec.empty == null ? '안 빔' : rec.empty}\n`);
    const ed = rec.empty != null ? rec.empty : rec.d1;
    const rows = rec.rows.filter((r) => r.d >= ed - 10 && r.d <= ed + (rec.empty != null ? 0 : 0));
    const fzRows = rec.rows.filter((r) => r.d >= rec.fz - 2 && r.d <= rec.fz + 12);
    const show = (arr, title) => { md.push(title + '\n'); md.push(HEAD); let pf = null; for (const r of arr) { md.push(dayLine(r, pf, null, null)); pf = r.fd0; } md.push(''); };
    show(fzRows, `곳간 0 날 앞 2일 ~ 뒤 12일(${rec.fz})`);
    show(rows, `빈 날 앞 열흘(${ed - 10} ~ ${ed})`);
    md.push(`전체 날마다 줄: \`탐침-${side ? name + '_' + P.run : name}.json\`\n`);
    delete rec.rows;
  }
}
fs.writeFileSync(path.join(OUT, '표-이탈문.md'), md.join('\n') + '\n');

// ── 표-큰마을.md : 같은 판들에서 사람 100 넘는 마을이 곳간 0 을 맞는 날 ──
mdBig.push('# T1620 표 — 큰 마을(곳간 0 날 사람 > 100) 의 이탈 문\n');
mdBig.push('같은 세 판에서 곳간 0 날(첫 날 > 60 · 곳간 < 1)에 사람이 100 을 넘는 마을. 창 = 곳간 0 날 − 5 ~ + 40(또는 빈 날). 작은 마을 일곱과 같은 탐침 · 같은 열.\n');
const bigRows = [];
for (const P of PICK) {
  if (!P._L) continue;
  const L = P._L, names = L.curve.names;
  const smallFz = [];
  for (const [name] of L.targets) { const vi = names.indexOf(name); const [fz] = fzDay(L.curve, vi); if (fz != null) smallFz.push([name, fz]); }
  for (let vi = 0; vi < names.length; vi++) {
    const [fz, pop] = fzDay(L.curve, vi); if (fz == null || !(pop > BIG_POP)) continue;
    const ed = emptyDay(L.curve, vi), d0 = Math.max(1, fz - 5), d1 = Math.min(400, ed != null ? ed : fz + 40);
    const { T, rows } = windowTable(L, names[vi], vi, d0, d1);
    // 끝 인구 · 최저 인구
    let minPop = 1e9; for (const [d, rr] of L.curve.days) if (d >= fz && d <= d1) minPop = Math.min(minPop, rr[vi][0]);
    const near = smallFz.length ? smallFz.map(([n, f]) => [n, Math.abs(f - fz)]).sort((a, b) => a[1] - b[1])[0] : null;
    bigRows.push({ run: P.run, name: names[vi], fz, pop, d0, d1, T, rows, minPop, near });
  }
}
mdBig.push('| 마을 | 판 | 곳간 0 날 | 그날 사람 | 창 | Σ raw | raw>0 날 | 쌓은 몫 최대 | 시도/성공 | (가) 길 | (나) 행복 | (나) 침상·곳간 | (라) | 떠난 수 | 굶어 죽음 | 창 안 최저 인구 | h ≥ 0.25 인 날 | 같은 판 가장 가까운 작은 마을 곳간 0 날 차 |\n|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
for (const b of bigRows) {
  const T = b.T;
  mdBig.push(`| ${b.name} | ${b.run} | ${b.fz} | ${b.pop} | ${b.d0}~${b.d1} | ${R2(T.raw)} | ${T.rawDays} | ${R2(T.a1Max)} | ${T.att}/${T.tookN} | ${T.way} | ${T.nH} | ${T.nBF} | ${T.mid + T.need + T.nogo} | ${T.out} | ${T.fd} | ${b.minPop} | ${T.h25}/${T.days} | ${b.near ? b.near[0] + ' ' + b.near[1] + '일' : '-'} |`);
  summary.big[b.run + ':' + b.name] = { fz: b.fz, pop: b.pop, T, minPop: b.minPop, near: b.near };
}
mdBig.push('');
// 자세히: 작은 마을 곳간 0 날과 가장 가까운 큰 마을 하나(판마다) + 가장 큰 사람
const detail = [];
for (const P of PICK) { const c = bigRows.filter((b) => b.run === P.run && b.near).sort((a, b) => a.near[1] - b.near[1])[0]; if (c) detail.push(c); }
for (const b of detail) {
  mdBig.push(`## ${b.name} · ${b.run} — 곳간 0 날 ${b.fz} · 사람 ${b.pop}(가장 가까운 작은 마을 ${b.near[0]} 와 ${b.near[1]}일 차)\n`);
  mdBig.push(HEAD); let pf = null; for (const r of b.rows.filter((r) => r.d <= b.fz + 25)) { mdBig.push(dayLine(r, pf, null, null)); pf = r.fd0; }
  mdBig.push('');
  const slim = b.rows.map((r) => ({ d: r.d, N: r.N, pop: r.pop, fe: r.fe, fs: r.fs, h: r.h, S: r.S, E: r.E, B: r.B, hs: r.hs, ht: r.ht, raw: r.raw, a0: r.a0, a1: r.a1, a2: r.a2, need: r.need, go: r.go, att: r.att, out: r.out, fd0: r.fd0, nd0: r.nd0, et0: r.et0, et1: r.et1, cand: r.cand ? { h0: r.cand.h0, cnt: r.cand.cnt, best: r.cand.best, near: (r.cand.near || []).slice(0, 3) } : null }));
  fs.writeFileSync(path.join(OUT, `탐침-큰마을-${b.name}_${b.run}.json`), JSON.stringify({ run: b.run, village: b.name, fz: b.fz, pop: b.pop, window: [b.d0, b.d1], total: b.T, rows: slim }));
}
fs.writeFileSync(path.join(OUT, '표-큰마을.md'), mdBig.join('\n') + '\n');
for (const k in summary.vil) delete summary.vil[k].rows;
fs.writeFileSync(path.join(OUT, '요약-탐침.json'), JSON.stringify(summary, null, 1));
console.log('끝 — 같음 ' + Object.values(summary.same).map((s) => s.run + ':' + s.ok).join(' ') + ' · 갈고리 어긋남 ' + hookAll.reduce((a, h) => a + h.mism.length, 0));
process.exit(failed ? 1 : 0);
