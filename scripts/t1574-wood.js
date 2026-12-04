// (@regress 없음 — 러너 밖 · T1574 나무 표 · 계측 JSON 만 읽는다)
// === scripts/t1574-wood.js — T1574 나무 표(농촌11 · 농촌2 · 농촌21 · silver) — 같은 판 둘만 읽는다 ===
//   node scripts/t1574-wood.js [옛판] [새판] [나갈폴더] → 표-나무.md · 요약-나무.json. 이름 규약은 t1574-table.js 와 같다(날 0·날 1 옛 이름 → curve 이름).
'use strict';
const fs = require('fs'), zlib = require('zlib'), path = require('path');
const OLD = process.argv[2] || '/root/t1574runs/old-1020', NEW = process.argv[3] || '/root/t1574runs/new-1020';
const OUT = process.argv[4] || path.join(__dirname, '..', '계측', 'T1574_2026-12-03');
const gz = (f) => JSON.parse(zlib.gunzipSync(fs.readFileSync(f)));
const ND = 400, EPS = 1e-9;
const load = (dir) => {
  const c = gz(path.join(dir, 'curve.json.gz')), t = gz(path.join(dir, 't1574.json.gz'));
  const nm0 = new Map(t.names.map((n, i) => [n, c.names[i]])), rn = (x) => x == null ? x : (nm0.get(x) || x);
  t.moves = t.moves.map((m) => [m[0], m[1], rn(m[2]), rn(m[3]), ...m.slice(4)]);
  const cur = [], tj = []; for (const [d, r] of c.days) cur[d] = r; for (const [d, r] of t.days) tj[d] = r;
  return { c, t, names: c.names, cur, tj, vi: new Map(c.names.map((n, i) => [n, i])) };
};
const O = load(OLD), W = load(NEW), names = O.names, vi = O.vi;
const IV = [[0, 30], [31, 60], [61, 90], [91, 120], [121, 180], [181, 270], [271, 400]];
const iv = (d) => IV.findIndex(([a, b]) => d >= a && d <= b);
const ivn = (i) => IV[i][0] + '–' + IV[i][1];
const f = (x, n) => x == null ? '-' : (typeof x !== 'number' ? String(x) : String(Math.round(x * 10 ** (n == null ? 2 : n)) / 10 ** (n == null ? 2 : n)));
const tbl = (h, rows) => '| ' + h.join(' | ') + ' |\n|' + h.map(() => '---').join('|') + '|\n' + rows.map((r) => '| ' + r.map((x) => String(x == null ? '' : x).replace(/\|/g, '\\|')).join(' | ') + ' |').join('\n') + '\n\n';
const S = {}; let md = '# T1574 표 — 나무 (옛 ↔ 새)\n\n구간 0–30 · 31–60 · 61–90 · 91–120 · 121–180 · 181–270 · 271–400. "받은 나무" = 교역 행에서 그 마을이 받은 쪽(sent 로 받음 + 되보냄 bought 로 받음). 값 = pAtTo 를 양으로 가중한 평균(sent 만 있다).\n\n';
// 나무 흐름: {d, from, to, amt, pf, pt, kind}  — kind sent: from→to 로 sent 가 감 · bought: to→from 으로 bought 가 감
const flows = (R, res) => { const o = []; for (const [d, r] of R.t.trades) { const s = r.sent || {}, b = r.bought || {};
  if (res.has(s.res)) o.push({ d, res: s.res, from: r.from, to: r.to, amt: +s.amt || 0, pf: s.pAtFrom, pt: s.pAtTo, kind: 'sent' });
  if (res.has(b.res)) o.push({ d, res: b.res, from: r.to, to: r.from, amt: +b.amt || 0, pf: null, pt: null, kind: 'bought' }); } return o; };
