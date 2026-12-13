// T2225 표 — 밭 세계 묶음 끔(off) ↔ 켬(on) · run25.sh 판 obs 폴더 둘 · node t225.js <off obs> <on obs> > 표_밭세계.md
// days.jsonl 행 = [id, 사람, econ 농부, 곳간 fe(사람-날), 죽음, 굶어, 늙어, 떠남, 출생, 밭 칸, …] · 4 ~ 8 은 마디마다 0 에서 다시 셈 → 날마다 차로 풂.
// t1690 vil 행 = [id, 빈 칸 문 8(빈 칸 · 창 닫힘 · 씨 없음 · 손에 씨 · 한 해 한 번 · 고를 수 있음 · T1243 끔 · 맡김), 못 받은 때 문, 심음, 개간 참, 개간 거짓, 일감 받음, 못 받음, 농부 몸, econ 농부, 갈아 둔 칸, 몸 수, …]
const fs = require('fs'), path = require('path');
const fmt = (x, d = 0) => (x == null || !isFinite(x)) ? '-' : (+x).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const ln = (p) => fs.existsSync(p) ? fs.readFileSync(p, 'utf8').trim().split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch (e) { return null; } }).filter(Boolean) : [];
function load(dir, A) {
  const D = new Map(); for (const l of ln(path.join(dir, `t1655-${A}-1020.days.jsonl`))) D.set(l.day, new Map(l.rows.map((r) => [r[0], r])));
  const F = new Map(); for (const l of ln(path.join(dir, `t1655-${A}-1020.days79.jsonl`))) F.set(l.day, l.f || {});
  const T = new Map(); for (const l of ln(path.join(dir, `t1690-${A}-1020.days.jsonl`))) T.set(l.day, l.vil || []);
  const days = [...D.keys()].sort((a, b) => a - b);
  const cum = new Map(), prev = new Map(), acc = new Map();   // 누계(마디 다시 셈 풂) — 열 4 ~ 8
  for (const d of days) { const o = new Map(); for (const [v, r] of D.get(d)) { const p = prev.get(v) || [0, 0, 0, 0, 0], a = acc.get(v) || [0, 0, 0, 0, 0], n = [];
      for (let i = 0; i < 5; i++) { const b = r[4 + i] || 0; a[i] += b >= p[i] ? b - p[i] : b; n.push(b); } prev.set(v, n); acc.set(v, a); o.set(v, a.slice()); } cum.set(d, o); }
  return { D, F, T, days, cum, last: days[days.length - 1] };
}
const near = (X, M, d) => { if (d > X.last + 1) return [null, null]; for (let e = d; e >= 1; e--) if (M.has(e)) return [e, M.get(e)]; return [null, null]; };
const sum = (m, i) => { let s = 0; for (const r of m.values()) s += r[i] || 0; return s; };
const X = { off: load(process.argv[2], 'off'), on: load(process.argv[3], 'on') };
const out = []; const P = (s) => out.push(s);
P('# T2225 표 — 밭 세계 묶음 끔(㉠ off) ↔ 켬(㉡ on) · 같은 판틀 run25.sh(T1747 run47 · 몸 무제한 · 가상 시계 · 시드 1020)');
P(`- 끝 날 ㉠ ${X.off.last} · ㉡ ${X.on.last} · 끊은 날(100 · 200 · 300)은 줄이 없어 그 앞날로 읽음`);
P('\n## 1. 날 100 · 200 · 300 · 400');
P('| 날 | 팔 | 사람 | 굶어 죽음 누계 | 모든 죽음 누계 | 떠남 누계 | 출생 누계 | 빈 마을 | 곳간 사람당 날치 | econ 농부 | 농부 몸 | 갈아 둔 칸 · 사람당 |'); P('|---|---|---|---|---|---|---|---|---|---|---|---|');
for (const d of [100, 200, 300, 400]) for (const A of ['off', 'on']) { const x = X[A]; const [e, m] = near(x, x.D, d); if (!m) { P(`| ${d} | ${A} | - |||||||||| `); continue; }
  const c = x.cum.get(e); let st = 0, de = 0, lv = 0, bo = 0; for (const a of c.values()) { de += a[0]; st += a[1]; lv += a[3]; bo += a[4]; }
  const pop = sum(m, 1), [, tv] = near(x, x.T, d); let bf = 0; if (tv) for (const r of tv) bf += r[8] || 0;
  P(`| ${e} | ${A === 'off' ? '㉠' : '㉡'} | ${fmt(pop)} | ${fmt(st)} | ${fmt(de)} | ${fmt(lv)} | ${fmt(bo)} | ${[...m.values()].filter((r) => r[1] === 0).length} | ${fmt(sum(m, 3) / pop, 1)} | ${fmt(sum(m, 2))} | ${fmt(bf)} | ${fmt(sum(m, 9))} · ${fmt(sum(m, 9) / pop, 1)} |`); }
