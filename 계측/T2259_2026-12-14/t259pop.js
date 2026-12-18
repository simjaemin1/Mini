// T2259 덧 — T2248 판(밭 세계 ㉣) 날 599 → 699 사람 −563 의 까닭(고침 없음)
// node t259pop.js <T2248 obs 폴더>
// days.jsonl 행 = [id, 사람, econ 농부, 곳간 fe, 죽음, 굶어, 늙어, 떠남, 출생, …](4 ~ 8 은 마디마다 0 에서) · vil.<pid>.json(T2241 vil-hook) 날 → 마을 이름 → cols
// 죽음 갈래: 굶어(`_fdDeadTot`) · 늙어(`_natDeadTot` · T1206) · 그 밖 = 인구식(`_dPAccum ≤ −1` · economy-sim.js:7771 · K 넘김). 싸움 죽음은 죽음 칸 밖(`_warDeadTot`).
const fs = require('fs'), path = require('path');
const dir = process.argv[2], A = 599, B = 699;
const fmt = (x, d = 0) => (x == null || !isFinite(x)) ? '-' : (+x).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const ln = (p) => fs.readFileSync(p, 'utf8').trim().split('\n').map((l) => { try { return JSON.parse(l); } catch (e) { return null; } }).filter(Boolean);
const D = new Map(); for (const l of ln(path.join(dir, 't1655-on-1020.days.jsonl'))) D.set(l.day, new Map(l.rows.map((r) => [r[0], r])));
const days = [...D.keys()].sort((a, b) => a - b);
const acc = new Map(), prev = new Map(), at = {};
for (const d of days) { for (const [v, r] of D.get(d)) { const p = prev.get(v) || [0, 0, 0, 0, 0], a = acc.get(v) || [0, 0, 0, 0, 0], n = []; for (let i = 0; i < 5; i++) { const b = r[4 + i] || 0; a[i] += b >= p[i] ? b - p[i] : b; n.push(b); } prev.set(v, n); acc.set(v, a); }
  if (d === A || d === B) { at[d] = new Map(); for (const [v, a] of acc) at[d].set(v, a.slice()); } }
