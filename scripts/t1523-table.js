'use strict';
// (@regress 없음 — 러너 밖 · T1523 표) 사용: node scripts/t1523-table.js <계측폴더> > table.txt  (읽기만)
const fs = require('fs'), path = require('path');
const D = path.resolve(process.argv[2] || '계측/T1523_2026-11-28');
const RUN = path.join(D, 'run', 'runs'), LAB = path.join(D, 'lab');
const ROOT = path.resolve(__dirname, '..');
const V1 = require(path.join(ROOT, 'sim', 'economy-sim'));
const rd = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return null; } };
const Y = (tag, seed) => rd(path.join(RUN, `yield-${tag}-${seed}.json`));
const f = (x, n = 1) => (x == null || !isFinite(x)) ? '-' : (+x).toFixed(n);
const out = [];
const P = (s = '') => out.push(s);
const T = (head, rows) => { P('| ' + head.join(' | ') + ' |'); P('|' + head.map(() => '---').join('|') + '|'); for (const r of rows) P('| ' + r.join(' | ') + ' |'); P(); };
const SEAS = [['봄 3-5', [3, 4, 5]], ['여름 6-8', [6, 7, 8]], ['가을 9-11', [9, 10, 11]], ['겨울 12-2', [12, 1, 2]]];
const DAY_KCAL = 2450, KCAL_KG = 3500, CELL_M2 = 250;
// ── 합치기
function sumRows(y, J, months) {
  const o = { bd: 0, wd: 0, hd: 0, walkPx: 0, work: 0, actMin: 0, harvN: 0, harvU: 0, assignN: 0, assignPx: 0, ggN: 0, ggPx: 0, ggHand: 0, delN: 0, delU: 0, delG: 0, tripN: 0, pickN: 0, capStep: 0, step: 0, days: 0, acts: {}, crop: {} };
  for (const m of months) { const r = y && y.mon[m] && y.mon[m][J]; if (!r) continue; for (const k in o) { if (k === 'acts' || k === 'crop') continue; o[k] += r[k] || 0; } for (const l in r.acts) o.acts[l] = (o.acts[l] || 0) + r.acts[l]; for (const c in r.crop) { const q = o.crop[c] || (o.crop[c] = [0, 0]); q[0] += r.crop[c][0]; q[1] += r.crop[c][1]; } }
  return o;
}
const ALLM = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const minOf = (y, ms) => ms / ((y.dayMs || 1) / 1440);   // 실 ms → 게임 분(그날 ms ÷ 1,440)
const sumDays = (y, key, a, b) => (y.days || []).filter((d) => d.d >= (a || 1) && d.d <= (b || 1e9)).reduce((s, d) => s + (d.jobs ? (key === 'jobsF' ? d.jobs.farmer : d.jobs.forager) : 0), 0);
// ── 일괄 끈 세계(farm 몫 = food · wheat · rice · barley)
function batchFarm(y) {
  const S = y.prod.sum, sub = { food: S.food || 0, wheat: S.wheat || 0, rice: S.rice || 0, barley: S.barley || 0 };
  let fe = 0; try { fe = V1.totalFoodProductionEquivalent(sub, null); } catch (e) { fe = NaN; }
  const fd = sumDays(y, 'jobsF'), last = y.days[y.days.length - 1] || {};
  const tk = y.days.reduce((s, d) => s + (d.tk || 0), 0);
  return { fe, fd, yrs: fd / 365, feYr: fe / (fd / 365), cells: last.cells, farmers: last.jobs && last.jobs.farmer, tkYr: tk / (fd / 365), fdays: y.days.length };
}
// ───────────────────────────────────────────────────────────────────────────────
P('# T1523 표 — 농부 · 채집꾼 한 사람 한 해 (스크립트 `scripts/t1523-table.js` 가 계측 폴더에서 냄 · 읽기만)');
P();
for (const seed of [1020, 7]) {
  const lab = rd(path.join(LAB, `farm-${seed}.json`)), off = Y('off-obs-' + seed, seed) || (seed === 1020 ? Y('off-obs-1020', 1020) : null), mw = Y('mw-' + seed, seed);
  P(`## ① 한 사람 한 해 — 시드 ${seed} (400날 ⇒ 한 해 = 365 농부-날 · 열 넷 줄은 \`→\` 로 풀이)`);
  const L = lab && lab.world8, rows = [];
  const labYr = L ? L.fDays / 365 : null;
  let labA = null; try { const t = fs.readFileSync(path.join(LAB, `farm-${seed}.out`), 'utf8'); const mm = t.match(/ⓐ 일감 — 파종 ([\d,]+) · 수확 ([\d,]+) · 물대기 ([\d,]+) · 김매기 ([\d,]+) · 방제 ([\d,]+)/); if (mm) labA = mm.slice(1).map((x) => +x.replace(/,/g, '')); } catch (e) {}
  const labTasks = labA ? labA.reduce((a, b) => a + b, 0) : null;
  const b = off ? batchFarm(off) : null;
  const m = mw ? sumRows(mw, 'farmer', ALLM) : null;
  const myrs = m ? m.bd / 365 : null;
  const mwFe = m ? m.delG : null;   // 곳간에 든 식량(econ 단위 = 하루치)
  // 고증
  const hoursYr = 250 * 8, ha = hoursYr / 1015, cells = ha * 10000 / CELL_M2;
  const go = (kg) => ha * kg * KCAL_KG / DAY_KCAL;
  const lo = go(500), mid = go(650), hi = go(1130);
  rows.push(['밭 칸(한 사람이 보는)', L ? f(L.cells / (L.fDays / 400), 1) + ' (끝 칸 ÷ 평균 농부)' : '-', b ? f(b.cells / b.farmers, 1) + ' (끝 날)' : '-', mw ? (() => { const l = mw.days[mw.days.length - 1]; return f(l.cells / l.jobs.farmer, 1) + ' (끝 날)'; })() : '-', f(cells, 0) + ' (= ' + f(ha, 2) + ' ha ÷ 250 m²)']);
  rows.push(['심은 씨(파종 건수) / 해', labA ? f(labA[0] / labYr, 1) : '-', '-', m ? f((m.acts['파종'] || 0) / myrs, 1) + ' 번(몸-해)' : '-', f(cells, 0) + ' 칸 한 번씩 이상']);
  rows.push(['일 건수 / 해', labTasks != null ? f(labTasks / labYr, 0) + ' (파종 · 수확 · 물 · 김 · 방제 합 · 수확 ' + f(labA[1] / labYr, 1) + ')' : '-', b ? f(b.tkYr, 0) : '-', m ? f(m.work / myrs, 0) : '-', '-']);
  rows.push(['일한 날 / 해', labTasks != null ? f(labTasks / 202 / labYr, 1) + ' (건수 ÷ 랩 하루 처리 202)' : '-', b ? f(b.tkYr / 84, 1) + ' (건수 ÷ 84 = 하루 예산)' : '-', m ? f(m.wd / myrs, 1) : '-', f(hoursYr / 8, 0) + ' (8 시간 × 250 날 가정)']);
  rows.push(['거둠(식량등가 · 하루치 2,450 kcal) / 해', labYr ? f(L.foodEq / labYr, 1) : '-', b ? f(b.feYr, 1) : '-', m ? f(mwFe / myrs, 1) : '-', f(lo, 0) + ' ~ ' + f(hi, 0) + ' (중 ' + f(mid, 0) + ')']);
  rows.push(['먹이는 사람 수(÷ 365)', labYr ? f(L.foodEq / labYr / 365, 3) : '-', b ? f(b.feYr / 365, 3) : '-', m ? f(mwFe / myrs / 365, 3) : '-', f(lo / 365, 1) + ' ~ ' + f(hi / 365, 1)]);
  T(['한 사람 한 해', '① 랩', '② 일괄(끈 세계)', '③ 몸(mw)', '④ 고증'], rows);
  P('고증식: 일 시간 = 250 날 × 8 시간 = 2,000 시간(가정) ÷ 1,015 시간/ha(van Heemst · `villages.js` 15763 `_T1221_HA_H`) = ' + f(ha, 2) + ' ha × kg/ha(조 · 기장 500~800 · 벼 320~1,130 · `crops.js` `T1221_KG_HA`; 위 줄은 500 · 650 · 1,130) × 3,500 kcal/kg(`kcal.js` 48) ÷ 2,450.');
  P();
}


