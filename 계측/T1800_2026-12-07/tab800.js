// T1800 표(T1776 tab76 + 떠남 · 늙어 죽음 · 셋째 봄 줄 · 날 FROM 부터 덩이) — 마디로 이은 켬 세계(팔 k · T1747 run47 판틀 · 날 825 까지) ↔ 끊지 않은 T1742 켬 판(r460 · 날 459) · 무리는 끔 판(T1697 r490)의 굶은 · 안 굶은 마을.
// node tab76.js <이 판 obs 폴더> <T1742 r460> <T1697 r490> [끝날] > tab76.md
//   ⚠ 관찰기 출생 칸(days.jsonl r[8])은 마디마다 0 에서 다시 센다 → 날마다 차로 읽고 줄면(새 마디) 그 값을 그날 출생으로 본다.
//   ⚠ 끊은 날 줄은 없다(그 마디 끝 줄을 안 씀) — 그날은 비워 두고 앞뒤 날로 읽는다.
const fs = require('fs'), zlib = require('zlib'), path = require('path');
const [KD, RD, HD] = [process.argv[2], process.argv[3], process.argv[4]];
const fmt = (x, d = 0) => (x == null || !isFinite(x)) ? '-' : (+x).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const med = (a) => { a = a.filter((x) => x != null && isFinite(x)).sort((x, y) => x - y); return a.length ? a[Math.floor((a.length - 1) / 2)] : NaN; };
const q25 = (a) => { a = a.filter((x) => x != null && isFinite(x)).sort((x, y) => x - y); return a.length ? a[Math.floor((a.length - 1) / 4)] : NaN; };
function load(dir, A) {
  const rd = (f) => { const p = path.join(dir, f); return fs.existsSync(p) ? fs.readFileSync(p) : (fs.existsSync(p + '.gz') ? zlib.gunzipSync(fs.readFileSync(p + '.gz')) : Buffer.from('')); };
  const ln = (f) => rd(f).toString('utf8').trim().split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch (e) { return null; } }).filter(Boolean);
  const dl = new Map(); for (const l of ln(`t1655-${A}-1020.days.jsonl`)) { const m = new Map(); for (const r of l.rows) m.set(r[0], r); dl.set(l.day, m); }
  const d79 = new Map(); for (const d of ln(`t1655-${A}-1020.days79.jsonl`)) { const m = new Map(); for (const r of d.v) m.set(r[0], r); d79.set(d.day, { m, f: d.f || {} }); }
  const t90 = new Map(); for (const l of ln(`t1690-${A}-1020.days.jsonl`)) t90.set(l.day, l);
  const days = [...dl.keys()].sort((a, b) => a - b);
  // 날마다 출생(마을마다) — 마디 다시 셈을 푼다
  const born = new Map(); const prev = new Map();
  for (const d of days) { const m = dl.get(d), o = new Map(); for (const [v, r] of m) { const p = prev.get(v), b = r[8] || 0; o.set(v, p == null ? b : (b >= p ? b - p : b)); prev.set(v, b); } born.set(d, o); }
  return { dl, d79, t90, days, born, last: days[days.length - 1] };
}
const K = load(KD, 'k'), R = load(RD, 'k'), H = load(HD, 'h');
const END = Math.min(+(process.argv[5] || 9999), K.last);
const near = (X, d) => { for (let e = d; e >= 1; e--) if (X.dl.has(e)) return X.dl.get(e); return null; };
const tot = (m, i, vs) => { let s = 0; for (const [v, r] of m) if (!vs || vs.has(v)) s += r[i]; return s; };
const popAt = (X, d, vs) => { const m = near(X, d); return m ? tot(m, 1, vs) : NaN; };
const stS = (X, a, b, vs) => { const B = near(X, b), A0 = a > 1 ? near(X, a - 1) : null; return (B ? tot(B, 5, vs) : 0) - (A0 ? tot(A0, 5, vs) : 0); };
const bornS = (X, a, b, vs) => { let s = 0; for (let d = a; d <= b; d++) { const o = X.born.get(d); if (o) for (const [v, n] of o) if (!vs || vs.has(v)) s += n; } return s; };
const gran = (X, d) => { const m = near(X, d); const g = [...m.values()].filter((r) => r[1] > 0).map((r) => r[3] / r[1]); return `${(tot(m, 3) / tot(m, 1)).toFixed(1)} · ${q25(g).toFixed(1)}`; };
const empty = (X, d) => [...near(X, d).values()].filter((r) => r[1] === 0).length;
const hungerVD = (X, a, b) => { let n = 0; for (let d = a; d <= b; d++) { const x = X.d79.get(d); if (x) for (const r of x.m.values()) if ((r[14] || 0) > 0) n++; } return n; };
const flow = (X, a, b, pick) => { let s = 0; for (let d = a; d <= b; d++) { const x = X.d79.get(d); if (!x) continue; for (const v in x.f) for (const k in x.f[v]) { const [t, c] = k.split(':'); const r = pick(t, c, x.f[v][k]); if (r) s += r; } } return s; };
const FOOD = new Set(['g', 'm', 'f']);
const sown = (X, a, b) => { let s = 0; for (let d = a; d <= b; d++) { const l = X.t90.get(d); if (l) s += (l.sown || []).length; } return s; };
const V = [...H.dl.get(1).keys()];
const STV = new Set(V.filter((v) => stS(H, 361, 450, new Set([v])) > 0)), OKV = new Set(V.filter((v) => !STV.has(v)));
const out = []; const P = (s) => out.push(s);
const cutsSeen = []; for (let d = 2; d <= K.last; d++) if (!K.dl.has(d) && K.dl.has(d - 1)) cutsSeen.push(d);
P(`# T1776 표 — 마디로 이은 켬 세계(팔 k · 날 1 ~ ${END}) ↔ 끊지 않은 T1742 켬(날 1 ~ ${R.last}) · 시드 1020`);
P(`- 줄이 없는 날(끊은 날): ${cutsSeen.join(' · ') || '없음'}`);
P('\n## 1. 30날 덩이');
const dif = (X, a, b, i) => { const B = near(X, b), A0 = near(X, a - 1); return tot(B, i) - tot(A0, i); };
const FROM = +(process.env.FROM || 1);
P('| 날 | 사람 | 출생 | 굶어 죽음 | 떠남 | 늙어 죽음 | 그 밖 죽음 | 곳간 세계 · 아래 사분위(날치) | 빈 마을 | 굶는 사람 있던 마을-날 |'); P('|---|---|---|---|---|---|---|---|---|---|');
for (let a = FROM; a <= END; a += 30) { const b = Math.min(a + 29, END);
  P(`| ${a} ~ ${b} | ${fmt(popAt(K, b))} | ${fmt(bornS(K, a, b))} | ${stS(K, a, b)} | ${dif(K, a, b, 7)} | ${dif(K, a, b, 6)} | ${dif(K, a, b, 4) - dif(K, a, b, 6) - stS(K, a, b)} | ${gran(K, b)} | ${empty(K, b)} | ${hungerVD(K, a, b)} |`); }
