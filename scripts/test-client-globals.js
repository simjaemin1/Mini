// @regress
// === scripts/test-client-globals.js — 클라 최상위 이름 충돌 감사 ==============
//
// `public/client.js` 가 조각들로 갈리면서 **모든 조각이 같은 전역 스코프를 공유**하게 됐다.
// 그 전엔 IIFE 클로저가 이름을 가둬 줬다. 이제는 안 가둬 준다 —
//   · 두 파일이 같은 `let/const` 를 선언하면 **SyntaxError**(페이지가 통째로 안 뜬다)
//   · 두 파일이 같은 `function` 을 선언하면 **조용한 덮어쓰기**(이쪽이 훨씬 위험하다)
//   · 브라우저 전역(`open`·`name`·`status`·`length`·`top`…)과 겹쳐도 같은 일이 난다
// ⇒ 이 하네스가 그 셋을 막는다. 분할의 안전벨트다.
//
// ★브라우저 전역 목록은 **추측하지 않는다** — 실제 Chromium 에서 뜬 것을 쓴다
//   (`scripts/browser-globals.json` · 갱신: `node scripts/dump-browser-globals.js`).
'use strict';
const fs = require('fs');
const path = require('path');
const acorn = require('acorn');

const ROOT = path.resolve(__dirname, '..');
const PUB = path.join(ROOT, 'public');
let pass = 0, fail = 0;
const ok = (c, m, d) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (d !== undefined && d !== '' ? `  ${d}` : '')); };

// ── 공용: 파일 하나의 **최상위** 선언 이름 ───────────────────────────────────
function pat(p, out) {
  if (!p) return;
  if (p.type === 'Identifier') out.push(p.name);
  else if (p.type === 'ObjectPattern') for (const q of p.properties) pat(q.value || q.argument, out);
  else if (p.type === 'ArrayPattern') for (const q of p.elements) pat(q, out);
  else if (p.type === 'AssignmentPattern') pat(p.left, out);
  else if (p.type === 'RestElement') pat(p.argument, out);
}
function topDecls(code) {
  const ast = acorn.parse(code, { ecmaVersion: 2022, sourceType: 'script' });
  const fns = [], lex = [], vars = [];
  for (const st of ast.body) {
    if (st.type === 'FunctionDeclaration' && st.id) fns.push(st.id.name);
    else if (st.type === 'ClassDeclaration' && st.id) lex.push(st.id.name);
    else if (st.type === 'VariableDeclaration') { const b = st.kind === 'var' ? vars : lex; for (const d of st.declarations) pat(d.id, b); }
  }
  return { fns, lex, vars, all: [...fns, ...lex, ...vars] };
}
// index.html 등록 순서의 classic 스크립트 전부(조각 포함)
function registeredScripts(html) {
  return [...html.matchAll(/<script[^>]*\ssrc="([^"]+)"[^>]*>/g)].map((m) => m[1].split('?')[0]);
}

// ── 실검사 ───────────────────────────────────────────────────────────────────
function audit(htmlPath, pubDir) {
  const html = fs.readFileSync(htmlPath, 'utf8');
  const files = registeredScripts(html).filter((f) => fs.existsSync(path.join(pubDir, f)));
  const owner = new Map();          // 이름 → [파일…]
  const perFile = new Map();
  const execOutsideMain = [];
  for (const f of files) {
    const code = fs.readFileSync(path.join(pubDir, f), 'utf8');
    const d = topDecls(code);
    perFile.set(f, d);
    for (const n of d.all) { if (!owner.has(n)) owner.set(n, []); owner.get(n).push(f); }
    // ⓒ 최상위 실행문이 99-main 밖에 **새로** 생기는지(규약 위반 조기 발견)
    if (/client\//.test(f) && !/99-main/.test(f)) {
      const ast = acorn.parse(code, { ecmaVersion: 2022, sourceType: 'script', locations: true });
      for (const st of ast.body) if (st.type === 'ExpressionStatement') execOutsideMain.push(`${f}:${st.loc.start.line}`);
    }
  }
  const dupes = [...owner.entries()].filter(([, v]) => v.length > 1);
  return { files, perFile, dupes, execOutsideMain, owner };
}

console.log('\n=== 클라 최상위 이름 충돌 감사 ===');
const R = audit(path.join(PUB, 'index.html'), PUB);
const names = [...R.owner.keys()];

