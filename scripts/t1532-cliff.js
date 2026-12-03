#!/usr/bin/env node
'use strict';
// (@regress 없음 — 러너 밖 · T1532 할 일 2 · 3 표 · 계측 JSON 만 읽는다 · 판을 돌리거나 수를 제품에 되먹이지 않는다)
// === scripts/t1532-cliff.js — 벼랑 마을 다섯은 계통인가 운인가: 옛 ↔ 새 지도 × 흔들림 판(시드 셋 × 스무 판) · 다섯 마을 표 ==========
//   쓰는 법: node scripts/t1532-cliff.js <판 뿌리> [--json <요약.json>] [--md <표.md>]
//     판 뿌리 = `<지도>-<시드>-<꼬리표>/curve.json.gz` 자리들(서버 자 400날 · 관찰기 `scripts/t1449-vil-curve.cjs` — 줄 칸 차례는 그 머리).
//     꼬리표 `base` = 흔들림 없는 본판 · `vNN` = 흔들림 판(`T1532_EPS=1` · `T1532_EPS_VIL=<마을>` — 그 마을 흐름의 날 1 첫 굴림 하나를 버린 판).
//   빈다 = 그 마을 사람이 0 이 된 날이 있다(날 1 ~ 끝) · 끝에 빈 = 마지막 날 0.
//   죽는 사슬(빈 마을마다): 곳간 0 날(날 60 뒤 처음 먹을 것 < 1) → 그날부터 빈 날까지 굶어 죽음 · 떠남 · 자연사 차(누계 칸) — 떠남 ≥ 굶어 죽음이면 "먹을 것 → 이주" ·
//     굶어 죽음이 더 크면 "먹을 것 → 굶어 죽음" · 곳간이 0 에 안 닿았으면 "먹을 것 밖"(빈 날 앞 예순 날 차).
//   계통인가: 같은 (시드 · 흔들림) 짝 예순(지도만 다르다)에서 다섯 가운데 하나라도 빈 판 — 새만 빈 짝 b · 옛만 빈 짝 c → 맥니마 정확 검정(이항 · 양쪽 p).
//   다섯 마을 표(할 일 3 — 본판 · 흔들림 판 전부): 비옥 · 물 · 사람이 가장 많을 때 밭 칸 · 첫 해(날 1 ~ 365) 거둔 것 − 먹은 것(곳간 단위) · 거둔 것 ÷ 먹은 것 ·
//     가을(날 184 ~ 274) 거둔 몫 · 흉년(가을 지력 × 0.7 — v2 `_yearShockOne`) 한 번이 덜어 낼 몫 ≈ 가을 거둔 것 × 0.3 · 가까운 이웃 · 땅의 팔 것(가장 큰 땅 칸) · 겨울 곳간 바닥(날 240 ~ 365 · 그날 먹은 것으로 며칠치).
//   마을마다 짝(그 마을만 본 맥니마 — 새만 빈 짝 · 옛만 빈 짝 · 다섯을 보므로 본페로니 × 5 도 곁에 · 곁 마을 둘은 검정 밖) · 손(날 120 — 먹을 것 손 = 농부 · 어부 · 채집꾼 · 사냥꾼 · 나무꾼 · 밭 칸 · 날 1 ~ 150 거둔 ÷ 먹은) ·
//     같은 짝에서 그 마을 날씨 줄(날 1 ~ 183)이 같은 짝 수 · 첫 해 흉년 판 수(마을 흐름이 교역 굴림으로 갈리면 날씨도 갈린다 — 짝이 운을 얼마나 묶나).
//   `--curves <tsv>` = 빈 (판 · 마을)과 본판의 여섯 마을 곡선(열흘마다 사람 · 곳간 먹을 것) — 계측 칸 작게.
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const args = process.argv.slice(2);
const opt = (k) => (args.includes(k) ? args[args.indexOf(k) + 1] : null);
const ROOTD = args.find((a, i) => !a.startsWith('--') && !['--json', '--md', '--min-days', '--curves'].includes(args[i - 1]));
if (!ROOTD) { console.error('쓰는 법: node scripts/t1532-cliff.js <판 뿌리> [--json f] [--md f]'); process.exit(2); }
const FIVE = ['농촌9', '농촌11', '농촌18', '농촌20', '농촌21'], EXTRA = ['농촌10', '어촌8'], WATCH = FIVE.concat(EXTRA);   // 곁: 농촌10(옛 지도에서 가장 자주 빈다 · S10 T1538 의 '벼랑 넷') · 어촌8(T1449 흔들림 판에서 빈 마을)
const C = { pop: 0, food: 1, hunger: 8, jobs: 11, field: 12, got: 13, ate: 14, fd: 16, nat: 17, emig: 18, wx: 19, ys: 20 };
const f0 = (x) => (x == null || !isFinite(x) ? '—' : Math.round(x).toLocaleString('en-US')), f1 = (x) => (x == null || !isFinite(x) ? '—' : (+x).toFixed(1)), f2 = (x) => (x == null || !isFinite(x) ? '—' : (+x).toFixed(2));
const med = (a) => { const b = a.filter((x) => x != null && isFinite(x)).sort((x, y) => x - y); return b.length ? (b.length % 2 ? b[(b.length - 1) / 2] : (b[b.length / 2 - 1] + b[b.length / 2]) / 2) : null; };
function binom2(b, c) {   // 맥니마 정확 검정 — 어긋난 짝 n = b + c 에서 min(b, c) 이하가 나올 양쪽 확률(이항 1/2)
  const n = b + c; if (!n) return 1;
  const k = Math.min(b, c); let p = 0, t = Math.pow(0.5, n);
  for (let i = 0; i <= k; i++) { p += t; t = t * (n - i) / (i + 1); }
  return Math.min(1, 2 * p);
}
function load(dir) {
  const f = path.join(dir, 'curve.json.gz'); if (!fs.existsSync(f)) return null;
  try { return JSON.parse(zlib.gunzipSync(fs.readFileSync(f))); } catch (e) { return null; }
}
function impSeries(days, i) {   // 날마다 들여온 먹을 것(근사 — 곳간 변화 − (거둔 − 먹은) 의 양의 몫 · 썩음 · 조리 차는 안 가른다)
  const out = new Map(); let prev = null;
  for (const [d, rows] of days) { const r = rows[i]; if (!r) { prev = null; continue; } if (prev) { const x = (r[C.food] - prev[C.food]) - ((r[C.got] || 0) - (r[C.ate] || 0)); out.set(d, x > 0 ? x : 0); } prev = r; }
  return out;
}
function chainOf(days, i, d0) {   // 빈 마을 i 의 죽는 사슬(빈 날 d0)
  let food0 = null, hmax = 0;
  for (const [d, rows] of days) { if (d >= d0) break; const r = rows[i]; if (!r) continue; if (d >= 60 && food0 == null && r[C.food] < 1) food0 = d; if (r[C.hunger] > hmax) hmax = r[C.hunger]; }
  const imp = impSeries(days, i); let iE = 0, nE = 0, iL = 0, nL = 0;
  for (const [d, x] of imp) { if (d >= 1 && d <= 180) { iE += x; nE++; } const to = food0 != null ? food0 : d0; if (d > to - 60 && d <= to) { iL += x; nL++; } }
  const at = (d) => { let best = null; for (const [dd, rows] of days) { if (dd > d) break; best = rows[i]; } return best; };
  const from = food0 != null ? food0 : Math.max(1, d0 - 60), r0 = at(from), r1 = at(d0);
  const dl = (k) => (r0 && r1 && r1.length > k ? r1[k] - r0[k] : null);
  const fd = dl(C.fd), em = dl(C.emig), nat = dl(C.nat);
  const kind = food0 == null ? '먹을 것 밖' : (em != null && fd != null && em >= fd ? '먹을 것 → 이주' : '먹을 것 → 굶어 죽음');
  return { food0, d0, popFrom: r0 ? r0[C.pop] : null, fd, emig: em, nat, hmax: +hmax.toFixed(2), kind, impEarly: nE ? +(iE / nE).toFixed(2) : null, impLate: nL ? +(iL / nL).toFixed(2) : null };
}
function runOf(J, tag) {
  const names = J.names, days = J.days, last = days[days.length - 1];
  const idx = Object.fromEntries(names.map((n, i) => [n, i]));
  const empty = {};
  for (let i = 0; i < names.length; i++) { for (const [d, rows] of days) { if (d >= 1 && rows[i] && rows[i][C.pop] === 0) { empty[names[i]] = d; break; } } }
  const endPop = last[1].map((r) => (r ? r[C.pop] : 0)), popEnd = endPop.reduce((a, b) => a + b, 0);
  const endEmpty = names.filter((n, i) => endPop[i] === 0);
  const chains = {}; for (const n of Object.keys(empty)) chains[n] = chainOf(days, idx[n], empty[n]);
  const five = FIVE.filter((n) => empty[n] != null);
  return { tag, days: last[0], popEnd, empty, endEmpty, emptyN: Object.keys(empty).length, five, chains, eps: J.epsFired != null ? { day: J.epsFired, who: J.epsWho } : null, epsVil: J.epsVil || null };
}
function villageTable(J, name) {   // 할 일 3 — 한 판의 한 마을
  const i = J.names.indexOf(name); if (i < 0) return null;
  const L = (J.land || [])[i] || {}, D = J.days;
  let pk = { pop: -1 }, got = 0, ate = 0, aut = 0, popDays = 0, winterMin = null, ys = 0, dry = 0, hasWx = false, g0 = 0, a0 = 0, empty = null, imp1 = 0;
  const IMP = impSeries(D, i); let imp180 = 0; for (const [d, x] of IMP) { if (d >= 1 && d <= 365) imp1 += x; if (d >= 1 && d <= 180) imp180 += x; }
  for (const [d, rows] of D) {
    const r = rows[i]; if (!r) continue;
    if (r[C.pop] === 0 && d >= 1 && empty == null) empty = d;
    if (r[C.pop] > pk.pop) pk = { pop: r[C.pop], d, field: r[C.field] };
    if (d >= 1 && d <= 365) { got += r[C.got] || 0; ate += r[C.ate] || 0; popDays += r[C.pop]; if (d >= 184 && d <= 274) aut += r[C.got] || 0; }
    if (d >= 1 && d <= 183) { g0 += r[C.got] || 0; a0 += r[C.ate] || 0; }   // 봄 · 여름(가을 앞) — 평상시
    if (d >= 240 && d <= 365 && r[C.pop] > 0) { const dd = (r[C.ate] || 0) > 0 ? r[C.food] / r[C.ate] : null; if (dd != null && (winterMin == null || dd < winterMin.days)) winterMin = { d, food: r[C.food], days: dd }; }
    if (r.length > C.ys) { hasWx = true; if (r[C.ys]) ys = r[C.ys]; if (r[C.wx] === 1) dry++; }
  }
  const landSell = Object.entries({ 나무: L.wood, 돌: L.stone, 짐승: L.game, 원석: L.ore, 주석: L.tin, 흑요석: L.obs, 옥: L.jade }).filter(([, x]) => x != null && x > 0).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([k, x]) => k + ' ' + (+x).toFixed(2));
  const lastJobs = (() => { for (let k = D.length - 1; k >= 0; k--) { const r = D[k][1][i]; if (r && r[C.pop] > 0) return r[C.jobs]; } return ''; })();
  const shock = ate > 0 ? aut * 0.3 : null;
  const verdict = !(got > 0) ? '—' : got < ate ? '제 힘으로 못 먹는다' : (got - (shock || 0) < ate ? '흉년 한 번에 넘어간다' : '버틴다');
  //   손(날 120) · 밭(날 120 · 150) · 날 1 ~ 150 거둔 ÷ 먹은 · 날씨 줄(날 1 ~ 183 — 짝 견줌)
  const job = (s, k) => { const m = String(s || '').match(new RegExp(k + '(\\d+)')); return m ? +m[1] : 0; };
  let r120 = null, r150 = null, g150 = 0, a150 = 0; const wxs = [];
  for (const [d, rows] of D) { const r = rows[i]; if (!r) continue; if (d >= 1 && d <= 150) { g150 += r[C.got] || 0; a150 += r[C.ate] || 0; } if (d === 120) r120 = r; if (d === 150) r150 = r; if (d >= 1 && d <= 183) wxs.push(r.length > C.wx ? r[C.wx] : '-'); }
  const hands = r120 ? { pop: r120[C.pop], food: ['farmer', 'fisher', 'forager', 'hunter'].reduce((s, k) => s + job(r120[C.jobs], k), 0), farmer: job(r120[C.jobs], 'farmer'), lumber: job(r120[C.jobs], 'lumberjack'),
    field120: r120[C.field], field150: r150 ? r150[C.field] : null, pop150: r150 ? r150[C.pop] : null, g150, a150 } : null;
  return { f: L.f, w: L.w, a: L.a, nb: L.nb || [], landN: Object.values(L).filter((x) => x != null).length, peak: pk, got, ate, bal: got - ate, ratio: ate > 0 ? got / ate : null, grow: a0 > 0 ? g0 / a0 : null, perCap: popDays > 0 ? (got - ate) / popDays : null,
    aut, shock, winterMin, landSell, jobs: lastJobs, verdict, empty, yearShock: hasWx ? ys : null, dryDays: hasWx ? dry : null, imp1, imp180, impShare: (got + imp1) > 0 ? imp1 / (got + imp1) : null, hands, wx: wxs.join('') };
}
// --- 읽기 ---
const dirs = fs.readdirSync(ROOTD).filter((d) => /^(new|old)-\d+-(base|v\d\d)$/.test(d)).sort();
const runs = { new: {}, old: {} }, VT = { new: {}, old: {} };
for (const d of dirs) {
  const [map, seed, tag] = d.split('-'); const J = load(path.join(ROOTD, d)); if (!J || !J.days || !J.days.length) continue;
  if (J.days[J.days.length - 1][0] < (+opt('--min-days') || 399)) continue;   // 덜 돈 판은 빼고 센다(표 머리에 판 수 · 시험 `--min-days`)
  (runs[map][seed] || (runs[map][seed] = {}))[tag] = runOf(J, tag);
  for (const n of WATCH) { const t = villageTable(J, n); if (t) ((VT[map][n] || (VT[map][n] = {}))[seed] || (VT[map][n][seed] = {}))[tag] = t; }
}
const SEEDS = ['1020', '7', '42'];
const tagsOf = (map, seed) => Object.keys((runs[map] || {})[seed] || {}).filter((t) => t !== 'base').sort();
// --- 지도마다 셈 ---
const S = {};
for (const map of ['old', 'new']) {
  const all = []; const per = {}; const vil = Object.fromEntries(WATCH.map((n) => [n, { n: 0, days: [], end: 0, kinds: {} }])); const chainKinds = {};
  for (const seed of SEEDS) {
    const tg = tagsOf(map, seed); per[seed] = { n: tg.length, any5: 0, emptyAll: [], pop: [] };
    for (const t of tg) {
      const r = runs[map][seed][t]; all.push(r);
      if (r.five.length) per[seed].any5++;
      per[seed].emptyAll.push(r.emptyN); per[seed].pop.push(r.popEnd);
      for (const n of WATCH) if (r.empty[n] != null) { vil[n].n++; vil[n].days.push(r.empty[n]); if (r.endEmpty.includes(n)) vil[n].end++; const k = r.chains[n].kind; vil[n].kinds[k] = (vil[n].kinds[k] || 0) + 1; }
      for (const [n, c] of Object.entries(r.chains)) chainKinds[c.kind] = (chainKinds[c.kind] || 0) + 1;
    }
  }
  const base = Object.fromEntries(SEEDS.map((s) => [s, runs[map][s] && runs[map][s].base ? runs[map][s].base : null]));
  const allV = {}; for (const r of all) for (const n of Object.keys(r.empty)) allV[n] = (allV[n] || 0) + 1;   // 어느 마을이든 — 마을마다 빈 판 수
  S[map] = { runs: all.length, any5: all.filter((r) => r.five.length).length, any5Of: all.length, anyAll: all.filter((r) => r.emptyN > 0).length, allV, per, vil, chainKinds, base,
    emptyAllMed: med(all.map((r) => r.emptyN)), emptyAllMean: all.length ? all.reduce((a, r) => a + r.emptyN, 0) / all.length : null, popMed: med(all.map((r) => r.popEnd)),
    epsMiss: all.filter((r) => !r.eps).map((r) => r.tag) };
}
// --- 짝(시드 · 흔들림) ---
let b = 0, c = 0, both = 0, none = 0; const pairs = [];
for (const seed of SEEDS) for (const t of tagsOf('new', seed)) {
  const rn = runs.new[seed] && runs.new[seed][t], ro = runs.old[seed] && runs.old[seed][t]; if (!rn || !ro) continue;
  const n5 = rn.five.length > 0, o5 = ro.five.length > 0;
  if (n5 && !o5) b++; else if (!n5 && o5) c++; else if (n5 && o5) both++; else none++;
  pairs.push({ seed, t, newFive: rn.five, oldFive: ro.five, newEmpty: rn.emptyN, oldEmpty: ro.emptyN, newPop: rn.popEnd, oldPop: ro.popEnd });
}
const pMc = binom2(b, c);
//   다섯 가운데 빈 마을 수(0 ~ 5)로도 짝을 견준다 — 부호 검정(새 > 옛 짝 · 새 < 옛 짝 · 같음은 뺀다 · 이항 양쪽)
let up = 0, down = 0, tie = 0, sumN = 0, sumO = 0;
for (const q of pairs) { const dn = q.newFive.length, dO = q.oldFive.length; sumN += dn; sumO += dO; if (dn > dO) up++; else if (dn < dO) down++; else tie++; }
const pSign = binom2(up, down);
//   마을마다 짝 — 그 마을만 본 맥니마(새만 빈 짝 b · 옛만 빈 짝 c) · 같은 짝에서 그 마을 날씨 줄이 같은 짝 · 첫 해 흉년(옛 · 새)
const PV = {};
for (const n of WATCH) {
  let bv = 0, cv = 0, bb = 0, wxSame = 0, ysSame = 0, badN = 0, badO = 0, nP = 0; const bySeed = {};
  for (const seed of SEEDS) for (const t of tagsOf('new', seed)) {
    const rn = runs.new[seed] && runs.new[seed][t], ro = runs.old[seed] && runs.old[seed][t]; if (!rn || !ro) continue;
    nP++; const en = rn.empty[n] != null, eo = ro.empty[n] != null; const q = bySeed[seed] || (bySeed[seed] = { nw: 0, od: 0, badEmpN: 0, badN: 0, badEmpO: 0, badO: 0 });
    if (en) q.nw++; if (eo) q.od++;
    if (en && !eo) bv++; else if (!en && eo) cv++; else if (en && eo) bb++;
    const vn = ((VT.new[n] || {})[seed] || {})[t], vo = ((VT.old[n] || {})[seed] || {})[t];
    if (vn && vo) { if (vn.wx === vo.wx) wxSame++; if (vn.yearShock === vo.yearShock) ysSame++; if (vn.yearShock < 0) { badN++; q.badN++; if (en) q.badEmpN++; } if (vo.yearShock < 0) { badO++; q.badO++; if (eo) q.badEmpO++; } }
  }
  const dirs3 = SEEDS.map((s) => (bySeed[s] ? Math.sign(bySeed[s].nw - bySeed[s].od) : 0));
  PV[n] = { pairs: nP, b: bv, c: cv, both: bb, p: binom2(bv, cv), wxSame, ysSame, badNew: badN, badOld: badO, bySeed, sameWay: dirs3.every((x) => x > 0) ? '새 > 옛 세 시드 다' : dirs3.every((x) => x < 0) ? '옛 > 새 세 시드 다' :
    (dirs3.every((x) => x >= 0) && dirs3.some((x) => x > 0)) ? `새 ≥ 옛(거꾸로 된 시드 0 · 같은 시드 ${dirs3.filter((x) => x === 0).length})` : (dirs3.every((x) => x <= 0) && dirs3.some((x) => x < 0)) ? `옛 ≥ 새(거꾸로 된 시드 0 · 같은 시드 ${dirs3.filter((x) => x === 0).length})` : '시드마다 갈림' };
}
const sys = (b + c > 0) ? (pMc < 0.05 ? (b > c ? '계통(새 지도가 더 넘긴다)' : '계통(옛 지도가 더 넘긴다)') : '운(갈리지 않는다)') : '운(어긋난 짝 0)';
// --- 표 ---
const L = [];
L.push(`판 수: 옛 지도 ${S.old.runs} · 새 지도 ${S.new.runs}(흔들림 판 · 시드 셋 × 스무) · 짝 ${pairs.length} · 본판 옛 ${SEEDS.filter((s) => S.old.base[s]).length} · 새 ${SEEDS.filter((s) => S.new.base[s]).length}`);
L.push('');
L.push('| 지도 | 다섯 가운데 하나라도 빈 판 | 1020 · 7 · 42 | 빈 마을(판 가운데 · 평균) | 끝 인구(판 가운데) | ' + WATCH.map((n) => (FIVE.includes(n) ? n : n + '(곁)')).join(' | ') + ' |');
L.push('|---|---|---|---|---|' + WATCH.map(() => '---').join('|') + '|');
for (const map of ['old', 'new']) {
  const s = S[map];
  L.push(`| ${map === 'old' ? '옛 지도' : '새 지도'} | **${s.any5}/${s.any5Of}** | ${SEEDS.map((x) => s.per[x].any5 + '/' + s.per[x].n).join(' · ')} | ${f1(s.emptyAllMed)} · ${f2(s.emptyAllMean)} | ${f0(s.popMed)} | ` +
    WATCH.map((n) => { const v = s.vil[n]; return v.n ? `${v.n}(날 ${f0(med(v.days))})` : '0'; }).join(' | ') + ' |');
}
L.push('');
for (const map of ['old', 'new']) { const s = S[map]; L.push(`${map === 'old' ? '옛 지도' : '새 지도'} — 어느 마을이든 빈 판 **${s.anyAll}/${s.runs}** · 마을마다 빈 판: ${Object.entries(s.allV).sort((x, y) => y[1] - x[1]).map(([n, k]) => n + ' ' + k).join(' · ') || '—'}`); L.push(''); }
L.push(`짝 비교(같은 시드 · 같은 흔들림 — 지도만 다르다): 새만 빈 짝 **${b}** · 옛만 빈 짝 **${c}** · 둘 다 ${both} · 둘 다 안 빔 ${none} → 맥니마 정확 p = **${pMc.toPrecision(3)}** → **${sys}**`);
L.push('');
L.push(`빈 마을 수(다섯 가운데 · 짝마다): 새 지도 평균 **${pairs.length ? (sumN / pairs.length).toFixed(2) : '—'}** ↔ 옛 지도 **${pairs.length ? (sumO / pairs.length).toFixed(2) : '—'}** · 새가 더 많은 짝 ${up} · 옛이 더 많은 짝 ${down} · 같음 ${tie} → 부호 검정 p = **${pSign.toPrecision(3)}**`);
L.push('');
L.push('| 마을(짝마다 그 마을만) | 새만 빈 짝 | 옛만 빈 짝 | 둘 다 | 맥니마 p(본페로니 × 5 — 다섯만) | 빈 판 옛 → 새(1020 · 7 · 42) | 같은 쪽? | 같은 짝에서 그 마을 날씨 줄(날 1 ~ 183) 같음 | 첫 해 흉년 판 옛 · 새 | 흉년 판에서 빔 옛 · 새 |');
L.push('|---|---|---|---|---|---|---|---|---|---|');
for (const n of WATCH) { const q = PV[n]; const bs = (s) => q.bySeed[s] || { nw: 0, od: 0, badEmpN: 0, badEmpO: 0 };
  L.push(`| ${n} | ${q.b} | ${q.c} | ${q.both} | ${q.p.toPrecision(3)}(${FIVE.includes(n) ? Math.min(1, q.p * FIVE.length).toPrecision(3) : '곁'}) | ${SEEDS.map((s) => bs(s).od).join(' · ')} → ${SEEDS.map((s) => bs(s).nw).join(' · ')} | ${q.sameWay} | ${q.wxSame}/${q.pairs} | ${q.badOld} · ${q.badNew} | ${SEEDS.reduce((a, s) => a + bs(s).badEmpO, 0)}/${q.badOld} · ${SEEDS.reduce((a, s) => a + bs(s).badEmpN, 0)}/${q.badNew} |`); }
