// (@regress 없음 — 러너 밖 · T1574 나무 표 둘 · 계측 JSON 만 읽는다)
// === scripts/t1574-wood2.js — 나무 공급자(농촌2 · 임업1) · 세계 나무 · 주석 쪽 마을 · 농촌11 남↔곳간 === 표-나무2.md · 요약-나무2.json
'use strict';
const fs = require('fs'), zlib = require('zlib'), path = require('path');
const OLD = process.argv[2] || '/root/t1574runs/old-1020', NEW = process.argv[3] || '/root/t1574runs/new-1020';
const OUT = process.argv[4] || path.join(__dirname, '..', '계측', 'T1574_2026-12-03');
const gz = (f) => JSON.parse(zlib.gunzipSync(fs.readFileSync(f)));
const ND = 400;
const load = (dir) => {
  const c = gz(path.join(dir, 'curve.json.gz')), t = gz(path.join(dir, 't1574.json.gz'));
  const nm0 = new Map(t.names.map((n, i) => [n, c.names[i]])), rn = (x) => x == null ? x : (nm0.get(x) || x);
  t.moves = t.moves.map((m) => [m[0], m[1], rn(m[2]), rn(m[3]), ...m.slice(4)]);
  const cur = [], tj = []; for (const [d, r] of c.days) cur[d] = r; for (const [d, r] of t.days) tj[d] = r;
  return { c, t, names: c.names, cur, tj, vi: new Map(c.names.map((n, i) => [n, i])) };
};
const R2 = [load(OLD), load(NEW)], names = R2[0].names, vi = R2[0].vi, N = names.length;
const IV = [[0, 30], [31, 60], [61, 90], [91, 120], [121, 180], [181, 270]];
const ivn = (i) => IV[i][0] + '–' + IV[i][1];
const f = (x, n) => x == null ? '-' : (typeof x !== 'number' ? String(x) : String(Math.round(x * 10 ** (n == null ? 1 : n)) / 10 ** (n == null ? 1 : n)));
const tbl = (h, rows) => '| ' + h.join(' | ') + ' |\n|' + h.map(() => '---').join('|') + '|\n' + rows.map((r) => '| ' + r.map((x) => String(x == null ? '' : x).replace(/\|/g, '\\|')).join(' | ') + ' |').join('\n') + '\n\n';
const pair = (fn) => fn(R2[0]) + ' ↔ ' + fn(R2[1]);
const wflows = R2.map((R) => { const o = []; for (const [d, r] of R.t.trades) { const s = r.sent || {}, b = r.bought || {}; if (s.res === 'wood') o.push({ d, from: r.from, to: r.to, amt: +s.amt || 0, kind: 's' }); if (b.res === 'wood') o.push({ d, from: r.to, to: r.from, amt: +b.amt || 0, kind: 'b' }); } return o; });
const pxAt = (R, v, d) => { let b = null; for (let x = 1; x <= d; x++) { const p = R.tj[x] && R.tj[x][v][2]; if (p) b = p; } return b; };
const woodAt = (R, v, d) => d === 0 ? (R.t.day0[v].storage.wood || 0) : R.cur[d][v][2];
const jobs = (R, v, d) => { if (d === 0) { const j = {}; for (const x of Object.values(R.t.day0[v].jobs)) j[x] = (j[x] || 0) + 1; return j; } return R.tj[d][v][0]; };
const jtxt = (j) => Object.entries(j).sort((a, b) => b[1] - a[1]).map(([k, n]) => k + n).join(' ');
const born = (R, nm, a, b) => R.t.moves.filter((m) => m[2] == null && m[3] === nm && m[0] > 1 && m[0] >= a && m[0] <= b).length;
const rcv = (k, nm, a, b) => wflows[k].filter((x) => x.to === nm && x.d >= a && x.d <= b).reduce((s, x) => s + x.amt, 0);
const snd = (k, nm, a, b) => wflows[k].filter((x) => x.from === nm && x.d >= a && x.d <= b).reduce((s, x) => s + x.amt, 0);
const top2 = (k, nm, a, b, dir) => { const m = {}; for (const x of wflows[k]) if (x[dir === 's' ? 'from' : 'to'] === nm && x.d >= a && x.d <= b) { const p = dir === 's' ? x.to : x.from; m[p] = (m[p] || 0) + x.amt; } return Object.entries(m).sort((p, q) => q[1] - p[1]).slice(0, 2).map(([p, n]) => p + ' ' + f(n)).join(', ') || '-'; };
const S = {}; let md = '# T1574 표 — 나무 둘 (옛 ↔ 새)\n\n구간 0–30 · 31–60 · 61–90 · 91–120 · 121–180 · 181–270. 나무 흐름 = 교역 행의 sent(wood) + 되보냄 bought(wood). 남은 나무 = Δ곳간 − 받은 + 보낸(= 벤 것 − 쓴 것 · 곳간 변화는 구간 끝 − 앞 구간 끝, 첫 구간은 날 0 스냅숏).\n\n';
// ---- A ----
md += '## A. 나무 공급자\n\n'; S.A = {};
for (const nm of ['농촌2', '임업1']) {
  const v = vi.get(nm); md += '### ' + nm + '\n\n'; S.A[nm] = {};
  const rows = []; for (let d = 0; d <= 200; d += 10) rows.push([d, pair((R) => d === 0 ? R.t.day0[v].pop : R.cur[d][v][0]), d === 0 ? '-' : pair((R) => born(R, nm, d - 9, d)), pair((R) => jtxt(jobs(R, v, d))), pair((R) => f(woodAt(R, v, d))), pair((R) => { const p = d ? pxAt(R, v, d) : null; return p ? f(p[1].wood, 2) : '-'; }), pair((R) => d === 0 ? f(R.t.day0[v].storage.food) : f(R.cur[d][v][1])), pair((R) => d === 0 ? '-' : f(R.tj[d][v][1], 3)), pair((R) => d === 0 ? '-' : R.cur[d][v][12])]);
  md += tbl(['날', '사람', '남(열흘)', '직업 전부', '나무 곳간', '값표 wood', '먹을 것', '행복', '밭 칸'], rows);
  const ir = IV.map(([a, b], i) => { const o = [ivn(i)]; const vals = [0, 1].map((k) => { const R = R2[k]; const s0 = a === 0 ? woodAt(R, v, 0) : woodAt(R, v, a - 1), s1 = woodAt(R, v, b); const r = rcv(k, nm, a, b), s = snd(k, nm, a, b); return { r, s, dS: s1 - s0, left: s1 - s0 - r + s }; }); S.A[nm][ivn(i)] = vals; return [ivn(i), f(vals[0].r) + ' ↔ ' + f(vals[1].r), f(vals[0].s) + ' ↔ ' + f(vals[1].s), top2(0, nm, a, b, 's') + ' ↔ ' + top2(1, nm, a, b, 's'), f(vals[0].dS) + ' ↔ ' + f(vals[1].dS), f(vals[0].left) + ' ↔ ' + f(vals[1].left)]; });
  md += tbl(['구간', '받은', '보낸', '보낸 상대 큰 둘', 'Δ곳간', '남은 나무'], ir);
  const lj = (R, d) => (jobs(R, v, d).lumberjack || 0); let fd = null; for (let d = 1; d <= ND; d++) if (lj(R2[0], d) !== lj(R2[1], d)) { fd = d; break; }
  S.A[nm].lumberFirstDiff = fd; md += 'lumberjack 수가 두 판에서 처음 갈린 날: **' + fd + '** (' + (fd ? lj(R2[0], fd) + ' ↔ ' + lj(R2[1], fd) : '') + ')\n\n';
  if (fd) { const rr = []; for (let k = 0; k < 2; k++) for (const j of R2[k].t.jobChanges) if (j[1] === nm && j[0] >= fd - 5 && j[0] <= fd && (j[3] === 'lumberjack' || j[4] === 'lumberjack')) rr.push([k ? '새' : '옛', j[0], j[2], j[3] + ' → ' + j[4]]); md += '앞 닷새 ~ 그날 lumberjack 관련 직업 바꿈:\n\n' + (rr.length ? tbl(['판', '날', 'id', '직업'], rr) : '없음 — 같은 마을 다른 직업 바꿈/남·이주로 갈림\n\n'); const rr2 = []; for (let k = 0; k < 2; k++) for (const j of R2[k].t.jobChanges) if (j[1] === nm && j[0] >= fd - 3 && j[0] <= fd) rr2.push([k ? '새' : '옛', j[0], j[2], j[3] + ' → ' + j[4]]); md += '같은 닷새의 직업 바꿈 전부(앞 사흘 ~ 그날):\n\n' + (rr2.length ? tbl(['판', '날', 'id', '직업'], rr2) : '없음\n\n'); }
  if (nm === '농촌2') {
    const O = R2[0]; let mn = Infinity; for (let d = 91; d <= 400; d++) mn = Math.min(mn, woodAt(O, v, d)); let last = 0; for (const x of wflows[0]) if (x.from === nm) last = Math.max(last, x.d);
    const lj = (d) => jobs(O, v, d).lumberjack || 0;
    const line = '옛 판 농촌2 나무: 마지막으로 보낸 날 ' + last + ' · 날 90/120/200 나무 곳간 ' + f(woodAt(O, v, 90)) + '/' + f(woodAt(O, v, 120)) + '/' + f(woodAt(O, v, 200)) + ' (날 91~400 최소 ' + f(mn) + ') · lumberjack 날 30/60/90/120/200 = ' + [30, 60, 90, 120, 200].map(lj).join('/') + ' · 사람 ' + [30, 60, 90, 120, 200].map((d) => O.cur[d][v][0]).join('/') + ' · 새 판 lumberjack ' + [30, 60, 90, 120, 200].map((d) => jobs(R2[1], v, d).lumberjack || 0).join('/') + ' · 새 곳간 ' + f(woodAt(R2[1], v, 90)) + '/' + f(woodAt(R2[1], v, 120)) + '/' + f(woodAt(R2[1], v, 200));
    md += '**한 줄**: ' + line + '\n\n'; S.A.line2 = line;
  }
}
// ---- B ----
md += '## B. 세계 나무\n\n'; S.B = {};
const rowsB = IV.map(([a, b], i) => {
  const sent = (k) => wflows[k].filter((x) => x.kind === 's' && x.d >= a && x.d <= b).reduce((s, x) => s + x.amt, 0);
  const stock = (k) => { let s = 0; for (let v = 0; v < N; v++) s += R2[k].cur[b][v][2]; return s; };
  const pxs = (k) => { const a2 = []; for (let v = 0; v < N; v++) { const p = pxAt(R2[k], v, b); if (p && typeof p[1].wood === 'number') a2.push(p[1].wood); } a2.sort((x, y) => x - y); return a2; };
  const hi = (k) => pxs(k).filter((x) => x > 700).length, med = (k) => { const q = pxs(k); return q.length ? q[q.length >> 1] : null; };
  S.B[ivn(i)] = { sent: [sent(0), sent(1)], stock: [stock(0), stock(1)], over700: [hi(0), hi(1)], median: [med(0), med(1)] };
  return [ivn(i), f(sent(0)) + ' ↔ ' + f(sent(1)), f(stock(0)) + ' ↔ ' + f(stock(1)), hi(0) + ' ↔ ' + hi(1), f(med(0), 2) + ' ↔ ' + f(med(1), 2)];
});
md += tbl(['구간(끝 날 기준)', '교역 나무 보낸 합', '곳간 나무 합(구간 끝 날)', '값표 wood > 700 마을 수', '값표 wood 가운데값'], rowsB);
// ---- C ----
md += '## C. 주석 쪽 마을\n\n'; S.C = {};
for (const nm of ['광산4', '어촌1', '어촌11', '광산5', '임업2']) {
  const v = vi.get(nm); md += '### ' + nm + '\n\n';
  md += tbl(['구간', '받은 나무', '보낸 나무'], IV.map(([a, b], i) => [ivn(i), f(rcv(0, nm, a, b)) + ' ↔ ' + f(rcv(1, nm, a, b)), f(snd(0, nm, a, b)) + ' ↔ ' + f(snd(1, nm, a, b))]));
  const D = [30, 60, 90, 120, 200], jc = (R, d, k) => jobs(R, v, d)[k] || 0;
  md += tbl(['칸', ...D.map((d) => '날 ' + d)], [['주석', ...D.map((d) => pair((R) => f(R.cur[d][v][3], 2)))], ['구리', ...D.map((d) => pair((R) => f(R.cur[d][v][4], 2)))], ['원석', ...D.map((d) => pair((R) => f(R.cur[d][v][5], 2)))], ['나무 곳간', ...D.map((d) => pair((R) => f(R.cur[d][v][2])))], ['청동 근접검', ...D.map((d) => pair((R) => f(R.cur[d][v][7], 2)))], ['smith', ...D.map((d) => pair((R) => jc(R, d, 'smith')))], ['miner', ...D.map((d) => pair((R) => jc(R, d, 'miner')))]]);
  S.C[nm] = { recv: IV.map(([a, b]) => [rcv(0, nm, a, b), rcv(1, nm, a, b)]), sent: IV.map(([a, b]) => [snd(0, nm, a, b), snd(1, nm, a, b)]) };
}
// ---- D ----
md += '## D. 농촌11 남 ↔ 먹을 것 곳간(날 100–190)\n\n'; const v11 = vi.get('농촌11'); S.D = [];
const rowsD = []; for (let d = 100; d <= 190; d += 10) { const fo = [0, 1].map((k) => R2[k].cur[d][v11][1]), fp = [0, 1].map((k) => R2[k].cur[d - 10][v11][1]), b = [0, 1].map((k) => born(R2[k], '농촌11', d - 9, d)); rowsD.push([d, f(fo[0]) + ' ↔ ' + f(fo[1]), f(fo[0] - fp[0]) + ' ↔ ' + f(fo[1] - fp[1]), b[0] + ' ↔ ' + b[1], pair((R) => R.cur[d][v11][0])]); S.D.push({ d, food: fo, dFood: [fo[0] - fp[0], fo[1] - fp[1]], born: b }); }
md += tbl(['날', '먹을 것', '열흘 Δ먹을 것', '남(열흘)', '사람'], rowsD);
const sh = S.D.filter((x) => x.dFood[1] < 0 && x.born[1] > 0); md += '새 판에서 곳간이 줄어드는데 남이 이어지는 열흘: ' + (sh.length ? sh.map((x) => x.d + '(Δ' + f(x.dFood[1]) + ' · 남 ' + x.born[1] + ')').join(', ') : '없음') + ' / 옛 판: ' + (S.D.filter((x) => x.dFood[0] < 0 && x.born[0] > 0).map((x) => x.d).join(', ') || '없음') + '\n';
fs.writeFileSync(path.join(OUT, '표-나무2.md'), md); fs.writeFileSync(path.join(OUT, '요약-나무2.json'), JSON.stringify(S, null, 1)); console.log('ok');