console.log('\n⓪ 검사 상황 — 무엇을 재고 있나');
ok(R.files.length >= 10, `index.html 이 등록한 classic 스크립트 ${R.files.length}개를 전부 읽었다`, R.files.join(' '));
ok(names.length > 500, `최상위 선언 이름 ${names.length}개 — 실제 분할본이다(빈 검사가 아니다)`);

console.log('\n① 같은 이름을 두 파일이 선언하지 않는다');
ok(R.dupes.length === 0, `중복 선언 ${R.dupes.length}건`,
   R.dupes.slice(0, 5).map(([n, v]) => `${n}(${v.join(',')})`).join(' · '));

console.log('\n② 브라우저 전역과 겹치지 않는다');
const bgFile = path.join(__dirname, 'browser-globals.json');
ok(fs.existsSync(bgFile), '실측 전역 목록이 있다 (없으면 node scripts/dump-browser-globals.js)');
const BG = JSON.parse(fs.readFileSync(bgFile, 'utf8'));
ok(Array.isArray(BG.names) && BG.names.length > 500, `전역 ${BG.names.length}개 — 실제 Chromium 에서 뜬 것`, BG.userAgent || '');
const bgSet = new Set(BG.names);
const hit = names.filter((n) => bgSet.has(n));
ok(hit.length === 0, `브라우저 전역과 교집합 ${hit.length}건`, hit.slice(0, 8).join(' '));

console.log('\n③ 최상위 실행문이 99-main.js 밖에 **새로** 생기지 않았다');
// ★분할 시점에 제자리에 남은 실행문 115개는 정상이다(뒤 참조가 없어 옮길 이유가 없었다).
//   규약은 "새 최상위 실행문은 99-main.js 에만"이므로, 검사는 **증가분**을 본다.
//   조각을 의도적으로 재구성하면 이 표를 같이 갱신하라(그 자체가 리뷰 지점이다).
// ★[T150 2026-09-07] `11-r1-mountain.js` 41 → **43**. 시험 손잡이 둘이 늘었다:
//   `window.__mt3SetRound(r)`(3D 둥글기 축 · 기본 0) · `window.__mt3Round()`(읽기).
//   바로 위 열두 `__mt3*` 손잡이와 **같은 자리·같은 문법**이고, 그 열둘이 이미 41 안에 들어 있다.
//   ⇒ 표를 늘리는 것이 이 검사의 쓰임이다(주석이 요구하는 '같이 갱신하라' — 그 자체가 리뷰 지점).
// ★[T235 2026-09-13] `30-n-net.js` 13 → **14**. `window.__centralCall(door, extra)` 하나가 늘었다:
//   클라가 central 을 직접 부르던 다섯 문을 **존 경유**로 옮기면서 생긴 **유일한** 새 전역이고,
//   위 `__sendPrimary`·`__sendPrimaryAt` 과 **같은 자리·같은 문법**이다(그 둘이 이미 13 안에 있다).
//   ⇒ 표를 늘리는 것이 이 검사의 쓰임이다(위 주석의 '같이 갱신하라' — 그 자체가 리뷰 지점).
// ★[T486 2026-09-28] `00-const.js` 15 → **16**. 시험 손잡이 하나가 늘었다: `window.__frameCapture(sec)`(렉 해부 — 프레임 캡처 60초).
//   바로 위 `__connState`·`__netStalled` 와 **같은 자리·같은 문법**이고 그 둘이 이미 15 안에 들어 있다(같이 갱신하라 — 리뷰 지점).
// ★[T585 2026-10-03] `00-const.js` 16 → **17**. 시험 손잡이 하나가 늘었다: `window.__streamDbg()`(개울 래스터 상태 — e2e-streams 가 읽는다).
//   위 `__frameCapture` 와 **같은 자리·같은 문법**이다(같이 갱신하라 — 리뷰 지점).
// ★[PM 10-14 · T728 ④] `30-n-net.js` 14 → **15**. 밖의 실행문 하나가 늘었다: 시험 손잡이 `window.__t728Clock()`(클라 시계 차 · 다음 날짜 — T728 하네스가 읽는다).
//   위 `__centralCall` 과 **같은 자리·같은 문법**이다(같이 갱신하라 — 리뷰 지점 · 10-14 아침 착지 때 PM 이 놓쳤다).
const BASELINE = {
  'client/00-const.js': 17, 'client/11-r1-mountain.js': 43, 'client/20-r2-visibility.js': 5,
  'client/30-n-net.js': 15, 'client/40-r2-sprites.js': 2,
  // ★★[T53 2026-09-02] `41-h-char.js`(18) 를 2차 분할했다. **실행문이 늘지 않았다 — 나뉘었다.**
  //   17 은 조각 ①(진단 훅), 1 은 조각 ④(`setInterval(updateHud,100)`). 합은 그대로 18.
  //   그래서 표를 옮겨 적었다(위 주석이 요구하는 "같이 갱신하라"). 진짜 불변식은 **총계**이고,
  //   바로 아래 두 번째 assert 가 그걸 본다 — 표를 늘려도 총계가 늘면 거기서 잡힌다.
  // ★[T155 2026-09-07] `41-h-bubble.js` 17 → **18**. 시험 손잡이 하나가 늘었다:
  //   `window.__setCharMocap2(v)` — 모션 둘째 판(CMU 모캡 클립 셋) 대조용 토글.
  //   바로 위의 `__setCharSprite` 와 **같은 자리·같은 문법**이고 그것이 이미 17 안에 들어 있다.
  //   서버 env 정본은 아직 없다(T155 는 서버 무접촉) — 켜기는 재민 눈 판정 뒤 카드 몫.
  'client/41-h-bubble.js': 18, 'client/44-h-hud.js': 1,
  // ★★[T82 ⓪ 2026-09-03] `50-i-panel` 12 → **11**. `boot()` 호출 한 줄을 **`99-main.js` 로 옮겼다**
  //   (T0-b: 최상위 실행문은 그 파일 하나). 그러니 "밖의 실행문"은 **줄어야 맞다** — 총계도 115 → 114.
  //   ⚠줄었을 때 이 표를 안 고치면 아래 총계 assert 가 빨개진다. 그게 이 검사의 값이다:
  //     실행문이 **어디로** 갔는지 사람이 한 번 말하게 만든다(옮긴 것과 사라진 것은 다르다).
  // ★[T2118 2026-12-12] `50-i-panel` 11 → **12**. 시험 손잡이 하나가 늘었다: `window.__t2118`(몸이 깎이는 까닭 알림 ·
  //   쓰러짐 까닭 — `test-t2118-body-say` 가 vm 으로 읽는다). 총계 122 → 123.
  'client/50-i-panel.js': 12, 'client/51-s-side.js': 4, 'client/60-t-market.js': 4,
  'client/80-bigmap.js': 1,
};
const cur = {};
for (const loc of R.execOutsideMain) { const f = loc.slice(0, loc.lastIndexOf(':')); cur[f] = (cur[f] || 0) + 1; }
const grew = Object.entries(cur).filter(([f, n]) => n > (BASELINE[f] || 0))
  .map(([f, n]) => `${f} ${BASELINE[f] || 0}→${n}`);
