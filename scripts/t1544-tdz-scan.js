#!/usr/bin/env node
// (@regress 없음 — 하네스 `test-t1544-bandit-restore` 가 부르는 정적 자 · 제품 무변)
// === scripts/t1544-tdz-scan.js — 선언보다 먼저 읽는 `const` · `let` · `class`(TDZ) 를 부팅 길에서 훑는다 [T1544 ① · T1498 회부 1] ===========
//
// ★왜: `Bandits.init()`(zone.js 머리 쪽 맨 위 줄)의 복원이 청크 건물 올리기에서 `T1438_DECAY`(파일 아래쪽 `const`)를 그 줄보다 먼저 읽어
//   ReferenceError 를 던졌다 — `try` 가 삼켜 "복원 실패 — 신규 스캔"으로만 보였다. 같은 꼴이 부팅 길에 더 있는지 전수로 본다.
// ★셈(보수 — 닿을 수 있음만 · 실제로 닿는지는 하네스의 부팅 판이 본다):
//   파일 맨 위 실행 줄(함수 선언이 아닌 줄)마다, 그 줄이 부를 수 있는 이 파일의 맨 위 함수를 닫힘으로 모은다(이름으로 가리킨 맨 위 함수의 몸 전부 ·
//   그 안의 화살 · 함수 식 몸도 — 그 줄 안에서 곧바로 불릴 수 있다고 본다). 그 닫힘이 읽는 맨 위 `const` · `let` · `class` 가운데
//   **그 줄보다 뒤에 선언된 것**이 후보다.
//   다른 모듈 문(`X.init({ … })` 처럼 맨 위 줄의 인자로 넘긴 이 파일의 함수)은 그 뒤 모든 맨 위 줄에서 불릴 수 있다고 본다(넘긴 문 — 호스트가 되부름).
// 쓰는 법: node scripts/t1544-tdz-scan.js [파일 …](기본 server/zone.js)  [--json]
'use strict';
const fs = require('fs');
const path = require('path');
const acorn = require('acorn');
const ROOT = path.join(__dirname, '..');

