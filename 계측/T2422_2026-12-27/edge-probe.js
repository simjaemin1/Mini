// [T2422] 실제 존 + 브라우저 — 터 재료를 든 손님을 빈터 가장자리 여덟 쪽에 세우고 칸 말만 글자대로 따르게 한다(맴도나 · 어디서 터가 드나). 판 꾸밈은 grant-hook.js(빈터 문)뿐.
//   node edge-probe.js --base <세계 db> --day <날> --guests 어촌12,광산4,어촌2 --out <폴더> [--port 3010]   (CODE_ROOT=<옛 나무> 면 그 코드)
'use strict';
const path = require('path'), fs = require('fs'), { spawn } = require('child_process');
const HERE = path.join(__dirname, '..', '..'), ROOT = process.env.CODE_ROOT || HERE, arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const FB = require(path.join(HERE, 'scripts/fixture-boot')), FX = require(path.join(HERE, 'scripts/fixture-clock')), C = require(path.join(HERE, 'server/zone-config')), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const P0 = +arg('--port', '3010'), OUT = arg('--out', '/tmp/t2422'), D = +arg('--day', '100'), GU = arg('--guests', '어촌12').split(','), VIL = JSON.parse(fs.readFileSync(path.join(HERE, '계측/T2403_2026-12-26/villages.json'), 'utf8'));
const procs = []; for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => process.exit(1)); process.on('exit', () => { for (const p of procs) { try { p.kill('SIGKILL'); } catch (e) {} } });
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); const db = path.join(OUT, 'z.db'); for (const f of ['z.db', 'c.db']) for (const s of ['', '-wal', '-shm']) fs.rmSync(path.join(OUT, f + s), { force: true }); fs.copyFileSync(arg('--base'), db);
  const DAY = C.WORLD.dayLengthMs, HZ = C.ZONES.hanbando, XC = HZ.worldOffsetX + HZ.zoneWidth / 2, now = Date.now(), cur = C.localPhase(XC, now), shift = Math.round((((0.22 - cur) % 1) + 1) % 1 * DAY), nowS = now + shift;
  const PIN = { E2E_NOW_SHIFT_MS: String(shift), E2E_WORLD_EPOCH: String(Math.round(nowS - (D + C.localPhase(XC, nowS)) * DAY)), CODE_ROOT: ROOT };
  const boot = (f, env, pre) => { const p = spawn(process.execPath, ['-r', path.join(HERE, 'scripts/lib-epoch-pin.js'), ...(pre ? ['-r', pre] : []), path.join(ROOT, 'server', f)], { cwd: ROOT, env: Object.assign({}, process.env, PIN, env), stdio: ['ignore', 'pipe', 'pipe'] }), l = fs.createWriteStream(path.join(OUT, f + '.log')); p.stdout.pipe(l); p.stderr.pipe(l); procs.push(p); return p; };
  const c = boot('central.js', { PORT: String(P0), DB_PATH: path.join(OUT, 'c.db'), PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' }), z = boot('zone.js', { PORT: String(P0 + 10), ZONE_ID: 'hanbando', DB_PATH: db, CENTRAL_URL: `http://localhost:${P0}`, ENABLE_BANDITS: '0', ENABLE_WILDLIFE: '0', E2E_GIVE: '1', VILLAGE_DAY_MS: '1440000', T1517_WAR_SNAP: '0' }, path.join(__dirname, 'grant-hook.js'));
  if (!(await FB.waitUp(c, /central server up on/, { name: 'central' })).ok || !(await FB.waitUp(z, /zone server up on/, { name: 'zone', capMs: 400000 })).ok) throw new Error('기동 실패');
  const br = await require('playwright').chromium.launch({ args: ['--mute-audio'] }), res = {};
  await Promise.all(GU.map(async (vn, gi) => { try { res[vn] = await one(br, vn, gi); } catch (e) { res[vn] = { err: String(e && e.stack).slice(0, 400) }; } }));
  fs.writeFileSync(path.join(OUT, 'edge.json'), JSON.stringify(res, null, 1));
  for (const v in res) { const R = res[v]; if (R.err) { console.log(v, R.err); continue; } console.log(`${v} 자리 ${R.runs.length} · 못 잡음 ${R.runs.filter((q) => !q.ok).length} · 옮긴 수 ${R.runs.map((q) => q.ok ? q.n : 'X').join(' ')}${R.fit ? ` · 가리킨 자리 ${R.fit.ok}/${R.fit.n} 듦` : ''} · 집터 ${R.claim}`); }
  await br.close(); process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
async function one(br, vn, gi) {
  const V = VIL.find((v) => v.name === vn), pg = await (await br.newContext({ viewport: { width: 1000, height: 720 }, deviceScaleFactor: 1 })).newPage(), R = { runs: [], errs: [] }; pg.on('pageerror', (e) => R.errs.push(String(e.message).slice(0, 160))); pg.on('dialog', (d) => d.accept().catch(() => {}));
  await sleep(gi * 9000); await pg.goto(`http://localhost:${P0}/`, { waitUntil: 'domcontentloaded' }); await sleep(2000); await pg.fill('#name', `t2422e${gi}`);
  for (let k = 0; k < 20; k++) { if (await pg.evaluate((v) => typeof onbSelect === 'function' && (onbSelect(v), onbStartVid === v), V.id).catch(() => false)) break; await sleep(500); }
  await pg.click('#enter').catch(() => {}); if (!(await FX.waitInWorld(pg, { timeoutMs: 60000 })).ok) { await pg.screenshot({ path: path.join(OUT, vn + '-fail.png') }).catch(() => {}); throw new Error('입장 실패 ' + JSON.stringify(R.errs)); }
  const say = (m) => pg.evaluate((m) => window.__sendPrimary(m), m); await sleep(3000); await say({ type: '__e2e_give', items: { wood: 16, stone: 9 } });
  for (let k = 0; k < 20; k++) { const s = await pg.evaluate(() => ({ lot: !!(onbState && onbState.lotOk), m: !!(onbJoin && onbJoin.member), o: !!(onbJoin && onbJoin.offer != null) })); if (s.lot && s.m) break; if (s.lot && s.o) await say({ type: 'chat', text: '/소속' }); await sleep(700); }
  const st = () => pg.evaluate(() => { const c = conns.get(primaryZoneId), ox = c.meta.worldOffsetX || 0, oy = c.meta.worldOffsetY || 0, L = onbState.lot, I = onbNextInputs(), p = onbNextPlan(I), me = { x: myAbsPredicted.x - ox, y: myAbsPredicted.y - oy };
    return { me, L, inn: Math.hypot(me.x - L.x, me.y - L.y) <= L.r, bad: I.lotBad, wall: 0, item: p && p.item, claim: !!p && !!p.claimStep, g: p ? p.guide.map((x) => x && x.k != null ? `[${x.k}]` : x).join('') : '', sp: I.lotSpot ? I.lotSpot({ x: L.x + ox, y: L.y + oy, r: L.r }) : null, off: [ox, oy] }; });
  const go = async (x, y) => { await say({ type: 'teleport_debug', x, y }); for (let k = 0; k < 14; k++) { await sleep(100); const d = await pg.evaluate(([x, y]) => { const c = conns.get(primaryZoneId); return Math.hypot(myAbsPredicted.x - (c.meta.worldOffsetX || 0) - x, myAbsPredicted.y - (c.meta.worldOffsetY || 0) - y); }, [x, y]); if (d < 3) return true; } return false; };
  const seen = async () => { let s; for (let k = 0; k < 25; k++) { s = await st(); if (!s.inn || s.bad) return s; await sleep(100); } return s; };   // 발밑 칸의 서버 답이 올 때까지
  const ang = (w, mid) => pg.evaluate(([w, mid]) => { const W = DirWord.dirWord; let x = 0, y = 0; for (let k = 0; k < 64; k++) { const a = k * Math.PI / 32; if (W(Math.cos(a), Math.sin(a)) === w) { if (!mid) return a; x += Math.cos(a); y += Math.sin(a); } } return x || y ? Math.atan2(y, x) : null; }, [w, mid]);
  const s0 = await st(), L = s0.L; R.first = s0.g; R.fit = s0.sp ? { n: 0, ok: 0 } : null;
  if (process.env.BANK) {   // [T2422] 강 건너 기슭(빈터 가운데 기준 칸) — 말대로 한 칸씩 곧게(막히면 섬) · 셈한 시각도 잼. BANK='{"어촌12":[[-9,-2],[-15,-2]]}'
    for (const [x, y] of JSON.parse(process.env.BANK)[vn] || []) { const cx = Math.floor(L.x / 32), cy = Math.floor(L.y / 32); if (!(await go((cx + x) * 32 + 16, (cy + y) * 32 + 16))) { R.runs.push({ at: [x, y], why: '못 섬' }); continue; }
      const run = { at: [x, y], ok: false, n: 0, log: [] }; R.runs.push(run);
      for (; run.n < 40; run.n++) { const s = await seen(); run.log.push([Math.round((s.me.x - L.x) / 32), Math.round((s.me.y - L.y) / 32), s.g.slice(0, 95)]);
        if (s.inn && s.bad && !s.bad.cells && !s.bad.gate) { run.ok = true; break; }
        const m = /— (.+?)으로 (\d+)걸음 옮기십시오/.exec(s.g), b = m ? await ang(m[1], true) : Math.atan2(L.y - s.me.y, L.x - s.me.x), d = m ? +m[2] : 40; let p = s.me, w = 0;
        for (let q = 0; q < d; q++) { const t = { x: p.x + Math.cos(b) * 32, y: p.y + Math.sin(b) * 32 }; if (!(await go(Math.round(t.x), Math.round(t.y)))) break; p = t; w++; if (!m) { const z = await seen(); if (z.inn && z.bad && !z.bad.cells && !z.bad.gate) break; } } if (!w) { run.why = '한 걸음도 못 감'; break; } } }
    R.ms = await pg.evaluate(() => { const T = []; for (let k = 0; k < 30; k++) { const t = performance.now(); onbNextPlan(onbNextInputs()); T.push(performance.now() - t); } return T.map((x) => +x.toFixed(1)); });
    await pg.screenshot({ path: path.join(OUT, `${vn}-bank.png`) }); return R; }
  for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8; if (!(await go(Math.round(L.x + Math.cos(a) * (L.r - 6)), Math.round(L.y + Math.sin(a) * (L.r - 6))))) continue;   // 물 위 = 못 섬
    const run = { k, ok: false, n: 0, log: [] };
    for (; run.n < 14; run.n++) { const s = await seen(), at = [Math.round((s.me.x - L.x) / 3.2) / 10, Math.round((s.me.y - L.y) / 3.2) / 10]; run.log.push([at, s.bad && s.bad.cells, !!(s.bad && s.bad.gate), s.g.slice(0, 130)]);
      if (!s.claim) { run.why = s.item; break; } if (s.inn && s.bad && !s.bad.cells && !s.bad.gate) { run.ok = true; break; }
      if (run.n === 0 && s.sp && s.sp.x) R.pts = (R.pts || []).concat([[s.sp.x - s.off[0], s.sp.y - s.off[1]]]);
      let d = 64, b; const m1 = /— (.+?)으로 (\d+)걸음 옮기십시오/.exec(s.g), m2 = /— (.+?)으로 한두 걸음 옮기십시오/.exec(s.g);
      if (!s.inn) { b = Math.atan2(L.y - s.me.y, L.x - s.me.x); d = 32; } else if (m1) { b = await ang(m1[1], true); d = m1[2] * 32; } else if (m2) { b = await ang(m2[1], false); if (b == null) b = Math.random() * 7; } else b = Math.random() * 7;
      for (const da of [0, .5, -.5, 1, -1, 1.6, -1.6, 2.1, -2.1]) if (await go(Math.round(s.me.x + Math.cos(b + da) * d), Math.round(s.me.y + Math.sin(b + da) * d))) break; }
    if (run.n === 1 || !run.ok) { if (!R.shot) { R.shot = 1; await go(Math.round(L.x + Math.cos(a) * (L.r - 6)), Math.round(L.y + Math.sin(a) * (L.r - 6))); await seen(); await sleep(500); await pg.screenshot({ path: path.join(OUT, `${vn}.png`) }); } }
    R.runs.push(run); }
  for (const p of R.pts || []) { await go(p[0], p[1]); const s = await seen(); R.fit.n++; if (s.bad && !s.bad.cells && !s.bad.gate) R.fit.ok++; }
  await pg.click('#onbNextBtn', { timeout: 3000 }).catch(() => {}); await sleep(1500); R.claim = await pg.evaluate(() => { const c = conns.get(primaryZoneId); return [...c.claims.values()].filter((q) => q.ownerPid === myPlayerId).length; });
  return R;
}
