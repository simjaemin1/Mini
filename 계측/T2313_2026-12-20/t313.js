// T2313 표 — 끔(T2273 Ⓐ = T1283_WOOD_DEMAND=1 T2259_SEED_ALL=1) ↔ 켬(+ T2273_SEED_FROM_STORE=1) · 판틀 run13.sh(몸 판 · 밭 세계 · 몸 무제한 · 가상 시계)
// node t313.js <시드> <끔 obs> <켬 obs> <끝 날> [봄 lo-hi ...]   → 표(마크다운) 표준 출력
//   사람 · 굶어 죽음 · 빈 마을 = t1655 days(열 1 · 열 5 · 사람 0) · 곳간 · 씨 = stock-hook · 봄 씨 못 미침 = T2273 t273.js fact() 그대로(빈 칸 문 "씨 없음" × SEED_KG ↔ 그 달 후보 작물 곳간 kg)
//   전쟁 = war-hook(world._warStats 누계 · 그날 도는 전쟁)
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..'), C = require(path.join(ROOT, 'server', 'crops'));
const [S, dOff, dOn, END, ...SPR] = process.argv.slice(2); const end = +END;
const springs = SPR.length ? SPR.map((x) => x.split('-').map(Number)) : [[31, 152]];
const fmt = (x, d = 0) => (x == null || !isFinite(x)) ? '-' : (+x).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const med = (a) => { a = a.filter((x) => isFinite(x)).sort((x, y) => x - y); return a.length ? a[Math.floor((a.length - 1) / 2)] : NaN; };
const ln = (p) => fs.existsSync(p) ? fs.readFileSync(p, 'utf8').trim().split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch (e) { return null; } }).filter(Boolean) : [];
const pidFiles = (d, re) => fs.readdirSync(d).filter((f) => re.test(f)).sort((x, y) => fs.statSync(path.join(d, x)).mtimeMs - fs.statSync(path.join(d, y)).mtimeMs);
function merged(d, re) { const D = {}; for (const f of pidFiles(d, re)) { const j = JSON.parse(fs.readFileSync(path.join(d, f), 'utf8')); for (const k in j.days) if (k !== '_err') D[k] = j.days[k]; } return D; }
const near = (M, d) => { for (let e = d; e >= d - 5; e--) if (M[e] || (M.get && M.get(e))) return e; return null; };
const GRAIN = new Set(['곡물', '콩류', '유료']);
function load(dir) {
  const D = new Map(); for (const l of ln(path.join(dir, `t1655-on-${S}.days.jsonl`))) D.set(l.day, new Map(l.rows.map((r) => [r[0], r])));
  const days = [...D.keys()].sort((a, b) => a - b);
  const cum = new Map(); { const prev = new Map(), acc = new Map();   // 열 4 ~ 8(죽음 · 굶어 · 늙어 · 떠남 · 출생)은 마디마다 0 에서 → 차로 누계
    for (const d of days) { const o = new Map(); for (const [v, r] of D.get(d)) { const p = prev.get(v) || [0, 0, 0, 0, 0], a = acc.get(v) || [0, 0, 0, 0, 0], n = [];
      for (let i = 0; i < 5; i++) { const b = r[4 + i] || 0; a[i] += b >= p[i] ? b - p[i] : b; n.push(b); } prev.set(v, n); acc.set(v, a); o.set(v, a.slice()); } cum.set(d, o); } }
  const name = {}; try { const y = JSON.parse(fs.readFileSync(path.join(dir, `yield-on-${S}.json`), 'utf8')); for (const k in y.vil) name[k] = y.vil[k].name; } catch (e) {}
  const T90 = new Map(); for (const l of ln(path.join(dir, `t1690-on-${S}.days.jsonl`))) T90.set(l.day, l.vil || []);
  return { D, days, cum, name, T90, ST: merged(dir, /^stock\.\d+\.json$/), W: merged(dir, /^war\.\d+\.json$/) };
}
const A = load(dOff), B = load(dOn);
const pop = (X, d) => { const e = near(X.D, d); return e == null ? [NaN, NaN, e] : [[...X.D.get(e).values()].reduce((s, r) => s + r[1], 0), [...X.D.get(e).values()].filter((r) => r[1] === 0).length, e]; };
const cumAt = (X, d) => { let e = null; for (const k of X.days) if (k <= d) e = k; if (e == null) return [0, 0, 0, 0, 0]; const t = [0, 0, 0, 0, 0]; for (const a of X.cum.get(e).values()) for (let i = 0; i < 5; i++) t[i] += a[i]; return t; };
const grainKg = (X, d) => { const e = near(X.ST, d); if (e == null) return NaN; let kg = 0; for (const r of Object.values(X.ST[e])) for (const [id, u] of Object.entries(r[2] || {})) if (GRAIN.has((C.get(id) || {}).group)) kg += u * C.kgOf(id); return kg; };
const granMed = (X, lo, hi) => { const a = []; for (const k of Object.keys(X.ST)) { const d = +k; if (d < lo || d > hi) continue; for (const r of Object.values(X.ST[k])) if (r[0] > 0) a.push(r[1] / r[0] / (r[7] || 1)); } return med(a); };
const under5 = (X, lo, hi) => { let n = 0, all = 0; for (const k of Object.keys(X.ST)) { const d = +k; if (d < lo || d > hi) continue; for (const r of Object.values(X.ST[k])) { if (!(r[0] > 0)) continue; all++; if (r[1] / r[0] / (r[7] || 1) < 5) n++; } } return [n, all]; };
const drawn = (X, lo, hi) => { let kg = 0; const vs = new Set(), prev = {}; for (const d of Object.keys(X.ST).map(Number).sort((a, b) => a - b)) for (const [nm, r] of Object.entries(X.ST[d])) { const c = r[5] || 0, p = prev[nm]; const dl = p == null ? c : (c >= p ? c - p : c); prev[nm] = c; if (d >= lo && d <= hi && dl > 1e-9) { kg += dl; vs.add(nm); } } return [kg, vs.size]; };
function fact(X, lo, hi) {   // T2273 t273.js fact() 그대로 — 씨 없음 빈 칸 × SEED_KG ↔ 그 달 후보 작물 곳간 kg · 그 철 마을-날 절반 넘게 못 미친 마을
  const per = {}; let vd = 0, short = 0, empt = 0, emptAll = 0;
  for (const d of [...X.T90.keys()].sort((a, b) => a - b)) { if (d < lo || d > hi) continue;
    for (const r of X.T90.get(d)) { if (!r[1]) continue; emptAll += r[1][0] || 0; empt += r[1][2] || 0;
      const nm = X.name[r[0]]; const st = X.ST[d] && X.ST[d][nm]; const noSeed = r[1][2] || 0; if (!st || !(noSeed > 0)) continue;
      const fd = r[12] != null ? r[12] : d, mo = C.monthOf(fd); const cand = new Set([...C.sowableMonth('밭', mo), ...C.sowableMonth('논', mo)].filter((id) => C.T1201_BRONZE_SET.has(id)));
      let kg = 0; for (const [id, u] of Object.entries(st[2] || {})) if (cand.has(id)) kg += u * C.kgOf(id);
      vd++; const o = per[nm] || (per[nm] = { n: 0, sh: 0 }); o.n++; if (kg < noSeed * C.SEED_KG) { short++; o.sh++; } } }
  return { vd, short, shortV: Object.keys(per).filter((v) => per[v].sh > per[v].n / 2), noSeedPct: emptAll ? empt / emptAll * 100 : NaN };
}
const warAt = (X, d) => { const e = near(X.W, d); return e == null ? null : X.W[e]; };
const P = (s) => process.stdout.write(s + '\n');
P(`### 시드 ${S} · 날 ${end}(끔 obs 마지막 날 ${A.days[A.days.length - 1]} · 켬 ${B.days[B.days.length - 1]})`);
P('| 줄 | 끔 | 켬 | 켬 − 끔 |'); P('|---|---|---|---|');
const row = (k, a, b, dd = 0, pct) => P(`| ${k} | ${fmt(a, dd)} | ${fmt(b, dd)} | ${fmt(b - a, dd)}${pct ? `(${fmt((b - a) / a * 100, 2)} %)` : ''} |`);
const [pa, ea, eda] = pop(A, end), [pb, eb] = pop(B, end);
row(`사람(날 ${eda})`, pa, pb, 0, true);
const ca = cumAt(A, end), cb = cumAt(B, end);
row('굶어 죽음 누계', ca[1], cb[1]); row('빈 마을', ea, eb); row('모든 죽음 누계', ca[0], cb[0]); row('출생 누계', ca[4], cb[4]); row('떠남 누계', ca[3], cb[3]);
row(`곡물 곳간 kg(곡물 · 콩 · 유료 · 날 ${end})`, grainKg(A, end), grainKg(B, end));
row(`곳간 사람당 날치 가운데(날 ${Math.max(1, end - 99)} ~ ${end})`, granMed(A, Math.max(1, end - 99), end), granMed(B, Math.max(1, end - 99), end), 1);
for (const [lo, hi] of springs) { if (lo > end) continue; const h = Math.min(hi, end);
  const fa = fact(A, lo, h), fb = fact(B, lo, h), ua = under5(A, lo, h), ub = under5(B, lo, h), da = drawn(A, lo, h), db = drawn(B, lo, h);
  P(`| 봄(날 ${lo} ~ ${h}) 곳간이 씨에 못 미친 마을(절반 넘는 날) | ${fa.shortV.length} / 51 | ${fb.shortV.length} / 51 | ${fa.shortV.join(' · ')} ↔ ${fb.shortV.join(' · ')} |`);
  P(`| — 씨 없음 빈 칸 마을-날 · 못 미친 마을-날 | ${fmt(fa.vd)} · ${fmt(fa.short)} | ${fmt(fb.vd)} · ${fmt(fb.short)} | |`);
  P(`| — 빈 칸-날 가운데 씨 없음 몫 | ${fmt(fa.noSeedPct, 1)} % | ${fmt(fb.noSeedPct, 1)} % | |`);
  P(`| — 곳간 사람당 날치 가운데 · 5날치 밑 마을-날 | ${fmt(granMed(A, lo, h), 1)} · ${fmt(ua[0])} / ${fmt(ua[1])} | ${fmt(granMed(B, lo, h), 1)} · ${fmt(ub[0])} / ${fmt(ub[1])} | |`);
  P(`| — 씨로 꺼낸 kg · 마을 | ${fmt(da[0], 1)} · ${da[1]} | ${fmt(db[0], 1)} · ${db[1]} | |`); }
const wa = warAt(A, end), wb = warAt(B, end);
if (wa || wb) for (const k of ['decl', 'battle', 'atkWin', 'defWin', 'cas', 'loot', 'tribute', 'siege', 'surrender', 'walkover', 'sortie', 'live']) P(`| 전쟁 ${k}(누계 · 관찰기 붙은 마디부터 아님 — 저장 칸) | ${fmt(wa && wa[k])} | ${fmt(wb && wb[k])} | |`);
else P('| 전쟁 | (관찰기 없음) | | |');
