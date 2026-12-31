#!/usr/bin/env node
// T2482 — 물 부존을 바꿔 잼(W=0.08 마른 물 · 0.4 · 안 주면 그 물의 값) · 갈래 셋: now 되돌림 둘 · mixa 하루 몫 바닥 끔(종전) · floor 바닥 켬(기본)
// T2470 — T2464 earn.js 글자 그대로 · 손잡이 주는 줄만 바꿈
// T2458 ① — 한 시간 낚시 벌이(셈) 자리 셋 × 넷(지금 · 같은 규칙 · 큰 창 a · 둘 다) × 되풀이 N(같은 규칙은 던짐이 적어 5배). T2455 win.js 의 `hour` 를 그대로 쓰되
//   ㉠ 물 마을을 손으로 세운다(그 자리에서 가장 가까운 마을의 물 부존 · 도구 품질 — 세계 파일에서 읽은 수) ㉡ 손잡이 둘 ㉢ 되풀이(던짐 씨가 다르다).
//   쓰는 법: N=12 node earn.js   → earn.json
'use strict';
const path = require('path'), fs = require('fs'); const ROOT = path.join(__dirname, '..', '..');
const MODES = ['now', 'mixa', 'floor'], N = +process.env.N || 24;
// 자리마다 물 마을: 이름 · 물 부존 · 도구 품질(없으면 제품 폴백 1.4) · 물가에서 마을까지 칸 — 봄 새 세계 · worlds/first30 가을 · 겨울
const VIL = { spring: ['어촌1', 1.47, null, 32], autumn: ['농촌2', 1.47, 1.28, 96], winter: ['어촌15', 1.46, 1.31, 83] };
// 던지는 자리 = T2448 손님이 가장 많이 던진 칸(가을 임업1 · 봄 어촌1 · 겨울 광산4) — 첫 인자 줄은 아래 SPOTS 파일
if (process.argv[2] !== '--child') {
  const out = {}, { spawn } = require('child_process'), q = MODES.slice(); let left = MODES.length;   // 둘씩 나란히(손님 판이 도는 상자라 넷은 안 띄운다)
  const go = () => { const m = q.shift(); if (!m) return; const env = Object.assign({}, process.env); for (const k of ['T2152_FISH_SAME_RULE', 'T609_BIG_WINDOW', 'T2464_FISH_MIX', 'T2482_DAY_FLOOR']) delete env[k]; if (m === 'mixa') env.T2482_DAY_FLOOR = '0'; if (m === 'now') env.T609_BIG_WINDOW = env.T2464_FISH_MIX = '0';   // [T2470] mixa = 아무것도 안 줌(새 기본) · now = 되돌림 둘
    const f = path.join(require('os').tmpdir(), `t2458-${process.pid}-${m}.json`), c = spawn(process.execPath, [__filename, '--child', m, f], { cwd: ROOT, env, stdio: 'ignore' });
    c.on('exit', () => { try { out[m] = JSON.parse(fs.readFileSync(f)); fs.unlinkSync(f); } catch (e) { out[m] = { err: String(e) }; } if (out[m].err) console.log(m, out[m].err); if (--left) return go(); fs.writeFileSync(path.join(__dirname, process.env.OUT || 'earn.json'), JSON.stringify(out)); }); };
  go(); go(); return;
}
const MODE = process.argv[3], HOUR = true;
require(path.join(ROOT, 'scripts/lib-port')).noCentral();
const TMP = path.join(require(path.join(ROOT, 'scripts/lib-tmp')).dir('t2458'), `w-${MODE}-${process.pid}.db`);
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require(path.join(ROOT, 'scripts/lib-port')).port(39358)), DB_PATH: TMP, ENABLE_VILLAGES: '0', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', LATENCY_MS: '0' });
const _l = console.log; console.log = () => {}; console.warn = () => {}; console.error = () => {};
const H = require(path.join(ROOT, 'server/zone.js')).__testBind(), F = H.Fishing, Fresh = require(path.join(ROOT, 'server/freshfish.js')), K = H.Kcal;
const SV = require(path.join(ROOT, 'server/villages.js')); let vilNow = null; SV.waterVillageAt = () => vilNow;
const now0 = Date.now, base = now0(); let T = base; Date.now = () => T;
const DAY = { spring: 15, summer: 120, autumn: 240, winter: 319 }, SPOTS = JSON.parse(fs.readFileSync(path.join(ROOT, '계측/T2455_2026-12-30/spots.json')));
const MIX = MODE !== 'now', ECO = require(path.join(ROOT, 'sim/economy-sim.js')), U = (id, kg) => K.econUnitsOf(id, 1, kg);
let no = 0;
const mk = (x, y) => { const p = { pid: 't2455-' + ++no, playerId: 't2455-' + no, name: 't', msgs: [], ws: null, x, y, floor: 0, hp: 100, maxHp: 100, hunger: 100, thirst: 100, inventory: {}, toolItems: [], equipment: [], equipSlots: {}, craftSkill: {}, oreLedger: {}, oreCarry: {}, lots: {}, isDown: false, persistent: false };
  p.ws = { readyState: 1, send: (s) => p.msgs.push(String(s)) }; return p; };