L.push('');
L.push('| 본판(흔들림 없음) | 1020 | 7 | 42 |');
L.push('|---|---|---|---|');
for (const map of ['old', 'new']) L.push(`| ${map === 'old' ? '옛 지도' : '새 지도'} | ` + SEEDS.map((s) => { const r = S[map].base[s]; return r ? `인구 ${f0(r.popEnd)} · 빈 ${r.emptyN}${r.five.length ? '(' + r.five.join(' · ') + ')' : ''}` : '—'; }).join(' | ') + ' |');
L.push('');
L.push('| 지도 | 빈 마을 사슬(모든 빈 마을 · 흔들림 판) | 다섯 마을 사슬 |');
L.push('|---|---|---|');
for (const map of ['old', 'new']) { const s = S[map]; const k5 = {}; for (const n of FIVE) for (const [k, x] of Object.entries(s.vil[n].kinds)) k5[k] = (k5[k] || 0) + x;
  L.push(`| ${map === 'old' ? '옛 지도' : '새 지도'} | ${Object.entries(s.chainKinds).map(([k, x]) => k + ' ' + x).join(' · ') || '—'} | ${Object.entries(k5).map(([k, x]) => k + ' ' + x).join(' · ') || '—'} |`); }
L.push('');
L.push('| 마을 · 지도(빈 판만) | 빈 판 | 곳간 0 날(가운데) | 빈 날(가운데 · 가장 이른 · 늦은) | 곳간 0 날 사람 | 그 뒤 굶어 죽음 · 떠남 · 자연사(가운데) | 들여온 먹을 것/날 — 날 1 ~ 180 · 곳간 0 앞 예순 날(가운데) | 사슬 |');
L.push('|---|---|---|---|---|---|---|---|');
for (const n of WATCH) for (const map of ['old', 'new']) {
  const ch = []; for (const sd of SEEDS) for (const t of tagsOf(map, sd)) { const r = runs[map][sd][t]; if (r.chains[n]) ch.push(r.chains[n]); }
  if (!ch.length) continue; const m = (f) => med(ch.map(f)); const kinds = {}; for (const x of ch) kinds[x.kind] = (kinds[x.kind] || 0) + 1;
  const d0s = ch.map((x) => x.d0);
  L.push(`| ${n} · ${map === 'old' ? '옛' : '새'} | ${ch.length} | ${f0(m((x) => x.food0))} | ${f0(m((x) => x.d0))} · ${Math.min(...d0s)} · ${Math.max(...d0s)} | ${f0(m((x) => x.popFrom))} | ${f0(m((x) => x.fd))} · ${f0(m((x) => x.emig))} · ${f0(m((x) => x.nat))} | ${f1(m((x) => x.impEarly))} · ${f1(m((x) => x.impLate))} | ${Object.entries(kinds).map(([k, x]) => k + ' ' + x).join(' · ')} |`);
}
L.push('');
// 할 일 3
L.push('### 다섯 마을 표(할 일 3 — 판 전부(본판 + 흔들림) · 칸은 가운데 · 곳간 단위)');
L.push('');
L.push('| 마을 · 지도 | 비옥 · 물 | 사람 최대(날) · 그때 밭 칸 | 봄 · 여름 거둔 ÷ 먹은 | 첫 해 거둔 − 먹은(거둔 ÷ 먹은) | 첫 해 들여온 것(든 먹을 것 가운데 몫) | 가을 거둔 것 · 흉년 한 번 덜 몫 | 겨울 곳간 바닥(며칠치) | 판정(판 수) | 빈 판: 흉년 든 판 · 안 든 판 | 가까운 이웃 · 땅 · 끝 직업 |');
L.push('|---|---|---|---|---|---|---|---|---|---|---|');
const VSUM = {};
for (const n of WATCH) for (const map of ['old', 'new']) {
  const T = VT[map][n] || {}; const rows = [];
  for (const sd of SEEDS) for (const t of Object.keys(T[sd] || {})) rows.push(T[sd][t]);
  if (!rows.length) { L.push(`| ${n} · ${map === 'old' ? '옛' : '새'} | — | — | — | — | — | — | — | — | — | — |`); continue; }
  const m = (f) => med(rows.map(f));
  const vc = {}; for (const r of rows) vc[r.verdict] = (vc[r.verdict] || 0) + 1;
  const wx = rows.filter((r) => r.yearShock != null), bad = wx.filter((r) => r.yearShock < 0), good = wx.filter((r) => r.yearShock >= 0);
  const eb = bad.filter((r) => r.empty != null).length, eg = good.filter((r) => r.empty != null).length;
  const t0 = rows.reduce((a, r) => (r.landN > a.landN ? r : a), rows[0]);   // 땅 칸이 다 찍힌 판(본판 셋은 땅 칸을 덜 찍던 관찰기 — 땅은 두 지도 같다)
  VSUM[n + '·' + map] = { runs: rows.length, verdict: vc, grow: m((r) => r.grow), ratio: m((r) => r.ratio), bad: [eb, bad.length], good: [eg, good.length] };
  L.push(`| ${n} · ${map === 'old' ? '옛' : '새'} | ${f2(t0.f)} · ${f2(t0.w)} | ${f0(m((r) => r.peak.pop))}(날 ${f0(m((r) => r.peak.d))}) · ${f0(m((r) => r.peak.field))} | ${f2(m((r) => r.grow))} | ` +
    `${f0(m((r) => r.bal))}(${f2(m((r) => r.ratio))}) | ${f0(m((r) => r.imp1))}(${f0(100 * (m((r) => r.impShare) || 0))} %) | ${f0(m((r) => r.aut))} · ${f0(m((r) => r.shock))} | ${f1(m((r) => (r.winterMin ? r.winterMin.days : null)))} | ` +
    `${Object.entries(vc).map(([k, x]) => k + ' ' + x).join(' · ')} | ${wx.length ? `${eb}/${bad.length} · ${eg}/${good.length}` : '—'} | ${t0.nb.map(([x, d]) => x + ' ' + f0(d)).join(' · ')} · ${t0.landSell.join(' · ') || '—'} · ${t0.jobs || '—'} |`);
}
L.push('');
L.push('### 손 · 밭 · 거둔 것(흔들림 판 · 날 120 · 150 · 칸은 가운데) — 땅 · 비옥 · 물이 두 지도 같은데 무엇이 다른가');
L.push('');
L.push('| 마을 · 지도 | 사람(날 120 → 150) | 먹을 것 손(농부 · 어부 · 채집 · 사냥) · 몫 | 농부 | 나무꾼 | 밭 칸(날 120 → 150) | 날 1 ~ 150 거둔 ÷ 먹은 | 날 1 ~ 180 들여온 먹을 것 — 빈 판 · 산 판(가운데) |');
L.push('|---|---|---|---|---|---|---|---|');
for (const n of WATCH) for (const map of ['old', 'new']) {
  const T = VT[map][n] || {}; const H = [], RE = [], RS = [];
  for (const sd of SEEDS) for (const t of Object.keys(T[sd] || {})) { if (t === 'base') continue; const r = T[sd][t]; if (r.hands) H.push(r.hands); (r.empty != null ? RE : RS).push(r.imp180); }
  if (!H.length) continue; const m = (f) => med(H.map(f));
  L.push(`| ${n} · ${map === 'old' ? '옛' : '새'} | ${f0(m((h) => h.pop))} → ${f0(m((h) => h.pop150))} | ${f0(m((h) => h.food))} · ${f0(100 * m((h) => (h.pop ? h.food / h.pop : null)))} % | ${f0(m((h) => h.farmer))} | ${f0(m((h) => h.lumber))} | ${f0(m((h) => h.field120))} → ${f0(m((h) => h.field150))} | ${f2(m((h) => (h.a150 > 0 ? h.g150 / h.a150 : null)))} | ${RE.length ? f0(med(RE)) + '(' + RE.length + ')' : '—'} · ${RS.length ? f0(med(RS)) + '(' + RS.length + ')' : '—'} |`);
}
const md = L.join('\n');
console.log(md);
if (opt('--md')) fs.writeFileSync(opt('--md'), md + '\n');
//   JSON 은 작게 — 판마다 마을마다 줄 하나(수는 반올림 · 땅 · 이웃은 마을마다 한 번)
const rd = (x, k) => (x == null || !isFinite(x) ? null : Math.round(x * Math.pow(10, k || 0)) / Math.pow(10, k || 0));
const VC = {};
for (const map of ['old', 'new']) for (const n of WATCH) {
  const T = VT[map][n] || {}; const land = (() => { let best = null; for (const sd of SEEDS) for (const t of Object.keys(T[sd] || {})) { const r = T[sd][t]; if (!best || r.landN > best.landN) best = r; } return best; })();
  if (!land) continue;
  const runsC = {};
  for (const sd of SEEDS) for (const t of Object.keys(T[sd] || {})) { const r = T[sd][t];
    runsC[sd + '-' + t] = [r.empty, rd(r.got), rd(r.ate), rd(r.ratio, 3), rd(r.grow, 3), rd(r.imp1), rd(r.imp180), rd(r.aut), r.winterMin ? rd(r.winterMin.days, 1) : null, r.yearShock, r.dryDays, r.peak.pop, r.peak.d, r.peak.field, r.verdict,
      r.hands ? [r.hands.pop, r.hands.pop150, r.hands.food, r.hands.farmer, r.hands.lumber, r.hands.field120, r.hands.field150, rd(r.hands.g150), rd(r.hands.a150)] : null]; }
  (VC[map] || (VC[map] = {}))[n] = { f: land.f, w: land.w, nb: land.nb, landSell: land.landSell, runs: runsC };
}
const VCOLS = ['빈 날', '첫 해 거둔', '첫 해 먹은', '거둔 ÷ 먹은', '봄 · 여름 거둔 ÷ 먹은', '첫 해 들여온 것', '날 1 ~ 180 들여온 것', '가을 거둔', '겨울 바닥(며칠치)', '풍흉(−1 흉년)', '가뭄 날', '사람 최대', '그 날', '그때 밭 칸', '판정',
  '손 [사람 120 · 사람 150 · 먹을 것 손 · 농부 · 나무꾼 · 밭 120 · 밭 150 · 거둔 1 ~ 150 · 먹은 1 ~ 150]'];