ok(grew.length === 0, `증가한 조각 ${grew.length}개`, grew.join(' · ') || `기준선 합계 ${Object.values(BASELINE).reduce((a, b) => a + b, 0)}건 유지`);
const total = Object.values(cur).reduce((a, b) => a + b, 0);
ok(total === Object.values(BASELINE).reduce((a, b) => a + b, 0),
   `총계가 기준선과 같다`, `${total}건`);

// ── ★검사 상황 선행 assert — 일부러 깨뜨려 본다(자명 통과 금지) ─────────────
console.log('\n④ ★이 감사기가 실패할 줄 아는가 — 픽스처로 일부러 깨뜨린다');
const TMP = fs.mkdtempSync(path.join(require('os').tmpdir(), 'cg-'));
function fixture(files) {
  fs.rmSync(TMP, { recursive: true, force: true }); fs.mkdirSync(path.join(TMP, 'client'), { recursive: true });
  const tags = Object.keys(files).map((f) => `  <script src="${f}?v=1"></script>`).join('\n');
  fs.writeFileSync(path.join(TMP, 'index.html'), `<html><body>\n${tags}\n</body></html>`);
  for (const [f, code] of Object.entries(files)) fs.writeFileSync(path.join(TMP, f), code);
  return audit(path.join(TMP, 'index.html'), TMP);
}
{ const r = fixture({ 'client/a.js': 'const foo = 1;\n', 'client/99-main.js': 'const foo = 2;\n' });
  ok(r.dupes.length === 1 && r.dupes[0][0] === 'foo', '두 조각에 같은 `const` → ① 이 잡는다', `중복 ${r.dupes.length}건`); }
{ const r = fixture({ 'client/a.js': 'function open(){}\n', 'client/99-main.js': '\n' });
  const h = [...r.owner.keys()].filter((n) => bgSet.has(n));
  ok(h.length === 1 && h[0] === 'open', '`function open(){}` → ② 가 잡는다(조용한 덮어쓰기가 제일 위험하다)', h.join(' ')); }
{ const r = fixture({ 'client/a.js': 'window.zzz = 1;\n', 'client/99-main.js': '\n' });
  ok(r.execOutsideMain.length === 1, '99-main 밖 최상위 실행문 → ③ 이 잡는다(기준선에 없는 파일 = 증가)', `${r.execOutsideMain.length}건`); }
{ const r = fixture({ 'client/a.js': 'const q = 1;\n', 'client/99-main.js': 'const w = 2;\n' });
  ok(r.dupes.length === 0 && r.execOutsideMain.length === 0, '★대조 — 깨끗한 픽스처는 통과한다(항상 실패하는 감사기가 아니다)'); }
