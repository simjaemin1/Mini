// @harness-only — T1685 표 기계(판 출력만 읽음 · 세계 0 · 제품 코드 0). node t1685table.js [판 뿌리] → ../표_T1685.md · ../농촌4_42_날마다.csv
//   끔 = T1644 판(`../T1644_2026-12-05/판/off_<시드>-<시드>.json*.gz`) · 문 켬 = 이 카드 판(`../판/door_<시드>-<시드>.json*.gz` · 없으면 [판 뿌리]/door_<시드>/ 의 날 것)
//   고리 정의 = T1644 표 기계 `loop()` 글자 그대로(마을 v 의 날 d: frm[d] > 0 ∧ Σ bi[d−10 … d+10] > 0 · kmin 0 자리 · 1 생산 · 2 땔감).
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const HERE = path.join(__dirname, '..'), T44 = path.join(HERE, '..', 'T1644_2026-12-05', '판'), MY = path.join(HERE, '판');
const RUNS = process.argv[2] || process.env.T1533_RUNS || null;
const f0 = (x) => x == null ? '—' : Math.round(x).toLocaleString('en-US');
const f1 = (x) => x == null || !isFinite(x) ? '—' : (Math.round(x * 10) / 10).toString();
const f2 = (x) => x == null || !isFinite(x) ? '—' : (Math.round(x * 100) / 100).toFixed(2);
const pc = (a, b) => b ? (Math.round(a / b * 1000) / 10).toFixed(1) + ' %' : '—';
const pcd = (a, b) => (a == null || b == null || !b) ? '—' : ((a / b - 1) * 100 >= 0 ? '+' : '') + ((a / b - 1) * 100).toFixed(1) + ' %';
const sum = (a) => a.reduce((x, y) => x + (y || 0), 0);
const mean = (a) => { const b = a.filter((x) => x != null && isFinite(x)); return b.length ? sum(b) / b.length : null; };
const med = (a) => { const b = a.filter((x) => x != null && isFinite(x)).sort((x, y) => x - y); if (!b.length) return null; const m = b.length >> 1; return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2; };
const gz = (p) => JSON.parse(zlib.gunzipSync(fs.readFileSync(p)).toString('utf8'));
const rdAny = (base) => fs.existsSync(base + '.gz') ? gz(base + '.gz') : (fs.existsSync(base) ? JSON.parse(fs.readFileSync(base, 'utf8')) : null);

function load(tag, seed) {
  const nm = `${tag}_${seed}-${seed}.json`;
  const dirs = tag === 'off' ? [T44] : [MY].concat(RUNS ? [path.join(RUNS, `${tag}_${seed}`)] : []);
  for (const d of dirs) {
    const j = rdAny(path.join(d, nm)), x = rdAny(path.join(d, nm + '.t1533.json')), o = rdAny(path.join(d, nm + '.t1644.json'));
    if (j && x && o) return { j, x, o, z: rdAny(path.join(d, nm + '.t1685.json')) };
  }
  return null;
}
function mk(r) {
  if (!r) return null;
  const { j, x, o } = r, c = x.cols, ix = (k) => c.indexOf(k), d = x.d, last = d[d.length - 1], at = (day) => d.find((q) => q[0] >= day), s = x.stats || {}, t = o.totals;
  return Object.assign(r, { days: last[0], pop365: (at(365) || [])[1], pop: last[1], emptyEnd: last[ix('empty')], emptyMax: Math.max(...d.map((q) => q[ix('empty')])),
    loot: s.loot, kill: t.kill, dead: j.deadTot, fd: t.fd, nat: t.nat, frm: t.frm, war: t.war, birth: t.bi });
}
const W = 10;
function loop(r) {   // T1644 표 기계 loop() 그대로 + 센 마을-날 목록
  const o = r.o, n = o.v[0].bi.length, out = { vd: 0, vil: {}, kc: [0, 0, 0, 0], frmIn: 0, list: [] };
  o.v.forEach((v, i) => { const pre = [0]; for (let k = 0; k < n; k++) pre.push(pre[k] + v.bi[k]);
    let cnt = 0, frm = 0, bi = 0; const kc = [0, 0, 0, 0];
    for (let k = 0; k < n; k++) { if (!(v.frm[k] > 0)) continue; const lo = Math.max(0, k - W), hi = Math.min(n - 1, k + W);
      if (pre[hi + 1] - pre[lo] > 0) { cnt++; frm += v.frm[k]; bi += v.bi[k]; kc[v.kmin[k] == null ? 3 : v.kmin[k]]++; out.list.push([i, k, lo, hi]); } }
    if (cnt) { out.vil[i] = { cnt, frm, bi, kc, births: sum(v.bi), name: o.names[i] }; out.vd += cnt; out.frmIn += frm; kc.forEach((x, j) => out.kc[j] += x); } });
  return out;
}
const KN = ['자리', '생산', '땔감', '없음'];
const kstr = (kc) => kc.map((x, j) => x ? `${KN[j]} ${x}` : '').filter(Boolean).join(' · ') || '—';

