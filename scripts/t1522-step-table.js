#!/usr/bin/env node
// === scripts/t1522-step-table.js — T1522 토막 고르기 표(판 자료만 읽는다 · 제품 무변) ===
// 읽는 것: $R/runs/obs-<태그>-1020.json (계측/T1522_2026-11-28/t1522-walk.js) · 태그 real(실제 시계) · s2 · s4 · s8 · s16(판 자 걸음 켬 토막)
// 내는 것: ① 직업별 몸-날 걸음 px · 왕복 · 한 일 ↔ 정본 · 틈 ② 토막별 틈 요약 ③ 마을 넷(물이 먼 농촌 포함) 몸-날 걸음  → $OUTDIR/step-table.txt · step-table.json
// 쓰는 법: R=<판 자료 폴더> OUTDIR=<폴더> node scripts/t1522-step-table.js
'use strict';
const fs = require('fs'), path = require('path');
const R = process.env.R || '/home/user/t1522/step', OUTDIR = process.env.OUTDIR || path.join(__dirname, '..', '계측', 'T1522_2026-11-28');
const TAGS = ['real', 's2', 's4', 's8', 's16'], KO = { real: '정본(실제 시계)', s2: '토막 2', s4: '토막 4', s8: '토막 8', s16: '토막 16' };
const JN = { F: '어부', R: '농부', L: '나무꾼', G: '채집', H: '사냥꾼' };
const rd = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return null; } };
const obs = {}; for (const t of TAGS) obs[t] = rd(path.join(R, 'runs', `obs-${t}-1020.json`));
const mk = {}; for (const t of TAGS) mk[t] = rd(path.join(R, 'runs', `${t}.json`));
const K = ['bodies', 'px', 'jumpPx', 'trips', 'work', 'gran', 'far650'];
// 같이 든 날(모든 판이 가진 날 · 1–5)
const DAYS = (process.env.DAYS || "2,3,4,5").split(",").map(Number);
const dayset = DAYS.filter((d) => TAGS.every((t) => obs[t] && obs[t].days && obs[t].days[d]));
function acc(o, days, vilFilter) {
  const A = {};
  for (const d of days) {
    const rec = o.days[d]; if (!rec) continue;
    if (vilFilter) { const pv = rec.vil || {}; for (const v of vilFilter) for (const J in (pv[v] || {})) { const s = pv[v][J], a = A[J] || (A[J] = {}); for (const k of ['bodies', 'px', 'trips', 'work', 'gran']) a[k] = (a[k] || 0) + (s[k] || 0); } }
    else for (const J in (rec.job || {})) { const s = rec.job[J], a = A[J] || (A[J] = {}); for (const k of K) a[k] = (a[k] || 0) + (s[k] || 0); }
  }
  return A;
}
const per = (a, k) => a && a.bodies ? a[k] / a.bodies : null;
const f = (x, n = 0) => x == null ? '—' : x.toFixed(n);
const pct = (x, r) => (x == null || r == null || r === 0) ? null : 100 * (x - r) / r;
const L = [], J = { days: dayset, jobs: {}, gap: {} };
L.push(`# T1522 토막 고르기 — 시드 1020 · 날 ${dayset.join('·')} · 모든 직업 몸 행위 켬 + T1502_ACT_FIX + T1516_BODY_FIRST · 정본 = 실제 시계(VILLAGE_DAY_MS=1440000 · 가상 시계 끔) · 켬 = T1499_VCLOCK_WALK + T1499_STEP_MIN`);
L.push('');
L.push('판 걸린 초(done.txt): ' + TAGS.map((t) => { const l = (fs.existsSync(path.join(R, 'done.txt')) ? fs.readFileSync(path.join(R, 'done.txt'), 'utf8').split('\n') : []).find((x) => x.startsWith(t + ' ')); return `${t} ${l ? l.split(' ').slice(1).join('/') : '—'}`; }).join(' · '));
const A = {}; for (const t of TAGS) A[t] = obs[t] ? acc(obs[t], dayset) : {};
// ① 직업별
for (const j of ['F', 'R', 'L', 'G', 'H']) {
  L.push(''); L.push(`## ① ${JN[j]} — 몸-날 걸음 px · 곳간 왕복 · 한 일 · 곳간에 든 양(몸-날 하나 평균)`);
  L.push('| 판 | 몸-날 | px(자리옮김 뺌) | 틈 | 왕복 | 틈 | 한 일 | 틈 | 곳간 | 650px 넘게 나간 몸 % |'); L.push('|---|---|---|---|---|---|---|---|---|---|');
  const r = A.real[j];
  for (const t of TAGS) {
    const a = A[t][j]; if (!a) { L.push(`| ${KO[t]} | 0 | — | | | | | | | |`); continue; }
    const px = per(a, 'px'), tr = per(a, 'trips'), wk = per(a, 'work'), gr = per(a, 'gran');
    const g = t === 'real' ? [null, null, null] : [pct(px, per(r, 'px')), pct(tr, per(r, 'trips')), pct(wk, per(r, 'work'))];
    const fm = (x) => x == null ? '' : (x >= 0 ? '+' : '') + x.toFixed(0) + ' %';
    L.push(`| ${KO[t]} | ${a.bodies} | ${f(px)} | ${fm(g[0])} | ${f(tr, 3)} | ${fm(g[1])} | ${f(wk, 2)} | ${fm(g[2])} | ${f(gr, 3)} | ${f(100 * a.far650 / a.bodies)} |`);
    (J.jobs[j] = J.jobs[j] || {})[t] = { bodies: a.bodies, px, trips: tr, work: wk, gran: gr, gap: g };
  }
}
// ② 틈 요약 — 직업마다 틈 = 세 칸(걸음 · 왕복 · 한 일) 절대 틈의 평균(정본 값이 문턱 밑이면 그 칸은 뺀다 — 왕복 < 0.01 · 한 일 < 0.05). 토막 틈 = 직업 틈의 몸-날(정본) 가중 평균 · 정본 몸-날 ≥ 5 인 직업만
L.push(''); L.push('## ② 토막별 틈(절대 · %) — 직업마다 (걸음 · 왕복 · 한 일) 평균, 맨 아래 = 정본 몸-날 가중 평균');
L.push('| 직업 | 정본 몸-날 | ' + TAGS.slice(1).map((t) => KO[t]).join(' | ') + ' |'); L.push('|---|---|' + TAGS.slice(1).map(() => '---').join('|') + '|');
const wsum = {}, wden = {};
for (const j of ['F', 'R', 'L', 'G', 'H']) {
  const r = A.real[j]; if (!r || r.bodies < 5) { L.push(`| ${JN[j]} | ${r ? r.bodies : 0} | ${TAGS.slice(1).map(() => '(정본 몸 5 미만 — 뺌)').join(' | ')} |`); continue; }
  const cells = [];
  for (const t of TAGS.slice(1)) {
    const a = A[t][j]; if (!a || !a.bodies) { cells.push('몸 없음'); continue; }
    const ms = [];
    ms.push(Math.abs(pct(per(a, 'px'), per(r, 'px'))));
    if (per(r, 'trips') >= 0.01) ms.push(Math.abs(pct(per(a, 'trips'), per(r, 'trips'))));
    if (per(r, 'work') >= 0.05) ms.push(Math.abs(pct(per(a, 'work'), per(r, 'work'))));
    const g = ms.reduce((x, y) => x + y, 0) / ms.length;
    cells.push(g.toFixed(0) + ' %(칸 ' + ms.length + ')'); wsum[t] = (wsum[t] || 0) + g * r.bodies; wden[t] = (wden[t] || 0) + r.bodies;
    J.gap[j] = J.gap[j] || {}; J.gap[j][t] = +g.toFixed(1);
  }
  L.push(`| ${JN[j]} | ${r.bodies} | ${cells.join(' | ')} |`);
}
L.push('| **가중 평균** | | ' + TAGS.slice(1).map((t) => { const v = wden[t] ? wsum[t] / wden[t] : null; J.gap.all = J.gap.all || {}; J.gap.all[t] = v == null ? null : +v.toFixed(1); return v == null ? '—' : '**' + v.toFixed(1) + ' %**'; }).join(' | ') + ' |');
let best = null; for (const t of TAGS.slice(1)) { const v = J.gap.all && J.gap.all[t]; if (v != null && (!best || v < best.v)) best = { t, v }; }
J.best = best; L.push(''); L.push(best ? `- 틈이 가장 작은 토막: ${KO[best.t]}(가중 평균 틈 ${best.v} %)` : '- (판 모자람)');
// ③ 마을 넷 — 몸-날 걸음(마을마다 · 직업 합) · 농부 마을 포함
const names = {}; { const m = mk.real && mk.real.byseed && mk.real.byseed[1020]; if (m && m.names) for (const k in m.names) names[k] = m.names[k]; }
const vday = {}; // 마을 → 정본 몸 수
for (const d of dayset) { const pv = (obs.real.days[d] || {}).vil || {}; for (const v in pv) for (const jj in pv[v]) vday[v] = (vday[v] || 0) + pv[v][jj].bodies; }
const farmV = {}; for (const d of dayset) { const pv = (obs.real.days[d] || {}).vil || {}; for (const v in pv) if (pv[v].R) farmV[v] = (farmV[v] || 0) + pv[v].R.bodies; }
const pick = Object.keys(farmV).sort((a, b) => farmV[b] - farmV[a]).slice(0, 4);   // 농부 몸-날이 가장 많은 마을 넷(정본 기준)
J.villages = pick;
L.push(''); L.push('## ③ 마을 넷(정본에서 농부 몸-날이 가장 많은 마을) — 직업 합 몸-날 걸음 px');
L.push('| 마을 | ' + TAGS.map((t) => KO[t]).join(' | ') + ' |'); L.push('|---|' + TAGS.map(() => '---').join('|') + '|');
for (const v of pick) {
  const cells = TAGS.map((t) => { const a = acc(obs[t], dayset, [v]); let b = 0, px = 0; const per2 = []; for (const j in a) { b += a[j].bodies; px += a[j].px; per2.push(`${JN[j]} ${a[j].bodies}:${(a[j].px / a[j].bodies) | 0}`); } return b ? `${(px / b) | 0} px/몸 (${per2.join(' · ')})` : '—'; });
  L.push(`| 마을 ${v}${names[v] ? ' · ' + names[v] : ''} | ${cells.join(' | ')} |`);
}
const txt = L.join('\n'); console.log(txt);
fs.mkdirSync(OUTDIR, { recursive: true });
fs.writeFileSync(path.join(OUTDIR, 'step-table.txt'), txt + '\n'); fs.writeFileSync(path.join(OUTDIR, 'step-table.json'), JSON.stringify(J, null, 1));