fs.rmSync(TMP, { recursive: true, force: true });

// ═════════════════════════════════════════════════════════════════════════════
// ⑤ ★[T104 2026-09-05 · T93 회부] **`window.__x = …` 재대입** — 아무도 안 보던 세 번째 갈래
//
//   ★왜: 위 ①②는 **선언**만 본다(`let`·`const`·`function`). 그런데 조각들이 실제로 부딪히는 자리는
//     `window.__hook = …` 쪽이다 — 선언이 아니라서 ①②의 눈에 안 보이고, 충돌하면 **조용히 덮인다**.
//     T93 이 정확히 그걸 했다: `37-r1-weather.js` 가 `__wxDbg` 를 지었는데 그 이름은 이미
//     `34-m-renderloop.js:110` 의 임자였고, 첫 프레임에 훅이 덮였다. **잡은 건 감사기가 아니라
//     터진 하네스였다.** ⇒ 여기서 잡는다.
//
//   ★가르는 규칙(코드로):
//     · **DEF 충돌** = 두 파일 이상이 같은 이름에 **함수/클래스/객체 리터럴**을 대입 → 빨강. 예외 없다.
//       그게 T93 의 모양이다("훅을 짓는" 대입 둘 = 뒤엣것이 앞엣것을 먹는다).
//     · **값 충돌** = 두 파일 이상이 같은 이름에 값을 대입 → 화이트리스트에 **이유 한 줄**이 있어야 통과.
//       실측 11종은 전부 `누산기/리셋` 한 쌍이다(한 파일이 더하고, 렌더 루프가 프레임마다 0으로 되돌린다).
//     · 화이트리스트가 **썩으면** 빨강(목록에 있는데 이제 안 겹치는 이름 = 지워야 할 줄).
// ═════════════════════════════════════════════════════════════════════════════
console.log('\n⑤ ★`window.__x = …` 재대입 충돌 (T93 회부)');
function assigns(code) {
  // 이름 → { def: Set(파일), val: Set(파일) } 를 파일 단위로 낸다
  const out = [];
  const ast = acorn.parse(code, { ecmaVersion: 2022, sourceType: 'script' });
  const walk = (n) => {
    if (!n || typeof n !== 'object') return;
    if (Array.isArray(n)) { n.forEach(walk); return; }
    if (n.type === 'AssignmentExpression' && n.operator === '=') {
      const L = n.left;
      if (L && L.type === 'MemberExpression' && !L.computed && L.object && L.object.type === 'Identifier'
          && (L.object.name === 'window' || L.object.name === 'globalThis') && L.property && L.property.name) {
        const isDef = !!(n.right && /Function|Class|ObjectExpression/.test(n.right.type));
        out.push({ name: L.property.name, def: isDef });
      }
    }
    for (const k of Object.keys(n)) if (k !== 'loc' && k !== 'range') walk(n[k]);
  };
  walk(ast);
  return out;
}
function assignAudit(pubDir, files) {
  const map = new Map();   // 이름 → { def:Set, val:Set, all:Set }
  for (const f of files) {
    for (const a of assigns(fs.readFileSync(path.join(pubDir, f), 'utf8'))) {
      if (!map.has(a.name)) map.set(a.name, { def: new Set(), val: new Set(), all: new Set() });
      const e = map.get(a.name); e.all.add(f); (a.def ? e.def : e.val).add(f);
    }
  }
  return map;
}
// ★화이트리스트 — **이유 한 줄씩**. 이유를 못 적겠으면 그건 화이트리스트에 들어갈 자격이 없다.
const REASSIGN_OK = {
  __wfBuildMs: '누산기/리셋 — 10-r1-terrain 이 더하고 34-m-renderloop 이 프레임마다 0 으로 되돌린다',
  __wfBuildMax: '〃 (물길 빌드 최대치)',
  __wfBuildN: '〃 (물길 빌드 횟수)',
  __wfBuildSum: '〃 (물길 빌드 합)',
  __wfFirstMs: '〃 (첫 빌드 시각)',
  __wfFlowMs: '〃 (흐름 계산 시간)',
  __wfFlowN: '〃 (흐름 계산 횟수)',
  __wfSteadyN: '〃 (정상 구간 횟수)',
  __wfSteadySum: '〃 (정상 구간 합)',
  _tileAccDbg: '누산기/리셋 — 34-m-renderloop 이 타일 시간을 더하고 31-m-move 가 찍은 뒤 0 으로 되돌린다',
  __eRepeat: '핸들 하나 — 46-h-verbs 가 setInterval 핸들을 넣고 99-main 이 키를 떼면 clearInterval 후 null',
};
{
  const AM = assignAudit(PUB, R.files);
  const total = [...AM.values()].reduce((a, e) => a + e.all.size, 0);
  ok(AM.size > 100, '⑤a 전제: `window.X =` 대입 이름을 실제로 여럿 읽었다(0 이면 아래가 자명 통과다)',
    `${AM.size}종 · ${total}자리`);
  const defDup = [...AM.entries()].filter(([, e]) => e.def.size > 1);
  ok(defDup.length === 0,
    '⑤b ★★두 파일이 같은 이름에 **함수/객체를 대입**하지 않는다 (T93 이 `__wxDbg` 로 당한 그 모양 · 화이트리스트 없음)',
    defDup.map(([n, e]) => `${n}(${[...e.def].join(',')})`).join(' · ') || `DEF 대입 ${[...AM.values()].filter((e) => e.def.size).length}종 검사`);
  const dup = [...AM.entries()].filter(([, e]) => e.all.size > 1);
  const unlisted = dup.filter(([n]) => !REASSIGN_OK[n]);
  ok(unlisted.length === 0,
    '⑤c ★두 파일 이상이 대입하는 이름은 **전부 화이트리스트에 이유가 있다**',
    unlisted.map(([n, e]) => `${n}(${[...e.all].join(',')})`).join(' · ') || `겹치는 이름 ${dup.length}종 전부 등재`);
  const stale = Object.keys(REASSIGN_OK).filter((n) => !AM.has(n) || AM.get(n).all.size <= 1);
  ok(stale.length === 0,
    '⑤d ★화이트리스트가 썩지 않았다 — 이제 안 겹치는 이름이 목록에 남아 있으면 지워라',
    stale.join(' ') || `${Object.keys(REASSIGN_OK).length}줄 전부 아직 겹친다`);
}