function scan(file) { return scanSource(fs.readFileSync(file, 'utf8')); }
function scanSource(src) {
  const ast = acorn.parse(src.replace(/^#!.*/, ''), { ecmaVersion: 'latest', sourceType: 'script', allowReturnOutsideFunction: true, allowHashBang: true, locations: true });
  const fnDecl = new Map(), lex = new Map();   // 맨 위 함수 · 맨 위 렉시컬(이름 → {line, start})
  for (const st of ast.body) {
    if (st.type === 'FunctionDeclaration' && st.id) fnDecl.set(st.id.name, st);
    else if (st.type === 'VariableDeclaration' && st.kind !== 'var') for (const d of st.declarations) for (const n of names(d.id)) lex.set(n, { line: st.loc.start.line, start: st.start });
    else if (st.type === 'ClassDeclaration' && st.id) lex.set(st.id.name, { line: st.loc.start.line, start: st.start });
  }
  const refsMemo = new Map();
  function refs(node) {   // 노드 안의 식별자 이름(속성 이름 · 선언 이름은 뺀다 — 거친 셈)
    if (refsMemo.has(node)) return refsMemo.get(node);
    const out = new Set();
    (function walk(n, parent, key) {
      if (!n || typeof n.type !== 'string') return;
      if (n.type === 'Identifier') {
        const prop = parent && ((parent.type === 'MemberExpression' && key === 'property' && !parent.computed) || (parent.type === 'Property' && key === 'key' && !parent.computed && !parent.shorthand) || (parent.type === 'MethodDefinition' && key === 'key'));
        if (!prop) out.add(n.name);
        return;
      }
      for (const k of Object.keys(n)) {
        if (k === 'loc' || k === 'start' || k === 'end') continue;
        const v = n[k];
        if (Array.isArray(v)) for (const c of v) walk(c, n, k); else if (v && typeof v.type === 'string') walk(v, n, k);
      }
    })(node, null, null);
    refsMemo.set(node, out);
    return out;
  }
  function closure(seedNames) {   // 이름 → 그 이름이 가리키는 맨 위 함수 몸을 따라 닫힘(경로 기억)
    const via = new Map(), q = [];
    for (const n of seedNames) if (fnDecl.has(n) && !via.has(n)) { via.set(n, null); q.push(n); }
    const read = new Map();   // 읽힌 이름 → 그 이름을 읽은 함수(경로 끝)
    while (q.length) {
      const f = q.shift();
      for (const r of refs(fnDecl.get(f).body)) {
        if (!read.has(r)) read.set(r, f);
        if (fnDecl.has(r) && !via.has(r)) { via.set(r, f); q.push(r); }
      }
    }
    return { via, read };
  }
  const chain = (via, f) => { const c = []; let x = f, k = 0; while (x != null && k++ < 12) { c.unshift(x); x = via.get(x); } return c; };
  const out = [], seenPair = new Set(), passed = new Set();   // 넘긴 문(다른 모듈이 되부를 수 있는 이 파일의 함수)
  for (const st of ast.body) {
    if (st.type === 'FunctionDeclaration') continue;
    const own = refs(st);
    if (/CallExpression/.test(JSON.stringify(st.type)) || st.type === 'ExpressionStatement' || st.type === 'VariableDeclaration') {
      for (const n of own) if (fnDecl.has(n)) passed.add(n);   // 맨 위 줄이 가리킨 함수 — 그 뒤 줄에서 되불릴 수 있다(보수)
    }
    const seeds = new Set([...own, ...passed]);
    const { via, read } = closure(seeds);
    const direct = new Set(own);
    for (const [name, at] of lex) {
      if (at.start <= st.start) continue;   // 이 줄보다 앞(또는 이 줄)에 선언됨
      if (direct.has(name) && !(st.type === 'VariableDeclaration' && st.declarations.some((d) => names(d.id).includes(name)))) {
        const k = name + '@' + st.loc.start.line; if (seenPair.has(name)) continue; seenPair.add(name);
        out.push({ name, declLine: at.line, firstLine: st.loc.start.line, how: 'direct', chain: [] });
        continue;
      }
      if (read.has(name) && !seenPair.has(name)) { seenPair.add(name); out.push({ name, declLine: at.line, firstLine: st.loc.start.line, how: passed.has(chain(via, read.get(name))[0]) && !own.has(chain(via, read.get(name))[0]) ? 'passed' : 'call', chain: chain(via, read.get(name)) }); }
    }
  }
  return out.sort((a, b) => a.firstLine - b.firstLine || a.declLine - b.declLine);
}
function names(id) { if (!id) return []; if (id.type === 'Identifier') return [id.name]; if (id.type === 'ObjectPattern') return id.properties.flatMap((p) => names(p.value || p.argument)); if (id.type === 'ArrayPattern') return id.elements.flatMap((e) => names(e)); if (id.type === 'RestElement') return names(id.argument); if (id.type === 'AssignmentPattern') return names(id.left); return []; }

module.exports = { scan, scanSource };
if (require.main === module) {
  const A = process.argv.slice(2), JSONO = A.includes('--json');
  const files = A.filter((x) => !x.startsWith('--')); if (!files.length) files.push('server/zone.js');
  const all = {};
  for (const f of files) all[f] = scan(path.resolve(ROOT, f));
  if (JSONO) { console.log(JSON.stringify(all)); process.exit(0); }
  for (const [f, rows] of Object.entries(all)) {
    console.log(`\n## ${f} — 후보 ${rows.length}(맨 위 줄이 그 선언보다 먼저 닿을 수 있음 · 보수)`);
    console.log('| 이름 | 선언 줄 | 먼저 닿는 맨 위 줄 | 길 | 사슬 |'); console.log('|---|---|---|---|---|');
    for (const r of rows) console.log(`| \`${r.name}\` | ${r.declLine} | ${r.firstLine} | ${r.how === 'direct' ? '바로' : r.how === 'passed' ? '넘긴 문(되부름)' : '부름'} | ${r.chain.slice(0, 5).join(' → ')}${r.chain.length > 5 ? ' …' : ''} |`);
  }
}
