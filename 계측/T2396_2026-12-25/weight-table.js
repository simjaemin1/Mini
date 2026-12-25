#!/usr/bin/env node
// T2396 — 품목 전부에서 채굴 문 무게(`specialty.itemWeight`)와 짐 줄 무게(`carry` 가 읽는 `weights.kgOfOrDefault`)를 맞댄다. 읽기만.
'use strict';
const path = require('path'), R = path.resolve(__dirname, '..', '..');
// 채굴 문의 옛 표는 이 카드가 지웠으므로 고치기 앞 커밋의 `server/specialty.js` 를 같은 폴더에 잠깐 풀어 읽는다(BASE=<커밋>)
const fs = require('fs'), tmp = path.join(R, 'server', `_t2396_old_${process.pid}.js`);
fs.writeFileSync(tmp, require('child_process').execFileSync('git', ['show', `${process.env.BASE || '2b8012ec'}:server/specialty.js`], { cwd: R, maxBuffer: 1 << 26 }));
let S; try { S = require(tmp); } finally { fs.unlinkSync(tmp); }
const W = require(path.join(R, 'server/weights.js'));
const ids = [...new Set([...W.allIds(), ...Object.keys(S.EXTRA_WEIGHT), ...Object.keys(W.ITEM_ALIAS || {})])].sort();
const rows = ids.map((id) => ({ id, ko: (S.RESOURCES[id] || {}).ko || '', a: S.itemWeight(id), b: W.kgOfOrDefault(id), known: W.kgOf(id) != null })).filter((r) => Math.abs(r.a - r.b) > 1e-9);
console.log(`품목 ${ids.length} · 다른 것 ${rows.length}`);
console.log(['품목', '이름', '채굴문kg', '짐줄kg', '짐표에있나'].join('\t'));
for (const r of rows.sort((x, y) => Math.abs(y.a - y.b) - Math.abs(x.a - x.b))) console.log([r.id, r.ko, r.a, +r.b.toFixed(3), r.known ? 'o' : '기본값'].join('\t'));
