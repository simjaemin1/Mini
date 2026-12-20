// T2233 표 — ㉣(㉡ + T1283_WOOD_DEMAND=1) 400날 · obs(days · days79 · t1690) + sw-hook 줄 · ㉠ ㉡ 은 T2225 · T2232 보고의 수를 옆에 적는다(그 판 원본은 지워짐)
// node t233.js <㉣ 폴더>
const fs = require('fs'), path = require('path');
const fmt = (x, d = 0) => (x == null || !isFinite(x)) ? '-' : (+x).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const q = (a, p) => { a = a.filter((x) => x != null && isFinite(x)).sort((x, y) => x - y); return a.length ? a[Math.min(a.length - 1, Math.floor(p * (a.length - 1)))] : NaN; };
const ln = (p) => fs.existsSync(p) ? fs.readFileSync(p, 'utf8').trim().split('\n').map((l) => { try { return JSON.parse(l); } catch (e) { return null; } }).filter(Boolean) : [];
const dir = process.argv[2];
const days = new Map(); for (const l of ln(path.join(dir, 'obs/t1655-on-1020.days.jsonl'))) days.set(l.day, l.rows);
const f79 = new Map(); for (const l of ln(path.join(dir, 'obs/t1655-on-1020.days79.jsonl'))) f79.set(l.day, l);
const t90 = new Map(); for (const l of ln(path.join(dir, 'obs/t1690-on-1020.days.jsonl'))) t90.set(l.day, l.vil || []);
const sw = []; for (const f of fs.readdirSync(dir).filter((f) => /^sw\.\d+\.jsonl$/.test(f))) for (const r of ln(path.join(dir, f))) if (r.day != null) sw.push(r);
const P = (s) => process.stdout.write(s + '\n');
const near = (M, d) => { let e = d; while (e > 0 && !M.has(e)) e--; return [e, M.get(e)]; };
const sorted = [...days.entries()].sort((a, b) => a[0] - b[0]);
const cum = (e, col) => { const prev = new Map(), acc = new Map(); for (const [dd, rr] of sorted) { if (dd > e) break; for (const r of rr) { const pv = prev.get(r[0]) || 0, b = r[col] || 0; acc.set(r[0], (acc.get(r[0]) || 0) + (b >= pv ? b - pv : b)); prev.set(r[0], b); } } let s = 0; for (const a of acc.values()) s += a; return s; };
const OLD = { // T2225 · T2232 보고의 수(㉠ 끔 · ㉡ 켬)
  99: { a: [3715, 0, 0, 0, 30.4, 4807, 47, 30.8], b: [2215, 0, 0, 0, 50.0, 2636, 76, 12.6] }, 199: { a: [6028, 0, 0, 438, 15.5, 26110, 40, 40.6], b: [2466, 0, 0, 0, 94.5, 5392, 63, 128.0] },
  299: { a: [6616, 0, 0, 1103, 0.2, 33808, 35, 55.9], b: [3168, 0, 0, 0, 71.6, 12344, 43, 132.0] }, 399: { a: [6773, 0, 0, 1482, 0.0, 31380, 32, 51.0], b: [3786, 0, 0, 0, 32.4, 17976, 38, 63.3] } };
