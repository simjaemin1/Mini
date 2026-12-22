#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(표 없으면 안 돈다)
// === scripts/test-harness-lint.js — 하네스가 **이모지로 판정하지 않는다** [T84] ==========
//
// ★왜 [재민 확정 2026-09-03 · T84]
//   T78(서버 알림)·T66(클라 판)이 이모지를 지웠다. 그런데 하네스가 그 글자로 문장을 찾고 있으면
//   그 절은 **거짓 초록이거나 곧 빨강**이다 — 그리고 제일 나쁜 쪽은 거짓 초록이다(족보 100).
//   실제로 T69 가 순수 origin/main 에서 `e2e-trade` 네 절이 T78 로 깨진 걸 실측했다
//   (내가 정규식으로 센 목록은 그걸 놓쳤다 — 그래서 이 린트는 **AST 로** 센다).
//
// ★★가르는 규칙을 **코드로** 둔다(장식은 허용 · 판정은 금지):
//   · 장식 = `console.log`/`say`/`process.stdout.write` 의 인자 · `ok(cond, msg, extra)` 의 msg·extra
//   · 판정 = 정규식 리터럴 · `.test/.includes/.startsWith/.endsWith/.match/.indexOf` 의 인자 ·
//            `page.$`/`locator`/`click`/`waitForSelector` 의 셀렉터 · `===`/`!==` 비교의 한쪽 ·
//            `ok()` 의 **첫 인자(조건)** 안
//   · 픽스처 = 세계에 **넣는** 값(`items`/`kgs`/`lots`/`text` 같은 속성값) — 넣는 것은 이 카드가 아니다
//
// ⚠예외 파일이 넷 있다 — **이모지가 곧 검사 대상**인 하네스다(아래 `ALLOW` · 이유를 코드에 적는다).
'use strict';
const path = require('path');
const fs = require('fs');
const acorn = require(path.join(__dirname, '..', 'node_modules', 'acorn'));

let pass = 0, fail = 0;
const ok = (c, m, extra) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (extra ? `  ${extra}` : '')); };
// ★[T760 · PM 정함] 이모지 = 기본 표시가 이모지인 코드 포인트(`Emoji_Presentation` · VS16) — 정의 정본 `lib-emoji.js` 한 벌(사본 0).
//   ★ · ◆ · ⚑ 같은 글자 기호는 판정 자리에 있어도 통과다(종전 `Extended_Pictographic` 은 그것까지 물었다 · T751 회부 1).
const { EMOJI: EMO } = require('./lib-emoji');
const SCRIPTS = path.join(__dirname);
const ROOT = path.resolve(__dirname, '..');   // ★[T171] ⑦ 이 `server/villages.js` 를 대조군으로 읽는다

// 이모지가 **검사 대상 자체**인 하네스 — 여기선 판정 자리에 이모지가 있어야 정상이다
const ALLOW = {
  'test-notice.js': '알림 경계(T78)의 입력 픽스처와 기대값이 곧 이모지다',
  'test-events.js': '㊸ 절이 "문장에 이모지가 없다"를 재고, 돌연변이로 하나를 되살린다',
  'e2e-events.js': '★⑤-c 자명 통과 금지 대조가 이모지 한 줄을 되살린 소스다 — 판정이 아니라 픽스처다',
  'test-itemlabel.js': '⑫ 절이 "클라 소스에 이모지 0"을 재고, 자명 통과 금지 대조를 심는다',
  'test-harness-lint.js': '이 파일 자신 — 규칙과 돌연변이 픽스처가 이모지다',
};

// ★[T1097 2026-11-03] 판정 자리 규칙은 정본 `lib-judge-sites.js` 하나(T84 · T751 본문을 글자 그대로 옮김 · `lint-harness-words` 와 같이 쓴다 — 사본 0).
//   여기선 "무엇을 찾나" = 이모지(`EMO`)만 넘긴다.
const { judgeLiterals } = require('./lib-judge-sites');
// 파일 하나에서 **판정 자리의 이모지**를 모은다
function judgeHits(src, file) {
  return judgeLiterals(src, (t) => EMO.test(t)).map(({ line, why, text }) => ({ line, why, text }));
}

console.log('\n=== 하네스 린트 — 판정 자리에 이모지 0 · 라벨 셀렉터 0 ===\n');

const files = fs.readdirSync(SCRIPTS).filter((f) => /^(test|e2e)-.*\.js$/.test(f)).sort();
ok(files.length > 60, '① 전제: 하네스를 실제로 여럿 읽었다(빈 목록이면 아래가 자명 통과다)', `${files.length}파일`);

let parsed = 0;
const bad = [];
for (const f of files) {
  const src = fs.readFileSync(path.join(SCRIPTS, f), 'utf8');
  let hits;
  try { hits = judgeHits(src, f); parsed++; }
  catch (e) { bad.push({ f, line: 0, why: '파싱 실패', text: String(e.message).slice(0, 50) }); continue; }
  if (ALLOW[f]) continue;
  for (const h of hits) bad.push({ f, ...h });
}
ok(parsed === files.length, '①b ★전부 **파싱됐다** — 못 읽은 파일이 조용히 면제되지 않는다', `${parsed}/${files.length}`);
ok(bad.length === 0, '② ★판정 자리에 이모지 0 (정규식 · 술어 인자 · 셀렉터 · 비교 · ok() 조건)',
  bad.length ? bad.slice(0, 5).map((b) => `${b.f}:${b.line} ${b.why} ${JSON.stringify(b.text.slice(0, 28))}`).join(' · ') + (bad.length > 5 ? ` … 총 ${bad.length}` : '') : `${files.length - Object.keys(ALLOW).length}파일`);