P('\n## 2. 먹을 것 흐름(fe = 사람-날) · 날 1 ~ 365 와 366 ~ 끝');
const flows = (x, a, b) => { const o = {}; for (let d = a; d <= b; d++) { const f = x.F.get(d); if (!f) continue; for (const v in f) for (const k in f[v]) { const t = k.split(':')[0]; o[t] = (o[t] || [0, 0]); o[t][0] += f[v][k][0] || 0; o[t][1] += f[v][k][1] || 0; } } return o; };
for (const A of ['off', 'on']) for (const [a, b] of [[1, 365], [366, 400]]) { const o = flows(X[A], a, b); P(`- ${A === 'off' ? '㉠' : '㉡'} 날 ${a} ~ ${b}: ` + Object.keys(o).sort().map((k) => `${k} ${fmt(o[k][0])}/${fmt(o[k][1])}`).join(' · ')); }
P('\n## 3. ㉡ 농부 몸 한 해 거둠(날 1 ~ 365) · 사람당 심은 칸 · 빈 칸 까닭');
{ const x = X.on; let hv = 0; for (let d = 1; d <= 365; d++) { const f = x.F.get(d); if (!f) continue; for (const v in f) for (const k in f[v]) if (k.startsWith('harvB')) hv += f[v][k][0] || 0; }
  let bs = 0, bn = 0; for (let d = 1; d <= 365; d++) { const t = x.T.get(d); if (!t) continue; let s = 0; for (const r of t) s += r[8] || 0; bs += s; bn++; }
  const bm = bs / Math.max(1, bn); P(`- 몸이 거둔 것(harvB) 날 1 ~ 365 = ${fmt(hv)} fe · 농부 몸 날 평균 ${fmt(bm, 1)} → 몸 하나 한 해 ${fmt(hv / bm)} fe (고증 1,830 의 ${fmt(hv / bm / 1830 * 100)} %)`);
  for (const [sa, sb] of [[30, 120], [395, 400]]) { let sown = 0; for (let d = sa; d <= sb; d++) { const t = x.T.get(d); if (t) for (const r of t) sown += r[3] || 0; }
    const [e, m] = near(x, x.D, sb); if (!m) continue; const pop = sum(m, 1), fs_ = sum(m, 9), need = 16.4 * pop, miss = Math.max(0, need - sown), noTill = Math.max(0, need - fs_);
    const cl = [0, 0, 0, 0, 0, 0, 0, 0]; for (let d = sa; d <= sb; d++) { const t = x.T.get(d); if (t) for (const r of t) if (r[1]) for (let i = 0; i < 8; i++) cl[i] += r[1][i] || 0; }
    const E = cl[0] || 1;
    P(`- 봄 날 ${sa} ~ ${sb}: 심은 칸 ${fmt(sown)} · 사람(날 ${e}) ${fmt(pop)} → 사람당 ${fmt(sown / pop, 1)}(고증 16.4) · 갈아 둔 칸 ${fmt(fs_)} · 모자란 칸 ${fmt(miss)} 가운데 갈아 둔 칸 없음 ${fmt(Math.min(noTill, miss))}(${fmt(Math.min(noTill, miss) / Math.max(1, miss) * 100, 1)} %)`);
    P(`  - 빈 칸-날 ${fmt(cl[0])} 의 문: 창 닫힘 ${fmt(cl[1] / E * 100, 1)} % · 씨 없음 ${fmt(cl[2] / E * 100, 1)} %(그중 손에 씨 ${fmt(cl[3] / E * 100, 1)} %) · 한 해 한 번 ${fmt(cl[4] / E * 100, 1)} % · 고를 수 있는데 남음(일손) ${fmt(cl[5] / E * 100, 1)} % · 맡김 ${fmt(cl[7] / E * 100, 1)} %`); } }
process.stdout.write(out.join('\n') + '\n');
// ── 4. 까닭 가름 줄: 침상 문(출생 막힘) · 나무 생산 · 농부 몫 · 몸 거둠 달마다
{ const P2 = (s) => process.stdout.write(s + '\n'); P2('\n## 4. 까닭 가름 — 100날 덩이');
  P2('| 덩이 | 팔 | 침상 상한에 막힌 마을-날 % | 굶주림 항 마을-날 % | 곡식 생산(econ 식) fe | 몸 거둠 fe | 나무 생산 fe | 사냥 fe | econ 농부 ÷ 사람(덩이 끝) |'); P2('|---|---|---|---|---|---|---|---|---|');
  for (const [a, b] of [[1, 100], [101, 200], [201, 300], [301, 400]]) for (const A of ['off', 'on']) { const x = X[A]; let g = 0, h = 0, n = 0; const fl = {};
    for (let d = a; d <= b; d++) { const f = x.F.get(d); if (f) for (const v in f) for (const k in f[v]) { fl[k] = (fl[k] || 0) + (f[v][k][0] || 0); } }
    for (const l of ln(path.join(A === 'off' ? process.argv[2] : process.argv[3], `t1655-${A}-1020.days79.jsonl`))) { if (l.day < a || l.day > b) continue; for (const r of l.v) { n++; g += r[15] ? 1 : 0; h += (r[14] || 0) > 0 ? 1 : 0; } }
    const [, m] = near(x, x.D, b); const hv = Object.keys(fl).filter((k) => k.startsWith('harvB')).reduce((s, k) => s + fl[k], 0);
    P2(`| ${a} ~ ${b} | ${A === 'off' ? '㉠' : '㉡'} | ${fmt(g / n * 100, 1)} | ${fmt(h / n * 100, 1)} | ${fmt(fl['prod:g'] || 0)} | ${fmt(hv)} | ${fmt(fl['prod:w'] || 0)} | ${fmt(fl['hunt:m'] || 0)} | ${m ? fmt(sum(m, 2) / sum(m, 1) * 100) + ' %' : '-'} |`); } }
