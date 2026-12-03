#!/usr/bin/env node
// === scripts/t1557-table.js — T1557 표(판 자료만 읽는다 · 제품 무변 · 손으로 셈 0) ===
// 읽는 것: $R/done.txt · $R/runs/<태그>.json(판 지문) · $R/runs/t1557-<팔>-1020.json(관찰기)
// 내는 것: $OUTDIR/table.txt · table.json · autumn-daily-<팔>-1020.tsv(마을 × 가을 100날)
// 쓰는 법: R=<판 자료 폴더> OUTDIR=<표 폴더> node scripts/t1557-table.js
// 가름 = 첫 겨울(275~364날) 굶어 죽음 ≥ 1 인 마을 = 굶는 마을(T1538 과 같은 잣대) · 가을 = 175~274날 100날 · 들머리 = 274날 끝.
'use strict';
const fs = require('fs'), path = require('path');
const R = process.env.R || '/home/user/t1557', OUTDIR = process.env.OUTDIR || path.join(__dirname, '..', '계측', 'T1557_2026-12-02');
const SEED = 1020, ARMS = [['off', '끔'], ['fish', '어부 켠']];
const T1538H = { off: 'c6de036ea65df647', fish: '4bfb7c3b63564475' };
const A0 = 175, A1 = 274, W0 = 275, W1 = 364;
const rd = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return null; } };
const done = new Map();
try { for (const l of fs.readFileSync(path.join(R, 'done.txt'), 'utf8').split('\n')) { const [t, rc, sec] = l.trim().split(/\s+/); if (t) done.set(t, { rc: +rc, sec: +sec }); } } catch (e) {}
const med = (a) => { a = a.filter((v) => v != null && isFinite(v)); if (!a.length) return null; a.sort((x, y) => x - y); const n = a.length; return n % 2 ? a[n >> 1] : (a[n / 2 - 1] + a[n / 2]) / 2; };
const mean = (a) => { a = a.filter((v) => v != null && isFinite(v)); return a.length ? a.reduce((x, y) => x + y, 0) / a.length : null; };
const f0 = (x) => x == null ? '—' : Math.round(x).toLocaleString('en-US'), f1 = (x) => x == null ? '—' : x.toFixed(1), f2 = (x) => x == null ? '—' : x.toFixed(2);
const L = [], J = {};
const RUN = {};
for (const [arm] of ARMS) { const tag = `${arm}-${SEED}`, mk = rd(path.join(R, 'runs', `${tag}.json`)); RUN[arm] = { tag, d: done.get(tag) || null, ob: rd(path.join(R, 'runs', `t1557-${arm}-${SEED}.json`)), hash: mk && mk.byseed && mk.byseed[SEED] ? mk.byseed[SEED].runHash : null, pop: mk && mk.byseed && mk.byseed[SEED] && mk.byseed[SEED].eight ? mk.byseed[SEED].eight.pop : null }; }
L.push('## ① 끔 판 같음(관찰기 · 읽기만)'); L.push('');
L.push('| 판 | 이번 runHash(관찰기 붙임) | T1538 runHash | 같음 | 이번 400날 인구 | rc | 초 | 관찰기 오류 |'); L.push('|---|---|---|---|---|---|---|---|');
for (const [arm] of ARMS) { const r = RUN[arm]; L.push(`| ${r.tag} | ${r.hash ? '`' + r.hash + '`' : '—'} | \`${T1538H[arm]}\` | ${r.hash ? (r.hash === T1538H[arm] ? '○' : '✗') : '—'} | ${f0(r.pop)} | ${r.d ? r.d.rc : '—'} | ${r.d ? r.d.sec : '—'} | ${r.ob ? r.ob.errN : '—'} |`); }
L.push(''); J.hash = Object.fromEntries(ARMS.map(([a]) => [a, { hash: RUN[a].hash, same: RUN[a].hash === T1538H[a] }]));
const sumR = (r, k, a, b) => { let s = 0; for (let d = a; d <= b; d++) s += +r[k][d] || 0; return s; };
const JOBS = [['farmer', '농부', 'pF'], ['fisher', '어부', 'pFish'], ['hunter', '사냥꾼', 'pMeat'], ['forager', '채집', 'pFor']];
function villageOf(ob, id) {
  const r = ob.day[id]; const pop0 = r.pop[A1], fe0 = r.fe[A1], feS = r.fe[A0 - 1], popE = r.pop[W1];
  if (pop0 == null || fe0 == null || feS == null || !pop0) return null;
  const S = (k) => sumR(r, k, A0, A1);
  const body = S('body') + S('bodyB'), bulk = S('bulk'), eat = S('eat'), rot = S('rot'), out = S('trO') + S('cvO'), inn = S('trI') + S('cvI');
  const harv = body + bulk;
  const res = (fe0 - feS) - (harv + inn - eat - out - rot);
  const dead = (r.fd[W1] || 0) - (r.fd[A1] || 0);
  let n100 = 0, s100 = 0; for (let d = A0; d <= A1; d++) { const x = +r.oth[d] || 0; if (x > 99.5 && x < 100.5) { n100++; s100 += x; } }
  const v = { n100, s100, id, name: r.name, pop0, popE, fe0, feS, dead, body, bulk, harv, eat, rot, out, inn, res, nal0: fe0 / pop0 };
  for (const k of ['start', 'harv', 'inn', 'eat', 'out', 'rot', 'res']) v['pp_' + k] = null;
  v.pp = { start: feS / pop0, harv: harv / pop0, inn: inn / pop0, eat: -eat / pop0, out: -out / pop0, rot: -rot / pop0, res: res / pop0 };
  // 일꾼 몫 · 직업별 일꾼 하루당 든 것
  const jd = {}, prod = {}; let popd = 0, n = 0;
  for (let d = A0; d <= A1; d++) { const c = r.cnt[d]; if (!c) continue; n++; popd += r.pop[d] || 0; for (const k in c) jd[k] = (jd[k] || 0) + (c[k] || 0); }
  v.nDays = n; v.share = {}; for (const k in jd) v.share[k] = popd ? jd[k] / popd : 0;
  v.perJob = {}; for (const [j, , pk] of JOBS) { const p = S(pk); prod[pk] = p; v.perJob[j] = jd[j] > 0 ? p / jd[j] : null; }
  v.prod = prod; v.bodyShare = (body + bulk) > 0 ? body / (body + bulk) : null;
  return v;
}
const OUT = {};
for (const [arm, an] of ARMS) {
  const ob = RUN[arm].ob; if (!ob || !ob.day) continue;
  const rows = Object.keys(ob.day).map((id) => villageOf(ob, id)).filter(Boolean);
  const bad = rows.filter((w) => w.dead > 0), ok = rows.filter((w) => w.dead === 0);
  OUT[arm] = { rows, bad, ok };
  // 마을 × 날 파일
  const H = ['마을', '날', '사람', '곳간FE', '먹음', '썩음', '몸_든것', '추상_든것', '장_나감', '대상_나감', '장_들어옴', '대상_들어옴', '식량_농', '식량_어', '식량_사냥', '식량_그밖', '굶음_누계', ...JOBS.map((j) => '일꾼_' + j[0])];
  const T = [H.join('\t')];
  for (const w of rows) { const r = ob.day[w.id]; for (let d = A0; d <= A1; d++) { const c = r.cnt[d] || {}; T.push([r.name, d, r.pop[d], r.fe[d], r.eat[d], r.rot[d], (+r.body[d] || 0) + (+r.bodyB[d] || 0), r.bulk[d], r.trO[d] || 0, r.cvO[d] || 0, r.trI[d] || 0, r.cvI[d] || 0, r.pF[d], r.pFish[d], r.pMeat[d], r.pFor[d], r.fd[d], ...JOBS.map((j) => c[j[0]] == null ? '' : c[j[0]])].map((x) => x == null ? '' : x).join('\t')); } }
  fs.writeFileSync(path.join(OUTDIR, `autumn-daily-${arm}-${SEED}.tsv`), T.join('\n') + '\n');
}
// ---- ② 굶는 마을 · 안 굶는 마을 ------------------------------------------------------------------------------
const TERMS = [['start', '가을 들머리(174날) 곳간'], ['harv', '거둠(추상 + 몸)'], ['inn', '이웃에서 들어옴'], ['eat', '먹음'], ['out', '내다 팖'], ['rot', '썩음'], ['res', '못 잡은 나머지']];
const SHARE = {};
for (const [arm, an] of ARMS) {
  const o = OUT[arm]; if (!o) continue;
  const { rows, bad, ok } = o;
  if (!bad.length || !ok.length) { L.push(`## ② ${an} 판 — 굶는 마을 ${bad.length} · 안 굶는 마을 ${ok.length} — 가를 수 없어 몫 셈 건너뜀(마을별 표만)`); L.push(''); }
  L.push(`## ② ${an} 판 — 가을(${A0}~${A1}날) 곳간 · 굶는 마을 ${bad.length} 대 안 굶는 마을 ${ok.length} (굶음 = 첫 겨울 ${W0}~${W1}날 굶어 죽음 ≥ 1)`); L.push('');
  L.push('사람 한 명 몫 식량등가(FE). 부호 = 274날 끝 곳간에 더한 몫(먹음 · 내다 팖 · 썩음은 음수). 중앙값 줄이 정본 · 평균 줄은 더해서 맞는지 보는 곁증거.'); L.push('');
  L.push('| 몫(사람당) | 안 굶음 중앙값 | 굶음 중앙값 | 차(안 굶음 − 굶음) | 안 굶음 평균 | 굶음 평균 | 차(평균) |'); L.push('|---|---|---|---|---|---|---|');
  if (!bad.length || !ok.length) { const order0 = rows.slice().sort((a, b) => a.nal0 - b.nal0); L.push('| 마을 | 굶 | 사람274 | 들머리 곳간/명 | 거둠/명 | 몸 몫 |'); L.push('|---|---|---|---|---|---|'); for (const w of order0) L.push(`| ${w.name} | ${w.dead} | ${w.pop0} | ${f1(w.nal0)} | ${f1(w.pp.harv)} | ${w.bodyShare == null ? '—' : (100 * w.bodyShare).toFixed(0) + '%'} |`); L.push(''); continue; }
  const gapMed = {}, gapMean = {};
  const mk = (key, f) => { const a = ok.map(f), b = bad.map(f); return { mo: med(a), mb: med(b), ao: mean(a), ab: mean(b) }; };
  const nal = mk('nal0', (w) => w.nal0);
  for (const [k, kn] of TERMS) { const m = mk(k, (w) => w.pp[k]); gapMed[k] = m.mo - m.mb; gapMean[k] = m.ao - m.ab; L.push(`| ${kn} | ${f1(m.mo)} | ${f1(m.mb)} | ${f1(gapMed[k])} | ${f1(m.ao)} | ${f1(m.ab)} | ${f1(gapMean[k])} |`); }
  L.push(`| **274날 끝 곳간(= 위 일곱의 합)** | ${f1(nal.mo)} | ${f1(nal.mb)} | ${f1(nal.mo - nal.mb)} | ${f1(nal.ao)} | ${f1(nal.ab)} | ${f1(nal.ao - nal.ab)} |`); L.push('');
  const sumMed = TERMS.reduce((s, [k]) => s + gapMed[k], 0), sumMean = TERMS.reduce((s, [k]) => s + gapMean[k], 0);
  L.push(`- 곳간 차(중앙값끼리) ${f1(nal.mo - nal.mb)} FE/명 · 일곱 몫의 중앙값 차를 더하면 ${f1(sumMed)}(중앙값은 안 더해져서 어긋남 ${f1((nal.mo - nal.mb) - sumMed)}) · 평균끼리 ${f1(nal.ao - nal.ab)} = 일곱 평균 차의 합 ${f1(sumMean)}.`);
  const four = ['harv', 'eat', 'out', 'rot'];
  const mkShare = (g) => { const t = four.reduce((s, k) => s + g[k], 0); const o2 = {}; for (const k of four) o2[k] = t ? 100 * g[k] / t : null; o2.total = t; return o2; };
  const shM = mkShare(gapMed), shA = mkShare(gapMean);
  SHARE[arm] = { med: shM, mean: shA, gapMed, gapMean, nGap: nal.mo - nal.mb, nBad: bad.length, nOk: ok.length };
  L.push(`- 네 몫(덜 거둠 · 더 먹음 · 내다 팖 · 썩음)만 놓고 합 100 %: 중앙값 기준 거둠 ${f1(shM.harv)} % · 먹음 ${f1(shM.eat)} % · 내다 팖 ${f1(shM.out)} % · 썩음 ${f1(shM.rot)} % (네 몫 합 ${f1(shM.total)} FE/명) · 평균 기준 ${f1(shA.harv)} / ${f1(shA.eat)} / ${f1(shA.out)} / ${f1(shA.rot)} %.`);
  const rest = ['start', 'inn', 'res'].map((k) => `${TERMS.find((t) => t[0] === k)[1]} ${f1(gapMed[k])}`).join(' · ');
  L.push(`- 네 몫 밖(중앙값 차, FE/명): ${rest}. (들머리 곳간 차 = 174날에 이미 벌어져 있던 몫 · 이웃에서 들어옴 · 나머지 = 몸 · 개간 · 건설 · 사람 들고 남 등 잰 길 밖.)`); L.push('');
  // 마을별 표(굶는 마을 먼저 · 들머리 곳간 순)
  L.push(`- 네 몫 밖 '못 잡은 나머지' 가운데 한 마을 · 하루에 **정확히 +100 FE** 로 든 날: 안 굶음 마을 ${ok.reduce((x, w) => x + w.n100, 0)}마을날 · 굶음 마을 ${bad.reduce((x, w) => x + w.n100, 0)}마을날(굶음 마을 하나당 ${f1(mean(bad.map((w) => w.n100)))}일 · 안 굶음 하나당 ${f1(mean(ok.map((w) => w.n100)))}일) — 곳간이 비면 어디선가 100 FE 가 한 번에 든다(길 이름은 못 밝힘 · 잰 조각 밖).`); L.push('');
  L.push(`### ${an} 판 마을별`); L.push('');
  L.push('| 마을 | 굶 | 사람274 | 들머리 곳간/명 | 174날 곳간/명 | 거둠/명 | 몸 몫 | 이웃들어옴/명 | 먹음/명 | 내다 팖/명 | 썩음/명 | 나머지/명 | 농부 몫 | 어부 몫 | 사냥 몫 | 채집 몫 | 나무꾼 몫 |'); L.push('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
  const order = rows.slice().sort((a, b) => (b.dead > 0) - (a.dead > 0) || a.nal0 - b.nal0);
  const sh = (w, k) => w.share[k] == null ? '—' : (100 * w.share[k]).toFixed(0) + '%';
  for (const w of order) L.push(`| ${w.name} | ${w.dead} | ${w.pop0} | ${f1(w.nal0)} | ${f1(w.pp.start)} | ${f1(w.pp.harv)} | ${w.bodyShare == null ? '—' : (100 * w.bodyShare).toFixed(0) + '%'} | ${f1(w.pp.inn)} | ${f1(-w.pp.eat)} | ${f1(-w.pp.out)} | ${f1(-w.pp.rot)} | ${f1(w.pp.res)} | ${sh(w, 'farmer')} | ${sh(w, 'fisher')} | ${sh(w, 'hunter')} | ${sh(w, 'forager')} | ${sh(w, 'lumberjack')} |`);
  L.push('');
  // 일꾼 하루당 든 것
  L.push(`### ${an} 판 — 직업별 일꾼 하루당 든 식량등가(추상 + 몸 · 곳간 입구 앞 생산표 \`dailyProductionBuf\` 를 FE 로 · 일꾼 있는 마을만 중앙값)`); L.push('');
  L.push('| 직업(든 것) | 안 굶음 중앙값 | 굶음 중앙값 | 일꾼 있는 마을 수(안 굶음 / 굶음) |'); L.push('|---|---|---|---|');
  for (const [j, jn] of JOBS) { const a = ok.map((w) => w.perJob[j]).filter((x) => x != null), b = bad.map((w) => w.perJob[j]).filter((x) => x != null); L.push(`| ${jn} | ${f2(med(a))} | ${f2(med(b))} | ${a.length} / ${b.length} |`); }
  L.push(''); L.push('| 몫(전체 사람 가운데) | 안 굶음 중앙값 | 굶음 중앙값 |'); L.push('|---|---|---|');
  for (const k of ['farmer', 'fisher', 'hunter', 'forager', 'lumberjack', 'miner', 'warrior']) { const a = ok.map((w) => w.share[k]), b = bad.map((w) => w.share[k]); L.push(`| ${k} | ${f1(100 * med(a))} % | ${f1(100 * med(b))} % |`); }
  L.push('');
  const ba = ok.map((w) => w.bodyShare), bb = bad.map((w) => w.bodyShare);
  L.push(`- 거둠 가운데 몸이 곳간 입구로 넣은 몫(중앙값): 안 굶음 ${ba.some((x) => x != null) ? f1(100 * med(ba)) + ' %' : '—'} · 굶음 ${bb.some((x) => x != null) ? f1(100 * med(bb)) + ' %' : '—'} · 합계 몸 ${f0(sumR2(rows, 'body'))} FE / 추상 ${f0(sumR2(rows, 'bulk'))} FE.`); L.push('');
}
function sumR2(rows, k) { return rows.reduce((s, w) => s + (w[k] || 0), 0); }
// ---- ③ 두 팔 견줌 ---------------------------------------------------------------------------------------------
if (OUT.off && OUT.fish) {
  L.push('## ③ 어부 켠 팔 vs 끔 팔'); L.push('');
  L.push('| 지표 | 끔 | 어부 켠 |'); L.push('|---|---|---|');
  const row = (n, f) => L.push(`| ${n} | ${f('off')} | ${f('fish')} |`);
  row('굶는 마을 / 전체', (a) => `${OUT[a].bad.length} / ${OUT[a].rows.length}`);
  row('곳간 차 중앙값(FE/명)', (a) => f1(SHARE[a].nGap));
  for (const [k, kn] of [['harv', '덜 거둠'], ['eat', '더 먹음'], ['out', '내다 팖'], ['rot', '썩음']]) row(`${kn} 몫 %(중앙값)`, (a) => f1(SHARE[a].med[k]));
  row('274날 곳간/명 중앙값(안 굶음)', (a) => f1(med(OUT[a].ok.map((w) => w.nal0))));
  row('274날 곳간/명 중앙값(굶음)', (a) => f1(med(OUT[a].bad.map((w) => w.nal0))));
  row('가을 몸 든 FE 합 / 추상 든 FE 합', (a) => `${f0(sumR2(OUT[a].rows, 'body'))} / ${f0(sumR2(OUT[a].rows, 'bulk'))}`);
  row('어부 일꾼 하루당 든 FE(안 굶음 중앙값)', (a) => f2(med(OUT[a].ok.map((w) => w.perJob.fisher))));
  row('어부 일꾼 하루당 든 FE(굶음 중앙값)', (a) => f2(med(OUT[a].bad.map((w) => w.perJob.fisher))));
  const names = (a) => OUT[a].bad.map((w) => w.name).sort().join(' · ');
  L.push(''); L.push(`- 굶는 마을 — 끔: ${names('off') || '—'} / 어부 켠: ${names('fish') || '—'}`); L.push('');
}
J.share = SHARE;
fs.writeFileSync(path.join(OUTDIR, 'table.txt'), L.join('\n') + '\n');
fs.writeFileSync(path.join(OUTDIR, 'table.json'), JSON.stringify({ hash: J.hash, share: SHARE }, null, 1));
console.log(L.length + ' lines');