// ⑥ ★돌연변이 — ⑤가 잡을 줄 아는가 · 그리고 **멀쩡한 것은 안 잡는가**(대조)
console.log('\n⑥ ★재대입 감사의 돌연변이와 대조');
{
  const T2 = fs.mkdtempSync(path.join(require('os').tmpdir(), 'cg2-'));
  const fx = (files) => {
    fs.rmSync(T2, { recursive: true, force: true }); fs.mkdirSync(path.join(T2, 'client'), { recursive: true });
    for (const [f, code] of Object.entries(files)) fs.writeFileSync(path.join(T2, f), code);
    return assignAudit(T2, Object.keys(files));
  };
  const A1 = fx({ 'client/a.js': 'window.__hook = () => 1;\n', 'client/b.js': 'window.__hook = function(){};\n' });
  ok([...A1.entries()].filter(([, e]) => e.def.size > 1).length === 1,
    '⑥a ★두 파일이 같은 훅을 지으면 ⑤b 가 잡는다 (T93 재현)');
  const A2 = fx({ 'client/a.js': 'window._n = (window._n||0) + 1;\n', 'client/b.js': 'window._n = 0;\n' });
  ok([...A2.entries()].filter(([, e]) => e.def.size > 1).length === 0
     && [...A2.entries()].filter(([, e]) => e.all.size > 1).length === 1,
    '⑥b ★누산기/리셋은 DEF 충돌이 **아니다** — ⑤c 의 화이트리스트가 판정한다(둘을 안 뭉갠다)');
  const A3 = fx({ 'client/a.js': 'window.__only = () => 1;\nwindow.__only2 = {};\n', 'client/b.js': 'window.__other = () => 2;\n' });
  ok([...A3.entries()].filter(([, e]) => e.all.size > 1).length === 0,
    '⑥c ★대조 — 파일마다 다른 이름이면 **안 잡는다**(항상 실패하는 감사기가 아니다)');
  const A4 = fx({ 'client/a.js': 'const q = 1;\n', 'client/b.js': 'let w = 2;\n' });
  ok(A4.size === 0, '⑥d ★대조 — `window.` 대입이 없으면 이름이 0종이다(선언은 ①② 몫이다)');
  fs.rmSync(T2, { recursive: true, force: true });
}

