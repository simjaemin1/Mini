// T2232 표 — sw-hook 줄(바꾸기 날마다 마을 한 줄 · 그 사이 출생 · 바꾼 것 누계) + t1655 days79(그날 침상 막힘 r[15]) · node t232.js <㉡ 폴더> <㉢ 폴더>
const fs = require('fs'), path = require('path');
const fmt = (x, d = 0) => (x == null || !isFinite(x)) ? '-' : (+x).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const q = (a, p) => { a = a.filter((x) => x != null && isFinite(x)).sort((x, y) => x - y); return a.length ? a[Math.min(a.length - 1, Math.floor(p * (a.length - 1)))] : NaN; };
const ln = (p) => fs.readFileSync(p, 'utf8').trim().split('\n').map((l) => { try { return JSON.parse(l); } catch (e) { return null; } }).filter(Boolean);
function load(dir) {
  const sw = []; for (const f of fs.readdirSync(dir).filter((f) => /^sw\.\d+\.jsonl$/.test(f))) for (const r of ln(path.join(dir, f))) if (r.day != null && r.day <= 200) sw.push(r);
  const g = new Map(); for (const l of ln(path.join(dir, 'obs/t1655-on-1020.days79.jsonl'))) for (const r of l.v) g.set(l.day + '|' + r[0], r);
  const days = new Map(); for (const l of ln(path.join(dir, 'obs/t1655-on-1020.days.jsonl'))) days.set(l.day, l.rows);
  const f79 = new Map(); for (const l of ln(path.join(dir, 'obs/t1655-on-1020.days79.jsonl'))) f79.set(l.day, l);
  return { sw, g, days, f79 };
}
const X = { b: load(process.argv[2]), c: process.argv[3] ? load(process.argv[3]) : null };
const P = (s) => process.stdout.write(s + '\n');
const b = X.b;
const gated = (r) => r.hcap != null && r.N >= r.hcap;
P('# T2232 표 — ㉡ 밭 켬 날 1 ~ 200 · econ 저울 값 관찰기(sw-hook) · 시드 1020 · 판틀 run32.sh(= T2225 run25.sh)');
P(`- 관찰 줄 = 마을이 직업을 바꿔 보는 날(곳간 ≥ 30날치면 7날마다 · 그 밑이면 10날 · 10날치 밑이면 날마다) 한 줄 · 줄 수 ${fmt(b.sw.length)} · 출생 배정 · 바꾼 것은 그 사이 누계`);
// 1. 침상에 막힌 줄
const G = b.sw.filter((r) => r.calls > 0 && gated(r)), NG = b.sw.filter((r) => r.calls > 0 && !gated(r));
const ratio = (rs) => rs.map((r) => r.cv && r.cv[0] > 0 && r.cv[1] != null ? r.cv[1] / r.cv[0] : null);
P('\n## 1. 침상에 막힌 마을-날(사람 ≥ 침상 상한) — 값 후보(하루 값 · 마지막 피커 부름)');
for (const [nm, rs] of [['막힘', G], ['안 막힘', NG]]) {
  const r1 = ratio(rs), woodR = rs.map((r) => r.fuelNeed > 0 ? r.wood / r.fuelNeed : null), wd = rs.map((r) => r.N ? r.wood / r.N : null);
  const noLJ = rs.filter((r) => r.cv && r.cv[1] == null).length;
  P(`- ${nm} ${fmt(rs.length)} 줄: 나무꾼 ÷ 농부 값 가운데 ${fmt(q(r1, 0.5), 3)} (10 % ${fmt(q(r1, 0.1), 3)} · 90 % ${fmt(q(r1, 0.9), 3)}) · 나무꾼 후보 없음 ${noLJ} · 곳간 나무 사람당 가운데 ${fmt(q(wd, 0.5), 2)} · 나무 목표(땔감 + 집 몫) 대비 곳간 가운데 ${fmt(q(woodR, 0.5), 1)}배(목표 0 줄 ${rs.filter((r) => !(r.fuelNeed > 0)).length}) · 먹을 것 날치 가운데 ${fmt(q(rs.map((r) => r.feD), 0.5), 0)} · 집 안전망 조건 참 ${rs.filter((r) => r.houseNet).length}`);
  const need = {}; for (const r of rs) for (const k in r.need) need[k] = (need[k] || 0) + r.need[k];
  const did = {}; for (const r of rs) for (const k in r.did) did[k] = (did[k] || 0) + r.did[k];
  P(`  - 피커가 고른 모자란 일: ${Object.entries(need).sort((a, c) => c[1] - a[1]).map(([k, n]) => k + ' ' + n).join(' · ')} · 결과: ${Object.entries(did).sort((a, c) => c[1] - a[1]).map(([k, n]) => k + ' ' + n).join(' · ')}`);
  const top = {}; for (const r of rs) if (r.cv) { const best = [['farmer', r.cv[0]], ['lumberjack', r.cv[1]], [r.cv[3], r.cv[2]]].filter((x) => x[1] != null).sort((a, c) => c[1] - a[1])[0]; if (best) top[best[0]] = (top[best[0]] || 0) + 1; }
  P(`  - 값 후보 1위: ${Object.entries(top).sort((a, c) => c[1] - a[1]).map(([k, n]) => k + ' ' + n).join(' · ')}`);
}
// 2. 곳간 60날치 넘는 줄 — 농부 빠짐
P('\n## 2. 곳간이 60날치 넘는 바꾸기 날 — 농부가 빠졌나');
{ const R = b.sw.filter((r) => r.calls > 0 && r.feD > 60); let out = 0, inn = 0; const why = {};
  for (const r of R) { let o = 0, i = 0; for (const k in r.sw) { const [a, c] = k.split('>'); if (a === 'farmer') o += r.sw[k]; if (c === 'farmer') i += r.sw[k]; } out += o; inn += i;
    if (o === 0) { const nd = Object.keys(r.need)[0]; const dd = Object.keys(r.did)[0]; const k = nd === 'farmer' ? '피커가 농부를 모자란 일로 고름(값이 여전히 농부)' : dd === 'none' ? '바꿀 사람 없음(쿨다운 · 그 일 사람)' : dd === 'hold' ? '문(얻는 값 < 잃는 값 × 1.3)' : '다른 일로 옮김(농부 아닌 사람)'; why[k] = (why[k] || 0) + 1; } }
  P(`- 줄 ${fmt(R.length)} · 농부에서 나간 사람 ${fmt(out)} · 농부로 들어온 사람 ${fmt(inn)} · 박자: 이 줄들은 7날에 한 번 · 한 번에 한 사람`);
  P(`- 농부가 안 빠진 줄의 갈래: ${Object.entries(why).sort((a, c) => c[1] - a[1]).map(([k, n]) => k + ' ' + n).join(' · ')}`);
  const born = {}; for (const r of R) for (const k in r.born) born[k] = (born[k] || 0) + r.born[k]; const bt = Object.values(born).reduce((s, x) => s + x, 0);
  P(`- 그 사이 출생 배정 ${fmt(bt)}: ${Object.entries(born).sort((a, c) => c[1] - a[1]).map(([k, n]) => k + ' ' + n + '(' + fmt(n / bt * 100) + ' %)').join(' · ')}`); }
