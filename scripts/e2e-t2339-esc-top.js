#!/usr/bin/env node
// @regress
// @nightly A   ← 야간 세 밤 분할(T238) · 실서버 판 하나 · 실클라 하나(판 셋 · 약 2분)
// @bait 5
// === scripts/e2e-t2339-esc-top.js — Esc 한 번은 맨 위(가장 나중에 연) 판 하나만 닫는다 (T2339 · 판정 133 · 실클라) ==========
// ★왜 [지시 T2339 · 재민 판정 133 "맨 위 판 하나만"]: 판마다 제 Esc 손이 따로 있어(T2319 §2) 짐 · 왼쪽 판 · 지도 …가 열려 있으면 Esc 하나에 여럿이 닫혔다.
//   이제 `50-i-panel` 한 손이 연 차례의 거꾸로 하나씩 닫는다. 판이 아닌 것(글 치는 칸 · 끌어 고르기 · 배치)이 걸려 있으면 그것이 먼저 한 번을 먹는다.
// 잴 것(열렸나는 다 DOM 에서 읽는다 — 제품 줄을 안 묻는다):
//   ① [K] [I] [M] 셋 → Esc 셋에 지도 · 짐 · 제작 창 차례로 하나씩   ② 차례를 바꿔 [I] [K] [M] → 지도 · 제작 창 · 짐
//   ③ [I] [K] 뒤 제작 창을 「닫기」 단추로 → Esc 하나에 짐   ④ [K] [I] 뒤 짐을 [I] 로 닫음 → Esc 하나에 제작 창 · 닫았다 다시 연 판은 맨 위
//   ⑤ 시설 창이 곁을 떠나 저절로 닫힘(T2324) → Esc 하나에 그 아래 짐   ⑥ 한글 입력 상태로 셋 열고 Esc(key 'Process' 포함) 하나씩
//   ⑦ 누르고 있기(되풀이 keydown) = 하나만   ⑧ 배치 · 끌어 고르기 · 채팅칸이 먼저 한 번 · 판은 그대로   ⑨ 열린 판 0 → Esc 는 아무 일도 안 함
//   ⑩ 판 아홉 갈래를 다 열고 Esc 아홉 — 한 번에 하나 · 거꾸로 · 열린 판을 갱신해도 차례 그대로
//   ★[T2340] 지도가 화면을 덮은 채 — 맨 위인지는 화면에서 묻는다(판 제목 자리의 `elementFromPoint` · DOM 의 열림 표만으로는 지도 밑 판이 안 갈린다):
//   ⑪ 판 글자쇠 열둘 = 지도가 닫히고 그 판이 맨 위 · Esc 하나에 그 판 · [Shift Y] [Shift G] = 지도 위에 뜨고 Esc 둘에 그 판 · 지도   ⑫ 지도 밑에 이미 열린 판의 글자쇠 = 닫지 않고 드러냄(줄의 맨 위로)
//   ⑬ 지도를 편 채 시설 곁(저절로 열림) = 지도 밑 · Esc 첫 번에 지도   ⑭ 마을 화면 위 [M] = 마을 화면이 닫히고 지도   ⑮ 지도 제 글자쇠 [M] 여닫기 그대로
//   ★[T2341] 마을 화면 · 요리 창 · 마을 시세 판이 덮은 채(같은 규칙):
//   ⑯ 마을 화면 위 판 글자쇠 열둘 = 마을 화면이 닫히고 그 판이 맨 위 · 제 글자쇠 [Shift G] 여닫기 · [Shift Y] 위에 뜸은 그대로   ⑰ 지도 + 마을 화면 위 [K] = 둘 다 닫힘 · [M] = 마을 화면만 · 밑에 이미 열린 판은 드러냄
//   ⑱ 마을 화면을 편 채 저절로 열린 시설 창은 그 밑 · Esc 첫 번에 마을 화면   ⑲ 요리 창 위 [K] [I] = 요리 창이 닫히고 그 판 · 시세 판 위 [R] = 요리 · 요리 창 위 [M] 은 지도가 위에 뜸(Esc 둘)
// 미끼(파일 안): ㉤ 덮는 판을 지도만으로 봄 → ⑯ 빨강 · ㉢ 글자쇠가 지도를 안 닫음 → ⑪ 빨강 · ㉣ 줄이 덮는 판을 안 봄 → ⑬ 빨강 · ㉠ 맨 위 하나 대신 줄의 판을 다 닫음 → ① 빨강 · ㉡ 닫힌 판을 줄에서 안 거름 → ③ 빨강.
// 실행: node scripts/e2e-t2339-esc-top.js
'use strict';
if (require.main === module) require('./lib-port').hold(3010, 3020);
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const FB = require('./fixture-boot');
const LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..');
const CPORT = 3010, ZPORT = 3020;
const CDB = `/tmp/e2e-t2339-c-${process.pid}.db`, ZDB = `/tmp/e2e-t2339-z-${process.pid}.db`;
{ const LT = require('./lib-tmp'); LT.own(CDB); LT.own(ZDB); }
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const procs = [];
function boot(name, file, env) {
  const p = spawn(process.execPath, [path.join(ROOT, 'server', file)], { cwd: ROOT, env: Object.assign({}, process.env, env), stdio: ['ignore', 'pipe', 'pipe'] });
  p.stdout.on('data', () => {}); p.stderr.on('data', () => {});
  procs.push(p); return p;
}
process.on('exit', () => { for (const p of procs) { try { p.kill('SIGKILL'); } catch (e) {} } });
// 미끼 둘 — 제품 `50-i-panel` 의 한 줄만 바꾼 사본(바꾼 자리를 센다)
const PANEL = fs.readFileSync(path.join(ROOT, 'public', 'client', '50-i-panel.js'), 'utf8');
const BAITS = {
  bait1: LB.swap(PANEL, '    if (top) top.close();\n', '    if (top) { top.close(); for (const p of _escStack) p.close(); }\n'),
  bait3: LB.swap(PANEL, '      for (const p of over) p.close();\n', ''),
  bait5: LB.swap(PANEL, 'const ESC_COVER = { cook: 1, villageMarket: 1, map: 1, villageView: 1 };', 'const ESC_COVER = { map: 1 };'),
  bait4: LB.swap(PANEL, '_escStack.splice(at < 0 ? _escStack.length : at, 0,', '_escStack.splice(_escStack.length, 0,'),
  bait2: LB.swap(PANEL, '    _escStack = _escStack.filter((p) => p.isOpen());\n', ''),
};

