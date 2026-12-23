#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh · 표 없으면 안 돈다)
// @bait 2
// === scripts/test-t2319-key-hands.js — 글자쇠 하나는 손 하나만 받는다(정적 · 소스에서 읽음 · 망 0 · 1초) (T2319) ==========
// ★왜 [지시 T2319 · T2312 열린 것 ③]: 클라에 keydown 을 받는 손이 여럿이다(`99-main` 맨손 체인 · `50-i-panel` 단축키 줄 · 소리 칸 · 지도 · 판들의 Esc …).
//   같은 쇠를 두 손이 받으면 한 번 누름에 일이 둘 일어난다 — [K] 는 제작 창이 열리자마자 닫혔고(T2312) · [P] 는 기술 판을 열면 밭이 지어졌다(T2319).
//   표를 손으로 굽지 않는다: `public/index.html` 이 싣는 클라 조각을 다 읽어 `addEventListener('keydown', …)` 마다 손 몸을 잘라내고,
//   그 안의 쇠 견줌(`k === 'p'` · `e.key === 'Escape'` · `e.code === 'KeyY'` …)을 Shift 갈래(`if (e.shiftKey) { … }` · `e.shiftKey && …`)와 함께 모은다.
//   쇠(Shift 여부 + 글자) 하나를 전역 손(window · document) 둘 넘게 받으면 빨강.
//   ⚠입력칸에 직접 건 손(채팅칸 Enter · Esc)은 그 칸에 글자를 치는 동안만 돌고 전역 손은 그때 `isTypingTarget` 로 비키므로 따로 센다.
//   ★[T2339 · 판정 133] Esc 도 한 손이다(`50-i-panel` — 맨 위 판 하나만). T2319 때는 판마다 제 손이 있어 "PM 대기"로 뺐었다 — 이제 다른 쇠와 같이 ② 가 문다.
// 잴 것: ① [전제] 클라 조각 · 전역 손 · 쇠 견줌을 다 읽었다 · ② ★겹친 쇠 0(Esc 도) · ③ [P] · [K] · [Esc] 는 `50-i-panel` 한 손 · ④ 전역 손은 글자 칠 때 비킨다
//   ⑥ `normalizeKey` 로 읽는 손의 글자는 다 `CODE_TO_KEY` 에 있다(한글 입력 상태 — 종전 Q 빠짐)
//   ⑤ 자명 통과 금지(가짜 소스: 겹침 · Shift 와 맨손 · 주석 속 견줌 · 입력칸 손)
// 미끼(파일 안): ㉠ `99-main` 에 옛 `'p'` 밭 짓기 줄을 다시 넣은 소스 → ② 빨강([P] 두 손) · ㉡ 게시판 조각에 옛 Esc 손을 다시 붙인 소스 → ② 빨강([Esc] 두 손).
// 실행: node scripts/test-t2319-key-hands.js
'use strict';
const path = require('path');
const fs = require('fs');
const LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..');
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };

// ── 소스 다루기 ────────────────────────────────────────────────────────────
// 주석을 공백으로(자리 · 줄 수 그대로) → code · 거기서 글자(따옴표 안)까지 공백으로 → skel(괄호 맞추기용)
function blank(src) {
  const code = src.split(''), skel = src.split('');
  let i = 0; const n = src.length; const tplDepth = [];
  const sp = (a, j) => { if (a[j] !== '\n') a[j] = ' '; };
  while (i < n) {
    const c = src[i], d = src[i + 1];
    if (c === '/' && d === '/') { while (i < n && src[i] !== '\n') { sp(code, i); sp(skel, i); i++; } continue; }
    if (c === '/' && d === '*') { const e = src.indexOf('*/', i + 2); const end = e < 0 ? n : e + 2; for (; i < end; i++) { sp(code, i); sp(skel, i); } continue; }
    if (c === '\'' || c === '"') { i++; while (i < n && src[i] !== c && src[i] !== '\n') { if (src[i] === '\\') { sp(skel, i); i++; } sp(skel, i); i++; } i++; continue; }
    if (c === '`') {
      i++;
      while (i < n && src[i] !== '`') {
        if (src[i] === '\\') { sp(skel, i); sp(skel, i + 1); i += 2; continue; }
        if (src[i] === '$' && src[i + 1] === '{') {   // ${ … } 안은 코드 — 짝 괄호까지 그대로 두되 글자는 안 센다(이 클라의 ${} 안에 쇠 견줌 없음)
          let dep = 0; for (; i < n; i++) { if (src[i] === '{') dep++; else if (src[i] === '}') { dep--; if (dep === 0) { sp(skel, i); i++; break; } } sp(skel, i); }
          continue;
        }
        sp(skel, i); i++;
      }
      i++; continue;
    }
    // 정규식 글자(앞이 연산자 · 여는 괄호 · 쉼표일 때) — 안의 괄호 · 따옴표가 skel 을 흐리지 않게
    if (c === '/') {
      let j = i - 1; while (j >= 0 && /\s/.test(src[j])) j--;
      if (j < 0 || /[(,=:!&|?{};[+\-*%<>~^]/.test(src[j])) {
        let k = i + 1, inCls = false;
        while (k < n && src[k] !== '\n') { if (src[k] === '\\') { k += 2; continue; } if (src[k] === '[') inCls = true; else if (src[k] === ']') inCls = false; else if (src[k] === '/' && !inCls) break; k++; }
        if (src[k] === '/') { for (let q = i + 1; q < k; q++) sp(skel, q); i = k + 1; continue; }
      }
    }
    i++;
  }
  return { code: code.join(''), skel: skel.join('') };
}
function matchBrace(skel, open) { let d = 0; for (let i = open; i < skel.length; i++) { if (skel[i] === '{') d++; else if (skel[i] === '}') { d--; if (d === 0) return i; } } return -1; }
const lineOf = (src, pos) => src.slice(0, pos).split('\n').length;

// 한 파일 → 손들 [{ file, line, scope: 'global'|'element', target, body:[a,b], keys:[{mod,key,line}], typingGuard }]
function handsOf(file, src) {
  const { code, skel } = blank(src);
  const out = [];
  const re = /([\w$.\]\[)?'"]+)\s*\.\s*addEventListener\(\s*['"]keydown['"]\s*,\s*/g;
  let m;
  while ((m = re.exec(code))) {
    const target = m[1];
    const after = re.lastIndex;
    let bodyA = -1;
    const rest = code.slice(after, after + 200);
    const named = rest.match(/^([A-Za-z_$][\w$]*)\s*[,)]/);
    if (named) {   // 이름으로 건 손 — 같은 파일의 `const <이름> = (e) => {` · `function <이름>(` 를 찾는다
      const nm = named[1];
      const defs = [new RegExp(`(?:const|let|var)\\s+${nm}\\s*=\\s*(?:\\(\\s*\\w*\\s*\\)|\\w+)\\s*=>\\s*\\{`, 'g'), new RegExp(`function\\s+${nm}\\s*\\([^)]*\\)\\s*\\{`, 'g')];
      let best = -1;
      for (const d of defs) { let x; while ((x = d.exec(code))) { if (x.index < m.index && x.index > best) best = x.index + x[0].length - 1; } }
      bodyA = best;
      if (bodyA < 0) {   // 몸이 식 하나인 손(`const wake = () => sfxWake();`) — 그 줄이 몸이다
        const ex = new RegExp(`(?:const|let|var)\\s+${nm}\\s*=\\s*(?:\\(\\s*\\w*\\s*\\)|\\w+)\\s*=>\\s*[^{\\s][^\\n]*`).exec(code.slice(0, m.index));
        if (ex) { const a = ex.index, b = a + ex[0].length; const body = code.slice(a, b);
          out.push({ file, line: lineOf(src, m.index), target, scope: /^(window|document)$/.test(target) ? 'global' : 'element', body: [a, b], keys: [], typingGuard: /isTypingTarget/.test(body), exprBody: true });
          if (/===/.test(body)) out[out.length - 1].scope = '?';   // 식 몸에 견줌이 있으면 못 읽은 것으로(아래 ① 빨강)
          continue; }
      }
    } else {
      const fm = rest.match(/^(?:\(\s*\w*\s*\)|\w+)\s*=>\s*\{|^function\s*\w*\s*\([^)]*\)\s*\{/);
      if (fm) bodyA = after + fm[0].length - 1;
    }
    if (bodyA < 0) { out.push({ file, line: lineOf(src, m.index), target, scope: '?', body: null, keys: [], typingGuard: false }); continue; }
    const bodyB = matchBrace(skel, bodyA);
    const body = code.slice(bodyA, bodyB + 1);
    // Shift 갈래 구간 — `if (e.shiftKey) {` … 짝 괄호
    const shiftR = [];
    const sre = /if\s*\(\s*e\.shiftKey\s*\)\s*\{/g; let s;
    while ((s = sre.exec(body))) { const a = s.index + s[0].length - 1; shiftR.push([a, matchBrace(skel.slice(bodyA, bodyB + 1), a)]); }
    const keys = [];
    const kre = /(?:\bk|\bkey|normalizeKey\(\s*e\s*\)|e\.key(?:\.toLowerCase\(\))?)\s*===\s*['"]([^'"]+)['"]|e\.code\s*===\s*['"]([^'"]+)['"]/g; let q;
    while ((q = kre.exec(body))) {
      let key = q[1] != null ? q[1] : q[2];
      if (q[2] != null) key = /^Key[A-Z]$/.test(key) ? key.slice(3) : /^Digit\d$/.test(key) ? key.slice(5) : key;
      key = key.toLowerCase();
      if (key === 'shift') continue;   // Shift 자체(달리기 추적)는 쇠가 아니라 갈래다
      const inBlock = shiftR.some(([a, b]) => q.index > a && q.index < b);
      const lineStart = body.lastIndexOf('\n', q.index) + 1;
      const head = body.slice(lineStart, q.index);
      const inCond = /(?<!!)e\.shiftKey\s*&&/.test(head);
      keys.push({ mod: (inBlock || inCond) ? 'Shift+' : '', key, line: lineOf(src, bodyA + q.index) });
    }
    const scope = /^(window|document)$/.test(target) ? 'global' : 'element';
    const typingGuard = /isTypingTarget\(\s*e\s*\)|tagName\s*===\s*['"]INPUT['"]/.test(body);
    out.push({ file, line: lineOf(src, m.index), target, scope, body: [bodyA, bodyB], keys, typingGuard });
  }
  return out;
}
// 손들 → 쇠마다 받는 전역 손
function table(hands) {
  const T = new Map();
  for (const h of hands) {
    if (h.scope !== 'global') continue;
    const seen = new Set();
    for (const k of h.keys) {
      const id = k.mod + k.key; if (seen.has(id)) continue; seen.add(id);
      if (!T.has(id)) T.set(id, []);
      T.get(id).push(`${h.file}:${k.line}`);
    }
  }
  return T;
}
const overlaps = (T) => [...T].filter(([, w]) => w.length >= 2);

// ── 실제 클라 ──────────────────────────────────────────────────────────────
console.log('\n=== 글자쇠 하나 = 손 하나 (T2319 · 정적) ===');
const HTML = fs.readFileSync(path.join(ROOT, 'public', 'index.html'), 'utf8');
const files = [...HTML.matchAll(/<script\s+src="(client\/[^"?]+\.js)/g)].map((x) => x[1]);
const SRC = {}; for (const f of files) SRC[f] = fs.readFileSync(path.join(ROOT, 'public', f), 'utf8');
function analyze(srcMap) { const H = []; for (const [f, s] of Object.entries(srcMap)) H.push(...handsOf(f, s)); return H; }
const H = analyze(SRC);
const G = H.filter((h) => h.scope === 'global');
const T = table(H);
const nKeys = G.reduce((a, h) => a + h.keys.length, 0);
const unread = H.filter((h) => h.scope === '?');
ok(files.length >= 30 && G.length >= 5 && nKeys >= 40 && unread.length === 0,
  '① [전제] 클라 조각 · 전역 keydown 손 · 쇠 견줌을 다 읽었다(몸을 못 찾은 손 0)',
  `조각 ${files.length} · 손 ${H.length}(전역 ${G.length} · 입력칸 ${H.length - G.length}) · 견줌 ${nKeys} · 쇠 ${T.size}${unread.length ? ' · 못 읽음 ' + unread.map((h) => h.file + ':' + h.line).join(' ') : ''}`);
for (const h of G) console.log(`     · ${h.file}:${h.line} ${h.target} — ${[...new Set(h.keys.map((k) => k.mod + k.key))].join(' ') || '(쇠 없음)'}`);
const OV = overlaps(T);
ok(OV.length === 0, '★★② 둘 넘는 전역 손이 받는 쇠 0(Esc 도)', OV.map(([id, w]) => `[${id}] ${w.join(' · ')}`).join(' / ') || `쇠 ${T.size}개 모두 한 손`);
const own = (id) => (T.get(id) || []).map((w) => w.split(':')[0]);
ok(JSON.stringify(own('p')) === '["client/50-i-panel.js"]' && JSON.stringify(own('k')) === '["client/50-i-panel.js"]' && JSON.stringify(own('escape')) === '["client/50-i-panel.js"]',
  '★③ [P] 기술 판 · [K] 제작 창 · [Esc] 맨 위 판 닫기는 `50-i-panel` 한 손만 받는다', `P ${own('p').join(',') || '0'} · K ${own('k').join(',') || '0'} · Esc ${own('escape').join(',') || '0'}`);
const noGuard = G.filter((h) => h.keys.length && !h.typingGuard).map((h) => `${h.file}:${h.line}`);
ok(noGuard.length === 0, '④ 쇠를 받는 전역 손은 글자를 칠 때 비킨다(`isTypingTarget` · 입력칸 검사)', noGuard.join(' ') || `${G.filter((h) => h.keys.length).length} 손 다`);

// ⑥ `normalizeKey` 로 읽는 손의 글자 쇠는 다 `CODE_TO_KEY` 에 자리(e.code)가 있다 — 없으면 한글 입력 상태에서 e.key(자모)로 떨어져 안 듣는다
{
  const VIS = SRC['client/20-r2-visibility.js'] || '';
  const tb = (VIS.match(/const CODE_TO_KEY = \{([\s\S]*?)\};/) || [])[1] || '';
  const mapped = new Set([...tb.matchAll(/Key([A-Z])\s*:/g)].map((x) => x[1].toLowerCase()));
  const need = new Set(); for (const h of G) { const f = SRC[h.file]; if (!f || !/normalizeKey\(\s*e\s*\)/.test(f.slice(h.body[0], h.body[1]))) continue; for (const k of h.keys) if (/^[a-z]$/.test(k.key)) need.add(k.key); }
  const miss = [...need].filter((c) => !mapped.has(c)).sort();
  ok(mapped.size >= 20 && need.size >= 20 && miss.length === 0, '⑥ `normalizeKey` 로 읽는 손의 글자 쇠는 다 `CODE_TO_KEY` 에 자리가 있다(한글 입력 상태)', miss.length ? `빠짐 ${miss.join(' ')}` : `글자 ${need.size} · 표 ${mapped.size}`);
}

// ── ⑤ 자명 통과 금지 — 가짜 소스 ─────────────────────────────────────────
{
  const A = `window.addEventListener('keydown', (e) => { if (isTypingTarget(e)) return; const k = normalizeKey(e);\n if (e.shiftKey) { if (k === 'g') a(); return; }\n if (k === 'p') b(); else if (k === 'z') { const s = '}'; f(s); }\n // if (k === 'q') 주석 속 견줌\n });`;
  const B = `document.addEventListener('keydown', (e) => { if (isTypingTarget(e)) return; const k = normalizeKey(e);\n if (e.shiftKey) { if (k === 'p') c(); return; }\n if (k === 'g') d(); else if (k === 'z') g(); else if (k === 'q') h();\n });`;
  const C = `input.addEventListener('keydown', (e) => { if (e.key === 'Enter') x(); });\nconst key = (e) => { if (isTypingTarget(e)) return; if (e.code === 'KeyP') y(); };\nwindow.addEventListener('keydown', key, true);`;
  const t1 = table(analyze({ a: A, b: B })), t2 = table(analyze({ a: A, c: C }));
  const ov1 = overlaps(t1).map(([id]) => id).sort().join(','), ov2 = overlaps(t2).map(([id]) => id).sort().join(',');
  const ans = `ab=${ov1 || '0'};ac=${ov2 || '0'};enter=${t2.has('enter') ? 'counted' : 'element'}`;
  ok(ans === 'ab=z;ac=p;enter=element',
    '★⑤ 자명 통과 금지 — 맨손끼리 겹침은 물고(z · 글자 속 } 를 넘어) · Shift 와 맨손은 따로 · 주석 속 견줌은 안 셈 · 이름으로 건 손(e.code)도 셈 · 입력칸 손은 뺌', ans);
}

// ── 미끼 ㉠ — 옛 `'p'` 밭 짓기 줄을 `99-main` 에 되살림 ──────────────────────
{
  const MAIN = 'client/99-main.js';
  const anchor = '    // ★[T2319] 여기 있던 `\'p\'` 밭 짓기';
  const B1 = LB.swap(SRC[MAIN], anchor, "    else if (k === 'p') sendPrimary({ type: 'build', buildType: 'farmland', floor: myBuildFloor });\n" + anchor);
  const TB = table(analyze(Object.assign({}, SRC, { [MAIN]: B1.src })));
  const ovB = overlaps(TB).map(([id, w]) => `[${id}] ${w.join(' · ')}`);
  ok(B1.n === 1 && ovB.length === 1 && /^\[p\]/.test(ovB[0]), '미끼 ㉠ 옛 [P] 밭 짓기 줄을 99-main 에 되살림 → ② 빨강([P] 두 손)', `바꾼 자리 ${B1.n} · ${ovB.join(' / ') || '겹침 0'}`);
}

// ── 미끼 ㉡ — 게시판 조각에 옛 Esc 손을 되살림 ──────────────────────────────
{
  const BD = 'client/47-s-board.js', anchor = '  return p;\n}\n\nfunction closeBoardPane() {';
  const B2 = LB.swap(SRC[BD], anchor, "  document.addEventListener('keydown', (e) => { if (isTypingTarget(e)) return; if (e.key === 'Escape' && boardPaneOpen()) closeBoardPane(); });\n" + anchor);
  const ovB = overlaps(table(analyze(Object.assign({}, SRC, { [BD]: B2.src })))).map(([id, w]) => `[${id}] ${w.join(' · ')}`);
  ok(B2.n === 1 && ovB.length === 1 && /^\[escape\]/.test(ovB[0]), '미끼 ㉡ 게시판의 옛 Esc 손을 되살림 → ② 빨강([Esc] 두 손)', `바꾼 자리 ${B2.n} · ${ovB.join(' / ') || '겹침 0'}`);
}

console.log(`\n결과 ${pass}/${fail}`);
process.exit(fail ? 1 : 0);
