'use strict';
// 읽기만. 사용: node 계측/T1606_2026-12-04/table-t1606.js > 계측/T1606_2026-12-04/table.txt  (T1560 table-t1560.js 에서 갈라옴 · 3 팔 × 3 시드)
const fs = require('fs'), path = require('path');
const RUN = path.join(__dirname, 'runs');
const zlib = require('zlib');
const rd = (f) => { try { return JSON.parse(fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : zlib.gunzipSync(fs.readFileSync(f + '.gz')).toString()); } catch (e) { return null; } };
const SEEDS = [1020, 7, 42], ALLM = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const ARMS = [['off', 'T1560 끔'], ['t1560', 'T1560 켬(계단)'], ['on', 'T1606 켬(매끈)']];
const nm = (a, s) => `t1606-${a}-${s}`;
const Y = (a, s) => rd(path.join(RUN, `yield-${nm(a, s)}-${s}.json`));
const C = (a, s) => rd(path.join(RUN, `t1547-${nm(a, s)}-${s}.json`));
const G = (a, s) => rd(path.join(RUN, `t1606-${nm(a, s)}-${s}.json`));
const f = (x, n = 1) => (x == null || !isFinite(x)) ? '-' : (+x).toFixed(n);
const sum = (a) => a.reduce((p, c) => p + c, 0), avg = (a) => a.length ? sum(a) / a.length : NaN;
const out = []; const P = (s = '') => out.push(s);
const T = (head, rows) => { P('| ' + head.join(' | ') + ' |'); P('|' + head.map(() => '---').join('|') + '|'); for (const r of rows) P('| ' + r.join(' | ') + ' |'); P(); };
const GO_H = 250 * 8 / 1015 * 650 * 3500 / 2450;
function farm(y) { const o = { bd: 0, wd: 0, delG: 0 }; for (const m of ALLM) { const r = y.mon[m] && y.mon[m].farmer; if (!r) continue; o.bd += r.bd || 0; o.wd += r.wd || 0; o.delG += r.delG || 0; } return o; }
function row(a, s) {
  const y = Y(a, s); if (!y) return null; const m = farm(y), D = y.days, L = D[D.length - 1], yrs = m.bd / 365;
  const peak = Math.max(...D.map((d) => d.pop)), hung = Math.max(...D.map((d) => d.hungry || 0));
  return { y, done: y.lastDay >= 400, H: m.delG / yrs, wd: m.wd / yrs, pop: L.pop, peak, hung, empty: L.empty, vills: L.vills, farmers: (L.jobs || {}).farmer || 0, cells: L.cells, err: y.err, last: y.lastDay };
}
P('# T1606 표 (읽기만 · table-t1606.js)'); P();
P('## ① 한 해 거둠 · 일한 날 · 끝 인구 · 빈 마을 · 농부 수 — 팔 × 시드 (400 날 끝)');
const rows = [], AV = {};
for (const [a, n] of ARMS) {
  const rs = []; for (const s of SEEDS) { const r = row(a, s); if (!r) continue; rs.push(r);
    rows.push([n, s, f(r.H, 0), f(r.wd, 0), r.pop, f(100 * (1 - r.pop / r.peak), 1) + ' %', r.hung, r.empty + ' / ' + r.vills, r.farmers, r.cells, r.done ? '-' : '미끝 ' + r.last + '날', r.err ? 'ERR' : '-']); }
  AV[a] = rs; if (rs.length > 1) rows.push([n, '평균', f(avg(rs.map((r) => r.H)), 0), f(avg(rs.map((r) => r.wd)), 0), f(avg(rs.map((r) => r.pop)), 0), f(avg(rs.map((r) => 100 * (1 - r.pop / r.peak))), 1) + ' %', f(avg(rs.map((r) => r.hung)), 1), f(avg(rs.map((r) => r.empty)), 1), f(avg(rs.map((r) => r.farmers)), 0), f(avg(rs.map((r) => r.cells)), 0), '', '']);
}
T(['팔', '시드', '한 해 거둠/농부 (고증 ' + f(GO_H, 0) + ')', '일한 날/해 (고증 250)', '끝 인구', '인구 끔비(꼭대기→끝)', '굶주림 최대(hungry)', '빈 마을', '농부 수', '일군 땅 칸(farmSet)', '미끝', '오류'], rows);
P('굶어 죽은 수를 세는 곳은 관찰기에 없다 — 굶주림 최대(hungry) · 끔비 · 끝 인구로 갈음한다.'); P();
P('## ② 개간 고름 비율 · 개간 완료 칸 — 계절별(시드 합)');
const SEA = [['겨울', [12, 1, 2]], ['봄', [3, 4, 5]], ['여름', [6, 7, 8]], ['가을', [9, 10, 11]], ['한 해', ALLM]];
const r2 = [];
for (const [a, n] of ARMS) for (const [sn, ms] of SEA) {
  let cl = 0, fl = 0, cc = 0, k = 0; for (const s of SEEDS) { const c = C(a, s), t = c && c.t1560; if (!t) continue; k++; for (const m of ms) { const p = t.pick && t.pick[m]; if (p) { cl += p.clear; fl += p.field; } cc += (t.cleared && t.cleared[m]) || 0; } }
  if (k) r2.push([n, sn, k, cl, fl, f(cl + fl ? 100 * cl / (cl + fl) : NaN, 1) + ' %', cc]);
}
T(['팔', '계절', '시드 수', '개간 고름', '밭일 고름', '개간 비율', '개간 완료 칸'], r2);
P('## ③ 겨울 서 있는 농부 % (농부 몸-날 중 "밭 안 부름 · 걷기만 · 집" 몫, 12 ~ 2월, 시드 합)');
const r3 = [];
for (const [a, n] of ARMS) { let bd = 0, st = 0, k = 0, wk = 0; for (const s of SEEDS) { const c = C(a, s); if (!c) continue; k++; for (const m of [12, 1, 2]) { const r = c.mon[m]; if (!r) continue; bd += r.bd; wk += (r.cls['일함'] || 0) + (r.cls['개간'] || 0); st += (r.cls['밭 안 부름'] || 0); } }
  if (k) r3.push([n, k, bd, f(100 * wk / bd, 1) + ' %', f(100 * st / bd, 1) + ' %']); }
T(['팔', '시드 수', '농부 몸-날', '일 · 개간', '밭 안 부름(서 있음)'], r3);
P('## ④ T1606 켬 — 문이 막은 몫 (달별 합 · 시드 합) 과 문의 값');
const r4 = [];
for (const s of SEEDS) { const g = G('on', s); if (!g) continue; let cl = 0, fo = 0, ha = 0, vf = 0; for (const m in g.gate) { cl += g.gate[m].clear; fo += g.gate[m].food; ha += g.gate[m].hand; vf += g.gate[m].vf; } const n = cl + fo + ha + vf;
  let sf = 0, sh = 0, nn = 0; for (const m in (g.gain || {})) { const q = g.gain[m]; sf += q.sf; sh += q.sh; nn += q.n; }
  const sm = g.samp || []; const af = avg(sm.map((x) => x[2])), ah = avg(sm.map((x) => x[3]));
  r4.push([s, g.lastDay, cl, fo, ha, vf, f(n ? 100 * fo / n : NaN, 1) + ' %', f(n ? 100 * ha / n : NaN, 1) + ' %', f(af, 2), f(ah, 2)]); }
T(['시드', '관찰 날', '개간 이김', '식량 문', '손 문', 'v_f ≥ v_c', '식량 문 몫', '손 문 몫', 'gFood 평균(마을-날)', 'gHand 평균(마을-날)'], r4);
console.log(out.join('\n'));