(async () => {
  console.log('\n=== T2339 Esc 한 번 = 맨 위 판 하나 (Chromium) ===');
  const _central = boot('central', 'central.js', { PORT: String(CPORT), DB_PATH: CDB, PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' });
  const _upP = FB.waitUp(_central, /central server up on/, { name: 'central' });
  const _zone = boot('zone', 'zone.js', { PORT: String(ZPORT), ZONE_ID: 'hanbando', DB_PATH: ZDB, CENTRAL_URL: `http://localhost:${CPORT}`,
    VILLAGE_MAX: '2', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', ENABLE_WILDLIFE: '0' });
  const _zp = FB.waitUp(_zone, /zone server up on/, { name: 'zone', capMs: 300000 });
  ok((await _upP).ok, 'central 기동');
  ok((await _zp).ok, 'zone 기동');

  const { chromium } = require('playwright');
  const browser = await chromium.launch({ headless: true });
  const errs = [];
  async function enter(tag) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errs.push(`${tag}: ${String(e.message).slice(0, 160)}`));
    if (BAITS[tag]) await page.route('**/client/50-i-panel.js*', (r) => r.fulfill({ status: 200, contentType: 'application/javascript', body: BAITS[tag].src }));
    await page.goto(`http://localhost:${CPORT}/`, { waitUntil: 'domcontentloaded' });
    await sleep(2500);
    const go = await page.$('#enter'); if (go) await go.click();
    for (let i = 0; i < 60 && !(await page.evaluate(() => !!(window.__getMyAbs && window.__getMyAbs()))); i++) await sleep(500);
    await sleep(2000);
    // 열린 판 이름들(DOM 에서) — 이름 차례로
    const open = () => page.evaluate(() => {
      const $ = (id) => document.getElementById(id), shown = (id) => !!($(id) && !$(id).classList.contains('hidden'));
      const out = [];
      if ($('sidePanel').classList.contains('open')) out.push('side:' + window.__getActiveSide());
      if ($('invDropdown').classList.contains('open')) out.push('inv');
      if (shown('bigMapPanel')) out.push('map');
      if (shown('boardPane')) out.push('board');
      if (shown('villageMarketPanel')) out.push('market');
      if (shown('vvPane')) out.push('village');
      if (shown('cookPanel')) out.push('cook');
      if ($('audioPanel') && !$('audioPanel').hidden) out.push('sound');
      if ($('villageInvPanel') && $('villageInvPanel').style.display === 'block') out.push('granary');
      return out.sort().join('+') || '0';
    });
    // 화면에서 맨 위 — 열린 판마다 제목 자리를 찍어 거기서 실제로 맞는 판(가려졌으면 가린 판이 맞는다) · 안 가려진 판 이름들
    const top = () => page.evaluate(() => {
      const P = { sidePanel: 'side', invDropdown: 'inv', bigMapPanel: 'map', boardPane: 'board', vvPane: 'village', cookPanel: 'cook', villageMarketPanel: 'market', audioPanel: 'sound' };
      const out = [];
      for (const id in P) {
        const el = document.getElementById(id); if (!el || el.hidden || el.classList.contains('hidden')) continue;
        if ((id === 'sidePanel' || id === 'invDropdown') && !el.classList.contains('open')) continue;
        const b = (el.querySelector('.pane-head, .vv-head') || el).getBoundingClientRect(), hit = document.elementFromPoint(b.left + 12, b.top + b.height / 2);
        if (hit && el.contains(hit)) out.push(P[id]);
      }
      return out.sort().join('+') || '0';
    });
    const key = async (k) => { await page.keyboard.press(k); await sleep(250); };
    const esc = async () => { await key('Escape'); return open(); };
    const ime = async (k, code) => { await page.evaluate(([k, code]) => { for (const t of ['keydown', 'keyup']) document.body.dispatchEvent(new KeyboardEvent(t, { key: k, code, bubbles: true, cancelable: true })); }, [k, code]); await sleep(250); };
    const reset = async () => { for (let i = 0; i < 12 && (await open()) !== '0'; i++) await key('Escape'); return open(); };
    await page.mouse.move(640, 500);   // 짐 단추 위(올리면 열림)를 비킨다
    return { ctx, page, open, top, key, esc, ime, reset };
  }
  const is = (got, want, m) => ok(got.join(' → ') === want.join(' → '), m, got.join(' → '));

  const A = await enter('real'), { page, open, top, key, esc, ime, reset } = A;
  ok((await reset()) === '0', '[전제] 들어온 뒤 열린 판 0');

  await key('k'); await key('i'); await key('m');
  is([await open(), await esc(), await esc(), await esc()], ['inv+map+side:craft', 'inv+side:craft', 'side:craft', '0'], '★★① [K] [I] [M] 셋 → Esc 셋 = 지도 · 짐 · 제작 창(한 번에 하나 · 거꾸로)');
  await reset(); await key('i'); await key('k'); await key('m');
  is([await open(), await esc(), await esc(), await esc()], ['inv+map+side:craft', 'inv+side:craft', 'inv', '0'], '★★② 차례를 바꿔 [I] [K] [M] → 지도 · 제작 창 · 짐');

  await reset(); await key('i'); await key('k'); await page.click('#spClose'); await sleep(250);
  is([await open(), await esc()], ['inv', '0'], '★★③ [I] [K] 뒤 제작 창을 단추로 닫음 → Esc 하나에 짐');
  await reset(); await key('k'); await key('i'); await key('i');
  is([await open(), await esc()], ['side:craft', '0'], '★④ [K] [I] 뒤 짐을 [I] 로 닫음 → Esc 하나에 제작 창');
  await reset(); await key('i'); await key('k'); await key('i'); await key('i');
  is([await open(), await esc(), await esc()], ['inv+side:craft', 'side:craft', '0'], '★④ 닫았다 다시 연 짐이 맨 위');

  // ⑤ 시설 곁에 선 답을 하나 넣으면 창이 저절로 열리고, 1.2초마다 묻는 진짜 답(near:null)이 "떠남"이라 저절로 닫힌다
  await reset(); await key('i');
  const auto = await page.evaluate(() => { handleMessage(primaryZoneId, { type: 'facility', near: { bid: 't2339', kind: 'campfire', ko: '모닥불', mine: true }, recipes: [], queue: [] }, conns.get(primaryZoneId)); return window.__getActiveSide(); });
  for (let i = 0; i < 20 && (await open()) !== 'inv'; i++) await sleep(200);
  is([String(auto), await open(), await esc()], ['facility', 'inv', '0'], '★⑤ 시설 창이 곁을 떠나 저절로 닫힘 → Esc 하나에 그 아래 짐');

  await reset(); await ime('ㅏ', 'KeyK'); await ime('ㅑ', 'KeyI'); await ime('ㅡ', 'KeyM');
  const h = [await open()]; await ime('Process', 'Escape'); h.push(await open()); await ime('Escape', 'Escape'); h.push(await open()); await ime('Process', 'Escape'); h.push(await open());
  is(h, ['inv+map+side:craft', 'inv+side:craft', 'side:craft', '0'], '★⑥ 한글 입력 상태 — ㅏ ㅑ ㅡ 로 셋 열고 Esc 셋에 하나씩');

  await reset(); await key('k'); await key('i'); await key('m');
  for (let i = 0; i < 6; i++) { await page.keyboard.down('Escape'); await sleep(40); }
  await page.keyboard.up('Escape'); await sleep(200);
  is([await open()], ['inv+side:craft'], '★⑦ 누르고 있어도(되풀이 5) 하나만 닫힘');

  await reset(); await key('k'); await key('i');
  const st = () => page.evaluate(() => `${placementMode ? '배치' : '-'}/${_t1238Drag && _t1238Drag.live ? '끌기' : '-'}`);
  await page.evaluate(() => { placementMode = { special: 'hut_site' }; t1238DragBegin(); });
  const nb = [await st() + ' ' + await open()]; for (let i = 0; i < 3; i++) { const o = await esc(); nb.push(await st() + ' ' + o); }
  is(nb, ['배치/끌기 inv+side:craft', '배치/- inv+side:craft', '-/- inv+side:craft', '-/- side:craft'], '★★⑧ 끌어 고르기 · 배치가 먼저 한 번씩 먹고 판은 그대로 · 그다음 Esc 에 짐');
  await key('i'); await key('Enter'); await page.keyboard.type('ki');
  const chat = () => page.evaluate(() => (chatActive ? '채팅 ' : '- '));
  is([await chat() + await open(), await (async () => { const o = await esc(); return await chat() + o; })(), await esc()], ['채팅 inv+side:craft', '- inv+side:craft', 'side:craft'], '★⑧ 채팅칸이 먼저 한 번 · 판은 그대로');

  await reset();
  is([await esc(), await esc()], ['0', '0'], '⑨ 열린 판 0 → Esc 는 아무 일도 안 함');

  // ⑩ 판 아홉 갈래 — 여는 함수는 제품 것 · 게시판과 회관 판은 연 뒤에 한 번 더 받게(갱신) 한다
  const INV = "showVillageInventory({ name: '시험', pop: 3, day: 1, foundedDay: 0, foodEquiv: 9, foodDays: 3, groups: [], accepts: {} })";
  const BOARD = "boardOnMessage({ ok: false })";
  const OPEN = [['granary', INV], ['board', BOARD], ['side:craft', "openSide('craft')"], ['inv', 'openInv()'], ['sound', 'sfxPanel()'], ['cook', 'toggleCookPanel()'], ['market', "openVillageMarket('시험')"], ['map', 'window.bigMap.show()'], ['village', 'openVillageView(0)']];
  for (const [, js] of OPEN) { await page.evaluate(js); await sleep(150); }
  await page.evaluate(BOARD); await page.evaluate(INV);
  const seq = [await open()], want = []; const left = OPEN.map((o) => o[0]);
  while (left.length) { want.push(left.slice().sort().join('+')); left.pop(); seq.push(await esc()); } want.push('0');
  is(seq, want, '★★⑩ 판 아홉 갈래 → Esc 아홉 · 하나씩 거꾸로(열린 판 갱신은 차례를 안 바꿈)');

  // ⑪ ~ ⑮ ★[T2340] 지도가 화면을 덮은 채
  await page.mouse.move(640, 500);
  const seen = async () => `${await open()}(보임 ${await top()})`;
  const KEYS = [['i', 'inv'], ['k', 'side:craft'], ['y', 'side:claims'], ['p', 'side:skills'], ['q', 'side:market'], ['n', 'side:tribe'], ['r', 'cook'],
    ['Shift+K', 'side:facility'], ['Shift+H', 'side:body'], ['Shift+T', 'side:trade'], ['Shift+B', 'side:build'], ['Shift+J', 'side:chronicle']];
  for (const [k, name] of KEYS) {
    await reset(); await key('m'); const s0 = await seen(); await key(k); await sleep(200);
    is([s0, await seen(), await esc(), await esc()], ['map(보임 map)', `${name}(보임 ${name.split(':')[0]})`, '0', '0'], `★★⑪ 지도 위 [${k}] → 지도가 닫히고 그 판이 맨 위 · Esc 하나에 닫힘`);
  }
  for (const [k, name] of [['Shift+Y', 'sound'], ['Shift+G', 'village']]) {
    await reset(); await key('m'); await page.evaluate(() => { evNearVid = 0; }); await key(k); await sleep(200);
    const t = await top(), o = await open();
    is([o, String(t.split('+').includes(name)), await esc(), await esc()], [['map', name].sort().join('+'), 'true', 'map', '0'], `★⑪ 지도 위 [${k}] → 그 판이 지도 위에 뜸 · Esc 둘에 그 판 · 지도`);
  }
  await reset(); await key('k'); await key('i'); await key('m'); const c0 = await seen(); await key('k');
  is([c0, await open(), await esc(), await esc()], ['inv+map+side:craft(보임 map)', 'inv+side:craft', 'inv', '0'], '★★⑫ [K] [I] [M] 뒤 [K] → 지도만 닫히고 제작 창은 열린 채 줄의 맨 위');
  //   시설 창은 1.2초마다 오는 진짜 답(near:null)이 닫으므로 한 숨에 묻는다
  const auto2 = (P, cover = 'bigMapPanel', ko = '지도') => P.evaluate(([cover, ko]) => {
    document.getElementById('sidePanel').style.transition = 'none';   // 밀려 들어오는 0.18초를 건너뛰고 선 자리를 묻는다
    const st = () => [document.getElementById(cover).classList.contains('hidden') ? '-' : ko, window.__getActiveSide() || '-'].join('/');
    const hit = (e) => { const b = e.getBoundingClientRect(), h = document.elementFromPoint(b.left + 80, b.top + 12); return !!h && document.getElementById(cover).contains(h); };
    handleMessage(primaryZoneId, { type: 'facility', near: { bid: 't2340', kind: 'campfire', ko: '모닥불', mine: true }, recipes: [], queue: [] }, conns.get(primaryZoneId));
    const out = [st() + (hit(document.getElementById('sidePanel')) ? ` ${ko} 위` : ' 창이 위')];
    for (let i = 0; i < 2; i++) { document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true, cancelable: true })); out.push(st()); }
    return out;
  }, [cover, ko]);
  await reset(); await key('m');
  is(await auto2(page), ['지도/facility 지도 위', '-/facility', '-/-'], '★★⑬ 지도를 편 채 저절로 열린 시설 창은 지도 밑 → Esc 첫 번에 지도 · 둘째에 시설 창');
  await reset(); await page.evaluate(() => { evNearVid = 0; }); await key('Shift+G'); await key('m');
  is([await seen(), await esc()], ['map(보임 map)', '0'], '★★⑭ 마을 화면 위 [M] → 마을 화면이 닫히고 지도가 맨 위 · Esc 하나에 닫힘');
  await reset(); await key('m'); const m1 = await open(); await key('m');
  is([m1, await open()], ['map', '0'], '⑮ 지도 제 글자쇠 [M] 여닫기 그대로');

  // ⑯ ~ ⑲ ★[T2341] 마을 화면 · 요리 창 · 마을 시세 판이 덮은 채
  const village = async (E) => { await E.page.evaluate(() => { evNearVid = 0; }); await E.key('Shift+G'); };
  for (const [k, name] of KEYS) {
    await reset(); await village(A); const s0 = await seen(); await key(k); await sleep(200);
    is([s0, await seen(), await esc()], ['village(보임 village)', `${name}(보임 ${name.split(':')[0]})`, '0'], `★★⑯ 마을 화면 위 [${k}] → 마을 화면이 닫히고 그 판이 맨 위 · Esc 하나에 닫힘`);
  }
  await reset(); await village(A); const v1 = await open(); await village(A);
  is([v1, await open()], ['village', '0'], '⑯ 마을 화면 제 글자쇠 [Shift G] 여닫기 그대로');
  await reset(); await village(A); await key('Shift+Y');
  is([await open(), String((await top()).split('+').includes('sound')), await esc(), await esc()], ['sound+village', 'true', 'village', '0'], '⑯ 마을 화면 위 [Shift Y] → 소리 칸은 그 위에 뜸 그대로 · Esc 둘');
  await reset(); await key('m'); await village(A); const w0 = await open(); await key('k'); await sleep(200);
  is([w0, await seen(), await esc()], ['map+village', 'side:craft(보임 side)', '0'], '★★⑰ 지도 + 마을 화면 위 [K] → 둘 다 닫히고 제작 창이 맨 위');
  await reset(); await key('m'); await village(A); await key('m');
  is([await seen(), await esc()], ['map(보임 map)', '0'], '★⑰ 지도 + 마을 화면 위 [M] → 마을 화면만 닫히고 지도가 드러남');
  await reset(); await key('k'); await key('i'); await village(A); await key('k');
  is([await open(), await esc(), await esc()], ['inv+side:craft', 'inv', '0'], '★★⑰ [K] [I] 뒤 마을 화면 위 [K] → 마을 화면만 닫히고 제작 창은 열린 채 줄의 맨 위');
  await reset(); await village(A);
  is(await auto2(page, 'vvPane', '마을'), ['마을/facility 마을 위', '-/facility', '-/-'], '★⑱ 마을 화면을 편 채 저절로 열린 시설 창은 그 밑 → Esc 첫 번에 마을 화면');
  for (const [k, name] of [['k', 'side:craft'], ['i', 'inv']]) {
    await reset(); await key('r'); const s0 = await seen(); await key(k); await sleep(200);
    is([s0, await seen(), await esc()], ['cook(보임 cook)', `${name}(보임 ${name.split(':')[0]})`, '0'], `★★⑲ 요리 창 위 [${k}] → 요리 창이 닫히고 그 판이 맨 위`);
  }
  await reset(); await page.evaluate("openVillageMarket('시험')"); await key('r');
  is([await seen(), await esc()], ['cook(보임 cook)', '0'], '★⑲ 마을 시세 판 위 [R] → 시세 판이 닫히고 요리 창이 맨 위');
  await reset(); await key('r'); await key('m');
  is([await seen(), await esc(), await esc()], ['cook+map(보임 map)', 'cook', '0'], '⑲ 요리 창 위 [M] → 지도는 그 위에 뜸 · Esc 둘에 지도 · 요리');
  await A.ctx.close();

  const B3 = await enter('bait3'); await B3.reset(); await B3.key('m'); await B3.key('k');
  const b3 = [await B3.open(), await B3.top()]; await B3.ctx.close();
  ok(BAITS.bait3.n === 1 && b3[0] === 'map+side:craft' && b3[1] === 'map', '미끼 ㉢ 글자쇠가 지도를 안 닫음 → ⑪ 빨강(제작 창이 지도 밑)', `바꾼 자리 ${BAITS.bait3.n} · ${b3.join(' · 보임 ')}`);
  const B5 = await enter('bait5'); await B5.reset(); await village(B5); await B5.key('k');
  const b5 = [await B5.open(), await B5.top()]; await B5.ctx.close();
  ok(BAITS.bait5.n === 1 && b5[0] === 'side:craft+village' && b5[1] === 'village', '미끼 ㉤ 덮는 판을 지도만으로 봄 → ⑯ 빨강(제작 창이 마을 화면 밑)', `바꾼 자리 ${BAITS.bait5.n} · ${b5.join(' · 보임 ')}`);
  const B4 = await enter('bait4'); await B4.reset(); await B4.key('m');
  const b4 = await auto2(B4.page); await B4.ctx.close();
  ok(BAITS.bait4.n === 1 && b4[0] === '지도/facility 지도 위' && b4[1] === '지도/-', '미끼 ㉣ 줄이 덮는 판을 안 봄 → ⑬ 빨강(Esc 첫 번이 안 보이는 시설 창을 닫음)', `바꾼 자리 ${BAITS.bait4.n} · ${b4.join(' → ')}`);

  const B1 = await enter('bait1'); await B1.reset(); await B1.key('k'); await B1.key('i'); await B1.key('m');
  const b1 = [await B1.open(), await B1.esc()]; await B1.ctx.close();
  ok(BAITS.bait1.n === 1 && b1[0] === 'inv+map+side:craft' && b1[1] === '0', '미끼 ㉠ 줄의 판을 다 닫음 → ① 빨강', `바꾼 자리 ${BAITS.bait1.n} · ${b1.join(' → ')}`);
  const B2 = await enter('bait2'); await B2.reset(); await B2.key('i'); await B2.key('k'); await B2.page.click('#spClose'); await sleep(250);
  const b2 = [await B2.open(), await B2.esc()]; await B2.ctx.close();
  ok(BAITS.bait2.n === 1 && b2[0] === 'inv' && b2[1] === 'inv', '미끼 ㉡ 닫힌 판을 줄에서 안 거름 → ③ 빨강(Esc 가 헛돎)', `바꾼 자리 ${BAITS.bait2.n} · ${b2.join(' → ')}`);
  ok(errs.length === 0, '페이지 오류 0', errs.slice(0, 3).join(' | '));
  await browser.close();
  console.log(`\n결과 ${pass}/${fail}`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