const SEEDS = [1020, 42], R = {};
for (const s of SEEDS) for (const t of ['off', 'door']) R[`${t}_${s}`] = mk(load(t, s));
const G = (t, s) => R[`${t}_${s}`];
const NM = { off: '끔(T1644)', door: '문 켬' };
let md = `# T1685 표 — 끔(T1644 off) ↔ 문 켬(\`T1297_BIRTH_FOOD=1 T1306_BIRTH_GRADE=1\` 둘만 다름) · 730날 · 시드 1020 · 42\n\n`;
md += `표 기계 \`도구/t1685table.js\`(판 출력만 읽음). 끔 = \`계측/T1644_2026-12-05/판/off_*\` · 문 켬 = \`계측/T1685_2026-12-06/판/door_*\`. 죽음 갈래 = T1644 관찰기(t1644obs) 누계 — fd 굶음 · nat 늙음 · frm 식의 죽음(= deadTot − fd − nat) · war 싸움.\n\n`;

// ---------- 1 ----------
md += `## 1. 끝 인구 · 죽음 갈래 · 빈 마을 (T1644 §1 칸)\n\n| 시드 | 판 | 인구 365 | 끝 인구 | 끔 대비 | 굶음 | 늙음 | 식의 죽음 | 싸움 | deadTot | 출생 | 약탈 | 행상 피살 | 빈 마을(끝/최대) | 날 |\n|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|\n`;
for (const s of SEEDS) for (const t of ['off', 'door']) { const a = G(t, s), o = G('off', s); if (!a) { md += `| ${s} | ${NM[t]} | (판 없음) |||||||||||||\n`; continue; }
  md += `| ${s} | ${NM[t]} | ${f0(a.pop365)} | ${f0(a.pop)} | ${t === 'off' ? '—' : pcd(a.pop, o && o.pop)} | ${a.fd} | ${a.nat} | ${a.frm} | ${a.war} | ${a.dead} | ${f0(a.birth)} | ${a.loot} | ${a.kill} | ${a.emptyEnd}/${a.emptyMax} | ${a.days} |\n`; }

// ---------- 2 ----------
const LP = {};
md += `\n## 2. 식의 죽음 고리 — "낳으면서 늙은이를 대신 지우는" 마을-날 (T1644 §3 칸 · 같은 정의)\n\n`;
md += `**정의(T1644 그대로):** 마을 v 의 날 d 는 \`frm[d] > 0\` 이고 \`Σ bi[d−10 … d+10] > 0\` 이면 센다. K 를 누른 것 = 그날 \`kmin\`.\n\n| 시드 | 판 | 마을-날 | 마을 수 | 식의 죽음(전체) | 식의 죽음(센 날) | 출생(전체) | K 를 누른 것(센 날 · 마을-날 수) |\n|---|---|---|---|---|---|---|---|\n`;
for (const s of SEEDS) for (const t of ['off', 'door']) { const a = G(t, s); if (!a) continue; const L = LP[`${t}_${s}`] = loop(a);
  md += `| ${s} | ${NM[t]} | ${L.vd} | ${Object.keys(L.vil).length} | ${a.frm} | ${L.frmIn} | ${a.birth} | ${kstr(L.kc)} |\n`; }
