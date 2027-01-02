#!/usr/bin/env node
// [T2507] pair.sh 산출 → 거둬진 부탁 · 잃은 표시 표 — node tab07.js <낸 폴더>
'use strict';
const fs = require('fs'), path = require('path'), O = process.argv[2], rd = (n) => { try { return fs.readFileSync(path.join(O, n + '.jsonl'), 'utf8').split('\n').filter(Boolean).map((x) => JSON.parse(x)); } catch (e) { return null; } };
const cl = (L, ks) => L.filter((x) => x.t === 'c' && ks.includes(x.k)).map((x) => `${x.name} ${x.item} ${x.left}일치(${x.open}일 · ${x.why})`).sort(), say = (a) => (a.length ? a.length + ' — ' + a.join(' · ') : '0');
const key = (v) => { const S = new Set(); for (const [id, x] of Object.entries(v)) for (const q of x.q) S.add(id + ':' + q[0] + ':' + q[3]); return S; }, dif = (a, b) => [...a].filter((x) => !b.has(x));
for (const s of ['summer', 'autumn', 'winter']) { console.log('\n## ' + s); const [f, A, C, X, Y] = ['off1', 'A', 'C', 'Boff', 'Bon'].map((n) => rd(s + '-' + n));
  if (f) console.log('저장 세계 첫 자정 끔:', say(cl(f, [1]))); if (A) console.log('저장 세계 첫 자정 켬:', say(cl(A, [1])));
  if (!Y || !C || !X || !A) continue; const a2 = A.find((x) => x.t === 'd' && x.k === 2), c2 = C.find((x) => x.t === 'd' && x.k === 2);
  console.log('끄기 전까지 두 판이 같나(마감 2):', JSON.stringify(a2.v) === JSON.stringify(c2.v));
  for (const k of [1, 2]) { console.log(`다시 뜬 뒤 자정 ${k}: 안 끔`, say(cl(A, [k + 2])), '\n   끔', say(cl(X, [k])), '\n   켬', say(cl(Y, [k])));
    const g = (L, n) => key(L.find((x) => x.t === 'd' && x.k === n).v), z = g(A, k + 2); for (const [n, L] of [['끔', X], ['켬', Y]]) console.log(`   걸린 부탁 ${n}: 안 끈 판에만 ${dif(z, g(L, k)).join(' ') || 0} · 이 판에만 ${dif(g(L, k), z).join(' ') || 0}`); }
  for (const [n, L] of [['끔', X], ['켬', Y]]) { const p = L.find((x) => x.t === 'p'), N = { s: [0, 0, 0], g: [0, 0, 0], u: [0, 0, 0], d: [0, 0, 0] }, ls = []; for (const id in c2.v) for (const r of new Set([...Object.keys(c2.v[id].f), ...Object.keys((p.v[id] || { f: {} }).f)])) for (const t in N) { const was = (c2.v[id].f[r] || '').includes(t), now = ((p.v[id] || { f: {} }).f[r] || '').includes(t); if (was) N[t][0]++; if (was && !now) { N[t][1]++; if (t === 's') ls.push(id + ':' + r); } if (!was && now) N[t][2]++; }
    console.log(`표시 ${n}(있던 것 · 잃은 것 · 새로 생긴 것): 모자람 ${N.s.join(' · ')} ${ls.join(' ')} | 남아돎 ${N.g.join(' · ')} | 값 오름 ${N.u.join(' · ')} | 값 내림 ${N.d.join(' · ')}`); } }
