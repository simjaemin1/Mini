#!/usr/bin/env node
// T2455 ① ② ④ — 큰 물고기 창 안 셋이 지금 main(판정 134 · 136 의 셈 · 다시 붙는 줄 T2415)과 같이 도는지 + 한 시간 낚시. 제품 함수만 부른다(존 아이 · 시계는 이 파일이 쥠).
//   쓰는 법: node win.js [--hour]   ·   T609_BIG_WINDOW 는 아이마다 이 파일이 준다
'use strict';
const path = require('path'), fs = require('fs'), { spawnSync } = require('child_process'); const ROOT = path.join(__dirname, '..', '..');
const MODES = ['off', 'a', 'b', 'c'];
// 던지는 자리 = T2448 손님이 가장 많이 던진 칸(가을 임업1 · 봄 어촌1 · 겨울 광산4) — 첫 인자 줄은 아래 SPOTS 파일
if (process.argv[2] !== '--child') {
  const out = {};
  for (const m of MODES) { const env = Object.assign({}, process.env); delete env.T609_BIG_WINDOW; if (m !== 'off') env.T609_BIG_WINDOW = m;
    const r = spawnSync(process.execPath, [__filename, '--child', m, ...process.argv.slice(2)], { cwd: ROOT, env, encoding: 'utf8', maxBuffer: 1 << 27 });
    const l = String(r.stdout).split('\n').filter((x) => x.startsWith('@@')).pop(); out[m] = l ? JSON.parse(l.slice(2)) : { err: String(r.stderr).slice(-600) }; }
  fs.writeFileSync(path.join(__dirname, 'win.json'), JSON.stringify(out, null, 1)); console.log(JSON.stringify(out, null, 0).slice(0, 6000)); return;
}
const MODE = process.argv[3], HOUR = process.argv.includes('--hour');
require(path.join(ROOT, 'scripts/lib-port')).noCentral();
const TMP = path.join(require(path.join(ROOT, 'scripts/lib-tmp')).dir('t2455'), `w-${MODE}-${process.pid}.db`);
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require(path.join(ROOT, 'scripts/lib-port')).port(39355)), DB_PATH: TMP, ENABLE_VILLAGES: '0', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', LATENCY_MS: '0' });
const _l = console.log; console.log = () => {}; console.warn = () => {}; console.error = () => {};
const H = require(path.join(ROOT, 'server/zone.js')).__testBind(), F = H.Fishing, Fresh = require(path.join(ROOT, 'server/freshfish.js')), K = H.Kcal;
const now0 = Date.now, base = now0(); let T = base; Date.now = () => T;
const DAY = { spring: 15, summer: 120, autumn: 240, winter: 319 }, SPOTS = JSON.parse(fs.readFileSync(path.join(__dirname, 'spots.json')));
let no = 0;
const mk = (x, y) => { const p = { pid: 't2455-' + ++no, playerId: 't2455-' + no, name: 't', msgs: [], ws: null, x, y, floor: 0, hp: 100, maxHp: 100, hunger: 100, thirst: 100, inventory: {}, toolItems: [], equipment: [], equipSlots: {}, craftSkill: {}, oreLedger: {}, oreCarry: {}, lots: {}, isDown: false, persistent: false };
  p.ws = { readyState: 1, send: (s) => p.msgs.push(String(s)) }; return p; };