md += `\n### 마을별 위 5곳\n\n| 시드 | 판 | 마을 | 마을-날 | 출생(전체) | 식의 죽음(센 날) | K 를 누른 것(마을-날) |\n|---|---|---|---|---|---|---|\n`;
for (const s of SEEDS) for (const t of ['off', 'door']) { const L = LP[`${t}_${s}`]; if (!L) continue; const top = Object.values(L.vil).sort((a, b) => b.cnt - a.cnt).slice(0, 5);
  if (!top.length) md += `| ${s} | ${NM[t]} | (없음) | 0 | | | |\n`; for (const v of top) md += `| ${s} | ${NM[t]} | ${v.name} | ${v.cnt} | ${v.births} | ${v.frm} | ${kstr(v.kc)} |\n`; }
md += `\n### 같은 마을 끔 ↔ 문 켬 (끔에서 센 마을-날이 있던 마을 전부 · 마을-날)\n\n| 시드 | 마을 | 끔 | 문 켬 | 끔 K 누른 것 | 문 켬 K 누른 것 |\n|---|---|---|---|---|---|\n`;
for (const s of SEEDS) { const A = LP[`off_${s}`], B = LP[`door_${s}`]; if (!A || !B) continue;
  const ids = [...new Set([...Object.keys(A.vil), ...Object.keys(B.vil)])].map(Number).sort((x, y) => ((A.vil[y] || {}).cnt || 0) - ((A.vil[x] || {}).cnt || 0) || ((B.vil[y] || {}).cnt || 0) - ((B.vil[x] || {}).cnt || 0));
  for (const i of ids) { const a = A.vil[i], b = B.vil[i]; md += `| ${s} | ${(a || b).name} | ${a ? a.cnt : 0} | ${b ? b.cnt : 0} | ${a ? kstr(a.kc) : '—'} | ${b ? kstr(b.kc) : '—'} |\n`; } }

// ---------- 3 문 몫 ----------
md += `\n## 3. 그 마을-날의 출생 문 몫 (문 켬 판만)\n\n`;
md += `- **q** = 곳간 ÷ 문턱 곳간(\`totalFoodEquivalent(v)\` ÷ ((\`t1159HomeN\` + 1) × 하루치 × \`t1297NeedDays\`) — \`t1306GradeDP\` 2677 이 dP > 0 인 날 그날 늘림에 곱하는 몫과 같은 식 · 1 로 자르지 않음 · 그날 끝에 잼). q ≥ 1 = 문 활짝 · q < 0.5 = 늘림을 반 넘게 깎음.\n`;
md += `- **r** = 그날 econ 이 실제 곱한 몫(\`_t1306R\`) — dP ≤ 0 인 날 함수가 1 로 둔다. 식의 죽음 날은 빚(\`_dPAccum\`) ≤ −1 인 날이라 r 이 거의 늘 1 → 문 자리는 q 로 본다.\n`;
md += `- "센 날" = §2 의 마을-날(그날 식의 죽음). "창 안 출생 날" = 그 마을-날 앞뒤 열흘 안에서 bi > 0 인 날(고리를 세게 만든 출생).\n\n`;
md += `| 시드 | 무리 | 날 수 | q 가운데 | q < 0.5 몫 | q < 1 몫 | r 가운데 | r < 0.5 몫 | 그날 문 뒤 dP 가운데 | 빚 acc 가운데 |\n|---|---|---|---|---|---|---|---|---|---|\n`;
const DOOR = {};
for (const s of SEEDS) { const a = G('door', s), L = LP[`door_${s}`]; if (!a || !a.z || !L) { md += `| ${s} | (판 없음) |||||||||\n`; continue; }
  const z = a.z, o = a.o, zi = new Map(z.days.map((d, k) => [d, k])), oz = o.days.map((d) => zi.get(d));
  const pick = (pairs) => { const q = [], r = [], dp = [], ac = []; for (const [i, k] of pairs) { const kk = oz[k]; if (kk == null) continue; const v = z.v[i]; q.push(v.q[kk]); r.push(v.r[kk]); dp.push(v.dp[kk]); ac.push(v.acc[kk]); } return { q, r, dp, ac }; };
  const line = (nm, P) => { const n = P.q.filter((x) => x != null).length, rn = P.r.filter((x) => x != null);
    return `| ${s} | ${nm} | ${n} | ${f2(med(P.q))} | ${pc(P.q.filter((x) => x != null && x < 0.5).length, n)} | ${pc(P.q.filter((x) => x != null && x < 1).length, n)} | ${f2(med(P.r))} | ${pc(rn.filter((x) => x < 0.5).length, rn.length)} | ${f2(med(P.dp))} | ${f2(med(P.ac))} |\n`; };
  const dayP = L.list.map(([i, k]) => [i, k]);
  const bset = new Set(); for (const [i, k, lo, hi] of L.list) for (let m = lo; m <= hi; m++) if (o.v[i].bi[m] > 0) bset.add(i + ':' + m);
  const birthP = [...bset].map((x) => x.split(':').map(Number));
  const allP = [], allB = []; o.v.forEach((v, i) => v.bi.forEach((b, k) => { allP.push([i, k]); if (b > 0) allB.push([i, k]); }));
  const PD = pick(dayP), PB = pick(birthP), PA = pick(allP), PAB = pick(allB);
  DOOR[s] = { PD, PB, PA, PAB };
  md += line('센 날(식의 죽음 날)', PD) + line('창 안 출생 날', PB) + line('모든 마을-날(견줌)', PA) + line('모든 출생 날(견줌)', PAB);
}
md += `\n### 센 마을-날을 q 로 가름 (문 켬)\n\n| 시드 | q ≥ 1(문 열림) | 0.5 ≤ q < 1(반쯤) | q < 0.5(거의 닫힘) | q 없음 |\n|---|---|---|---|---|\n`;
for (const s of SEEDS) { const D = DOOR[s]; if (!D) continue; const q = D.PD.q, n = q.length, a = q.filter((x) => x != null && x >= 1).length, b = q.filter((x) => x != null && x >= 0.5 && x < 1).length, c = q.filter((x) => x != null && x < 0.5).length;
  md += `| ${s} | ${a} (${pc(a, n)}) | ${b} (${pc(b, n)}) | ${c} (${pc(c, n)}) | ${n - a - b - c} |\n`; }

