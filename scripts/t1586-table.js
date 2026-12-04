#!/usr/bin/env node
'use strict';
// (@regress 없음 — 러너 밖 · T1586 할 일 1 표 · 계측 JSON 만 읽는다 · 판을 돌리거나 수를 제품에 되먹이지 않는다)
// === scripts/t1586-table.js — 옛 ↔ 새 지도 × 문(on/off) × 시드 서버 판 표(농촌11 · 농촌20 · 농촌21 가운데 빈 판) ==========
//   쓰는 법: node scripts/t1586-table.js <판 뿌리> [--md <표.md>] [--json <요약.json>] [--runs-out <dir>]
//     판 뿌리 = `<지도>-<시드>-<문>-<꼬리표>/{run-<시드>.json, curve.json.gz}` 자리들 · 끝난 판(done.txt rc=0 · run JSON 있음)만 센다(뿌리 옆 `../done.txt`).
//     빈다 = 마을 사람이 날 1 ~ 400 어느 날 0 · 끝에 빈 = 마지막 날 0. 짝 = 같은 (시드 · 문 · 꼬리표) 에서 지도만 다른 둘 · b = 새만 빈 짝 · c = 옛만 빈 짝 · 맥니마 정확 검정(이항 · 양쪽).
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const A = process.argv.slice(2);
const ROOT = A.find((a) => !a.startsWith('--') && (A.indexOf(a) === 0 || !A[A.indexOf(a) - 1].startsWith('--')));
const opt = (k) => { const i = A.indexOf(k); return i >= 0 ? A[i + 1] : null; };
if (!ROOT) { console.error('쓰는 법: node scripts/t1586-table.js <판 뿌리> [--md f] [--json f] [--runs-out dir]'); process.exit(2); }
const WATCH = ['농촌9', '농촌10', '농촌11', '농촌18', '농촌20', '농촌21', '어촌8'], FOCUS = ['농촌11', '농촌20', '농촌21'];
const SEEDS = ['1020', '7', '42'], DAYS = [100, 150, 200, 250, 300, 350, 400];
const C = { pop: 0, food: 1, fd: 16, nat: 17, emig: 18 };
function mcnemar(b, c) { const n = b + c; if (!n) return 1; const k = Math.min(b, c); let p = 0, t = Math.pow(0.5, n); for (let i = 0; i <= k; i++) { p += t; t = t * (n - i) / (i + 1); } return Math.min(1, 2 * p); }
const readJ = (f, gz) => { try { const b = fs.readFileSync(f); return JSON.parse(gz ? zlib.gunzipSync(b) : b); } catch (e) { return null; } };
const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
const f1 = (x) => (x == null ? '-' : (Math.round(x * 10) / 10).toString());
// --- 끝난 판 ---
let okSet = null; const dn = path.join(ROOT, '..', 'done.txt');
if (fs.existsSync(dn)) { okSet = new Set(); for (const l of fs.readFileSync(dn, 'utf8').split('\n')) { const m = l.match(/^\S+\s+(\S+)\s+rc=0\b/); if (m) okSet.add(m[1]); } }
const runs = [];
for (const d of fs.readdirSync(ROOT).sort()) {
  const m = d.match(/^(old|new)-(\d+)-(on|off)-(base|v\d\d)$/); if (!m) continue;
  if (okSet && !okSet.has(d)) continue;
  const R = readJ(path.join(ROOT, d, `run-${m[2]}.json`)); if (!R || !R.rows || !R.rows.length) continue;
  const J = readJ(path.join(ROOT, d, 'curve.json.gz'), true);
  const [, map, seed, door, tag] = m; const names = R.names;
  const emptyDay = {}; names.forEach((n, i) => { if (R.emptyDay && R.emptyDay[i] != null) emptyDay[n] = R.emptyDay[i]; });
  const lastRow = R.rows[R.rows.length - 1][1];
  const emptyEnd = names.filter((n, i) => lastRow[i] === 0);
  const watch = {};
  for (const n of WATCH) {
    const i = names.indexOf(n); if (i < 0) continue;
    const w = { pop: {}, minPop: null, minDay: null, emptyDay: emptyDay[n] != null ? emptyDay[n] : null, starveCum400: null, emigCum400: null, natCum400: null, foodZeroDay: null };
    for (const r of R.rows) { const p = r[1][i]; if (w.minPop == null || p < w.minPop) { w.minPop = p; w.minDay = r[0]; } if (DAYS.includes(r[0])) w.pop[r[0]] = p; }
    if (J && J.days) {
      let lastD = null;
      for (const [d, rows] of J.days) { const r = rows[i]; if (!r) continue; if (d > 60 && w.foodZeroDay == null && r[C.food] < 1) w.foodZeroDay = d; if (d <= 400) lastD = r; }
      if (lastD) { w.starveCum400 = lastD[C.fd]; w.emigCum400 = lastD[C.emig]; w.natCum400 = lastD[C.nat]; }
    }
    watch[n] = w;
  }
  runs.push({ map, seed, door, tag, pop400: lastRow.reduce((a, b) => a + b, 0), emptyEnd: emptyEnd.length, emptyAny: Object.keys(emptyDay).length, emptyVillages: emptyDay, emptyEndNames: emptyEnd, deadTot: R.deadTot, watch, hasCurve: !!J });
}
const sel = (f) => runs.filter(f);
const by = (map, seed, door, tag) => runs.find((r) => r.map === map && r.seed === seed && r.door === door && r.tag === tag);
const wAny = (r, n) => r.watch[n] && r.watch[n].emptyDay != null;
const wEnd = (r, n) => r.watch[n] && r.watch[n].pop[400] === 0;
const any3 = (r) => FOCUS.some((n) => wAny(r, n));
const pw = (r, n) => (r.watch[n] ? r.watch[n].pop[400] : '-');
const out = []; const P = (s) => out.push(s); const S = { n: runs.length, runs: runs.map((r) => `${r.map}-${r.seed}-${r.door}-${r.tag}`) };
P(`# T1586 판 표 (끝난 판 ${runs.length}개 · 곡선 있는 판 ${runs.filter((r) => r.hasCurve).length})\n`);
// (a)
P('## (a) 문 × 지도\n\n| 문 | 지도 | 판 | 농촌11 빈(끝) | 농촌20 빈(끝) | 농촌21 빈(끝) | 셋 중 하나 | 끝 사람 평균 | 끝 사람(시드별) | 빈 마을 수 평균 |\n|---|---|---|---|---|---|---|---|---|---|');
S.a = {};
for (const door of ['on', 'off']) for (const map of ['old', 'new']) {
  const g = sel((r) => r.door === door && r.map === map); if (!g.length) continue;
  const cell = (n) => `${g.filter((r) => wAny(r, n)).length}(${g.filter((r) => wEnd(r, n)).length})`;
  const perSeed = SEEDS.map((s) => { const x = sel((r) => r.door === door && r.map === map && r.seed === s).map((r) => r.pop400); return x.length ? `${s}:${x.join('/')}` : null; }).filter(Boolean).join(' · ');
  const a = { n: g.length, pop400Mean: mean(g.map((r) => r.pop400)), emptyAnyMean: mean(g.map((r) => r.emptyAny)), any3: g.filter(any3).length };
  FOCUS.forEach((n) => { a[n] = { any: g.filter((r) => wAny(r, n)).length, end: g.filter((r) => wEnd(r, n)).length }; });
  S.a[`${door}-${map}`] = a;
  P(`| ${door} | ${map} | ${g.length} | ${cell('농촌11')} | ${cell('농촌20')} | ${cell('농촌21')} | ${a.any3} | ${f1(a.pop400Mean)} | ${perSeed} | ${f1(a.emptyAnyMean)} |`);
}
// (b)
P('\n## (b) 본판(base) 시드별 · 옛 ↔ 새\n\n| 시드 | 문 | 끝 사람 옛↔새 | 빈 마을(빈/끝) 옛↔새 | 농촌11 끝 사람 옛↔새 | 농촌20 | 농촌21 |\n|---|---|---|---|---|---|---|');
S.b = [];
for (const seed of SEEDS) for (const door of ['on', 'off']) {
  const o = by('old', seed, door, 'base'), n = by('new', seed, door, 'base'); if (!o && !n) continue;
  const g = (r, f) => (r ? f(r) : '·');
  P(`| ${seed} | ${door} | ${g(o, (r) => r.pop400)} ↔ ${g(n, (r) => r.pop400)} | ${g(o, (r) => r.emptyAny + '/' + r.emptyEnd)} ↔ ${g(n, (r) => r.emptyAny + '/' + r.emptyEnd)} | ${g(o, (r) => pw(r, '농촌11'))} ↔ ${g(n, (r) => pw(r, '농촌11'))} | ${g(o, (r) => pw(r, '농촌20'))} ↔ ${g(n, (r) => pw(r, '농촌20'))} | ${g(o, (r) => pw(r, '농촌21'))} ↔ ${g(n, (r) => pw(r, '농촌21'))} |`);
  S.b.push({ seed, door, old: o && { pop400: o.pop400, emptyAny: o.emptyAny, emptyEnd: o.emptyEnd }, new: n && { pop400: n.pop400, emptyAny: n.emptyAny, emptyEnd: n.emptyEnd } });
}
// (c)
S.c = {};
const pairsOf = (f) => { const ps = []; for (const o of sel((r) => r.map === 'old' && f(r))) { const n = by('new', o.seed, o.door, o.tag); if (n) ps.push([o, n]); } return ps; };
const cTab = (title, key, f) => {
  const ps = pairsOf(f); P(`\n## (c) 짝 — ${title} (짝 ${ps.length})\n\n| 마을 | b 새만 빈 | c 옛만 빈 | 둘 다 빈 | p(맥니마) | 시드별 b/c |\n|---|---|---|---|---|---|`);
  S.c[key] = { pairs: ps.length };
  for (const nm of [...FOCUS, '셋 중 하나']) {
    const e = (r) => (nm === '셋 중 하나' ? any3(r) : wAny(r, nm));
    let b = 0, c = 0, both = 0; const ps2 = {};
    for (const [o, n] of ps) { const eo = e(o), en = e(n); const k = (ps2[o.seed] = ps2[o.seed] || [0, 0]); if (en && !eo) { b++; k[0]++; } else if (eo && !en) { c++; k[1]++; } else if (eo && en) both++; }
    const p = mcnemar(b, c);
    const sd = SEEDS.filter((s) => ps2[s]).map((s) => `${s}: ${ps2[s][0]}/${ps2[s][1]}`).join(' · ');
    S.c[key][nm] = { b, c, both, p, perSeed: ps2 };
    P(`| ${nm} | ${b} | ${c} | ${both} | ${p.toFixed(4)} | ${sd} |`);
  }
};
cTab('문 on · 모든 꼬리표', 'on-all', (r) => r.door === 'on');
cTab('문 off · base', 'off-base', (r) => r.door === 'off' && r.tag === 'base');
// (d)
P('\n## (d) 문 on ↔ off (base) · 지도 × 시드\n\n| 지도 | 시드 | 끝 사람 on↔off | 빈 마을(빈) on↔off | 농촌11 끝 사람 on↔off | 농촌20 | 농촌21 |\n|---|---|---|---|---|---|---|');
S.d = [];
for (const map of ['old', 'new']) for (const seed of SEEDS) {
  const on = by(map, seed, 'on', 'base'), off = by(map, seed, 'off', 'base'); if (!on && !off) continue;
  const g = (r, f) => (r ? f(r) : '·');
  P(`| ${map} | ${seed} | ${g(on, (r) => r.pop400)} ↔ ${g(off, (r) => r.pop400)} | ${g(on, (r) => r.emptyAny)} ↔ ${g(off, (r) => r.emptyAny)} | ${g(on, (r) => pw(r, '농촌11'))} ↔ ${g(off, (r) => pw(r, '농촌11'))} | ${g(on, (r) => pw(r, '농촌20'))} ↔ ${g(off, (r) => pw(r, '농촌20'))} | ${g(on, (r) => pw(r, '농촌21'))} ↔ ${g(off, (r) => pw(r, '농촌21'))} |`);
  S.d.push({ map, seed, on: on && { pop400: on.pop400, emptyAny: on.emptyAny }, off: off && { pop400: off.pop400, emptyAny: off.emptyAny } });
}
P('\n새 − 옛 빈 마을 수 차(본판 짝 · 문별) — 차가 줄면 문이 격차를 줄인 것:\n');
S.dGap = {};
for (const door of ['on', 'off']) { const gaps = []; for (const seed of SEEDS) { const o = by('old', seed, door, 'base'), n = by('new', seed, door, 'base'); if (o && n) gaps.push(n.emptyAny - o.emptyAny); } S.dGap[door] = { gaps, mean: mean(gaps) }; P(`- 문 ${door}: 시드별 ${gaps.length ? gaps.join(' / ') : '·'} · 평균 ${f1(mean(gaps))}`); }
const md = out.join('\n') + '\n';
if (opt('--md')) { fs.mkdirSync(path.dirname(opt('--md')), { recursive: true }); fs.writeFileSync(opt('--md'), md); } else process.stdout.write(md);
if (opt('--json')) { fs.mkdirSync(path.dirname(opt('--json')), { recursive: true }); fs.writeFileSync(opt('--json'), JSON.stringify(S, null, 1)); }
if (opt('--runs-out')) { const d = opt('--runs-out'); fs.mkdirSync(d, { recursive: true }); for (const r of runs) { const { hasCurve, emptyEndNames, ...o } = r; fs.writeFileSync(path.join(d, `${r.map}-${r.seed}-${r.door}-${r.tag}.json`), JSON.stringify(o)); } }
console.error(`t1586-table: 판 ${runs.length}개`);
