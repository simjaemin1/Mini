'use strict';
// (@regress 없음 — 러너 밖 · T1541 진단 표 · 판 자료만 읽는다)
// node 계측/T1541_2026-11-30/도구/diag-table.js <판 폴더>  — ap.age.jsonl(날마다 캐시 쌍 전부 ↔ 새 A*) · ap.legs.jsonl(다리) 를 표로
const fs = require('fs'), path = require('path');
const D = process.argv[2];
const rd = (f) => { const p = path.join(D, f); return fs.existsSync(p) ? fs.readFileSync(p, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []; };
const q = (a, p) => (a.length ? a[Math.min(a.length - 1, Math.floor(p * (a.length - 1)))] : null);
const pct = (x) => (x == null ? '—' : (x * 100).toFixed(3) + '%');
const age = rd('ap.age.jsonl');
const out = { days: [] };
let allLoss = [];
for (const o of age) {
  const C = o.cols, ix = (k) => C.indexOf(k), R = o.rows;
  let n = 0, cellDiff = 0, nodeDiff = 0, costDiff = 0, worse = 0, better = 0, blk = 0, dayOld = 0, dayOldCell = 0, dayOldCost = 0;
  const rel = [], relDayOld = [], lossW = [];
  for (const r of R) {
    const cNow = r[ix('cNow')], cFresh = r[ix('cFresh')]; if (cFresh == null) continue;
    n++;
    const sc = r[ix('sameCells')], sn = r[ix('sameNodes')], d = cNow - cFresh, dug = r[ix('dug')], uses = r[ix('uses')];
    if (!sc) cellDiff++; if (!sn) nodeDiff++; if (d !== 0) costDiff++; if (d > 0) worse++; if (d < 0) better++; if (r[ix('blk')]) blk++;
    rel.push(d / cFresh);
    const old = dug >= 0 && dug <= o.d - 1;
    if (old) { dayOld++; if (!sc) dayOldCell++; if (d !== 0) dayOldCost++; relDayOld.push(d / cFresh); }
    lossW.push({ key: r[0], loss: Math.max(0, d), uses, w: Math.max(0, d) * uses });
  }
  rel.sort((a, b) => a - b); relDayOld.sort((a, b) => a - b);
  const pos = rel.filter((x) => x > 0);
  lossW.sort((a, b) => b.w - a.w);
  const tot = lossW.reduce((s, x) => s + x.w, 0), used = lossW.filter((x) => x.uses > 0).length;
  let acc = 0, k50 = 0, k90 = 0; for (let i = 0; i < lossW.length; i++) { acc += lossW[i].w; if (!k50 && acc >= tot * 0.5) k50 = i + 1; if (!k90 && acc >= tot * 0.9) { k90 = i + 1; break; } }
  out.days.push({ d: o.d, n, cellDiff, nodeDiff, costDiff, worse, better, blk, relMed: q(rel, 0.5), relP90: q(rel, 0.9), relMax: q(rel, 1), relMin: q(rel, 0), posMed: q(pos, 0.5), posP90: q(pos, 0.9),
    dayOld, dayOldCell, dayOldCost, used, lossTot: tot, k50, k90, top: lossW.slice(0, 3).map((x) => [x.key, x.loss, x.uses]) });
  allLoss.push(tot);
}
for (const x of out.days) console.log(`날 ${x.d} · 쌍 ${x.n} · 칸 다름 ${x.cellDiff}(${pct(x.cellDiff / x.n)}) · 노드 다름 ${x.nodeDiff} · 품 다름 ${x.costDiff}(${pct(x.costDiff / x.n)}) · 캐시 길이 더 비쌈 ${x.worse} · 더 쌈 ${x.better} · 막힘 ${x.blk}` +
  ` · 품 차(새 길 대비) 가운데 ${pct(x.relMed)} · 열에 아홉 ${pct(x.relP90)} · 가장 큼 ${pct(x.relMax)} · 가장 작음 ${pct(x.relMin)} · (비싼 길만 가운데 ${pct(x.posMed)} · 열에 아홉 ${pct(x.posP90)})` +
  ` · 하루 지난 길 ${x.dayOld}(칸 다름 ${x.dayOldCell} · 품 다름 ${x.dayOldCost}) · 다닌 길 ${x.used} · 낡음(품 차 × 다닌 수) 합 ${x.lossTot} · 반을 내는 길 ${x.k50} · 아홉 할 ${x.k90} · 큰 셋 ${JSON.stringify(x.top)}`);
const legs = rd('ap.legs.jsonl');
const byDay = new Map();
for (const L of legs) { const [d, key, ph, dug, cNow, cFresh] = L; const o = byDay.get(d) || { n: 0, eff: 0, nf: 0, effC: 0, effF: 0, stale: 0, loss: 0 }; o.n++; o.eff += cNow; if (cFresh != null) { o.nf++; o.effC += cNow; o.effF += cFresh; if (cNow > cFresh) { o.stale++; o.loss += cNow - cFresh; } } byDay.set(d, o); }
let T = { n: 0, eff: 0, nf: 0, effC: 0, effF: 0, stale: 0, loss: 0 };
for (const [d, o] of [...byDay].sort((a, b) => a[0] - b[0])) { for (const k in T) T[k] += o[k]; }
console.log(`다리 ${T.n} · 걸은 품 합 ${T.eff} · 새 길과 맞댄 다리 ${T.nf} · 걸은 품 ${T.effC} ↔ 새 길 품 ${T.effF} (${pct(T.effF ? (T.effC - T.effF) / T.effF : null)}) · 낡은 다리 ${T.stale} · 손해 합 ${T.loss}`);
fs.writeFileSync(path.join(D, 'diag-table.json'), JSON.stringify({ days: out.days, legs: T }, null, 1));