// ── ② 몸의 하루 — 철마다 (mw = 농부 · ffx = 채집)
function dayTable(tag, seed, J) {
  const y = Y(tag, seed); if (!y) { P(`(${tag}-${seed} 판 없음)`); P(); return; }
  const rows = [];
  for (const [nm, ms] of SEAS.concat([['한 해 전체', ALLM]])) {
    const r = sumRows(y, J, ms); if (!r.bd) continue;
    const gm = (x) => minOf(y, x);
    if (J === 'farmer') rows.push([nm, f(r.bd / (r.days || 1), 0), f(100 * r.wd / r.bd, 1) + ' %', f(r.work / Math.max(1, r.wd), 2), f(gm(r.actMin) / Math.max(1, r.work), 0), f(r.assignPx / Math.max(1, r.assignN) / 32, 1), f(r.harvN / Math.max(1, r.wd), 2), f(r.harvU / Math.max(1, r.harvN), 2), f(r.harvU / Math.max(1, r.wd), 2), f(r.ggHand / Math.max(1, r.ggN), 2), f(r.ggPx / Math.max(1, r.ggN) / 32, 1), f(r.ggN / r.bd, 3), f(r.walkPx / r.bd / 32, 0), f(r.delG / Math.max(1, r.wd), 2)]);
    else rows.push([nm, f(r.bd / (r.days || 1), 0), f(100 * r.wd / r.bd, 1) + ' %', f(r.pickN / Math.max(1, r.wd), 2), f(r.delU / Math.max(1, r.delN), 2), f(r.ggHand / Math.max(1, r.ggN), 2), f(r.ggPx / Math.max(1, r.ggN) / 32, 1), f(r.ggN / r.bd, 3), f(r.walkPx / r.bd / 32, 0), f(r.delG / Math.max(1, r.wd), 2), f(100 * r.capStep / Math.max(1, r.step), 2) + ' %']);
  }
  if (J === 'farmer') T(['철', '몸 수/날', '일한 몸-날 %', '일 번/일한 날', '한 번 일 분(게임)', '밭까지 걸음 m', '수확 번/일한 날', '한 번 수확 단위', '단위/일한 날', '곳간행 때 손 수', '곳간까지 m', '곳간행/몸-날', '걸음 m/몸-날', '곳간에 든 식량등가/일한 날'], rows);
  else T(['철', '몸 수/날', '일한 몸-날 %', '딴 번/일한 날', '한 번 귀환 단위', '곳간행 손 수', '곳간까지 m', '곳간행/몸-날', '걸음 m/몸-날', '곳간에 든 식량등가/일한 날', '수요 문에 막힌 틱 %'], rows);
}
for (const seed of [1020, 7]) { P(`## ② 농부 몸의 하루 — 철마다 · 시드 ${seed} (mw = \`T1243_FARM_ON\` + \`T1499_VCLOCK_WALK\` + \`T1502_ACT_FIX\`)`); dayTable('mw-' + seed, seed, 'farmer'); }
{
  const y = Y('mw-1020', 1020);
  if (y) {
    P('## ②-ⓑ 일마다 걸리는 시간 · 몸 한 해(시드 1020)');
    const rows = [], tot = { n: 0, m: 0 };
    for (const l in y.cost) { const c = y.cost[l], gm = minOf(y, c.min); rows.push([l, c.n, f(gm / c.n, 1), f(gm / 60, 0)]); }
    T(['일', '번(몸 · 한 해)', '한 번 분(게임)', '합 시간'], rows);
    const m = sumRows(y, 'farmer', ALLM);
    P('작물별 수확(몸 · 한 해): 번 · 단위 · 한 번 단위');
    T(['작물', '번', '단위', '한 번 단위'], Object.entries(m.crop).sort((a, b) => b[1][1] - a[1][1]).slice(0, 14).map(([c, q]) => [c, q[0], q[1], f(q[1] / q[0], 2)]));
    P(`3.8 단위의 식: 한 번 수확 단위(\`_t368Item\` villages.js 15435~15441 = floor(harvestUnits(작물; 물 supply 5 · 마름 1; 비옥 자리) × 품질 q)) × 일한 몸-날 하나의 수확 번 수 = ${f(m.harvU / Math.max(1, m.harvN), 3)} × ${f(m.harvN / Math.max(1, m.wd), 3)} = ${f(m.harvU / Math.max(1, m.wd), 3)} 단위/일한 몸-날 (T1502 깔때기 mw-1020 = 3.814)`);
    P();
  }
}
// ── ③ 일괄이 가정한 몸의 하루
{
  P('## ③ 일괄이 가정한 몸의 하루 ↔ 몸이 할 수 있는 양');
  const o = Y('off-obs-1020', 1020), y = Y('mw-1020', 1020);
  const b = o ? batchFarm(o) : null, m = y ? sumRows(y, 'farmer', ALLM) : null;
  const budget = Math.max(1, Math.round((600000 * 0.7 / 1000) / 5));
  const rows = [];
  rows.push(['하루 예산(일괄 · 농부 1인)', `${budget} 칸 일 = round(하루 ms × 낮 비율 ÷ 1000 ÷ \`LIFE_TASK_SEC\`) = round(600000 × 0.7 ÷ 1000 ÷ 5.0) (villages.js 15521 · 15526)`]);
  rows.push(['일괄 한 칸 일의 값', '건수 1 = 한 번 수확(`T100_K` 식 · econ 입구) — 몸의 시간 · 걸음 · 손 없음']);
  rows.push(['실제 일괄 처리(끈 세계 · 농부 1인 · 하루)', b ? f(b.tkYr / 365, 2) + ' 건/날 (끈 세계의 마을 `_dTk` 합 ÷ 농부-날)' : '-']);
  rows.push(['몸 · 일한 날 하나', m ? f(m.work / Math.max(1, m.wd), 2) + ' 번 · ' + f(minOf(y, m.actMin) / Math.max(1, m.wd), 0) + ' 분(게임 · 일에 머문 시간) · ' + f(m.walkPx / m.bd / 32 * (m.bd / Math.max(1, m.wd)), 0) + ' m 걸음' : '-']);
  rows.push(['배수(예산 ÷ 몸의 일한 날 일 번 수)', m ? f(budget / Math.max(1e-9, m.work / Math.max(1, m.wd)), 1) + ' 배' : '-']);
  rows.push(['배수(일괄 한 해 건수 ÷ 몸 한 해 일 번 수)', (b && m) ? f(b.tkYr / (m.work / (m.bd / 365)), 1) + ' 배' : '-']);
  rows.push(['배수(일괄 한 해 식량등가 ÷ 몸 한 해 식량등가)', (b && m) ? f(b.feYr / (m.delG / (m.bd / 365)), 1) + ' 배' : '-']);
  T(['항목', '값'], rows);
}
// ── ④ 채집
for (const seed of [1020, 7]) { P(`## ④ 채집꾼 몸의 하루 — 철마다 · 시드 ${seed} (ffx = \`T347_FORAGE_ACT\` + \`T1499_VCLOCK_WALK\` + \`T1502_ACT_FIX\`)`); dayTable('ffx-' + seed, seed, 'forager'); }
{
  P('## ④-ⓑ 수요 문 — 끈 판(관찰기 안에서만) ↔ 둔 판 · 시드 1020');
  const rows = [];
  for (const [nm, tag] of [['끔(off)', 'off-obs-1020'], ['ffx(문 있음)', 'ffx-1020'], ['ffxlift(문 풂)', 'ffxlift-1020']]) {
    const y = Y(tag, 1020); if (!y) continue;
    const r = sumRows(y, 'forager', ALLM), L = y.days[y.days.length - 1];
    const fed = (a, b) => { const q = y.days.filter((d) => d.d >= a && d.d <= b); return q.length ? q.reduce((s, d) => s + d.jobs.forager, 0) / q.length : 0; };
    rows.push([nm, L.pop, f(fed(90, 110), 0) + ' → ' + f(fed(190, 210), 0) + ' → ' + f(fed(390, 400), 0), f(L.fd, 2), L.hungry, f(r.pickN / Math.max(1, r.wd), 2), f(r.delU / Math.max(1, r.delN), 2), f(r.delG / Math.max(1, r.wd), 2), f(r.delG / Math.max(1, r.bd / 365), 1), f(100 * r.capStep / Math.max(1, r.step), 2) + ' %', y.liftN || 0]);
  }
  T(['판', '끝 인구', '채집꾼 수(100 → 200 → 400날)', '곳간 식량등가/인(끝)', '굶는 마을(<5일치)', '딴 번/일한 날', '귀환 단위', '식량등가/일한 날', '식량등가/몸-해', '문에 막힌 틱', '푼 횟수'], rows);
}
{
  P('## ④-ⓒ 채집꾼 쏠림 — 날마다(20날마다 · 시드 1020 · 판마다) : 굶음 → 일 바꿈 → 곳간');
  for (const tag of ['off-obs-1020', 'ffx-1020', 'ffxlift-1020']) {
    const y = Y(tag, 1020); if (!y) continue;
    P(`**${tag}**`);
    const rows = [];
    for (let i = 19; i < y.days.length; i += 20) { const d = y.days[i]; const need = Object.entries(d.need || {}).map(([k, v]) => k + v).join(' '), did = Object.entries(d.did || {}).map(([k, v]) => k + v).join(' ');
      rows.push([d.d, d.pop, d.jobs.farmer, d.jobs.forager, d.nF, f(d.fd, 2), d.low, d.hungry, f(d.D, 1), f(d.inflow, 1), need || '-', did || '-']); }
    T(['날', '인구', '농부', '채집꾼', '채집꾼 있는 마을', '곳간 식량등가/인', '1일치 미만 마을', '5일치 미만 마을', '채집 수요 D 합', '들어온 채집량', '그날 바꿀 일(마을 수)', '실제로 바꾼 것'], rows);
  }
}
// ── ⑤ T1451 손잡이
{
  P('## ⑤ `T1451_FARM_CALL` ("농부의 한 해") 켬 ↔ 끔 · 시드 1020 (mw ↔ mwcall)');
  const rows = [];
  for (const [nm, tag] of [['끔(mw)', 'mw-1020'], ['켬(mwcall)', 'mwcall-1020']]) {
    const y = Y(tag, 1020); if (!y) continue; const r = sumRows(y, 'farmer', ALLM), L = y.days[y.days.length - 1];
    rows.push([nm, L.pop, f(L.fd, 2), f(r.work / (r.bd / 365), 1), f(r.harvU / (r.bd / 365), 1), f(r.delG / (r.bd / 365), 1), f(r.harvU / Math.max(1, r.wd), 2), f(100 * r.wd / r.bd, 1) + ' %']);
  }
  T(['판', '끝 인구', '곳간 식량등가/인', '일 번/몸-해', '수확 단위/몸-해', '곳간 식량등가/몸-해', '단위/일한 몸-날', '일한 몸-날 %'], rows);
}
// ── ⑥ 하루 끈 세계 생산 vs 몸 입고
{
  P('## ⑥ 같은 시드 인구 · 곳간 — 끔 ↔ 몸 판 (끝 날)');
  const rows = [];
  for (const tag of ['off-obs-1020', 'mw-1020', 'ffx-1020', 'ffxlift-1020', 'mwcall-1020', 'mw-7', 'ffx-7']) {
    const sd = /-7$/.test(tag) ? 7 : 1020, y = Y(tag, sd); if (!y) continue; const L = y.days[y.days.length - 1];
    rows.push([tag, L.d, L.pop, f(L.fd, 2), L.low, L.hungry, y.err ? 'ERR' : '-']);
  }
  T(['판', '끝 날', '인구', '곳간 식량등가/인', '1일치 미만 마을', '5일치 미만 마을', '관찰기 오류'], rows);
}
fs.writeSync(1, out.join('\n') + '\n');
