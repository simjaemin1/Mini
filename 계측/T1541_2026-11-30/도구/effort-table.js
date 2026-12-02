'use strict';
// (@regress 없음 — 러너 밖 · T1541 캐러밴이 걸은 품 맞대기 · 판 자료만 읽는다)
// node 계측/T1541_2026-11-30/도구/effort-table.js <끔 판 폴더> <켬 판 폴더>
//   다리 줄(ap.legs.jsonl — [날, 쌍, 가는1·오는2, 판 날, 그 순간 캐시 길 품, (진단) 새 길 품, 캐러밴 id]) — 같은 캐러밴 · 같은 다리를 두 팔에서 맞대 품 합의 끔비
const fs = require('fs'), path = require('path');
const rd = (D) => fs.readFileSync(path.join(D, 'ap.legs.jsonl'), 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l));
const [Doff, Don] = process.argv.slice(2);
const A = rd(Doff), B = rd(Don);
const k = (L) => (L[6] != null ? L[6] + ':' + L[2] : null);
const mA = new Map(), mB = new Map();
for (const L of A) { const x = k(L); if (x && !mA.has(x)) mA.set(x, L); }
for (const L of B) { const x = k(L); if (x && !mB.has(x)) mB.set(x, L); }
let n = 0, sA = 0, sB = 0, sameKey = 0, better = 0, worse = 0, eq = 0;
for (const [x, a] of mA) { const b = mB.get(x); if (!b) continue; if (a[1] !== b[1]) continue; n++; sameKey++; sA += a[4]; sB += b[4]; if (b[4] < a[4]) better++; else if (b[4] > a[4]) worse++; else eq++; }
const tot = (L) => L.reduce((s, x) => s + x[4], 0);
console.log(`다리 끔 ${A.length} · 켬 ${B.length} · 같은 캐러밴 같은 다리 ${n} · 품 합 끔 ${sA} ↔ 켬 ${sB} = 끔비 ${(sB / sA).toFixed(4)} · 켬이 쌈 ${better} · 비쌈 ${worse} · 같음 ${eq} · (전체 합 끔 ${tot(A)} · 켬 ${tot(B)} = ${(tot(B) / tot(A)).toFixed(4)})`);
const dA = A.filter((L) => L[5] != null), dB = B.filter((L) => L[5] != null);
const loss = (L) => L.reduce((s, x) => s + Math.max(0, x[4] - x[5]), 0), fr = (L) => L.reduce((s, x) => s + x[5], 0);
if (dA.length || dB.length) console.log(`(진단) 새 길과 맞댄 손해 끔 ${loss(dA)}/${fr(dA)} = ${(loss(dA) / Math.max(1, fr(dA)) * 100).toFixed(3)}% · 켬 ${loss(dB)}/${fr(dB)} = ${(loss(dB) / Math.max(1, fr(dB)) * 100).toFixed(3)}% · 낡은 다리 끔 ${dA.filter((x) => x[4] > x[5]).length}/${dA.length} · 켬 ${dB.filter((x) => x[4] > x[5]).length}/${dB.length}`);
