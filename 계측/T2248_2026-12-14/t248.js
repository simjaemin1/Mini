// T2248 표 — 밭 세계 ㉣(T1283_WOOD_DEMAND=1) 날 760 · 첫 해(날 1 ~ 365) ↔ 둘째 해(366 ~ 730)
// node t248.js <obs 폴더> > 표_둘째해.md
// days.jsonl 행 = [id, 사람, econ 농부, 곳간 fe(사람-날), 죽음, 굶어, 늙어, 떠남, 출생, 밭 칸, …] · 4 ~ 8 은 마디마다 0 에서 다시 셈 → 날마다 차로 풂.
// t1690 vil 행 = [id, 빈 칸 문 8(빈 칸 · 창 닫힘 · 씨 없음 · 손에 씨 · 한 해 한 번 · 고를 수 있음 · T1243 끔 · 맡김), 못 받은 때 문, 심음, 개간 참, 개간 거짓, 일감 받음, 못 받음, 농부 몸, econ 농부, 갈아 둔 칸, 몸 수, …]
// t1690 body 행 = [pid, 마을, 일감 받음, 못 받음, 개간 고름, 밭일 분, 개간 분, 표본 분, 라벨 분 16] — 하루치(날마다 비움) · 분 = 게임 분(하루 1,440)
// days79 v 행 [15] 침상 문 · [16] = [["1297", 문턱 날, 막힘 0/1]] · f = 마을별 흐름 { 'harvB:g': [들어옴, 나감], … }
const fs = require('fs'), path = require('path');
const dir = process.argv[2], A = 'on', REF = 1830, REF_CELLS = 82, REF_FPC = 22.3, REF_PER = 16.4;
const fmt = (x, d = 0) => (x == null || !isFinite(x)) ? '-' : (+x).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const ln = (p) => fs.existsSync(p) ? fs.readFileSync(p, 'utf8').trim().split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch (e) { return null; } }).filter(Boolean) : [];
const med = (a) => { a = a.filter((x) => isFinite(x)).sort((x, y) => x - y); return a.length ? a[Math.floor((a.length - 1) / 2)] : NaN; };
const out = []; const P = (s) => out.push(s);
const D = new Map(); for (const l of ln(path.join(dir, `t1655-${A}-1020.days.jsonl`))) D.set(l.day, new Map(l.rows.map((r) => [r[0], r])));
const F = new Map(), V79 = new Map(); for (const l of ln(path.join(dir, `t1655-${A}-1020.days79.jsonl`))) { F.set(l.day, l.f || {}); V79.set(l.day, l.v || []); }
const T = new Map(), B = new Map(); for (const l of ln(path.join(dir, `t1690-${A}-1020.days.jsonl`))) { T.set(l.day, l.vil || []); B.set(l.day, l.body || []); }
const days = [...D.keys()].sort((a, b) => a - b), last = days[days.length - 1];
// 누계(열 4 ~ 8: 죽음 · 굶어 · 늙어 · 떠남 · 출생)
const cum = new Map(); { const prev = new Map(), acc = new Map();
  for (const d of days) { const o = new Map(); for (const [v, r] of D.get(d)) { const p = prev.get(v) || [0, 0, 0, 0, 0], a = acc.get(v) || [0, 0, 0, 0, 0], n = [];
    for (let i = 0; i < 5; i++) { const b = r[4 + i] || 0; a[i] += b >= p[i] ? b - p[i] : b; n.push(b); } prev.set(v, n); acc.set(v, a); o.set(v, a.slice()); } cum.set(d, o); } }
const near = (M, d) => { for (let e = Math.min(d, last); e >= 1; e--) if (M.has(e)) return [e, M.get(e)]; return [null, null]; };
const tot = (c) => { const s = [0, 0, 0, 0, 0]; if (c) for (const a of c.values()) for (let i = 0; i < 5; i++) s[i] += a[i]; return s; };
const sumC = (m, i) => { let s = 0; for (const r of m.values()) s += r[i] || 0; return s; };
const name = {}; try { const y = JSON.parse(fs.readFileSync(path.join(dir, 'keep', fs.readdirSync(path.join(dir, 'keep')).find((f) => f.startsWith('yield-'))), 'utf8')); for (const k in y.vil) name[k] = y.vil[k].name; } catch (e) {}
const nm = (v) => name[v] || ('마을 ' + v);

