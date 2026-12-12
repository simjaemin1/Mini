#!/usr/bin/env node
// (@regress 없음 — T1609 계측 · 러너 밖) 코너 ①~⑤ 한 판 — 엔진 × 팔 · 느린 중계 42.5 KB/s · ?lag=30 · 같은 시드 사본.
//   쓰는 법: DISPLAY=:99 node t1609-corner.js --corner 1|2|3|4|5 --engine webkit|chrome --arm off|on --out <json> [--owner me|other] [--shots dir]
//   팔: 끔 = { T1529_WELCOME_BOX: '0' } · 켬 = env 없음(기본)
'use strict';
const path = require('path'), fs = require('fs');
const L = require('./t1609-lib'), P = require('./t1609-page'), CP = require('./t1609-corner-page');
const A = process.argv.slice(2), arg = (k, d) => { const i = A.indexOf(k); return i >= 0 ? A[i + 1] : d; };
const CORNER = +arg('--corner', '1'), ENG = arg('--engine', 'webkit'), ARM = arg('--arm', 'off'), SEED = arg('--seed', '/tmp/t1553-data/w1123.db'), OUT = arg('--out'), KBPS = +arg('--kbps', '42.5'), OWNER = arg('--owner', 'me'), SHOTS = arg('--shots', null);
const ENV = ARM === 'off' ? { T1529_WELCOME_BOX: '0' } : {};
const URL0 = 'http://localhost:3010/?lag=30';
const { sleep } = L;
const DESTS = [['농촌5', 44112, 66928], ['농촌17', 13712, 65040], ['임업3', 57392, 61136]], ENTRY = ['입장자리', 30864, 59888];
const TOK = { me: '1609' + 'a'.repeat(60), full: '1609' + 'b'.repeat(60), oth: '1609' + 'c'.repeat(60) };   // 시험 손님 열쇠(64자 · 사본 중앙 DB 에서만)
const PID = { me: 'anon_T1609me', full: 'anon_T1609full', oth: 'anon_T1609oth' };
const { DatabaseSync } = require('node:sqlite');
function seedCentral(rows) {   // 사본 중앙 DB 에 시험 손님 행 — [{key, name, x, y}]
  return (dbp) => { const db = new DatabaseSync(dbp); const now = Date.now();
    for (const r of rows) db.prepare('INSERT INTO players (player_id, name, color, guest_token, created_at, last_seen, last_zone, last_x, last_y, tools_json) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').run(PID[r.key], r.name, '#5a9ae0', TOK[r.key], now, now, 'hanbando', r.x, r.y, JSON.stringify({ lastSeenDay: 99999 }));   // 세계를 본 적 있는 몸(없으면 도착 자리로 앉힌다 — onboarding.arriveFor)
    db.close(); };
}
async function drain() { for (let k = 0; k < 60; k++) { if (L.NET.down - L.NET.sent < 20000) return k; await sleep(1000); } return -1; }
async function settle(E, minSec, maxSec) {   // 건물 묶음이 더는 안 올 때까지(10초 조용) — 느린 중계의 쪽지 뒤 몫을 기다린다
  let last = -1, quiet = 0; const t0 = Date.now();
  while ((Date.now() - t0) / 1000 < maxSec) { await sleep(2000); let n = -1; try { n = await E.exA("return window.__R.spawns.length;"); } catch (e) {} if (n === last) quiet += 2; else { quiet = 0; last = n; } if (quiet >= 10 && (Date.now() - t0) / 1000 >= minSec) break; }
  return Math.round((Date.now() - t0) / 1000);
}
async function enter(E, token, opt) {
  opt = opt || {};
  await E.goto(URL0);
  if (token) { await E.exA("try { localStorage.setItem('durango_guest_token', arguments[0]); } catch (e) {} return 1;", [token]); await E.goto(URL0); }
  let ready = false; for (let k = 0; k < 480 && !ready; k++) { try { ready = !!(await E.exA(P.READY)); } catch (e) {} if (!ready) await sleep(250); }
  if (!ready) throw new Error('로비 안 섬');
  await E.exA(P.HOOK); await E.exA(CP.REC);
  const t = Date.now(); await E.exA(P.CLICK);
  let entered = false; for (let k = 0; k < 720 && !entered; k++) { try { entered = !!(await E.exA(P.ENTERED)); } catch (e) {} if (!entered) await sleep(250); }
  if (!entered) throw new Error('입장 못 함'); return Date.now() - t;
}
const FURN = ['chest', 'workbench', 'drying_rack', 'campfire', 'salt_kiln', 'furnace', 'furnace_site'];   // ④ 가구류
const LIGHT = ['campfire', 'furnace', 'furnace_site', 'kiln', 'charcoal_kiln', 'torch', 'lantern', 'salt_kiln'];
async function sectionFirst(E, out) {   // 첫 그림 · 첫 화면 안내
  try { out.load = await E.exA(P.LOADREPORT); const at = (out.load && out.load.at) || {}; const sec = (k) => (at[k] != null && at.click != null ? +((at[k] - at.click) / 1000).toFixed(2) : null); out.sec = { welcome: sec('welcomeRx'), frame1: sec('frame1'), input: sec('input') }; } catch (e) { out.secErr = String(e.message).slice(0, 100); }
}
const SPEC = CORNER === 4 ? FURN : LIGHT;   // 분석이 따로 세는 종류(④ = 가구 · 그 밖 = 불빛)
(async () => {
  const out = { corner: CORNER, engine: ENG, arm: ARM, env: ENV, kbps: KBPS, at: new Date().toISOString(), owner: CORNER === 4 ? OWNER : undefined };
  const t00 = Date.now(); let world = null, E = null; const holders = [];
  try {
    const opts = { seed: SEED, env: ENV, kbps: KBPS, tmpPrefix: '/tmp/t1609w-' };
    const HOLD = [1, 3, 4].includes(CORNER);
    if (CORNER === 1) opts.centralSeed = seedCentral([{ key: 'me', name: 't1609me', x: DESTS[1][1], y: DESTS[1][2] }]);
    if (CORNER === 2) { out.spot = [752, 58400]; opts.centralSeed = seedCentral([{ key: 'me', name: 't1609me', x: out.spot[0], y: out.spot[1] }, { key: 'full', name: 't1609full', x: out.spot[0], y: out.spot[1] }]); }
    if (CORNER === 4) {
      const cx0 = 5000, cy0 = 4900, cw = 640, ch = 640; out.claim = [cx0, cy0, cw, ch]; out.spot = [5184, 5216];
      const ownKey = OWNER === 'me' ? 'me' : 'oth';
      opts.centralSeed = seedCentral([{ key: 'me', name: 't1609me', x: out.spot[0], y: out.spot[1] }].concat(ownKey === 'oth' ? [{ key: 'oth', name: 't1609oth', x: 100, y: 100 }] : []));
      opts.zoneDbPrep = (dbp) => { const db = new DatabaseSync(dbp); const now = Date.now(); const own = PID[ownKey], on = ownKey === 'me' ? 't1609me' : 't1609oth';
        db.prepare("INSERT INTO claims (owner_id, owner_name, x, y, w, h, created_at, kind, guild_tribe_id, state, held_by, state_at) VALUES (?, ?, ?, ?, ?, ?, ?, 'personal', NULL, 'active', NULL, ?)").run(own, on, cx0, cy0, cw, ch, now, now);
        const ins = db.prepare('INSERT INTO buildings (type, owner_id, owner_name, x, y, data, created_at, village_id) VALUES (?, ?, ?, ?, ?, ?, ?, NULL)');
        for (const [ty, x, y] of [['chest', 5232, 5136], ['workbench', 5264, 5168], ['drying_rack', 5296, 5136], ['chest', 5200, 5264], ['workbench', 5136, 5264]]) ins.run(ty, own, on, x, y, '{"floor":0}', now);
        out.claimCount = db.prepare('select count(*) n from claims').get().n; db.close(); };
    }
    if (CORNER === 5) {
      const ZC = require(path.join(L.ROOT, 'server', 'zone-config')); const Z = ZC.ZONES.hanbando; const spot = [13776, 65104]; out.spot = spot;
      opts.zoneDbPrep = (dbp) => { const db = new DatabaseSync(dbp); const now = Date.now(); const ins = db.prepare('INSERT INTO buildings (type, owner_id, owner_name, x, y, data, created_at, village_id) VALUES (?, ?, ?, ?, ?, ?, ?, NULL)'); let n = 0;
        for (const [dx, dy] of [[-320, -96], [-192, 160], [-64, -288], [160, -224], [288, 64], [352, 224], [-352, 192], [96, 288]]) { ins.run('campfire', 'public', '공용 모닥불', spot[0] + dx, spot[1] + dy, '{"floor":0}', now); n++; } out.campfiresAdded = n; db.close(); };
      const xAbs = (Z.worldOffsetX || 0) + spot[0]; const target = 0.76; const dayMs = ZC.WORLD.dayLengthMs;
      const ph = ZC.localPhase(xAbs, Date.now()); let d = ((target - ph) % 1 + 1) % 1; if (d > 0.5) d -= 1;   // 가장 가까운 쪽으로 밀기(하루 몫)
      out.shiftMs = Math.round(d * dayMs); out.phaseNow = +ph.toFixed(3); out.offX = Z.worldOffsetX;
      opts.env = Object.assign({}, ENV, { T1609_SHIFT_MS: String(out.shiftMs) }); opts.pre = path.join(__dirname, 't1609-clock.js');
      opts.centralSeed = seedCentral([{ key: 'me', name: 't1609me', x: spot[0], y: spot[1] }]);
    }
    world = await L.bootWorld2(opts); out.boot = world.boot; out.bootMs = world.bootMs;
    await sleep(20000);
    if (HOLD) {
      const WS = require(path.join(L.ROOT, 'node_modules', 'ws')); out.holders = [];
      for (const [name, x, y] of DESTS.concat([ENTRY])) { const w = new WS(`ws://localhost:${KBPS > 0 ? 3021 : 3020}/?observer=1&vx=${x}&vy=${y}`); w.on('message', () => {}); w.on('error', () => {}); holders.push(w); await new Promise((r) => { w.on('open', r); setTimeout(r, 10000); }); out.holders.push(name); }
      setInterval(() => { for (const w of holders) { try { w.send(JSON.stringify({ type: 'ping', t: Date.now() })); } catch (e) {} } }, 3000).unref();
      await sleep(5000);
    }
    E = await L.open(ENG); out.ua = E.ua;
    const token = [1, 2, 4, 5].includes(CORNER) ? TOK.me : null;
    out.enterMs = await enter(E, token);
    await sleep(6000);
    await sectionFirst(E, out);
    out.pos0 = await E.exA(CP.POS);
    if (CORNER === 1) {
      out.settleSec = await settle(E, 12, 120);
      out.a0 = await E.exA(CP.ANALYZE, [0, SPEC]);   // 첫 접속 몫(참고)
      await E.exA(CP.KEYDOWN, ['d', 'KeyD']); await sleep(5000);
      out.pos1 = await E.exA(CP.POS); out.cs = await E.exA(CP.CLOSE); const tc = Date.now();
      await sleep(600); await E.exA(CP.KEYUP, ['d', 'KeyD']);
      let n = 0; for (let k = 0; k < 200 && n < 2; k++) { await sleep(500); try { const s = await E.exA(CP.CONNSTATE); n = s.nW; } catch (e) {} }
      out.reconnectMs = Date.now() - tc; out.autoReconnect = n >= 2;
      if (n < 2) throw new Error('재접속 안 됨(클라 자동 재접속 없음)');
      out.settleSec2 = await settle(E, 12, 120);
      out.a1 = await E.exA(CP.ANALYZE, [1, SPEC]); out.pos2 = await E.exA(CP.POS);
      const c0 = await E.exA("return window.__R.closes[0];"); const w1 = out.a1.my;
      out.distPx = Math.round(Math.hypot(w1.x - c0.my.x, w1.y - c0.my.y)); out.closeAt = c0.my;
    } else if (CORNER === 2) {
      out.settleSec = await settle(E, 12, 120);
      out.a0 = await E.exA(CP.ANALYZE, [0, SPEC]);
      // 통째 소켓(?t1453full=1)의 같은 청크 건물 — 시험 손님 둘째가 같은 자리에서 직결로 붙는다
      const WS = require(path.join(L.ROOT, 'node_modules', 'ws'));
      const ids = await E.exA("return window.__R.welcomes[0].ids;"); const brSet = new Set(ids);
      const CS = 1024, ck = [Math.floor(out.spot[0] / CS), Math.floor(out.spot[1] / CS)], ring = new Set(); let outside = 0;
      for (let dx = -2; dx <= 2; dx++) for (let dy = -2; dy <= 2; dy++) { const gx = ck[0] + dx, gy = ck[1] + dy; if (gx < 0 || gy < 0 || gx >= Math.ceil(70016 / CS) || gy >= Math.ceil(130016 / CS)) outside++; ring.add(gx + '_' + gy); }
      const F = await new Promise((res) => { const w = new WS(`ws://localhost:${KBPS > 0 ? 3021 : 3020}/?guest_token=${TOK.full}&name=t1609full&color=%23aa5533&t1453full=1`, { perMessageDeflate: false }); let done = false; w.on('message', (d) => { let m; try { m = JSON.parse(String(d)); } catch (e) { return; } if (m.type === 'welcome' && !done) { done = true; res({ w, m, chars: String(d).length }); } }); w.on('error', () => res(null)); setTimeout(() => res(null), 120000); });
      if (F) {
        const fb = F.m.buildings || []; const inRing = fb.filter((b) => ring.has(Math.floor(b.x / CS) + '_' + Math.floor(b.y / CS))).map((b) => b.id);
        const inRingSet = new Set(inRing); const brInRing = ids.filter((id) => { const b = fb.find((q) => q.id === id); return b ? inRingSet.has(id) : true; });
        out.cmp = { fullChars: F.chars, fullBuildings: fb.length, fullInRing: inRing.length, browserWelcomeBuildings: ids.length, missingInBrowser: inRing.filter((id) => !brSet.has(id)).length, extraInBrowserNotInRing: ids.filter((id) => !inRingSet.has(id)).length, sameAsRing: inRing.length === ids.length && inRing.every((id) => brSet.has(id)), spotChunk: ck, ringChunksOutsideZone: outside, fullPos: [F.m.x, F.m.y], fullHasHfHit: F.m.hfHit === 1, fullPlayerPos: F.m.player && [F.m.player.x, F.m.player.y] };
        try { F.w.close(); } catch (e) {}
      } else out.cmp = { err: '통째 소켓 welcome 못 받음' };
    } else if (CORNER === 3 || CORNER === 4 || CORNER === 5) {
      out.settleSec = await settle(E, 12, 120);
      out.a0 = await E.exA(CP.ANALYZE, [0, SPEC]);
    }
    if (CORNER === 3) { const t1 = Date.now(); for (let k = 0; k < 30; k++) { out.onb = await E.exA(CP.ONB); if (k === 0) out.onb0 = out.onb; if (out.onb.greet) break; await sleep(2000); } out.onbWaitedSec = Math.round((Date.now() - t1) / 1000); }
    if (CORNER === 4) {   // 로그아웃(새로고침 = 소켓 닫힘) → 같은 열쇠로 다시 접속 — 재는 것은 두 번째 접속
      out.first = out.a0; await E.goto('about:blank'); await sleep(4000);
      out.enter2Ms = await enter(E, null); await sleep(6000); await sectionFirst(E, out); out.pos1 = await E.exA(CP.POS);
      out.settleSec2 = await settle(E, 12, 120); out.a0 = await E.exA(CP.ANALYZE, [0, SPEC]);
    }
    if (CORNER === 5) { out.night = await E.exA(CP.NIGHT); if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await E.shot(path.join(SHOTS, `c5-${ENG}-${ARM}.png`)); } }
    if (arg('--spawndump', '0') === '1') out.spawnDump = await E.exA("const R = window.__R; const W0 = R.welcomes[R.welcomes.length - 1]; const ws = new Set(W0.ids); return { w: { t: W0.t, n: W0.ids.length }, sp: R.spawns.map((s) => [Math.round(s.t - W0.t), s.n, s.ids.filter((i) => ws.has(i)).length]) };");
    out.logs = { zone: (world.z._o.match(/[^\n]*(?:spawn=|게스트|로그인|입장)[^\n]*/g) || []).slice(0, 8), central: (world.c._o.match(/[^\n]*(?:게스트|guest)[^\n]*/g) || []).slice(0, 8) };
    out.zoneErr = (world.z._o.match(/[^\n]*(?:Error|Exception|Uncaught|FATAL)[^\n]*/g) || []).slice(0, 8);
    out.clientErrs = await E.exA("return window.__R.errs.slice(0, 20);");
  } catch (e) { out.err = String(e && e.stack || e).slice(0, 900); }
  try { if (E) await E.close(); } catch (e) {}
  for (const w of holders) { try { w.close(); } catch (e) {} }
  out.totalSec = Math.round((Date.now() - t00) / 1000);
  L.killAll(world);
  if (OUT) fs.writeFileSync(OUT, JSON.stringify(out, null, 1));
  const a = out.a1 || out.a0 || {};
  console.log(JSON.stringify({ corner: CORNER, engine: ENG, arm: ARM, err: out.err && out.err.slice(0, 200), totalSec: out.totalSec, sec: out.sec, a: { w: a.welcomeBuildings, view: a.viewN, late: a.late, never: a.never, allMs: a.allMs, miss: a.missFrames, dups: a.dups, hf: a.hfHit, kb: a.welcomeChars && Math.round(a.welcomeChars / 1024) }, dist: out.distPx }).slice(0, 700));
  process.exit(0);
})();