// ── ⑦ ★★[T131] `data-action` 버튼 — **버튼과 분기가 정확히 맞물린다** ─────────────
//   ★왜: T90 이 "`data-action` 버튼 정리"를 회부했는데, T131 §0 이 재 보니 **정리할 것이 없었다**
//     (죽은 버튼 0 · 죽은 분기 0 · 이모지 0). 회부를 "확인했다"로 닫으면 다음 달에 또 썩는다 —
//     그래서 **그때 잰 것을 여기 박아 둔다**. 버튼을 지우고 분기를 안 지우면(또는 그 반대면) 빨개진다.
//   ⚠중복 하나는 **일부러**다: `furnace_start` 가 둘(도가니로·괴련로)이고 `data-kind` 로 갈린다.
//     그래서 "중복 0"이 아니라 "중복은 `data-kind` 를 가진 것뿐"으로 잰다.
console.log('\n⑦ ★[T131] `data-action` — 버튼 ↔ 분기 맞물림');
{
  const html = fs.readFileSync(path.join(PUB, 'index.html'), 'utf8');
  const main = fs.readFileSync(path.join(PUB, 'client', '99-main.js'), 'utf8');
  const btnTags = [...html.matchAll(/<button[^>]*data-action="([a-z_]+)"[^>]*>/g)];
  const btns = btnTags.map((m) => m[1]);
  const disp = [...main.matchAll(/a === '([a-z_]+)'/g)].map((m) => m[1]);
  const sb = new Set(btns), sd = new Set(disp);
  ok(btns.length >= 20 && disp.length >= 20,
     '⑦a 전제: 버튼과 분기를 실제로 여럿 읽었다(0 이면 아래가 자명 통과다)',
     `버튼 ${btns.length} · 분기 ${disp.length}`);
  const deadBtn = [...sb].filter((x) => !sd.has(x));
  ok(deadBtn.length === 0, '⑦b ★★눌러도 **아무 일 없는 버튼이 없다**(버튼만 있고 분기 없음 0)',
     deadBtn.join(' ') || `${sb.size}종 전부 분기가 있다`);
  const deadDisp = [...sd].filter((x) => !sb.has(x));
  ok(deadDisp.length === 0, '⑦c ★★**아무도 안 부르는 분기가 없다**(분기만 있고 버튼 없음 0)',
     deadDisp.join(' ') || `${sd.size}종 전부 버튼이 있다`);
  const dup = btns.filter((x, i) => btns.indexOf(x) !== i);
  const dupOk = dup.every((a2) => btnTags.filter((m) => m[1] === a2).every((m) => /data-kind="/.test(m[0])));
  ok(dupOk, '⑦d ★중복 버튼은 **`data-kind` 로 갈리는 것뿐**이다(같은 버튼을 두 번 두지 않는다)',
     dup.length ? dup.join(' ') : '중복 0');
  const row = html.slice(html.indexOf('hud-actions'), html.indexOf('</div>', html.indexOf('hud-actions')));
  ok(!/\p{Extended_Pictographic}/u.test(row), '⑦e ★버튼 줄에 이모지 0(화면 규칙 B)');
  // ★자명 통과 금지 — 버튼 하나를 지운 셈 치면 잡는가
  {
    const b2 = btns.filter((x) => x !== btns[0]), s2 = new Set(b2);
    ok([...sd].filter((x) => !s2.has(x)).length === 1,
       '⑦f 자명 통과 금지 — 버튼 하나를 지우면 **분기가 떠도는 것**을 잡는다');
  }
}

console.log(`\n=== PASS ${pass} / FAIL ${fail} ===`);
process.exit(fail ? 1 : 0);
