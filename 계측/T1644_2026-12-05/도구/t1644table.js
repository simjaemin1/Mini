// @harness-only — T1644 표 기계(판 출력만 읽음 · 세계 0 · 제품 코드 0). node t1644table.js <판 뿌리> → ../표_T1644.md
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const RUNS = process.argv[2] || process.env.T1533_RUNS, OUTD = path.join(__dirname, '..');
const T92 = path.join(OUTD, '..', 'T1592_2026-12-04', '판');
if (!RUNS) { console.error('usage: node t1644table.js <runroot>'); process.exit(1); }
const NM = { off: '끔', tl: 'tools', cr: '㉮ cr', sh: '㉯ sh', sc: 'scale', dr: 'drifter', sd: 'scale+drifter' };
const f0 = (x) => x == null ? '—' : Math.round(x).toLocaleString('en-US');
const f1 = (x) => x == null ? '—' : (Math.round(x * 10) / 10).toString();
const rd = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const pcN = (a, b) => (a == null || b == null) ? null : (b === 0 ? (a === 0 ? 0 : Infinity) : (a / b - 1) * 100);
const pcS = (v) => v == null ? '—' : !isFinite(v) ? '∞' : (v >= 0 ? '+' : '') + v.toFixed(1) + ' %';
const mean = (a) => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
const sum = (a) => a.reduce((x, y) => x + y, 0);

function mkRun(j, x, o) {
  if (!j || !x) return null;
  const c = x.cols, ix = (k) => c.indexOf(k), d = x.d, last = d[d.length - 1], at = (day) => d.find((r) => r[0] >= day), s = x.stats || {};
  const tools = d.map((r) => +r[ix('tools')] || 0);
  const R = { j, x, o, d, days: last[0], pop365: (at(365) || [])[1], pop: last[1], emptyEnd: last[ix('empty')], emptyMax: Math.max(...d.map((r) => r[ix('empty')])),
    gMax: Math.max(...d.map((r) => r[ix('gangs')])), gForm: s.denForm, loot: s.loot, lootAmt: s.lootAmt, dead: j.deadTot, here: last[ix('here')], away: last[ix('away')],
    kill: o ? o.totals.kill : (j.tradersKilled != null ? (typeof j.tradersKilled === 'number' ? j.tradersKilled : null) : null), toolEnd: tools[tools.length - 1] };
  if (o) { const t = o.totals; R.fd = t.fd; R.nat = t.nat; R.frm = t.frm; R.war = t.war; R.birth = t.bi;
    R.vmean = o.v.map((v) => mean(v.pop.slice(-100))); }
  return R;
}
const runs = {};
for (const tag of ['off', 'tl', 'cr', 'sh']) for (const seed of [1020, 42, 7]) {
  const dir = path.join(RUNS, `${tag}_${seed}`), J = path.join(dir, `${tag}_${seed}-${seed}.json`);
  if (!fs.existsSync(J) || !fs.existsSync(J + '.t1533.json') || !fs.existsSync(J + '.t1644.json')) continue;
  try { const r = mkRun(rd(J), rd(J + '.t1533.json'), rd(J + '.t1644.json')); if (r && r.days >= 730) runs[`${tag}_${seed}`] = r; } catch (e) {}
}
const R = (t, s) => runs[`${t}_${s}`] || null;
const gz = (p) => JSON.parse(zlib.gunzipSync(fs.readFileSync(p)).toString('utf8'));
const r92 = {};
for (const tag of ['off', 'sc', 'dr', 'sd']) for (const seed of [1020, 42, 7]) {
  const p = path.join(T92, `${tag}_${seed}-${seed}.json`);
  try { r92[`${tag}_${seed}`] = mkRun(gz(p + '.gz'), gz(p + '.t1533.json.gz'), null); } catch (e) {}
}
const same = (a, b) => a && b && JSON.stringify(a.d) === JSON.stringify(b.d);

