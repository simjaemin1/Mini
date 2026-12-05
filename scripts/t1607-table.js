#!/usr/bin/env node
'use strict';
// (@regress 없음 — 러너 밖 · T1607 표 만들기 · 제품 무변 · 읽기만)
// === scripts/t1607-table.js — 두 시계 판(`lib-t1589-probe` p89 · `lib-t1607-probe` p07 폴더)을 나란히 마크다운 표로 ===
//   쓰는 법: node scripts/t1607-table.js <빨리 감은 시계 판 폴더> <운영 시계 판 폴더> [--out <md>]
//   폴더 안에 p89/(summary.json · days.jsonl) · p07/t1607.json 이 있어야 한다.
const fs = require('fs'), path = require('path');
const [FD, OD] = process.argv.slice(2);
if (!FD || !OD) { console.error('쓰는 법: node scripts/t1607-table.js <fast 폴더> <op 폴더> [--out <md>]'); process.exit(2); }
const oi = process.argv.indexOf('--out');
const rd = (d, f) => JSON.parse(fs.readFileSync(path.join(d, f), 'utf8'));
const jl = (d, f) => fs.readFileSync(path.join(d, f), 'utf8').split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch (e) { return null; } }).filter(Boolean);
const C = [['빨리 감은', FD], ['운영', OD]].map(([nm, d]) => ({ nm, S: rd(path.join(d, 'p89'), 'summary.json'), T: rd(path.join(d, 'p07'), 't1607.json'), V: jl(path.join(d, 'p89'), 'days.jsonl').filter((r) => r.t === 'v') }));
const ND = Math.max(...C.flatMap((c) => c.V.map((r) => r.d)));   // 판의 마지막 날(표 이름표)
const f1 = (x, n = 1) => (x == null || !isFinite(x) ? '-' : (+x).toFixed(n));
const pc = (a, b) => (b > 0 ? (100 * a / b).toFixed(1) + ' %' : '-');
const out = [];
const P = (s = '') => out.push(s);
const FUN = ['몸-날', '나섬', '닿음', '봄', '쫓음', '잡음', '넣음'];
function fun(V, d0, d1) { const f = Array(7).fill(0); for (const r of V) if (r.d >= d0 && r.d <= d1) r.fun.forEach((x, i) => { f[i] += x; }); return f; }

P('## 1. 사냥꾼 몸-날 깔때기 (가장 멀리 간 단계 · 두 시계 · 같은 세계 · 시드 1020)');
P('| 시계 · 날 | ' + FUN.join(' | ') + ' |'); P('|---|' + FUN.map(() => '---').join('|') + '|');
const rowsF = [];
for (const c of C) for (const [lab, a, b] of [[`날 1–${ND}`, 1, 99], [`날 2–${ND}`, 2, 99]]) {
  const f = fun(c.V, a, b); rowsF.push([c.nm, lab, f]);
  P(`| ${c.nm} · ${lab} | ${f[0]} | ` + f.slice(1).map((x) => `${x} (${pc(x, f[0])})`).join(' | ') + ' |');
}
P(); P(`단계 건너기(날 2–${ND} · 앞 단계 대비):`); P('| 시계 | 나섬→닿음 | 닿음→봄 | 봄→쫓음 | 쫓음→잡음 | 잡음→넣음 |'); P('|---|---|---|---|---|---|');
for (const c of C) { const f = fun(c.V, 2, 99); P(`| ${c.nm} | ${pc(f[2], f[1])} | ${pc(f[3], f[2])} | ${pc(f[4], f[3])} | ${pc(f[5], f[4])} | ${pc(f[6], f[5])} |`); }
P(); P(`몸-날이 멈춘 단계 까닭(날 1–${ND} · 몸-날 대비):`);
const rs = new Set(); for (const c of C) Object.keys(c.S.reasons).forEach((k) => rs.add(k));
P('| 까닭 | ' + C.map((c) => c.nm).join(' | ') + ' |'); P('|---|' + C.map(() => '---').join('|') + '|');
for (const k of rs) P(`| ${k} | ` + C.map((c) => `${c.S.reasons[k] || 0} (${pc(c.S.reasons[k] || 0, c.S.bodyDays)})`).join(' | ') + ' |');

