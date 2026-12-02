'use strict';
// (@regress 없음 — 러너 밖 · T1539 표) 사용: node scripts/t1539-table.js <계측폴더> > table.txt  (읽기만)
const fs = require('fs'), path = require('path');
const D = path.resolve(process.argv[2] || '계측/T1539_2026-11-30');
const RUN = path.join(D, 'run', 'runs'), LAB = path.join(D, 'lab');
const ROOT = path.resolve(__dirname, '..');
const V1 = require(path.join(ROOT, 'sim', 'economy-sim'));
const Crops = require(path.join(ROOT, 'server', 'crops'));
const rd = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return null; } };
const Y = (tag, seed) => rd(path.join(RUN, `yield-${tag}-${seed}-${seed}.json`)) || rd(path.join(RUN, `yield-${tag}-${seed}.json`));
const SUM = (tag, seed) => rd(path.join(RUN, `${tag}.json`));
const f = (x, n = 1) => (x == null || !isFinite(x)) ? '-' : (+x).toFixed(n);
const out = []; const P = (s = '') => out.push(s);
const T = (head, rows) => { P('| ' + head.join(' | ') + ' |'); P('|' + head.map(() => '---').join('|') + '|'); for (const r of rows) P('| ' + r.join(' | ') + ' |'); P(); };
const SEEDS = [1020, 7, 42];
const DAY_KCAL = 2450, KCAL_KG = 3500, CELL_M2 = 250, DAY_H = 1008 / 60;   // 하루 낮 1,008 게임 분(T1221 `_t1221DayS`)
const ALLM = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
function sumRows(y, J) {
  const o = { bd: 0, wd: 0, hd: 0, walkPx: 0, work: 0, actMin: 0, harvN: 0, harvU: 0, assignN: 0, assignPx: 0, delN: 0, delU: 0, delG: 0, acts: {}, crop: {} };
  for (const m of ALLM) { const r = y && y.mon[m] && y.mon[m][J]; if (!r) continue; for (const k in o) { if (k === 'acts' || k === 'crop') continue; o[k] += r[k] || 0; } for (const l in r.acts) o.acts[l] = (o.acts[l] || 0) + r.acts[l]; for (const c in r.crop) { const q = o.crop[c] || (o.crop[c] = [0, 0]); q[0] += r.crop[c][0]; q[1] += r.crop[c][1]; } }
  return o;
}
const minOf = (y, ms) => ms / ((y.dayMs || 1) / 1440);
const feUnit = (c) => { try { const cr = Crops.get(c); return (Crops.kgOf(c) || 0) * ((cr && cr.kcal) || 0) / DAY_KCAL; } catch (e) { return 0; } };
function batchFarm(y) {
  const S = y.prod.sum, sub = { food: S.food || 0, wheat: S.wheat || 0, rice: S.rice || 0, barley: S.barley || 0 };
  let fe = 0; try { fe = V1.totalFoodProductionEquivalent(sub, null); } catch (e) { fe = NaN; }
  const fd = y.days.reduce((s, d) => s + (d.jobs ? d.jobs.farmer : 0), 0), last = y.days[y.days.length - 1] || {};
  const tk = y.days.reduce((s, d) => s + (d.tk || 0), 0);
  return { fe, fd, yrs: fd / 365, feYr: fe / (fd / 365), cells: last.cells, farmers: last.jobs && last.jobs.farmer, tkYr: tk / (fd / 365) };
}
// 고증(한 번 · 다섯 수)
const GO = { D: 250, h: 8, hHa: 1015, kg: 650 };
GO.hours = GO.D * GO.h; GO.ha = GO.hours / GO.hHa; GO.A = GO.ha * 10000 / CELL_M2; GO.t = GO.hours / GO.A; GO.y = GO.kg * GO.ha * KCAL_KG / DAY_KCAL / GO.A; GO.H = GO.A * GO.y;
// 몸 분해
function bodyDecomp(y) {
  const m = sumRows(y, 'farmer'), myrs = m.bd / 365;
  let sA = 0, nA = 0; for (const d of y.days) if (d.jobs && d.jobs.farmer > 0) { sA += d.cells / d.jobs.farmer; nA++; }
  const A = sA / Math.max(1, nA), Dd = m.wd / myrs, h = DAY_H;
  const deliv = m.harvU ? Math.min(1, m.delU / m.harvU) : NaN;   // 손에 든(거둔) 단위 중 곳간에 닿은 몫(단위 기준)
  const gross = m.delG / deliv;   // 거둔 것 전부가 닿았다면의 식량등가(econ 값 = 곳간 값 ÷ 닿은 몫)
  const H = m.delG / myrs, Hg = gross / myrs, t = Dd * h / A, tAct = minOf(y, m.actMin) / 60 / myrs / A, tWalk = m.walkPx / 32 / myrs;
  return { m, myrs, A, D: Dd, h, H, Hg, t, tAct, y: H / A, yg: Hg / A, hv: m.harvN / myrs / A, perH: m.harvN ? gross / m.harvN : 0, deliv, wdPct: 100 * m.wd / m.bd, work: m.work / myrs, harvN: m.harvN / myrs, sowN: (m.acts['파종'] || 0) / myrs, walkM: m.walkPx / myrs / 1 };
}
P('# T1539 표 — 한 농부의 한 해 (스크립트 `scripts/t1539-table.js` · 읽기만)');
P();
const BODY = {}, LABS = {}, BATCH = {};
for (const seed of SEEDS) {
  const mw = Y('mw-obs-' + seed, seed), off = Y('off-obs-' + seed, seed), lab = rd(path.join(LAB, `farm-${seed}.json`));
  const b = mw ? bodyDecomp(mw) : null; BODY[seed] = b; const bf = off ? batchFarm(off) : null; BATCH[seed] = bf;
  let L = null;
  if (lab) { const w = lab.world8, yrs = w.fDays / 365; L = { yrs, cellsPer: w.cells / (w.fDays / 400), H: w.foodEq / yrs, harvYr: w.harvestN / yrs, perH: w.foodEq / w.harvestN, perHu: lab.rows.reduce((s, r) => s + r.units, 0) / w.harvestN }; }
  LABS[seed] = L;
  P(`## ① 한 사람 한 해 — 시드 ${seed} (몸 = mw-obs · 일괄 = off-obs · 랩 = t1539-lab · 고증 = 아래 식)`);
  const rows = [];
  rows.push(['농지 칸 / 농부 (넓이)', L ? f(L.cellsPer, 1) : '-', bf ? f(bf.cells / bf.farmers, 1) + ' (끝 날)' : '-', b ? f(b.A, 1) : '-', f(GO.A, 1) + ' (' + f(GO.ha, 2) + ' ha)', '일 시간 2,000 ÷ 1,015 시간/ha — 범위 아래 §5']);
  rows.push(['일한 날 / 해', '-', bf ? f(bf.tkYr / 84, 1) + ' (건수 ÷ 하루 예산 84)' : '-', b ? f(b.D, 1) : '-', '250 (165 ~ 250)', 'Broadberry 장 요약: 250(~260)일 가정 · Hatcher 는 165 일 같은 낮은 값(§5)']);
  rows.push(['하루 일 시간 (게임)', '-', '-', b ? f(b.h, 1) + ' h (낮 전부 · 걸음 · 기다림 포함)' : '-', '8', '고증 일 시간 가정(8 h)']);
  rows.push(['한 칸 한 해 시간 h/칸', '-', '-', b ? f(b.t, 1) + ' (= 일한 날 × 하루 ÷ 칸) · 일에 머문 ' + f(b.tAct, 1) : '-', f(GO.t, 1), 'van Heemst 1,015 h/ha ÷ 40 칸/ha (범위 440 ~ 1,015 h/ha — §5)']);
  rows.push(['수확 번 / 칸 / 해', L ? f(L.harvYr / L.cellsPer, 2) : '-', '-', b ? f(b.hv, 2) : '-', '1 (한 해 한 그루 곡식) ~ 2', '미확인(두 출처 못 찾음)']);
  rows.push(['한 번 수확 거둠 식량등가', L ? f(L.perH, 3) : '-', '-', b ? f(b.perH, 2) : '-', f(GO.y, 1) + ' (칸당 한 해)', '650 kg/ha × 3,500 kcal/kg ÷ 2,450 × 0.025 ha']);
  rows.push(['칸당 한 해 거둠 (곳간 닿은 것)', L ? f(L.H / L.cellsPer, 2) + ' (랩은 곳간에 안 닿음)' : '-', bf ? f(bf.feYr / (bf.cells / bf.farmers), 2) : '-', b ? f(b.y, 2) : '-', f(GO.y, 1) + ' (500 ~ 1,130 kg/ha → ' + f(GO.y * 500 / 650, 1) + ' ~ ' + f(GO.y * 1130 / 650, 1) + ')', 'Columella 4:1 · Varro 10:1 · 25 모디/유게룸(≈650 kg/ha) · 13세기 6:1 (§5)']);
  rows.push(['씨로 되돌림·썩음(곳간 ÷ 거둔 것)', '-', '-', b ? f(100 * b.deliv, 1) + ' % (곳간에 닿은 단위 ÷ 손에 든 단위) · 씨 몫 `reserveSeed` 0.02 kg/칸' : '-', '650 은 순 소출(씨 뺀 값) 가정', '미확인(씨 몫 출처 하나뿐 · 보고 §5)']);
  rows.push(['한 해 거둠 식량등가 (몸-해 · 하루치)', L ? f(L.H, 1) + ' (랩 37.1 류)' : '-', bf ? f(bf.feYr, 1) : '-', b ? f(b.H, 1) : '-', f(GO.H, 0) + ' (' + f(GO.H * 500 / 650, 0) + ' ~ ' + f(GO.H * 1130 / 650, 0) + ')', '']);
  rows.push(['먹이는 사람 수 (÷ 365)', L ? f(L.H / 365, 3) : '-', bf ? f(bf.feYr / 365, 2) : '-', b ? f(b.H / 365, 2) : '-', f(GO.H / 365, 1), '']);
  T(['수', '① 랩', '② 일괄', '③ 몸(mw)', '④ 고증', '출처 · 범위'], rows);
}
// ── ② 38 % 의 곱 가름
P('## ② 고증의 38 % 를 가르면 — 곱으로 (몸 → 고증 배수 · 시드마다)');
P('식: 한 해 거둠 H = 칸 수 A × 칸당 거둠 y · 칸 수 A = 일한 날 D × 하루 시간 h ÷ 한 칸 시간 t. 그러므로 **넓이 배수 = 일한 날 × 하루 시간 × 한 칸 시간(능력 배수)**, 총배수 = 넓이 × 칸당 거둠 × 그 밖(곳간 닿는 몫). 38 % 는 몸 ÷ 고증 = 1 / 총배수.');
{
  const rows = [];
  for (const seed of SEEDS) { const b = BODY[seed]; if (!b) continue;
    const ba = GO.A / b.A, bD = GO.D / b.D, bh = GO.h / b.h, bt = b.t / GO.t, by = GO.y / b.yg, bo = 1 / b.deliv; const tot = GO.H / b.H;
    rows.push([seed, f(100 * b.H / GO.H, 1) + ' %', f(tot, 2), f(ba, 2), f(bD, 2), f(bh, 3), f(bt, 2), f(bD * bh * bt, 2), f(by, 2), f(bo, 2), f(ba * by * bo, 2)]); }
  T(['시드', '몸 ÷ 고증', '총배수', '넓이 ×', '일한 날 ×', '하루 시간 ×', '한 칸 시간 ×', '(셋의 곱)', '칸당 거둠 ×(거둔 것 기준)', '그 밖 ×(곳간 닿는 몫)', '넓이 × 거둠 × 그 밖'], rows);
}
P('칸당 거둠 ×  가름: 한 번 수확 거둠 ×(고증 ÷ 몸) 와 한 칸 한 해 수확 번 수 ×.');
{
  const rows = [];
  for (const seed of SEEDS) { const b = BODY[seed]; if (!b) continue; rows.push([seed, f(b.perH, 2), f(b.hv, 2), f(b.yg, 2), f(GO.y, 2), f(GO.y / b.yg, 2), f(b.sowN / b.A, 2) + ' 파종/칸/해', f(b.harvN / b.sowN * 100, 0) + ' % (수확 ÷ 파종)']); }
  T(['시드', '한 번 수확 식량등가', '수확 번/칸/해', '칸당 해 거둠(거둔)', '고증 칸당', '배수', '파종', '파종→수확 비'], rows);
}
// ── ③ 고증 값 하나씩 바꾸면
P('## ③ 고증 값으로 바꾸면 한 해 거둠 (몸 ↔ 한 수씩 · 다섯 다) — 풀이 식 · 시간이 막지 않는 만큼은 그대로');
{
  const rows = [];
  for (const seed of SEEDS) { const b = BODY[seed]; if (!b) continue;
    const need79 = GO.A * b.t;   // 시간/칸 그대로 79 칸을 하면 드는 시간
    const feas = need79 <= b.D * b.h * 1;
    rows.push([seed, f(b.H, 0), f(GO.A * b.y, 0) + ' (넓이만: ' + f(GO.A, 0) + '칸 × 몸 칸당 ' + f(b.y, 1) + ' — 시간 ' + f(need79, 0) + ' h 필요 ↔ 몸 ' + f(b.D * b.h, 0) + ' h 가능 = ' + (feas ? '된다' : '못 한다') + ')',
      (seed === 1020 ? '1189.5 (잰 값 · 시간 ×0.456 팔 §③-ⓑ · 고증 ×0.424 는 못 잼 → 더 큼)' : '미측정(시드 ' + seed + ' 는 팔 안 돌림)') + ' · 몸 일한 날 % ' + f(b.wdPct, 1), '미측정(일한 날은 잰 팔 없음 · 몸 일한 날 ' + f(b.D, 0) + ' → 250 은 능력 한도 위쪽 · §②)', f(b.H * GO.y / b.yg, 0) + ' (칸당 거둠만)', f(b.H, 0) + ' (그 밖만 ×' + f(1 / b.deliv, 2) + ' → ' + f(b.Hg, 0) + ')', f(GO.H, 0) + ' (다섯 다 = 고증)']); }
  T(['시드', '몸 지금', '넓이만', '한 칸 시간만', '일한 날만', '칸당 거둠만', '그 밖만', '다섯 다'], rows);
}
// 잰 팔
P('### ③-ⓑ 세계를 실제로 바꾼 팔(시드 1020 · 관찰기 안에서만) — 한 칸 시간 × 0.456 · 한 번 수확 × 1.5');
{
  const rows = [];
  for (const [nm, tag] of [['mw-obs', 'mw-obs-1020'], ['시간 ×0.456 (mwT)', 'mwT-1020'], ['수확 ×1.5 (mwY)', 'mwY-1020']]) {
    const y = Y(tag, 1020); if (!y) continue; const b = bodyDecomp(y), L = y.days[y.days.length - 1];
    rows.push([nm, L.pop, f(L.fd, 2), f(b.H, 1), f(b.y, 2), f(b.wdPct, 1) + ' %', f(b.work, 0), f(b.harvN, 1)]); }
  T(['팔', '끝 인구', '곳간 식량등가/인', '몸-해 거둠', '칸당', '일한 몸-날 %', '일 번/해', '수확 번/해'], rows);
}
// ── ③-ⓒ 고증 다시 + 달력
P('## ③-ⓒ 고증 다시 — 250 날 × 8 시간을 달력에 대어 본다');
{
  const g = (D, hHa, kg) => D * GO.h / hHa * kg * KCAL_KG / DAY_KCAL;
  const row = (nm, D, h, k) => [nm, D, h, k, f(D * 8 / h, 2), f(D * 8 / h * 40, 0), f(g(D, h, k), 0), f(g(D, h, k) / 365, 1)];
  T(['가정', '일한 날', '시간/ha', 'kg/ha', 'ha', '칸', '한 해 거둠(식량등가)', '먹이는 사람'], [
    row('중심(card)', 250, 1015, 650), row('낮은 쪽(165 날 · 500 kg)', 165, 1015, 500), row('씨 뺀 순소출 가정(250 날 · 500 kg)', 250, 1015, 500), row('높은 쪽(250 날 · 1,130 kg)', 250, 1015, 1130)]);
  P('달력: 365 − 일요일 52 − 교회 축일(중세 유럽 약 40 ~ 90 · 미확인) = 223 ~ 273 → 250 은 그 안 · 165 는 낮은 쪽 보고. 겨울(12 ~ 2 월)에는 밭 일이 적어 250 날 모두를 밭에 못 쓴다 — 몸이 실제 일한 날의 달별 몫(시드 1020):');
  const ys = Y('mw-obs-1020', 1020);
  if (ys) T(['달', '농부 수/날', '일한 몸-날 %', '일 번/일한 날'], ALLM.map((m) => { const q = ys.mon[m] && ys.mon[m].farmer; return q ? [m, f(q.bd / Math.max(1, q.days), 0), f(100 * q.wd / Math.max(1, q.bd), 1) + ' %', f(q.work / Math.max(1, q.wd), 2)] : [m, '-', '-', '-']; }));
}
// ── ④ 일 하나 값 · 일 가짓수
{
  P('## ④ 일마다 시간 · 작물별 (몸 · 시드 1020)');
  const y = Y('mw-obs-1020', 1020);
  if (y) {
    const rows = []; for (const l in y.cost) { const c = y.cost[l]; rows.push([l, c.n, f(minOf(y, c.min) / c.n, 1), f(minOf(y, c.min) / 60, 0)]); }
    T(['일', '번', '한 번 분(게임)', '합 시간'], rows);
    const m = sumRows(y, 'farmer');
    T(['작물', '번', '단위', '한 번 단위', '단위 식량등가'], Object.entries(m.crop).sort((a, b) => b[1][1] * feUnit(b[0]) - a[1][1] * feUnit(a[0])).slice(0, 14).map(([c, q]) => [c, q[0], f(q[1], 0), f(q[1] / q[0], 2), f(feUnit(c), 3)]));
  }
}
// ── ⑤ 랩 37.1 의 뜻
P('## ⑤ 랩 37.1 의 뜻 — 랩 작물 한 줄 (시드마다 · 곡물류 = kcal ≥ 2,500 만 · 나머지)');
for (const seed of SEEDS) {
  const lab = rd(path.join(LAB, `farm-${seed}.json`)); if (!lab || !lab.crops) { P(`(시드 ${seed} 랩 작물줄 없음)`); continue; }
  const yrs = lab.world8.fDays / 365, rows = []; let gH = 0, gF = 0, oH = 0, oF = 0, wH = 0;
  for (const c of lab.crops.sort((a, b) => b.foodEq - a.foodEq)) { const gr = (c.kcal || 0) >= 2500; if (gr) { gH += c.harvest; gF += c.foodEq; } else { oH += c.harvest; oF += c.foodEq; } if (c.harvest === 0) wH++; }
  P(`시드 ${seed}: 농부-해 ${f(yrs, 0)} · 수확 ${lab.world8.harvestN} · 식량등가 ${f(lab.world8.foodEq, 0)} = ${f(lab.world8.foodEq / yrs, 1)} / 농부-해 · T100_FIELD_YIELD ${lab.world8.T100_FIELD_YIELD} (곳간에 안 닿음) · 수확 0 인 작물 ${wH} 종`);
  T(['구분', '수확 번', '식량등가', '한 번 식량등가', '몫(수확 번)', '몫(식량등가)'], [
    ['곡물·콩류(kcal ≥ 2,500)', gH, f(gF, 0), f(gF / Math.max(1, gH), 3), f(100 * gH / (gH + oH), 1) + ' %', f(100 * gF / (gF + oF), 1) + ' %'],
    ['그 밖(채소 · 과실 · 풀 …)', oH, f(oF, 0), f(oF / Math.max(1, oH), 3), f(100 * oH / (gH + oH), 1) + ' %', f(100 * oF / (gF + oF), 1) + ' %']]);
  T(['작물', '수명', 'kg/단위', 'kcal/kg', '파종', '수확', '단위', '식량등가'], lab.crops.slice(0, 12).map((c) => [c.ko || c.id, c.life, f(c.kg, 3), c.kcal, c.sow, c.harvest, f(c.units, 0), f(c.foodEq, 0)]));
}
// ── ⑥ T1451
{
  P('## ⑥ `T1451_FARM_CALL` 무동작 까닭 — 센 것');
  const rows = [];
  for (const tag of ['mw-obs-1020', 'mwcall-1020']) { const y = Y(tag, 1020); if (!y) continue; const fl = y.flags || {}, st = fl.st || {}, L = y.days[y.days.length - 1], r = sumRows(y, 'farmer');
    rows.push([tag, JSON.stringify(fl.f || {}), JSON.stringify(fl.env || {}), st.call, st.noCall, L.pop, f(L.fd, 2), f(r.delG / (r.bd / 365), 2), y.err ? 'ERR' : '-']); }
  T(['판', 'T1451 손잡이', '가격·나눔 손잡이(T1421_FARM_PRICE · DIV)', 'call 날', 'noCall 날', '끝 인구', '곳간 식량등가/인', '몸-해 거둠', '관찰기 오류'], rows);
}
// ── ⑦ 마을별 가장자리
P('## ⑦ 마을마다 가장자리 농부 걸음 (몸 mw-obs · 400 날 끝 `_farmSet` 칸과 마을 중심(`ccx,ccy`) 거리 · 칸 단위(1 칸 = 32 px = 한 밭 칸))');
for (const seed of SEEDS) {
  const y = Y('mw-obs-' + seed, seed); if (!y) { P(`(mw-obs-${seed} 없음)`); continue; }
  const vs = (y.vsnap && (y.vsnap[400] || y.vsnap[Object.keys(y.vsnap).pop()])) || [], rows = []; let w = 0, sd90 = 0, sdmax = 0, sA = 0, sAn = 0, mx = 0;
  const byId = y.vil || {};
  for (const v of vs.sort((a, b) => a.id - b.id)) { const a = byId[v.id];
    if (!(v.farmers > 0 && v.cells > 0)) continue;
    w += v.farmers; sd90 += v.d90 * v.farmers; sdmax += v.dmax * v.farmers; if (a) { sA += a.px / 32; sAn += a.n; mx = Math.max(mx, a.max / 32); }
    rows.push([v.id, v.name, v.pop, v.farmers, v.cells, v.d50, v.d90, v.dmax, a ? f(a.px / a.n / 32, 1) : '-', a ? f(a.max / 32, 1) : '-', a ? f(a.cpx / a.cn, 1) : '-', a ? a.hist.join('/') : '-']); }
  P(`**시드 ${seed}** — 농부 가중 평균: 중심→밭 칸 90 % 거리 ${f(sd90 / Math.max(1, w), 1)} 칸 · 가장 먼 칸 ${f(sdmax / Math.max(1, w), 1)} 칸 · 칸을 받은 순간 몸 ↔ 칸 평균 ${f(sA / Math.max(1, sAn), 1)} 칸 · 가장 긴 한 번 ${f(mx, 1)} 칸`);
  T(['마을', '이름', '인구', '농부', '밭 칸', '중심→칸 중앙값', '90 %', '최대', '받은 칸까지 평균(칸)', '받은 칸까지 최대', '받은 칸 중심 거리 평균', '받은 거리 5칸 단위 히스토그램'], rows);
}
// ── ⑧ 판 같음
P('## ⑧ 끈 판 같음 — 관찰기 있음 ↔ 없음(맨 판) runHash');
{
  const REF = { off: 'f9fbb2c2ef9b7535', mw: '422ed2a2d6b344fd' }, rows = [];
  const hash = (tag) => { const j = rd(path.join(RUN, tag + '.json')); const s = j ? JSON.stringify(j) : ''; const m = s.match(/"runHash":"([0-9a-f]+)"/); return m ? m[1] : null; };
  for (const seed of SEEDS) { const a = hash('off-obs-' + seed), b = hash('off-bare-' + seed); rows.push(['off', seed, a, b, a && b ? (a === b ? '같음' : '다름') : '-', seed === 1020 ? (b === REF.off ? 'T1523 기준 ' + REF.off + ' 일치' : 'T1523 기준 ' + REF.off + ' 불일치') : '-']); }
  { const a = hash('mw-obs-1020'), b = hash('mw-bare-1020'); rows.push(['mw', 1020, a, b, a && b ? (a === b ? '같음' : '다름') : '-', 'T1523 기준 mw ' + REF.mw + (b === REF.mw ? ' 일치' : ' 불일치')]); }
  T(['세계', '시드', '관찰기 있음', '맨 판', '같음', '기준'], rows);
}
fs.writeSync(1, out.join('\n') + '\n');