// ---------- 띠 ----------
const COLS = [['pop', '끝 인구'], ['fd', '굶음'], ['nat', '늙음'], ['frm', '식의 죽음'], ['war', '싸움'], ['loot', '약탈'], ['kill', '행상 피살']];
const band = {}, bandSeed = {};   // band[col] = 시드 1020 · 42 에서의 최대 |%|
for (const [k] of COLS.concat([['lootAmt'], ['dead']])) { band[k] = 0; for (const s of [1020, 42]) { bandSeed[k] = bandSeed[k] || {}; let b = 0, any = false;
  for (const t of ['cr', 'sh']) { const a = R(t, s), o = R('off', s); if (!a || !o) continue; const p = pcN(a[k], o[k]); if (p == null) continue; any = true; b = Math.max(b, Math.abs(p)); }
  bandSeed[k][s] = any ? b : null; if (any) band[k] = Math.max(band[k], b); } }
const bandOf = (k, s) => (bandSeed[k] && bandSeed[k][s] != null) ? [bandSeed[k][s], '시드 띠'] : [band[k], '두 시드 합친 띠'];
const inout = (p, k, s) => { if (p == null) return '—'; const [b, w] = bandOf(k, s); return (Math.abs(p) <= b + 1e-9 ? '안' : '밖') + (w === '시드 띠' ? '' : '*'); };
function maxVil(a, o) { if (!a || !o || !a.vmean) return null; let best = { p: 0, n: '' }; const nm = o.o.names;
  for (let i = 0; i < nm.length; i++) { const x = a.vmean[i], y = o.vmean[i]; if (x == null || y == null) continue; const p = pcN(x, y); if (p == null) continue; if (Math.abs(p) > Math.abs(best.p)) best = { p, n: nm[i], a: x, b: y }; } return best; }
let md = `# T1644 표 — 띠 · tools 혼자 · 식의 죽음 고리 · 날 80 갈라짐 · scale/drifter\n\n판 뿌리: 실행 인자. 출처: \`.json\`(deadTot) · \`.t1533.json\`(d 날 줄 · stats) · \`.t1644.json\`(관찰기). 730날까지 끝난 판만 쓰고 없는 칸은 —. 이 표는 \`도구/t1644table.js\` 가 만든다.\n\n`;
md += `## 1. 띠 — 끔 ↔ ㉮ \`T1203_CREW_ROSTER=1\`(cr) ↔ ㉯ \`T537_SHORTCUT=1\`(sh)\n\n`;
md += `죽음 갈래 = 관찰기 누계(fd 굶음 · nat 늙음 · frm 식의 죽음 = deadTot − fd − nat · war 싸움 = deadTot 밖). 약탈 = stats.loot · 행상 피살 = 관찰기 kill 합. 마을별 = 끝 100날 평균 인구, 끔 대비 |%| 가 가장 큰 마을(괄호: 이름 · 끔 평균→판 평균).\n\n`;
md += `| 시드 | 판 | ${COLS.map((c) => c[1]).join(' | ')} | 마을별 최대 |차| (끔 대비) | 끔과 같은가(d 줄) |\n|---|---|${COLS.map(() => '---').join('|')}|---|---|\n`;
for (const s of [1020, 42, 7]) for (const t of ['off', 'cr', 'sh']) {
  if (s === 7 && t === 'sh') continue; const a = R(t, s), o = R('off', s);
  if (!a) { md += `| ${s} | ${NM[t]} | ${COLS.map(() => '—').join(' | ')} | — | — |\n`; continue; }
  const cells = COLS.map(([k]) => t === 'off' || !o ? f0(a[k]) : `${f0(a[k])} (${pcS(pcN(a[k], o[k]))})`);
  const mv = t === 'off' ? null : maxVil(a, o);
  md += `| ${s} | ${NM[t]} | ${cells.join(' | ')} | ${t === 'off' ? '—' : mv ? `${mv.n} ${pcS(mv.p)} (${f1(mv.b)}→${f1(mv.a)})` : '—'} | ${t === 'off' ? '—' : o ? (same(a, o) ? '같음(d 줄 전부)' : '다름') : '—'} |\n`;
}
md += `\n**띠 = 끔 대비 ㉮ · ㉯ 의 최대 |%| (시드 1020 · 42 에서 칸마다).** 시드 7 은 끔 ↔ ㉮ 한 판만이라 띠에서 뺀다(같으면 "도적이 세계에 안 닿는 시드").\n\n`;
md += `| 칸 | 띠 1020 | 띠 42 | 두 시드 합친 띠 |\n|---|---|---|---|\n`;
for (const [k, n] of COLS.concat([['lootAmt', '빼앗은 무게'], ['dead', 'deadTot']])) md += `| ${n} | ${bandSeed[k][1020] == null ? '—' : '±' + bandSeed[k][1020].toFixed(1) + ' %'} | ${bandSeed[k][42] == null ? '—' : '±' + bandSeed[k][42].toFixed(1) + ' %'} | ${band[k] || [1020, 42].some((s) => bandSeed[k][s] != null) ? '±' + band[k].toFixed(1) + ' %' : '—'} |\n`;
{ const a = R('cr', 7), o = R('off', 7); md += `\n시드 7: ${a && o ? (same(a, o) ? `cr_7 ↔ off_7 d 줄 730 줄 전부 같음 → 띠에서 뺀다. 다만 카드의 "도적이 세계에 안 닿는 시드"는 **아니다**: 끔 판에도 약탈 ${o.loot} · 싸움 죽음 ${o.war} 이 있고, tools 판은 날 50 부터 갈린다. 시드 7 에서 같은 것은 "뜻 없는 흔들기(㉮) · scale · drifter 가 길 · 도적 판정을 한 번도 바꾸지 않는다" 까지다.` : `cr_7 ↔ off_7 다름(끝 인구 ${f0(a.pop)} vs ${f0(o.pop)}).`) : '아직(cr_7 또는 off_7 미완).'}\n\n`; }

