#!/usr/bin/env node
// [T2331] 화면(클라 메인 스레드)에서 도는 함수마다 한 번 걸린 ms — T2330 slowprobe.js 를 넓힘
//   클라 조각(public/client/*.js)의 맨 위 함수를 다 감싸 부른 수 · 안쪽 포함 ms · 제 몫 ms · 한 번 최대를 센다(잘고 잦은 함수는 첫 자리에서 골라 감싸기를 푼다 — 자의 짐).
//   타이머 · rAF · 소켓 쪽지는 부르는 문(setInterval · requestAnimationFrame · onmessage)에서 따로 센다.
// 쓰는 법: node sweepprobe.js --base <세계 db> --day 319 --out <json> [--root <나무>] [--hold 4] [--only 자리,자리]
'use strict';
const path = require('path'), fs = require('fs'), os = require('os'); const { spawn } = require('child_process');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const ROOT = path.resolve(arg('--root', path.join(__dirname, '..', '..')));
const FB = require(path.join(ROOT, 'scripts', 'fixture-boot')), FX = require(path.join(ROOT, 'scripts', 'fixture-clock')), C = require(path.join(ROOT, 'server', 'zone-config'));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const BASE = arg('--base'), D = +arg('--day', '319'), HOLD = +arg('--hold', '4') * 1000, OUTF = arg('--out', '/tmp/t2331.json'), ONLY = arg('--only', '').split(',').filter(Boolean);
const DAY = C.WORLD.dayLengthMs, HZ = C.ZONES.hanbando, XC = HZ.worldOffsetX + HZ.zoneWidth / 2;
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 't2331-'));
const procs = []; process.on('exit', () => { for (const p of procs) { try { p.kill('SIGKILL'); } catch (e) {} } try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (e) {} });
function boot(f, env) { const p = spawn(process.execPath, [f], { cwd: ROOT, env: Object.assign({}, process.env, env), stdio: ['ignore', 'pipe', 'pipe'] }); const l = fs.createWriteStream(OUTF + '.' + path.basename(f) + '.log'); p.stdout.pipe(l); p.stderr.pipe(l); procs.push(p); return p; }
const NAMES = []; { const d = path.join(ROOT, 'public', 'client'); for (const f of fs.readdirSync(d).filter((x) => x.endsWith('.js'))) fs.readFileSync(path.join(d, f), 'utf8').split('\n').forEach((s, i) => { const m = /^ {0,2}function (\w+)\(/.exec(s); if (m) NAMES.push([m[1], f + ':' + (i + 1)]); }); }

function initTimers() {   // 문서 앞에서 — 타이머 · rAF · 쪽지 문
  const T = window.__tm = {}; const rec = (k, ms) => { const r = T[k] || (T[k] = { n: 0, ms: 0, max: 0 }); r.n++; r.ms += ms; if (ms > r.max) r.max = ms; };
  const lab = (f) => (f && f.name) || String(f).replace(/\s+/g, ' ').slice(0, 60);
  const wrap = (f, k) => function () { const a = performance.now(); try { return f.apply(this, arguments); } finally { rec(k, performance.now() - a); } };
  const si = window.setInterval, ra = window.requestAnimationFrame; window.setInterval = function (f, ms, ...r) { return si.call(window, typeof f === 'function' ? wrap(f, `타이머 ${ms}ms ${lab(f)}`) : f, ms, ...r); };
  window.requestAnimationFrame = function (f) { return ra.call(window, wrap(f, 'rAF ' + lab(f))); };
  const P = WebSocket.prototype, od = Object.getOwnPropertyDescriptor(P, 'onmessage'); Object.defineProperty(P, 'onmessage', { configurable: true, get() { return od.get.call(this); }, set(f) { od.set.call(this, typeof f === 'function' ? wrap(f, '쪽지 onmessage') : f); } });
  const ae = P.addEventListener; P.addEventListener = function (t, f, o) { return ae.call(this, t, t === 'message' && typeof f === 'function' ? wrap(f, '쪽지 onmessage') : f, o); };
}
function installWraps(NAMES) {
  const S = window.__sw = { r: {}, orig: {}, w: {}, stack: [], bare: [] };
  for (const [n, at] of NAMES) {
    const f = window[n]; if (typeof f !== 'function' || S.orig[n]) continue;
    const r = S.r[n] = { at, n: 0, ms: 0, self: 0, max: 0 }, st = S.stack;
    const w = function () { const e = { c: 0 }; st.push(e); const a = performance.now(); try { return f.apply(this, arguments); } finally { const d = performance.now() - a; st.pop(); if (st.length) st[st.length - 1].c += d; r.n++; r.ms += d; r.self += d - e.c; if (d > r.max) r.max = d; } };
    Object.assign(w, f); try { window[n] = w; if (window[n] === w) { S.orig[n] = f; S.w[n] = w; } } catch (e) { S.bare.push(n); }
  }
  S.reset = () => { for (const k in S.r) Object.assign(S.r[k], { n: 0, ms: 0, self: 0, max: 0 }); for (const k in window.__tm) delete window.__tm[k]; window.__fr.length = 0; S.t0 = performance.now(); };
  S.prune = () => { const out = []; for (const k in S.r) { const r = S.r[k]; if (r.n > 3000 && r.ms / r.n < 0.03) { window[k] = S.orig[k]; delete S.r[k]; out.push(k); } } return out; };
  S.off = () => { for (const k in S.orig) window[k] = S.orig[k]; }; S.on = () => { for (const k in S.r) window[k] = S.w[k]; };   // 자(감싸기)를 떼고 재기 — 잘고 잦은 함수의 감싸기 짐을 뺀 참값
  S.take = () => { const sec = (performance.now() - S.t0) / 1000, o = {}; for (const k in S.r) { const r = S.r[k]; if (r.n && (r.ms > 1 || r.max > 1)) o[k] = { at: r.at, n: r.n, ms: +r.ms.toFixed(1), self: +r.self.toFixed(1), max: +r.max.toFixed(1), per100: +(r.ms / sec / 10).toFixed(2) }; } const t = {}; for (const k in window.__tm) { const r = window.__tm[k]; t[k] = { n: r.n, ms: +r.ms.toFixed(1), max: +r.max.toFixed(1), per100: +(r.ms / sec / 10).toFixed(2) }; }
    const fr = window.__fr.slice().sort((a, b) => a - b); return { sec: +sec.toFixed(1), frames: fr.length, fr50: Math.round(fr[fr.length >> 1] || 0), frMax: Math.round(fr[fr.length - 1] || 0), item: (document.getElementById('onbNextItem') || {}).textContent || '', guide: ((document.getElementById('onbNextGuide') || {}).textContent || '').slice(0, 60), fn: o, tm: t }; };
  return Object.keys(S.orig).length;
}
function findSites() {   // 존 좌표 — 마을 가운데 · 강가 · 바닷가 · 물 먼 들 · 숲 · 미탐사 가장자리
  const c = conns.get(primaryZoneId), ox = c.meta.worldOffsetX || 0, oy = c.meta.worldOffsetY || 0, ZM = zonesMeta[primaryZoneId], NX = Math.floor(ZM.zoneWidth / 32), NY = Math.floor(ZM.zoneHeight / 32), Zid = primaryZoneId;
  const A = (x, y) => [ox + x * 32 + 16, oy + y * 32 + 16], wat = (x, y) => isWaterAtAbs(...A(x, y)), sea = (x, y) => sfxSeaAt(...A(x, y)), bad = (x, y) => isTerrainBlockedAtAbs(...A(x, y));
  const V = c.simVillages, o = {}; let s = 7; const rnd = () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  const v = V.find((q) => q.name === '임업1') || V[0]; o['마을 가운데'] = [v.cx, v.cy + 2];
  const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]]; let fb = -1;
  const far = (x, y, R) => { for (let a = -R; a <= R; a += 2) for (let b = -R; b <= R; b += 2) if (wat(x + a, y + b) || isStreamAtAbs(...A(x + a, y + b))) return false; return true; };
  // 바닷가 = 해안 물 칸 표에서 곧바로(존 안쪽 바다 칸은 드물어 무작위로는 못 찾는다)
  { const S = [...(waterTilesByZone[Zid] || [])]; window.__seaN = S.length; for (let i = 0; i < 60000 && S.length && !o['바닷가']; i++) { const [x, y] = S[Math.floor(rnd() * S.length)].split('_').map(Number); if (x < 12 || y < 12 || x > NX - 12 || y > NY - 12) continue; const e = N4.find(([a, b]) => !bad(x + a, y + b)); if (e) o['바닷가'] = [x + e[0], y + e[1]]; } }
  for (let i = 0; i < 60000 && !(o['강가'] && o['바닷가']); i++) { const x = 80 + Math.floor(rnd() * (NX - 160)), y = 80 + Math.floor(rnd() * (NY - 160)); if (!wat(x, y)) continue; const e = N4.find(([a, b]) => !bad(x + a, y + b)); if (!e) continue; if (sea(x, y)) { if (!o['바닷가']) o['바닷가'] = [x + e[0], y + e[1]]; } else if (!o['강가']) { let n = 0; for (let a = -12; a <= 12; a++) for (let b = -12; b <= 12; b++) { if (sea(x + a, y + b)) n = -1e9; if (wat(x + a, y + b)) n++; } if (n > 60) o['강가'] = [x + e[0], y + e[1]]; } }
  for (let i = 0; i < 4000 && !o['물 먼 들']; i++) { const x = 80 + Math.floor(rnd() * (NX - 160)), y = 80 + Math.floor(rnd() * (NY - 160)); if (!bad(x, y) && !sea(x, y) && far(x, y, 72)) o['물 먼 들'] = [x, y]; }
  for (let i = 0; i < 6000; i++) { const x = 80 + Math.floor(rnd() * (NX - 160)), y = 80 + Math.floor(rnd() * (NY - 160)); if (bad(x, y)) continue; const f = Terrain.getForestMultiplier(Zid, x * 32, y * 32); if (f > fb && !sea(x, y)) { fb = f; o['숲 속'] = [x, y]; } }
  for (let i = 0; i < 4000 && !o['미탐사 가장자리']; i++) { const x = 80 + Math.floor(rnd() * (NX - 160)), y = 80 + Math.floor(rnd() * (NY - 160)); if (!bad(x, y) && !sea(x, y) && V.every((q) => Math.hypot(q.cx - x, q.cy - y) > 200)) o['미탐사 가장자리'] = [x, y]; }
  for (const k in o) o[k] = [o[k][0] * 32 + 16, o[k][1] * 32 + 16]; o.__forest = fb; o.__sea = window.__seaN; return o;
}
const fillSeen = () => { const qx = Math.floor(myAbsPredicted.x / 32), qy = Math.floor(myAbsPredicted.y / 32), S = window._seenChunks || (window._seenChunks = new Map()); for (let ax = qx - 70; ax <= qx + 70; ax++) for (let ay = qy - 70; ay <= qy + 70; ay++) { const k = (ax >> 4) + '_' + (ay >> 4); let ch = S.get(k); if (!ch) S.set(k, ch = new Set()); ch.add(ax * 65536 + ay); } };
function direct() {   // 찾기 하나하나 — 칸 캐시까지 빈 첫 번(cold) · 기억만 지운 번(warm) · 곧바로 다시(memo)
  const c = conns.get(primaryZoneId), o = {}, I0 = onbNextInputs(), types = [...new Set([...c.resources.values()].map((r) => r && r.type))].filter(Boolean);
  const clr = () => { onbFishMemo = null; onbReedMemo = null; onbWaterMemo = null; _sfxWaterCell = null; }, cold = () => { clr(); _waterCellCache.clear(); _rockCellCache.clear(); };
  const F = { onbWaterNear: () => onbWaterNear(c), onbFishWater: () => onbFishWater(c), onbReedNear: () => onbReedNear(c), 'onbNearRes(다)': () => onbNearRes(c, types), 'onbNearRes(잔가지)': () => onbNearRes(c, ['tree', 'bush', 'berry_bush'], { twig: true }), 'onbNearRes(나무)': () => onbNearRes(c, ['tree']), onbLandWarn: () => onbLandWarn(c), onbLitFire: () => onbLitFire(c), onbSeenShelter: () => onbSeenShelter(c), onbMyFire: () => onbMyFire(c), onbMyRack: () => onbMyRack(c), onbSelfFoodInputs: () => onbSelfFoodInputs(c), onbMyLot: () => onbMyLot(c, I0.off, myAbsPredicted), onbNextInputs: () => onbNextInputs(), onbNextPlan: () => onbNextPlan(onbNextInputs()), sfxWaterDist: () => sfxWaterDist() };
  for (const k in F) { const t = (pre) => { pre(); const a = performance.now(); let e; try { F[k](); } catch (x) { e = String(x).slice(0, 60); } return e || +(performance.now() - a).toFixed(1); }; o[k] = { cold: t(cold), warm: t(clr), memo: t(() => {}) }; }
  return { res: c.resources.size, bld: c.buildings.size, types, F: o };
}
(async () => {
  const now0 = Date.now(), cur = C.localPhase(XC, now0), shift = Math.round((((0.22 - cur) % 1) + 1) % 1 * DAY), nowS = now0 + shift, epoch = Math.round(nowS - (D + C.localPhase(XC, nowS)) * DAY);
  const PIN = { E2E_NOW_SHIFT_MS: String(shift), E2E_WORLD_EPOCH: String(epoch), NODE_OPTIONS: `-r ${path.join(ROOT, 'scripts', 'lib-epoch-pin.js')}` };
  const Z = path.join(TMP, 'z.db'); for (const s of ['', '-wal']) if (fs.existsSync(BASE + s)) fs.copyFileSync(BASE + s, Z + s);
  const c = boot(ROOT + '/server/central.js', Object.assign({ PORT: '3010', DB_PATH: path.join(TMP, 'c.db'), PUBLIC_HOST: 'localhost', ...(process.argv.includes('--allzones') ? {} : { ENABLED_ZONES: 'hanbando' }) }   // --allzones = 존 표 전부(바다 존이 있어야 해안 물 칸이 구워진다 — 바닷가 자리)
   , PIN));
  const z = boot(ROOT + '/server/zone.js', Object.assign({ PORT: '3020', ZONE_ID: 'hanbando', DB_PATH: Z, CENTRAL_URL: 'http://localhost:3010', ENABLE_BANDITS: '0', E2E_GIVE: '1', VILLAGE_DAY_MS: '1440000', T1517_WAR_SNAP: '0' }, D > 270 ? { T2261_BERRY_SEASON: '1', T2316_WINTER_TWIG: '1' } : {}, PIN));
  if (!(await FB.waitUp(c, /central server up on/, { name: 'central' })).ok || !(await FB.waitUp(z, /zone server up on/, { name: 'zone', capMs: 400000 })).ok) throw new Error('기동 실패');
  const { chromium } = require('playwright'); const br = await chromium.launch({ headless: true, args: ['--mute-audio'] });
  const pg = await (await br.newContext({ viewport: { width: 1100, height: 800 } })).newPage(); pg.setDefaultTimeout(600000);
  const errs = []; pg.on('pageerror', (e) => errs.push(String(e).slice(0, 160)));
  await pg.addInitScript(initTimers); await pg.goto('http://localhost:3010/', { waitUntil: 'domcontentloaded' }); await sleep(2500); await pg.fill('#name', 't2331'); await sleep(3000); try { await (await pg.$('#enter')).click(); } catch (e) {}
  const w = await FX.waitInWorld(pg); if (!w.ok) throw new Error('입장 실패');
  await pg.evaluate(() => { window.__fr = []; let p = performance.now(); const f = () => { const n = performance.now(); window.__fr.push(n - p); p = n; requestAnimationFrame(f); }; requestAnimationFrame(f); });
  await sleep(5000);
  const R = { day: D, sites: await pg.evaluate(findSites), rows: [] }, say = (m) => pg.evaluate((x) => window.__sendPrimary(x), m); console.log('자리', JSON.stringify(R.sites));
  R.wrapped = await pg.evaluate(installWraps, NAMES); console.log('감싼 함수', R.wrapped, '/', NAMES.length);
  await pg.evaluate(() => __sw.reset()); await sleep(3000); R.pruned = await pg.evaluate(() => __sw.prune()); await pg.evaluate(() => __sw.reset()); await sleep(2000); R.pruned.push(...await pg.evaluate(() => __sw.prune())); console.log('잘고 잦아 뺀 것', R.pruned.length);
  await say({ type: '__e2e_give', tools: ['crude_rod'] }); await sleep(800);
  const take = async (site, ph, ms) => { await pg.evaluate(() => __sw.reset()); await sleep(ms); const r = await pg.evaluate(() => __sw.take()); R.rows.push(Object.assign({ site, ph }, r)); const top = Object.entries(r.tm).sort((a, b) => b[1].max - a[1].max).slice(0, 3).map(([k, v]) => `${k.slice(0, 30)} ${v.max}`).join(' | '); console.log(site, ph, r.item, '| fr50', r.fr50, 'frMax', r.frMax, top); };
  const BODY = { 멀쩡: { hunger: 90, thirst: 90, cold: 0 }, 배고픔: { hunger: 26, thirst: 90, cold: 0 }, 목마름: { hunger: 90, thirst: 12, cold: 0 }, 추움: { hunger: 90, thirst: 90, cold: 85 } };
  const body = (k) => say(Object.assign({ type: '__e2e_body', hp: 100, quiet: true }, BODY[k])), rod = () => say({ type: 'equip', tool: 'crude_rod' });
  for (const [site, p] of Object.entries(R.sites)) {
    if (!Array.isArray(p) || (ONLY.length && !ONLY.includes(site))) continue;
    await body('멀쩡'); await pg.evaluate(() => __sw.reset()); await say({ type: 'teleport_debug', x: p[0], y: p[1] }); await take(site, '닿음', 5000);
    const at = await pg.evaluate(() => { const c = conns.get(primaryZoneId); return [Math.round(myAbsPredicted.x - (c.meta.worldOffsetX || 0)), Math.round(myAbsPredicted.y - (c.meta.worldOffsetY || 0))]; }); if (Math.hypot(at[0] - p[0], at[1] - p[1]) > 200) console.log('  ★자리 어긋남', at, p);
    if (site !== '미탐사 가장자리') await pg.evaluate(fillSeen);
    for (const b of Object.keys(BODY)) { await body(b); if (b === '배고픔') await rod(); await sleep(600); await take(site, b, HOLD); }
    await body('배고픔'); await pg.evaluate(() => __sw.reset()); const K = ['KeyD', 'KeyS']; for (const q of K) await pg.keyboard.down(q); await take(site, '걷기', HOLD * 1.5); for (const q of K) await pg.keyboard.up(q);
    // 도끼 든 채 맨손 줍기 걸음 — 칸이 둘레 자연물 찾기(onbNearRes)를 가장 많이 부르는 꼴(`onbHeldHit`)
    if (process.argv.includes('--axe')) { await body('멀쩡'); await say({ type: '__e2e_give', tools: ['crude_axe'] }); await sleep(600); const id = await pg.evaluate(() => (toolItems.filter((t) => t.type === 'crude_axe').pop() || {}).id); await say({ type: 'equip', tool: id || 'crude_axe' }); await sleep(800); console.log('  든 것', await pg.evaluate(() => { const t = toolItems.find((q) => q.id === equipped); return t && t.type; })); await take(site, '도끼 듦', HOLD); await pg.evaluate(() => __sw.off()); await take(site, '도끼 듦(자 뗌)', HOLD); await pg.evaluate(() => __sw.on()); }
    await pg.evaluate(() => __sw.off()); const d = await pg.evaluate(direct); await pg.evaluate(() => __sw.on()); R.rows.push({ site, ph: '하나씩', direct: d }); console.log('  하나씩', d.res, d.bld, JSON.stringify(d.F));
    fs.writeFileSync(OUTF, JSON.stringify(R));
  }
  await pg.evaluate(() => bigMap.show()); await take('(큰 지도 켬)', '멀쩡', 4000); await pg.evaluate(() => bigMap.hide());
  R.errs = [...new Set(errs)]; console.log('쪽 오류', R.errs); fs.writeFileSync(OUTF, JSON.stringify(R)); await br.close(); process.exit(0);
})().catch((e) => { console.log('오류', e && e.stack); process.exit(1); });