const WOOD = new Set(['wood']);
const FW = [flows(O, WOOD), flows(W, WOOD)];
const recvBy = (fl, v, a, b) => { const m = {}; for (const x of fl) if (x.to === v && x.d >= a && x.d <= b) { const o = m[x.from] || (m[x.from] = { amt: 0, wt: 0, ws: 0 }); o.amt += x.amt; if (x.kind === 'sent') { o.wt += x.amt * x.pt; o.ws += x.amt; } } return m; };
const fmtM = (m) => Object.entries(m).sort((a, b) => b[1].amt - a[1].amt).slice(0, 6).map(([k, o]) => k + ' ' + f(o.amt, 1) + (o.ws ? '(p' + f(o.wt / o.ws, 2) + ')' : '')).join(', ') || '-';
const sumM = (m) => Object.values(m).reduce((s, o) => s + o.amt, 0);
const rowTxt = (x) => x.from + '→' + x.to + ' ' + x.res + ' ' + f(x.amt) + (x.kind === 'sent' ? ' pF ' + f(x.pf, 3) + ' pT ' + f(x.pt, 3) : ' (되보냄)');
// ---- 1 ----
md += '## 1. 농촌11 이 받은 나무\n\n';
S.w11 = {};
md += tbl(['구간', '받은 합 옛 ↔ 새', '보낸 마을(양·값) 옛', '보낸 마을(양·값) 새'], IV.map(([a, b], i) => { const x = recvBy(FW[0], '농촌11', a, b), y = recvBy(FW[1], '농촌11', a, b); S.w11[ivn(i)] = [sumM(x), sumM(y)]; return [ivn(i), f(sumM(x), 1) + ' ↔ ' + f(sumM(y), 1), fmtM(x), fmtM(y)]; }));
const day2 = (R, k) => { const m = {}; for (const x of FW[k]) if (x.from === '농촌2' && x.to === '농촌11') (m[x.d] || (m[x.d] = [])).push(rowTxt(x)); return m; };
const d2a = day2(O, 0), d2b = day2(W, 1); let fd = null;
for (let d = 1; d <= ND; d++) if (JSON.stringify(d2a[d] || []) !== JSON.stringify(d2b[d] || [])) { fd = d; break; }
S.fd2to11 = fd; md += '농촌2 → 농촌11 나무 교역이 두 판에서 처음 갈린 날: **' + fd + '**\n\n';
const rows2 = (k, d) => FW[k].filter((x) => x.d === d && x.from === '농촌2').map((x) => rowTxt(x));
if (fd != null) { const rr = []; for (let d = Math.max(1, fd - 3); d <= Math.min(ND, fd + 3); d++) { rr.push([d, '옛', rows2(0, d).join(' / ') || '없음']); rr.push([d, '새', rows2(1, d).join(' / ') || '없음']); } md += '그날 앞뒤 사흘 농촌2 가 보낸 나무 교역 행 전부:\n\n' + tbl(['날', '판', '행(상대 · 양 · pAtFrom · pAtTo)'], rr); }
// ---- 2 ----
md += '## 2. 농촌2 가 보낸 나무\n\n'; S.w2 = {};
const sentBy = (fl, v, a, b) => { const m = {}; for (const x of fl) if (x.from === v && x.d >= a && x.d <= b) { const o = m[x.to] || (m[x.to] = { amt: 0, wt: 0, ws: 0 }); o.amt += x.amt; if (x.kind === 'sent') { o.wt += x.amt * x.pt; o.ws += x.amt; } } return m; };
md += tbl(['구간', '보낸 합 옛 ↔ 새', '상대(양) 옛', '상대(양) 새'], IV.map(([a, b], i) => { const x = sentBy(FW[0], '농촌2', a, b), y = sentBy(FW[1], '농촌2', a, b); return [ivn(i), f(sumM(x), 1) + ' ↔ ' + f(sumM(y), 1), fmtM(x), fmtM(y)]; }));
const totO = sentBy(FW[0], '농촌2', 0, ND), totN = sentBy(FW[1], '농촌2', 0, ND);
const allp = [...new Set([...Object.keys(totO), ...Object.keys(totN)])];
md += '상대 마을별 전 구간(옛 ↔ 새): ' + allp.sort((a, b) => ((totO[b] || { amt: 0 }).amt) - ((totO[a] || { amt: 0 }).amt)).slice(0, 12).map((k) => k + ' ' + f((totO[k] || { amt: 0 }).amt, 1) + '↔' + f((totN[k] || { amt: 0 }).amt, 1)).join(', ') + '\n\n';
const top3 = allp.filter((k) => (totN[k] || { amt: 0 }).amt < (totO[k] || { amt: 0 }).amt).sort((a, b) => (totO[b].amt - (totN[b] || { amt: 0 }).amt) - (totO[a].amt - (totN[a] || { amt: 0 }).amt)).slice(0, 3);
// 옛에서 가장 많이 받은 셋(새에서 덜 받은 마을 중) = Δ 큰 순이 아니라 옛 양 큰 순
const top3b = allp.filter((k) => totO[k] && (totN[k] || { amt: 0 }).amt < totO[k].amt).sort((a, b) => totO[b].amt - totO[a].amt).slice(0, 3);
S.w2.top3 = top3b;
const landDiff = (v) => { const a = O.c.land[v], b = W.c.land[v], o = []; for (const k of Object.keys(a)) if (k !== 'nb' && Math.abs(a[k] - b[k]) > EPS) o.push(k + ' ' + f(a[k]) + '→' + f(b[k])); return o; };
const pxAt = (R, v, d) => { let b = null; for (let x = 1; x <= d; x++) { const p = R.tj[x] && R.tj[x][v][2]; if (p) b = p; } return b; };
const DS = [0, 30, 60, 90, 120];
const jtxt = (R, v, d) => { let j; if (d === 0) { j = {}; for (const x of Object.values(R.t.day0[v].jobs)) j[x] = (j[x] || 0) + 1; } else j = R.tj[d][v][0]; return Object.entries(j).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, n]) => k + n).join(' '); };
for (const nm of top3b) {
  const v = vi.get(nm), ld = landDiff(v);
  md += '### ' + nm + ' — 옛 ' + f(totO[nm].amt, 1) + ' ↔ 새 ' + f((totN[nm] || { amt: 0 }).amt, 1) + ' · 땅 바뀐 마을: ' + (ld.length ? '예 (' + ld.join(', ') + ')' : '아니오') + '\n\n';
  const g = (fn) => DS.map((d) => fn(O, d) + ' ↔ ' + fn(W, d));
  const st = (R, d, k) => R.t.day0[v].storage[k] || 0;
  md += tbl(['칸', ...DS.map((d) => '날 ' + d)], [
    ['사람', ...g((R, d) => d === 0 ? R.t.day0[v].pop : R.cur[d][v][0])],
    ['값표 wood', ...g((R, d) => { const p = d === 0 ? null : pxAt(R, v, d); return p ? f(p[1].wood, 2) : '-'; })],
    ['나무 곳간', ...g((R, d) => d === 0 ? f(st(R, d, 'wood'), 1) : f(R.cur[d][v][2], 1))],
    ['주석 곳간', ...g((R, d) => d === 0 ? f(st(R, d, 'ore_tin'), 2) + '(ore_tin)' : f(R.cur[d][v][3], 2))],
    ['구리 곳간', ...g((R, d) => d === 0 ? f(st(R, d, 'ore_copper'), 2) + '(ore_copper)' : f(R.cur[d][v][4], 2))],
    ['원석 곳간', ...g((R, d) => d === 0 ? '-' : f(R.cur[d][v][5], 2))],
    ['청동 근접검', ...g((R, d) => d === 0 ? '-' : f(R.cur[d][v][7], 2))],
    ['직업(큰 넷)', ...g((R, d) => jtxt(R, v, d))],
  ]);
  md += '이 마을이 받은 나무(구간별 보낸 마을) — 옛 / 새:\n\n' + tbl(['구간', '옛', '새'], IV.map(([a, b], i) => [ivn(i), fmtM(recvBy(FW[0], nm, a, b)), fmtM(recvBy(FW[1], nm, a, b))]));
  S.w2[nm] = { land: ld, recvNew: IV.map(([a, b]) => sumM(recvBy(FW[1], nm, a, b))), recvOld: IV.map(([a, b]) => sumM(recvBy(FW[0], nm, a, b))) };
}
// ---- 3 ----
md += '## 3. 농촌11 열흘마다\n\n'; const v11 = vi.get('농촌11');
const bornDays = (R) => R.t.moves.filter((m) => m[2] == null && m[3] === '농촌11' && m[0] > 1);
const bo = bornDays(O), bn = bornDays(W);
let fb = null; { const a = {}, b = {}; for (const m of bo) a[m[0]] = (a[m[0]] || 0) + 1; for (const m of bn) b[m[0]] = (b[m[0]] || 0) + 1; for (let d = 2; d <= ND; d++) if ((a[d] || 0) !== (b[d] || 0)) { fb = d; break; } S.firstBornDiff = fb; }
const bornIn = (R, a, b) => R.t.moves.filter((m) => m[2] == null && m[3] === '농촌11' && m[0] > Math.max(1, a - 1) && m[0] <= b && m[0] > 1).length;
const rows3 = []; for (let d = 0; d <= 200; d += 10) {
  const X = (R, fn) => fn(R);
  rows3.push([d, ...[[(R) => d === 0 ? R.t.day0[v11].pop : R.cur[d][v11][0]], [(R) => d === 0 ? '-' : bornIn(R, d - 9, d)], [(R) => d === 0 ? f(R.t.day0[v11].storage.wood, 1) : f(R.cur[d][v11][2], 1)], [(R) => { const p = d === 0 ? null : pxAt(R, v11, d); return p ? f(p[1].wood, 2) : '-'; }], [(R) => d === 0 ? f(R.t.day0[v11].storage.food, 1) : f(R.cur[d][v11][1], 1)], [(R) => d === 0 ? '-' : f(R.tj[d][v11][1], 3)], [(R) => d === 0 ? '-' : R.cur[d][v11][12]]].map(([fn]) => X(O, fn) + ' ↔ ' + X(W, fn))]);
}
md += '남(그 열흘 새 id · 날 1 재부여 뺌)이 두 판에서 처음 갈린 날: **' + fb + '**\n\n' + tbl(['날', '사람', '남(열흘)', '나무 곳간', '값표 wood', '먹을 것', '행복', '밭 칸'], rows3);
const hk = (o) => Object.keys(o).filter((k) => /hous|dwell|shelter|home|주거|집/i.test(k));
const hs = [...new Set([...Object.keys(O.t.day0[v11].storage), ...(O.tj[1][v11][2] ? Object.keys(O.tj[1][v11][2][1]) : [])])].filter((k) => /hous|dwell|shelter|home/i.test(k));
md += '집/주거 칸: ' + (hs.length ? hs.join(',') : '없음') + ' (날 0 스냅숏 곳간 · 값표 · 직업 칸 · curve 21칸에 house/housing 꼴 없음)\n\n';
// ---- 4 ----
md += '## 4. 농촌11 이 받은 먹을 것\n\n';
const FOOD = new Set([...O.c.edible, 'food', 'cooked_food', 'millet', 'sorghum', 'oats', 'rye', 'buckwheat', 'corn', 'potato', 'sweet_potato', 'soybean', 'meat_beef', 'meat_pork', 'meat_game', 'dried_fish', 'dried_fruit', 'smoked_meat', 'pickled_veg', 'bread', 'kimchi', 'nuts', 'egg', 'cheese', 'milk', 'honey', 'cod', 'herring', 'sardine', 'anchovy', 'trout', 'carp', 'pollock', 'squid', 'octopus', 'abalone', 'lobster']);
const FF = [flows(O, FOOD), flows(W, FOOD)];
const resSet = new Set([...FF[0], ...FF[1]].filter((x) => x.to === '농촌11').map((x) => x.res));
const tot = (k, res, a, b) => FF[k].filter((x) => x.to === '농촌11' && x.res === res && x.d >= a && x.d <= b).reduce((s, x) => s + x.amt, 0);
const rs = [...resSet].sort((a, b) => (tot(1, b, 0, ND) + tot(0, b, 0, ND)) - (tot(1, a, 0, ND) + tot(0, a, 0, ND)));
md += tbl(['품목', ...IV.map(([a, b], i) => ivn(i)), '합'], rs.map((r) => [r, ...IV.map(([a, b]) => f(tot(0, r, a, b), 1) + ' ↔ ' + f(tot(1, r, a, b), 1)), f(tot(0, r, 0, ND), 1) + ' ↔ ' + f(tot(1, r, 0, ND), 1)]).concat([['합', ...IV.map(([a, b]) => f(rs.reduce((s, r) => s + tot(0, r, a, b), 0), 1) + ' ↔ ' + f(rs.reduce((s, r) => s + tot(1, r, a, b), 0), 1)), '']]));
S.food11 = Object.fromEntries(rs.map((r) => [r, [tot(0, r, 0, ND), tot(1, r, 0, ND)]]));
// ---- 5 ----
md += '## 5. 농촌21\n\n'; const v21 = vi.get('농촌21');
md += tbl(['날', '사람 옛 ↔ 새'], [60, 120, 150, 200, 300, 400].map((d) => [d, O.cur[d][v21][0] + ' ↔ ' + W.cur[d][v21][0]]));
md += tbl(['구간', '받은 나무 옛 ↔ 새', '보낸 마을 큰 둘 옛', '새', '남 옛 ↔ 새'], IV.map(([a, b], i) => { const x = recvBy(FW[0], '농촌21', a, b), y = recvBy(FW[1], '농촌21', a, b); const t2 = (m) => Object.entries(m).sort((p, q) => q[1].amt - p[1].amt).slice(0, 2).map(([k, o]) => k + ' ' + f(o.amt, 1)).join(', ') || '-'; const bn2 = (R) => R.t.moves.filter((m) => m[2] == null && m[3] === '농촌21' && m[0] > 1 && m[0] >= a && m[0] <= b).length; return [ivn(i), f(sumM(x), 1) + ' ↔ ' + f(sumM(y), 1), t2(x), t2(y), bn2(O) + ' ↔ ' + bn2(W)]; }));
const floor = (R) => { for (let d = 1; d <= ND; d++) if (R.cur[d][v21][1] < 1) return d; return null; };
md += '농촌21 곳간 처음 바닥(먹을 것 < 1) 날: 옛 ' + floor(O) + ' ↔ 새 ' + floor(W) + '\n\n'; S.floor21 = [floor(O), floor(W)];
// ---- 6 ----
md += '## 6. 값표 silver\n\n';
let best = null; for (let d = 1; d <= ND && !best; d++) { const hit = []; for (let v = 0; v < names.length; v++) { const a = O.tj[d][v][2], b = W.tj[d][v][2]; if (a && b && a[0] === b[0] && Math.abs(a[1].silver - b[1].silver) > EPS) hit.push([names[v], a[0], a[1].silver, b[1].silver]); } if (hit.length) best = { d, hit }; }
S.silverFirst = best;
md += '값표 silver 가 처음 갈린 날 **' + (best ? best.d : '없음') + '** — 마을 ' + (best ? best.hit.map((h) => h[0] + '(캐시날 ' + h[1] + ' ' + f(h[2], 3) + '↔' + f(h[3], 3) + ')').join(', ') : '') + '\n\n';
const sil = (R) => R.t.trades.filter(([d, r]) => (r.sent && r.sent.res === 'silver') || (r.bought && r.bought.res === 'silver'));
const so = sil(O), sn = sil(W);
const day0Sil = names.filter((n, v) => (O.t.day0[v].storage.silver || 0) || (W.t.day0[v].storage.silver || 0));
md += '- 날 0 스냅숏 곳간에 silver 칸: ' + (day0Sil.length ? day0Sil.join(',') : '없음(곳간 칸 15종에 silver 없음)') + '\n- 교역 행에 silver 가 나온 수: 옛 ' + so.length + ' · 새 ' + sn.length + (so.length + sn.length ? ' · 처음 ' + (so[0] || sn[0])[0] + '날' : '') + '\n';
const sg = {}; for (const R of [O, W]) { for (const m of R.t.trades) { /* 1:1 */ } }
// silver 값이 갈린 날 이전, 날마다 silver·값표 다른 마을이 있는 곳 · 값표 silver 값 날 1 같은가
md += '- 값표 silver 가 날 1 에 두 판에서 같은 마을 수: ' + names.filter((n, v) => O.tj[1][v][2] && W.tj[1][v][2] && Math.abs(O.tj[1][v][2][1].silver - W.tj[1][v][2][1].silver) < EPS).length + ' / ' + names.length + '\n';
md += '- 판단: silver 를 가진 마을의 곳간은 관찰기가 안 적는다(곳간 칸 = food · wood · stone · ore_* · tool · weapon · herb · clothes) → silver 곳간의 첫 갈림은 **못 함**.\n';
fs.writeFileSync(path.join(OUT, '표-나무.md'), md); fs.writeFileSync(path.join(OUT, '요약-나무.json'), JSON.stringify(S, null, 1)); console.log('ok');
