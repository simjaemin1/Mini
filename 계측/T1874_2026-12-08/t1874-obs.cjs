'use strict';
// @harness-only  T1874 관찰기(읽기만 · 값 무변): 마을마다 날마다 — 사람 · fe/N · 그날 slack(제품 식 그대로 다시 셈: 켬 = t1874Line · 끔 = 계단) · 바람 _t958Want · 주거 · 지은 침상 _mapBeds ·
//   집 칸 수 · 굶어 죽음 누계 · 통나무 곳간 → T1874_OUT(jsonl · 날마다 한 줄). 서버 존(zone.js) 아이에서만.
const fs = require('fs');
const OUT = process.env.T1874_OUT;
if (!OUT || !/zone\.js$/.test(String(process.argv[1] || ''))) return;
const find = (re) => { for (const k of Object.keys(require.cache)) if (re.test(k)) return require.cache[k].exports; return null; };
let V = null, E = null, dPrev = null;
function slackOf(fe, N) { if (!(N > 0)) return null; return E.T1874_SLACK_LINE ? E.t1874Line(fe, N, 25, 40) : (fe > N * 40 ? 1.0 : (fe > N * 25 ? 0.5 : 0.15)); }
function snap(st, d) {
  const vil = new Map(); for (const x of (st.villages || [])) if (x.econ) vil.set(x.econ, x);
  const rows = {};
  for (const v of st.world.villages) {
    const N = (v.npcs || []).length, fe = E.totalFoodEquivalent(v), x = vil.get(v);
    rows[v.name] = [N, N ? +(fe / N).toFixed(2) : null, slackOf(fe, N) == null ? null : +slackOf(fe, N).toFixed(4), v._t958Want != null ? +(+v._t958Want).toFixed(3) : null,
      v.housing != null ? +(+v.housing).toFixed(2) : null, v._mapBeds != null ? +v._mapBeds : null, x && x._houseCells ? x._houseCells.length : null, v._fdDeadTot | 0, +((v.storage && v.storage.wood) || 0).toFixed(1)];
  }
  fs.appendFileSync(OUT, JSON.stringify({ d, r: rows }) + '\n');
}
const t = setInterval(() => {
  if (!V) V = find(/[\\/]server[\\/]villages\.js$/); if (!E) E = find(/[\\/]sim[\\/]economy-sim\.js$/);
  if (!V || !E || !V.__t1551) return; const st = V.__t1551.st(); if (!st || !st.ready || !st.world) return;
  const d = st.world.day | 0;
  if (dPrev == null) { fs.appendFileSync(OUT, JSON.stringify({ cols: ['n', 'feN', 'slack', 'want', 'housing', 'beds', 'cells', 'fd', 'wood'], on: !!E.T1874_SLACK_LINE }) + '\n'); }
  if (d === dPrev) return; dPrev = d; try { snap(st, d); } catch (e) { fs.appendFileSync(OUT, JSON.stringify({ d, err: e.message }) + '\n'); }
}, 15);
t.unref && t.unref();