// ---------- 4 땔감 ----------
md += `\n## 4. 땔감 칸의 뿌리 — 땔감이 K 를 누른 센 마을-날 (문 켬)\n\n`;
md += `econ \`sim/economy-sim.js\` 6579 ~ 6587: 땔감 K = EMA(0.98)[ woodCapFlow ÷ max(0.085, 땔감 수요 ÷ 사람) ] · woodCapFlow = **① 나무꾼 벌목** min(\`jobCapacity(v).lumberjack\` × 0.9 × 숲 \`land.wood\`, \`land.woodSustain\`) + **② 볏짚** 식량 잠재 × 0.018 + **③ 수입 EMA** \`_woodImportEMA\` + **④ 곳간 목재** \`storage.wood\` ÷ 90. ` +
  `땔감 수요 = 사람 × 0.085 × (1 + 0.6 × 추위) + 제련공 × 0.5(6483). 나무를 태우는 곳 6505(볏짚 → 잔가지·껍질 → 목재 순). 숲 재생 \`land.woodSustain\` 은 이 판들에서 안 선다(null) → ① 은 자리 × 0.9 × 숲 그대로.\n\n`;
md += `칸 나누기: 그날 땔감 K 날 것 = (fk[d] − 0.98·fk[d−1]) ÷ 0.02(관찰기 fk 는 소수 둘째 자리 — 오차 ±0.5 명 안팎) · woodCapFlow = 날 것 × 1인 수요 · ① ③ ④ 는 관찰기 값으로 바로 · ② 볏짚 = 나머지(음수면 0).\n\n`;
md += `| 시드 | 판 | 땔감 누른 센 마을-날 | ① 나무꾼 가운데 | ② 볏짚(나머지) 가운데 | ③ 수입 가운데 | ④ 곳간 목재 ÷ 90 가운데 | ① 몫 | ② 몫 | ③ 몫 | ④ 몫 | 나무꾼 자리 jc · 실제 lj 가운데 | 숲 가운데 |\n|---|---|---|---|---|---|---|---|---|---|---|---|---|\n`;
const split = (z, i, kk, pop) => { const v = z.v[i]; if (kk == null || kk < 1) return null;
  const fk = v.fk[kk], fk0 = v.fk[kk - 1]; if (fk == null || fk0 == null) return null; const raw = (fk - 0.98 * fk0) / 0.02;
  const hn = Math.max(1, pop || 1), need = hn * 0.085 * (1 + 0.6 * (v.cs[kk] || 0)) + (v.sm[kk] || 0) * 0.5, pcN = Math.max(0.085, need / hn), flow = raw * pcN;
  const lj = (v.jc[kk] || 0) * 0.9 * (v.wl[kk] || 0), lj2 = v.wsu[kk] != null ? Math.min(lj, v.wsu[kk]) : lj, st = (v.ws[kk] || 0) / 90, ie = v.wie[kk] || 0, sw = Math.max(0, flow - lj2 - st - ie);
  return { lj: lj2, sw, ie, st, tot: lj2 + sw + ie + st, jc: v.jc[kk], ljn: v.lj[kk], wl: v.wl[kk] }; };