// 3. 나무꾼이 서 있는데 나무가 안 나온 마을-날
P('\n## 3. 나무꾼이 있는 바꾸기 날의 나무 생산(그날 econ 생산 칸)');
{ const R = b.sw.filter((r) => r.lj > 0); const zero = R.filter((r) => !(r.woodProd > 0)); const per = R.filter((r) => r.woodProd > 0).map((r) => r.woodProd / r.lj);
  P(`- 나무꾼 ≥ 1 줄 ${fmt(R.length)} · 그날 나무 0 ${fmt(zero.length)}(${fmt(zero.length / Math.max(1, R.length) * 100, 1)} %) · 나무꾼 하나 하루 가운데 ${fmt(q(per, 0.5), 2)}(10 % ${fmt(q(per, 0.1), 2)} · 90 % ${fmt(q(per, 0.9), 2)})`); }
// 4. 박자 · 전체 흐름
P('\n## 4. 날 1 ~ 200 바꾼 것 · 출생 배정 합');
{ const sw = {}, born = {}; let calls = 0; for (const r of b.sw) { calls += r.calls; for (const k in r.sw) sw[k] = (sw[k] || 0) + r.sw[k]; for (const k in r.born) born[k] = (born[k] || 0) + r.born[k]; }
  const tot = Object.values(sw).reduce((s, x) => s + x, 0), bt = Object.values(born).reduce((s, x) => s + x, 0);
  P(`- 바꿔 본 번 ${fmt(calls)} · 바꾼 사람 ${fmt(tot)}: ${Object.entries(sw).sort((a, c) => c[1] - a[1]).slice(0, 10).map(([k, n]) => k + ' ' + n).join(' · ')}`);
  P(`- 출생 배정 ${fmt(bt)}: ${Object.entries(born).sort((a, c) => c[1] - a[1]).map(([k, n]) => k + ' ' + n).join(' · ')}`); }