P('# T2248 표 — 밭 세계 ㉣(밭 묶음 켬 + `T1283_WOOD_DEMAND=1`) · 1020 · 몸 무제한 · 가상 시계 · 날 1 ~ ' + last);
P(`- 판틀 \`계측/T2248_2026-12-14/run48.sh\`(= T2232 run32.sh + T2241 vil-hook) · 마디 끊는 날 100 · 200 · … · 700 · 끊은 날은 줄이 없어 그 앞날로 읽음`);
P('- 고증 자(T2225 · T2238 과 같음): 농부 하나 한 해 1,830 fe = 5명 × 사람당 16.4칸 × 칸당 22.3 fe(농부당 82칸)');

// ── 0. T2233 ㉣ 와 첫 400날 견줌
P('\n## 0. 첫 400날 — T2233 ㉣ 판과 견줌');
{ const OLD = { 99: 2369, 199: 4492, 299: 4816, 399: 4553 }; const row = [];
  for (const d of [99, 199, 299, 399]) { const [e, m] = near(D, d); row.push(`날 ${e} ${m ? fmt(sumC(m, 1)) : '-'}(T2233 ${fmt(OLD[d])} · 차 ${m ? fmt(sumC(m, 1) - OLD[d]) : '-'})`); }
  P('- ' + row.join(' · ')); }

// ── 가. 해마다
P('\n## 가. 첫 해 ↔ 둘째 해');
const YR = [[1, 365, '첫 해'], [366, 730, '둘째 해']];
function year(a, b) {
  let sown = 0, bs = 0, bn = 0, hv = 0, sp = 0, fN = 0, pN = 0, gN = 0, gT = 0; const medG = []; let lowG = [Infinity, null, null];
  for (let d = a; d <= Math.min(b, last); d++) {
    const t = T.get(d); if (t) { let s = 0; for (const r of t) { sown += r[3] || 0; s += r[8] || 0; } bs += s; bn++; }
    const f = F.get(d); if (f) for (const v in f) for (const k in f[v]) { if (k.startsWith('harvB')) hv += f[v][k][0] || 0; if (k === 'spoil:g') sp += f[v][k][1] || 0; }
    const m = D.get(d); if (m) { fN += sumC(m, 2); pN += sumC(m, 1); const g = []; for (const r of m.values()) if (r[1] > 0) { const x = r[3] / r[1]; g.push(x); if (x < lowG[0]) lowG = [x, r[0], d]; } medG.push(med(g)); }
    const vv = V79.get(d); if (vv) for (const r of vv) { const g = Array.isArray(r[16]) ? r[16].find((q) => q && q[0] === '1297') : null; if (g) { gT++; gN += g[2] ? 1 : 0; } }
  }
  const bm = bs / Math.max(1, bn), span = Math.min(b, last) - a + 1, scale = 365 / Math.max(1, span);
  const [e0] = near(D, a - 1), [e1] = near(D, b); const c0 = tot(cum.get(e0)), c1 = tot(cum.get(e1));
  const [, m1] = near(D, b);
  return { span, bm, sown, hv, sp, per: hv / bm * scale, cpb: sown / bm * scale, fpc: hv / Math.max(1, sown), fRatio: fN / Math.max(1, pN), medG: medG.reduce((s, x) => s + x, 0) / Math.max(1, medG.length), lowG, gate: gN / Math.max(1, gT),
    starved: c1[1] - c0[1], old: c1[2] - c0[2], left: c1[3] - c0[3], born: c1[4] - c0[4], dead: c1[0] - c0[0], empty: m1 ? [...m1.values()].filter((r) => r[1] === 0).length : null };
}
const Y = YR.map(([a, b]) => year(a, b));
P('| 줄 | ' + YR.map((y, i) => `${y[2]}(날 ${y[0]} ~ ${Math.min(y[1], last)} · ${Y[i].span}날)`).join(' | ') + ' |'); P('|---|---|---|');
const row = (k, f) => P(`| ${k} | ${Y.map(f).join(' | ')} |`);
row('농부 몸 날 평균', (y) => fmt(y.bm, 1));
row('몸이 거둔 것(harvB) fe', (y) => fmt(y.hv));
row('몸당 심은 칸(한 해)', (y) => `${fmt(y.cpb, 1)}(고증 ${REF_CELLS} 의 ${fmt(y.cpb / REF_CELLS * 100, 1)} %)`);
row('심은 칸당 거둔 fe', (y) => `${fmt(y.fpc, 1)}(고증 ${REF_FPC} 의 ${fmt(y.fpc / REF_FPC * 100, 1)} %)`);
row('**몸 하나 한 해 fe**', (y) => `**${fmt(y.per)}(고증 ${fmt(REF)} 의 ${fmt(y.per / REF * 100, 1)} %)**`);
row('곳간 곡식 썩음 fe(거둠 대비)', (y) => `${fmt(y.sp)}(${fmt(y.sp / Math.max(1, y.hv) * 100, 1)} %)`);
row('econ 농부 ÷ 사람(날 평균)', (y) => fmt(y.fRatio * 100, 1) + ' %');
row('곳간 사람당 날치 — 마을 가운데(날 평균)', (y) => fmt(y.medG, 1));
row('곳간 사람당 날치 — 가장 낮은 마을(그 해 최저)', (y) => y.lowG[1] == null ? '-' : `${fmt(y.lowG[0], 1)}(${nm(y.lowG[1])} · 날 ${y.lowG[2]})`);
row('굶어 죽음', (y) => fmt(y.starved));
row('모든 죽음 · 그중 늙어', (y) => `${fmt(y.dead)} · ${fmt(y.old)}`);
row('떠남', (y) => fmt(y.left));
row('출생', (y) => fmt(y.born));
row('빈 마을(해 끝)', (y) => fmt(y.empty));
row('출생 곳간 문(T1297) 막힌 마을-날 %', (y) => fmt(y.gate * 100, 1) + ' %');
{ const r = []; for (const d of [399, 499, 599, 699, 759]) { const [e, m] = near(D, d); r.push(`날 ${e} ${m ? fmt(sumC(m, 1)) : '-'}`); } P('\n- 사람: ' + r.join(' · ')); }
{ const [e, m] = near(D, last); const c = tot(cum.get(e)); P(`- 판 끝(날 ${e}) 누계: 굶어 ${fmt(c[1])} · 모든 죽음 ${fmt(c[0])} · 떠남 ${fmt(c[3])} · 출생 ${fmt(c[4])} · 빈 마을 ${m ? [...m.values()].filter((r) => r[1] === 0).length : '-'}`);
  // 굶어 죽음이 난 마을 · 날 · 곳간
  const st = []; let pv = new Map(); for (const d of days) { const c = cum.get(d); for (const [v, a] of c) { const p = pv.get(v) || 0; if (a[1] > p) { const r = D.get(d).get(v); st.push(`${nm(v)} 날 ${d} +${a[1] - p}(곳간 ${fmt(r[3])} fe · 사람 ${r[1]})`); } pv.set(v, a[1]); } }
  if (st.length) { P(`- **굶어 죽음 난 마을-날 ${st.length}줄**(처음 30): ` + st.slice(0, 30).join(' · ')); } }