for (const s of SEEDS) { const a = G('door', s), L = LP[`door_${s}`]; if (!a || !a.z || !L) continue; const z = a.z, o = a.o, zi = new Map(z.days.map((d, k) => [d, k]));
  const S = []; for (const [i, k] of L.list) if (o.v[i].kmin[k] === 2) { const x = split(z, i, zi.get(o.days[k]), o.v[i].pop[k]); if (x) S.push(x); }
  const T = sum(S.map((x) => x.tot)) || 1, sh = (f) => pc(sum(S.map((x) => x[f])), T);
  md += `| ${s} | 문 켬 | ${S.length} | ${f1(med(S.map((x) => x.lj)))} | ${f1(med(S.map((x) => x.sw)))} | ${f1(med(S.map((x) => x.ie)))} | ${f1(med(S.map((x) => x.st)))} | ${sh('lj')} | ${sh('sw')} | ${sh('ie')} | ${sh('st')} | ${f1(med(S.map((x) => x.jc)))} · ${f1(med(S.map((x) => x.ljn)))} | ${f2(med(S.map((x) => x.wl)))} |\n`; }

// ---------- 5 농촌4 42 ----------
const V4 = '농촌4';
md += `\n## 5. 시드 42 ${V4} — 곳간 목재 · 들어옴 · 나감 (문 켬 판 · 30날 묶음 · 날마다 값은 \`농촌4_42_날마다.csv\`)\n\n`;
md += `끔 쪽(T1644 off_42 — 센 마을-날 176 · 전부 땔감)은 T1644 원자료에 목재 칸이 없어 같은 줄을 못 댄다(T1644 관찰기 칸 = bi · back · fd · nat · frm · war · pop · slot · prod · fuel · kmin · kill). 끔 쪽은 K 세 칸만 같이 적는다.\n\n`;
{ const a = G('door', 42), b = G('off', 42);
  if (a && a.z) { const z = a.z, o = a.o, i = o.names.indexOf(V4), zi = new Map(z.days.map((d, k) => [d, k])), L = LP['door_42'], Lb = b ? LP['off_42'] : null;
    const cnt = new Set(L.list.filter((x) => x[0] === i).map((x) => x[1])), cntB = Lb ? new Set(Lb.list.filter((x) => x[0] === (b.o.names.indexOf(V4))).map((x) => x[1])) : new Set();
    md += `| 날 | 인구 | 곳간 목재(끝) | 들어옴/날 | 목재 나감/날 | 땔감 충당 fc | 나무꾼 lj / 자리 jc | 숲 | 땔감 K | 자리 K | 생산 K | 센 날(문 켬) | 식의 죽음 | 출생 | q 가운데 | 끔: 땔감 K · 자리 · 생산 · 센 날 |\n|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|\n`;
    const v = o.v[i], zv = z.v[i], ib = b ? b.o.names.indexOf(V4) : -1, bv = ib >= 0 ? b.o.v[ib] : null;
    const csv = ['day,pop,ws,wi,wc,fc,lj,jc,wl,fk,slot,prod,fuel,kmin,bi,frm,fd,q,r,dp,acc,loop'];
    for (let k = 0; k < o.days.length; k++) { const kk = zi.get(o.days[k]); if (kk == null) continue;
      csv.push([o.days[k], v.pop[k], zv.ws[kk], zv.wi[kk], zv.wc[kk], zv.fc[kk], zv.lj[kk], zv.jc[kk], zv.wl[kk], zv.fk[kk], v.slot[k], v.prod[k], v.fuel[k], v.kmin[k], v.bi[k], v.frm[k], v.fd[k], zv.q[kk], zv.r[kk], zv.dp[kk], zv.acc[kk], cnt.has(k) ? 1 : 0].join(',')); }
    fs.writeFileSync(path.join(HERE, '농촌4_42_날마다.csv'), csv.join('\n') + '\n');
    for (let k0 = 0; k0 < o.days.length; k0 += 30) { const k1 = Math.min(o.days.length, k0 + 30), ks = []; for (let k = k0; k < k1; k++) ks.push(k);
      const zz = ks.map((k) => zi.get(o.days[k])).filter((x) => x != null), Z = (f) => zz.map((x) => zv[f][x]);
      const bs = bv ? `${f1(mean(ks.map((k) => bv.fuel[k])))} · ${f1(mean(ks.map((k) => bv.slot[k])))} · ${f1(mean(ks.map((k) => bv.prod[k])))} · ${ks.filter((k) => cntB.has(k)).length}` : '—';
      md += `| ${o.days[k0]}–${o.days[k1 - 1]} | ${v.pop[k1 - 1]} | ${f1(zv.ws[zz[zz.length - 1]])} | ${f2(mean(Z('wi')))} | ${f2(mean(Z('wc')))} | ${f2(mean(Z('fc')))} | ${f1(mean(Z('lj')))} / ${f1(mean(Z('jc')))} | ${f2(mean(Z('wl')))} | ${f1(mean(ks.map((k) => v.fuel[k])))} | ${f1(mean(ks.map((k) => v.slot[k])))} | ${f1(mean(ks.map((k) => v.prod[k])))} | ${ks.filter((k) => cnt.has(k)).length} | ${sum(ks.map((k) => v.frm[k]))} | ${sum(ks.map((k) => v.bi[k]))} | ${f2(med(Z('q')))} | ${bs} |\n`; }
  } else md += `(문 켬 42 판 없음)\n`; }

