#!/usr/bin/env node
// (@regress 없음 — 그림 자 · `webkit.yml` 의 그림 잡이 부른다 · 제품 무변)
// === scripts/shot-engines.js — 같은 세계 · 같은 자리 · 같은 순간을 크로미움과 웹킷(사파리 엔진)으로 나란히 찍는다 (T2362) ===
//
// ★왜: 재민은 사파리를 쓰는데 클라우드 상자에는 웹킷이 없어 물 · 산 그림을 사파리 엔진에서 본 적이 없다. 그림 넷: 첫 화면 · 물가 · 산 가장자리 · 밤 불.
// ★어떻게: 빈 세계 하나(여름 날 100) — 낮 서버에서 셋, 같은 DB 를 밤으로 다시 띄워 하나. 엔진마다 페이지 하나씩 같은 때 열어 두고 한 자리로 옮긴 뒤 같이 찍는다.
//   바람 · 물결 시계는 못 박고(`_t19.freezeT`) 본 칸은 채워(안개 톱니 0) 엔진 차만 남긴다. 남는 차(글꼴 테두리 · 다른 손님 이름)는 `shots.json` 의 수로 가늠한다.
//   합격 · 불합격은 안 낸다(사람이 본다) — 못 찍은 그림이 있으면 rc 1.
// 쓰는 법: node scripts/shot-engines.js --out DIR [--engines chromium,webkit] [--dpr 1]
'use strict';
if (require.main === module) require('./lib-port').hold(3010, 3020);
const fs = require('fs'), os = require('os'), path = require('path'); const { spawn } = require('child_process');
const FB = require('./fixture-boot'), FX = require('./fixture-clock'), C = require('../server/zone-config');
const { PNG } = require('pngjs');
const ROOT = path.join(__dirname, '..');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const OUT = path.resolve(arg('--out', '/tmp/shots')), ENG = arg('--engines', 'chromium,webkit').split(','), DPR = +arg('--dpr', 1), DAY = 100;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
fs.mkdirSync(OUT, { recursive: true });
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'shot-eng-'));
let procs = [];
const killAll = () => { for (const p of procs) { try { p.kill('SIGKILL'); } catch (e) {} } procs = []; };
process.on('exit', () => { killAll(); try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (e) {} });
function boot(f, env) {
  const p = spawn(process.execPath, [path.join(ROOT, f)], { cwd: ROOT, env: Object.assign({}, process.env, env), stdio: ['ignore', 'pipe', 'pipe'] });
  const l = fs.createWriteStream(path.join(OUT, path.basename(f) + '.log'), { flags: 'a' }); p.stdout.pipe(l); p.stderr.pipe(l); procs.push(p); return p;
}
//   현지 시각 몫 tod(0 ~ 1)와 여름 날로 세계 시계를 민다
async function servers(tod) {
  const dl = C.WORLD.dayLengthMs, HZ = C.ZONES.hanbando, x = HZ.worldOffsetX + HZ.zoneWidth / 2, now = Date.now();
  const shift = Math.round((((tod - C.localPhase(x, now)) % 1) + 1) % 1 * dl), nowS = now + shift;
  const pin = { E2E_NOW_SHIFT_MS: String(shift), E2E_WORLD_EPOCH: String(Math.round(nowS - (DAY + C.localPhase(x, nowS)) * dl)), NODE_OPTIONS: `-r ${path.join(__dirname, 'lib-epoch-pin.js')}` };
  const c = boot('server/central.js', Object.assign({ PORT: '3010', DB_PATH: path.join(TMP, 'c.db'), PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' }, pin));
  const cu = FB.waitUp(c, /central server up on/, { name: 'central' });
  const z = boot('server/zone.js', Object.assign({ PORT: '3020', ZONE_ID: 'hanbando', DB_PATH: path.join(TMP, 'z.db'), CENTRAL_URL: 'http://localhost:3010', ENABLE_BANDITS: '0', ENABLE_WILDLIFE: '0', E2E_GIVE: '1' }, pin));
  const zu = FB.waitUp(z, /zone server up on/, { name: 'zone', capMs: 400000 });
  if (!(await cu).ok || !(await zu).ok) throw new Error('기동 실패');
}
//   페이지 안 — 산 가장자리 하나 · 물가 하나(씨 고정 · 두 엔진이 같은 자리)
function sites() {
  const c = conns.get(primaryZoneId), ox = c.meta.worldOffsetX || 0, oy = c.meta.worldOffsetY || 0, Z = zonesMeta[primaryZoneId], NX = Math.floor(Z.zoneWidth / 32), NY = Math.floor(Z.zoneHeight / 32), o = {};
  const A = (x, y) => [ox + x * 32 + 16, oy + y * 32 + 16], wat = (x, y) => isWaterAtAbs(...A(x, y)), bad = (x, y) => isTerrainBlockedAtAbs(...A(x, y)), rock = (x, y) => isRockAtAbs(...A(x, y)), N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  let s = 23; const rnd = () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff, P = () => [80 + Math.floor(rnd() * (NX - 160)), 80 + Math.floor(rnd() * (NY - 160))];
  for (let i = 0; i < 90000 && !o.mountain; i++) { const [x, y] = P(); if (!rock(x, y)) continue; const e = N4.find(([p, q]) => !bad(x + p, y + q)); if (!e) continue; let n = 0; for (let d = 2; d < 30; d += 4) for (let q = -12; q <= 12; q += 4) if (rock(x + e[0] + d + q, y + e[1] + d - q)) n++; if (n > 20) o.mountain = [x + e[0], y + e[1]]; }
  for (let i = 0; i < 90000 && !o.water; i++) { const [x, y] = P(); if (!wat(x, y)) continue; const e = N4.find(([p, q]) => !bad(x + p, y + q)); if (e) o.water = [x + e[0], y + e[1]]; }
  return o;
}
const calm = () => { const qx = Math.floor(myAbsPredicted.x / 32), qy = Math.floor(myAbsPredicted.y / 32), S = window._seenChunks || (window._seenChunks = new Map());
  for (let ax = qx - 70; ax <= qx + 70; ax++) for (let ay = qy - 70; ay <= qy + 70; ay++) { const k = (ax >> 4) + '_' + (ay >> 4); let ch = S.get(k); if (!ch) S.set(k, ch = new Set()); ch.add(ax * 65536 + ay); }
  _t19.freezeT = 37.25; _t19.windOff = true; if (typeof uiCfg !== 'undefined' && uiCfg) uiCfg.firstLot = false; if (typeof window.__rainForce === 'function') window.__rainForce({ precip: 0 }); };
const R = { engines: {}, shots: [], errs: [] }; let bad = 0;
//   두 그림의 차 — 평균 밝기 차 · 채널 하나라도 24 넘게 다른 화소 몫(숫자는 가늠 · 판정 아님)
function diff(a, b) {
  const A = PNG.sync.read(a), B = PNG.sync.read(b); if (A.width !== B.width || A.height !== B.height) return { size: [A.width, A.height, B.width, B.height] };
  let far = 0, la = 0, lb = 0; const n = A.width * A.height;
  for (let i = 0; i < n * 4; i += 4) { const d = Math.max(Math.abs(A.data[i] - B.data[i]), Math.abs(A.data[i + 1] - B.data[i + 1]), Math.abs(A.data[i + 2] - B.data[i + 2])); if (d > 24) far++; la += A.data[i] + A.data[i + 1] + A.data[i + 2]; lb += B.data[i] + B.data[i + 1] + B.data[i + 2]; }
  return { farPct: +(100 * far / n).toFixed(2), meanA: +(la / n / 3).toFixed(1), meanB: +(lb / n / 3).toFixed(1) };
}
async function shoot(name, pages) {
  const bufs = {}, info = {};
  await Promise.all(pages.map(async ({ eng, pg }) => {
    try { info[eng] = await pg.evaluate(() => (typeof myAbsPredicted !== 'undefined' && window.__inWorld && window.__inWorld() ? { at: [Math.floor(myAbsPredicted.x / 32), Math.floor(myAbsPredicted.y / 32)], sky: gameTimeString(), dark: darknessLevel(), mtGl: typeof _mgl !== 'undefined' ? _mgl.ok : null } : null));
      bufs[eng] = await pg.screenshot({ timeout: 120000 }); fs.writeFileSync(path.join(OUT, `${name}-${eng}.png`), bufs[eng]); } catch (e) { bad++; R.errs.push(`${name} ${eng}: ${e.message.slice(0, 200)}`); }
  }));
  const s = { name, info }; if (bufs.chromium && bufs.webkit) s.diff = diff(bufs.chromium, bufs.webkit);
  R.shots.push(s); console.log(name, JSON.stringify(s));
}
//   산 굽기 상태 — 구운 청크 · 굽던 청크 · 2초 동안의 프레임 수 · GL 잃음 · 구운 그림 가운데 불투명 화소가 있는 것. 엔진 사이 구운 청크가 다르거나 굽던 것이 남았으면 true
async function mtState(pages, tag) {
  const st = {};
  for (const { eng, pg } of pages) st[eng] = await pg.evaluate(async () => {
    let n = 0, on = true; const f = () => { n++; if (on) requestAnimationFrame(f); }; requestAnimationFrame(f); await new Promise((r) => setTimeout(r, 2000)); on = false;
    let cvs = 0, opaque = 0; const seen = new Set(), look = (v, d) => { if (!v || typeof v !== 'object' || seen.has(v) || d > 3) return; seen.add(v);
      if (v instanceof HTMLCanvasElement) { cvs++; try { const D = v.getContext('2d').getImageData(0, 0, v.width, v.height).data; for (let i = 3; i < D.length; i += 4 * 37) if (D[i] > 200) { opaque++; break; } } catch (e) {} return; }
      if (cvs < 40) for (const x of (Array.isArray(v) ? v : Object.values(v))) look(x, d + 1); };
    for (const c of _mt3Chunk.values()) { if (cvs >= 40) break; look(c, 0); }
    return { fps: n / 2, chunks: _mt3Chunk.size, jobs: _mt3Jobs.size, gl: _mgl.ok, lost: _mgl.gl ? _mgl.gl.isContextLost() : null, glErr: _mgl.gl ? _mgl.gl.getError() : null, cvs, opaque };
  }).catch((e) => ({ err: String(e.message).slice(0, 160) }));
  (R.mt = R.mt || []).push({ tag, st }); console.log('산', tag, JSON.stringify(st));
  const v = Object.values(st); return v.some((x) => x.err || x.jobs > 0 || x.chunks !== v[0].chunks);
}
async function open(tag) {
  const pw = require('playwright'), pages = [];
  for (const eng of ENG) {
    const br = await pw[eng].launch({ headless: true }); R.engines[eng] = br.version();
    const pg = await (await br.newContext({ viewport: { width: 1200, height: 800 }, deviceScaleFactor: DPR })).newPage(); pg.setDefaultTimeout(180000);
    if (eng === 'webkit') await require('./e2e-browser').hush(pg);   // [T2367] 소리를 켠 리눅스 웹킷은 스스로 죽는다
    pg.on('pageerror', (e) => R.errs.push(`${tag} ${eng} PAGEERROR ${String(e.message).slice(0, 200)}`));
    await pg.goto('http://localhost:3010/', { waitUntil: 'load' }); pages.push({ eng, br, pg });
  }
  await sleep(6000); return pages;
}
async function enter(pages, tag) {
  for (const p of pages) {
    await p.pg.fill('#name', (tag === '밤' ? 'nite' : 'shot') + p.eng.slice(0, 2));   // 새 브라우저는 앞 손님 표가 없어 같은 이름으로 못 들어온다
    await p.pg.waitForFunction(() => { const b = document.getElementById('enter'); return !!(b && b.onclick && !b.disabled); });
    await (await p.pg.$('#enter')).click(); const w = await FX.waitInWorld(p.pg); if (!w.ok) throw new Error('입장 실패 ' + p.eng);
  }
  await sleep(4000);
}
async function go(pages, cx, cy, settle) {
  for (const { eng, pg } of pages) {
    let ok = false;
    for (let i = 0; i < 6 && !ok; i++) {
      await pg.evaluate(([x, y]) => { window.__sendPrimary({ type: '__e2e_body', hp: 100, quiet: true, hunger: 95, thirst: 95, cold: 0 }); window.__sendPrimary({ type: 'teleport_debug', x, y }); }, [cx * 32 + 16, cy * 32 + 16]); await sleep(2500);
      ok = await pg.evaluate(([x, y]) => { const c = conns.get(primaryZoneId); return !!(c && c.meta) && Math.hypot(myAbsRender.x - (c.meta.worldOffsetX || 0) - x * 32, myAbsRender.y - (c.meta.worldOffsetY || 0) - y * 32) < 200; }, [cx, cy]);
    }
    if (!ok) { bad++; R.errs.push(`${eng} 못 닿음 ${cx},${cy}`); }
    await pg.evaluate(calm);
  }
  await sleep(settle || 25000);   // 산 덩이 · 물 무늬는 여러 프레임에 나눠 굽는다
}
(async () => {
  const guard = setTimeout(() => { console.log('시한 20분'); process.exit(1); }, 20 * 60000); guard.unref();
  await servers(0.22);
  let P = await open('낮');
  await shoot('1-first', P);
  await enter(P, '낮');
  const S = await P[0].pg.evaluate(sites); R.sites = S; console.log('자리', JSON.stringify(S));
  await go(P, ...S.water); await shoot('2-water', P);
  await go(P, ...S.mountain); await mtState(P, '첫 그림'); await shoot('3-mountain', P);
  //   산이 다 안 구워진 엔진이 있으면 1분 더 기다려 한 장 더 — "늦음"과 "끝내 안 나옴"을 가른다
  if (await mtState(P, '찍은 뒤')) { await sleep(60000); await mtState(P, '1분 뒤'); await shoot('3-mountain-late', P); }
  for (const p of P) await p.br.close();
  killAll(); await sleep(3000);
  // ── 밤 불 — 같은 DB · 현지 23:30 쯤(어둠이 다 덮은 뒤) ──
  await servers(arg('--night') ? +arg('--night') : 0.72);
  P = await open('밤'); await enter(P, '밤');
  const { DatabaseSync } = require('node:sqlite'); const q = (sql, ...a) => { const d = new DatabaseSync(path.join(TMP, 'z.db'), { readOnly: true }); try { return d.prepare(sql).all(...a); } finally { d.close(); } };
  const { rows } = await FX.waitVillages(path.join(TMP, 'z.db')); const TER = require('../server/terrain'), me = P[0].pg; let fire = null;
  const wet = (x, y) => { for (let a = -12; a <= 12; a += 2) for (let b = -12; b <= 12; b += 2) if (TER.isWaterCellLocal('hanbando', x + a * 32, y + b * 32)) return true; return false; };
  const say = (m) => me.evaluate((x) => window.__sendPrimary(x), m);
  await say({ type: '__e2e_give', items: { wood: 60 } }); await sleep(800);
  for (const V of rows.slice(0, 12)) { if (fire) break; for (const [dx, dy] of [[0, 40], [40, 0], [0, -40], [-40, 0]]) {
    const x = (V.cx + dx) * 32 + 16, y = (V.cy + dy) * 32 + 16;
    if (wet(x, y) || q('SELECT COUNT(*) n FROM buildings WHERE x BETWEEN ? AND ? AND y BETWEEN ? AND ?', x - 640, x + 640, y - 640, y + 640)[0].n) continue;
    await say({ type: 'teleport_debug', x, y: y + 32 }); await sleep(2500); await say({ type: 'build', buildType: 'campfire', floor: 0, atX: x, atY: y }); await sleep(1500);
    const f = q("SELECT id, x, y FROM buildings WHERE type = 'campfire' ORDER BY id DESC LIMIT 1")[0];
    if (f && Math.abs(f.x - x) < 32 && Math.abs(f.y - y) < 32) { fire = f; break; } } }
  if (!fire) { bad++; R.errs.push('한데 불 못 놓음'); } else {
    for (let k = 0; k < 40; k++) { await say({ type: 'fire_feed', id: 'b' + fire.id, item: 'wood' }); await sleep(120); }
    await go(P, Math.floor(fire.x / 32) + 3, Math.floor(fire.y / 32) + 3, 8000);
    for (let i = 0; i < 60; i++) { if (await me.evaluate(() => darknessLevel()) >= 1) break; await sleep(4000); }
    await shoot('4-nightfire', P);
  }
  for (const p of P) await p.br.close();
  fs.writeFileSync(path.join(OUT, 'shots.json'), JSON.stringify(R, null, 1)); console.log('엔진', JSON.stringify(R.engines), '· 못 찍음', bad, R.errs.join(' | '));
  process.exit(bad ? 1 : 0);
})().catch((e) => { fs.writeFileSync(path.join(OUT, 'shots.json'), JSON.stringify(R, null, 1)); console.log('오류', e && e.stack, R.errs.join(' | ')); process.exit(1); });