// ── 나. 둘째 해 심는 철
// 심는 철 = 밭 날(t1690 vil 행 [12])의 달이 4 ~ 7월(밭 심는 창 · 논은 5 ~ 6월 · server/villages.js `_t1683Win` 과 같은 달력)
const Cr = require(path.join(__dirname, '../../server/crops'));
const inSeason = (d) => { const t = T.get(d); const fd = t && t[0] && t[0][12]; if (fd == null) return false; const m = Cr.monthOf(fd); return m >= 4 && m <= 7; };
const sDays = (a, b) => { const o = []; for (let d = a; d <= Math.min(b, last); d++) if (inSeason(d)) o.push(d); return o; };
let SD1 = sDays(1, 365), SD2 = sDays(366, 730); if (!SD2.length) SD2 = [396, 517]; if (!SD1.length) SD1 = [31, 152];
const SA = SD2[0], SB = SD2[SD2.length - 1], FA = SD1[0], FB = SD1[SD1.length - 1];
P(`\n## 나. 둘째 해 심는 철(밭 날 4 ~ 7월 = 날 ${SA} ~ ${SB} · ${SD2.length}날 · 논은 5 ~ 6월) — 빈 칸 까닭 · "손 없음"의 임자`);
P(`- 첫 해 같은 철(날 ${FA} ~ ${FB})을 옆에 적는다. 빈 칸-날 = 그날 아침(econ 마을 틱 앞) 갈아 둔 칸 가운데 작물이 없는 칸 · 까닭은 관찰기 \`H.t90cls\`(_t1243Pick 문 차례의 사본)`);
function season(sa, sb) {
  let sown = 0; const cl = [0, 0, 0, 0, 0, 0, 0, 0], ci = [0, 0, 0, 0, 0, 0, 0, 0]; let nIdle = 0; const byV = new Map();
  for (let d = sa; d <= sb; d++) { const t = T.get(d); if (!t) continue; for (const r of t) { sown += r[3] || 0; const o = byV.get(r[0]) || { sown: 0, til: 0, n: 0 }; o.sown += r[3] || 0; o.til = r[10] || 0; o.n++; byV.set(r[0], o); if (r[1]) for (let i = 0; i < 8; i++) cl[i] += r[1][i] || 0; if (r[2]) { nIdle++; for (let i = 0; i < 8; i++) ci[i] += r[2][i] || 0; } } }
  const [e, m] = near(D, sb); const pop = m ? sumC(m, 1) : 0, til = m ? sumC(m, 9) : 0, need = REF_PER * pop, miss = Math.max(0, need - sown), noTill = Math.max(0, need - til);
  return { sown, cl, ci, nIdle, pop, til, need, miss, noTill, e, m, byV };
}
const S1 = season(FA, FB), S2 = season(SA, SB);
P(`| 줄 | 첫 해 ${FA} ~ ${FB} | 둘째 해 ${SA} ~ ${SB} |`); P('|---|---|---|');
const r2 = (k, f) => P(`| ${k} | ${f(S1)} | ${f(S2)} |`);
r2('심은 칸 · 사람 · 사람당', (s) => `${fmt(s.sown)} · ${fmt(s.pop)} · ${fmt(s.sown / s.pop, 1)}(고증 ${REF_PER})`);
r2('갈아 둔 칸 · 사람당', (s) => `${fmt(s.til)} · ${fmt(s.til / s.pop, 1)}`);
r2('고증만큼 심으려면 모자란 칸', (s) => fmt(s.miss));
r2('— 그중 갈아 둔 칸 자체가 모자란 몫', (s) => `${fmt(Math.min(s.noTill, s.miss))}(${fmt(Math.min(s.noTill, s.miss) / Math.max(1, s.miss) * 100, 1)} %)`);
const E = (s) => s.cl[0] || 1;
r2('빈 칸-날(아침 · 갈아 둔 칸 가운데 작물 없음)', (s) => fmt(s.cl[0]));
r2('— 심을 수 있는데 남음(손 없음)', (s) => fmt(s.cl[5] / E(s) * 100, 1) + ' %');
r2('— 철 닫힘(그 달 심을 작물 없음)', (s) => fmt(s.cl[1] / E(s) * 100, 1) + ' %');
r2('— 씨 없음(곳간) · 그중 몸 손에 씨', (s) => `${fmt(s.cl[2] / E(s) * 100, 1)} % · ${fmt(s.cl[3] / E(s) * 100, 1)} %`);
r2('— 한 해 한 번(그해 이미 거둠)', (s) => fmt(s.cl[4] / E(s) * 100, 1) + ' %');
r2('— 그 밖(T1243 끔)', (s) => fmt(s.cl[6] / E(s) * 100, 1) + ' %');
r2('(겹침) 다른 몸이 가는 중(맡김)', (s) => fmt(s.cl[7] / E(s) * 100, 1) + ' %');
const EI = (s) => s.ci[0] || 1;
r2('농부 몸이 그날 처음 일감을 못 받은 때(마을-날 수)', (s) => fmt(s.nIdle));
r2('— 그때 빈 칸 · 그중 심을 수 있는 칸(고를 수 있음)', (s) => `${fmt(s.ci[0])} · ${fmt(s.ci[5])}(${fmt(s.ci[5] / EI(s) * 100, 1)} %)`);
r2('— 그때 철 닫힘 · 씨 없음 · 한 해 한 번 · 맡김', (s) => [1, 2, 4, 7].map((i) => fmt(s.ci[i] / EI(s) * 100, 1) + ' %').join(' · '));

