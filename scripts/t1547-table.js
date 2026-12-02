'use strict';
// (@regress 없음 — 러너 밖 · T1547 표) 사용: node scripts/t1547-table.js <계측폴더> > table.txt  (읽기만)
const fs = require('fs'), path = require('path');
const D = path.resolve(process.argv[2] || '계측/T1547_2026-11-30');
const RUN = path.join(D, 'run', 'runs');
const rd = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return null; } };
const Y = (tag, s) => rd(path.join(RUN, `yield-${tag}-${s}-${s}.json`));
const C = (tag, s) => rd(path.join(RUN, `t1547-${tag}-${s}-${s}.json`));
const f = (x, n = 1) => (x == null || !isFinite(x)) ? '-' : (+x).toFixed(n);
const out = []; const P = (s = '') => out.push(s);
const T = (head, rows) => { P('| ' + head.join(' | ') + ' |'); P('|' + head.map(() => '---').join('|') + '|'); for (const r of rows) P('| ' + r.join(' | ') + ' |'); P(); };
const SEEDS = [1020, 7, 42], ALLM = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const ARMS = [['mw-obs', '몸(자 켠 · 팔 없음)'], ['mwD', '일한 날만 (T1547_DAYS)'], ['mwA', '한 칸 시간 ×0.424 + 일한 날 + 칸당 ×1.23'], ['off-obs', '끈 판(자·걸음 시계 없음 · 관찰기만)']];
const GO_H = 250 * 8 / 1015 * 650 * 3500 / 2450;   // 고증 한 해 거둠(식량등가) 1,830 대
function sumFarmer(y) {
  const o = { bd: 0, wd: 0, delG: 0 };
  for (const m of ALLM) { const r = y.mon[m] && y.mon[m].farmer; if (!r) continue; o.bd += r.bd || 0; o.wd += r.wd || 0; o.delG += r.delG || 0; }
  return o;
}
function arm(tag, s) {
  const y = Y(tag, s); if (!y) return null;
  const m = sumFarmer(y); if (!m.wd && !m.delG) m.bd = NaN; const yrs = m.bd / 365, L = y.days[y.days.length - 1];
  const jobs = L.jobs || {}, pop = L.pop;
  return { y, H: m.delG / yrs, D: m.wd / yrs, wdPct: 100 * m.wd / m.bd, pop, empty: L.empty, vills: L.vills, jobs, fshare: 100 * (jobs.farmer || 0) / pop, cells: L.cells, fd: L.fd, err: y.err, lastDay: y.lastDay };
}
P('# T1547 표 (스크립트 `scripts/t1547-table.js` · 읽기만)'); P();
P('## ① 한 사람 한 해 거둠(식량등가 = 하루치) · 농부 몫 · 인구 · 빈 마을 — 팔 × 시드 (400 날 끝)');
const AV = {};
for (const [tag, nm] of ARMS) {
  const rows = []; const acc = [];
  for (const s of SEEDS) { const a = arm(tag, s); if (!a) { rows.push([nm, s, '(없음)']); continue; } acc.push(a);
    rows.push([nm, s, f(a.H, 0), f(a.H / 365, 2), f(a.D, 0), f(a.wdPct, 1) + ' %', f(a.fshare, 1) + ' %', a.pop, a.empty + ' / ' + a.vills, f(a.fd, 2), a.err ? 'ERR' : '-']); }
  if (acc.length) { const mean = (k) => acc.reduce((t, a) => t + a[k], 0) / acc.length; AV[tag] = { H: mean('H'), fshare: mean('fshare'), pop: mean('pop'), empty: mean('empty'), D: mean('D'), wdPct: mean('wdPct'), n: acc.length };
    rows.push([nm, '평균', f(AV[tag].H, 0), f(AV[tag].H / 365, 2), f(AV[tag].D, 0), f(AV[tag].wdPct, 1) + ' %', f(AV[tag].fshare, 1) + ' %', f(AV[tag].pop, 0), f(AV[tag].empty, 1), '', '']); }
  T(['팔', '시드', '한 해 거둠/농부', '먹이는 사람 수', '일한 날/해', '일한 몸-날 %', '농부 몫', '끝 인구', '빈 마을', '곳간 식량등가/인', '오류'], rows);
}
P('고증 한 해 거둠 = ' + f(GO_H, 0) + ' (250 날 × 8 h ÷ 1,015 h/ha × 650 kg/ha × 3,500 ÷ 2,450). 몸 → 팔: ' + ARMS.slice(0, 3).map(([t, n]) => AV[t] ? n + ' ' + f(AV[t].H, 0) : null).filter(Boolean).join(' → ') + '.'); P();
P('## ② 풀려난 일손은 어느 일로 — 끝 날 직업별 사람 수(시드 평균) · 몸 대비 차');
{
  const jobsAll = new Set(); const M = {};
  for (const [tag] of ARMS) { const acc = SEEDS.map((s) => arm(tag, s)).filter(Boolean); if (!acc.length) continue; M[tag] = {}; for (const a of acc) for (const j in a.jobs) { jobsAll.add(j); M[tag][j] = (M[tag][j] || 0) + a.jobs[j] / acc.length; } }
  const js = [...jobsAll].sort(); const base = M['mw-obs'] || {};
  T(['팔', ...js.map((j) => j + ' (몸 대비)')], ARMS.filter(([t]) => M[t]).map(([t, n]) => [n, ...js.map((j) => f(M[t][j] || 0, 1) + (t === 'mw-obs' ? '' : ' (' + ((M[t][j] || 0) - (base[j] || 0) >= 0 ? '+' : '') + f((M[t][j] || 0) - (base[j] || 0), 1) + ')'))]));
}
P('## ③ 일한 날이 왜 낮나 — 농부 몸-날 분류 (밭이 안 부르나 · 다른 일로 끌려가나) · 시드 합');
const SEA = [['겨울(12 ~ 2월)', [12, 1, 2]], ['봄(3 ~ 5월)', [3, 4, 5]], ['여름(6 ~ 8월)', [6, 7, 8]], ['가을(9 ~ 11월)', [9, 10, 11]], ['한 해', ALLM]];
for (const [tag, nm] of ARMS.slice(0, 2)) {
  const cs = SEEDS.map((s) => C(tag, s)).filter(Boolean); if (!cs.length) continue;
  const cl = new Set(); for (const c of cs) for (const m of ALLM) { const r = c.mon[m]; if (r) for (const k in r.cls) cl.add(k); }
  const ks = ['일함', ...[...cl].filter((k) => k !== '일함').sort()];
  P('### ' + nm + ' — ' + cs.length + ' 시드 합(몸-날 %)');
  T(['계절', '농부 몸-날', ...ks], SEA.map(([n, ms]) => { let bd = 0; const v = {}; for (const c of cs) for (const m of ms) { const r = c.mon[m]; if (!r) continue; bd += r.bd; for (const k in r.cls) v[k] = (v[k] || 0) + r.cls[k]; } return [n, bd, ...ks.map((k) => f(100 * (v[k] || 0) / Math.max(1, bd), 1))]; }));
}
P('분류 우선순위: 일함 > 개간 > 건축 > 출근만 > 곳간(운반·저장) > 밭 안 부름(할 칸 없음 · 걷기 순찰) > 걷기만 > 집(휴식·취침) > 그 밖. **밭 안 부름 = 밭이 농부를 안 부름 · 개간·건축·곳간 = 다른 일로 끌려감.**'); P();
P('## ④ 끈 판 같음 — 관찰기 있음(off-obs) ↔ 없음(off-bare) runHash');
{
  const hash = (tag) => { const j = rd(path.join(RUN, tag + '.json')); const m = j ? JSON.stringify(j).match(/"runHash":"([0-9a-f]+)"/g) : null; return m ? m.join(' ').replace(/"runHash":/g, '').replace(/"/g, '') : null; };
  const rows = SEEDS.map((s) => { const a = hash('off-obs-' + s), b = hash('off-bare-' + s); return [s, a || '-', b || '-', a && b ? (a === b ? '같음' : '다름') : '미완']; });
  T(['시드', 'off-obs', 'off-bare', '판정'], rows);
}
console.log(out.join('\n'));
