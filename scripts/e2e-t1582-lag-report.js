#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh · 표 없으면 안 돈다)
// @nightly B   ← 실서버 판 하나 · 실클라 셋(약 1분)
// @bait 1
// === scripts/e2e-t1582-lag-report.js — 주소 `?lag=<초>` 렉 보고가 첫 접속 캡처(T920 `__fcOn`)와 겹쳐도 **끝내 표를 낸다**(★T1582) ==========
//   ★까닭: 첫 접속 표(T920)가 접속 눌림 → 첫 입력 가능까지 캡처 문 `__fcOn` 을 쥔다. 느린 회선에선 첫 그림 3초 뒤에도 쥐고 있어 렉 보고가
//   "렉 보고를 못 냈습니다(캡처가 이미 도는 중)" 로 죽었다(T1553 실클라 20판 전부 · 재민 Safari 링크도 같은 길).
//   central + 존을 띄워 실클라로(회선 속도에 안 기댄다 — `__fcOn` 을 **들어가기 전부터 쥐어 두었다가 들어간 7초 뒤 놓아**, 캡처가 도는 중인 접속을 그대로 만든다):
//   ① `?lag=5` + 캡처 중 접속 → 상자에 "못 냈습니다" 가 **안 뜨고**, 문이 풀리면 `[렉 보고 · T913]` 표가 뜬다(`__lagReportText` 도 있다)
//   ② 끔 — 주소에 `lag` 없음 → 상자(#t1193Lag)도 `__lagReportText` 도 없다(종전 글자 · 동작 그대로)
//   ★미끼(파일 안 · 1): 고친 한 줄을 뺀 `00-const.js` 사본을 길목에서 갈아 끼워 ① 을 다시 돈다 → "못 냈습니다" 가 떠야(= ① 의 판정이 그것을 잡는다)
//   node scripts/e2e-t1582-lag-report.js     (약 1분)
if (require.main === module) require('./lib-port').hold(3010, 3020);   // [T1288] 제품 고정 포트 — 띄우는 동안 혼자 쥔다
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const FB = require('./fixture-boot');
const ROOT = path.join(__dirname, '..');
const CPORT = 3010, ZPORT = 3020;
FB.mustBeFree([CPORT, ZPORT], 'e2e-t1582-lag-report');
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const procs = [];
FB.reapOnExit(procs);
function boot(file, env) {
  const p = spawn(process.execPath, [path.join(ROOT, 'server', file)], { cwd: ROOT, env: Object.assign({}, process.env, env), stdio: ['ignore', 'pipe', 'pipe'] });
  const lg = fs.createWriteStream(`/tmp/e2e-t1582-${path.basename(file, '.js')}-${process.pid}.log`); p.stdout.pipe(lg); p.stderr.pipe(lg);
  procs.push(p); return p;
}
const FIX = "      if (window.__fcOn && performance.now() - t0 < 60000) return;\n";
// 한 판 — url = 주소 · hold = 캡처 중 접속을 만들지 · strip = 고친 줄을 뺀 사본으로 갈아 끼울지. 돌려주는 것: 접속 7초 뒤 상자 글 · 끝난 뒤 상자 글 · 보고 글
async function visit(browser, url, hold, strip, name) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } }), page = await ctx.newPage();
  const R = { errs: [] };
  page.on('pageerror', (e) => R.errs.push(String(e.message).slice(0, 200)));
  if (hold) await page.addInitScript(() => { window.__fcOn = true; });   // 캡처가 도는 중으로 시작한다
  if (strip) {
    const src = fs.readFileSync(path.join(ROOT, 'public', 'client', '00-const.js'), 'utf8');
    R.stripped = src.includes(FIX);
    await page.route('**/client/00-const.js*', (r) => r.fulfill({ status: 200, contentType: 'application/javascript', body: src.replace(FIX, '') }));
  }
  await page.goto(url, { waitUntil: 'domcontentloaded' }); await sleep(2500);
  await page.fill('#name', name); await page.fill('#password', 'pw1234'); await page.click('#enter');
  for (let i = 0; i < 120 && !(await page.evaluate(() => !!(window.__getMyAbs && window.__getMyAbs()))); i++) await sleep(500);
  R.in = await page.evaluate(() => !!(window.__getMyAbs && window.__getMyAbs()));
  const box = () => page.evaluate(() => { const b = document.getElementById('t1193Lag'); return b ? b.textContent : null; });
  await sleep(7000);   // 첫 그림 + 3초 쉼을 넘긴다 — 캡처 문이 아직 잠겨 있다
  R.mid = await box();
  await page.evaluate(() => { window.__fcOn = false; });   // 도는 중이던 캡처가 끝났다
  for (let i = 0; i < 60; i++) { const t = await box(), rep = await page.evaluate(() => window.__lagReportText || null); if (rep || (t && /못 냈습니다/.test(t))) break; await sleep(1000); }
  R.end = await box(); R.rep = await page.evaluate(() => window.__lagReportText || null);
  await ctx.close(); return R;
}
(async () => {
  const CDB = `/tmp/t1582e-central-${process.pid}.db`, ZDB = `/tmp/t1582e-zone-${process.pid}.db`;
  const c0 = boot('central.js', { PORT: String(CPORT), DB_PATH: CDB, PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' });
  const cUp = FB.waitUp(c0, /central server up on/, { name: 'central' });
  const z0 = boot('zone.js', { PORT: String(ZPORT), ZONE_ID: 'hanbando', DB_PATH: ZDB, CENTRAL_URL: `http://localhost:${CPORT}`, ENABLE_VILLAGES: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0' });
  const zUp = FB.waitUp(z0, /zone server up on/, { name: 'zone', capMs: 300000 });
  const up = (await cUp).ok && (await zUp).ok; ok(up, '서버 둘 기동');
  if (up) {
    for (let i = 0; i < 120; i++) { try { const z = await (await fetch(`http://localhost:${CPORT}/zones`, { signal: AbortSignal.timeout(3000) })).json(); const h = (z.zones || {}).hanbando || {}; if (h.population != null && h.cap) break; } catch (e) {} await sleep(500); }
    const browser = await require('./e2e-browser').launch({ headless: true });
    const tag = Date.now().toString(36).slice(-4);
    const A = await visit(browser, `http://localhost:${CPORT}/?lag=5`, true, false, 'lagA' + tag);
    ok(A.in, '① 접속');
    ok(!A.mid || !/못 냈습니다/.test(A.mid), '① 캡처가 도는 중에도 "못 냈습니다" 가 안 뜬다', (A.mid || '(상자 없음)').slice(0, 40));
    ok(!!A.rep && /\[렉 보고 · T913\]/.test(A.rep), '① 문이 풀리면 렉 보고 표가 뜬다', (A.rep || A.end || '').slice(0, 30));
    ok(A.errs.length === 0, '① 페이지 오류 0', A.errs[0]);
    const B = await visit(browser, `http://localhost:${CPORT}/`, false, false, 'lagB' + tag);
    ok(B.in && B.mid === null && B.end === null && B.rep === null, '② 끔 — 주소에 lag 없으면 상자도 보고도 없다(종전 그대로)');
    // ★미끼 — 고친 줄을 뺀 사본: ① 의 판정이 "못 냈습니다" 를 잡아야 한다
    const X = await visit(browser, `http://localhost:${CPORT}/?lag=5`, true, true, 'lagX' + tag);
    ok(X.stripped, '미끼: 고친 줄을 찾아 뺐다(사본 정말 달라짐)');
    ok(!!X.end && /못 냈습니다/.test(X.end) && !X.rep, '★미끼 — 고친 줄을 뺀 사본 → "못 냈습니다" 로 죽는다(① 의 판정이 이걸 잡는다)', `바꾼 자리 ${X.stripped ? 1 : 0} · ${(X.end || '').slice(0, 30)}`);
    await browser.close();
  }
  for (const p of procs) { try { p.kill('SIGKILL'); } catch (e) {} }
  for (const f of [CDB, ZDB]) { try { fs.unlinkSync(f); } catch (e) {} }
  console.log(`\n${pass} 통과 / ${fail} 실패`); process.exit(fail ? 1 : 0);
})().catch((e) => { console.log('ERR', e.message); for (const p of procs) { try { p.kill('SIGKILL'); } catch (x) {} } process.exit(1); });