// 잡음 한 줄
const q25At = (X, d) => q25([...near(X, d).values()].filter((r) => r[1] > 0).map((r) => r[3] / r[1]));
if (END >= 459) P(`\n- **날 459 잡음:** 사람 ${fmt(popAt(K, 459))} ↔ ${fmt(popAt(R, 459))} (${((popAt(K, 459) / popAt(R, 459) - 1) * 100).toFixed(1)} %) · 굶어 죽음 날 1 ~ 360 ${stS(K, 1, 360)} ↔ ${stS(R, 1, 360)} · 날 361 ~ 450 ${stS(K, 361, 450)} ↔ ${stS(R, 361, 450)} · 빈 마을 ${empty(K, 459)} ↔ ${empty(R, 459)} · 곳간 아래 사분위 ${q25At(K, 450).toFixed(1)} ↔ ${q25At(R, 450).toFixed(1)}날치(날 450)`);
// 해마다
P('\n## 2. 해마다 (해 = 날 1 ~ 365 · 366 ~ 730 · 731 ~ ' + END + ')');
P('| 해 | 가을 꼭대기 곳간 사람당 날치(마을 가운데) | 봄 사람당 심은 칸 | 거둠 fe | 썩음 fe | 교역 먹을 것 들어옴 fe | 사냥 고기 fe | 출생 | 굶어 죽음 | 사람(해 끝) |'); P('|---|---|---|---|---|---|---|---|---|---|');
const peakY = (X, a, b) => med(V.map((v) => { let m = -1; for (let d = a; d <= b; d++) { const x = near(X, d); const r = x && X.dl.has(d) ? x.get(v) : null; if (r && r[1] > 0 && r[3] / r[1] > m) m = r[3] / r[1]; } return m < 0 ? NaN : m; }));
const YRS = [[1, 1, 365, 181, 360, 30, 120], [2, 366, 730, 546, 725, 395, 485], [3, 731, END, 911, 1090, 760, 815]];
for (const [y, a, b0, pa, pb, sa, sb] of YRS) { if (a > END) continue; const b = Math.min(b0, END);
  const pk = pa <= END ? peakY(K, pa, Math.min(pb, END)) : NaN; const sE = Math.min(sb, END), sp = sa <= END ? sown(K, sa, sE) / popAt(K, sE) : NaN;
  P(`| ${y} (${a} ~ ${b}) | ${pa <= END ? pk.toFixed(1) + (pb > END ? '(날 ' + END + ' 까지)' : '') : '-'} | ${sa <= END ? sp.toFixed(1) + `(날 ${sa} ~ ${sE})` : '-'} | ${fmt(flow(K, a, b, (t, c, v) => t === 'harvB' ? v[0] : 0))} | ${fmt(flow(K, a, b, (t, c, v) => t === 'spoil' ? v[1] : 0))} | ${fmt(flow(K, a, b, (t, c, v) => t === 'trade' && FOOD.has(c) ? v[0] : 0))} | ${fmt(flow(K, a, b, (t, c, v) => t === 'hunt' && c === 'm' ? v[0] : 0))} | ${fmt(bornS(K, a, b))} | ${stS(K, a, b)} | ${fmt(popAt(K, b))} |`); }