P(); P('## 2. 쫓기 한 번의 길이 (표적을 쥔 채 이어진 구간 · 게임 분 · 길이 0 은 뺀다)');
function eps(T) { return T.eps.filter((e) => !(e[2] === 'no_target' && e[1] === 0)); }
const q = (a, p) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
P('| 시계 | 구간 수 | 평균(분) | 중앙(분) | 90 %(분) | 최대(분) | 잡은 구간 | 잡은 구간 평균(분) | 안 잡은 구간 평균(분) |'); P('|---|---|---|---|---|---|---|---|---|');
for (const c of C) {
  const E = eps(c.T).filter((e) => e[2] !== 'open_at_end'), L = E.map((e) => e[1]), K = E.filter((e) => e[2] === 'kill'), N = E.filter((e) => e[2] !== 'kill');
  const m = (a) => (a.length ? a.reduce((x, e) => x + e[1], 0) / a.length : null);
  c.E = E;
  P(`| ${c.nm} | ${E.length} | ${f1(m(E))} | ${f1(q(L, 0.5))} | ${f1(q(L, 0.9))} | ${f1(Math.max(...L))} | ${K.length} (${pc(K.length, E.length)}) | ${f1(m(K))} | ${f1(m(N))} |`);
}
P(); P('끝난 까닭(열린 채 끝난 구간 뺌):'); const cs = new Set(); for (const c of C) c.E.forEach((e) => cs.add(e[2]));
P('| 까닭 | ' + C.map((c) => `${c.nm} 수 (몫)`).join(' | ') + ' | ' + C.map((c) => `${c.nm} 평균 분`).join(' | ') + ' |'); P('|---|' + C.map(() => '---').join('|') + '|' + C.map(() => '---').join('|') + '|');
for (const k of cs) P(`| ${k} | ` + C.map((c) => { const a = c.E.filter((e) => e[2] === k); return `${a.length} (${pc(a.length, c.E.length)})`; }).join(' | ') + ' | ' + C.map((c) => { const a = c.E.filter((e) => e[2] === k); return a.length ? f1(a.reduce((x, e) => x + e[1], 0) / a.length) : '-'; }).join(' | ') + ' |');
P(); P('종별(구간 수 · 잡음 · 잡은 몫):'); P('| 시계 | 종 | 구간 | 잡음 | 몫 |'); P('|---|---|---|---|---|');
for (const c of C) { const sp = {}; for (const e of c.E) { const o = sp[e[3]] || (sp[e[3]] = { n: 0, k: 0 }); o.n++; if (e[2] === 'kill') o.k++; } for (const [k, o] of Object.entries(sp)) P(`| ${c.nm} | ${k} | ${o.n} | ${o.k} | ${pc(o.k, o.n)} |`); }
P(); P('판 명부에서 표적이 빠진 일: 잠듦 ' + C.map((c) => `${c.nm} ${c.T.sleeps}(표적 쥔 채 ${c.T.sleepWhileTargeted})`).join(' · ') + ' · 깨움 ' + C.map((c) => `${c.nm} ${c.T.wakes}`).join(' · '));

P(); P('## 3. 시간 쓰임 (사냥꾼 몸-날당 게임 시간 · T1589 12칸)');
const CATS = C[0].S.cats;
P('| 칸 | ' + C.map((c) => c.nm).join(' | ') + ' |'); P('|---|' + C.map(() => '---').join('|') + '|');
CATS.forEach((k, i) => P(`| ${k} | ` + C.map((c) => f1(c.S.timeUseHoursPerBodyDay[i], 2)).join(' | ') + ' |'));
P(`| (시간 덮음) | ` + C.map((c) => f1(c.S.timeCoverageRaw, 2)).join(' | ') + ' |');
P(); P('라벨별(생활층 라벨 · 두뇌가 쥔 구간은 행동별 · 추적 합 대비 몫 × 24 시간):');
const labs = new Set(); for (const c of C) { Object.keys(c.T.lab).forEach((k) => labs.add('생활 · ' + k)); Object.keys(c.T.own).forEach((k) => labs.add('두뇌 · ' + k)); }
P('| 라벨 | ' + C.map((c) => c.nm).join(' | ') + ' |'); P('|---|' + C.map(() => '---').join('|') + '|');
const hrs = (c, k) => { const tot = c.T.tracked + c.T.ownTracked; const v = k.startsWith('생활 · ') ? c.T.lab[k.slice(5)] : c.T.own[k.slice(5)]; return v ? 24 * v / tot : 0; };
const lk = [...labs].sort((a, b) => hrs(C[1], b) + hrs(C[0], b) - hrs(C[1], a) - hrs(C[0], a));
for (const k of lk) { const a = C.map((c) => hrs(c, k)); if (a[0] + a[1] < 0.01) continue; P(`| ${k} | ` + a.map((x) => f1(x, 2)).join(' | ') + ' |'); }
P(`| (잰 몫 ÷ 몸-날 × 1440분) | ` + C.map((c) => f1((c.T.tracked + c.T.ownTracked) / (c.S.bodyDays * 1440), 2)).join(' | ') + ' |');
P(); P('잠(생활 · 취침) 시간/몸-날: ' + C.map((c) => `${c.nm} ${f1(hrs(c, '생활 · 취침'), 2)}`).join(' · ') + ' · 쫓기(두뇌가 쥔 구간 합) 시간/몸-날: ' + C.map((c) => `${c.nm} ${f1(24 * c.T.ownTracked / (c.T.tracked + c.T.ownTracked), 2)}`).join(' · '));

P(); P(`## 4. 맞음 · 요양 · 달아남 성공 (사냥꾼 몸 · ${ND}날 · 죽음 수는 못 잰다)`);
P('| 시계 | 맞은 타수 | 맞은 몸 | 두 번 넘게 맞은 몸 | 요양(판에서 놓여 귀가) | 죽음 | 달아남 성공(요양 − 죽음) |'); P('|---|---|---|---|---|---|---|');
for (const c of C) P(`| ${c.nm} | ${c.T.hits} | ${c.T.hitBodies} | ${c.T.multiHit} | ${c.T.rest} | ${c.T.dead} | ${c.T.rest - c.T.dead} |`);
if (oi >= 0) fs.writeFileSync(process.argv[oi + 1], out.join('\n') + '\n'); else console.log(out.join('\n'));
