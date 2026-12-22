#!/usr/bin/env node
// @regress
// @nightly A   ← 야간 세 밤 분할(T238) · 실서버 판 하나 · 실클라 하나(약 1분 반)
// @bait 2
// === scripts/e2e-t2338-water-same.js — 물 그림을 싸게 고친 뒤에도 화면이 화소까지 같다 (T2338 · 실클라) ==========
// ★왜 [지시 T2338]: 물 층은 물가 프레임의 2/3 였다. 고친 것 — ㉮ 셰이더가 속이 다 젖은 자리에서 물가 탭을 건너뜀 ㉯ 마른 화소를 먼저 버림(T1052 를 늘 켬)
//   ㉰ 젖은 칸이 보이는 네모만 그리고 옮김 ㉱ 물가 단면 · 흐름 무늬를 기억으로. 넷 다 "답은 같고 셈만 준다"가 약속이다.
// 잴 것: 한 페이지 · 같은 순간(시계 · 난수 · 물 시각을 못 박음)에 **고치기 앞 글**(`fixture-t2338-old-water.js`)과 지금 글로 화면을 통째로 그려 다른 화소를 센다(`lib-t2338-same.js`).
//   ⓐ 장면 여섯: 강가 낮(안개 가장자리가 화면에 걸침) · 강가 밤 · 눈 덮인 강가 · 바닷가 낮 · 바닷가 밤 · 바다를 본 뒤 다시 강가 — 다른 화소 0
//   ⓑ 걷는 꼴: 카메라를 옮겨 가며 물 층만(½ 해상도 켬 · 끔) 그려 다른 화소 0 · 올린 무늬 바이트도 같음
//   ⓒ 정말 줄었나: 강가에서 셰이더가 도는 네모가 옛 글보다 좁다 · 물이 안 보이는 자리는 셰이더를 안 부른다
//   ★바다 → 강가 차례가 중요하다: 좁힌 네모 밖에 앞 장면의 물이 남으면 가장자리 한 줄이 비친다(고치다 실제로 981 화소로 잡힘).
// 미끼(페이지 안): ㉠ 젖은 네모를 40px 좁게 잡으면 → ⓐ 빨강 · ㉡ 셰이더가 "다 젖음"을 한 점만 보고 정하면 → ⓐ 빨강
// 이 게임의 강은 겨울에 얼지 않는다(얼음 그림이 없다) — 겨울 장면은 눈 7 cm 로 잰다.
// 실행: node scripts/e2e-t2338-water-same.js
'use strict';
if (require.main === module) require('./lib-port').hold(3010, 3020);
const path = require('path');
const { spawn } = require('child_process');
const FB = require('./fixture-boot'), FX = require('./fixture-clock'), SM = require('./lib-t2338-same');
const ROOT = path.join(__dirname, '..');
const CDB = `/tmp/e2e-t2338-c-${process.pid}.db`, ZDB = `/tmp/e2e-t2338-z-${process.pid}.db`;
{ const LT = require('./lib-tmp'); LT.own(CDB); LT.own(ZDB); }
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const procs = [];
function boot(file, env) {
  const p = spawn(process.execPath, [path.join(ROOT, 'server', file)], { cwd: ROOT, env: Object.assign({}, process.env, env), stdio: ['ignore', 'pipe', 'pipe'] });
  p.stdout.on('data', () => {}); p.stderr.on('data', () => {}); procs.push(p); return p;
}
process.on('exit', () => { for (const p of procs) { try { p.kill('SIGKILL'); } catch (e) {} } });
// 자리 — 페이지의 물 판정으로 고른다: 강 곁 뭍 칸(둘레에 바다 없음) · 바다 곁 뭍 칸 · 물에서 먼 뭍 칸(존 좌표)
function sites() {
  const c = conns.get(primaryZoneId), ox = c.meta.worldOffsetX || 0, oy = c.meta.worldOffsetY || 0, z = zonesMeta[primaryZoneId], NX = Math.floor(z.zoneWidth / 32), NY = Math.floor(z.zoneHeight / 32), o = {};
  const A = (x, y) => [ox + x * 32 + 16, oy + y * 32 + 16], wat = (x, y) => isWaterAtAbs(...A(x, y)), sea = (x, y) => sfxSeaAt(...A(x, y)), bad = (x, y) => isTerrainBlockedAtAbs(...A(x, y));
  let s = 2338; const rnd = () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  const bank = (x, y) => [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [x + a, y + b]).find(([a, b]) => !bad(a, b));
  const S = [...(waterTilesByZone[primaryZoneId] || [])];
  for (let i = 0; i < 60000 && S.length && !o.sea; i++) { const [x, y] = S[Math.floor(rnd() * S.length)].split('_').map(Number); if (x < 40 || y < 40 || x > NX - 40 || y > NY - 40) continue; const e = bank(x, y); if (e) o.sea = e; }
  for (let i = 0; i < 60000 && !o.river; i++) { const x = 80 + Math.floor(rnd() * (NX - 160)), y = 80 + Math.floor(rnd() * (NY - 160)); if (!wat(x, y) || sea(x, y)) continue; const e = bank(x, y); if (!e) continue; let n = 0; for (let a = -12; a <= 12; a++) for (let b = -12; b <= 12; b++) { if (sea(x + a, y + b)) n = -1e9; if (wat(x + a, y + b)) n++; } if (n > 60 && n < 300) o.river = e; }
  for (let i = 0; i < 6000 && !o.dry; i++) { const x = 100 + Math.floor(rnd() * (NX - 200)), y = 100 + Math.floor(rnd() * (NY - 200)); if (bad(x, y)) continue; let w = false; for (let a = -72; a <= 72 && !w; a += 2) for (let b = -72; b <= 72 && !w; b += 2) w = wat(x + a, y + b); if (!w) o.dry = [x, y]; }
  for (const k in o) o[k] = [o[k][0] * 32 + 16, o[k][1] * 32 + 16]; return o;
}

