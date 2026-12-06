// T1690 표 — node tab90.js <판 폴더> <팔> [시드=1020] > tab90-<팔>.md
// 원자료: 관찰기 T1690 칸(t1690-<팔>-<시드>.days.jsonl). 심는 철 = 날 30 ~ 120 · 213 ~ 274(판에 있는 날만).
const fs = require('fs'), zlib = require('zlib');
const dir = process.argv[2], arm = process.argv[3] || 'h', seed = process.argv[4] || '1020';
let f = `${dir}/t1690-${arm}-${seed}.days.jsonl`, raw = fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : zlib.gunzipSync(fs.readFileSync(f + '.gz')).toString('utf8');
const L = raw.trim().split('\n').map(JSON.parse);
const SEASON = (d) => (d >= 30 && d <= 120) || (d >= 213 && d <= 274);
const LAB = ['경작:감', '경작:순찰', '출근', '개간', '휴식', '취침', '파종', '모내기', '김매기', '논매기', '수확', '방제', '물대기', '운반', '저장', '그 밖'];
const pct = (a, b) => b > 0 ? (100 * a / b).toFixed(1) + ' %' : '-';
const fmt = (n) => Math.round(n).toLocaleString('en-US');
const med = (a) => { if (!a.length) return null; const s = a.slice().sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
const out = [];
const days = L.map((l) => l.day), sd = days.filter(SEASON);
out.push(`# T1690 표 — 판 ${dir} · 팔 ${arm} · 날 ${days[0]} ~ ${days[days.length - 1]} · 심는 철 날 ${sd.length}개(${sd[0]} ~ ${sd[sd.length - 1]})`);
// ── 1. 빈 칸-날의 문 ───────────────────────────────────────
const G = { n: 0, win: 0, seed: 0, seedHand: 0, year: 0, pick: 0, off: 0, claim: 0, sown: 0, noBody: 0, nxNoWork: 0, busyClr: 0, busy: 0 };
const vd = []; // 마을-날(심는 철)
for (const l of L) { if (!SEASON(l.day)) continue;
  for (const r of l.vil) { const [vid, cls, idle, sown, clrT, clrF, nxHit, nxNull, bodyF, econF, farm, pop] = r; if (!cls) continue;
    G.n += cls[0]; G.win += cls[1]; G.seed += cls[2]; G.seedHand += cls[3]; G.year += cls[4]; G.pick += cls[5]; G.off += cls[6]; G.claim += cls[7];
    const s = Math.min(sown, cls[5]), left = cls[5] - s; G.sown += s;
    let why;
    if (left > 0) { if (bodyF === 0) { G.noBody += left; why = 'noBody'; } else if (nxNull > 0 && idle && idle[5] > 0) { G.nxNoWork += left; why = 'nx'; } else if (clrT > 0) { G.busyClr += left; why = 'clr'; } else { G.busy += left; why = 'busy'; } }
    vd.push({ day: l.day, vid, cls, idle, sown, clrT, clrF, nxHit, nxNull, bodyF, econF, farm, pop, left, why }); } }
out.push('\n## 1. 심는 철 빈 칸-날이 걸린 문 (그날 아침 마을마다 빈 칸 하나하나를 `_cellTask` → `_t1243Pick` 의 차례로 가름 · 고를 수 있는 칸은 그날 심겼나 · 안 심겼으면 그 마을-날의 몸 사정)');
out.push('| 문 | 칸-날 | 빈 칸-날 몫 |'); out.push('|---|---:|---:|');
const rows = [['ⓐ 심는 달 창 닫힘(그 달 그 자리 청동기 작물 0 — `_t1243Pick` `!L.length`)', G.win], ['ⓑ 씨 없음(곳간 씨 < 칸 하나 몫 — 후보 전부)', G.seed], ['　ⓑ 가운데 몸 손에는 씨가 있음(거둔 몸이 아직 곳간에 안 넣음)', G.seedHand], ['ⓒ 한 해 한 번(앞 수확에서 한 해 안 — T1284 끔 식)', G.year], ['ⓓ 고를 수 있음(일 2)', G.pick], ['　ⓓ 가운데 그날 심김', G.sown], ['　ⓓ 가운데 안 심김 · 마을에 농부 몸 0', G.noBody], ['　ⓓ 가운데 안 심김 · 몸이 "일감 없음"(`_lifeNextFarmCell` null)을 받은 날', G.nxNoWork], ['　ⓓ 가운데 안 심김 · 몸이 "일감 없음"을 한 번도 안 받음(그날 내내 일감) · 그날 개간 고름 있음', G.busyClr], ['　ⓓ 가운데 안 심김 · 몸이 "일감 없음"을 한 번도 안 받음(그날 내내 일감) · 개간 0', G.busy], ['T1243 끔(이 판 0)', G.off]];
for (const [k, v] of rows) out.push(`| ${k} | ${fmt(v)} | ${pct(v, G.n)} |`);
out.push(`| 합(빈 칸-날) | ${fmt(G.n)} | 100 % |`);
out.push(`(맡김 칸 — 다른 몸이 가는 중 — ${fmt(G.claim)} · 위 문과 겹침)`);
// 날마다(10날 묶음)
out.push('\n### 1-1. 10날 묶음');
out.push('| 날 | 마을-날 | 밭 칸(하루 평균 합) | 빈 칸 몫 | 창 닫힘 | 씨 없음 | 한 해 | 고를 수 있음 | 그중 심김 | 몸 0 | 일감 없음 받음 | 다 받음 |'); out.push('|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|');
const byB = {}; for (const x of vd) { const b = Math.floor(x.day / 10) * 10; const o = byB[b] || (byB[b] = { n: 0, farm: 0, e: 0, w: 0, s: 0, y: 0, p: 0, so: 0, nb: 0, nx: 0, bu: 0, nv: 0 }); o.nv++; o.farm += x.farm; o.e += x.cls[0]; o.w += x.cls[1]; o.s += x.cls[2]; o.y += x.cls[4]; o.p += x.cls[5]; o.so += Math.min(x.sown, x.cls[5]); if (x.why === 'noBody') o.nb += x.left; else if (x.why === 'nx') o.nx += x.left; else if (x.why) o.bu += x.left; }
for (const b of Object.keys(byB).map(Number).sort((a, c) => a - c)) { const o = byB[b]; out.push(`| ${b} ~ ${b + 9} | ${o.nv} | ${fmt(o.farm / 10)}/날 | ${pct(o.e, o.farm)} | ${pct(o.w, o.e)} | ${pct(o.s, o.e)} | ${pct(o.y, o.e)} | ${pct(o.p, o.e)} | ${pct(o.so, o.e)} | ${pct(o.nb, o.e)} | ${pct(o.nx, o.e)} | ${pct(o.bu, o.e)} |`); }
// ── 3. 농부 몸-날 ─────────────────────────────────────────────
const pickOf = new Map(); for (const x of vd) pickOf.set(x.day + ':' + x.vid, x);
let bdN = 0, bdPick = 0, bdPickNo = 0, bdNoHit = 0, hitSum = 0, nullSum = 0, fieldMin = 0, clearMin = 0, samp = 0; const labS = new Array(LAB.length).fill(0); const hits = [];
let bdPickNull = 0;
let clrAll = 0, clrAllS = 0, bdAll = 0;
for (const l of L) { for (const b of l.body) { const [pid, vid, hit, nul, clrT, fm, cm, sm, lab] = b; bdAll++; clrAll += cm; if (!SEASON(l.day)) continue; clrAllS += cm;
  if (sm < 600) continue;   // 그날 걸음이 반나절 안 되는 몸(태어남 · 죽음 · 직업 옮김) 뺌
  bdN++; hitSum += hit; nullSum += nul; fieldMin += fm; clearMin += cm; samp += sm; hits.push(hit); for (let i = 0; i < LAB.length; i++) labS[i] += lab[i] || 0;
  if (hit === 0) bdNoHit++;
  const x = pickOf.get(l.day + ':' + vid); if (x && x.cls[5] > 0) { bdPick++; if (hit === 0) bdPickNo++; if (nul > 0) bdPickNull++; } } }
out.push('\n## 3. 농부 몸의 심는 철 하루 (몸-날 ' + fmt(bdN) + ' · 걸음 표본 600분 넘은 날만 · 게임 회계 자)');
out.push(`표본 분/몸-날 ${(samp / bdN).toFixed(0)}(고친 자 — 1,440 근처여야 한다) · 일 분(_t1212Note) 밭 ${(fieldMin / bdN).toFixed(0)}분 · 개간 ${(clearMin / bdN).toFixed(0)}분 · 받은 칸 일감 ${(hitSum / bdN).toFixed(2)}건(가운데 ${med(hits)}) · "일감 없음" 받은 횟수 ${(nullSum / bdN).toFixed(1)}`);
out.push('| 라벨(걸음 표본 · 일 아닌 시간 포함) | 분/몸-날 | 하루 1,440 몫 |'); out.push('|---|---:|---:|');
const li = LAB.map((k, i) => [k, labS[i]]).sort((a, b) => b[1] - a[1]); for (const [k, v] of li) if (v > 0) out.push(`| ${k} | ${(v / bdN).toFixed(0)} | ${pct(v, samp)} |`);
out.push(`\n빈 칸(고를 수 있음)이 있는 마을의 몸-날 ${fmt(bdPick)} 가운데 칸 일감을 하나도 못 받은 몸-날 **${fmt(bdPickNo)} (${pct(bdPickNo, bdPick)})** · "일감 없음"을 한 번이라도 받은 몸-날 ${fmt(bdPickNull)} (${pct(bdPickNull, bdPick)}) · 모든 몸-날 가운데 일감 0 ${pct(bdNoHit, bdN)}`);
// ── 3-1. 고를 수 있는 칸이 남은 마을-날의 몸 ───────────────
{ const bodyBy = new Map(); for (const l of L) for (const b of l.body) { const k = l.day + ':' + b[1]; (bodyBy.get(k) || bodyBy.set(k, []).get(k)).push(b); }
  const A = { busy: { vd: 0, bd: 0, hit: 0, fm: 0, cm: 0, sm: 0, sow: 0, left: 0, pick: 0, lab: new Array(LAB.length).fill(0) }, other: { vd: 0, bd: 0, hit: 0, fm: 0, cm: 0, sm: 0, sow: 0, left: 0, pick: 0, lab: new Array(LAB.length).fill(0) } };
  for (const x of vd) { if (!(x.cls[5] > 0)) continue; const g = (x.left > 0 && x.nxNull === 0) ? A.busy : A.other; g.vd++; g.sow += Math.min(x.sown, x.cls[5]); g.left += x.left; g.pick += x.cls[5];
    for (const b of (bodyBy.get(x.day + ':' + x.vid) || [])) { if (b[7] < 600) continue; g.bd++; g.hit += b[2]; g.fm += b[5]; g.cm += b[6]; g.sm += b[7]; for (let i = 0; i < LAB.length; i++) g.lab[i] += b[8][i] || 0; } }
  out.push('\n### 3-1. 고를 수 있는 빈 칸이 있던 마을-날의 농부 몸 (심는 철)');
  out.push('| 묶음 | 마을-날 | 몸-날 | 고를 수 있는 칸/마을-날 | 심김/마을-날 | 심김/몸-날 | 받은 일감/몸-날 | 밭일 분/몸-날 | 개간 분 | 순찰 분 | 취침 + 휴식 분 |'); out.push('|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|');
  for (const [k, g] of [['칸이 남고 몸이 "일감 없음"을 안 받음', A.busy], ['그 밖(다 심었거나 "일감 없음"을 받음)', A.other]]) { const li = (n) => g.lab[LAB.indexOf(n)] / g.bd; out.push(`| ${k} | ${fmt(g.vd)} | ${fmt(g.bd)} | ${(g.pick / g.vd).toFixed(1)} | ${(g.sow / g.vd).toFixed(1)} | ${(g.sow / g.bd).toFixed(2)} | ${(g.hit / g.bd).toFixed(2)} | ${(g.fm / g.bd).toFixed(0)} | ${(g.cm / g.bd).toFixed(0)} | ${li('경작:순찰').toFixed(0)} | ${(li('취침') + li('휴식')).toFixed(0)} |`); } }
// ── 4. 개간 고름 ───────────────────────────────────────────────
const vdAll = new Map(); for (const l of L) for (const r of l.vil) if (r[1]) vdAll.set(l.day + ':' + r[0], r);
const C = { all: [], half: [] };
for (const l of L) for (const c of l.clr) { const [d, vid, vC, vF, gH, gF] = c; const r = vdAll.get(d + ':' + vid); const em = r && r[10] > 0 ? r[1][0] / r[10] : null; C.all.push(c); if (em != null && em > 0.5) C.half.push(c); }
out.push('\n## 4. 개간을 고른 고름(v_C > v_F)에서 읽은 값');
out.push('| 묶음 | 고름 | v_C 가운데 | v_F 가운데 | v_F = 0 몫 | 손 몫 가운데 | 먹을 것 몫 가운데 | 부르는 칸 가운데 |'); out.push('|---|---:|---:|---:|---:|---:|---:|---:|');
for (const [k, a] of [['전체', C.all], ['빈 칸 > 절반인 마을-날', C.half]]) out.push(`| ${k} | ${fmt(a.length)} | ${med(a.map((c) => c[2]))} | ${med(a.map((c) => c[3]))} | ${pct(a.filter((c) => c[3] === 0).length, a.length)} | ${med(a.map((c) => c[4]))} | ${med(a.map((c) => c[5]))} | ${med(a.map((c) => c[6]))} |`);
out.push(`개간에 쓴 몸 시간(일 분 · 개간 라벨): 판 전체 ${fmt(clrAll)}분 = 몸-날(${fmt(bdAll)}) 당 ${(clrAll / bdAll).toFixed(0)}분 · 심는 철 ${fmt(clrAllS)}분`);
// ── 5. 자 ───────────────────────────────────────────────────────
let o = 0, m = 0, big = 0; for (const l of L) { o += l.tm.old; m += l.tm.mono; big += l.tm.big; }
out.push(`\n## 5. 표본 분 자: 이 관찰기 칸(날마다 걸음) 몸-분 합 ${fmt(m)} · 같은 걸음의 종전 셈 ${fmt(o)} · 하루 넘는 틈 ${fmt(big)}`);
console.log(out.join('\n'));