// 셋째 봄
{ const a = 726, b = Math.min(815, END); if (a <= END) { let lo = Infinity, ld = null; for (let d = a; d <= b; d++) { if (!K.dl.has(d)) continue; const q = q25At(K, d); if (q < lo) { lo = q; ld = d; } } let lo2 = Infinity, ld2 = null; for (let d = 600; d <= END; d++) { if (!K.dl.has(d)) continue; const q = q25At(K, d); if (q < lo2) { lo2 = q; ld2 = d; } }
  P(`\n- **셋째 봄(날 ${a} ~ ${b}):** 사람당 심은 칸 ${(sown(K, 760, b) / popAt(K, b)).toFixed(1)}(날 760 ~ ${b} · 심은 ${fmt(sown(K, 760, b))}) · 굶어 죽음 ${stS(K, a, b)} · 곳간 아래 사분위 가장 낮은 날 ${ld} ${lo.toFixed(1)}날치(날 600 ~ ${END} 에서는 날 ${ld2} ${lo2.toFixed(1)}) · 빈 마을(날 ${b}) ${empty(K, b)} · 사람 ${fmt(popAt(K, a - 1))} → ${fmt(popAt(K, b))}`); } }
// 무리
P(`\n## 3. 무리(끔 판 T1697 의 날 361 ~ 450 굶은 ${STV.size} · 안 굶은 ${OKV.size})`);
P('| 무리 | 사람 날 365 / 459 / 730 / ' + END + ' | 출생 해 1 / 해 2 / 해 3 | 굶어 죽음 해 1 / 해 2 / 해 3 |'); P('|---|---|---|---|');
for (const [nm, vs] of [[`굶은 ${STV.size}`, STV], [`안 굶은 ${OKV.size}`, OKV]]) {
  const y3 = END >= 731;
  P(`| ${nm} | ${[365, 459, 730, END].map((d) => d <= END ? fmt(popAt(K, d, vs)) : '-').join(' / ')} | ${fmt(bornS(K, 1, 365, vs))} / ${END >= 366 ? fmt(bornS(K, 366, Math.min(730, END), vs)) : '-'} / ${y3 ? fmt(bornS(K, 731, END, vs)) : '-'} | ${stS(K, 1, 365, vs)} / ${END >= 366 ? stS(K, 366, Math.min(730, END), vs) : '-'} / ${y3 ? stS(K, 731, END, vs) : '-'} |`); }
// 출생이 먼저 멎나(날 460 ~)
P('\n## 4. 날 460 ~ ' + END + ' 에 굶어 죽음이 난 마을 — 굶기 시작 90날 앞부터');
const sv = V.filter((v) => END >= 460 && stS(K, 460, END, new Set([v])) > 0);
if (!sv.length) P('- 없음');
else { P('| 마을 | 첫 굶어 죽음 날 | 그 날까지 굶어 죽음 합(해 끝까지) | 앞 90날 출생 · 30날씩(−90 ~ −61 / −60 ~ −31 / −30 ~ −1) | 마지막 출생 날 | 곳간 날치 −90 / −60 / −30 / 0 | 출생 문 닫힌 날(앞 90날 · T1297 문 줄) |'); P('|---|---|---|---|---|---|---|');
  for (const v of sv) { let f = null; for (let d = 460; d <= END; d++) { const a = near(K, d - 1), b = K.dl.get(d); if (b && a && (b.get(v)[5] - a.get(v)[5]) > 0) { f = d; break; } }
    const S = new Set([v]); let lastB = null; for (let d = f; d >= 1; d--) { const o = K.born.get(d); if (o && (o.get(v) || 0) > 0) { lastB = d; break; } }
    const gd = (d) => { const r = near(K, d).get(v); return r && r[1] > 0 ? (r[3] / r[1]).toFixed(1) : '-'; };
    let gate = 0, gn = 0; for (let d = f - 90; d < f; d++) { const x = K.d79.get(d); if (!x) continue; const r = x.m.get(v); if (!r) continue; gn++; if ((r[15] || 0) > 0) gate++; }
    P(`| ${v} | ${f} | ${stS(K, f, END, S)} | ${bornS(K, f - 90, f - 61, S)} / ${bornS(K, f - 60, f - 31, S)} / ${bornS(K, f - 30, f - 1, S)} | ${lastB} | ${gd(f - 90)} / ${gd(f - 60)} / ${gd(f - 30)} / ${gd(f)} | ${gate} / ${gn} |`); } }
console.log(out.join('\n'));