const name = {}; try { const y = JSON.parse(fs.readFileSync(path.join(dir, 'keep', fs.readdirSync(path.join(dir, 'keep')).find((f) => f.startsWith('yield-'))), 'utf8')); for (const k in y.vil) name[k] = y.vil[k].name; } catch (e) {}
const byName = {}; for (const k in name) byName[name[k]] = +k;
// vil-hook 600 ~ 700
let VH = null; for (const f of fs.readdirSync(dir).filter((f) => /^vil\.\d+\.json$/.test(f))) { const j = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')); const ds = Object.keys(j.days).map(Number); if (Math.min(...ds) === 600) VH = j; }
const ci = (c) => VH.cols.indexOf(c);
const rows = []; let T = { N0: 0, N1: 0, dead: 0, st: 0, old: 0, left: 0, born: 0 };
for (const [v, a1] of at[B]) { const a0 = at[A].get(v) || [0, 0, 0, 0, 0], r0 = D.get(A).get(v), r1 = D.get(B).get(v); const o = { v, N0: r0 ? r0[1] : 0, N1: r1 ? r1[1] : 0, dead: a1[0] - a0[0], st: a1[1] - a0[1], old: a1[2] - a0[2], left: a1[3] - a0[3], born: a1[4] - a0[4], fe: r1 ? r1[3] / Math.max(1, r1[1]) : 0 };
  o.logi = o.dead - o.st - o.old; for (const k in T) T[k] += o[k]; rows.push(o);
  // 그 마을 날마다: N > K 인 날 · 묶는 K · 침상 문 · 곳간 문
  const nm = name[v]; let over = 0, n = 0, bind = { kSlot: 0, kProd: 0, kFuel: 0 }, gated = 0, hcapHit = 0;
  for (const d in VH.days) { const c = VH.days[d][nm]; if (!c) continue; n++; const N = c[ci('N')], K = c[ci('K')]; if (K != null && N > K) { over++; const ks = ['kSlot', 'kProd', 'kFuel'].map((k) => [k, c[ci(k)]]).filter((x) => x[1] != null).sort((x, y) => x[1] - y[1]); if (ks.length) bind[ks[0][0]]++; }
    if (c[ci('gated')]) gated++; const hc = Math.min(c[ci('housing')] || Infinity, c[ci('mapBeds')] == null ? Infinity : c[ci('mapBeds')]); if (isFinite(hc) && N >= hc) hcapHit++; }
  Object.assign(o, { over, n, bind, gated, hcapHit }); }
const P = (s) => process.stdout.write(s + '\n');
P(`# T2259 덧 — T2248 판 날 ${A} → ${B} 사람 ${fmt(T.N0)} → ${fmt(T.N1)}(${fmt(T.N1 - T.N0)}) 의 까닭 · 고침 없음`);
P(`- 판 = 밭 세계 ㉣(T2248 · \`계측/T2248_2026-12-14/run48.sh\`) · 마을 51 · 관찰기 t1655 날 줄 + T2241 vil-hook(날 600 ~ 699)`);
P(`\n## 1. 죽음 · 출생 갈래(온 세계)`);
P(`| 줄 | 수 |`); P('|---|---|');
P(`| 모든 죽음 | ${fmt(T.dead)} |`); P(`| — 굶어 | ${fmt(T.st)} |`); P(`| — 늙어(T1206) | ${fmt(T.old)} |`); P(`| — 인구식(곳간 · 침상 · 땔감 K 를 넘은 몫 · \`_dPAccum ≤ −1\`) | ${fmt(T.dead - T.st - T.old)} |`);
P(`| 떠남 | ${fmt(T.left)} |`); P(`| 출생 | ${fmt(T.born)} |`);
const allB = rows.reduce((s, o) => { for (const k in o.bind) s[k] += o.bind[k]; return s; }, { kSlot: 0, kProd: 0, kFuel: 0 }), allOver = rows.reduce((s, o) => s + o.over, 0), allN = rows.reduce((s, o) => s + o.n, 0);
P(`\n- N > K 인 마을-날 ${fmt(allOver)} / ${fmt(allN)}(${fmt(allOver / Math.max(1, allN) * 100, 1)} %) · 그때 가장 낮은 K: 일자리(kSlot) ${fmt(allB.kSlot)} · 생산(kProd) ${fmt(allB.kProd)} · 땔감(kFuel) ${fmt(allB.kFuel)}`);
P(`- 출생 침상 문(gated) 마을-날 ${fmt(rows.reduce((s, o) => s + o.gated, 0) / Math.max(1, allN) * 100, 1)} % · 사람 ≥ 침상(min 집 · 지도 침상) 마을-날 ${fmt(rows.reduce((s, o) => s + o.hcapHit, 0) / Math.max(1, allN) * 100, 1)} %`);
P(`\n## 2. 사람이 가장 많이 준 마을 다섯`);
P('| 마을 | 사람 599 → 699 | 죽음(굶 · 늙 · 인구식) | 떠남 | 출생 | 곳간 사람당 날치(699) | N > K 날 | 묶는 K(날 수) | 침상 문 날 |'); P('|---|---|---|---|---|---|---|---|---|');
for (const o of rows.sort((a, b) => (a.N1 - a.N0) - (b.N1 - b.N0)).slice(0, 5)) P(`| ${name[o.v] || o.v} | ${o.N0} → ${o.N1}(${o.N1 - o.N0}) | ${o.dead}(${o.st} · ${o.old} · ${o.logi}) | ${o.left} | ${o.born} | ${fmt(o.fe)} | ${o.over}/${o.n} | ${Object.entries(o.bind).filter((x) => x[1]).map((x) => x[0] + ' ' + x[1]).join(' · ') || '-'} | ${o.gated} |`);