// ---------- 손잡이 ----------
md += `\n## 6. 판이 읽은 손잡이 값 (관찰기 첫날 줄 · 판 로그 \`[T1685 손잡이]\`)\n\n`;
for (const s of SEEDS) { const a = G('door', s); if (a && a.z) md += `- 문 켬 ${s}: \`${JSON.stringify(a.z.knobs)}\`\n`; }
fs.writeFileSync(path.join(HERE, '표_T1685.md'), md);

// 콘솔 요약
for (const s of SEEDS) { const a = G('off', s), b = G('door', s), A = LP[`off_${s}`], B = LP[`door_${s}`];
  console.log(`${s}: 인구 ${a && a.pop}→${b && b.pop} · 식 ${a && a.frm}→${b && b.frm} · 굶 ${a && a.fd}→${b && b.fd} · 늙 ${a && a.nat}→${b && b.nat} · 싸 ${a && a.war}→${b && b.war} · 고리 ${A && A.vd}→${B && B.vd}(마을 ${A && Object.keys(A.vil).length}→${B && Object.keys(B.vil).length}) · K ${A && kstr(A.kc)} → ${B && kstr(B.kc)} · 빈 ${a && a.emptyEnd}/${a && a.emptyMax}→${b && b.emptyEnd}/${b && b.emptyMax}`);
  const D = DOOR[s]; if (D) console.log(`  문 몫 센 날 q 가운데 ${f2(med(D.PD.q))} · q<0.5 ${pc(D.PD.q.filter((x) => x != null && x < 0.5).length, D.PD.q.length)} · 창 출생 날 q ${f2(med(D.PB.q))} r ${f2(med(D.PB.r))} r<0.5 ${pc(D.PB.r.filter((x) => x != null && x < 0.5).length, D.PB.r.length)}`); }