const rod = (p) => { for (const [k, v] of Object.entries(H.RECIPES.crude_rod.cost)) p.inventory[k] = (p.inventory[k] || 0) + v; p.toolItems = []; H.doCraft(p, 'crude_rod'); H.doEquip(p, p.toolItems[0].id); p.inventory = {}; };
const got = (p) => p.msgs.map((s) => { try { return JSON.parse(s); } catch (e) { return {}; } }).find((m) => m.type === 'fish_catch');
const out = { knob: F.T609_BIG_WINDOW, lat: F.CFG.WIN_LAT_MS, sp: {}, chk: {}, hour: {} };
try {
  for (const [s, xy] of Object.entries(SPOTS)) { const v = VIL[s]; vilNow = { name: v[0], econ: { land: { water: +process.env.W || v[1] }, _toolQ: v[2] } }; out.hour[s] = []; for (let i = 0; i < (!/same|both/.test(MODE) ? N : N * 5); i++) out.hour[s].push(hour(s, xy, i % 2 ? 350 : 250)); }
} catch (e) { out.err = String(e.stack).slice(0, 900); }
// 할 일 4 의 길(셈만 · 제품에 없음): 오늘 낚은 몫 s(0 ~ 1 = 어부 하루 몫) 만큼 지금 기다림 → 어부 기다림으로 이어지게 섞는다. s 는 어부 하루 몫의 빠르기로 도로 빈다(하루에 한 몫).
function mix(f, r) { const e = vilNow.econ, day = ECO.JOBS.fisher.base * e.land.water * (e._toolQ != null ? e._toolQ : 1.4); r.fill = Math.max(0, (r.fill || 0) + (r.got || 0) - (r.at ? (T - r.at) / F.DAY_MS * day : 0)); r.got = 0; r.at = T;
  const s = Math.min(1, r.fill / day), w1 = f.biteAt - T, w2 = U(f.species, f.kg) / day * F.DAY_MS * (-Math.log(Math.max(1e-9, Math.random())) * 0.75 + 0.25); f.biteAt = T + Math.round(w1 + (w2 - w1) * s); if (f.biteAt - T < 1200) f.biteAt = T + 1200; }