// ③ 라벨 셀렉터 — 글자로 로비를 열지 않는다(라벨은 언제든 바뀐다)
{
  const offenders = files.filter((f) => /has-text\(["'][^"']*입장|has-text\(["'][^"']*나루터/.test(fs.readFileSync(path.join(SCRIPTS, f), 'utf8')));
  ok(offenders.length === 0, '③ ★로비 버튼을 **글자로** 집는 하네스 0 (`#enter` 로 집는다)', offenders.join(' '));
  const users = files.filter((f) => /['"]#enter['"]/.test(fs.readFileSync(path.join(SCRIPTS, f), 'utf8')));
  ok(users.length >= 25, '③b 전제: 실제로 여럿이 `#enter` 를 쓴다(0이면 위가 자명 통과다)', `${users.length}파일`);
  const html = fs.readFileSync(path.join(__dirname, '..', 'public', 'index.html'), 'utf8');
  ok(/id="enter"/.test(html), '③c 그 id 가 화면에 실제로 있다');
}

// ④ ★돌연변이 — 판정에 이모지를 되살리면 잡고, **장식은 안 잡는다**(대조)
{
  const JUDGE_SRC = "const x = '\u{1F4CB} 게시판'; ok(/\u{1F4CB}/.test(x), 'm');";
  const PRINT_SRC = "console.log('✅ 다 됐다'); ok(true, '✅ 장식은 통과');";
  // 픽스처가 문법 오류면 **하네스가 죽는 게 아니라** 그 절이 빨강이어야 한다
  const mut = (src) => { try { return judgeHits(src, 'mut.js'); } catch (e) { return null; } };
  const j = mut(JUDGE_SRC);
  const p = mut(PRINT_SRC);
  ok(j && j.length >= 1, '④ ★판정에 이모지를 되살리면 **잡는다**(잡을 수 있는 검사다)', j ? `${j.length}자리` : '픽스처 파싱 실패');
  ok(p && p.length === 0, '④b ★★그런데 **장식은 안 잡는다** — `console.log` 와 `ok()` 의 메시지는 통과', p ? `${p.length}자리` : '픽스처 파싱 실패');
  const F = mut("const s='x'; ok(s.includes('\u{1F3E0}'), 'm');");   // ★[T760] 🏘(U+1F3D8)는 VS16 없이 글자 표시 — 기본 그림 글자 🏠 로
  ok(F && F.length === 1, '④c 술어 인자(`includes`)도 잡는다');
  const S = mut("page.$('button:has-text(\"\u{1F3E0} 집\")');");
  ok(S && S.length === 1, '④d 셀렉터 안의 이모지도 잡는다');
  // ★[T760] 글자 기호는 통과 · 진짜 이모지 한 자는 그대로 문다(정의가 느슨해진 것이 아니라 **그림 글자**만 센다)
  const GS = mut("const s='x'; ok(/\u2605\[T527\]/.test(s) && s.startsWith('## \u25C6') && s.includes('\u2691'), 'm');");
  const VS = mut("const s='x'; ok(s.includes('\u2600\uFE0F'), 'm');");
  ok(GS && GS.length === 0 && VS && VS.length === 1 && F && F.length === 1,
    '④g ★[T760] 글자 기호(★ · ◆ · ⚑)는 판정 자리에서도 **통과** · VS16 붙은 ☀️ 와 🏠 는 **문다**', `글자 기호 ${GS ? GS.length : '?'}자리 · ☀️ ${VS ? VS.length : '?'} · 🏠 ${F ? F.length : '?'}`);
  // ★[T751] 이름 먼저 꼴 — 조건(둘째)의 이모지는 **잡고**, 이름(첫째)의 ★ 장식은 **안 잡는다**. 선언이 없으면 종전대로 첫 인자.
  const NF = mut("function ok(name, cond, detail) {} const x = 'a'; ok('\u2605 이름', x.includes('\u{1F4CB}'), 'd');");
  ok(NF && NF.length === 1 && /includes/.test(NF[0].why + NF[0].text) === false && NF[0].text === '\u{1F4CB}',
    '④e ★이름 먼저 꼴(`function ok(name, cond, …)`)이면 **둘째 인자**의 이모지를 잡는다', NF ? NF.map((h) => `${h.why} ${JSON.stringify(h.text)}`).join(' · ') : '픽스처 파싱 실패');
  const NP = mut("function ok(name, cond, detail) {} ok('\u2605 \u2705 장식', true, '\u2705');");
  const NO = mut("ok('\u2605 \u2705 첫 인자', true);");
  const NX = mut("const ok = (label, extra) => 0; ok('\u2705 둘째가 조건 꼴이 아니면 종전대로', true);");
  ok(NP && NP.length === 0 && NO && NO.length === 1 && NX && NX.length === 1,
    '④f ★★그 꼴의 이름(첫 인자) 장식은 **안 잡고** · 선언이 없는 파일은 **종전대로** 첫 인자를 잡는다(느슨하게 풀지 않았다)', `이름 먼저 ${NP ? NP.length : '?'}자리 · 선언 없음 ${NO ? NO.length : '?'}자리 · 둘째가 조건 꼴 아님 ${NX ? NX.length : '?'}자리`);
}

// ═══ ⑤ [T104 2026-09-05 · T98 회부 8] **프레임을 화소로 재는 하네스는 표를 단다** ═══════
//
//   ★왜: 렌더 층이 하나 늘 때마다 픽셀 하네스 **전부**가 흔들린다. 그런데 접점 목록은
//     `grep -l "<파일명>"` 으로 뽑는다 — `e2e-nature` 는 하늘 때문에 셋이 빨갰는데 그 파일엔
//     `weather` 라는 낱말이 없어 목록에 **안 걸렸다**. 이름으로는 못 찾는 관계다.
//   ⇒ 규약은 이미 있다: `// @regress` 자동 발견 문법 그대로 `// @pixel` 한 줄.
//     기계가 뽑는다 — `bash scripts/run-regress.sh --list pixel`.
//   ⚠표 검사는 **AST 로** 한다: 표 주석 자체가 `PNG.sync.read` 라는 글자를 품고 있어서
//     정규식으로 파일을 훑으면 **표를 단 파일이 곧 픽셀 파일**이 되는 자명 통과가 된다.
{
  // 화소를 실제로 **읽는가** — 호출자리로만 본다(주석·문자열은 AST 에 안 걸린다)
  //   ⚠★[실측] "화소를 읽는다"만으로는 부족했다. `test-icons`·`test-crops-world` 는 **디스크의 아이콘 PNG**를
  //     읽지 브라우저 **프레임**을 안 읽는다 — 하늘도 바람도 없는 자리다. 이 카드가 세우는 목록은
  //     "렌더 층이 흔들면 같이 흔들리는 하네스"이므로 가르는 조건은 **화소 읽기 ∧ 스크린샷**이다.
  //   ★[T2335] `require('./lib-shot')` = 화소 읽기이자 찍기다 — 그림 읽기가 그 파일로 옮겨 간 하네스가 목록에서 빠지지 않게.
  const isShotLib = (n) => n.type === 'CallExpression' && n.callee && n.callee.type === 'Identifier' && n.callee.name === 'require' && n.arguments[0] && n.arguments[0].value === './lib-shot';
  function shoots(src) {
    let ast; try { ast = acorn.parse(src, { ecmaVersion: 2023, sourceType: 'script', locations: true, allowReturnOutsideFunction: true }); }
    catch (e) { return null; }
    let hit = false;
    const walk = (n) => {
      if (!n || typeof n !== 'object' || hit) return;
      if (Array.isArray(n)) { n.forEach(walk); return; }
      if (n.type === 'CallExpression' && n.callee && n.callee.type === 'MemberExpression' && !n.callee.computed
          && n.callee.property && n.callee.property.name === 'screenshot') hit = true;
      if (isShotLib(n)) hit = true;
      for (const k of Object.keys(n)) if (k !== 'loc' && k !== 'range') walk(n[k]);
    };
    walk(ast);
    return hit;
  }
  function pixelUse(src) {
    let ast; try { ast = acorn.parse(src, { ecmaVersion: 2023, sourceType: 'script', locations: true, allowReturnOutsideFunction: true }); }
    catch (e) { return null; }
    let hit = false;
    const walk = (n) => {
      if (!n || typeof n !== 'object' || hit) return;
      if (Array.isArray(n)) { n.forEach(walk); return; }
      if (n.type === 'CallExpression' && n.callee && n.callee.type === 'MemberExpression' && !n.callee.computed) {
        const pn = n.callee.property && n.callee.property.name;
        if (pn === 'getImageData' || pn === 'toDataURL') hit = true;
        // PNG.sync.read(...) — 스크린샷 파일을 화소로 읽는 이 저장소의 정본 문법
        if (pn === 'read' && n.callee.object && n.callee.object.type === 'MemberExpression'
            && n.callee.object.property && n.callee.object.property.name === 'sync') hit = true;
      }
      if (isShotLib(n)) hit = true;
      for (const k of Object.keys(n)) if (k !== 'loc' && k !== 'range') walk(n[k]);
    };
    walk(ast);
    return hit;
  }
  // 하늘·바람을 끄는가 — 식별자/속성 이름으로 본다(역시 주석은 안 센다)
  function calmsWeather(src) {
    let ast; try { ast = acorn.parse(src, { ecmaVersion: 2023, sourceType: 'script', locations: true, allowReturnOutsideFunction: true }); }
    catch (e) { return null; }
    let rain = false, wind = false;
    const walk = (n) => {
      if (!n || typeof n !== 'object') return;
      if (Array.isArray(n)) { n.forEach(walk); return; }
      const nm = (n.type === 'Identifier') ? n.name : ((n.type === 'MemberExpression' && !n.computed && n.property) ? n.property.name : null);
      if (nm === '__rainForce') rain = true;
      if (nm === 'windOff' || nm === 'windGrassOff') wind = true;
      for (const k of Object.keys(n)) if (k !== 'loc' && k !== 'range') walk(n[k]);
    };
    walk(ast);
    return rain && wind;
  }
  const TAG = /^\/\/ @pixel([\s]|$)/m;
  // ⚠하늘을 끄면 **재는 대상이 사라지는** 하네스 — 날씨 그 자체를 재는 파일이다(이유를 코드에 적는다)
  const CALM_EXEMPT = { 'e2e-weather.js': '날씨를 재는 하네스다 — 하늘을 끄면 검사가 사라진다' };

  const tagged = [], pixel = [], noTag = [], noPixel = [], noCalm = [];
  for (const f of files) {
    const src = fs.readFileSync(path.join(SCRIPTS, f), 'utf8');
    const t = TAG.test(src), u = pixelUse(src) && shoots(src);
    if (t) tagged.push(f);
    if (u) pixel.push(f);
    if (u && !t) noTag.push(f);
    if (t && !u) noPixel.push(f);
    if (t && !CALM_EXEMPT[f] && calmsWeather(src) === false) noCalm.push(f);
  }
  ok(tagged.length >= 10, '⑤ 전제: `@pixel` 표를 단 하네스가 실제로 여럿이다(0 이면 아래가 자명 통과다)', `${tagged.length}개`);
  ok(noTag.length === 0, '⑤b ★화소를 읽는데 `@pixel` 표가 없는 하네스 0 (렌더 카드가 이 파일을 못 찾는다)', noTag.join(' '));
  ok(noPixel.length === 0, '⑤c ★역도 — 표는 있는데 화소를 안 읽는 하네스 0 (표가 부풀면 목록이 거짓말이 된다)', noPixel.join(' '));
  ok(noCalm.length === 0,
    '⑤d ★★`@pixel` 하네스는 **하늘과 바람을 끈다**(T98 §4-c) — 안 끄면 렌더 층이 늘 때마다 흔들린다',
    noCalm.join(' ') || `${tagged.length - Object.keys(CALM_EXEMPT).length}개 확인 · 예외 ${Object.keys(CALM_EXEMPT).join(',')}`);
  // ★돌연변이와 대조 — 이 검사가 잡을 줄 아는가
  ok(pixelUse("const p = PNG.sync.read(fs.readFileSync(x));") === true,
    '⑤e 돌연변이 — `PNG.sync.read` 를 쓰는 소스는 **픽셀로 잡힌다**');
  // ★가르는 조건이 실제로 가르는지 — 자산 PNG 만 읽는 하네스는 표를 안 단다(그리고 안 달아도 빨갛지 않다)
  const ASSET = ['test-icons.js', 'test-crops-world.js'].filter((f) => files.includes(f));
  ok(ASSET.length > 0, '⑤e2 전제: 자산 PNG 만 읽는 하네스가 실제로 있다(없으면 아래가 자명 통과다)', ASSET.join(' '));
  ok(ASSET.every((f) => { const src = fs.readFileSync(path.join(SCRIPTS, f), 'utf8'); return pixelUse(src) === true && shoots(src) === false; }),
    '⑤e3 ★★그것들은 **화소는 읽지만 스크린샷을 안 찍는다** — 프레임이 아니라 자산이라 이 목록 밖이다',
    ASSET.join(' '));
  ok([pixelUse, shoots].every((f) => f("const SH = require('./lib-shot');") === true && f("// require('./lib-shot')\nconst a = 1;") === false),
    '⑤e4 ★[T2335] `lib-shot` 으로 찍는 하네스도 화소 하네스로 잡힌다(주석은 안 잡는다)');
  ok(pixelUse("// PNG.sync.read 는 주석일 뿐이다\nconst a = 1;") === false,
    '⑤f ★★대조 — **주석 안의 같은 글자는 안 잡는다**(표 주석이 스스로를 픽셀로 만들지 않는다)');
  ok(calmsWeather("page.evaluate(() => { window.__rainForce({ precip: 0 }); window.__terrain19.windOff = true; });") === true
     && calmsWeather("page.screenshot({ path: p });") === false,
    '⑤g 돌연변이 — 하늘·바람을 끄는 소스와 안 끄는 소스를 **가른다**');
}

// ── ⑥ [T160] 하네스는 **다른 하네스를 먼저 돌리라고 시키지 않는다** ────────────
{
  console.log('\n[⑥ 순서 의존 — "X 를 먼저 돌려라"라고 말하는 하네스 0]');
  // ★★왜: 러너는 **이름순**으로 돈다(`run-regress.sh` 의 `LC_ALL=C sort`). "먼저 돌려라"는
  //   사람에게 하는 말인데, 전수는 사람이 안 본다 — 이름이 앞이면 **매번 반드시** 죽는다.
  //   T49 가 `test-site-memo` 에서, T160 이 `e2e-rtt`·`test-route-persist` 에서 같은 자리를 고쳤다.
  //   고치는 길은 하나다: **없으면 자기가 만든다**(픽스처를 정본 모듈에 두고 부른다 · 사본 0).
  //   ⇒ 이 검사는 그 규약이 다시 무너지는 것을 막는다. 문구가 아니라 **패턴**을 본다.
  const ORDER = /먼저\s*(한\s*번\s*)?(돌려라|실행|돌려)|를\s*먼저\s*돌린|run .{0,40} first/;
  const bad = [];
  for (const f of files) {
    // ★이 파일 자신은 뺀다 — 규칙과 돌연변이 픽스처가 **그 문구 자체**다(②의 예외와 같은 까닭).
    if (f === 'test-harness-lint.js') continue;
    const src = fs.readFileSync(path.join(SCRIPTS, f), 'utf8');
    // 판정·출력 줄만 본다(주석 속 설명은 역사다 — 이 파일 위 주석들이 그렇다)
    for (const line of src.split('\n')) {
      const t = line.trim();
      if (t.startsWith('//') || t.startsWith('*')) continue;
      if (ORDER.test(line)) { bad.push(`${f}: ${t.slice(0, 72)}`); break; }
    }
  }
  ok(bad.length === 0,
     '⑥ ★"다른 하네스를 먼저 돌려라"라고 죽는 하네스 0 — 없으면 **스스로 만든다**',
     bad.join(' | '));
  // ★자명 통과 금지 — 이 정규식이 실제로 그 말을 잡는지 본다
  ok(ORDER.test("console.log('  ✗ 씨앗 DB 없음 — `node scripts/test-tick-slicer.js` 를 먼저 한 번 돌려라');") === true,
     '⑥b 돌연변이 — 옛 문구(T160 이 고친 그 줄)를 이 검사가 **잡는다**');
  ok(ORDER.test("console.log('  ✓ 씨앗을 스스로 만들었다');") === false,
     '⑥c 대조 — 스스로 만드는 하네스는 안 잡는다');
}

// ── ⑦ 주석 제거기는 **하나**다 [T171 2026-09-11] ──────────────────────────────
//
// ★★T152 §3 이 센 것: `codeOnly` 가 스무 파일에 **스물넷**으로 흩어져 있었고 판이 넷이었다.
//   그중 열넷("블록 먼저")은 `server/villages.js:20` 의 `// … sim/* …` 를 블록 주석의 시작으로
//   읽어 그 파일 **코드 글자의 절반**을 삼켰다(T171 §0-ⓑ 실측: 181,489 → 90,779자).
//   그 위에서 도는 판정은 "없다"를 늘 통과시킨다 — 하네스가 조용히 눈이 먼다.
//   ⇒ 정본은 `scripts/code-only.js`(acorn `onComment`) 하나이고, **정의가 둘이 되면 여기서 빨개진다.**
console.log('\n⑦ 주석 제거기 정본 하나 [T171]');
{
  const CO = require(path.join(SCRIPTS, 'code-only.js'));
  // ⓐ 정의는 하나 — 나머지는 전부 정본을 부른다
  const defs = [];
  for (const f of fs.readdirSync(SCRIPTS).filter((x) => x.endsWith('.js'))) {
    if (f === 'code-only.js') continue;
    const src = fs.readFileSync(path.join(SCRIPTS, f), 'utf8').split('\n');
    src.forEach((L, i) => {
      const m = L.match(/(?:const|let)\s+(codeOnly\d*)\s*=\s*(.*)$/) || L.match(/function\s+(codeOnly\d*)\s*\(/);
      if (!m) return;
      const rhs = m[2] || '';
      if (rhs.includes("require('./code-only.js')")) return;      // 정본 호출은 정의가 아니다
      defs.push(`${f}:${i + 1}`);
    });
  }
  ok(defs.length === 0, '★★⑦a **`codeOnly` 정의는 정본 하나뿐**(나머지 스물넷은 `require` 호출) — 사본이 생기면 여기가 빨개진다',
     defs.length ? defs.slice(0, 4).join(' · ') : `${fs.readdirSync(SCRIPTS).filter((x) => x.endsWith('.js')).length}파일 훑음 · 사본 0`);
  // 자명 통과 금지 — 같은 훑기로 **사본 한 줄을 넣으면 잡는다**
  // ⚠미끼 줄은 **조각을 이어 붙여** 만든다 — 통째로 적으면 위 훑기가 **이 파일**을 잡는다
  //   (1차 실행에서 실제로 `test-harness-lint.js:279` 가 사본으로 걸렸다 · T143 이 물린 자기-일치 함정).
  const canaryLine = 'const ' + 'codeOnly' + " = (s) => s.replace(/x/g, '');";
  const canary = [canaryLine].filter((L) => {
    const m = L.match(/(?:const|let)\s+(codeOnly\d*)\s*=\s*(.*)$/);
    return m && !m[2].includes("require('./code-only.js')");
  }).length;
  ok(canary === 1, '★⑦b 자명 통과 금지 — 같은 자로 **사본 한 줄을 넣으면 잡는다**');

  // ⓑ 정본이 `// … /* …` 에 안 속는다 — T152 가 물린 그 두 줄을 픽스처로
  const FIX = 'const a = 1;   // 길은 sim/* 아래에 있다\nconst keep = 2;\n';
  const outFix = CO(FIX);
  ok(outFix.includes('const keep = 2;'),
     '★★⑦c **`// … sim/* …` 가 블록을 열지 않는다** — 뒤의 코드가 살아 있다(옛 판은 여기서 파일을 삼켰다)');
  ok(!outFix.includes('길은'), '★⑦d 그 줄의 주석 자체는 지워졌다');

  // ⓒ 문자열 안의 `//` 는 코드다
  const STR = 'const u = "http://localhost:3010/x"; const v = 1;\n';
  ok(CO(STR).includes('http://localhost:3010/x'),
     '★★⑦e **문자열 안의 `//` 를 안 지운다**(옛 "줄 먼저" 판은 `zone.js` 에서 이 줄을 잘랐다)');

  // ⓓ 오프셋 보존 — 길이·줄 수가 안 흔들린다(하네스가 `indexOf` 로 찾은 자리를 그대로 쓴다)
  const V = fs.readFileSync(path.join(ROOT, 'server', 'villages.js'), 'utf8');
  const VC = CO(V);
  ok(VC.length === V.length, '★★⑦f **길이가 안 변한다** — 주석을 지우지 않고 공백으로 덮는다', `${V.length} = ${VC.length}`);
  ok(VC.split('\n').length === V.split('\n').length, '★⑦g 줄 수도 같다', `${V.split('\n').length}줄`);
  const ANCH = 'function _pestAt';
  ok(V.indexOf(ANCH) === VC.indexOf(ANCH) && VC.indexOf(ANCH) > 0,
     '★★⑦h 앵커가 **제자리**다 — `indexOf` 로 찾아 `slice` 하는 하네스가 안 흔들린다', `${VC.indexOf(ANCH)}`);
  // 그리고 옛 "블록 먼저" 판이었다면 이 파일이 반토막이라는 것 — 대조군
  const OLDB = V.replace(/\/\*[\s\S]*?\*\//g, ' ').split('\n').map((l) => l.replace(/\/\/.*$/, '')).join('\n');
  const nw = (s) => { let n = 0; for (const c of s) if (c !== ' ' && c !== '\t' && c !== '\n' && c !== '\r') n++; return n; };
  //   ★[T1252] 대조군을 글자 비율(옛 < 정본 × 0.6)에서 **삼킨 함수**로 바꿨다 — 옛 판은 줄 주석 안의 `/*` 를 블록으로 열어 다음 `*/` 까지 삼키는데,
  //     그 "다음 `*/`" 가 어디 오느냐에 비율이 기댄다(T1243 추신 5 가 villages.js:12012 에 `/* … */` 한 줄을 넣자 셋째 덩이가 일찍 닫혀 0.571 → 0.622 로 문턱을 넘었다).
  //     지키는 것은 같다: 옛 판이라면 ⑦h 의 앵커 함수가 사라지고, 함수 정의의 1/4 넘게가 사라진다(파일을 삼킨다).
  const fnames = (s) => new Set([...s.matchAll(/\bfunction ([A-Za-z_$][\w$]*)\s*\(/g)].map((m) => m[1]));
  const fC = fnames(VC), fO = fnames(OLDB), lostFn = [...fC].filter((x) => !fO.has(x));
  ok(fC.has(ANCH.replace('function ', '')) && !fO.has(ANCH.replace('function ', '')) && lostFn.length > fC.size * 0.25,
     '★★⑦i 대조군 — **옛 "블록 먼저" 판이라면 파일을 삼킨다**: ⑦h 앵커(`' + ANCH + '`)가 사라지고 함수 정의의 1/4 넘게가 사라진다(이 검사가 지키는 것이 그것이다)',
     `사라진 함수 ${lostFn.length}/${fC.size} · 코드 글자 옛 ${nw(OLDB)} : 정본 ${nw(VC)}`);
  console.log('    접점: codeOnly · acorn · onComment · code-only.js · villages.js:20');
}

// ── ⑧ 판정 자리에 **벽시계가 없다** [T185 2026-09-12] ──────────────────────────
//
// ★★족보 ⑩ 의 병: 하네스가 **정해진 초를 자고** 그 뒤에 판정한다. 조용한 판에서 고른 수라
//   러너 안(2코어 · 열 몇 종이 같이 돈다)에서는 안 선다. 09-12 야간 전수가 낸 셋이 전부 그 병이었다:
//     · `test-route-persist ⑦d` — 하네스가 `/health` 응답 간격을 재고 **1500ms** 문턱 → 러너 1506ms(6ms 차)
//     · `e2e-emptystart warp` — 텔레포트 뒤 **900ms** 자고 한 번 본다 × 20 → 예산 소진 → "도착" 전제 빨강
//     · `e2e-events ensureBoard` — **시도 횟수**로 예산(회당 ~1.8초) → 게임일이 덜 흘러 EMA 미성숙
//   셋 다 판정은 그대로 두고 **증인**만 바꿨다(서버 루프 히스토그램 · 서버 권위 좌표 · 게임일).
//
// ★이 검사가 지키는 것: **`ok(...)` 의 조건에 벽시계 수가 직접 들어가지 않는다.**
//   `sleep` 자체는 못 없앤다(입력을 쏘고 세계가 한 틱 도는 것을 기다리는 건 정당하다) —
//   막는 것은 **잰 시간을 판정의 근거로 삼는 것**이다.
console.log('\n⑧ 판정 자리에 벽시계 0 [T185]');
{
  // ★★★[T322 2026-09-19] **이름 그물 → 선언 추적.** 종전 그물은 이름 일곱 개였다
  //   (`hcMax|elapsed|took|dur|durMs|waitMs|ms`) — 의미가 아니라 **철자**를 알던 자다. 그래서
  //   T314 가 손으로 다시 세니 155개에 넷이 있었고 **그 자는 하나도 못 봤다**(`stallAtMs` 같은 이름).
  //   ⇒ 값이 **시간에서 나왔는지**를 선언까지 따라간다: `Date.now()`/`performance.now()` 가 든
  //     선언·대입의 이름을 모으고(그 이름으로 다시 대입되면 그것도), 그 이름이나 시간 식 자체가
  //     `ok(...)` 조건에서 **상수(≥100)** 와 견주어지면 잡는다.
  //   ★**단가는 봐준다 — 이름이 아니라 모양으로.** 시간 식이 **센 수로 나뉘어** 있으면(`/ N` ·
  //     N 이 상수가 아님) 그건 "한 번에 얼마"라 부하에 덜 흔들린다(PM 이 `test-resource-index`
  //     의 `per < 2000` 을 일부러 남긴 그 이유다). 봐주되 **표에 적는다** — 숨기지 않는다.
  const acornL = require(path.join(ROOT, 'node_modules', 'acorn'));
  const isTimeCall = (n) => !!(n && n.type === 'CallExpression' && n.callee && n.callee.type === 'MemberExpression'
    && n.callee.object && n.callee.property
    && ((n.callee.object.name === 'Date' && n.callee.property.name === 'now')
     || (n.callee.object.name === 'performance' && n.callee.property.name === 'now')));
  const anyIn = (n, pred) => { let f = false; (function w(x) { if (f || !x || typeof x !== 'object') return;
    if (Array.isArray(x)) { for (const y of x) w(y); return; }
    if (pred(x)) { f = true; return; }
    for (const k of Object.keys(x)) { if (k === 'type' || k === 'start' || k === 'end') continue; w(x[k]); } })(n); return f; };
  // 센 수로 나뉘었나 — `(…) / N` 에서 N 이 상수가 아니면 단가다(상수로 나눈 건 단위 환산일 뿐이다).
  const perUnit = (n) => anyIn(n, (x) => x.type === 'BinaryExpression' && x.operator === '/'
    && x.right && !(x.right.type === 'Literal' && typeof x.right.value === 'number'));
  const hits = [], rates = [];
  for (const f of fs.readdirSync(SCRIPTS).filter((x) => /^(test|e2e)-.*\.js$/.test(x))) {
    const src = fs.readFileSync(path.join(SCRIPTS, f), 'utf8');
    let ast; try { ast = acornL.parse(src, { ecmaVersion: 2022, allowHashBang: true }); } catch (e) { continue; }
    // ① 시간에서 나온 이름 모으기 — **직접 판만** 잇는다(`… Date.now() …` 이 그 선언 안에 있다).
    //   ⚠한 다리 건너("시간 이름을 쓴 식")까지 이으면 **이름이 겹쳐서** 엉뚱한 걸 문다:
    //     첫 판이 그렇게 돌았다가 `bDist vs 140`(거리) · `t vs 100`(온도) 같은 거짓 넷을 물었다 —
    //     이 자는 스코프를 모르고 파일 전체의 이름을 한 통에 담기 때문이다(`t` 가 한 파일에 둘이면 끝).
    //   ⇒ 직접 판만 잇는다. T314 가 손으로 센 넷은 전부 직접 판이라 **잡는 집합은 그대로**고,
    //     거짓은 0 이 된다. 못 보는 것: `const secs = ms / 1000` 처럼 **한 다리 건넌 이름**(표에 적었다).
    const timeName = new Map();   // 이름 → 단가인가
    (function w(n) { if (!n || typeof n !== 'object') return;
      if (Array.isArray(n)) { for (const x of n) w(x); return; }
      let id = null, init = null;
      if (n.type === 'VariableDeclarator' && n.id && n.id.type === 'Identifier') { id = n.id.name; init = n.init; }
      if (n.type === 'AssignmentExpression' && n.left && n.left.type === 'Identifier') { id = n.left.name; init = n.right; }
      if (id && init && anyIn(init, isTimeCall) && !timeName.has(id)) timeName.set(id, perUnit(init));
      for (const k of Object.keys(n)) { if (k === 'type' || k === 'start' || k === 'end') continue; w(n[k]); } })(ast);
    // ② `ok(...)` 첫 인자 안에서 "시간값 vs 상수(≥100)"
    const line = (pos) => src.slice(0, pos).split('\n').length;
    (function walk(n, inOk) {
      if (!n || typeof n !== 'object') return;
      if (Array.isArray(n)) { for (const x of n) walk(x, inOk); return; }
      if (n.type === 'CallExpression' && n.callee && n.callee.name === 'ok') {
        // 첫 인자(판정 조건)만 본다 — 셋째 인자(설명)에는 시간이 있어도 된다
        walk(n.arguments[0], true);
        for (const a of n.arguments.slice(1)) walk(a, false);
        return;
      }
      if (inOk && n.type === 'BinaryExpression' && ['<', '<=', '>', '>='].indexOf(n.operator) >= 0) {
        const side = [n.left, n.right];
        const t = side.find((x) => x && ((x.type === 'Identifier' && timeName.has(x.name)) || anyIn(x, isTimeCall)));
        const lit = side.find((x) => x && x.type === 'Literal' && typeof x.value === 'number' && x.value >= 100);
        if (t && lit) {
          const nm = t.type === 'Identifier' ? t.name : '<식>';
          const rate = t.type === 'Identifier' ? timeName.get(t.name) : perUnit(t);
          (rate ? rates : hits).push(`${f}:${line(n.start)} ${nm}vs${lit.value}`);
        }
      }
      for (const k of Object.keys(n)) { if (k === 'type' || k === 'start' || k === 'end') continue; walk(n[k], inOk); }
    })(ast, false);
  }
  ok(hits.length === 0, '★★⑧a **판정 조건에 "하네스가 잰 시간 vs 상수" 가 없다**(족보 ⑩ — 러너에서만 빨개지는 병)',
     hits.length ? hits.slice(0, 4).join(' · ') : `${fs.readdirSync(SCRIPTS).filter((x) => /^(test|e2e)-.*\.js$/.test(x)).length}개 훑음 · 0건`);
  // ★자명 통과 금지 — **같은 자**(위 함수가 아니라 같은 규칙)로 미끼 셋을 재서 셋이 갈리는지 본다.
  //   ⓐ 총 시간 vs 상수 → 잡아야 한다 · ⓑ 단가(센 수로 나눔) vs 상수 → 봐줘야 한다 ·
  //   ⓒ 시간 vs 시간(상수 없음) → 안 잡아야 한다. 셋이 안 갈리면 위 0건은 아무것도 안 증명한다.
  const bait = (src) => {
    const ast = acornL.parse(src, { ecmaVersion: 2022 });
    const tn = new Map();
    (function w(n) { if (!n || typeof n !== 'object') return;
      if (Array.isArray(n)) { for (const x of n) w(x); return; }
      let id = null, init = null;
      if (n.type === 'VariableDeclarator' && n.id && n.id.type === 'Identifier') { id = n.id.name; init = n.init; }
      if (id && init && anyIn(init, isTimeCall) && !tn.has(id)) tn.set(id, perUnit(init));
      for (const k of Object.keys(n)) { if (k === 'type' || k === 'start' || k === 'end') continue; w(n[k]); } })(ast);
    let hit = 0, rate = 0;
    (function walk(n, inOk) { if (!n || typeof n !== 'object') return;
      if (Array.isArray(n)) { for (const x of n) walk(x, inOk); return; }
      if (n.type === 'CallExpression' && n.callee && n.callee.name === 'ok') { walk(n.arguments[0], true); return; }
      if (inOk && n.type === 'BinaryExpression' && ['<', '<=', '>', '>='].indexOf(n.operator) >= 0) {
        const side = [n.left, n.right];
        const t = side.find((x) => x && ((x.type === 'Identifier' && tn.has(x.name)) || anyIn(x, isTimeCall)));
        const lit = side.find((x) => x && x.type === 'Literal' && typeof x.value === 'number' && x.value >= 100);
        if (t && lit) { if (t.type === 'Identifier' ? tn.get(t.name) : perUnit(t)) rate++; else hit++; }
      }
      for (const k of Object.keys(n)) { if (k === 'type' || k === 'start' || k === 'end') continue; walk(n[k], inOk); } })(ast, false);
    return { hit, rate };
  };
  const bTotal = bait('const t0 = Date.now(); const spent = Date.now() - t0; ok(spent <= 1500, "x");');
  const bRate  = bait('const t0 = Date.now(); const each = (Date.now() - t0) / n; ok(each < 2000, "x");');
  const bPair  = bait('const t0 = Date.now(); const a = Date.now() - t0; const b = Date.now(); ok(a <= b, "x");');
  ok(bTotal.hit === 1 && bTotal.rate === 0, '★⑧b 자명 통과 금지 ⓐ — **총 시간 vs 상수**를 넣으면 잡는다(이름은 아무거나)', `잡음 ${bTotal.hit}`);
  ok(bRate.hit === 0 && bRate.rate === 1, '★⑧b 자명 통과 금지 ⓑ — **단가**(센 수로 나눔)는 봐주고 표로만 센다', `단가 ${bRate.rate}`);
  ok(bPair.hit === 0 && bPair.rate === 0, '★⑧b 자명 통과 금지 ⓒ — **시간 vs 시간**(상수 없음)은 안 문다', `잡음 ${bPair.hit}`);
  console.log(`    [표] 단가로 봐준 단정 ${rates.length}건${rates.length ? ' — ' + rates.join(' · ') : ''}`);
  // ── [T322] **둘째 모양 — 예산형**(시도 횟수 × 잠). 판정문에 상수가 없어 위 자는 못 본다 ──────
  //   `for (i < N) { … sleep(M) }` 의 `N×M` 이 사실상 마감액이고, 다 돌면 **그 다음 `ok` 가 빨개진다**.
  //   09-18 야간의 `e2e-conn ②` 가 `60×400ms = 24초` 였고 보고에 적힌 수가 "24초 경과" 다.
  //   ⚠**판정하지 않는다 — 경고다.** 이 모양은 하네스의 표준 관용구라(재시도도 같은 꼴) 전수를 막으면
  //     쓸 수 있는 자가 없다. 큰 것만 이름을 불러 다음 카드가 고르게 둔다.
  {
    const BIG = 10000;   // 표의 수 — 판정에 안 든다
    const budgets = [];
    for (const f of fs.readdirSync(SCRIPTS).filter((x) => /^(test|e2e)-.*\.js$/.test(x))) {
      const src = fs.readFileSync(path.join(SCRIPTS, f), 'utf8');
      let ast; try { ast = acornL.parse(src, { ecmaVersion: 2022, allowHashBang: true }); } catch (e) { continue; }
      (function w(n) { if (!n || typeof n !== 'object') return;
        if (Array.isArray(n)) { for (const x of n) w(x); return; }
        if (n.type === 'ForStatement' && n.test && n.test.type === 'BinaryExpression'
            && n.test.right && n.test.right.type === 'Literal' && typeof n.test.right.value === 'number') {
          let ms = 0;
          anyIn(n.body, (x) => { if (x.type === 'CallExpression' && x.callee && x.callee.name === 'sleep'
              && x.arguments[0] && x.arguments[0].type === 'Literal' && typeof x.arguments[0].value === 'number') ms = Math.max(ms, x.arguments[0].value); return false; });
          const total = n.test.right.value * ms;
          if (total >= BIG) budgets.push({ s: `${f}:${src.slice(0, n.start).split('\n').length}`, t: total });
        }
        for (const k of Object.keys(n)) { if (k === 'type' || k === 'start' || k === 'end') continue; w(n[k]); } })(ast);
    }
    budgets.sort((a, b) => b.t - a.t);
    console.log(`    [표·경고] 예산형(시도×잠) ${(BIG / 1000) | 0}초 이상 ${budgets.length}자리 — 판정 아님`
      + (budgets.length ? '\n      ' + budgets.slice(0, 8).map((b) => `${b.s} ${(b.t / 1000).toFixed(0)}초`).join(' · ') : ''));
  }

  // ── ⑧c **입장 기다리기는 정본 하나다** [T214 2026-09-12] ─────────────────────
  //   T140 이 `fixture-clock.waitInWorld` 를 세우며 적었다: *"두 하네스 모두 `for (i<60) sleep(500)`
  //   = 30초로 잘라 놓았는데, 부하가 있으면 그 안에 못 들어온다 … 늦는 것과 안 되는 것은 다른 일이다."*
  //   그런데 **사본이 더 있었다**: `e2e-downed`(러너에서 `[A] 존 입장` 빨강 → 뒤가 줄줄이 무너졌다 ·
  //   단독 35/0) · `e2e-hp`(같은 30초 · 아직 안 걸렸을 뿐) · `e2e-verbs`(제 손으로 180초).
  //   ⇒ **제 손으로 `__inWorld` 폴링 루프를 세우지 않는다.** 한 번 읽어 판정하는 것은 그대로 둔다 —
  //     막는 것은 **기다리는 방식의 사본**이다(⑦a 가 `codeOnly` 에 건 것과 같은 규약).
  //   ※`scripts/fixture-clock.js` 는 `test-*`·`e2e-*` 가 아니라 이 훑기에 안 든다 — 정본은 거기 하나다.
  {
    const hasTok = (n, w) => { let f = false; (function g(x) { if (f || !x || typeof x !== 'object') return;
      if (Array.isArray(x)) { for (const y of x) g(y); return; }
      if ((x.type === 'Identifier' && x.name === w) || (x.type === 'Literal' && x.value === w)) { f = true; return; }
      for (const k of Object.keys(x)) { if (k === 'type' || k === 'start' || k === 'end') continue; g(x[k]); } })(n); return f; };
    const LOOP = /^(For|While|DoWhile|ForOf|ForIn)Statement$/;
    const scan = (src) => { const out = [];
      let ast; try { ast = acornL.parse(src, { ecmaVersion: 2022, allowHashBang: true }); } catch (e) { return out; }
      (function w(n) { if (!n || typeof n !== 'object') return;
        if (Array.isArray(n)) { for (const x of n) w(x); return; }
        if (LOOP.test(n.type) && hasTok(n, '__inWorld')) out.push(src.slice(0, n.start).split('\n').length);
        for (const k of Object.keys(n)) { if (k === 'type' || k === 'start' || k === 'end') continue; w(n[k]); } })(ast);
      return out; };
    const copies = [];
    const hFiles = fs.readdirSync(SCRIPTS).filter((x) => /^(test|e2e)-.*\.js$/.test(x));
    for (const f of hFiles) for (const ln of scan(fs.readFileSync(path.join(SCRIPTS, f), 'utf8'))) copies.push(`${f}:${ln}`);
    ok(fs.existsSync(path.join(SCRIPTS, 'fixture-clock.js')), '⑧c [전제] 정본 파일이 실제로 있다(없으면 아래가 자명 통과다)');
    ok(copies.length === 0, '★★⑧c **입장 기다리기 사본 0** — `__inWorld` 폴링 루프를 제 손으로 안 세운다(정본 `fixture-clock.waitInWorld`)',
       copies.length ? copies.slice(0, 4).join(' · ') : `${hFiles.length}개 훑음 · 사본 0`);
    // 자명 통과 금지 — 같은 자로 사본 한 루프를 넣으면 잡는다(조각을 이어 만든다 · 제 소스 자기 일치 금지 · T143)
    const bait = 'async function f(pg){ for (let i = 0; i < 60 && !(await pg.evaluate(() => !!(window.'
      + ['__in', 'World'].join('') + ' && window.' + ['__in', 'World'].join('') + '()))); i++) await sleep(500); }';
    ok(scan(bait).length === 1, '★⑧c 자명 통과 금지 — 같은 자로 **폴링 루프 한 줄을 되살리면 잡는다**', `미끼 ${scan(bait).length}건`);
  }
  console.log('    접점: fixture-clock · __e2e_clock · __evGameDay · __getSrvAbs · /perf loop · ok()');
}

// ── ⑨ 야간 여러 밤 — **무거운 하네스는 묶음을 하나 단다** [T220 · 셋으로 T238] ──────
//
//   왜: 이 상자에서 e2e 48종만 **4시간 4분**이다(T220 실측 · 종별 표는 보고에). 야간 창은
//   3h39m~3h43m 이라 09-12 는 108종 · 09-13 은 112종까지밖에 못 닿았다(미측정 35 → 31 · 전부 e2e).
//   ⇒ e2e 를 소요로 **균등 두 묶음**(`// @nightly A` · `// @nightly B`)으로 갈라 이틀에 나눠 돈다.
//   ★러너는 한 글자도 안 고쳤다 — `--list` 가 이미 태그를 인자로 받는다(T104 의 `@pixel` 문법 그대로).
//
//   이 검사가 지키는 것: **새 e2e 가 표식 없이 들어오면 여기서 빨개진다.** 표식이 없으면
//   `nightly-split.sh` 가 그것을 "단위"로 보고 **매일** 돌린다 — 무거운 것이 매일 돌면 창이 다시 넘친다.
//   그건 조용히 넘어가는 종류의 잘못이라(아무도 안 죽는다) 자가 검사로 잡는다.
console.log('\n⑨ 야간 여러 밤 — e2e 는 묶음을 하나 단다 [T220 · 셋 T238]');
{
  // ★[T238 2026-09-13] 묶음이 **둘일 필요가 없다** — 이 자는 글자를 안 박고 **몇 개를 달았나**만 센다.
  //   (T220 은 A·B 만 봤다. #25 가 세 묶음으로 갈리면서 그 자가 낡았다 — 넷이 돼도 여기는 안 고친다.)
  const RE_REG = /^\/\/ @regress([\s]|$)/m;
  const RE_NIGHT = /^\/\/ @nightly ([A-Z])([\s]|$)/gm;
  const tagsOf = (src) => { const out = []; let m; RE_NIGHT.lastIndex = 0;
    while ((m = RE_NIGHT.exec(src))) out.push(m[1]); return out; };
  const e2e = fs.readdirSync(SCRIPTS).filter((x) => /^e2e-.*\.js$/.test(x))
    .map((f) => ({ f, src: fs.readFileSync(path.join(SCRIPTS, f), 'utf8') }))
    .filter((x) => RE_REG.test(x.src));
  const none = [], many = [], seen = {};
  for (const x of e2e) {
    const g = tagsOf(x.src);
    if (g.length === 0) none.push(x.f);
    else if (g.length > 1) many.push(`${x.f}(${g.join('')})`);
    else seen[g[0]] = (seen[g[0]] | 0) + 1;
  }
  const gk = Object.keys(seen).sort();
  ok(e2e.length >= 40, '⑨ [전제] `@regress` 를 단 e2e 가 실제로 여럿이다(0 이면 아래가 자명 통과다)', `${e2e.length}개`);
  ok(none.length === 0, '★★⑨a **`@regress` e2e 는 전부 `@nightly <글자>` 를 단다**(안 달면 매일 돌아 창이 넘친다)',
     none.length ? none.slice(0, 5).join(' ') : `${e2e.length}개 훑음 · 표식 없는 것 0 · 묶음 ${gk.map((k) => k + ':' + seen[k]).join(' ')}`);
  ok(many.length === 0, '★⑨b **둘 이상**을 단 하네스 0 (그러면 한 바퀴에 두 번 돈다)',
     many.length ? many.join(' ') : '0건');
  ok(gk.length >= 2, '⑨c 묶음이 실제로 둘 이상이다(하나면 나눈 것이 아니다)', `${gk.length}개 ${gk.join('')}`);
  // 자명 통과 금지 — 같은 자로 표식 없는 소스·둘 단 소스를 재면 각각 답한다(조각을 이어 만든다)
  const baitNone = ['// @reg', 'ress\n'].join('') + 'const x = 1;\n';
  const baitTwo = ['// @reg', 'ress\n'].join('') + ['// @night', 'ly A\n'].join('') + ['// @night', 'ly C\n'].join('');
  ok(RE_REG.test(baitNone) && tagsOf(baitNone).length === 0,
     '★⑨ 자명 통과 금지 — 표식 없는 소스를 같은 자로 재면 **없다고 답한다**');
  ok(tagsOf(baitTwo).join('') === 'AC',
     '★⑨ 자명 통과 금지 — 둘 단 소스를 같은 자로 재면 **둘 다 잡는다**', tagsOf(baitTwo).join(''));
  console.log('    접점: run-regress.sh --list · nightly-split.sh · @nightly');
}

// ── ⑩ **서버 기동 증인은 "내가 띄운 아이의 입"이다** [T344 2026-09-21] ──────────
//   ★왜. 하네스가 central 을 띄운 뒤 "떴나"를 확인하는 법이 셋 있었다:
//     ⓐ `sleep(2500)` — 예산형. 모자라면 그 다음 줄(`page.goto`)이 대신 죽는다. (T344 가 열셋 고쳤다)
//     ⓑ `waitHttp(/zones)` — **더 깊은 자명 통과**다. T344 실측:
//        앞 판 central 이 포트를 쥔 채면 새 central 은 `EADDRINUSE` 로 즉시 죽는데(종료코드 1 · `boot()`은
//        stderr 를 안 본다), `waitHttp` 는 **앞 판의 central** 에게 200 을 받고 "기동" 이라 답한다.
//        앞 판이 내려가면 `page.goto` → `net::ERR_CONNECTION_REFUSED`(한가한 상자에서 두 번 재현).
//        즉 **포트가 답하는 것은 내 서버가 떴다는 증인이 아니다.**
//     ⓒ 아이가 제 `listen` 콜백에서 찍는 줄(`central server up on`) — 남의 서버로는 만들 수 없는 증거.
//     ⓓ **지역 사본** — `waitUp(child, url)` 이라는 같은 이름의 다른 함수 셋이 있었다(T344 표가 이것을
//        "맹목 잠"으로 잘못 묶었다 · T349 가 정정). 아이의 죽음은 보지만 **성공 판정은 여전히 포트**라
//        한 바퀴 안에서 `_died` 가 아직 안 찍힌 채 `fetch` 가 남의 200 을 받으면 그대로 통과한다.
//   ★[T349 2026-09-21] 서른여덟을 정본으로 옮겨 **포트 0 · 사본 0 · 맹목 0** 이 됐다 ⇒ 표를 **판정으로** 굳힌다.
//     (0 이 된 뒤에도 표를 계속 찍는다 — 수가 다시 오르면 눈에 보이게.)
{
  const GATE = { own: [], port: [], copy: [], blind: [] };
  for (const f of fs.readdirSync(SCRIPTS).filter((x) => /^(test|e2e)-.*\.js$/.test(x))) {
    const src = fs.readFileSync(path.join(SCRIPTS, f), 'utf8');
    if (!/boot\((?:'central'|'central\.js'|path\.join\(ROOT, 'server', 'central)/.test(src)) continue;
    if (/FB\.waitUp\(/.test(src)) GATE.own.push(f);
    else if (/waitHttp\(`http:\/\/localhost:\$\{CPORT\}\/zones`\)/.test(src)) GATE.port.push(f);
    else if (/(?:async )?function waitUp\(|const waitUp = /.test(src)) GATE.copy.push(f);
    else GATE.blind.push(f);
  }
  ok(GATE.own.length > 0, '⑩ [전제] 기동 정본(`fixture-boot.waitUp`)을 쓰는 하네스가 실제로 있다(0 이면 아래가 자명 통과다)',
     `${GATE.own.length}개`);
  ok(fs.existsSync(path.join(SCRIPTS, 'fixture-boot.js')), '⑩ [전제] 정본 파일이 있다');
  // ★★[T355 2026-09-22] **존 갈래도 센다.** 존은 하네스마다 세계가 다르므로(다른 DB·다른 래퍼)
  //   남의 존에 붙으면 central 보다 더 나쁘다 — 세계가 통째로 바뀐 채로 잰다.
  {
    let zport = 0; const zbad = [];
    for (const f of fs.readdirSync(SCRIPTS).filter((x) => /^(test|e2e)-.*\.js$/.test(x))) {
      const src = fs.readFileSync(path.join(SCRIPTS, f), 'utf8');
      const m = src.match(/waitHttp\(`http:\/\/localhost:\$\{\w+\}\/health`/g);
      if (m) { zport += m.length; zbad.push(`${f}(${m.length})`); }
    }
    // ★[T355] **X 하나는 이름으로 허용한다** — `test-war-world` 는 존 출력을 파일로 받아
    //   (`['ignore', out, out]`) `child.stdout` 이 null 이다. 파이프로 바꾸면 전쟁 로그가 사라진다.
    //   ⇒ 게이트는 "0" 이 아니라 **X 표와 수가 맞는 것**이다(카드 T355 규약).
    const XOK = ['test-war-world.js(1)'];
    const left = zbad.filter((x) => XOK.indexOf(x) < 0);
    ok(left.length === 0, '★★⑩c 존 기동도 **아이의 입**으로 기다린다 — 표에 적은 X 말고 남은 자리 0',
       `남은 자리 ${zport} · 허용 X ${XOK.join(' ')}${left.length ? ' · ★표에 없는 것 ' + left.join(' ') : ''}`);
  }
  ok(GATE.port.length === 0 && GATE.copy.length === 0 && GATE.blind.length === 0,
     '★★⑩ central 을 띄우는 하네스는 **전부 아이의 입**으로 기다린다 — 포트 응답·지역 사본·맹목 잠 0',
     `정본 ${GATE.own.length} · 포트 ${GATE.port.length} · 사본 ${GATE.copy.length} · 맹목 ${GATE.blind.length}`
     + (GATE.port.length ? ` · 포트: ${GATE.port.join(' ')}` : '')
     + (GATE.copy.length ? ` · 사본: ${GATE.copy.join(' ')}` : '')
     + (GATE.blind.length ? ` · 맹목: ${GATE.blind.join(' ')}` : ''));
  // ★자명 통과 금지 — 같은 자로 네 모양 미끼를 재면 **각각 다르게** 답한다(글자를 조각내 자기 자신을 안 문다)
  const B = (x) => "boot('cent" + "ral', x); " + x;
  const bOwn  = B("await FB.wait" + "Up(c, /up/);");
  const bPort = B("await waitHttp(`http://localhost:${CPORT}/zones`);");
  const bCopy = B("async function wait" + "Up(p, url) { }");
  const bBlind= B("await sleep(2500);");
  const cls = (src) => /FB\.waitUp\(/.test(src) ? 'own'
    : /waitHttp\(`http:\/\/localhost:\$\{CPORT\}\/zones`\)/.test(src) ? 'port'
    : /(?:async )?function waitUp\(|const waitUp = /.test(src) ? 'copy' : 'blind';
  const got = [cls(bOwn), cls(bPort), cls(bCopy), cls(bBlind)].join(',');
  ok(got === 'own,port,copy,blind', '★⑩ 자명 통과 금지 — 네 모양 미끼를 같은 자로 재면 **각각 다르게** 답한다', got);
  // ★★[T349] **입을 열어 줬나.** 증인이 아이가 찍는 줄이므로 `stdio` 가 통째로 'ignore' 면
  //   정본이 들을 수가 없다 — 이 카드가 `test-doors` 에서 실제로 물었다(`✗ ⓪ central 기동` 인데
  //   나머지 62문은 전부 통과 = 세계는 떠 있었다. 자가 눈이 먼 것이지 세계가 안 선 게 아니다).
  {
    // ★[T355] **자를 좁혔다.** 종전엔 "파일 어딘가에 pipe 가 있으면 통과"라 `test-doors` 가
    //   central 만 열고 **존은 막힌 채** 통과했다(이 카드가 물었다 — `✗ ⓪ zone 기동` · 문 19개 0).
    //   ⇒ 기본이 통째로 'ignore' 인 파일에서는 **정본에 먹이는 boot 하나하나**가 pipe 를 줘야 한다.
    const mute = GATE.own.filter((f) => {
      const src = fs.readFileSync(path.join(SCRIPTS, f), 'utf8');
      if (!/stdio:\s*(?:io \|\| )?\['ignore',\s*'ignore',\s*'ignore'\]/.test(src)) return false;
      for (const m of src.matchAll(/const (_\w+) = boot\(([\s\S]*?)\);\n/g)) {
        if (!new RegExp(`FB\\.waitUp\\(${m[1]}\\b`).test(src)) continue;
        if (!/'pipe'/.test(m[2])) return true;
      }
      return false;
    });
    ok(mute.length === 0, '★★⑩b 정본을 쓰는 하네스는 아이의 **입이 열려 있다** — `stdio` 가 통째로 ignore 면 못 듣는다',
       `${GATE.own.length}개 훑음 · 입 막힌 것 ${mute.length}${mute.length ? ' — ' + mute.join(' ') : ''}`);
  }
  console.log(`    [표] central 기동 증인 — **아이의 입 ${GATE.own.length}** · 포트 응답 ${GATE.port.length} · 지역 사본 ${GATE.copy.length} · 맹목 잠 ${GATE.blind.length}`);
  console.log('    접점: fixture-boot.waitUp · EADDRINUSE · central server up on · CPORT 3010');
}

// ── ⑪ **기다림의 `fetch` 에는 마감이 있다** [T349 2026-09-21] ─────────────────
//   ★왜. 09-20 밤 `e2e-events`·`e2e-winter` 가 **RC=124(2,400초)** 로 잘렸는데 단독은 76~82초다.
//   예산을 다 더해도 318초·510초라 2,400 이 안 나온다 ⇒ **합이 아니라 한 곳이 안 돌아온 것**이다.
//   이 카드가 쟀다: 접속은 받되 **아무 답도 안 하는** 서버에 `await fetch(url, { signal: AbortSignal.timeout(5000) })` 을 걸면
//   **120초가 지나도 안 돌아오고 안 던진다**(Node 의 fetch 에는 기본 마감이 없다).
//   그러면 `waitHttp(url, tries)` 의 `tries` 는 **무의미하다** — 다음 바퀴로 못 간다.
//   끊는 것은 오직 러너의 `timeout 2400` 이고, 그게 RC=124 다.
//   ⇒ 기다림 루프의 `fetch` 에는 마감을 단다. 던지면 `catch` 가 받고 **다음 바퀴가 돈다**(재시도 정상 동작).
//   ⚠이 자는 **기다림 루프**만 본다(`if (r.ok) return true`). 한 번 읽고 마는 `jget` 류는 아직 표다.
{
  let loops = 0, naked = 0; const bad = [];
  const LOOP = /try \{ const r = await fetch\((u|url)([\s\S]*?)\); if \(r\.ok\) return true; \} catch/g;
  for (const f of fs.readdirSync(SCRIPTS).filter((x) => /^(test|e2e)-.*\.js$/.test(x))) {
    const src = fs.readFileSync(path.join(SCRIPTS, f), 'utf8');
    let m; LOOP.lastIndex = 0;
    while ((m = LOOP.exec(src))) { loops++; if (!/AbortSignal\.timeout\(/.test(m[2])) { naked++; if (bad.indexOf(f) < 0) bad.push(f); } }
  }
  ok(loops > 0, '⑪ [전제] 기다림 루프가 실제로 있다(0 이면 아래가 자명 통과다)', `${loops}자리`);
  ok(naked === 0, '★★⑪ **기다림의 `fetch` 에 마감이 있다** — 없으면 한 번 걸릴 때 `tries` 가 무의미해진다',
     `${loops}자리 훑음 · 마감 없는 것 ${naked}${bad.length ? ' — ' + bad.slice(0, 5).join(' ') : ''}`);
  // ★자명 통과 금지 — 마감을 뗀 미끼를 같은 자로 재면 **잡는다**(글자를 조각내 자기 자신을 안 문다)
  const bait = "try { const r = await " + "fetch(url); if (r.ok) return true; } catch";
  const good = "try { const r = await " + "fetch(url, { signal: AbortSignal.timeout(5000) }); if (r.ok) return true; } catch";
  const hit = (src) => { const R = new RegExp(LOOP.source); const m2 = R.exec(src); return m2 ? !/AbortSignal\.timeout\(/.test(m2[2]) : null; };
  ok(hit(bait) === true && hit(good) === false,
     '★⑪ 자명 통과 금지 — 마감 뗀 미끼는 **잡고**, 마감 단 미끼는 안 문다', `${hit(bait)} / ${hit(good)}`);
  // ★★[T355 2026-09-22] **단발 `fetch` 도 센다**(`jget` 류 · 한 번 읽고 마는 자리).
  //   기다림 루프가 아니라 한 번 실패하면 `null` 이 되므로 2,400초를 만들진 않지만,
  //   **돌아오지도 던지지도 않으면** 그 자리에서 영영 멈추는 것은 같다(T349 실측).
  //   값은 T349 가 쓴 5000 그대로다 — 새 수 0.
  {
    // ★★[T355] **받을 자리가 있는 단발만 판정한다.** 마감을 달면 느린 판이 **던진다** —
    //   `catch` 가 있는 자리는 지금의 `null` 경로로 떨어져 판정이 안 바뀌지만, 받을 자리가 없는
    //   자리는 **초록이 크래시로 바뀐다**(이 카드가 `test-tick-slicer` 에서 실제로 물었다:
    //   부하 픽스처 아래 존의 `/perf` 가 5초를 넘겨 `TimeoutError` 로 하네스가 죽었다).
    //   ⇒ 받을 자리 없는 단발은 **표로만 센다**(회부). 그 자리에 마감을 달려면 호출부에
    //     받을 자리를 먼저 만들어야 하고, 그건 이 카드의 제품 0 범위 밖이다.
    const NAKED = /await fetch\((?![^)]*AbortSignal\.timeout)[^,()]*(?:\([^()]*\)[^,()]*)*\)/g;
    let naked = 0, loose = 0; const bad = [], looseF = [];
    for (const f of fs.readdirSync(SCRIPTS).filter((x) => /^(test|e2e)-.*\.js$/.test(x))) {
      const src = fs.readFileSync(path.join(SCRIPTS, f), 'utf8');
      const lines = src.split('\n');
      for (let i = 0; i < lines.length; i++) {
        const mm = lines[i].match(NAKED);
        if (!mm) continue;
        const ctx = lines.slice(Math.max(0, i - 2), i + 1).join('\n');
        const caught = /try \{/.test(ctx) || /\.catch\(/.test(lines[i]) || /catch \(/.test(ctx);
        if (caught) { naked += mm.length; if (bad.indexOf(f) < 0) bad.push(`${f}(${mm.length})`); }
        else { loose += mm.length; if (looseF.indexOf(f) < 0) looseF.push(f); }
      }
    }
    console.log(`    [표] 받을 자리 없는 단발 ${loose}자리 — 마감을 달면 느린 판이 **던진다**(회부)`
      + (looseF.length ? `\n      ${looseF.join(' ')}` : ''));
    // ⚠이 자는 **자기 파일도 훑는다**(`test-` 로 시작한다) — 그래서 판정 문구에 그 모양을 그대로 쓰면
    //   자기 말에 자기가 물린다(실제로 한 번 물렸다 · T304 가 주석의 `Date.now()` 에서 겪은 그 자리).
    //   ⇒ 문구에서는 그 모양을 쓰지 않는다.
    ok(naked === 0, '★★⑪b 받을 자리 있는 단발 `fetch` 에 전부 마감이 있다 — 마감 없는 것 0자리',
       `마감 없는 단발 ${naked}${bad.length ? ' — ' + bad.slice(0, 5).join(' ') : ''}`);
    // ★★[T355] **없는 이름을 죽이고 있지 않은가.** 죽이는 호출을 `try` 로 감싼 자리에서 그 이름이
    //   선언된 적 없으면 `ReferenceError` 를 `catch` 가 통째로 먹고 **서버가 안 죽는다**.
    //   종전엔 안 보였다 — 다음 존이 `EADDRINUSE` 로 죽어도 포트 게이트가 앞 존의 200 을 받았다.
    //   이 카드가 `e2e-cutaway` 에서 실제로 물었고(`✗ zone 기동 (inside)`), 전수로 **19자리**였다.
    //   ⚠이 자도 **자기 파일을 훑는다** — 주석에 그 모양을 그대로 쓰면 자기가 걸린다(이 카드가 두 번 물렸다).
    {
      const dead = [];
      for (const f of fs.readdirSync(SCRIPTS).filter((x) => /^(test|e2e)-.*\.js$/.test(x))) {
        const src = fs.readFileSync(path.join(SCRIPTS, f), 'utf8');
        for (const m of src.matchAll(/try \{ (\w+)\.kill\(/g)) {
          const v = m[1];
          if (v === 'process') continue;
          const declared = new RegExp(`(?:const|let|var|function)\\s+${v}\\b`).test(src)
            || new RegExp(`\\b${v}\\s*=\\s*boot`).test(src);
          if (!declared) dead.push(`${f}:${v}`);
        }
      }
      ok(dead.length === 0, '★★⑩d 죽이는 이름이 **실재한다** — 없는 이름을 죽이면 catch 가 먹고 서버가 안 죽는다',
         `${dead.length}자리${dead.length ? ' — ' + dead.slice(0, 5).join(' ') : ''}`);
    }
    // ★자명 통과 금지 — 마감 뗀 단발 미끼 하나를 같은 자로 재면 **잡는다**(글자를 조각내 자기 자신을 안 문다)
    const baitN = "const j = await " + "fetch(u);";
    const goodN = "const j = await " + "fetch(u, { signal: AbortSignal.timeout(5000) });";
    const hitN = (src) => new RegExp(NAKED.source).test(src);
    ok(hitN(baitN) === true && hitN(goodN) === false,
       '★⑪b 자명 통과 금지 — 마감 뗀 단발은 **잡고**, 마감 단 단발은 안 문다', `${hitN(baitN)} / ${hitN(goodN)}`);
  }
  console.log('    접점: AbortSignal.timeout · waitHttp · jget · run-regress.sh TIMEOUT_SEC=2400 · RC=124');
}

// =============================================================================
// ⑫ 세계 자리에 `Math.random` 0 [T350 2026-09-22 · 주사위 0]
// =============================================================================
// ★왜 — 이 게임의 첫 캐논은 **주사위 금지**(07-12 재민)인데, T340 이 걸음 하나를 세어 보니
//   `decideNpcBehavior` 가 **걸음마다 15번** 굴리고 있었다. 한 번 지운다고 안 돌아오지 않는다 —
//   `Math.random()` 은 타이핑 여섯 자다. ⇒ **정적으로** 건다.
//
// ★예외는 **표에서 유도한다**(T350 §2). 세계를 안 움직이는 자리 셋뿐이다:
//   ⓐ **식별자** — `Math.random().toString(36)`(토큰·pack·npc·anon). 씨로 만들면 재시작마다 **같은 id** 가
//      나서 충돌한다. 세계 상태가 아니다.
//   ⓑ **I/O 지터** — `_nextSaveAt`(저장이 한 순간에 몰리지 않게 흩는다). 세계 상태가 아니다.
//   ⓒ **주입 자리의 기본 가지** — `typeof rnd === 'function' ? rnd : Math.random` 꼴.
//      부르는 자리가 전부 rng 를 넣으면 이 가지는 **죽은 가지**다. 그 '전부' 를 아래 ⑫-b 가 센다.
console.log('\n⑫ 세계 자리에 `Math.random` 0 [T350]');
{
  const CO = require('./code-only.js');
  const SRV = path.join(ROOT, 'server');
  // 표 — 허용되는 꼴과 그 이유(세 줄이 전부다)
  const ALLOW = [
    { why: '식별자', re: /Math\.random\(\)\.toString\(36\)/ },
    { why: 'I/O 지터', re: /_nextSaveAt\s*=/ },
    { why: '주입 자리 기본 가지', re: /(typeof\s+[\w.]+\s*===\s*'function'\s*\)?\s*\?|\(host\s*&&\s*host\.rng\)\s*\|\|)/ },   // 넣은 rng 가 있으면 그걸, 없으면 이 가지
  ];
  const bad = [], seen = { '식별자': 0, 'I/O 지터': 0, '주입 자리 기본 가지': 0 };
  for (const f of fs.readdirSync(SRV).filter((x) => x.endsWith('.js'))) {
    if (f === 'seed-rand.js') continue;                       // 정본 자신 — `Math.random` 을 안 쓴다(아래가 확인)
    const src = CO(fs.readFileSync(path.join(SRV, f), 'utf8'));
    src.split('\n').forEach((L, i) => {
      if (!/Math\.random/.test(L)) return;
      const hit = ALLOW.find((a) => a.re.test(L));
      if (hit) { seen[hit.why] += (L.match(/Math\.random/g) || []).length; return; }
      bad.push(`${f}:${i + 1}`);
    });
  }
  ok(bad.length === 0, '★★⑫-a **`server/` 세계 자리에 `Math.random` 이 없다**(예외 셋은 표에서 유도 — 식별자·I/O 지터·주입 기본 가지)',
     bad.length ? bad.slice(0, 6).join(' · ') : `세계 굴림 0 · 예외 식별자 ${seen['식별자']} · 지터 ${seen['I/O 지터']} · 주입 ${seen['주입 자리 기본 가지']}`);
  // ⓑ 주입 자리의 기본 가지가 **정말 죽었나** — 세계가 부르는 자리가 rng 를 빠뜨리면 여기서 문다
  const zone = CO(fs.readFileSync(path.join(SRV, 'zone.js'), 'utf8'));
  const INJ = [
    { call: 'Specialty.mineChunkRoll(', argN: 2 },
    { call: 'Specialty.mineTypeGuess(', argN: 4 },
    { call: 'PlayerItems.materializeFromVillage(', argN: 3 },
    { call: 'Fishing.plan(', argN: 4 },
    { call: '.oreMineralAt(', argN: 4 },
  ];
  // 주입이 **인수**가 아니라 **초기화 옵션**인 자리 — 야생 생태는 `init({ rng })` 로 받는다
  ok(/Wildlife\.init\(\{\s*\n?\s*rng:\s*_dt,/.test(zone), '⑫-b ★야생 생태에 흐름을 **넣어서** 기동한다(`Wildlife.init({ rng: _dt, … })`)');
  const naked = [];
  for (const it of INJ) {
    let i = 0;
    while ((i = zone.indexOf(it.call, i)) >= 0) {
      const open = i + it.call.length;
      let d = 1, j = open;
      for (; j < zone.length && d > 0; j++) { if (zone[j] === '(') d++; else if (zone[j] === ')') d--; }
      const args = zone.slice(open, j - 1);
      let depth = 0, n = 1;
      for (const ch of args) { if ('([{'.includes(ch)) depth++; else if (')]}'.includes(ch)) depth--; else if (ch === ',' && depth === 0) n++; }
      if (n < it.argN) naked.push(`${it.call}…) 인수 ${n}/${it.argN}`);
      i = open;
    }
  }
  ok(naked.length === 0, '★⑫-b **주입 자리에 rng 를 안 넣고 부르는 자리가 0**(안 넣으면 그 모듈의 `Math.random` 기본 가지로 떨어진다 — T350 이 실제로 둘을 그렇게 찾았다)',
     naked.length ? naked.join(' · ') : `${INJ.length}꼴 전부 채워 부른다`);
  // ⓒ 정본은 `Math.random` 을 안 쓴다
  const seedSrc = CO(fs.readFileSync(path.join(SRV, 'seed-rand.js'), 'utf8'));
  ok(!/Math\.random/.test(seedSrc), '⑫-c 씨 해시 정본(`server/seed-rand.js`)에 `Math.random` 0');
  // ★자명 통과 금지 — 세계 자리 한 줄을 미끼로 넣으면 ⑫-a 의 그 자가 문다(글자를 조각내 자기 자신을 안 문다)
  const bait = '  npc.targetX = npc.x + (Math.' + 'random() - 0.5) * 200;';
  const baitCaught = /Math\.random/.test(bait) && !ALLOW.some((a) => a.re.test(bait));
  const baitOk = '  return Math.' + 'random().toString(36).slice(2, 12);';
  const baitPassed = ALLOW.some((a) => a.re.test(baitOk));
  ok(baitCaught && baitPassed, '★⑫ 자명 통과 금지 — 세계 자리 미끼는 **물고**(걸음 목표), 식별자 미끼는 **보낸다**',
     `세계 미끼 잡힘 ${baitCaught} · 식별자 미끼 통과 ${baitPassed}`);
  console.log(`    [표] server/ 세계 굴림 **0** · 예외 = 식별자 ${seen['식별자']} · I/O 지터 ${seen['I/O 지터']} · 주입 기본 가지 ${seen['주입 자리 기본 가지']}`);
  console.log('    접점: decideNpcBehavior · seed-rand.js · seedOf · makeStream · _t340Rng · test-move-soa');
}

// ── ⑬ **부팅을 시간으로 가정하지 않는다** — 띄운 뒤 첫 기다림이 고정 sleep 인 `@regress` 하네스 0 [T899 2026-10-23] ──
//   ★왜. ⑩ 은 central 을 `boot()` 로 띄우는 test/e2e 만 센다. PM 착지 10-23b `test-car-fast` 는 존을 `spawn` 으로 띄우고
//     고정 `sleep(100000)` 을 기다렸다 — 2코어 상자에서 부팅이 100초를 넘자 날 0 에서 저장해 상황 빨강이 됐다(⑩ 밖).
//   ⇒ `t899-wait-census` 의 자로 **모든 `@regress`** 의 띄우는 자리(spawn · fork · boot · 셸 `node server/… &`)마다 첫 기다림을 본다:
//     준비 증인(`waitUp` · `/health` · 그 파일이 그것으로 만든 손) · 끝 기다림(스스로 닫히는 판의 `exit`) · 두드림(고리 안의 sleep) 은 통과,
//     고정 대기(≥ 1초)가 먼저거나 아무것도 없으면 빨강. 존 기동 상한(`waitUp` 의 `capMs`)도 정본 300초 아래면 빨강(기본 120초 = 느린 상자 부팅 가정).
{
  console.log('\n⑬ 부팅을 시간으로 가정하지 않는다 [T899]');
  const C = require('./t899-wait-census');
  const rows = C.census(SCRIPTS, true);
  const bad = rows.filter((r) => r.first.kind === 'fixed' || r.first.kind === 'none');
  ok(rows.length >= 100, '⑬ [전제] `@regress` 의 서버 띄우는 자리가 실제로 여럿이다(0 이면 아래가 자명 통과다)', `${rows.length}자리 · ${new Set(rows.map((r) => r.file)).size}파일`);
  ok(bad.length === 0, '★★⑬a 서버를 띄운 뒤 **첫 기다림이 준비 증인**이다 — 부팅 시간을 가정한 고정 sleep · 증인 없음 0',
     bad.map((r) => `${r.file}:${r.spawn}(${r.first.kind}${r.first.ms ? ' ' + r.first.ms + 'ms' : ''})`).join(' '));
  const shortCap = [];
  for (const f of fs.readdirSync(SCRIPTS).filter((x) => /\.js$/.test(x))) {
    const src = fs.readFileSync(path.join(SCRIPTS, f), 'utf8');
    if (!/^\/\/ @regress(\s|$)/m.test(src)) continue;
    for (const m of src.matchAll(/waitUp\(\s*\w+\s*,\s*\/zone server up[^/]*\/([^\n]*)/g)) {
      const cap = m[1].match(/capMs:\s*([0-9_]+)/);   // 그 줄 나머지(이름에 괄호 · `${}` 가 들어도)
      if (!cap || +cap[1].replace(/_/g, '') < 300000) shortCap.push(`${f}(${cap ? cap[1] : '기본'})`);
    }
  }
  ok(shortCap.length === 0, '★⑬b 존 기동 상한 = 정본 300초 이상(기본 120초는 느린 상자의 존 부팅을 가정한다)', shortCap.join(' '));
  // ★자명 통과 금지 — 같은 자로 미끼 넷을 재면 **각각 다르게** 답한다(글자를 조각내 자기 자신을 안 문다)
  const S = "const z = spa" + "wn(process.execPath, [path.join(ROOT, 'server', 'zone.js')]);\n";
  const kinds = [S + "const zx = exit" + "Of(z, 600000);\nawait sle" + "ep(100000);\n", S + "await FB.wait" + "Up(z, /zone server up on/, { capMs: 300000 });\n",
    S + "z.on('ex" + "it', (c) => resolve(c));\n", S + "const x = 1;\n",
    S + "while (Date.now() - t0 < NET) { await sle" + "ep(SAMPLE_MS); const p = await perf(port); }\n", S + "await sle" + "ep(SAMPLE_MS);\n"].map((src) => (C.scanSrc('bait.js', src)[0] || { first: {} }).first.kind).join(',');
  ok(kinds === 'fixed,ready,exit,none,poll,none', '★⑬ 자명 통과 금지 — 고정 sleep(PM 10-23b 전 test-car-fast 꼴 — 끝 약속만 잡고 sleep) · 아이의 입 · 끝 기다림 · 맨몸 · 고리 안 `sleep(이름)`(두드림 — T1267) · 고리 밖 `sleep(이름)`(증인 없음) 미끼를 같은 자로 재면 각자 답한다', kinds);
  const K = (k) => rows.filter((r) => r.first.kind === k).length;
  console.log(`    [표] @regress 띄우는 자리 ${rows.length} — 준비 증인 ${K('ready')} · 끝 기다림 ${K('exit')} · 두드림 ${K('poll')} · 고정 대기 ${K('fixed')} · 증인 없음 ${K('none')}`);
  console.log('    접점: t899-wait-census · fixture-boot.waitUp · /health · test-car-fast(PM 10-23b)');
}

// ── ⑭ 판정 자리의 **한글 글자는 제품 소스에 있다** [T1097 2026-11-03] ──────────────
//   T1069(말투 하십시오체) 착지에서 하네스 일곱이 옛 해라체 정규식(`/먹였다/` ↔ "먹였습니다")으로 빨갰고 PM 이 손으로 찾았다(land1038).
//   자 = `lint-harness-words.js`(판정 자리는 위 ② 와 같은 정본 `lib-judge-sites.js`): 그 리터럴 줄이 태어난 판엔 제품 소스(주석 뺀)에 있던 글자가
//   지금 없으면 빨강. 미끼 = `test-lint-harness-words`(가짜 레포 · 말투를 바꾸면 잡고 · 하네스를 고치면 풀린다).
console.log('\n⑭ 판정 글자 ↔ 제품 소스 [T1097]');
{
  const r = require('child_process').spawnSync(process.execPath, [path.join(SCRIPTS, 'lint-harness-words.js')], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26 });
  const out = (r.stdout || '').trim().split('\n'), last = out[out.length - 1] || '';
  ok(r.status === 0 && /^LINT-HARNESS-WORDS PASS · 빨강 0 · /.test(last),
    '★⑭ 판정 자리의 글자가 하네스 밑에서 사라진 것 0 — 태어난 판엔 제품 소스에 있었는데 지금 없는 조각(말투 카드 꼴)',
    r.status === 0 ? last : out.filter((l) => /^  ✗/.test(l)).slice(0, 4).join(' ; ') || last);
}

// ── ⑮ 하네스 포트는 **공용 할당기 하나**로 [T1281 2026-11-12 · T1267 회부 3] ──────────────
//   T1267: 포트를 `기준 + process.pid % M` 으로 고르는 하네스 107곳 — 나란히 돌면 두 하네스가 같은 포트를 잡아 **남의 서버를 읽는다**.
//   ⇒ 정본 `lib-port.js`(장부 하나 · OS 에 묶어 봄). 자 = 주석 뺀 코드(`code-only` 정본)에 `process.pid %` 가 있으면 빨강.
//   포트가 아닌 자리(X 화면 번호 · 계정 이름)는 그 줄에 `lib-port: 포트 아님` 표지를 달고, **표지 단 자리는 아래 표와 맞아야** 한다(표지 남용 금지).
console.log('\n⑮ 하네스 포트 = 공용 할당기 `lib-port` [T1281]');
{
  const CO = require(path.join(SCRIPTS, 'code-only.js'));
  const PID_MOD = new RegExp('process\\.pid\\s*' + '%|\\(\\s*process\\.pid\\b[^;\\n]*?\\)\\s*' + '%');   // ★[T1288] `(process.pid * 7 + …) %` 꼴도(T1281 이 놓친 열) · 정본 `lib-port.js` 제 흩음은 밖
  const MARK = 'lib-port: 포트 ' + '아님';
  const scan = (src) => {
    const code = CO(src).split('\n'), raw = src.split('\n'), hit = [], marked = [];
    code.forEach((L, i) => { if (!PID_MOD.test(L)) return; (raw[i].includes(MARK) ? marked : hit).push(i + 1); });
    return { hit, marked };
  };
  const bad = [], marks = [];
  let users = 0;
  for (const f of fs.readdirSync(SCRIPTS).filter((x) => x.endsWith('.js')).sort()) {
    if (f === 'lib-port.js') continue;   // 정본 제 흩음(`(process.pid * 7919 + …) % span`)은 포트 고르기가 아니다
    const src = fs.readFileSync(path.join(SCRIPTS, f), 'utf8');
    if (src.includes("require('./lib-port')")) users++;
    const r = scan(src);
    r.hit.forEach((n) => bad.push(`${f}:${n}`));
    if (r.marked.length) marks.push(`${f}(${r.marked.length})`);
  }
  ok(fs.existsSync(path.join(SCRIPTS, 'lib-port.js')) && users > 0, '⑮ [전제] 정본 `lib-port.js` 가 있고 그것을 부르는 하네스가 실제로 있다(0 이면 아래가 자명 통과다)', `부르는 파일 ${users}`);
  ok(bad.length === 0, '★★⑮a 포트를 pid 나머지(`pid` 를 `%` 로 자름)로 고르는 자리 0 — `lib-port` 의 `port(key)` · `ports(n, key)` 를 쓴다',
     bad.length ? `${bad.length}곳: ${bad.slice(0, 6).join(' · ')}` : '0');
  const XOK = ['e2e-t1160-promote-key.js(1)'];   // 계정 이름 하나 — ★[T1288] X 화면 번호 둘은 `lib-port.displays` 로 옮겨 표지가 사라졌다(새 화면 번호 표지 = 빨강)
  const extra = marks.filter((x) => !XOK.includes(x)), gone = XOK.filter((x) => !marks.includes(x));
  ok(!extra.length && !gone.length, '★⑮b `lib-port: 포트 아님` 표지는 표에 적은 자리뿐(계정 이름 하나 · X 화면 번호는 `displays`)',
     `표지 ${marks.join(' ')}${extra.length ? ' · ★표에 없는 것 ' + extra.join(' ') : ''}${gone.length ? ' · ★표에서 사라진 것 ' + gone.join(' ') : ''}`);
  // ★자명 통과 금지 — 같은 자로 미끼 넷을 재면 **각각 다르게** 답한다(글자를 조각내 자기 자신을 안 문다)
  const P = 'process.' + 'pid';
  const bait = {
    old: `process.env.PORT = String(37200 + (${P} % 190));`,
    marked: `const DISP = ':' + (90 + (${P} % 9)); // ${MARK}(X 화면 번호)`,
    mul: `PORT: String(36000 + ((${P} * 7 + 1) % 1500))`,
    comment: `// 옛 꼴: 37200 + (${P} % 190)`,
    lib: "process.env.PORT = String(require('./lib-port').port(37200));",
  };
  const ans = Object.entries(bait).map(([k, v]) => { const r = scan(v); return k + '=' + (r.hit.length ? 'hit' : r.marked.length ? 'mark' : 'none'); }).join(',');
  ok(ans === 'old=hit,marked=mark,mul=hit,comment=none,lib=none', '★⑮ 자명 통과 금지 — 옛 식 미끼는 **물고** · 표지 단 줄은 표지로 · 주석 안 · 정본 호출은 보낸다', ans);
}

// ── ⑯ 고정 포트 리터럴 — 띄우는 파일은 **쥐거나 옮긴다** [T1288 2026-11-12 · T1281 회부 1 · 2] ──────────────
//   서버를 띄우는 파일(central · zone 을 spawn/boot · zone 을 같은 프로세스로 require · listen)이 고정 포트를 쓰면 —
//   · 제품이 박은 포트(존 설정 `zone-config` 의 존 포트 · central 기본 3010)는 머리 줄 `lib-port.hold(…)` 에 **그 수가 다 있어야** 한다(나란히 돌면 줄 선다).
//     `ZONES.<id>` · `ZONES['<id>']` 로 읽는 존의 포트도 센다.
//   · 그 밖의 고정 수(옛 `CPORT = 3310` 꼴)는 금지 — `lib-port.port/ports` 로 옮긴다.
//   띄우지 않고 붙기만 하는 도구(남이 띄운 서버를 찍는 shot · probe)와 개발 띄우개 `launch-all.js` 는 이 자 밖이다(쥐면 개발 서버 뒤에서 영영 기다린다).
console.log('\n⑯ 고정 포트 — 띄우는 파일은 `hold` 로 쥐거나 `port` 로 옮긴다 [T1288]');
{
  const { judge } = require(path.join(SCRIPTS, 'lib-fixed-ports.js'));   // 자 정본 하나(변환 판 · 이 린트가 같이 쓴다 — 사본 0)
  const OUTSIDE = new Set(['launch-all.js', 'lib-fixed-ports.js', 'lib-port.js']);   // 개발 띄우개 · 자 정본 둘(제 정규식 글자가 자를 문다)
  const bad = [], cust = [], loose = []; let booters = 0, holders = 0, guards = 0;
  for (const f of fs.readdirSync(SCRIPTS).filter((x) => x.endsWith('.js')).sort()) {
    if (OUTSIDE.has(f) || f === 'test-harness-lint.js') continue;
    const r = judge(fs.readFileSync(path.join(SCRIPTS, f), 'utf8'));
    if (!r.boots) continue;
    booters++; if (r.held.length) holders++;
    if (r.need.length) bad.push(`${f}(${r.need.join(',')})`);
    if (r.custom.length) cust.push(`${f}(${r.custom.join(',')})`);
    if (r.centralLess && !r.guarded) loose.push(f);
    if (r.guarded) guards++;
  }
  ok(booters > 0 && holders > 0, '⑯ [전제] 서버를 띄우는 파일이 있고 그중 `hold` 를 단 파일이 있다(0 이면 아래가 자명 통과다)', `띄우는 파일 ${booters} · hold ${holders}`);
  ok(bad.length === 0, '★★⑯a 제품 고정 포트를 쓰며 띄우는 파일은 그 포트를 **다** `hold` 머리 줄에 둔다(나란히 돌면 남의 central 에 붙는다)',
     bad.length ? `${bad.length}곳: ${bad.slice(0, 6).join(' · ')}` : '0');
  ok(cust.length === 0, '★★⑯b 띄우는 파일에 제품 밖 고정 포트 리터럴 0 — `lib-port.port(key)` 로 옮긴다', cust.length ? `${cust.length}곳: ${cust.slice(0, 6).join(' · ')}` : '0');
  ok(loose.length === 0, '★★⑯d central 없이 존을 띄우는 파일은 `lib-port.noCentral()` 머리 줄을 단다(존이 기본 3010 = 남의 central 에 등록하지 않게)',
     loose.length ? `${loose.length}곳: ${loose.slice(0, 6).join(' · ')}` : `0 · 단 파일 ${guards}`);
  // ★⑯c `lib-port: 묶지 않음` 표지(포트 글자가 묶는 자리가 아닌 줄 — 도커 env 픽스처)는 표에 적은 자리뿐(표지로 숨기기 금지)
  {
    const { UNBOUND } = require(path.join(SCRIPTS, 'lib-fixed-ports.js'));
    const got = [];
    for (const f of fs.readdirSync(SCRIPTS).filter((x) => x.endsWith('.js')).sort()) {
      if (f === 'lib-fixed-ports.js' || f === 'test-harness-lint.js') continue;
      const n = fs.readFileSync(path.join(SCRIPTS, f), 'utf8').split('\n').filter((L) => L.includes(UNBOUND)).length;
      if (n) got.push(`${f}(${n})`);
    }
    const UOK = ['test-redeploy.js(1)', 'test-reset-world.js(2)', 'test-update-snap.js(1)', 'test-xhost-env.js(3)'];   // 도커 env 픽스처 글자(PORT=3010 · 3020 · 3021)
    const ex = got.filter((x) => !UOK.includes(x)), gone = UOK.filter((x) => !got.includes(x));
    ok(!ex.length && !gone.length, '★⑯c `lib-port: 묶지 않음` 표지는 표에 적은 픽스처 줄뿐(도커 env 글자 일곱 줄)',
       `표지 ${got.join(' ')}${ex.length ? ' · ★표에 없는 것 ' + ex.join(' ') : ''}${gone.length ? ' · ★표에서 사라진 것 ' + gone.join(' ') : ''}`);
  }
  // ★자명 통과 금지 — 같은 자로 미끼 여덟을 재면 **각각 다르게** 답한다(글자를 조각내 자기 자신을 안 문다)
  const SP = "spawn(process.execPath, ['server/cen" + "tral.js']);\n";
  const H = "require('./lib-port').ho" + "ld(";
  const bait = {
    noHold: SP + 'const CPORT = 30' + '10;',
    hold: H + '3010);\n' + SP + 'const CPORT = 30' + '10;',
    custom: H + '3010);\n' + SP + "env.PORT = '33" + "33';",
    connectOnly: "const u = 'http://localhost:30" + "10/';",
    zoneRef: H + '3010);\n' + SP + 'const Z = ZONES.nip' + 'pon; env.PORT = String(Z.po' + 'rt);',
    loose: "require(path.join(ROOT, 'server', 'zo" + "ne.js'));",
    guard: "require('./lib-port').noCen" + "tral();\nrequire(path.join(ROOT, 'server', 'zo" + "ne.js'));",
    callArg: H + '3021);\n' + SP + 'await startNeighbor(30' + '20, host);',   // ★[T1288] 부르는 자리 인자의 제품 포트(test-xhost-env 가 3021 만 쥐고 3020 을 묶었다)
  };
  const ans = Object.entries(bait).map(([k, v]) => { const r = judge(v); return k + '=' + (!r.boots ? 'out' : r.need.length ? 'need' : r.custom.length ? 'custom' : r.centralLess && !r.guarded ? 'loose' : 'ok'); }).join(',');
  ok(ans === 'noHold=need,hold=ok,custom=custom,connectOnly=out,zoneRef=need,loose=loose,guard=ok,callArg=need',
     '★⑯ 자명 통과 금지 — 쥐지 않은 3010 은 **물고** · 쥐면 보내고 · 제품 밖 수는 물고 · 붙기만 하는 도구는 밖 · 존 설정을 읽은 존 포트도 문다 · central 없는 존은 가드가 있어야 · 부르는 자리 인자 포트도 문다', ans);
}

// ── ⑯ 벽시계 판의 **띄운 시각 낮밤**은 공용 자리 하나로 고정한다 [T1299 2026-11-13 · T1287 회부 2] ──────────────
//   T1287: 몸의 일과 · 날씨 시각은 `worldPhase(Date.now())` 를 읽어, 벽시계로 도는 판은 띄운 실제 시각에 따라 몸이 일하거나 잔다(게이트 미끼 ④ 20판 중 6판).
//   T1299 전수(`t1299-wallclock-census` + 게임 06시 · 18시 두 판 · 보고/T1299 §1): 시각에 따라 결과가 갈린 하네스는 아래 표 — 정본 `lib-phase.pin(h)` 로 판 머리에서 고정한다.
//   자 ⓐ 표의 하네스는 `lib-phase` 를 부른다(고정 없음 = 빨강) · ⓑ `Date` 를 옮기며 하루 길이로 나머지를 셈하는 글자(낮밤 옮김 사본)는 `lib-phase.js` 밖 0.
console.log('\n⑯ 띄운 시각 낮밤 = 공용 고정 `lib-phase` [T1299]');
{
  const CO = require(path.join(SCRIPTS, 'code-only.js'));
  const MUST = require(path.join(SCRIPTS, 'lib-phase.js')).MUST;   // 표 정본은 lib-phase 한 자리(전수가 갈린 판으로 적은 이름)
  const PIN_CALL = new RegExp("require\\(\\s*['\"]\\./lib-" + "phase['\"]\\s*\\)\\s*\\.pin\\s*\\(");
  const DATE_SET = new RegExp('(global|globalThis)\\.Date\\s*=(?!=)');
  const DAY_MOD = new RegExp('%\\s*\\(?\\s*(24\\s*\\*\\s*60\\s*\\*\\s*1000|DAY\\b|PHASE_DAY|[\\w.]*dayLengthMs)');
  const pinned = (src) => PIN_CALL.test(CO(src));
  const copy = (src) => { const c = CO(src); return DATE_SET.test(c) && DAY_MOD.test(c); };
  const miss = MUST.filter((f) => !fs.existsSync(path.join(SCRIPTS, f)) || !pinned(fs.readFileSync(path.join(SCRIPTS, f), 'utf8')));
  const copies = fs.readdirSync(SCRIPTS).filter((x) => x.endsWith('.js') && x !== 'lib-phase.js' && copy(fs.readFileSync(path.join(SCRIPTS, x), 'utf8')));
  ok(fs.existsSync(path.join(SCRIPTS, 'lib-phase.js')) && Array.isArray(MUST), '⑯ [전제] 정본 `lib-phase.js` 와 그 표(`MUST` — 시각에 갈린 하네스)가 있다', `표 ${MUST.length}`);
  ok(miss.length === 0, '★★⑯a 띄운 시각에 결과가 갈린 하네스는 판 머리에서 `lib-phase.pin(h)` 로 고정한다 — 고정 없음 0', miss.join(' ') || `${MUST.length}/${MUST.length}`);
  ok(copies.length === 0, '★⑯b 낮밤 옮김 사본 0 — `Date` 를 갈아 끼우며 하루 길이로 나머지를 셈하는 글자는 `lib-phase.js` 한 자리', copies.join(' ') || '0');
  // ★자명 통과 금지 — 같은 자로 미끼 넷을 재면 **각각 다르게** 답한다(글자를 조각내 자기 자신을 안 문다)
  const LP = "require('./lib-" + "phase')";
  const bait = {
    pin: `${LP}.pin(0);\nconst x = 1;`,
    gone: "const x = 1; // 옛 판 — 고정 없음",
    comment: `// ${LP}.pin(0) 은 주석일 뿐\nconst x = 1;`,
    copy: "const RD = Date;\nglobal.Da" + "te = function () {};\nconst off = -(RD.now() % (24 * 60 * 1000));",
  };
  const ans = Object.entries(bait).map(([k, v]) => `${k}=${copy(v) ? 'copy' : pinned(v) ? 'pin' : 'none'}`).join(',');
  ok(ans === 'pin=pin,gone=none,comment=none,copy=copy', '★⑯ 자명 통과 금지 — 정본 호출은 고정 · 지운 판 · 주석 안 호출은 고정 없음 · 옮김 사본은 사본', ans);
}

// ── ⑰ 클라가 서버가 찍은 시각과 견주는 **지금**은 서버 시각 축(`srvNow` · `worldNow`) [T1310 2026-11-16 · T1299 회부 1] ──────────────
//   T1310: 구조창 화살(`at + windowMs`) · 조업 게이지(`startedAt/until`) · 만료 게이지(`expiresAt`)가 클라 벽시계 `Date.now()` 로 서버 시각과 견줬다
//   ⇒ 플레이어 컴퓨터 시계가 몇 분 틀리면 화살이 그리자마자 사라지고 게이지가 틀린다(e2e-downed · 브라우저 +5분 판).
//   자: `public/client/*.js` 의 코드 속 `Date.now()` 는 **한 줄마다** 표지 `[T1310 클라 시계] <까닭>`(클라만의 간격 · 축을 세우는 자리)을 단다 —
//   표지 없는 새 자리 = 빨강(서버 시각과 견주면 `srvNow()` 를 쓴다 · 클라만의 간격이면 표지와 까닭을 단다).
console.log('\n⑰ 클라 `Date.now()` = 표지 단 클라 간격만 · 서버 시각은 `srvNow` [T1310]');
{
  const CO = require(path.join(SCRIPTS, 'code-only.js'));
  const CDIR = path.join(ROOT, 'public', 'client');
  const NOW = new RegExp('Date\\.' + 'now\\s*\\(\\s*\\)'), MARK = /\[T1310 클라 시계\] \S/;
  const scan = (src) => { const c = CO(src).split('\n'), r = src.split('\n'); const hit = [], marked = [];
    c.forEach((l, i) => { if (NOW.test(l)) (MARK.test(r[i]) ? marked : hit).push(i + 1); }); return { hit, marked }; };
  const files = fs.readdirSync(CDIR).filter((x) => x.endsWith('.js'));
  const bad = [], seen = []; let marks = 0;
  for (const f of files) { const r = scan(fs.readFileSync(path.join(CDIR, f), 'utf8')); marks += r.marked.length; if (r.hit.length) bad.push(`${f}:${r.hit.join(',')}`); if (r.hit.length || r.marked.length) seen.push(f); }
  const srv = fs.readFileSync(path.join(CDIR, '20-r2-visibility.js'), 'utf8');
  ok(files.length > 20 && /function srvNow\(\)/.test(CO(srv)) && /uiCfg\.t1310 === false/.test(CO(srv)), '⑰ [전제] 클라 파일을 읽었고 정본 `srvNow()`(손잡이 `t1310` · 끔 = 클라 벽시계) 가 있다', `파일 ${files.length} · 표지 ${marks}`);
  ok(bad.length === 0, '★★⑰ 클라 코드 속 `Date.now()` 는 표지 단 클라 간격뿐 — 표지 없는 자리 0(서버 시각과 견주면 `srvNow()`)', bad.join(' ') || `표지 ${marks}곳 · ${seen.length}파일`);
  // ★자명 통과 금지 — 같은 자로 미끼 넷을 재면 각각 다르게 답한다(글자를 조각내 자기 자신을 안 문다)
  const DN = 'Date.' + 'now()';
  const bait = {
    raw: `const remain = Math.max(0, exp - ${DN});`,
    mark: `const t = (${DN} % 800) / 800;  // [T1310 클라 ` + '시계] 깜빡임',
    comment: `// 옛 판: exp - ${DN}`,
    srv: 'const remain = Math.max(0, exp - srvNow());',
  };
  const ans = Object.entries(bait).map(([k, v]) => { const r = scan(v); return k + '=' + (r.hit.length ? 'hit' : r.marked.length ? 'mark' : 'none'); }).join(',');
  ok(ans === 'raw=hit,mark=mark,comment=none,srv=none', '★⑰ 자명 통과 금지 — 표지 없는 클라 시계는 물고 · 표지 단 줄은 표지로 · 주석 안 · 서버 축 호출은 보낸다', ans);
}

// ── ⑱ 러너 표지(`@regress` · `@nightly`)는 러너가 **찾는 이름**에만 [T1310 2026-11-17 · T1299 회부 3] ──────────────
//   왜: `t577-server-run.js` 머리에 `@regress` · `@nightly A` 가 있었지만 러너 자동 발견(`run-regress.sh _disc`)은 `test-*.js` · `e2e-*.js` 만 본다 —
//   표지가 거짓말을 했다(야간 목록에 없는데 "야간 A" 라고 적힘 · T1299 전수가 이름을 손으로 넘겨 돌리고 시한 2400초 빨강을 봤다).
//   자: `scripts/*.js` 중 줄머리 `// @regress` · `// @nightly <글자>` 를 단 파일은 이름이 `test-` · `e2e-` 로 시작한다.
console.log('\n⑱ 러너 표지는 러너가 찾는 이름(`test-*` · `e2e-*`)에만 [T1310]');
{
  const TAG = /^\/\/ @(regress|nightly)([\s]|$)/m, FOUND = /^(test|e2e)-.*\.js$/;
  const inert = (name, src) => TAG.test(src) && !FOUND.test(name);
  const all = fs.readdirSync(SCRIPTS).filter((x) => x.endsWith('.js'));
  const tagged = all.filter((f) => TAG.test(fs.readFileSync(path.join(SCRIPTS, f), 'utf8')));
  const bad = tagged.filter((f) => !FOUND.test(f));
  ok(tagged.length >= 100, '⑱ [전제] 러너 표지를 단 파일이 실제로 여럿이다(0 이면 아래가 자명 통과다)', `${tagged.length}개`);
  ok(bad.length === 0, '★★⑱ 러너가 안 찾는 이름에 단 `@regress` · `@nightly` 표지 0(달려 있으면 안 도는데 도는 척한다)', bad.join(' ') || `표지 ${tagged.length}개 전부 test-/e2e-`);
  const R = '// @' + 'regress', N = '// @' + 'nightly A';
  const ans = [['t577-server-run.js', R + '\n'], ['t577-server-run.js', N + '\n'], ['test-x.js', R + '\n'], ['t577-server-run.js', '// (@' + 'regress 없음 — 러너 밖)\n'], ['t577-server-run.js', R + 'ion\n']]
    .map(([n, s]) => (inert(n, s) ? 'hit' : 'none')).join(',');
  ok(ans === 'hit,hit,none,none,none', '★⑱ 자명 통과 금지 — 밖 이름의 표지 둘은 물고 · 찾는 이름 · "없음" 설명 · 다른 낱말은 보낸다', ans);
}

// ── ⑲ 하네스에 박힌 날짜 0 · 새 하네스의 미끼는 파일 안에(표지 `@bait <n>`) [T1356 2026-11-17 · ★재민 테스트 강화 규약 ① · ②] ──────────────
//   왜: 사유지 하네스에 `Date.UTC(2026, 10, 14, 12)` 가 박혀 다음 날 깨졌다(T1305 — 미끼 넷은 다 빨강이었다) · 미끼가 보고에만 적혀 PM 이 다시 못 도는 카드가 있었다 ·
//   11-10 뒤 새 하네스 셋은 미끼가 없었다. 자는 `lib-harness-guard.js` 한 벌(전수 표 `harness-guard-table.js` 와 같은 자 — 사본 0).
//   ⑲a `test-*` · `e2e-*` 코드(주석 뺌)의 박힌 날짜 · 연도는 머리 표지 `// @date-ok <까닭>` 이 있는 파일에만(주입 고정 시각 · 로그 픽스처 — 벽시계와 안 맞대는 자리).
//   ⑲b 옛 목록(`harness-bait-old.txt` — 베이스에 있던 이름)에 없는 새 `@regress` 하네스는 머리에 `// @bait <n>`(n ≥ 1)을 달고, 미끼 판정 줄
//       (판정 호출 글자에 `미끼` 와 `바꾼 자리` 가 같이 든 것)이 꼭 n 개다. 옛 하네스도 표지를 달았으면 수가 맞아야 한다.
//   ⑲c 옛 목록은 늘지 않는다(새 하네스를 거기 넣으면 ⑲b 를 피한다).
console.log('\n⑲ 박힌 날짜 0 · 새 하네스 미끼 표지 `@bait <n>` [T1356]');
{
  const G = require(path.join(SCRIPTS, 'lib-harness-guard.js'));
  const OLD_N = 493;   // [T1383] land1084 의 넷을 `@bait` 꼴로 옮겨 497 → 493 · ★얼린 수 — 베이스 4ab5ab2b4 의 test-* · e2e-* 파일 수 485 + ★[PM land1083] 규칙과 같은 착지에 나란히 들어온 여섯(목록 파일 끝 주석) + ★[PM land1084] 규칙 앞 main 에서 딴 가지 넷(같은 주석) + ★[PM land1085] 둘(T1338 · T1349 — 같은 주석 · 마지막)(이 수를 올리면 ⑲b 를 피한다 · 내리는 것은 된다)
  const OLDF = path.join(SCRIPTS, 'harness-bait-old.txt');
  const OLD = new Set(fs.existsSync(OLDF) ? fs.readFileSync(OLDF, 'utf8').split('\n').filter((l) => l && !l.startsWith('#')) : []);
  const dateBad = (src) => G.dateLines(src).length > 0 && !G.dateOk(src);
  const baitBad = (name, src) => {
    const m = G.baitMark(src), isNew = !OLD.has(name) && G.regress(src);
    if (m == null) return isNew ? 'no-mark' : '';
    const n = (G.baitCalls(src) || []).length;
    return m < 1 ? 'zero' : n !== m ? `count ${n}/${m}` : '';
  };
  const files = fs.readdirSync(SCRIPTS).filter((x) => /^(test|e2e)-.*\.js$/.test(x));
  const src = (f) => fs.readFileSync(path.join(SCRIPTS, f), 'utf8');
  const dbad = [], bbad = []; let dlines = 0, marked = 0, unparsed = [];
  for (const f of files) {
    const s = src(f); const d = G.dateLines(s); dlines += d.length;
    if (dateBad(s)) dbad.push(`${f}:${d.map((x) => x.line).join(',')}`);
    if (G.calls(s) == null) unparsed.push(f);
    if (G.baitMark(s) != null) marked++;
    const b = baitBad(f, s); if (b) bbad.push(`${f}(${b})`);
  }
  ok(files.length >= 400 && OLD.size >= 400 && unparsed.length === 0, '⑲ [전제] 하네스를 다 읽었고(AST 못 읽은 파일 0) 옛 목록이 있다(0 이면 아래가 자명 통과다)', `하네스 ${files.length} · 옛 목록 ${OLD.size} · 박힌 날짜 ${dlines}줄 · 표지 \`@bait\` ${marked}${unparsed.length ? ' · 못 읽음 ' + unparsed.join(' ') : ''}`);
  ok(dbad.length === 0, '★★⑲a 하네스 코드에 박힌 날짜 · 연도 0 — 있으면 머리 표지 `// @date-ok <까닭>`(주입 고정 시각 · 로그 픽스처)', dbad.join(' ') || `표지 없는 파일 0 (${dlines}줄은 표지 단 파일)`);
  ok(bbad.length === 0, '★★⑲b 새 `@regress` 하네스는 `// @bait <n>` 표지 · 미끼 판정 줄(`미끼` + `바꾼 자리`)이 꼭 n 개 — 미끼는 파일 안에', bbad.join(' ') || `표지 ${marked}개 수 맞음 · 옛 목록 밖 새 @regress 0 빠짐`);
  ok(OLD.size <= OLD_N, '★⑲c 옛 목록(`harness-bait-old.txt`)은 늘지 않는다 — 새 하네스를 거기 넣으면 ⑲b 를 피한다', `${OLD.size} ≤ ${OLD_N}`);
  // ★자명 통과 금지 — 같은 자로 어기는 사본은 빨강 · 지키는 사본은 초록(글자를 조각내 자기 자신을 안 문다)
  const Y = '20' + '26', HD = '// @' + 'date-ok 순수 함수에 넣는 고정 시각 — 벽시계와 안 맞댄다\n', BM = (n) => `// @${'bait'} ${n}\n`, RG = '// @' + 'regress\n';
  const MK = '미' + '끼', CNT = '바꾼 ' + '자리';
  const okCall = `ok(n === 1 && red, '${MK} — 문을 뺀 사본 → ③ 빨강', \`${CNT} \${n}\`);\n`;
  const dbait = {
    utc: `const T0 = Date.UTC(${Y}, 10, 14, 12);\n`,
    str: `const day = '${Y}-11-14';\n`,
    marked: HD + `const T0 = Date.UTC(${Y}, 10, 14, 12);\n`,
    comment: `// 옛 판: Date.UTC(${Y}, 10, 14, 12)\nconst T0 = injected;\n`,
    path: `const f = '계측/서버기준선_${Y}-11-16.json';\n`,
  };
  const da = Object.entries(dbait).map(([k, v]) => `${k}=${dateBad(v) ? 'bad' : 'ok'}`).join(',');
  ok(da === 'utc=bad,str=bad,marked=ok,comment=ok,path=ok', '★⑲a 자명 통과 금지 — 박힌 `Date.UTC` · 날짜 글자는 물고 · 표지 단 파일 · 주석 · 파일 경로 속 날짜는 보낸다', da);
  const bbait = {
    good: ['test-new.js', RG + BM(1) + okCall],
    nomark: ['test-new.js', RG + okCall],
    many: ['test-new.js', RG + BM(2) + okCall],
    nocount: ['test-new.js', RG + BM(1) + `ok(red, '${MK} — 문을 뺀 사본 → 빨강');\n`],
    old: ['test-alloy.js', RG + okCall],
    oldmarked: ['test-alloy.js', RG + BM(3) + okCall],
    report: ['test-new.js', RG + BM(1) + `// ok(n === 1, '${MK} ${CNT} 1') — 보고에만 적은 미끼\n`],
  };
  const ba = Object.entries(bbait).map(([k, [n, v]]) => `${k}=${baitBad(n, v) ? 'bad' : 'ok'}`).join(',');
  ok(ba === 'good=ok,nomark=bad,many=bad,nocount=bad,old=ok,oldmarked=bad,report=bad', '★⑲b 자명 통과 금지 — 표지 · 수가 맞는 새 하네스만 보내고 · 표지 없음 · 수 어긋남 · 바꾼 자리 안 셈 · 표지 단 옛 하네스 어긋남 · 주석(보고)에만 적은 미끼는 문다', ba);
}

// ── ⑳ `// @harness-only` = 제품을 안 부르는 하네스 [T1350 2026-11-17 · CI 옛 코드 빨강 단계] ──────────────
//   왜: CI 의 옛 코드 빨강 단계(`pm-old-code-red.sh`)는 새 하네스를 옛 제품 위에서 돌려 **빨강**이어야 통과다. 하네스 도구만 재는 하네스(분류표 ·
//   러너 · lib 자)는 옛 제품 위에서도 초록이 맞다 — 그런 하네스는 머리에 `// @harness-only` 를 달아 그 단계를 건너뛴다. 표지가 거짓말이면
//   (제품을 부르는데 표지를 달면) 고침을 안 재는 하네스가 그 단계를 빠져나간다 ⇒ 이 자가 막는다.
//   자: 표지를 단 파일과 그 파일이 부르는 `scripts/` 자(따라가며)의 코드(주석 뺀)에 제품 자리(`server` · `sim` · `public` · `lab` 디렉터리)를 가리키는 글자 0.
console.log('\n⑳ `// @harness-only` = 제품 부름 0 [T1350]');
{
  const CO = require('./code-only.js');
  const HO = /^\/\/ @harness-only([\s]|$)/m;
  const PROD = /['"`](?:\.\.\/|\.\/)?(?:server|sim|public|lab)\/|['"`](?:server|sim|public|lab)['"`]\s*[,)]/;
  const deps = (f, seen) => { seen = seen || new Set(); if (seen.has(f)) return seen; seen.add(f);
    let src = ''; try { src = CO(fs.readFileSync(f, 'utf8')); } catch (e) {}
    for (const m of src.matchAll(/require\(\s*['"](\.\/[^'"]+)['"]\s*\)/g)) { let q = path.join(path.dirname(f), m[1]); if (!/\.js$/.test(q)) q += '.js'; if (fs.existsSync(q)) deps(q, seen); }
    return seen; };
  const touches = (f) => [...deps(f)].filter((x) => PROD.test(CO(fs.readFileSync(x, 'utf8')))).map((x) => path.basename(x));
  const all = fs.readdirSync(SCRIPTS).filter((x) => x.endsWith('.js'));
  const marked = all.filter((f) => HO.test(fs.readFileSync(path.join(SCRIPTS, f), 'utf8')));
  const lie = marked.map((f) => [f, touches(path.join(SCRIPTS, f))]).filter(([, t]) => t.length);
  const notTest = marked.filter((f) => !/^test-.*\.js$/.test(f));
  ok(marked.length >= 1, '⑳ [전제] `@harness-only` 표지를 단 하네스가 실제로 있다(0 이면 아래가 자명 통과다)', marked.join(' '));
  ok(lie.length === 0, '★★⑳ `@harness-only` 하네스(와 그것이 부르는 scripts 자)는 제품 자리(server · sim · public · lab)를 안 가리킨다', lie.map(([f, t]) => `${f}←${t.join(',')}`).join(' ') || `${marked.length}/${marked.length}`);
  ok(notTest.length === 0, '⑳ 표지는 `test-*.js` 에만(옛 코드 빨강 단계가 보는 이름)', notTest.join(' ') || '0');
  //   미끼 — 같은 자(PROD 글자 자)가 제품 부름 셋을 물고(require · path.join · 상대 경로) 제품 아닌 글자 둘(주석 · 'scripts')은 보낸다
  const bait = { req: "require('../server/zone.js')", join: "path.join(ROOT, 'server', 'zone.js')", rel: "'./sim/economy-sim.js'", cmt: "// require('../server/zone.js')", scr: "path.join(ROOT, 'scripts', 'x.js')" };
  const ans = Object.entries(bait).map(([k, v]) => k + '=' + (PROD.test(CO(v)) ? 'hit' : 'none')).join(',');
  ok(ans === 'req=hit,join=hit,rel=hit,cmt=none,scr=none', '★⑳ 자명 통과 금지 — 제품 부름 셋은 물고 · 주석 · scripts 자리는 보낸다', ans);
}

// ── ㉑ 하네스는 제 `/tmp` 를 판 끝에 지운다 [T1400 · T1364 회부 — 전수 한 판이 `/tmp` 에 306 ~ 308개 · 3.2 ~ 3.4 GB] ──────────────
//   자: `scripts/lib-tmp.js` `audit`(글자 짐작) — 판마다 새 이름(mkdtemp · pid · 시각 · 난수)으로 짓는 `/tmp` 자리 가운데 판 끝에 안 지워지는 자리.
//   지워짐 = `lib-tmp` `dir` · `file` · `own` · 이름 변수를 `rmSync` · `unlinkSync` · pid 이름 `.db`(러너가 판마다 `lib-tmp.sweepDead` 로 지운다).
//   ★얼린 수 `TMP_N` — 늘면 빨강(새 하네스는 지운다) · 줄면 이 수를 줄인다. 남은 하나는 검사 하네스(`test-bundle-blackbox` — 손 0).
console.log('\n㉑ 하네스는 제 `/tmp` 를 판 끝에 지운다 [T1400]');
{
  const LT = require('./lib-tmp.js'), CO = require('./code-only.js');
  const TMP_N = 1;
  const all = fs.readdirSync(SCRIPTS).filter((f) => /^(test|e2e)-.*\.js$/.test(f));
  const bad = all.map((f) => [f, LT.audit(CO(fs.readFileSync(path.join(SCRIPTS, f), 'utf8')))]).filter(([, a]) => a.length);
  ok(all.length > 400, '㉑ [전제] 하네스를 다 읽었다', `${all.length}`);
  ok(bad.length <= TMP_N, `★㉑ 판 끝에 제 \`/tmp\` 를 안 지우는 하네스 ≤ ${TMP_N}(얼린 수)`, bad.map(([f, a]) => `${f}(${a.join(' , ')})`).join(' · ') || '0');
  //   미끼 — 같은 자가 안 지우는 셋은 물고 · 지우는 넷은 보낸다
  const MK = 'mkdtemp' + 'Sync(';   // 이 파일 글자를 ㉑ 자가 셀 때 미끼 글자가 안 걸리게 잘라 둔다
  const bait = {
    mk: "const D = fs." + MK + "path.join(os.tmpdir(), 'x-'));",
    anon: "run(fs." + MK + "'/tmp/y-'));",
    pidJson: "const O = `/" + "tmp/z-${process.pid}.json`;",
    rm: "const D = fs." + MK + "'x'); fs.rmSync(D, { recursive: true });",
    lib: "const D = require('./lib-tmp').dir('x');",
    pidDb: "process.env.DB_PATH = `/" + "tmp/z-${process.pid}.db`;",
    own: "const D = fs." + MK + "'x'); require('./lib-tmp').own(D);",
  };
  const ans = Object.entries(bait).map(([k, v]) => k + '=' + (LT.audit(v).length ? 'hit' : 'none')).join(',');
  ok(ans === 'mk=hit,anon=hit,pidJson=hit,rm=none,lib=none,pidDb=none,own=none', '★㉑ 자명 통과 금지 — 안 지우는 셋은 물고 · 지우는 넷은 보낸다', ans);
}

// ── ㉒ 하루를 늘린 서버 하네스는 띄운 순간의 세계 하루 자리를 박는다 [T2291 · T2286 뿌리 — 벽시계 고정 띠에서 멈춤] ──────────────
//   왜: `worldEpoch` 0 이라 세계 날 경계가 벽시계 고정 시각에 서고, 하루를 제품 하루(24분)보다 늘린 판은 동쪽 마을 현지 자정 창(`_t731`)이
//     한 시간 남짓 열리는 띠(6시간 하루면 UTC 04:20 · 10:30 · 16:48 · 22:30 께)에 뜨면 훅의 고요 기다림이 판 상한까지 안 섰다(t2001 · meal-journal CI 빨강).
//   자: 존을 **띄우는**(`spawn` · `fork` 로 `zone.js`) 하네스 가운데 `VILLAGE_DAY_MS` 가 24분보다 긴 값(`3600000` 꼴 · 1440000 넘는 수)이면
//     시각을 박는 자(`lib-day-phase` · `lib-phase` / `phase-pin` · `lib-epoch-pin` / `E2E_NOW_SHIFT_MS` · 가상 시계 `T745_VCLOCK`) 하나를 써야 한다.
//     짧은 하루(몇 분 아래) 판은 경계를 여러 번 건너도록 짠 판이라 띠와 상관없다 · 존을 안 띄우는(제 프로세스에 싣는) 하네스는 판이 몇 초라 뺀다(T2291 표).
//   얼린 수 0 — 이름 면제 없음(있던 넷은 T2291 이 고침).
console.log('\n㉒ 하루를 늘린 서버 하네스는 세계 하루 자리를 박는다 [T2291]');
{
  const CO = require('./code-only.js');
  const LONG = (x) => /\bdayAt\(|\b3600000\b|\b3600\s*\*\s*1000\b|\b60\s*\*\s*60\s*\*\s*1000\b/.test(x) || (x.match(/\b\d{7,}\b/g) || []).some((n) => +n > 1440000);
  const PIN = /lib-day-phase|lib-phase|phase-pin|lib-epoch-pin|E2E_NOW_SHIFT_MS|T745_VCLOCK|t745-vclock/;
  const audit = (src) => {
    const c = CO(src);
    const zid = new Set(); let m; const reId = /\b([A-Za-z_$][\w$]*)\s*=\s*[^;\n]*['"`]zone\.js['"`]/g; while ((m = reId.exec(c))) zid.add(m[1]);
    const spawns = /\b(spawn|fork)\w*\([^;]*?['"`]zone\.js['"`]/.test(c) || [...zid].some((id) => new RegExp('\\b(spawn|fork)\\w*\\(\\s*process\\.execPath\\s*,\\s*\\[\\s*' + id.replace(/\$/g, '\\$') + '\\b').test(c));
    if (!spawns) return null;
    const ex = []; const reD = /VILLAGE_DAY_MS['"`]?\s*[:=]\s*([^,}\n;]+)/g;
    while ((m = reD.exec(c))) { let e = m[1]; for (const id of (e.match(/\b[A-Za-z_$][\w$]*\b/g) || [])) { const d = new RegExp('\\b(?:const|let|var)\\s+' + id.replace(/\$/g, '\\$') + '\\s*=\\s*([^;\\n]+)').exec(c); if (d) e += ' ' + d[1]; } ex.push(e); }
    if (!ex.some(LONG) && !/lib-day-phase/.test(c)) return null;   // 공용 자를 부르는 하네스는 하루 셈이 그 자 안이라 늘 셈에 든다
    return PIN.test(c) ? 'pin' : 'bad';
  };
  const all = fs.readdirSync(SCRIPTS).filter((f) => /^(test|e2e)-.*\.js$/.test(f) && f !== 'test-harness-lint.js');   // 이 파일은 미끼 글자를 쥔다
  const seen = all.map((f) => [f, audit(fs.readFileSync(path.join(SCRIPTS, f), 'utf8'))]);
  const bad = seen.filter(([, r]) => r === 'bad').map(([f]) => f), pinned = seen.filter(([, r]) => r === 'pin').map(([f]) => f);
  ok(pinned.length >= 4, '㉒ [전제] 하루를 늘린 서버 하네스를 찾았다(0 이면 아래가 자명 통과다)', pinned.join(' '));
  ok(bad.length === 0, '★㉒ 하루를 늘린(24분 넘는) 서버 하네스가 세계 하루 자리를 안 박음 = 0(`lib-day-phase` · T2291)', bad.join(' ') || '0');
  //   미끼 — 같은 자가 안 박은 넷은 물고 · 박은 것 · 짧은 하루 · 존을 안 띄우는 것 · 제품 하루는 보낸다
  const SW = 'spa' + 'wn', ZJ = "'zo" + "ne.js'";   // ⑬a 자가 이 파일의 미끼 글자를 서버 띄움으로 안 세게 잘라 둔다
  const SP = SW + "(process.execPath, [path.join(ROOT, 'server', " + ZJ + ")], { env });";
  const bait = {
    h6: "const DAY = 6 * 3600000; const env = { VILLAGE_DAY_MS: String(DAY) }; " + SP,
    lit: "const env = { VILLAGE_DAY_MS: '21600000' }; " + SP,
    viaId: "const ZF = path.join(ROOT, 'server', " + ZJ + "); const env = { VILLAGE_DAY_MS: String(6 * 3600000) }; " + SW + "(process.execPath, [ZF], { env });",
    h1: "process.env.VILLAGE_DAY_MS = String(3600 * 1000); " + SP,
    lib: "const DAY = require('./lib-day-phase').dayAt('X', 0.35); const env = { VILLAGE_DAY_MS: String(DAY) }; " + SP,
    short: "const env = { VILLAGE_DAY_MS: '60000' }; " + SP,
    day24: "const env = { VILLAGE_DAY_MS: '1440000' }; " + SP,
    inproc: "process.env.VILLAGE_DAY_MS = String(3600 * 1000); const Zone = require(path.join(ROOT, 'server', " + ZJ + "));",
  };
  const ans = Object.entries(bait).map(([k, v]) => k + '=' + (audit(v) === 'bad' ? 'hit' : 'none')).join(',');
  ok(ans === 'h6=hit,lit=hit,viaId=hit,h1=hit,lib=none,short=none,day24=none,inproc=none', '★㉒ 자명 통과 금지 — 안 박은 넷은 물고 · 박은 것 · 짧은 하루 · 제품 하루 · 제 프로세스 판은 보낸다', ans);
}

console.log(`\n=== ${pass + fail}건 중 PASS ${pass} · FAIL ${fail} ===\n`);
process.exit(fail ? 1 : 0);
