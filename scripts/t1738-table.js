#!/usr/bin/env node
// (@regress 없음 — 러너 밖 · T1738 표 기계 · 제품 무변)
// node scripts/t1738-table.js world <t1308 폴더>            — 마디 조각 seg-*.json.t1696.json(마을 장부)을 이어 해마다 · 50날 덩이 표
// node scripts/t1738-table.js pair <끔 폴더> <켬 폴더> <S>   — 날 S 뒤 마디(seg-*.json.t1738.json 날 줄 + t1696 청동 줄)로 50날 덩이 끔 ↔ 켬
'use strict';
const fs = require('fs'), path = require('path');
const segFiles = (dir, kind) => fs.readdirSync(dir).map((f) => f.match(new RegExp(`^seg-(\\d+)\\.json\\.${kind}\\.json$`))).filter(Boolean).map((m) => [+m[1], path.join(dir, m[0])]).sort((a, b) => a[0] - b[0]);
const f0 = (x, n = 0) => (x == null || !isFinite(x)) ? '—' : Number(x).toLocaleString('en-US', { maximumFractionDigits: n, minimumFractionDigits: n });
const [mode, ...A] = process.argv.slice(2);

// 마을 장부 → 날마다(사람 · 빈 마을 · Σ굶어 죽음 누계) + 덩이마다(출생 · 굶는 마을-날 · 곳간 날치 합 · 사람-날)
function world(dir, from = 0) {
  const day = new Map(), blk = new Map(); const cast = new Map();
  let prevLast = null;
  for (const [s, f] of segFiles(dir, 't1696')) {
    if (s < from) continue;
    const o = JSON.parse(fs.readFileSync(f, 'utf8'));
    const names = Object.keys(o.ledger || {});
    // 날마다
    const ds = new Set(); for (const n of names) o.ledger[n].pop.forEach((x, d) => { if (x != null && d > s) ds.add(d); });   // JSON 배열의 빈 칸은 null
    const sorted = [...ds].sort((a, b) => a - b);
    let base = 0;   // 누계 칸이 재기동에 0 으로 서면(앞 마디 끝보다 작으면) 앞 마디 끝 값을 더한다
    if (prevLast != null && sorted.length) { const fdFirst = names.reduce((a, n) => a + (o.ledger[n].fd[sorted[0]] || 0), 0); if (fdFirst < prevLast) base = prevLast; }
    for (const d of sorted) { if (d <= s) continue;
      let pop = 0, ev = 0, fd = 0; for (const n of names) { const L = o.ledger[n]; const p = L.pop[d]; if (p == null) continue; pop += p; if (!p) ev++; fd += L.fd[d] || 0; }
      day.set(d, { pop, ev, fd: fd + base }); }
    if (sorted.length) prevLast = day.get(sorted[sorted.length - 1]) ? day.get(sorted[sorted.length - 1]).fd : prevLast;
    // 덩이
    for (const n of names) (o.ledger[n].blk || []).forEach((X, b) => { if (!X) return; const B = blk.get(b) || { born: 0, starveD: 0, starvePD: 0, foodDaySum: 0, vd: 0, pd: 0 };
      B.born += X.born; B.starveD += X.starveD; B.starvePD += X.starvePD; B.foodDaySum += X.foodDaySum; B.pd += X.pd; blk.set(b, B); });
    for (const r of o.days || []) { if (r[0] <= s) continue; cast.set(r[0], { bz: r[7], bzV: r[9], stone: r[15], cu: r[8], miner: r[4], ore: r[1] }); }
  }
  return { day, blk, cast };
}
function rangeStats(W, a, b) {   // 날 a ~ b(끝 포함)
  let fd0 = null, fd1 = null, popEnd = null, evMax = 0, evEnd = null, bz = 0, stone = 0, bzVD = 0;
  const prev = W.day.get(a - 1); fd0 = prev ? prev.fd : 0;
  for (let d = a; d <= b; d++) { const x = W.day.get(d); if (!x) continue; fd1 = x.fd; popEnd = x.pop; evEnd = x.ev; evMax = Math.max(evMax, x.ev);
    const c = W.cast.get(d); if (c) { bz += c.bz || 0; stone += c.stone || 0; bzVD += c.bzV || 0; } }
  const ca = W.cast.get(a), cb = W.cast.get(b);
  return { fd: fd1 != null ? fd1 - fd0 : null, popEnd, evEnd, evMax, bz, stone, bzVD, minerA: ca ? ca.miner : null, minerB: cb ? cb.miner : null, oreA: ca ? ca.ore : null, oreB: cb ? cb.ore : null };
}
if (mode === 'world') {
  const W = world(A[0]);
  const out = [];
  out.push('| 날 | 사람(끝) | 출생 | 굶어 죽음 | 굶는 사람이 있던 마을-날 | 굶는 사람-날 | 빈 마을(끝 · 가장 많을 때) | 세계 곳간 날치(마을 평균) |', '|---|---|---|---|---|---|---|---|');
  const row = (lab, a, b) => { const r = rangeStats(W, a, b); let born = 0, sd = 0, sp = 0, fs_ = 0, n = 0;
    for (const [k, B] of W.blk) { const lo = k * 50 + 1, hi = k * 50 + 50; if (lo >= a && hi <= b) { born += B.born; sd += B.starveD; sp += B.starvePD; fs_ += B.foodDaySum; n += 51 * 50; } }
    out.push(`| ${lab} | ${f0(r.popEnd)} | ${f0(born)} | ${f0(r.fd)} | ${f0(sd)} | ${f0(sp)} | ${r.evEnd} · ${r.evMax} | ${f0(fs_ / n, 1)} |`); };
  row('해 1(1 ~ 350)', 1, 350); row('해 2(351 ~ 700)', 351, 700); row('701 ~ 730(출생 · 마을-날 · 곳간은 덩이 701 ~ 750 이라 빈칸)', 701, 730);
  const y = [[1, 365], [366, 730]].map(([a, b]) => rangeStats(W, a, b));
  out.push('', `날 줄로 365날 해: 굶어 죽음 해 1(1 ~ 365) ${f0(y[0].fd)} · 해 2(366 ~ 730) ${f0(y[1].fd)} · 사람 날 365 ${f0(y[0].popEnd)} · 날 730 ${f0(y[1].popEnd)}`);
  out.push('', '50날 덩이:', '', out[0], out[1]);
  const last = Math.max(...W.day.keys());
  for (let a = 1; a <= last; a += 50) row(`${a} ~ ${Math.min(a + 49, last)}`, a, Math.min(a + 49, last));
  console.log(out.join('\n'));
} else if (mode === 'pair') {
  const S = +A[2];
  const rd = (dir) => { const rows = []; for (const [s, f] of segFiles(dir, 't1738')) { if (s < S) continue; const o = JSON.parse(fs.readFileSync(f, 'utf8')); for (const r of o.rows) if (r[0] > s && (!rows.length || r[0] > rows[rows.length - 1][0])) rows.push(r); } return rows; };
  const R = [rd(A[0]), rd(A[1])], Wc = [world(A[0], S), world(A[1], S)];
  const span = (rows, a, b) => { const x = rows.filter((r) => r[0] >= a && r[0] <= b); if (!x.length) return null; const pre = rows.find((r) => r[0] === a - 1);
    const fdBase = pre ? pre[5] : null; let born = 0, sv = 0, fe = 0; for (const r of x) { born += r[2] || 0; sv += r[3]; fe += r[9]; }
    const e = x[x.length - 1]; return { pop: e[1], born, fd: fdBase != null ? e[5] - fdBase : null, sv, ev: e[4], evMax: Math.max(...x.map((r) => r[4])), fe: fe / x.length, n: x.length, emig: pre ? e[8] - pre[8] : null }; };
  const out = ['| 날 | 사람(끝) | 출생 | 굶어 죽음 | 굶는 사람이 있던 마을-날 | 빈 마을(끝 · 가장 많을 때) | 세계 곳간 날치 | 청동 부음 ※ | 청동 부은 마을-날 ※ | 석검 ※ | 광부(첫날 · 끝날) ※ | 원석 곳간(첫날 · 끝날) ※ |', '|---|---|---|---|---|---|---|---|---|---|---|---|'];
  const last = Math.min(R[0].length ? R[0][R[0].length - 1][0] : 0, R[1].length ? R[1][R[1].length - 1][0] : 0);
  const line = (lab, a, b) => { const x = R.map((r) => span(r, a, b)), c = Wc.map((w) => rangeStats(w, a, b)); if (!x[0] || !x[1]) return;
    const p = (k, n = 0) => `${f0(x[0][k], n)} → ${f0(x[1][k], n)}`; const q = (k, n = 0) => `${f0(c[0][k], n)} → ${f0(c[1][k], n)}`;
    out.push(`| ${lab} | ${p('pop')} | ${p('born')} | ${p('fd')} | ${p('sv')} | ${x[0].ev} · ${x[0].evMax} → ${x[1].ev} · ${x[1].evMax} | ${p('fe', 1)} | ${q('bz', 1)} | ${q('bzVD')} | ${q('stone', 1)} | ${f0(c[0].minerA)} · ${f0(c[0].minerB)} → ${f0(c[1].minerA)} · ${f0(c[1].minerB)} | ${f0(c[0].oreA, 1)} · ${f0(c[0].oreB, 1)} → ${f0(c[1].oreA, 1)} · ${f0(c[1].oreB, 1)} |`); };
  for (let a = S + 2; a <= last; a += 50) line(`${a} ~ ${Math.min(a + 49, last)}`, a, Math.min(a + 49, last));
  line(`합 ${S + 2} ~ ${last}`, S + 2, last);
  console.log(`(날 ${S + 1} 은 마디 첫날이라 출생 · 굶어 죽음 기준이 없어 ${S + 2} 부터 — 끔 → 켬)\n`);
  console.log(out.join('\n'));
  console.log('\n※ 광부 없는 판틀(서버 기준선 판틀 · 몸 1 · 하루 250 ms — S2 T1737: 광부에게 몸이 없고 식 문 · 일괄 문이 닫혀 캔 원석 0 · 청동은 부팅 원석 + 교역뿐). 이 열들은 같은 판틀끼리 맞대기로만 읽는다.');
}