const rod = (p) => { for (const [k, v] of Object.entries(H.RECIPES.crude_rod.cost)) p.inventory[k] = (p.inventory[k] || 0) + v; p.toolItems = []; H.doCraft(p, 'crude_rod'); H.doEquip(p, p.toolItems[0].id); p.inventory = {}; };
const got = (p) => p.msgs.map((s) => { try { return JSON.parse(s); } catch (e) { return {}; } }).find((m) => m.type === 'fish_catch');
const out = { knob: F.T609_BIG_WINDOW, lat: F.CFG.WIN_LAT_MS, sp: {}, chk: {}, hour: {} };
try {
  const at = SPOTS.autumn;
  // 한 판: 던지고 종을 그 종으로(무게 · 창 · 싸움은 제품 `plan`) → 물림 → 알림(seen ms) → 누름(press ms) → 싸움 끝까지 틱
  const play = (id, seen, press, extra) => {
    const p = mk(at[0], at[1]); rod(p); H.tryFishCast(p, true); const f = p._fish; if (!f) throw new Error('못 던짐 ' + p.msgs.slice(-1));
    const kg0 = require(path.join(ROOT, 'server/fish-goods.js')).bodyKg(id, 0), pl = F.plan(f.sp, 1, T, Math.random, kg0);
    f.kg = pl.kg; f.windowMs = pl.windowMs; f.species = id; delete f.fightMs; if (pl.fightMs > 0) f.fightMs = pl.fightMs;
    H.players.set(p.ws, p); const b = f.biteAt; let land = null, st = null; const ev = [];
    for (let t = 0; t <= press + 6000; t += 33) ev.push([t, 1]); if (seen != null) ev.push([seen, 0]); ev.push([press, 2]); if (extra) for (const e of extra) ev.push(e);
    ev.sort((x, y) => x[0] - y[0] || (y[1] === 1 ? 1 : x[1] === 1 ? -1 : 0));
    let q = p; for (const [ms, w] of ev) { T = b + ms; if (w === 0) H.tryFishSeen(q, b); else if (w === 1) H._fishPoll(T); else if (w === 2) { H.tryFishCast(q, true); st = q._fish && q._fish.state; } else if (w === 3) H.tryFishCast(q, true); if (land == null && got(q)) land = ms; }
    H.players.delete(p.ws); T += 1e6; return { land, st, kg: pl.kg, win: pl.windowMs, fight: pl.fightMs || 0, n: Object.values(q.inventory).reduce((a, c) => a + c, 0), msgs: q.msgs.map((s) => (/끌어올|놓쳤|빈 바늘/.exec(s) || [])[0]).filter(Boolean) };
  };
  const lastPress = (id, seen) => { let lo = 0, hi = 4000; if (play(id, seen, seen == null ? 0 : seen).land == null) return -1; lo = seen || 0; while (hi - lo > 1) { const m = (lo + hi) >> 1; F.fishCells.clear(); if (play(id, seen, m).land != null) lo = m; else hi = m; } return lo; };
  for (const id of Fresh.ids()) { F.fishCells.clear(); const r = play(id, 0, 0); out.sp[id] = { ko: Fresh.koOf(id), kg: r.kg, win: r.win, fight: r.fight, land: r.land, last0: lastPress(id, 0), last40: lastPress(id, 40), last700: lastPress(id, 700), lastNo: lastPress(id, null), kcal: K.kcalOf(id) }; }
  F.fishCells.clear();
  out.chk.pressAgain = play('carp', 0, 50, [[150, 3], [400, 3]]);   // 끌어올리는 중 다시 누름
  if (HOUR) for (const [s, xy] of Object.entries(SPOTS)) for (const rt of [250, 350]) out.hour[s + rt] = hour(s, xy, rt);
} catch (e) { out.err = String(e.stack).slice(0, 900); }
// 한 시간(실제) — 보임 = 문 뒤 40 ms(틱 33 · 그림 한 장) · 누름 = 보임 + 반응 · 다시 던지기 = 줄이 걷힌 뒤 1.0초(놓친 뒤엔 규칙 T2344 의 1.5초). 자리의 재고가 반 밑이면 가까운 다른 물가로 걷는다(초당 2칸).
function hour(season, xy, rt) {
  T += ((DAY[season] - H.gameDayNow() % 146097 + 146097) % 146097) * H._SEASON_DAY_MS; if (H.gameDayNow() % 146097 !== DAY[season]) throw new Error('날'); F.fishCells.clear(); F.fishBuckets.clear();
  const p = mk(xy[0], xy[1]); rod(p); H.players.set(p.ws, p); const t0 = T, r = { casts: 0, caught: 0, empty: 0, miss: 0, kg: 0, kcal: 0, moves: 0, walkS: 0, sp: {}, missSp: {} };
  const cand = []; for (let dy = -40; dy <= 40; dy += 4) for (let dx = -40; dx <= 40; dx += 4) { const x = xy[0] + dx * 32, y = xy[1] + dy * 32; if (H.isWaterTileLocal(x, y)) continue; const g = H._castTargetFor(mk(x, y)); if (g && H._t593Pool(g.sp, DAY[season], g.x, g.y).length) cand.push([x, y, Math.floor(g.x / 32), Math.floor(g.y / 32)]); }
  while (T - t0 < 3600e3) {
    const g = H._castTargetFor(p), s0 = g ? F.stockRatioAt(Math.floor(g.x / 32), Math.floor(g.y / 32), T) : 0;
    if (s0 < 0.5) { const c = cand.map((q) => [Math.hypot(q[0] - p.x, q[1] - p.y), q]).filter((q) => F.stockRatioAt(q[1][2], q[1][3], T) > Math.max(0.7, s0)).sort((a, b) => a[0] - b[0])[0]; if (c) { T += c[0] / 64 * 1000; r.walkS += c[0] / 64; r.moves++; p.x = c[1][0]; p.y = c[1][1]; continue; } }
    for (const t of p.toolItems) t.d = 25; p.inventory = {}; p.msgs.length = 0; H.tryFishCast(p, true); const f = p._fish; if (!f) { r.stop = p.msgs.slice(-1)[0]; break; }
    r.casts++; const b = f.biteAt; T = b; H._fishPoll(T); T = b + 40; H.tryFishSeen(p, b);
    for (let t = 66; t < 40 + rt; t += 33) { T = b + t; H._fishPoll(T); } T = b + 40 + rt; if (p._fish) H.tryFishCast(p, true);
    for (let i = 0; i < 400 && p._fish; i++) { T += 33; H._fishPoll(T); }
    const c = got(p); if (c) { r.caught++; r.kg += c.kg; r.kcal += K.kcalOf(f.species); r.sp[f.species] = (r.sp[f.species] || 0) + 1; T += 1000; } else { const e = p.msgs.some((m) => /빈 바늘/.test(m)); e ? r.empty++ : (r.miss++, r.missSp[f.species] = (r.missSp[f.species] || 0) + 1); T += e ? 1000 : 1500; }
  }
  H.players.delete(p.ws); r.kg = +r.kg.toFixed(1); r.grain = +(r.kcal / K.DAY_KCAL).toFixed(1); r.rods = Math.ceil(r.casts / 25); r.walkS = Math.round(r.walkS); r.cand = cand.length; r.grainStay = null; T += 864e5; return r;
}
Date.now = now0; for (const s of ['', '-wal', '-shm']) try { fs.unlinkSync(TMP + s); } catch (e) {}
process.stdout.write('@@' + JSON.stringify(out) + '\n'); process.exit(0);