if (opt('--json')) {
  const RUNS = {}; for (const map of ['old', 'new']) for (const sd of SEEDS) for (const [t, r] of Object.entries((runs[map] || {})[sd] || {})) RUNS[`${map}-${sd}-${t}`] = { pop: r.popEnd, empty: r.empty, five: r.five, chains: r.chains, eps: r.eps, epsVil: r.epsVil };
  const SS = {}; for (const map of ['old', 'new']) { const s = S[map]; SS[map] = { runs: s.runs, any5: s.any5, per: Object.fromEntries(SEEDS.map((x) => [x, { n: s.per[x].n, any5: s.per[x].any5 }])), vil: s.vil, chainKinds: s.chainKinds, emptyAllMed: s.emptyAllMed, emptyAllMean: s.emptyAllMean, popMed: s.popMed, epsMiss: s.epsMiss }; }
  fs.writeFileSync(opt('--json'), JSON.stringify({ S: SS, mcnemar: { b, c, both, none, p: pMc, verdict: sys }, sign: { up, down, tie, p: pSign, meanNew: pairs.length ? sumN / pairs.length : null, meanOld: pairs.length ? sumO / pairs.length : null },
    perVillage: PV, vsum: VSUM, pairs, runs: RUNS, villageCols: VCOLS, villages: VC }) + '\n');
}
if (opt('--curves')) {   // 빈 (판 · 마을) + 본판 — 열흘마다 사람 · 곳간 먹을 것
  const out = ['# T1532 벼랑 곡선 — 판 · 마을 · 빈 날 · 칸(사람 | 먹을 것) · 열흘마다 날 0 ~ 400'];
  for (const d of dirs) {
    const [map, seed, tag] = d.split('-'); const r = runs[map] && runs[map][seed] && runs[map][seed][tag]; if (!r) continue;
    const want = WATCH.filter((n) => tag === 'base' || r.empty[n] != null); if (!want.length) continue;
    const J = load(path.join(ROOTD, d)); if (!J) continue;
    for (const n of want) { const i = J.names.indexOf(n); const P = [], F = [];
      for (const [dd, rows] of J.days) if (dd % 10 === 0 && rows[i]) { P.push(rows[i][C.pop]); F.push(Math.round(rows[i][C.food])); }
      out.push(`${d}\t${n}\t${r.empty[n] != null ? r.empty[n] : '-'}\t사람\t${P.join(' ')}`); out.push(`${d}\t${n}\t${r.empty[n] != null ? r.empty[n] : '-'}\t먹을 것\t${F.join(' ')}`); }
  }
  fs.writeFileSync(opt('--curves'), out.join('\n') + '\n');
}