P('# T2233 표 — ㉣ = ㉡ + `T1283_WOOD_DEMAND=1` · 판틀 run32.sh(= run25.sh + 관찰기 sw-hook) · 1020 · 400날 · ㉠ · ㉡ 은 T2225 · T2232 수');
P('\n## 1. 날 99 · 199 · 299 · 399');
P('| 날 | 팔 | 사람 | 굶어 누계 | 빈 | 떠남 누계 | 침상 막힌 마을-날 %(그 100날) | econ 나무 생산(그 100날) | 나무꾼 몸 | 농부 ÷ 사람 | 곳간 사람당 날치 | 집 침상(econ 주거 · 마을마다 마지막 바꾸기 날 합) |'); P('|---|---|---|---|---|---|---|---|---|---|---|---|');
for (const d of [99, 199, 299, 399]) {
  const o = OLD[d]; for (const [nm, a] of [['㉠', o.a], ['㉡', o.b]]) P(`| ${d} | ${nm} | ${fmt(a[0])} | ${a[1]} | ${a[2]} | ${fmt(a[3])} | ${fmt(a[4], 1)} | ${fmt(a[5])} | - | ${a[6]} % | ${fmt(a[7], 1)} | - |`);
  const [e, rows] = near(days, d); if (!rows || e < d - 5) continue; let p = 0, f = 0, fe = 0; for (const r of rows) { p += r[1]; f += r[2]; fe += r[3]; }
  let gN = 0, gT = 0, wood = 0; for (let dd = d - 98; dd <= d; dd++) { const l = f79.get(dd); if (!l) continue; for (const r of l.v) { gT++; gN += r[15] ? 1 : 0; } for (const v in l.f) wood += (l.f[v]['prod:w'] || [0])[0]; }
  let lj = null, hs = 0; const sws = sw.filter((r) => r.day <= e && r.N != null); if (sws.length) { const last = new Map(); for (const r of sws) last.set(r.v, r); lj = 0; for (const r of last.values()) { lj += r.lj || 0; hs += r.housing || 0; } }
  P(`| ${e} | **㉣** | ${fmt(p)} | ${fmt(cum(e, 5))} | ${rows.filter((r) => r[1] === 0).length} | ${fmt(cum(e, 7))} | ${fmt(gN / Math.max(1, gT) * 100, 1)} | ${fmt(wood)} | ${lj == null ? '-' : fmt(lj)}(econ) | ${fmt(f / p * 100)} % | ${fmt(fe / p, 1)} | ${hs ? fmt(hs) : '-'} |`); }
P('\n## 2. 관찰기 줄(바꾸기 날 · 그 사이 출생 · 바꾼 것)');
const gated = (r) => r.hcap != null && r.N >= r.hcap;
for (const [a, b] of [[1, 200], [201, 400]]) {
  const R = sw.filter((r) => r.day >= a && r.day <= b), G = R.filter((r) => r.calls > 0 && gated(r));
  const need = {}, sws = {}, born = {}; for (const r of R) { for (const k in r.need) need[k] = (need[k] || 0) + r.need[k]; for (const k in r.sw) sws[k] = (sws[k] || 0) + r.sw[k]; for (const k in r.born) born[k] = (born[k] || 0) + r.born[k]; }
  const famineWin = R.filter((r) => r.calls > 0 && r.feD < 30 && (r.need.farmer || 0) > 0 && r.houseNet).length;
  P(`- 날 ${a} ~ ${b}: 줄 ${fmt(R.length)} · 침상 막힌 줄 ${fmt(G.length)} · 그 줄 나무 목표(땔감 + 집) 가운데 ${fmt(q(G.map((r) => r.fuelNeed), 0.5), 2)} · 목표 대비 곳간 나무 가운데 ${fmt(q(G.map((r) => r.fuelNeed > 0 ? r.wood / r.fuelNeed : null), 0.5), 2)}배 · 나무꾼 ÷ 농부 값 가운데 ${fmt(q(G.map((r) => r.cv && r.cv[0] > 0 && r.cv[1] != null ? r.cv[1] / r.cv[0] : null), 0.5), 3)}`);
  P(`  - 피커가 나무꾼을 고른 수 ${fmt(need.lumberjack || 0)}(그 밖: ${Object.entries(need).sort((x, y) => y[1] - x[1]).slice(0, 6).map(([k, n]) => k + ' ' + n).join(' · ')}) · 기근 줄(곳간 30날치 밑 · 농부)이 집 안전망 조건 참인 줄을 이긴 수 ${fmt(famineWin)}`);
  P(`  - 나무꾼 → 농부 ${fmt(sws['lumberjack>farmer'] || 0)} · 농부 → 나무꾼 ${fmt(sws['farmer>lumberjack'] || 0)} · 출생 배정 나무꾼 ${fmt(born.lumberjack || 0)} / ${fmt(Object.values(born).reduce((s, x) => s + x, 0))}`); }