(async () => {
  console.log('\n=== T2338 물 그림 — 고치기 앞 글과 화소까지 같다 (Chromium) ===');
  // 바다 칸(해안 물 칸)은 바다 존이 존 표에 있어야 구워진다 ⇒ ENABLED_ZONES 를 안 좁힌다(띄우는 존은 하나)
  const c = boot('central.js', { PORT: '3010', DB_PATH: CDB, PUBLIC_HOST: 'localhost' }), cu = FB.waitUp(c, /central server up on/, { name: 'central' });
  const z = boot('zone.js', { PORT: '3020', ZONE_ID: 'hanbando', DB_PATH: ZDB, CENTRAL_URL: 'http://localhost:3010', VILLAGE_MAX: '2', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', ENABLE_WILDLIFE: '0', E2E_GIVE: '1' });
  const zu = FB.waitUp(z, /zone server up on/, { name: 'zone', capMs: 300000 });
  const a = await cu, b = await zu; if (!a.ok || !b.ok) { console.log(a.why || b.why); process.exit(1); }
  const { chromium } = require('playwright'); const br = await chromium.launch({ headless: true, args: ['--mute-audio'] });
  const pg = await (await br.newContext({ viewport: { width: 1000, height: 700 } })).newPage(); const errs = []; pg.on('pageerror', (e) => errs.push(String(e).slice(0, 160)));
  await pg.goto('http://localhost:3010/', { waitUntil: 'domcontentloaded' });
  await pg.waitForFunction(() => { const q = document.getElementById('enter'); return !!(q && q.onclick && !q.disabled); }, { timeout: 60000 });
  await pg.fill('#name', 't2338'); await pg.click('#enter');
  const w = await FX.waitInWorld(pg); if (!w.ok) { console.log('입장 실패', w.why || ''); process.exit(1); }
  await sleep(3000); await SM.install(pg);
  const P = await pg.evaluate(sites); ok(P.river && P.sea && P.dry, '자리 셋(강가 · 바닷가 · 물 먼 들)을 찾았다', JSON.stringify(P)); if (!P.river || !P.sea || !P.dry) process.exit(1);
  const say = (m) => pg.evaluate((x) => window.__sendPrimary(x), m);
  const go = async (p) => {   // 카메라가 닿을 때까지
    await say({ type: '__e2e_body', hp: 100, quiet: true, hunger: 90, thirst: 90, cold: 0 }); await say({ type: 'teleport_debug', x: p[0], y: p[1] });
    await pg.waitForFunction(([x, y]) => { const m = conns.get(primaryZoneId).meta; return Math.hypot(_lastCamAbs.x - (m.worldOffsetX || 0) - x, _lastCamAbs.y - (m.worldOffsetY || 0) - y) < 60; }, p, { timeout: 30000 }).catch(() => {}); await sleep(1500);
  };
  const judge = (nm, r, wet) => ok(r.same[0] === 0 && r.self[0] === 0 && r.water > wet, `★ⓐ ${nm}: 다른 화소 0`, `${r.same[0]} / ${r.px} · 해시 ${r.hOld} = ${r.hNew} · 제 짝 ${r.self[0]} · 물 화소 ${r.water} · 밝기 ${r.lum}`);
  const PX = 1000 * 700;

  await go(P.river);
  const day = await SM.scene(pg, 0.25); judge('강가 낮', day, PX * 0.03);
  ok(day.dark > PX * 0.03, 'ⓐ 그 장면에 안 가 본 검은 안개가 걸쳐 있다', `검은 화소 ${day.dark}`);
  ok(day.prisms > 5, 'ⓐ 물가 단면이 서 있다', day.prisms);
  const night = await SM.scene(pg, 0.8, 3); judge('강가 밤', night, 1000); ok(night.lum < day.lum * 0.75, 'ⓐ 밤이 낮보다 어둡다', `${day.lum} → ${night.lum}`);
  const lr = await SM.layer(pg, 7, 170); ok(lr.bad === 0 && lr.texBad === 0 && lr.wet > 4, '★ⓑ 강가 걷는 꼴: 물 층 다른 화소 0 · 무늬 바이트 같음', JSON.stringify(lr));

  ok(lr.area < lr.areaOld * 0.9, '★ⓒ 강가를 걷는 동안 셰이더가 도는 네모의 합이 옛 글보다 좁다', `${lr.areaOld} → ${lr.area} 화소`);

  await go(P.sea);
  judge('바닷가 낮', await SM.scene(pg, 0.25), PX * 0.1); judge('바닷가 밤', await SM.scene(pg, 0.8, 3), 1000);
  const ls = await SM.layer(pg, 7, 170); ok(ls.bad === 0 && ls.texBad === 0 && ls.wet > 4, '★ⓑ 바닷가 걷는 꼴: 물 층 다른 화소 0 · 무늬 바이트 같음', JSON.stringify(ls));

  await go(P.river);
  judge('바다를 본 뒤 다시 강가', await SM.scene(pg, 0.25), PX * 0.03);
  // 미끼 ㉠ — 젖은 네모를 40px 좁게
  await pg.evaluate(() => { const f = window.__wr0 = _t2338WetRect; window.__wrN = 0; _t2338WetRect = (...q) => { const r = f(...q); if (r) window.__wrN++; return r && [r[0] + 40, r[1] + 40, r[2] - 40, r[3] - 40]; }; });
  const b1 = await SM.scene(pg, 0.25, 2), na = await pg.evaluate(() => window.__wrN); ok(na > 0 && b1.same[0] > 0, '★미끼 ㉠ 젖은 네모를 40px 좁게 잡으면(바꾼 자리 = 좁힌 네모 수) ⓐ 빨강', `바꾼 자리 ${na} · 다른 화소 ${b1.same[0]}`);
  await pg.evaluate(() => { _t2338WetRect = window.__wr0; });
  // 미끼 ㉡ — 셰이더의 "다 젖음"을 한 점(R = 0)으로 정하게 다시 짓는다(바꾼 자리를 센다)
  const nb = await pg.evaluate(() => { let n = 0; const G = WebGLRenderingContext.prototype, f = G.shaderSource, A = 'float allWet(vec2 p){ float R=1.6+0.5*uFuzz+1.0;'; window.__wgl0 = Object.assign({}, _wgl, { uni: Object.assign({}, _wgl.uni) });
    G.shaderSource = function (s, t) { n += t.split(A).length - 1; return f.call(this, s, t.replace(A, 'float allWet(vec2 p){ float R=0.0;')); }; _wgl.ok = null; const r = _waterInit(); G.shaderSource = f; _wfCache.key = null; return r ? n : -1; });
  const b2 = await SM.scene(pg, 0.25, 2); ok(nb === 1 && b2.same[0] > 0, '★미끼 ㉡ "다 젖음"을 한 점만 보고 정하면(바꾼 자리 1) ⓐ 빨강', `바꾼 자리 ${nb} · 다른 화소 ${b2.same[0]}`);
  await pg.evaluate(() => { Object.assign(_wgl, window.__wgl0); _wfCache.key = null; });
  // 눈 — 서버가 주는 깊이 그대로
  await say({ type: '__e2e_snow', snow: 1, snowCm: 7 }); await pg.waitForFunction(() => myWeather && myWeather.snowCm > 6.9, null, { timeout: 15000 }).catch(() => {}); await sleep(1500);
  const sn = await SM.scene(pg, 0.25); judge('눈 덮인 강가', sn, PX * 0.03); ok(sn.lum > day.lum * 1.05, 'ⓐ 눈이 덮여 낮보다 밝다', `${day.lum} → ${sn.lum}`);

  await go(P.dry);
  const nd = await pg.evaluate(() => { const g = _wgl.gl, f = g.drawArrays; let n = 0; g.drawArrays = function () { n++; return f.apply(g, arguments); }; for (let i = 0; i < 5; i++) render(); delete g.drawArrays; return n; });
  ok(nd === 0, '★ⓒ 물이 안 보이는 자리는 셰이더를 안 부른다', `다섯 판에 ${nd}번`);
  ok(errs.length === 0, '쪽 오류 0', errs.join(' | '));
  console.log(`\n결과: ${pass} 통과 / ${fail} 실패`);
  await br.close(); process.exit(fail ? 1 : 0);
})().catch((e) => { console.log('  ✗ 하네스 오류', e && e.stack); console.log(`\n결과: ${pass} 통과 / ${fail + 1} 실패`); process.exit(1); });