// 한 시간(실제) — 보임 = 문 뒤 40 ms(틱 33 · 그림 한 장) · 누름 = 보임 + 반응 · 다시 던지기 = 줄이 걷힌 뒤 1.0초(놓친 뒤엔 규칙 T2344 의 1.5초). 자리의 재고가 반 밑이면 가까운 다른 물가로 걷는다(초당 2칸).
function hour(season, xy, rt) {
  T += ((DAY[season] - H.gameDayNow() % 146097 + 146097) % 146097) * H._SEASON_DAY_MS; if (H.gameDayNow() % 146097 !== DAY[season]) throw new Error('날'); F.fishCells.clear(); F.fishBuckets.clear();
  const p = mk(xy[0], xy[1]); rod(p); H.players.set(p.ws, p); const t0 = T, r = { casts: 0, caught: 0, empty: 0, miss: 0, kg: 0, kcal: 0, moves: 0, waits: [], gaps: [], walkS: 0, sp: {}, missSp: {} };
  const cand = []; for (let dy = -40; dy <= 40; dy += 4) for (let dx = -40; dx <= 40; dx += 4) { const x = xy[0] + dx * 32, y = xy[1] + dy * 32; if (H.isWaterTileLocal(x, y)) continue; const g = H._castTargetFor(mk(x, y)); if (g && H._t593Pool(g.sp, DAY[season], g.x, g.y).length) cand.push([x, y, Math.floor(g.x / 32), Math.floor(g.y / 32)]); }
  while (T - t0 < 3600e3) {
    const g = H._castTargetFor(p), s0 = g ? F.stockRatioAt(Math.floor(g.x / 32), Math.floor(g.y / 32), T) : 0;
    if (s0 < 0.5) { const c = cand.map((q) => [Math.hypot(q[0] - p.x, q[1] - p.y), q]).filter((q) => F.stockRatioAt(q[1][2], q[1][3], T) > Math.max(0.7, s0)).sort((a, b) => a[0] - b[0])[0]; if (c) { T += c[0] / 64 * 1000; r.walkS += c[0] / 64; r.moves++; p.x = c[1][0]; p.y = c[1][1]; continue; } }
    for (const t of p.toolItems) t.d = 25; p.inventory = {}; p.msgs.length = 0; H.tryFishCast(p, true); const f = p._fish; if (!f) { r.stop = p.msgs.slice(-1)[0]; break; }
    r.casts++; const b = f.biteAt; r.waits.push(+((b - T) / 1000).toFixed(1)); T = b; H._fishPoll(T); T = b + 40; H.tryFishSeen(p, b);
    for (let t = 66; t < 40 + rt; t += 33) { T = b + t; H._fishPoll(T); } T = b + 40 + rt; if (p._fish) H.tryFishCast(p, true);
    for (let i = 0; i < 400 && p._fish; i++) { T += 33; H._fishPoll(T); }
    const c = got(p); if (c) { r.caught++; r.got = (r.got || 0) + U(f.species, c.kg); r.gaps.push(Math.round((T - t0) / 1000)); r.kg += c.kg; r.kcal += K.kcalOf(f.species); r.sp[f.species] = (r.sp[f.species] || 0) + 1; T += 1000; } else { const e = p.msgs.some((m) => /빈 바늘/.test(m)); e ? r.empty++ : (r.miss++, r.missSp[f.species] = (r.missSp[f.species] || 0) + 1); T += e ? 1000 : 1500; }
  }
  H.players.delete(p.ws); r.kg = +r.kg.toFixed(1); r.grain = +(r.kcal / K.DAY_KCAL).toFixed(1); r.rods = Math.ceil(r.casts / 25); r.walkS = Math.round(r.walkS); r.cand = cand.length; r.waitAvg = +(r.waits.reduce((a, b) => a + b, 0) / r.waits.length).toFixed(1); r.waitMax = Math.max(...r.waits); r.first = r.gaps[0]; r.gap = +((r.gaps[r.gaps.length - 1] - r.gaps[0]) / Math.max(1, r.gaps.length - 1)).toFixed(1); delete r.waits; delete r.gaps; r.grainStay = null; T += 864e5; return r;
}
Date.now = now0; for (const s of ['', '-wal', '-shm']) try { fs.unlinkSync(TMP + s); } catch (e) {}
fs.writeFileSync(process.argv[4], JSON.stringify(out)); process.exit(0);
