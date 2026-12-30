#!/usr/bin/env node
// (@regress 없음 — 러너 밖 · 카드 확인용 · 손으로 돈다)
// === scripts/e2e-t2460-aim.js — 도끼를 들고 덤불 곁에서 진짜 [E] (T2460) ==========================================
//
// 진짜 서버 · 진짜 화면 · 진짜 키: 돌도끼를 든 새 손님이 낚싯대 재료(풀)를 구하는 칸을 따라 덤불 곁에 선다. 나무가 덤불보다 가깝다.
//   ① 칸이 "덤불 곁에서 [E]"라 하고 [0] 손 비우기를 안 시킴 ② [E] 를 4초 쥠 → 덤불이 없어지고 풀 +1 · 나무 그대로 ③ 덤불이 없어진 뒤 다시 누르면 그 나무를 벰(일부러 베는 손)
// ⚠덤불의 철(`T2261_BERRY_SEASON`)은 끈다 — 이 판이 재는 것이 아니다. 자리는 그 세계에서 찾는다(덤불 닿음 · 나무가 더 가까움).
// 실행: node scripts/e2e-t2460-aim.js      옛 코드: bash scripts/pm-old-code-red.sh origin/main e2e-t2460-aim.js
'use strict';
if (require.main === module) require('./lib-port').hold(3010, 3020);
const path = require('path'), fs = require('fs'), { spawn } = require('child_process');
const FB = require('./fixture-boot'), FixClock = require('./fixture-clock.js');
const ROOT = path.join(__dirname, '..'), SHOTS = process.env.SHOTS || '/tmp/e2e-t2460-shots', CPORT = 3010, ZPORT = 3020;
fs.mkdirSync(SHOTS, { recursive: true });
const LT = require('./lib-tmp'), CDB = LT.file('e2e_t2460c', '.db'), ZDB = LT.file('e2e_t2460z', '.db');
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)), procs = [];
const boot = (file, env) => { const p = spawn(process.execPath, [path.join(ROOT, 'server', file)], { cwd: ROOT, env: Object.assign({}, process.env, env), stdio: ['ignore', 'pipe', 'pipe'] }); p.stdout.on('data', () => {}); p.stderr.on('data', () => {}); procs.push(p); return p; };
const shutdown = () => { for (const p of procs) { try { p.kill('SIGKILL'); } catch (e) {} } };
process.on('exit', shutdown);
const until = async (f, ms, step) => { const t = Date.now(); for (;;) { const v = await f(); if (v) return v; if (Date.now() - t > ms) return null; await sleep(step || 250); } };