// ---------- 2. tools ----------
md += `## 2. tools 혼자 (\`T1533_LOOT_TOOLS=tools\`) — 세 시드\n\n`;
md += `T1592 표와 같은 칸 + 죽음 갈래. 끔 대비 % 와 띠 판정(안/밖). 띠는 시드 1020 · 42 는 그 시드의 띠, 시드 7 은 두 시드 합친 띠(* 표시). 띠가 0 이면 조금만 달라도 밖.\n\n`;
md += `| 시드 | 판 | 인구 365 | 인구 730 | 끔비 (띠) | 약탈 (띠) | 빼앗은 무게 (띠) | deadTot (띠) | 굶음 (띠) | 늙음 (띠) | 식의 죽음 (띠) | 싸움 (띠) | 빈 마을(끝/최대) | 단(최대/생긴) | here/away |\n|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|\n`;
const tcell = (a, o, k, s) => { const p = pcN(a[k], o[k]); return `${f0(a[k])} ${pcS(p)} ${inout(p, k, s)}`; };
for (const s of [1020, 42, 7]) for (const t of ['off', 'tl']) {
  const a = R(t, s), o = R('off', s); if (!a) { md += `| ${s} | ${NM[t]} | 아직 |${' |'.repeat(12)}\n`; continue; }
  if (t === 'off') { md += `| ${s} | 끔 | ${f0(a.pop365)} | ${f0(a.pop)} | — | ${a.loot} | ${f0(a.lootAmt)} | ${a.dead} | ${a.fd} | ${a.nat} | ${a.frm} | ${a.war} | ${a.emptyEnd}/${a.emptyMax} | ${a.gMax}/${a.gForm} | ${a.here}/${a.away} |\n`; continue; }
  if (!o) continue;
  md += `| ${s} | tools | ${f0(a.pop365)} | ${f0(a.pop)} | ${pcS(pcN(a.pop, o.pop))} ${inout(pcN(a.pop, o.pop), 'pop', s)} | ${tcell(a, o, 'loot', s)} | ${tcell(a, o, 'lootAmt', s)} | ${tcell(a, o, 'dead', s)} | ${tcell(a, o, 'fd', s)} | ${tcell(a, o, 'nat', s)} | ${tcell(a, o, 'frm', s)} | ${tcell(a, o, 'war', s)} | ${a.emptyEnd}/${a.emptyMax} | ${a.gMax}/${a.gForm} | ${a.here}/${a.away} |\n`;
}