// 5. ㉡ ↔ ㉢
if (X.c) { P('\n## 5. ㉡ ↔ ㉢(+ T1276_FARM_K=1 T1408_FARM_VALUE=1) · 같은 판틀 · 날 200 까지');
  P('| 날 | 팔 | 사람 | 굶어 누계 | 빈 마을 | econ 농부 ÷ 사람 | 침상 막힌 마을-날 %(그 100날) | 나무 생산 fe(그 100날) | 곳간 사람당 날치 |'); P('|---|---|---|---|---|---|---|---|---|');
  for (const d of [99, 199]) for (const [nm, x] of [['㉡', X.b], ['㉢', X.c]]) {
    let e = d; while (e > 0 && !x.days.has(e)) e--; const rows = x.days.get(e); if (!rows) continue; let p = 0, f = 0, fe = 0; for (const r of rows) { p += r[1]; f += r[2]; fe += r[3]; }
    let st = 0; { const prev = new Map(), acc = new Map(); for (const [dd, rr] of [...x.days.entries()].sort((a, c) => a[0] - c[0])) { if (dd > e) break; for (const r of rr) { const pv = prev.get(r[0]) || 0, b5 = r[5] || 0; acc.set(r[0], (acc.get(r[0]) || 0) + (b5 >= pv ? b5 - pv : b5)); prev.set(r[0], b5); } } for (const a of acc.values()) st += a; }
    let gN = 0, gT = 0, wood = 0; const a0 = d - 98; for (let dd = a0; dd <= d; dd++) { const l = x.f79.get(dd); if (!l) continue; for (const r of l.v) { gT++; gN += r[15] ? 1 : 0; } for (const v in l.f) wood += (l.f[v]['prod:w'] || [0])[0]; }
    P(`| ${e} | ${nm} | ${fmt(p)} | ${fmt(st)} | ${rows.filter((r) => r[1] === 0).length} | ${fmt(f / p * 100)} % | ${fmt(gN / Math.max(1, gT) * 100, 1)} | ${fmt(wood)} | ${fmt(fe / p, 1)} |`); } }
// 6. 때 · 곳간으로 가른 바꾸기 날(피커가 어느 줄에서 답했나)
P('\n## 6. 때 × 마을 곳간으로 가른 바꾸기 날 — 피커가 고른 모자란 일');
P('| 날 | 마을 곳간 | 줄 | 침상 막힘 | 집 안전망 조건 참 | 피커가 고른 일 |'); P('|---|---|---|---|---|---|');
for (const [a, c] of [[1, 100], [101, 200]]) for (const [lo, hi, nm] of [[0, 30, '30날치 밑(기근 문)'], [30, 1e9, '30날치 이상']]) {
  const R = b.sw.filter((r) => r.calls > 0 && r.day >= a && r.day <= c && r.feD >= lo && r.feD < hi); const need = {}; for (const r of R) for (const k in r.need) need[k] = (need[k] || 0) + r.need[k];
  P(`| ${a} ~ ${c} | ${nm} | ${fmt(R.length)} | ${fmt(R.filter(gated).length)} | ${fmt(R.filter((r) => r.houseNet).length)} | ${Object.entries(need).sort((x, y) => y[1] - x[1]).map(([k, n]) => k + ' ' + n).join(' · ')} |`); }
{ const L = [...b.days.entries()].sort((x, y) => x[0] - y[0]); P('\n- 마을 곳간 30날치 밑인 마을(사람 몫) · 침상 막힌 마을:');
  for (const d of [60, 99, 130, 160, 199]) { let e = d; while (e > 0 && !b.days.has(e)) e--; const rows = b.days.get(e); let n = 0, lo = 0, pl = 0, Pp = 0, g = 0, glo = 0;
    for (const r of rows) { if (!r[1]) continue; n++; const f = r[3] / r[1]; Pp += r[1]; const gg = b.g.get(e + '|' + r[0]); const gt = gg && gg[15]; if (gt) g++; if (f < 30) { lo++; pl += r[1]; if (gt) glo++; } }
    P(`  - 날 ${e}: 30날치 밑 ${lo}/${n} 마을(사람 ${fmt(pl / Pp * 100)} %) · 침상 막힘 ${g} 마을(그중 30날치 밑 ${glo})`); } }