(async () => {
  console.log('\n=== T2460 — 도끼를 들고 덤불 곁에서 진짜 [E] ===');
  const c = boot('central.js', { PORT: String(CPORT), DB_PATH: CDB, PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' }), cu = FB.waitUp(c, /central server up on/, { name: 'central' });
  const z = boot('zone.js', { PORT: String(ZPORT), ZONE_ID: 'hanbando', DB_PATH: ZDB, CENTRAL_URL: `http://localhost:${CPORT}`, ENABLE_VILLAGES: '1', VILLAGE_MAX: '2', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', ENABLE_WILDLIFE: '0', E2E_GIVE: '1', T2261_BERRY_SEASON: '0' }), zu = FB.waitUp(z, /zone server up on/, { name: 'zone', capMs: 300000 });
  ok((await cu).ok && (await zu).ok, '서버 둘이 떴다');
  const br = await require('./e2e-browser').launch({ headless: true }), pg = await (await br.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 })).newPage(), errs = [];
  pg.on('pageerror', (e) => errs.push(String(e.message).slice(0, 160)));
  await pg.goto(`http://localhost:${CPORT}/`, { waitUntil: 'domcontentloaded' });
  await until(() => pg.evaluate(() => { const s = document.getElementById('startZone'); return !!s && s.options.length > 0; }), 60000);
  await pg.click('#enter');
  ok((await FixClock.waitInWorld(pg)).ok, '새 손님이 들어왔다'); await sleep(2000);
  const send = (m) => pg.evaluate((q) => window.__sendPrimary(q), m);
  //   돌도끼를 들고 · 낚싯대 재료는 풀만 모자라게
  const CT = require('../server/stone-uses.js').CRUDE_TOOLS, rod = await pg.evaluate(() => Object.assign({}, recipes.crude_rod.cost)); delete rod.fiber;
  await send({ type: '__e2e_give', items: CT.crude_axe.cost }); await sleep(500); await send({ type: 'craft', recipe: 'crude_axe' }); await sleep(600); await send({ type: 'equip', tool: 'crude_axe' }); await sleep(600);
  await send({ type: '__e2e_give', items: rod }); await sleep(400);
  const inv = () => pg.evaluate(() => ({ wood: inventory.wood || 0, fiber: inventory.fiber || 0 }));
  //   자리 찾기 — 보이는 덤불마다 둘레 여덟 쪽 · 36 px 에 서서 나무가 더 가깝고 다른 덤불은 더 먼 곳
  const spot = () => pg.evaluate(() => {
    const c = conns.get(primaryZoneId), R = [...c.resources.values()].filter((r) => r.hp > 0), T = R.filter((r) => r.type === 'tree'), B = R.filter((r) => r.type === 'berry_bush'), ox = c.meta.worldOffsetX || 0, oy = c.meta.worldOffsetY || 0;
    for (const b of B) for (const d of [36, 30, 42]) for (let k = 0; k < 16; k++) {
      const x = Math.round(b.x + d * Math.cos(k * Math.PI / 8)), y = Math.round(b.y + d * Math.sin(k * Math.PI / 8)), dt = Math.min(...T.map((t) => Math.hypot(t.x - x, t.y - y)));
      if (!(dt > 12 && dt < d - 6) || B.some((q) => q !== b && Math.hypot(q.x - x, q.y - y) < 140) || onbLandAt(c, ox + b.x, oy + b.y, null)) continue;
      let wet = false; for (let a = -2; a <= 2; a++) for (let e = -2; e <= 2; e++) if (isTerrainBlockedAtAbs(ox + x + a * 32, oy + y + e * 32)) wet = true;
      if (!wet) return { x, y };
    }
    return null;
  });
  const me0 = await pg.evaluate(() => { const c = conns.get(primaryZoneId), a = window.__getSrvAbs(); return { x: a.x - (c.meta.worldOffsetX || 0), y: a.y - (c.meta.worldOffsetY || 0) }; });
  const near = () => pg.evaluate(() => {
    const c = conns.get(primaryZoneId), a = window.__getSrvAbs(), x = a.x - (c.meta.worldOffsetX || 0), y = a.y - (c.meta.worldOffsetY || 0), of = (t) => [...c.resources].filter(([, r]) => r.type === t && r.hp > 0).map(([id, r]) => ({ id, d: Math.round(Math.hypot(r.x - x, r.y - y) * 10) / 10 })).sort((p, q) => p.d - q.d)[0] || null;
    return { bush: of('berry_bush'), tree: of('tree') };
  });
  let N = null;
  for (let i = 0; i < 60 && !N; i++) {
    const s = await spot();
    if (s) { await send({ type: 'teleport_debug', x: s.x, y: s.y }); await sleep(1500); const n = await near(); if (n.bush && n.tree && n.bush.d <= 46 && n.tree.d < n.bush.d - 3) N = n; }
    if (!N) { const a = i * 2.4, r = 1200 + i * 500; await send({ type: 'teleport_debug', x: Math.max(800, Math.round(me0.x + r * Math.cos(a))), y: Math.max(800, Math.round(me0.y + r * Math.sin(a))) }); await sleep(1500); }
  }
  ok(!!N, '자리 — 덤불이 닿고 나무가 더 가까움', JSON.stringify(N));
  if (N) {
    await pg.keyboard.down('Shift'); await pg.keyboard.press('f'); await pg.keyboard.up('Shift');   // 낚싯대가 없다는 거절 → 칸이 낚싯대 재료로
    const G = await until(() => pg.evaluate(() => { const n = window.__t1064Next(); return n && /덤불/.test(n.guide) && /풀/.test(n.guide) ? n : null; }), 10000);
    ok(!!G && /덤불 곁에서 \[E\] 키로 얻습니다/.test(G.guide) && !/\[0\]/.test(G.guide), '① 칸 — 덤불 곁에서 [E](손을 비우라는 말 없음)', G ? G.guide : JSON.stringify(await pg.evaluate(() => window.__t1064Next())));
    await pg.screenshot({ path: path.join(SHOTS, '1-누르기-앞.png') });
    const i0 = await inv(), st = (id) => pg.evaluate((q) => { const r = conns.get(primaryZoneId).resources.get(q); return r ? r.hp : 'gone'; }, id), t0 = await st(N.tree.id);
    await pg.keyboard.down('e'); await sleep(4000); await pg.keyboard.up('e'); await sleep(800);
    const i1 = await inv(), b1 = await st(N.bush.id), t1 = await st(N.tree.id);
    ok(b1 === 'gone' && i1.fiber === i0.fiber + 1, '② [E] 를 4초 쥠 — 덤불을 거두고 풀 하나', `덤불 ${b1} · 풀 ${i0.fiber} → ${i1.fiber}`);
    ok(t1 === t0 && i1.wood === i0.wood, '② 더 가까운 나무는 그대로 · 짐에 나무 0', `나무 hp ${t0} → ${t1} · 나무 ${i0.wood} → ${i1.wood}`);
    await pg.screenshot({ path: path.join(SHOTS, '2-누른-뒤.png') });
    await pg.keyboard.down('e'); await sleep(4000); await pg.keyboard.up('e'); await sleep(800);
    const i2 = await inv(), t2 = await st(N.tree.id);
    ok(t2 !== t1 || i2.wood > i1.wood, '③ 덤불이 없는 자리에서 다시 누르면 나무를 벰', `나무 hp ${t1} → ${t2} · 나무 ${i1.wood} → ${i2.wood}`);
  }
  ok(!errs.length, '화면 오류 0', errs.join(' | '));
  console.log(`\n결과: ${pass} 통과 · ${fail} 실패`);
  await br.close(); shutdown(); process.exit(fail ? 1 : 0);
})().catch((e) => { console.log('  ✗ 죽음 ' + (e && e.stack || e)); shutdown(); process.exit(1); });