// ---------- 3. 고리 ----------
const W = 10;
function loop(r) {
  const o = r.o, n = o.v[0].bi.length, out = { vd: 0, vil: {}, kc: [0, 0, 0, 0] };
  o.v.forEach((v, i) => { const pre = [0]; for (let k = 0; k < n; k++) pre.push(pre[k] + v.bi[k]);
    let cnt = 0, frm = 0, bi = 0; const kc = [0, 0, 0, 0];
    for (let k = 0; k < n; k++) { if (!(v.frm[k] > 0)) continue; const lo = Math.max(0, k - W), hi = Math.min(n - 1, k + W);
      if (pre[hi + 1] - pre[lo] > 0) { cnt++; frm += v.frm[k]; bi += v.bi[k]; kc[v.kmin[k] == null ? 3 : v.kmin[k]]++; } }
    if (cnt) { out.vil[i] = { cnt, frm, bi, kc, births: sum(v.bi), name: o.names[i] }; out.vd += cnt; kc.forEach((x, j) => out.kc[j] += x); } });
  return out;
}
const KN = ['자리', '생산', '땔감', '없음'];
const kstr = (kc) => kc.map((x, j) => x ? `${KN[j]} ${x}` : '').filter(Boolean).join(' · ') || '—';
md += `## 3. 식의 죽음 고리 — "낳으면서 늙은이를 대신 지우는" 마을-날\n\n`;
md += `**정의:** 마을 v 의 날 d 는, 관찰기 \`frm[d] > 0\`(그날 식의 죽음 ≥ 1) 이고 \`Σ bi[d−10 … d+10] > 0\`(앞뒤 열흘 · 그날 포함 · 양 끝은 판 범위로 자름 · bi = 새로 명부에 든 출생, 들어옴 back 은 뺌) 이면 센다. 마을-날 하나 = (마을, 날) 쌍 하나. K 를 누른 것 = 그날 \`kmin\`(자리 · 생산 · 땔감 가운데 가장 낮은 것 · 같으면 앞의 것). 표의 "출생" 은 그 마을 730날 전체 출생, "식의 죽음" 은 센 날들의 합.\n\n`;
md += `| 시드 | 판 | 마을-날 | 마을 수 | 식의 죽음(전체) | 출생(전체) | K 를 누른 것(센 날 · 마을-날 수) |\n|---|---|---|---|---|---|---|\n`;
const LP = {};
for (const s of [1020, 42, 7]) for (const t of ['off', 'tl']) { const r = R(t, s); if (!r) { md += `| ${s} | ${NM[t]} | — | — | — | — | — |\n`; continue; }
  const L = LP[`${t}_${s}`] = loop(r); md += `| ${s} | ${NM[t]} | ${L.vd} | ${Object.keys(L.vil).length} | ${r.frm} | ${r.birth} | ${kstr(L.kc)} |\n`; }
md += `\n### 마을별 위 5곳\n\n| 시드 | 판 | 마을 | 마을-날 | 출생(전체) | 식의 죽음(센 날) | K 를 누른 것(마을-날) |\n|---|---|---|---|---|---|---|\n`;
for (const key of Object.keys(LP)) { const L = LP[key], [t, s] = key.split('_'); const top = Object.values(L.vil).sort((a, b) => b.cnt - a.cnt).slice(0, 5);
  if (!top.length) md += `| ${s} | ${NM[t]} | (없음) | 0 | | | |\n`; for (const v of top) md += `| ${s} | ${NM[t]} | ${v.name} | ${v.cnt} | ${v.births} | ${v.frm} | ${kstr(v.kc)} |\n`; }

