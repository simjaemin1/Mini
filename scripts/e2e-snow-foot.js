// =============================================================================
// e2e-snow-foot.js — 눈 발길: 다진 칸은 흰 채 얇다(브라우저 · 켬 존 하나) [T1686 2026-12-06 · S3 · 카드 할 일 4]
// @bait 1
// @pixel    ← ★[T104] 프레임을 화소로 잰다(`page.screenshot` → 눈 화소) — 렌더 층을 만지는 카드는 이 표를 전수로 돌려라.
//
// 재는 것(카드 할 일 4 — 화소와 클라 깊이 훅 `__snowFootAt` 둘 다):
//   ⓐ 발길 0 인 길 칸 = 옆 풀밭과 같은 깊이 — 같은 칸을 길 이름표 없이 · 붙여 찍은 눈 화소가 같다(길 이름표로 벗기지 않는다)
//   ⓑ 발길이 늘수록 깊이가 이어져 준다(n 0 → 100 · 한 걸음 깊이 차 ≤ 첫 걸음 몫 · 눈 화소 단조 · 계단 0)
//   ⓒ 길 아닌 칸도 밟으면 준다(n 40 → 깊이 · 눈 화소 ↓)
//   ⓓ 같은 자리 두 창 = 같은 눈 화소(서버 정본 상자 · 두 창 그림 흔들림 = 칸 화소 2 % 안 — 첫 판 실측 587 · 581)
//   ⓔ 눈 없는 날 스냅 +0 B(게이지에 `snowFoot` 칸 0 — 전에 실은 소켓엔 거둠 `null` 한 줄 16 B) · 눈 있는 날 한 화면 실측 바이트
//   ⓕ 끔 = 종전 — 이 하네스는 켬만 띄운다: 끔은 `e2e-snow-layers` (라)(끔 판 = 옛 클라 화소) · `test-snow-foot` ⑥ 이 본다
// ★미끼(@bait) — 길 이름표로 눈을 벗기는 사본(`_gtSnowPaint` 길 줄을 종전 꼴로 · 바꾼 자리 1 · `route`) → ⓐ 빨강
// 그림(판정용 · `SNOW_FOOT_SHOTS=<폴더>` 일 때만 · 판정 밖): 길 띠 셋(★[T1963] 발길 0 · 4 · 111 = 하루 밟은 수)을 가장 깊은 날 · 녹는 날 · 사흘 뒤 깊이에서 · 고치기 앞 식 ↔ 뒤 식
// 사용: node scripts/e2e-snow-foot.js
// =============================================================================
'use strict';
if (require.main === module) require('./lib-port').hold(3010, 3020);
const path = require('path');
const fs = require('fs');
const os = require('os');
const { spawn } = require('child_process');
const FB = require('./fixture-boot');
const FX = require('./fixture-clock');
const { PNG } = require('pngjs');
const ROOT = path.join(__dirname, '..');
const CPORT = 3010, ZPORT = 3020;
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'e2e-snow-foot-'));
const SHOTS = process.env.SNOW_FOOT_SHOTS || '';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
let pass = 0, fail = 0;
const say = (s) => console.log(s);
const ok = (c, m, x) => { if (c) pass++; else fail++; say((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); return !!c; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const procs = []; FB.reapOnExit(procs);
function boot(name, file, env) {
  const p = spawn(process.execPath, [file], { env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'], cwd: ROOT });
  const lg = fs.createWriteStream(path.join(TMP, `${name}.log`)); p.stdout.pipe(lg); p.stderr.pipe(lg); procs.push(p); return p;
}
const WRAP = path.join(TMP, 'zone-wrap.js');
fs.writeFileSync(WRAP, `const path=require('path');const ROOT=${JSON.stringify(ROOT)};
const cfg=require(path.join(ROOT,'server','zone-config'));
const d=86400000; cfg.WORLD.dayLengthMs=d; cfg.WORLD.worldEpoch=Date.now()-Math.round(d*0.25);
require(path.join(ROOT,'server','zone.js'));`);
const ZENV = { PORT: String(ZPORT), ZONE_ID: 'hanbando', DB_PATH: path.join(TMP, 'zone.db'), CENTRAL_URL: `http://localhost:${CPORT}`,
  VILLAGE_MAX: '2', VILLAGE_LIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', ENABLE_WILDLIFE: '0', E2E_GIVE: '1', T487_SNOW: '1' };
const DAY = FX.anchorDays().winter;
const SF = require(path.join(ROOT, 'server', 'snow-foot.js'));
const lum = (d, i) => d[i] * 0.30 + d[i + 1] * 0.59 + d[i + 2] * 0.11;

async function enter(browser, route) {
  const ctx = await browser.newContext({ viewport: { width: 1400, height: 900 } });
  if (route) await ctx.route(route.glob, route.fn);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => say('  [클라 오류] ' + String(e.message).slice(0, 160)));
  const foot = [];   // 받은 게이지의 `snowFoot` 바이트(칸 자체 JSON 길이)
  page.on('websocket', (ws) => ws.on('framereceived', (f) => {
    const s = typeof f.payload === 'string' ? f.payload : ''; if (!s.startsWith('{"type":"gauges"')) return;
    const i = s.indexOf('"snowFoot":'); foot.push({ at: Date.now(), has: i >= 0, bytes: i >= 0 ? (s.length - s.replace(/,"snowFoot":(null|\{[^}]*\})/, '').length) : 0, len: s.length });
  }));
  await page.goto(`http://localhost:${CPORT}/`);
  await page.waitForFunction(() => { const b = document.getElementById('enter'); return !!(b && b.onclick && !b.disabled); }, { timeout: 90000 }).catch(() => {});
  try { const b = await page.$('#enter'); if (b) await b.click(); } catch (e) { }
  const w = await FX.waitInWorld(page);
  await page.evaluate(() => { const t = window.__terrain19; if (t) { t.windOff = true; t.waterOff = true; t.entBoxes = true; } }).catch(() => {});
  await page.waitForFunction(() => typeof window.__rainForce === 'function', { timeout: 60000 }).catch(() => {});
  await page.evaluate(() => { if (typeof window.__rainForce === 'function') window.__rainForce({ precip: 0 }); }).catch(() => {});
  const fx = w.ok ? await FX.setClock(page, { day: DAY, night: false }) : { ok: false };
  return { ctx, page, foot, ok: w.ok && fx.ok };
}
const send = (page, m) => page.evaluate((o) => window.__sendPrimary(o), m);
const warp = async (page, x, y) => { await send(page, { type: 'teleport_debug', x, y }); await sleep(2500); };
async function setCm(page, cm) {
  await send(page, { type: '__e2e_snow', snowCm: cm });
  for (let i = 0; i < 30; i++) { const w = await page.evaluate(() => (window.__wx ? window.__wx() : null)); if (w && Math.abs((w.snowCm || 0) - cm) < 1e-3) return true; await sleep(300); }
  return false;
}
async function setFoot(page, cells) { await send(page, { type: '__e2e_snow', foot: cells }); await sleep(2600); }
const UI = (hide) => { const cv = document.querySelector('canvas'); for (const el of document.body.querySelectorAll('*')) {
  if (hide) { const st = getComputedStyle(el); if ((st.position === 'fixed' || st.position === 'absolute') && !el.contains(cv) && st.visibility !== 'hidden') { el.dataset.t1686 = '1'; el.style.visibility = 'hidden'; } }
  else if (el.dataset.t1686) { el.style.visibility = ''; delete el.dataset.t1686; } } };
async function shot(page) { await page.evaluate(UI, true); await sleep(900); const b = await page.screenshot(); await page.evaluate(UI, false); return PNG.sync.read(b); }
// 칸 다이아(반폭 24 · 반높이 12) 안에서 base 보다 휘도가 20 넘게 오른 화소(눈 화소) 수
async function snowPx(page, png, base, cell) {
  const s = await page.evaluate(([x, y]) => window.__cellScreen(x, y), cell);
  if (!s) return -1;
  let n = 0; const W = png.width;
  for (let y = Math.ceil(s.y - 12); y <= s.y + 12; y++) for (let x = Math.ceil(s.x - 24); x <= s.x + 24; x++) {
    if (Math.abs(x - s.x) / 24 + Math.abs(y - s.y) / 12 > 1) continue;
    const j = (y * W + x) * 4; if (lum(png.data, j) - lum(base.data, j) >= 20) n++;
  }
  return n;
}
const atCell = (page, c) => page.evaluate(([x, y]) => window.__snowFootAt(x, y), c);

// 한 판 — ⓐ ⓑ ⓒ (정본 · 미끼가 같은 자로 잰다)
async function judgeA(E, SPOT, R, G) {
  await warp(E.page, SPOT.x, SPOT.y);
  await setCm(E.page, 0); await setFoot(E.page, [[R[0], R[1], 0], [G[0], G[1], 0]]);
  const base = await shot(E.page);
  await setCm(E.page, 4);
  await sleep(1500);
  const plain = await shot(E.page), pR0 = await snowPx(E.page, plain, base, R);
  await E.page.evaluate((f) => window.__roadFeed(f), [R[0], R[1], 2]); await sleep(1500);
  const road = await shot(E.page), pR1 = await snowPx(E.page, road, base, R), hR = await atCell(E.page, R), hG = await atCell(E.page, G);
  return { base, pR0, pR1, hR, hG, isRoad: await E.page.evaluate(([x, y]) => { const t = window.__tileStateAt(x, y); return t ? t.road : -1; }, R) };
}

(async () => {
  say('=== 눈 발길 — 다진 칸은 흰 채 얇다 (T1686) ===');
  const central = boot('central', path.join(ROOT, 'server', 'central.js'), { PORT: String(CPORT), PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' });
  const cu = await FB.waitUp(central, /central server up on/, { name: 'central' }); if (!cu.ok) { say(cu.why); process.exit(1); }
  const z = boot('zone-on', WRAP, ZENV);
  const zu = await FB.waitUp(z, /zone server up on/, { name: 'zone(켬)', capMs: 300000 }); ok(zu.ok, '존 기동(켬 · T487_SNOW=1)');
  if (!zu.ok) process.exit(1);
  const { rows } = await FX.waitVillages(ZENV.DB_PATH);
  const V = rows[0];
  const { chromium } = require('playwright');
  const browser = await chromium.launch({ headless: true });
  const E = await enter(browser);
  ok(E.ok, `입장 · 겨울 낮(날 ${DAY})`);
  const SPOT = { x: V.cx * 32 + 16, y: V.cy * 32 + 16 + 160 };
  await warp(E.page, SPOT.x, SPOT.y); await sleep(3000);
  // 잴 칸 — 카메라 칸 둘레 땅 칸(길 아님 · 건물 없음) 둘: R(길로 세울 칸) · G(옆 풀밭) · 그 둘레 띠 셋(그림)
  const pick = await E.page.evaluate(() => {
    const c = window.__camCellLocal(), pm = conns.get(primaryZoneId).meta, zx = pm.worldOffsetX || 0, zy = pm.worldOffsetY || 0;
    const B = new Set(window.__getAllBuildings().map((b) => Math.floor((b.wx - zx) / 32) + ',' + Math.floor((b.wy - zy) / 32)));
    const free = (x, y) => { const t = window.__tileStateAt(x, y); return !!t && t.kind === 'land' && !t.road && !B.has(x + ',' + y); };
    for (let dy = 3; dy <= 8; dy++) for (let dx = -6; dx <= 6; dx++) { const x = c[0] + dx, y = c[1] + dy; if (free(x, y) && free(x + 1, y)) return { cam: c, R: [x, y], G: [x + 1, y] }; }
    return { cam: c };
  });
  ok(!!pick.R, '전제: 잴 칸 둘(땅 · 길 아님 · 건물 없음)', JSON.stringify(pick));
  if (!pick.R) process.exit(1);
  const { R, G } = pick;
  // ⓐ
  const A = await judgeA(E, SPOT, R, G);
  const aOk = (r) => r.isRoad > 0 && r.pR0 > 100 && Math.abs(r.pR1 - r.pR0) <= 0.05 * r.pR0 && r.hR && r.hG && Math.abs(r.hR.cm - r.hG.cm) < 1e-9 && r.hR.foot;
  ok(aOk(A), 'ⓐ 발길 0 인 길 칸 = 옆 풀밭과 같은 깊이(길 이름표 앞 · 뒤 눈 화소 같다)',
    `길 등급 ${A.isRoad} · 눈 화소 이름표 앞 ${A.pR0} → 뒤 ${A.pR1} · 깊이 길 ${A.hR && A.hR.cm} / 풀밭 ${A.hG && A.hG.cm} cm`);
  // ⓑ ⓒ — 발길 n 을 세우며
  const NS = [0, 1, 2, 3, 5, 8, 12, 20, 40, 100], rows2 = [];
  for (const n of NS) {
    await setFoot(E.page, [[R[0], R[1], n], [G[0], G[1], n]]);
    const p = await shot(E.page);
    rows2.push({ n, cmR: (await atCell(E.page, R)).cm, cmG: (await atCell(E.page, G)).cm, pxR: await snowPx(E.page, p, A.base, R), pxG: await snowPx(E.page, p, A.base, G) });
  }
  const c0 = rows2[0].cmR, step1 = c0 * (1 - SF.depthRatio(1));
  let mono = true, maxD = 0, pxMono = true;
  for (let i = 1; i < rows2.length; i++) {
    const a = rows2[i - 1], b = rows2[i];
    if (!(b.cmR < a.cmR) || !(b.cmG < a.cmG)) mono = false;
    maxD = Math.max(maxD, (a.cmR - b.cmR) / (b.n - a.n));
    if (b.pxR > a.pxR + 6 || b.pxG > a.pxG + 6) pxMono = false;
  }
  //   한 걸음씩(0 → 100) 클라 식 = 서버 식 · 한 걸음 차 ≤ 첫 걸음 몫(계단 0)
  const fine = await E.page.evaluate(() => { const F = uiCfg.snowSurf.foot, o = []; for (let n = 0; n <= 100; n++) o.push(F.RHO0 / (F.RHO_C - (F.RHO_C - F.RHO0) * Math.pow(1 - F.A, n)) * Math.pow(1 - (F.B || 0), n)); return o; });   // ★[T1963] 흩어짐 (1 − b)ⁿ
  let fineOk = true; for (let n = 0; n <= 100; n++) { if (Math.abs(fine[n] - SF.depthRatio(n)) > 1e-12) fineOk = false; if (n && fine[n - 1] - fine[n] > 1 - SF.depthRatio(1) + 1e-12) fineOk = false; }
  ok(mono && pxMono && maxD <= step1 + 1e-9 && fineOk && rows2[rows2.length - 1].cmR > 0, 'ⓑ 발길이 늘수록 깊이가 이어져 준다(단조 · 한 걸음 차 ≤ 첫 걸음 몫 · 눈 화소 안 는다 · 클라 식 = 서버 식 · ★[T1963] 0 으로 이어 가되 끊지 않는다)',
    rows2.map((r) => `n ${r.n}: ${r.cmR.toFixed(2)} cm ${r.pxR}px`).join(' · '));
  const g40 = rows2.find((r) => r.n === 40);
  ok(g40.cmG < rows2[0].cmG && g40.pxG < rows2[0].pxG, 'ⓒ 길 아닌 칸도 밟으면 준다(n 40)', `풀밭 칸 ${rows2[0].cmG.toFixed(2)} → ${g40.cmG.toFixed(2)} cm · 눈 화소 ${rows2[0].pxG} → ${g40.pxG}`);
  // ⓓ 두 창
  //   ★[T1963] R 발길 20 → 10 — 새 식에서 n 20 은 4 cm 땅의 덮인 몫 눈금이 20.47(반올림 문턱 20.5 바로 밑)이라 두 창의 깊이 소수 끝자리 차가 눈금 하나(화소 ~20)로 갈렸다. n 10 = 33.96(T1686 때 n 20 의 34.9 와 같은 자리)
  await setFoot(E.page, [[R[0], R[1], 10], [G[0], G[1], 5]]);
  const E2 = await enter(browser);
  await warp(E2.page, SPOT.x, SPOT.y); await setCm(E2.page, 4); await sleep(12000);   // 둘째 창의 첫 상자(10초) · 같은 자리
  await warp(E.page, SPOT.x, SPOT.y); await sleep(12000);
  const p1 = await shot(E.page), p2 = await shot(E2.page);
  const h1 = [await atCell(E.page, R), await atCell(E.page, G)], h2 = [await atCell(E2.page, R), await atCell(E2.page, G)];
  const s1 = [await snowPx(E.page, p1, A.base, R), await snowPx(E.page, p1, A.base, G)], s2 = [await snowPx(E2.page, p2, A.base, R), await snowPx(E2.page, p2, A.base, G)];
  ok(h1[0].n === h2[0].n && h1[1].n === h2[1].n && h1[0].n === 10 && [0, 1].every((i) => Math.abs(s1[i] - s2[i]) <= Math.max(3, 0.02 * s1[i])), 'ⓓ 같은 자리 두 창 = 같은 발길 · 같은 눈 화소(서버 상자)',
    `창 1 n ${h1.map((h) => h.n).join('/')} 화소 ${s1.join('/')} · 창 2 n ${h2.map((h) => h.n).join('/')} 화소 ${s2.join('/')}`);
  await E2.ctx.close().catch(() => {});
  // ⓔ 스냅 바이트 — 마을 한가운데 상자(R · G 발길 둘 + 걸은 칸) · 눈 없는 날
  const fb = E.foot.filter((f) => f.has && f.bytes > 30);
  const maxB = fb.reduce((m, f) => Math.max(m, f.bytes), 0);
  await setCm(E.page, 0); await sleep(1500); const t0 = Date.now(); await sleep(13000);
  const after = E.foot.filter((f) => f.at > t0);
  ok(maxB > 0 && maxB <= Math.ceil(SF.BOX_N / 3) * 4 + 60 && after.length >= 8 && after.every((f) => !f.has || f.bytes <= 20), 'ⓔ 스냅 — 눈 있는 날 상자 한 칸 한 바이트 · 눈 없는 날 +0 B(게이지 칸 0)',
    `실은 칸 ${maxB} B(상자 ${SF.BOX_N}칸 · base64) · 게이지 ${E.foot.length}통 중 실은 것 ${fb.length} · 눈 없앤 뒤 ${after.length}통 중 실은 것 ${after.filter((f) => f.has && f.bytes > 20).length}(거둠 ${after.filter((f) => f.has && f.bytes <= 20).length})`);
  // 그림(판정 밖) — 길 띠 셋을 가장 깊은 날(7.2 cm) · 녹는 날(0.96 cm) · 사흘 뒤(0 cm)
  //   ★[T1963 · 판정 122] 띠 = 발길 0 · 4 · 111(하루 밟은 수 — T1686 진짜 발길 판: 걸은 칸 가운데 값 4번 · 밭 가운데 111번 · 한 칸 최대 125번).
  //   같은 자리 · 같은 띠를 고치기 앞 식(흩어짐 b 0 = T1686 · 클라 `uiCfg.snowSurf.foot.B` 를 0 으로)과 뒤 식으로 한 장씩 → `-앞` · `-뒤`.
  if (SHOTS) {
    const PFX = process.env.SNOW_FOOT_SHOTS_PFX || 'T1963', BANDS = [[2, 0], [4, 4], [6, 111]];
    const cam = pick.cam, band = [];
    for (const [k, n] of BANDS) for (let i = -5; i <= 5; i++) band.push([cam[0] + i, cam[1] + k, n]);
    await E.page.evaluate((f) => window.__roadFeed(f), band.flatMap((b) => [b[0], b[1], 2]));
    const B0 = SF.FOOT.B;
    const setB = (b) => E.page.evaluate((x) => { uiCfg.snowSurf.foot = Object.assign({}, uiCfg.snowSurf.foot, { B: x }); }, b);
    const clip = { x: 200, y: 200, width: 1000, height: 560 };
    const scenes = [['1-가장깊은날-7.2cm', 7.2, band], ['2-녹는날-0.96cm', 0.96, band], ['3-사흘뒤-0cm', 0, band], ['4-외딴길-발길0-7.2cm', 7.2, band.map((b) => [b[0], b[1], 0])]];
    for (const [nm, cm, feet] of scenes) for (const [tag, b] of [['앞', 0], ['뒤', B0]]) {
      await setB(b); await setFoot(E.page, feet.map((f) => [f[0], f[1], 0])); await setFoot(E.page, feet);   // 지웠다 다시 세워 칸을 다시 굽는다(클라 식이 바뀐 것)
      await setCm(E.page, cm); await sleep(2500);
      const hs = []; for (const [k] of BANDS) hs.push(await atCell(E.page, [cam[0], cam[1] + k]));
      say(`    그림 ${nm}-${tag}: ` + hs.map((h, i) => `띠 ${i + 1} 발길 ${h.n} → ${h.cm == null ? '-' : h.cm.toFixed(2)} cm`).join(' · '));
      fs.writeFileSync(path.join(SHOTS, `${PFX}-${nm}-${tag}.jpg`), await E.page.screenshot({ type: 'jpeg', quality: 70, clip }));
    }
    await setB(B0);
    say(`    그림 여덟(넷 × 앞 · 뒤) → ${SHOTS}`);
  }
  await E.ctx.close().catch(() => {});
  // ★미끼 — 길 이름표로 눈을 벗기는 사본 → ⓐ 빨강
  {
    let n = -1;
    const from = 'if (st && st.road > 0 && !_t1686F()) return;';
    const B = await enter(browser, { glob: '**/client/10-r1-terrain.js*', fn: async (route) => {
      const r = await route.fetch(); let t = await r.text(); n = t.split(from).length - 1;
      if (n === 1) t = t.replace(from, 'if (st && st.road > 0) return;');
      const h = Object.assign({}, r.headers(), { 'content-length': String(Buffer.byteLength(t)) }); delete h['content-encoding'];
      await route.fulfill({ response: r, body: t, headers: h });
    } });
    const AB = await judgeA(B, SPOT, R, G);
    ok(n === 1 && !aOk(AB) && aOk(A), '★미끼 — 길 이름표로 눈을 벗기는 사본 → ⓐ 빨강(정본 초록)', `바꾼 자리 ${n} · 사본 눈 화소 이름표 앞 ${AB.pR0} → 뒤 ${AB.pR1}`);
    await B.ctx.close().catch(() => {});
  }
  await browser.close().catch(() => {});
  FB.stopKids(procs, 'SIGKILL');
  try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (e) { }
  say(`\n=== 눈 발길: 통과 ${pass} · 실패 ${fail} ===`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
