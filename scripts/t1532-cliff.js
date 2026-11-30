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
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const args = process.argv.slice(2);
const opt = (k) => (args.includes(k) ? args[args.indexOf(k) + 1] : null);
const ROOTD = args.find((a, i) => !a.startsWith('--') && !['--json', '--md', '--min-days'].includes(args[i - 1]));
if (!ROOTD) { console.error('쓰는 법: node scripts/t1532-cliff.js <판 뿌리> [--json f] [--md f]'); process.exit(2); }
const FIVE = ['농촌9', '농촌11', '농촌18', '농촌20', '농촌21'], EXTRA = ['어촌8'], WATCH = FIVE.concat(EXTRA);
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
function chainOf(days, i, d0) {   // 빈 마을 i 의 죽는 사슬(빈 날 d0)
  let food0 = null, hmax = 0;
  for (const [d, rows] of days) { if (d >= d0) break; const r = rows[i]; if (!r) continue; if (d >= 60 && food0 == null && r[C.food] < 1) food0 = d; if (r[C.hunger] > hmax) hmax = r[C.hunger]; }
  const at = (d) => { let best = null; for (const [dd, rows] of days) { if (dd > d) break; best = rows[i]; } return best; };
  const from = food0 != null ? food0 : Math.max(1, d0 - 60), r0 = at(from), r1 = at(d0);
  const dl = (k) => (r0 && r1 && r1.length > k ? r1[k] - r0[k] : null);
  const fd = dl(C.fd), em = dl(C.emig), nat = dl(C.nat);
  const kind = food0 == null ? '먹을 것 밖' : (em != null && fd != null && em >= fd ? '먹을 것 → 이주' : '먹을 것 → 굶어 죽음');
  return { food0, d0, popFrom: r0 ? r0[C.pop] : null, fd, emig: em, nat, hmax: +hmax.toFixed(2), kind };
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
  let pk = { pop: -1 }, got = 0, ate = 0, aut = 0, popDays = 0, winterMin = null, ys = 0, wx = {};
  for (const [d, rows] of D) {
    const r = rows[i]; if (!r) continue;
    if (r[C.pop] > pk.pop) pk = { pop: r[C.pop], d, field: r[C.field] };
    if (d >= 1 && d <= 365) { got += r[C.got] || 0; ate += r[C.ate] || 0; popDays += r[C.pop]; if (d >= 184 && d <= 274) aut += r[C.got] || 0; }
    if (d >= 240 && d <= 365 && r[C.pop] > 0) { const dd = (r[C.ate] || 0) > 0 ? r[C.food] / r[C.ate] : null; if (dd != null && (winterMin == null || dd < winterMin.days)) winterMin = { d, food: r[C.food], days: dd }; }
    if (r.length > C.ys) { if (r[C.ys]) ys = r[C.ys]; if (r[C.wx]) wx[r[C.wx]] = (wx[r[C.wx]] || 0) + 1; }
  }
  const landSell = Object.entries({ 나무: L.wood, 돌: L.stone, 짐승: L.game, 원석: L.ore, 주석: L.tin, 흑요석: L.obs, 옥: L.jade }).filter(([, x]) => x != null && x > 0).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([k, x]) => k + ' ' + (+x).toFixed(2));
  const lastJobs = (() => { for (let k = D.length - 1; k >= 0; k--) { const r = D[k][1][i]; if (r && r[C.pop] > 0) return r[C.jobs]; } return ''; })();
  const shock = ate > 0 ? aut * 0.3 : null;
  const verdict = !(got > 0) ? '—' : got < ate ? '제 힘으로 못 먹는다' : (got - (shock || 0) < ate ? '흉년 한 번에 넘어간다' : '버틴다');
  return { f: L.f, w: L.w, a: L.a, nb: L.nb || [], peak: pk, got, ate, bal: got - ate, ratio: ate > 0 ? got / ate : null, perCap: popDays > 0 ? (got - ate) / popDays : null, aut, shock, winterMin, landSell, jobs: lastJobs, verdict, yearShock: ys, weatherDays: wx };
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
  S[map] = { runs: all.length, any5: all.filter((r) => r.five.length).length, any5Of: all.length, per, vil, chainKinds, base,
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
const sys = (b + c > 0) ? (pMc < 0.05 ? (b > c ? '계통(새 지도가 더 넘긴다)' : '계통(옛 지도가 더 넘긴다)') : '운(갈리지 않는다)') : '운(어긋난 짝 0)';
// --- 표 ---
const L = [];
L.push(`판 수: 옛 지도 ${S.old.runs} · 새 지도 ${S.new.runs}(흔들림 판 · 시드 셋 × 스무) · 짝 ${pairs.length} · 본판 옛 ${SEEDS.filter((s) => S.old.base[s]).length} · 새 ${SEEDS.filter((s) => S.new.base[s]).length}`);
L.push('');
L.push('| 지도 | 다섯 가운데 하나라도 빈 판 | 1020 · 7 · 42 | 빈 마을(판 가운데 · 평균) | 끝 인구(판 가운데) | 농촌9 | 농촌11 | 농촌18 | 농촌20 | 농촌21 | 어촌8 |');
L.push('|---|---|---|---|---|---|---|---|---|---|---|');
for (const map of ['old', 'new']) {
  const s = S[map];
  L.push(`| ${map === 'old' ? '옛 지도' : '새 지도'} | **${s.any5}/${s.any5Of}** | ${SEEDS.map((x) => s.per[x].any5 + '/' + s.per[x].n).join(' · ')} | ${f1(s.emptyAllMed)} · ${f2(s.emptyAllMean)} | ${f0(s.popMed)} | ` +
    WATCH.map((n) => { const v = s.vil[n]; return v.n ? `${v.n}(날 ${f0(med(v.days))})` : '0'; }).join(' | ') + ' |');
}
L.push('');
L.push(`짝 비교(같은 시드 · 같은 흔들림 — 지도만 다르다): 새만 빈 짝 **${b}** · 옛만 빈 짝 **${c}** · 둘 다 ${both} · 둘 다 안 빔 ${none} → 맥니마 정확 p = **${pMc.toPrecision(3)}** → **${sys}**`);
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
// 할 일 3
L.push('### 다섯 마을 표(할 일 3 — 본판 · 시드 셋의 가운데 · 곳간 단위)');
L.push('');
L.push('| 마을 · 지도 | 비옥 · 물 | 사람 최대(날) · 그때 밭 칸 | 첫 해 거둔 것 − 먹은 것(거둔 ÷ 먹은) | 1인 하루 수지 | 가을 거둔 것 · 흉년 한 번 덜 몫 | 겨울 곳간 바닥(며칠치) | 가까운 이웃 | 땅의 팔 것 · 끝 직업 | 판정(시드 셋) |');
L.push('|---|---|---|---|---|---|---|---|---|---|');
for (const n of WATCH) for (const map of ['old', 'new']) {
  const T = VT[map][n] || {}; const rows = SEEDS.map((s) => (T[s] && T[s].base) || (T[s] && T[s][Object.keys(T[s]).sort()[0]]) || null).filter(Boolean);
  if (!rows.length) { L.push(`| ${n} · ${map === 'old' ? '옛' : '새'} | — | — | — | — | — | — | — | — | — |`); continue; }
  const m = (k) => med(rows.map((r) => r[k]));
  const t0 = rows[0];
  L.push(`| ${n} · ${map === 'old' ? '옛' : '새'} | ${f2(t0.f)} · ${f2(t0.w)} | ${f0(med(rows.map((r) => r.peak.pop)))}(날 ${f0(med(rows.map((r) => r.peak.d)))}) · ${f0(med(rows.map((r) => r.peak.field)))} | ${f0(m('bal'))}(${f2(m('ratio'))}) | ${f2(m('perCap'))} | ${f0(m('aut'))} · ${f0(m('shock'))} | ` +
    `${f1(med(rows.map((r) => r.winterMin ? r.winterMin.days : null)))} | ${t0.nb.map(([x, d]) => x + ' ' + f0(d)).join(' · ')} | ${t0.landSell.join(' · ') || '—'} · ${t0.jobs || '—'} | ${rows.map((r) => r.verdict).join(' / ')} |`);
}
const md = L.join('\n');
console.log(md);
if (opt('--md')) fs.writeFileSync(opt('--md'), md + '\n');
if (opt('--json')) fs.writeFileSync(opt('--json'), JSON.stringify({ S, pairs, mcnemar: { b, c, both, none, p: pMc, verdict: sys }, villages: VT }, null, 1));