// 몸 하루 — 라벨 분(게임 분) → 시간
const LAB = ['경작:감', '경작:순찰', '출근', '개간', '휴식', '취침', '파종', '모내기', '김매기', '논매기', '수확', '방제', '물대기', '운반', '저장', '그 밖'];
const GRP = { '밭일(파종 · 모내기 · 김매기 · 논매기 · 수확 · 방제 · 물대기)': [6, 7, 8, 9, 10, 11, 12], '걷기(일감 칸으로 가는 길 · 출근)': [0, 2], '일감 없어 밭 돎(순찰 · 9 ~ 19초 머묾 포함)': [1], '개간': [3], '다른 일(운반 · 저장 · 그 밖 = 자급 · 곁일)': [13, 14, 15], '쉼': [4], '잠': [5] };
function bodyDay(sa, sb, vset) {
  const s = new Array(16).fill(0); let n = 0, smp = 0, hit = 0, nul = 0; const pids = new Set();
  for (let d = sa; d <= sb; d++) { const b = B.get(d); if (!b) continue; for (const r of b) { if (vset && !vset.has(r[1])) continue; if (!((r[2] || 0) + (r[3] || 0) > 0)) continue; const L = r[8]; if (!L) continue; const tt = L.reduce((x, y) => x + y, 0); if (tt < 600) continue;   // 하루 표본 10시간 못 되는 몸-날(그날 나거나 죽음 · 마디 경계)은 뺌
    n++; smp += tt; hit += r[2] || 0; nul += r[3] || 0; pids.add(r[0]); for (let i = 0; i < 16; i++) s[i] += L[i] || 0; } }
  return { s, n, smp, hit, nul, bodies: pids.size };
}
function dayLine(x) { const o = {}; for (const g in GRP) o[g] = GRP[g].reduce((a, i) => a + x.s[i], 0) / Math.max(1, x.smp) * 24; return o; }
// 마을 셋(둘째 해 철 사람당 심은 칸 가장 많은 · 가운데 · 가장 적은 — 사람 20 넘는 마을만)
const vr = []; for (const [v, o] of S2.byV) { const r = S2.m && S2.m.get(v); if (!r || r[1] < 20) continue; vr.push([v, o.sown / r[1], r[1], o.til]); }
vr.sort((a, b) => b[1] - a[1]); const pick = vr.length ? [['가장 많은', vr[0]], ['가운데', vr[Math.floor(vr.length / 2)]], ['가장 적은', vr[vr.length - 1]]] : [];
P(`\n### 나-2. 심는 철 농부 몸 하루(게임 시간 · 일감을 찾은 농부 몸-날 · 하루 표본 10시간 넘는 날만)`);
const cols = [[`온 세계 첫 해 ${FA} ~ ${FB}`, bodyDay(FA, FB, null)], ['온 세계 둘째 해', bodyDay(SA, SB, null)]];
for (const [lb, v] of pick) cols.push([`${lb} ${nm(v[0])}(사람 ${v[2]} · 사람당 ${fmt(v[1], 1)}칸)`, bodyDay(SA, SB, new Set([v[0]]))]);
P('| 시간(h/몸-날) | ' + cols.map((c) => c[0]).join(' | ') + ' |'); P('|---|' + cols.map(() => '---').join('|') + '|');
const DL = cols.map((c) => dayLine(c[1]));
for (const g in GRP) P(`| ${g} | ${DL.map((o) => fmt(o[g], 2)).join(' | ')} |`);
P(`| 몸-날 수 · 몸 수 | ${cols.map((c) => `${fmt(c[1].n)} · ${fmt(c[1].bodies)}`).join(' | ')} |`);
P(`| 일감 못 받은 때 ÷ 일감 물음 | ${cols.map((c) => fmt(c[1].nul / Math.max(1, c[1].hit + c[1].nul) * 100, 1) + ' %').join(' | ')} |`);
for (const [ci, c] of cols.entries()) P(`\n세부 라벨(${c[0]} · h/몸-날): ` + LAB.map((l, i) => `${l} ${fmt(c[1].s[i] / Math.max(1, c[1].smp) * 24, 2)}`).join(' · '));
P(`\n마을 셋 둘째 해 철: ` + pick.map(([lb, v]) => `${lb} ${nm(v[0])} 심은 칸 ${fmt(S2.byV.get(v[0]).sown)} · 갈아 둔 칸 ${fmt(v[3])}`).join(' / '));
process.stdout.write(out.join('\n') + '\n');
