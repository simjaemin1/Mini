#!/usr/bin/env node
// T1633 표 — node 계측/T1633_2026-12-05/도구/table.js → 계측/T1633_2026-12-05/표.md (730날 안 찬 런은 "진행 중")
const fs = require('fs'), path = require('path');
const HERE = __dirname, OUT = path.join(HERE, '..', '표.md');
const DIR = { OFF: path.join(HERE, '..', '..', 'T1593_2026-12-04', '도구', 'runs'), ON: path.join(HERE, '..', '..', 'T1593_2026-12-04', '도구', 'runs'), N1: path.join(HERE, 'runs'), N2: path.join(HERE, 'runs') };
const SEEDS = [1020, 7, 42], NEED = 730, WAIT = '진행 중';
const load = (a, s) => { try { const p = JSON.parse(fs.readFileSync(path.join(DIR[a], a + '_' + s, 'pop.json'), 'utf8')); const d = p.days || p; return Array.isArray(d) && d.length >= NEED ? { d: d.slice(0, NEED), names: p.names } : null; } catch (e) { return null; } };
const mean = (a) => a.reduce((s, x) => s + x, 0) / (a.length || 1);
const med = (a) => { const b = [...a].sort((x, y) => x - y), n = b.length; return n ? (n % 2 ? b[(n - 1) / 2] : (b[n / 2 - 1] + b[n / 2]) / 2) : NaN; };
const f = (x, n = 1) => (Number.isFinite(x) ? x.toFixed(n) : '—');
const pct = (a, b) => (a ? (b / a - 1) * 100 : NaN);          // b 가 a 보다 몇 % 큰가
const sg = (x) => (Number.isFinite(x) ? (x > 0 ? '+' : '') + x.toFixed(1) + ' %' : '—');
const type = (nm) => nm.replace(/\d+$/, '');
const L100 = (r) => r.d[0].vp.map((_, i) => mean(r.d.slice(630).map((x) => x.vp[i])));
const R = ['# T1633 잡음 폭 ↔ 길 규칙(ON) 효과', '', '끔 3벌 = OFF·N1(㉮ T1203_CREW_ROSTER)·N2(㉯ T537_SHORTCUT). 폭 ±x % = max(|N1−OFF|,|N2−OFF|)/OFF. 마을 값 = 끝 100날(630–729) 평균 인구. 안/밖: |ON−OFF|% 가 폭 % 보다 크면 밖.', ''];
const S = {};
for (const s of SEEDS) {
  const r = {}; for (const a of ['OFF', 'ON', 'N1', 'N2']) r[a] = load(a, s);
  if (!r.OFF) { S[s] = null; continue; }
  const N = ['N1', 'N2'].filter((a) => r[a]);
  const m = (run) => { const e = run.d[NEED - 1]; return { pop: e.pop, dead: e.dead, amt: e.tradeAmt, trades: e.trades, vp: L100(run) }; };
  const M = {}; for (const a in r) if (r[a]) M[a] = m(r[a]);
  const names = r.OFF.names, ty = names.map(type), types = [...new Set(ty)];
  const eq = r.N1 ? r.OFF.d.every((x, i) => x.pop === r.N1.d[i].pop && x.vp.join() === r.N1.d[i].vp.join()) : null;
  const eqDays = r.N1 ? r.OFF.d.filter((x, i) => x.pop !== r.N1.d[i].pop || x.vp.join() !== r.N1.d[i].vp.join()).length : null;
  const w = (get) => Math.max(0, ...N.map((a) => Math.abs(pct(get(M.OFF), get(M[a])))));   // 폭 %
  const vw = names.map((_, i) => Math.max(0, ...N.map((a) => Math.abs(pct(M.OFF.vp[i], M[a].vp[i])))));
  const vabs = names.map((_, i) => Math.max(0, ...N.map((a) => Math.abs(M[a].vp[i] - M.OFF.vp[i]))));
  const tsum = (a, t) => M[a].vp.reduce((q, v, i) => q + (ty[i] === t ? v : 0), 0);
  S[s] = { r, M, N, names, ty, types, eqDays, w, vw, vabs, tsum, partial: N.length < 2 };
}
const v = (s, a, g, d = 0) => (S[s].M[a] ? f(g(S[s].M[a]), d) : WAIT);
const wtxt = (s, g) => (!S[s].N.length ? WAIT : S[s].partial ? `±${f(S[s].w(g))} % (${S[s].N.join('만') || '없음'}${S[s].N.length ? '만' : ''})` : `±${f(S[s].w(g))} %`);
R.push('## 1. 끔 3벌 잡음 폭 (끝 인구·죽음·교역)', '', '| 시드 | 끝 인구 OFF / N1 / N2 | 폭 | 죽음 OFF / N1 / N2 | 폭 | tradeAmt OFF / N1 / N2 | 폭 | N1 vs OFF |', '|---|---|---|---|---|---|---|---|');
for (const s of SEEDS) {
  if (!S[s]) { R.push(`| ${s} | ${WAIT} (OFF 없음) | | | | | | |`); continue; }
  const t = (g, d) => `${v(s, 'OFF', g, d)} / ${v(s, 'N1', g, d)} / ${v(s, 'N2', g, d)}`;
  const e = S[s].r.N1 ? (S[s].eqDays === 0 ? 'N1 = OFF (0 차이 날)' : `N1 ≠ OFF (${S[s].eqDays} 날 다름)`) : WAIT;
  R.push(`| ${s} | ${t((x) => x.pop)} | ${wtxt(s, (x) => x.pop)} | ${t((x) => x.dead)} | ${wtxt(s, (x) => x.dead)} | ${t((x) => x.amt, 1)} | ${wtxt(s, (x) => x.amt)} | ${e} |`);
}
R.push('', 'trades(시도) 폭: ' + SEEDS.filter((s) => S[s]).map((s) => `${s} ${wtxt(s, (x) => x.trades)}`).join(' · '), '');
R.push('## 2. 마을 종류별 잡음 폭 (끝 100날 평균 합)', '', '| 시드 | 종류 | 합 OFF / N1 / N2 | 합 폭 | 마을별 폭 % 중앙 / 최대 | 마을별 폭 절대 최대 |', '|---|---|---|---|---|---|');
for (const s of SEEDS) {
  if (!S[s]) { R.push(`| ${s} | ${WAIT} | | | | |`); continue; }
  const o = S[s];
  for (const t of o.types) {
    const ix = o.names.map((_, i) => i).filter((i) => o.ty[i] === t), ws = ix.map((i) => o.vw[i]);
    const g = (a) => (o.M[a] ? f(o.tsum(a, t)) : WAIT);
    const sw = Math.max(0, ...o.N.map((a) => Math.abs(pct(o.tsum('OFF', t), o.tsum(a, t)))));
    R.push(!o.N.length ? `| ${s} | ${t} (${ix.length}) | ${f(o.tsum('OFF', t))} / ${WAIT} | ${WAIT} | | |` : `| ${s} | ${t} (${ix.length}) | ${g('OFF')} / ${g('N1')} / ${g('N2')} | ±${f(sw)} %${o.partial ? ' *' : ''} | ${f(med(ws))} / ${f(Math.max(...ws))} | ${f(Math.max(...ix.map((i) => o.vabs[i])), 2)} |`);
  }
}
R.push('', '(* = N1/N2 중 일부만 끝남)', '', '## 3. ON 효과 vs 잡음 폭 (핵심)', '', '| 시드 | 끝 인구 ON−OFF | 폭 | 안/밖 | 농촌 합(끝100) ON−OFF | 폭 | 안/밖 | 마을 밖↓ / 밖↑ / 안 |', '|---|---|---|---|---|---|---|---|');
const tops = [];
for (const s of SEEDS) {
  const o = S[s];
  if (!o || !o.M.ON || !o.N.length) { R.push(`| ${s} | ${WAIT} | | | | | | |`); continue; }
  const dp = pct(o.M.OFF.pop, o.M.ON.pop), wp = o.w((x) => x.pop);
  const fa = (o.tsum('OFF', '농촌')), dn = pct(fa, o.tsum('ON', '농촌'));
  const wn = Math.max(0, ...o.N.map((a) => Math.abs(pct(fa, o.tsum(a, '농촌')))));
  const io = (d, ww) => (Math.abs(d) > ww ? '밖' : '안');
  let lo = 0, hi = 0, inn = 0;
  const vs = o.names.map((nm, i) => { const d = pct(o.M.OFF.vp[i], o.M.ON.vp[i]); const out = Math.abs(d) > o.vw[i]; if (!out) inn++; else if (d < 0) lo++; else hi++; return { nm, i, d, diff: o.M.ON.vp[i] - o.M.OFF.vp[i] }; });
  R.push(`| ${s} | ${sg(dp)} | ±${f(wp)} %${o.partial ? ' *' : ''} | ${io(dp, wp)} | ${sg(dn)} | ±${f(wn)} %${o.partial ? ' *' : ''} | ${io(dn, wn)} | ${lo} / ${hi} / ${inn} |`);
  tops.push([s, vs.sort((a, b) => a.diff - b.diff).slice(0, 5).map((x) => `${x.nm} ${f(o.M.OFF.vp[x.i])}→${f(o.M.ON.vp[x.i])} (${sg(x.d)} · 폭 ±${f(o.vw[x.i])} % · ${Math.abs(x.d) > o.vw[x.i] ? '밖' : '안'})`)]);
}
R.push('', '### ON 손실 큰 마을 5곳 (끝100 평균 ON−OFF 가장 음수)', '');
for (const [s, l] of tops) R.push(`- 시드 ${s}: ` + l.join(' ; '));
R.push('', '## 4. N2 자체의 마을별 요동 상위 5 (N2−OFF, 끝100 평균)', '');
for (const s of SEEDS) {
  const o = S[s];
  if (!o) { R.push(`- 시드 ${s}: ${WAIT}`); continue; }
  if (!o.M.N2) { R.push(`- 시드 ${s}: N2 ${WAIT}`); continue; }
  const l = o.names.map((nm, i) => ({ nm, i, d: o.M.N2.vp[i] - o.M.OFF.vp[i] })).sort((a, b) => Math.abs(b.d) - Math.abs(a.d)).slice(0, 5);
  R.push(`- 시드 ${s}: ` + l.map((x) => `${x.nm} ${f(o.M.OFF.vp[x.i])}→${f(o.M.N2.vp[x.i])} (${sg(pct(o.M.OFF.vp[x.i], o.M.N2.vp[x.i]))})`).join(' ; '));
}
R.push('');
fs.writeFileSync(OUT, R.join('\n'));
console.log(R.join('\n'));
