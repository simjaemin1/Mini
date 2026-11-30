#!/usr/bin/env node
'use strict';
// (@regress 없음 — 러너 밖 · T1526 판 뒷일 · 제품 코드 무접촉)
// =============================================================================
// scripts/t1526-prof.js — 판 하나의 V8 샘플러 파일(`--cpu-prof` · 존 주 스레드)을 귀의 긴 일(`p-<존>.long.jsonl`)에 붙인다 [T1526]
//   쓰는 법: node scripts/t1526-prof.js <판 자료 폴더>   (t1526-run.sh 가 판 끝에 부른다 — 끝나면 원 샘플러 파일은 지운다)
//   시각 축: 샘플러 `startTime + Σ timeDeltas`(µs) = 귀의 `s`(process.hrtime µs) — 같은 CLOCK_MONOTONIC(이 상자 node 22 에서 맞대 봄).
//   긴 일 하나마다: 그 사이 표본으로 자기 시간 큰 함수 5(self) · 제품 함수(server/ · sim/) 품은 시간 8(incl) · "한 번에 하는 것"(go =
//     품은 시간이 그 일 표본의 절반 이상인 제품 함수 가운데 가장 깊은 것 — 파일 · 줄 · 이름).
//   귀가 못 본 막힘(U): 귀가 감싼 일 사이 틈(`G` 줄 · 33 ms 넘는 틈) 안에서 쉼(`(idle)`) 아닌 표본이 33 ms 넘는 것(마이크로태스크 · 귀가 안 감싼 콜백) — 맨 바깥 제품 함수를 주인으로.
//   출력: <폴더>/longp.jsonl(긴 일 + 샘플러 칸 · U 줄) · <폴더>/prof.json(표본 수 · 덮은 몫)
// =============================================================================
const fs = require('fs'), path = require('path');
const D = process.argv[2];
if (!D) { console.error('쓰는 법: node scripts/t1526-prof.js <판 자료 폴더>'); process.exit(2); }
const readJsonl = (f) => { try { return fs.readFileSync(f, 'utf8').split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch (e) { return null; } }).filter(Boolean); } catch (e) { return []; } };
const ears = fs.readdirSync(D).filter((f) => /^p-.*\.long\.jsonl$/.test(f));
const metaF = fs.readdirSync(D).find((f) => /^p-.*\.meta\.jsonl$/.test(f));
const pid = metaF ? (readJsonl(path.join(D, metaF)).find((m) => m.k === 'start') || {}).pid : null;
const PD = path.join(D, 'prof');
const files = fs.existsSync(PD) ? fs.readdirSync(PD).filter((f) => f.endsWith('.cpuprofile')) : [];
const main = files.find((f) => pid != null && new RegExp(`\\.${pid}\\.0\\.\\d+\\.cpuprofile$`).test(f)) || files.sort((a, b) => fs.statSync(path.join(PD, b)).size - fs.statSync(path.join(PD, a)).size)[0];
if (!main) { console.error('샘플러 파일 없음'); process.exit(1); }
const P = JSON.parse(fs.readFileSync(path.join(PD, main), 'utf8'));
const L = ears.length ? readJsonl(path.join(D, ears[0])).filter((r) => r.k === 'L').sort((a, b) => a.s - b.s) : [];
// 노드 표
const node = new Map();
for (const n of P.nodes) node.set(n.id, { cf: n.callFrame, parent: null, kids: n.children || [] });
for (const [id, n] of node) for (const c of n.kids) { const k = node.get(c); if (k) k.parent = id; }
const isProd = (u) => /[\\/](server|sim)[\\/]/.test(u || '');
const keyOf = (cf) => `${cf.functionName || '(anon)'} ${String(cf.url || '').replace(/^.*[\\/]((server|sim)[\\/])/, '$1').replace(/^file:\/\//, '').split('/').slice(-2).join('/')}:${(cf.lineNumber | 0) + 1}`;
const memo = new Map();   // id → { self, prod: [key…] 바깥 → 안 }
function info(id) {
  let v = memo.get(id); if (v) return v;
  const n = node.get(id), pv = n.parent != null ? info(n.parent) : { prod: [], depth: 0 };
  const cf = n.cf, self = keyOf(cf);
  const prod = isProd(cf.url) ? pv.prod.concat([self]) : pv.prod;
  v = { self, prod, idle: cf.functionName === '(idle)', root: cf.functionName === '(root)', depth: pv.depth + 1 };
  memo.set(id, v); return v;
}
const S = P.samples, TD = P.timeDeltas;
const T = new Float64Array(S.length);
{ let t = P.startTime; for (let i = 0; i < S.length; i++) { t += TD[i] || 0; T[i] = t; } }
const dtOf = (i) => (i + 1 < S.length ? Math.min(T[i + 1] - T[i], 5000) : 1000) / 1000;   // ms
const acc = L.map(() => ({ ms: 0, self: new Map(), incl: new Map(), depth: new Map() }));
let j = 0, matched = 0, busyMs = 0;
for (let i = 0; i < S.length; i++) {
  const t = T[i];
  while (j < L.length && L[j].s + L[j].ms * 1000 < t) j++;
  if (j >= L.length || t < L[j].s) continue;
  const v = info(S[i]); if (v.idle) continue;
  const a = acc[j], dt = dtOf(i);
  a.ms += dt; matched += dt;
  a.self.set(v.self, (a.self.get(v.self) || 0) + dt);
  const seen = new Set();
  v.prod.forEach((k, d) => { if (seen.has(k)) return; seen.add(k); a.incl.set(k, (a.incl.get(k) || 0) + dt); a.depth.set(k, (a.depth.get(k) || 0) + d * dt); });
}
const r1 = (x) => Math.round(x * 10) / 10;
const top = (m, n) => [...m.entries()].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, n).map(([k, ms]) => [k, r1(ms)]);
function goOf(a) {
  if (!a.ms) return null;
  let best = null, bd = -1;
  for (const [k, ms] of a.incl) { if (ms < 0.5 * a.ms) continue; const d = a.depth.get(k) / ms; if (d > bd) { bd = d; best = k; } }
  return best;
}
const out = [];
L.forEach((r, i) => { const a = acc[i]; out.push(Object.assign({}, r, { pms: r1(a.ms), self: top(a.self, 5), incl: top(a.incl, 8), go: goOf(a) })); });
// 귀가 못 본 막힘(U) — 귀가 감싼 일 사이 틈(G 줄) 가운데 쉼 아닌 표본이 33 ms 넘는 것
const G = ears.length ? readJsonl(path.join(D, ears[0])).filter((r) => r.k === 'G').sort((x, y) => x.s - y.s) : [];
let runs = 0, gi = 0;
const ga = G.map(() => ({ ms: 0, self: new Map(), incl: new Map(), depth: new Map(), outer: new Map() }));
for (let i = 0; i < S.length && G.length; i++) {
  const t = T[i];
  while (gi < G.length && G[gi].s + G[gi].ms * 1000 < t) gi++;
  if (gi >= G.length || t < G[gi].s) continue;
  const v = info(S[i]); if (v.idle) continue;
  const a = ga[gi], dt = dtOf(i);
  a.ms += dt; busyMs += dt;
  a.self.set(v.self, (a.self.get(v.self) || 0) + dt);
  const o = v.prod[0] || v.self; a.outer.set(o, (a.outer.get(o) || 0) + dt);
  const seen = new Set();
  v.prod.forEach((kk, d) => { if (seen.has(kk)) return; seen.add(kk); a.incl.set(kk, (a.incl.get(kk) || 0) + dt); a.depth.set(kk, (a.depth.get(kk) || 0) + d * dt); });
}
G.forEach((g, i) => {
  const a = ga[i]; if (a.ms <= 33) return;
  runs++;
  out.push({ k: 'U', s: g.s, ms: r1(a.ms), gap: g.ms, next: g.next, o: 'untracked:' + (top(a.outer, 1)[0] || ['?'])[0], pms: r1(a.ms), self: top(a.self, 5), incl: top(a.incl, 8), go: goOf(a) });
});
out.sort((a, b) => a.s - b.s);
fs.writeFileSync(path.join(D, 'longp.jsonl'), out.map((o) => JSON.stringify(o)).join('\n') + (out.length ? '\n' : ''));
const sum = { file: main, samples: S.length, startUs: P.startTime, endUs: P.endTime, long: L.length, matchedMs: r1(matched), longMs: r1(L.reduce((s, r) => s + r.ms, 0)), untracked: runs, gaps: G.length, gapBusyMs: r1(busyMs), spanMs: r1((P.endTime - P.startTime) / 1000) };
fs.writeFileSync(path.join(D, 'prof.json'), JSON.stringify(sum));
console.log(JSON.stringify(sum));
