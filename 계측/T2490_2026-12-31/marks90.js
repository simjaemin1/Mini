// [T2490] node --expose-internals marks90.js <zone.js> <쓸.json> — 틱 몸통(setInterval 갈래)의 맨 바깥 문장마다 [글자 자리, 줄, 머리 글]을 뽑는다. zone90.js 가 그 자리에 이름표를 끼운다.
'use strict';
const fs = require('fs'), A = require('internal/deps/acorn/acorn/dist/acorn'), W = require('internal/deps/acorn/acorn-walk/dist/walk');
const s = fs.readFileSync(process.argv[2], 'utf8'), P = A.parse(s, { ecmaVersion: 'latest', sourceType: 'script', allowReturnOutsideFunction: true, allowHashBang: true, locations: true });
const at = s.indexOf('const _tickHr0 = process.hrtime();'); let B = null;
W.full(P, (n) => { if (/Function/.test(n.type) && n.body.type === 'BlockStatement' && n.start < at && n.end > at && (!B || n.start > B.start)) B = n; });
const L = B.body.body.filter((n) => n.start > at && n.type !== 'FunctionDeclaration').map((n) => [n.start, n.loc.start.line, s.slice(n.start, n.start + 90).split('\n')[0]]);
fs.writeFileSync(process.argv[3], JSON.stringify(L)); console.log('이름표', L.length, '틱 몸통 줄', B.loc.start.line, '~', B.loc.end.line);
