#!/usr/bin/env node
// === scripts/t1522-table.js — T1522 본판 표(판 자료만 읽는다 · 제품 무변) · 손으로 셈 0 ===
// 읽는 것: $R/done.txt("팔-시드 rc 초") · $R/runs/obs-<팔>-<시드>.json(t1472-observe) · $R/runs/funnel-<팔>-<시드>.json(lib-act-funnel) · $R/runs/<팔>-<시드>.json(판 자 --make) · 계측/T1472_2026-11-24/table.json(옛 표)
// 내는 것: ① 팔 평균 인구 끔비(T1472 옆) ② 팔 × 시드 칸 ③ 직업 깔때기 ④ 새 기준선 후보(끔 팔) → $OUTDIR/table.txt · table.json
// 쓰는 법: R=<판 자료 폴더> OUTDIR=<표 폴더> node scripts/t1522-table.js
'use strict';
const fs = require('fs'), path = require('path');
const FL = require('./lib-act-funnel.js');
const R = process.env.R || '/home/user/t1522/main', OUTDIR = process.env.OUTDIR || path.join(__dirname, '..', '계측', 'T1522_2026-11-28');
const ARMS = [['off', '끔', null], ['farm', '농부', 'farmer'], ['fish', '어부', 'fisher'], ['wood', '나무꾼', 'lumberjack'], ['forage', '채집', 'forager'], ['hunt', '사냥꾼', 'hunter'], ['all5', '다섯 다', null]];
const JKO = { farmer: '농부', fisher: '어부', lumberjack: '나무꾼', forager: '채집', hunter: '사냥꾼' };
const SEEDS = [1020, 7, 42];
const rd = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return null; } };
const done = new Map();
try { for (const l of fs.readFileSync(path.join(R, 'done.txt'), 'utf8').split('\n')) { const [t, rc, sec] = l.trim().split(/\s+/); if (t) done.set(t, { rc: +rc, sec: +sec }); } } catch (e) {}
const old = rd(path.join(__dirname, '..', '계측', 'T1472_2026-11-24', 'table.json')) || { arms: {} };
const runs = {};
for (const [arm] of ARMS) for (const s of SEEDS) {
  const tag = `${arm}-${s}`, d = done.get(tag) || null, ob = rd(path.join(R, 'runs', `obs-${tag}.json`)), fu = rd(path.join(R, 'runs', `funnel-${tag}.json`)), mk = rd(path.join(R, 'runs', `${tag}.json`));
  const snaps = (ob && ob.snaps) || [];
  runs[tag] = { arm, seed: s, rc: d ? d.rc : null, sec: d ? d.sec : null, snaps, ob, fu, mk, err: [ob && ob.err, fu && fu.err].filter(Boolean).join(' / ') || null,
    full: !!(d && d.rc === 0 && snaps.some((x) => x.day === 400)),
    runHash: mk && mk.byseed && mk.byseed[s] ? mk.byseed[s].runHash : null, eight: mk && mk.byseed && mk.byseed[s] ? mk.byseed[s].eight : null };
}
const at = (r, d) => r.snaps.find((x) => x.day === d) || null;
const mean = (a) => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
const f0 = (x) => x == null ? '—' : Math.round(x).toLocaleString('en-US');
const f1 = (x) => x == null ? '—' : x.toFixed(1), f3 = (x) => x == null ? '—' : x.toFixed(3);
const pc = (a, b) => b > 0 ? (100 * a / b).toFixed(1) : '—';
const L = [], J = { arms: {}, runs: {}, funnel: {} };
const nFull = Object.values(runs).filter((r) => r.full).length;
L.push(`# T1522 본판 — 판 자 걸음 · 틱 · 몸 먼저를 다 켠 위에서 직업을 하나씩 · 서버 400날 · 가상 시계 · 시드 ${SEEDS.join(' · ')} · 끝까지 돈 판 ${nFull}/${ARMS.length * SEEDS.length}`);
L.push('');
// ② 팔 평균
const offM = mean(SEEDS.map((s) => (at(runs[`off-${s}`], 400) || {}).pop).filter((v) => v != null));
L.push('## ① 팔 평균(세 시드 · 400날 칸) — T1472(옛 판 자)와 나란히');
L.push('');
L.push('| 팔 | 400날 인구 평균 | 끔비(새) | T1472 끔비(옛) | 빈 마을 평균 | 굶어 죽음 평균 | 시드별 끔비(같은 시드 끔 대비) | 하루 초(평균) | 끝까지 |');
L.push('|---|---|---|---|---|---|---|---|---|');
for (const [arm, name] of ARMS) {
  const xs = SEEDS.map((s) => at(runs[`${arm}-${s}`], 400)).filter(Boolean);
  const pm = mean(xs.map((x) => x.pop)), em = mean(xs.map((x) => x.empty)), fm = mean(xs.map((x) => x.fd));
  const per = SEEDS.map((s) => { const x = at(runs[`${arm}-${s}`], 400), o = at(runs[`off-${s}`], 400); return x && o ? x.pop / o.pop : null; });
  const secs = SEEDS.map((s) => runs[`${arm}-${s}`].sec).filter((v) => v != null).map((v) => v / 400);
  const rm = per.filter((v) => v != null); const ratio = rm.length ? mean(rm) : null;   // 시드별 끔비의 평균(같은 시드끼리)
  const ratioPooled = offM && pm != null ? pm / offM : null;
  const oo = old.arms && old.arms[arm] ? old.arms[arm].ratio : null;
  J.arms[arm] = { n: xs.length, pop: pm, ratio, ratioPooled, oldRatio: oo, empty: em, fd: fm, perSeed: per, secPerDay: mean(secs), pops: SEEDS.map((s) => (at(runs[`${arm}-${s}`], 400) || {}).pop ?? null) };
  L.push(`| ${name} | ${f0(pm)} | ${f3(ratioPooled)} | ${arm === 'off' ? '1.000' : f3(oo)} | ${em == null ? '—' : em.toFixed(1)} | ${f0(fm)} | ${per.map(f3).join(' · ')} | ${secs.length ? mean(secs).toFixed(1) : '—'} | ${xs.length}/${SEEDS.length} |`);
}
L.push('');
L.push('- 끔비(새) = 세 시드 인구 평균 ÷ 끔 팔 세 시드 인구 평균(T1472 와 같은 셈). 시드별 칸은 같은 시드 끔 판 대비. 옛 표의 끔 인구 = ' + SEEDS.map((s, i) => '3,345 · 3,582 · 3,884'.split(' · ')[i]).join(' · ') + ' · 새 끔 인구 = ' + J.arms.off.pops.map(f0).join(' · ') + '.');
L.push('- 켤 수 있다 = 끔비 > 0.95 이고 빈 마을 평균 = 끔 팔 빈 마을 평균 이하(0).');
// ② 팔 × 시드
L.push(''); L.push('## ② 팔 × 시드');
L.push('');
L.push('| 팔 | 시드 | 인구 100 | 200 | 300 | 400 | 마을(400) | 빈 마을 | 굶어 죽음 | 그 직업 사람 | rc | 초 | 하루 초 | runHash | 오류 |');
L.push('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
for (const [arm, name, job] of ARMS) for (const s of SEEDS) {
  const r = runs[`${arm}-${s}`], x = at(r, 400) || (r.snaps.length ? r.snaps[r.snaps.length - 1] : null);
  const st = r.rc == null ? '안 끝남' : String(r.rc);
  L.push(`| ${name} | ${s} | ${[100, 200, 300].map((d) => f0((at(r, d) || {}).pop)).join(' | ')} | ${x ? f0(x.pop) + (x.day !== 400 ? `(${x.day}날)` : '') : '—'} | ${x ? x.vills : '—'} | ${x ? x.empty : '—'} | ${x ? x.fd : '—'} | ${x && job ? f0(x.jobs[job]) : (x && arm === 'all5' ? '합 ' + f0(Object.values(x.jobs).reduce((a, b) => a + b, 0)) : '—')} | ${st} | ${r.sec ?? '—'} | ${r.sec != null ? (r.sec / 400).toFixed(1) : '—'} | ${r.runHash || '—'} | ${r.err ? r.err.slice(0, 60) : '없음'} |`);
  J.runs[`${arm}-${s}`] = { rc: r.rc, sec: r.sec, snaps: r.snaps, runHash: r.runHash, eight: r.eight };
}
// ③ 깔때기 — 팔이 켠 직업(끔 팔은 다섯 다) · 세 시드 합
L.push(''); L.push('## ③ 깔때기(몸-날 % — 세 시드 합) · 나섬 → 닿음 → 일함 → 거둠 → 곳간 · 몸-날 = 그날 살아 있는 그 직업 몸 하나');
L.push('');
L.push('| 팔 | 직업 | 몸-날 | 하루 몸 | 틱 받음 | 나섬 | 닿음 | 일함 | 거둠 | 들고 옴 | 곳간 듦 | 가장 새는 단계(앞 대비) | 못 닿은 까닭(틱0 · 일터없음 · 멂 %) | 거둔 양 | 곳간에 든 양 | 일괄 입구(n · 든 양) |');
L.push('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
function pool(arm, job) {
  const P = null; let acc = null, batch = { n: 0, g: 0, fe: 0 }, n = 0;
  for (const s of SEEDS) { const fu = runs[`${arm}-${s}`].fu; if (!fu || !fu.rows || !fu.rows[job]) continue; n++; const r = fu.rows[job]; if (!acc) { acc = JSON.parse(JSON.stringify(r)); } else { for (const k of ['bd', 'tick', 'out', 'reach', 'work', 'harv', 'carry', 'gran', 'harvU', 'granU', 'granFE', 'harvNoReach']) acc[k] += r[k] || 0; for (const k of ['noTick', 'noSite', 'far']) acc.why[k] += r.why[k] || 0; } const b = (fu.batch || {})[job] || (fu.batch || {})[job === 'fisher' ? 'fish' : job]; if (b) { batch.n += b.n; batch.g += b.g; batch.fe += b.fe; } }
  if (acc) acc._n = n; return acc ? { row: acc, batch, n } : null;
}
for (const [arm, name, job] of ARMS) {
  const jobs = job ? [job] : Object.keys(JKO);
  if (arm === 'all5' || arm === 'off' || job) for (const j of jobs) {
    const p = pool(arm, j); if (!p) { L.push(`| ${name} | ${JKO[j]} | (탐침 칸 없음) |`); continue; }
    const r = p.row, F = FL.funnelOf(r), w = F.worst;
    const days = 400 * p.n;
    L.push(`| ${name} | ${JKO[j]} | ${f0(r.bd)} | ${(r.bd / days).toFixed(1)} | ${pc(r.tick, r.bd)} | ${pc(r.out, r.bd)} | ${pc(r.reach, r.bd)} | ${pc(r.work, r.bd)} | ${pc(r.harv, r.bd)} | ${pc(r.carry, r.bd)} | ${pc(r.gran, r.bd)} | ${w ? `${w.ko}(${(w.leak * 100).toFixed(1)} %)` : '—'} | ${pc(r.why.noTick, r.bd)} · ${pc(r.why.noSite, r.bd)} · ${pc(r.why.far, r.bd)} | ${f1(r.harvU)} | ${f1(r.granU)} | ${p.batch.n} · ${f1(p.batch.g)} |`);
    (J.funnel[arm] = J.funnel[arm] || {})[j] = { n: p.n, bd: r.bd, stages: F.stages, worst: w, why: r.why, harvU: r.harvU, granU: r.granU, granFE: r.granFE, batch: p.batch, harvNoReach: r.harvNoReach };
  }
}
L.push('');
L.push('- 끔 팔 줄 = 몸 행위가 꺼진 세계에서 그 직업 몸이 얼마나 서는가(기준). 일괄 입구 = econ 이 몸 다리 밖에서 곳간에 부은 것(몸 아닌 입구).');
// ④ 새 기준선 후보 = 끔 팔
L.push(''); L.push('## ④ 새 기준선 후보 — 걸음 켬의 끈 세계(다섯 다 끔) · 400날');
L.push('');
L.push('| 시드 | 인구(400) | 소멸 | 빈 마을 | 해체 | runHash | 옛 기준선 인구(T1472 끔) |'); L.push('|---|---|---|---|---|---|---|');
const oldOff = [3345, 3582, 3884];
SEEDS.forEach((s, i) => { const r = runs[`off-${s}`], e = r.eight || {}, x = at(r, 400); L.push(`| ${s} | ${x ? f0(x.pop) : '—'} | ${e.dead != null ? e.dead + '/' + e.ever : '—'} | ${x ? x.empty : '—'} | ${r.mk && r.mk.byseed ? r.mk.byseed[s].dissolved : '—'} | ${r.runHash || '—'} | ${f0(oldOff[i])} |`); });
const txt = L.join('\n');
console.log(txt);
fs.mkdirSync(OUTDIR, { recursive: true });
fs.writeFileSync(path.join(OUTDIR, 'table.txt'), txt + '\n'); fs.writeFileSync(path.join(OUTDIR, 'table.json'), JSON.stringify(J, null, 1));