// 농촌4
md += `\n### 농촌4 (시드 1020) — 끔 ↔ tools · 30날 묶음\n\n`;
const vi = (r, nm) => r.o.names.indexOf(nm);
let a1 = R('off', 1020), b1 = R('tl', 1020), line4 = '';
if (a1 && b1) { const i = vi(a1, '농촌4'), days = a1.o.days;
  const bins = []; for (let st = 0; st < days.length; st += 30) bins.push([st, Math.min(days.length, st + 30)]);
  const row = (r, [lo, hi]) => { const v = r.o.v[i]; const sl = (f) => v[f].slice(lo, hi); const mo = (arr) => { const c = [0, 0, 0, 0]; arr.forEach((x) => c[x == null ? 3 : x]++); return KN[c.indexOf(Math.max(...c))] + `(${Math.max(...c)}/${arr.length})`; };
    return [sum(sl('bi')), sum(sl('frm')), v.pop[hi - 1], f1(mean(sl('slot'))), f1(mean(sl('prod'))), f1(mean(sl('fuel'))), mo(sl('kmin'))]; };
  md += `슬롯 · 생산 · 땔감 = 묶음 안 K 세 칸 평균, kmin = 가장 자주 낮았던 칸(그 날수/묶음 날수), 인구 = 묶음 끝날.\n\n| 날 | 판 | 출생 | 식의 죽음 | 인구 | 자리 | 생산 | 땔감 | kmin |\n|---|---|---|---|---|---|---|---|---|\n`;
  for (const bn of bins) for (const [t, r] of [['off', a1], ['tl', b1]]) md += `| ${days[bn[0]]}–${days[bn[1] - 1]} | ${NM[t]} | ${row(r, bn).join(' | ')} |\n`;
  const lo = days.findIndex((d) => d >= 80), hi = days.findIndex((d) => d > 200), H = hi < 0 ? days.length : hi;
  const comp = ['slot', 'prod', 'fuel'].map((f) => { const m1 = mean(a1.o.v[i][f].slice(lo, H)), m2 = mean(b1.o.v[i][f].slice(lo, H)); return { f, m1, m2, rel: m1 ? (m2 / m1 - 1) : Infinity }; });
  const worst = comp.slice().sort((x, y) => Math.abs(y.rel) - Math.abs(x.rel))[0], FN = { slot: '자리', prod: '생산', fuel: '땔감' };
  const kmc = (r) => { const c = [0, 0, 0, 0]; r.o.v[i].kmin.slice(lo, H).forEach((x) => c[x == null ? 3 : x]++); return kstr(c); };
  line4 = `농촌4 날 80–200: K 세 칸 평균 끔→tools = ${comp.map((c) => `${FN[c.f]} ${f1(c.m1)}→${f1(c.m2)}(${pcS(c.rel * 100)})`).join(' · ')} — 가장 크게 다른 것은 **${FN[worst.f]}**. 가장 낮은 칸(날 수) 끔: ${kmc(a1)} / tools: ${kmc(b1)}.`;
  md += `\n**한 줄:** ${line4}\n`;
} else md += `(시드 1020 끔 · tools 중 아직 안 끝남)\n`;

// ---------- 4. 날 80 ----------
md += `\n## 4. 날 80 갈라짐 — 끔 ↔ tools\n\n마을별 날마다 값(bi · frm · fd · pop)이 처음 다른 날, 약탈 · 행상 피살 장부가 처음 다른 항목, t1533 d 줄이 처음 다른 줄.\n\n`;
const div = [];
for (const s of [1020, 42]) { const a = R('off', s), b = R('tl', s); if (!a || !b) { md += `### 시드 ${s}\n(아직)\n\n`; continue; }
  md += `### 시드 ${s}\n\n`; const o1 = a.o, o2 = b.o; let first = null;
  const n = Math.min(o1.days.length, o2.days.length);
  outer: for (let k = 0; k < n; k++) { const ds = []; for (let i = 0; i < o1.v.length; i++) for (const f of ['bi', 'frm', 'fd', 'pop']) if (o1.v[i][f][k] !== o2.v[i][f][k]) ds.push(`${o1.names[i]}.${f} ${o1.v[i][f][k]}→${o2.v[i][f][k]}`); if (ds.length) { first = { day: o1.days[k], ds }; break outer; } }
  md += `- 마을별 값이 처음 다른 날: ${first ? `날 ${first.day} — ${first.ds.slice(0, 8).join(', ')}${first.ds.length > 8 ? ` 외 ${first.ds.length - 8}` : ''}` : '없음'}\n`;
  const led = (A, B, nm) => { const m = Math.max(A.length, B.length); for (let k = 0; k < m; k++) if (JSON.stringify(A[k]) !== JSON.stringify(B[k])) return `${nm} #${k}: 끔 ${A[k] ? JSON.stringify(A[k]) : '(없음)'} ↔ tools ${B[k] ? JSON.stringify(B[k]) : '(없음)'}`; return `${nm} 전부 같음(${A.length}건)`; };
  const lr = led(o1.raid, o2.raid, '약탈[날,피해,맞은편,품목,양,단]'), lk = led(o1.kill, o2.kill, '행상 피살[날,마을,수]');
  md += `- ${lr}\n- ${lk}\n`;
  const D1 = a.d, D2 = b.d, ix = a.x.cols; let fd = null; for (let k = 0; k < Math.min(D1.length, D2.length); k++) if (JSON.stringify(D1[k]) !== JSON.stringify(D2[k])) { fd = { day: D1[k][0], c: ix.filter((c, j) => D1[k][j] !== D2[k][j]).map((c) => `${c} ${D1[k][ix.indexOf(c)]}→${D2[k][ix.indexOf(c)]}`) }; break; }
  md += `- t1533 d 줄이 처음 다른 날: ${fd ? `날 ${fd.day} — ${fd.c.join(', ')}` : '없음'}\n\n`; div.push([s, first && first.day, lr]); }

// ---------- 5. T1592 ----------
md += `## 5. T1592 scale · drifter ↔ 띠\n\n끝 인구(730날) 끔 대비 %, 띠 = 위 1 의 끝 인구 띠(시드 1020 · 42 는 그 시드 띠 · 시드 7 은 두 시드 합친 띠 *). 끔 = T1592 의 끔 판.\n\n| 시드 | 판 | 끝 인구 | 끔비 | 띠 | 판정 |\n|---|---|---|---|---|---|\n`;
const sc = [];
for (const s of [1020, 42, 7]) for (const t of ['off', 'sc', 'dr', 'sd']) { const a = r92[`${t}_${s}`], o = r92[`off_${s}`]; if (!a) { md += `| ${s} | ${NM[t]} | — | — | — | — |\n`; continue; }
  if (t === 'off') { md += `| ${s} | 끔 | ${f0(a.pop)} | — | — | — |\n`; continue; }
  const p = pcN(a.pop, o && o.pop), [b, w] = bandOf('pop', s), v = inout(p, 'pop', s); md += `| ${s} | ${NM[t]} | ${f0(a.pop)} | ${pcS(p)} | ±${b.toFixed(1)} %${w === '시드 띠' ? '' : '*'} | ${v} |\n`; sc.push(`${t}_${s} ${pcS(p)} ${v}`); }
fs.writeFileSync(path.join(OUTD, '표_T1644.md'), md);

// ---------- stdout ----------
const popP = (t, s) => { const a = R(t, s), o = R('off', s); return a && o ? pcN(a.pop, o.pop) : null; };
const bd = (s) => bandSeed.pop[s] == null ? '—' : '±' + bandSeed.pop[s].toFixed(1) + ' %';
const L = (k) => LP[k] ? `${LP[k].vd}(마을 ${Object.keys(LP[k].vil).length}곳 · ${kstr(LP[k].kc)})` : '—';
console.log(`끝난 판 ${Object.keys(runs).length}/11: ${Object.keys(runs).join(' ')}`);
console.log(`띠(끝 인구) 1020 ${bd(1020)} · 42 ${bd(42)} · 합 ±${band.pop.toFixed(1)} % · 시드7 cr=off ${R('cr', 7) && R('off', 7) ? same(R('cr', 7), R('off', 7)) : '—'}`);
console.log(`tools 끝 인구 끔비: ${[1020, 42, 7].map((s) => `${s} ${pcS(popP('tl', s))} ${popP('tl', s) == null ? '' : inout(popP('tl', s), 'pop', s)}`).join(' · ')}`);
console.log(`죽음 끔→tools: ${[1020, 42, 7].map((s) => { const a = R('off', s), b = R('tl', s); return a && b ? `${s} ${a.dead}→${b.dead}(식 ${a.frm}→${b.frm} · 굶 ${a.fd}→${b.fd})` : `${s} —`; }).join(' · ')}`);
console.log(`고리 마을-날 끔: ${[1020, 42, 7].map((s) => s + ' ' + (LP['off_' + s] ? LP['off_' + s].vd : '—')).join(' · ')} · tools: ${[1020, 42, 7].map((s) => s + ' ' + L('tl_' + s)).join(' · ')}`);
console.log(`scale/drifter: ${sc.join(' · ')}`);
console.log(`날 80: ${div.map(([s, d, lr]) => `${s} 첫 값 다른 날 ${d} · ${lr.slice(0, 90)}`).join(' | ')}`);
console.log(line4 ? line4.slice(0, 200) : '');
