#!/usr/bin/env node
// @regress
// @bait 4
// === scripts/test-t2464-fish-mix.js — 낚시: 하루치까지는 지금 빠르기, 많이 낚을수록 뜸하게 (T2464 · T2470 부터 켬 기본 · 되돌림 `T2464_FISH_MIX=0`) ====
// ★왜 [지시 T2464 · T2458 4절] 지금 빠르기는 한 시간 낚시가 농부의 네 배, 어부와 똑같은 빠르기만 켜면 새 손님이 굶는다. 그 사이를 찬 몫만큼 곧게 잇는다.
// 존 아이 · 가짜 소켓 사람 · 정본 함수만 · 시계는 하네스가 쥔다(잠 0) · 물 마을은 하네스가 세운다:
//   ① 손잡이 '0' 만 끔 · 안 주면 큰 물고기 창(`T609_BIG_WINDOW` a)과 함께 켬(하나만 켜진 기본은 없다) · 끔 = 몸에 찬 몫이 실려 와도 읽지도 싣지도 않고 기다림 · 쪽지 · 저장 글자가 종전(찬 몫이 없던 사람)과 같다
//   ② 안 낚았으면 기다림이 끔과 같다 · 같은 던짐을 찬 몫 0 ~ 1 로 바꾸면 곧게 는다(튀는 자리 0) · 하루치를 넘겨도 어부 빠르기에서 그친다 · 잔챙이도 줄지 않는다
//   ③ 낚으면 그 물고기 단위 ÷ 어부 하루 몫만큼 찬다 · 놓치면 안 찬다 · 하루에 한 몫씩 빈다(반나절 0.5 · 0 밑으로 안 감)
//   ④ 150칸 밖 물 = 가장 가까운 물 있는 마을(정본 `waterVillageAt` 글자) · `far` 를 안 주면 종전(없음)
//   ⑤ 던질 때 쪽지가 까닭을 말한다(찬 몫이 1할 밑이면 종전 글)
//   ⑥ 몸 저장 → 복원 → 얹기 왕복(존 넘기 · 승격 · 로그인이 부르는 그 셋) · 옛 도구 꼴 읽기가 이 칸을 도구로 안 읽는다
//   ⑧ [T2470] 뜸한 몫으로 오래 안 무는 줄은 1분에 한 번 · 그 뒤 3분마다 말한다 · 말하는 때와 글이 어느 물고기든 같다(무엇이 물지 · 남은 시간이 안 샌다) · 안 낚은 사람 · 끔은 말 없음 · 말한 뒤의 누름은 거두기
// 진짜 central · 존(물 마을 하나를 심은 임시 사본)에 날것 소켓으로 붙어 한 마리 낚고:
//   ⑦ 옛 소켓을 연 채 다시 붙기 · 끊고 다시 붙기 · 존을 죽였다 다시 켜고 붙기 — 셋 다 찬 몫과 때가 그대로
//   (두 존을 실제로 넘는 판은 `test-handoff-body` 를 켬으로 돌린다 — 몸 전부가 비트 같음)
// 미끼: ㉠ 낚아도 안 참 → ③ 빨강 · ㉡ 비지 않음 → ③ 빨강 · ㉢ 저장이 칸을 안 실음 → ⑥ 빨강 · ㉣ 말하는 때를 무는 때에서 셈 → ⑧ 빨강
'use strict';
if (require.main === module) require('./lib-port').noCentral();
const path = require('path'), fs = require('fs'), { spawn } = require('child_process');
const LB = require('./lib-bait'), ROOT = path.join(__dirname, '..'), ZFILE = path.join(ROOT, 'server', 'zone.js');
const J = JSON.stringify, sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const BAITS = {
  b1: ['  if (T2464_FISH_MIX) _t2464Caught(player, f, gotKg, now);', '  '],
  b2: ['m.s - Math.max(0, now - m.at) / Fishing.DAY_MS', 'm.s'],
  b3: ['  if (T2464_FISH_MIX && p.fishMix && p.fishMix.s > 0) o.fishMix =', '  if (false) o.fishMix ='],
  b4: ['f.castAt + T2470_SAY_MS', 'f.biteAt - T2470_SAY_MS'],
};

function child(arm) {
  const TMP = path.join(require('./lib-tmp').dir('t2464'), `w-${arm}-${process.pid}.db`), clean = () => { for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(TMP + s); } catch (e) {} } };
  Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require('./lib-port').port(39364)), DB_PATH: TMP, ENABLE_VILLAGES: '0', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', LATENCY_MS: '0', FISH_TICK_MS: '999000' });
  for (const k of ['T2464_FISH_MIX', 'T2152_FISH_SAME_RULE', 'T609_BIG_WINDOW', 'T1065_TOOL_GATE']) delete process.env[k];
  if (arm === 'off') { process.env.T2464_FISH_MIX = '0'; process.env.T609_BIG_WINDOW = '0'; }   // 켬 = 아무것도 안 줌(기본)
  if (BAITS[arm]) {
    const [a, b] = BAITS[arm], Module = require('module'), _c = Module.prototype._compile;
    Module.prototype._compile = function (content, filename) {
      if (filename === ZFILE) { if (LB.count(content, a) !== 1) { process.stdout.write('@@' + J({ err: 'bait ' + a.slice(0, 40) }) + '\n'); process.exit(3); } content = content.split(a).join(b); }
      return _c.call(this, content, filename);
    };
  }
  const _l = console.log; console.log = () => {}; console.warn = () => {}; console.error = () => {};
  const H = require(ZFILE).__testBind(); console.log = _l;
  const F = H.Fishing, _now = Date.now; let T = 1.8e12; const out = { win: F.T609_BIG_WINDOW };
  try {
    Date.now = () => T;
    const E = require(path.join(ROOT, 'sim/economy-sim')), DAY = E.JOBS.fisher.base * 1.47 * 1.3; out.day = DAY; out.min = F.CFG.WAIT_MIN_MS;
    H.SimVillages.waterVillageAt = (x, y, far) => (far ? { name: '시험마을', econ: { land: { water: 1.47 }, _toolQ: 1.3 } } : null);   // 150칸 밖 물(노동권 마을 없음)
    const mk = (id, at) => { const msgs = [];
      return { pid: id, playerId: id, name: 't', msgs, ws: { readyState: 1, send: (s) => msgs.push(JSON.parse(s)) }, x: at.x, y: at.y, floor: 0, hp: 100, maxHp: 100, hunger: 100, thirst: 100, inventory: {}, toolItems: [], equipment: [], equipSlots: {}, craftSkill: {}, oreLedger: {}, oreCarry: {}, lots: {}, isDown: false, persistent: false }; };
    let at = null;
    for (let y = 0; y < H.ZONE.zoneHeight && !at; y += 389) for (let x = 0; x < H.ZONE.zoneWidth && !at; x += 389) {
      if (!H.isWaterTileLocal(x, y)) continue; const p = mk('scan', { x, y }), g = H._castTargetFor(p); if (g && H._t593Pool(g.sp, null, g.x, g.y).length) at = { x, y };
    }
    out.at = !!at;
    const rod = (p) => { for (const [k, v] of Object.entries(H.RECIPES.crude_rod.cost)) p.inventory[k] = v; H.doCraft(p, 'crude_rod'); const i = p.toolItems.find((t) => t.type === 'crude_rod'); if (i) { i.id = 'rod'; H.doEquip(p, i.id); } p.msgs.length = 0; };
    // 같은 사람 · 같은 칸 · 같은 던짐 차례(n) = 같은 물고기. 찬 몫만 바꿔 던진다
    const cast = (n, s) => { F.fishCells.clear(); const p = mk('t2464-a', at); rod(p); p._castN = n; if (s != null) p.fishMix = { s, at: T }; H.tryFishCast(p); const f = p._fish; return { p, f, wait: f && f.biteAt - T, note: (p.msgs.filter((m) => m.type === 'notice').pop() || {}).text }; };
    const play = (p, hit) => { const f = p._fish; H.players.set(p.ws, p); T = f.biteAt + 10; if (hit) { H.tryFishCast(p); if (p._fish && p._fish.state === 'fight') { T = p._fish.landAt; H._fishPoll(T); } } else { T = f.biteAt + f.windowMs + F.CFG.WIN_LAT_MS + 1; H._fishPoll(T); } H.players.delete(p.ws); };
    out.lines = []; for (let n = 0; n < 40; n++) out.lines.push({ sp: cast(n).f.species, w: [null, 0, 0.1, 0.25, 0.5, 0.75, 1, 3].map((s) => cast(n, s).wait) });
    out.notes = [null, 0.03, 0.42, 1.2].map((s) => cast(0, s).note);
    { const seen = (c) => J([c.p.msgs, c.wait, Object.keys(c.f)]), a = cast(3), b = cast(3, 0.6); out.same = { cast: seen(a) === seen(b), body: J(H.serializeBody(a.p)) === J(H.serializeBody(b.p)), keys: Object.keys(a.f), parse: H.parseBody({ fishMix: { s: 0.5, at: T } }).fishMix || null }; }
    { const c = cast(0), K = require(path.join(ROOT, 'server/kcal')); play(c.p, true); const m = c.p.msgs.find((x) => x.type === 'fish_catch'), f = c.f; out.got = { m: !!m, fill: c.p.fishMix || null, want: m ? K.econUnitsOf(f.species, 1, f.kg) / DAY : null, now: T, kg: f.kg };
      const w = cast(0); play(w.p, false); out.miss = { missed: H._fishStats(w.p).missed, fill: w.p.fishMix || null };
      out.dr = [0, 0.5, 2].map((d) => { F.fishCells.clear(); const p = mk('t2464-a', at); rod(p); p._castN = 1; p.fishMix = { s: 0.9, at: T - d * F.DAY_MS }; H.tryFishCast(p); return p._fish.biteAt - T; });   // 몫을 적은 때를 뒤로 민다(시계를 밀면 게임일이 바뀌어 다른 물고기다)
      out.dr0 = [0.9, 0.4, 0].map((s) => cast(1, s).wait); }
    // ⑧ 1초마다 틱 — 무는 때까지 온 말(던진 뒤 초 · 글)
    { const slow = (n, s, press) => { const c = cast(n, s), t0 = T, says = []; H.players.set(c.p.ws, c.p); const end = c.f.biteAt; let k = c.p.msgs.length;
        for (T = t0; T < end && c.p._fish; T += 1000) { H._fishPoll(T); for (; k < c.p.msgs.length; k++) if (c.p.msgs[k].type === 'notice') says.push([(T - t0) / 1000, c.p.msgs[k].text]);
          if (press != null && T - t0 >= press * 1000) { H.tryFishCast(c.p); break; } }
        const r = { wait: c.wait / 1000, sp: c.f.species, says, missed: H._fishStats(c.p).missed, line: !!c.p._fish, last: (c.p.msgs.filter((m) => m.type === 'notice').pop() || {}).text }; H.players.delete(c.p.ws); T = t0; return r; };
      out.slow = []; for (let n = 0; n < 40; n++) out.slow.push(slow(n, 1)); out.slow0 = []; for (let n = 0; n < 40; n++) out.slow0.push(slow(n, null).says.length);
      const n = out.slow.reduce((b, r, i) => (r.wait > out.slow[b].wait ? i : b), 0); out.reel = [slow(n, 1, 30), slow(n, 1, 70)]; }
    { const p = mk('b', at); p.fishMix = { s: 0.37, at: T - 5 }; const B = H.parseBody(JSON.parse(J(H.serializeBody(p))), { vitals: true }), q = {}; H._bodyInto(q, B, null); out.trip = { fill: q.fishMix || null, want: p.fishMix };
      out.none = { ser: 'fishMix' in H.serializeBody(mk('c', at)), old: H.parseBody({ axe: 3, fishMix: { s: 0.2, at: 5, d: 9 } }).toolItems.map((t) => t.type) }; }
  } catch (e) { out.err = String(e && e.stack || e).slice(0, 700); }
  Date.now = _now; clean(); process.stdout.write('@@' + J(out) + '\n'); process.exit(0);
}
if (process.argv[2] === '--child') { child(process.argv[3]); return; }

let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const procs = [], tmp = [];
process.on('exit', () => { for (const p of procs) { try { p.kill('SIGKILL'); } catch (e) {} } for (const f of tmp) { try { fs.unlinkSync(f); } catch (e) {} } });
const run = (arm) => new Promise((res) => { const p = spawn(process.execPath, [__filename, '--child', arm], { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'] }); procs.push(p); let o = '', e = ''; p.stdout.on('data', (b) => { o += b; }); p.stderr.on('data', (b) => { e = (e + b).slice(-300); });
  p.on('exit', (rc) => { const l = o.split('\n').filter((x) => x.startsWith('@@')).pop(); try { res(JSON.parse(l.slice(2))); } catch (x) { res({ err: `rc=${rc} ${e}` }); } }); });
const near = (a, b, t) => Math.abs(a - b) <= t;
const fills = (R) => !!(R.got && R.got.m && R.got.fill && R.got.fill.at === R.got.now && near(R.got.fill.s, R.got.want, 1e-5));
const drains = (R) => !!R.dr && R.dr.every((w, i) => near(w, R.dr0[i], 1)) && R.dr[0] > R.dr[1] && R.dr[1] > R.dr[2];
const SAYAT = (w) => { const o = []; for (let t = 60; t < w; t += 180) o.push(t); return o; };
const says = (R) => !!R.slow && R.slow.every((r) => J(r.says.map((x) => x[0])) === J(SAYAT(r.wait))) && new Set(R.slow.flatMap((r) => r.says.map((x) => x[1]))).size === 1;
const trips = (R) => !!R.trip && J(R.trip.fill) === J(R.trip.want);

// ── ⑦ 진짜 존 ──
async function real() {
  const WS = require(path.join(ROOT, 'node_modules', 'ws')), FB = require('./fixture-boot'), out = {};
  const until = async (f, ms = 20000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await f()) return true; await sleep(20); } return false; };
  const V = LB.swap(fs.readFileSync(ZFILE, 'utf8'), 'SimVillages.waterVillageAt(tgt.x, tgt.y, far) : null;', "SimVillages.waterVillageAt(tgt.x, tgt.y, far) || { name: '시험마을', econ: { land: { water: 1.47 }, _toolQ: 1.3 } } : null;");
  const zf = `_fix_t2464_${process.pid}.js`; if (V.n !== 1) return { why: '물 마을 심을 자리 ' + V.n }; fs.writeFileSync(path.join(ROOT, 'server', zf), V.src); tmp.push(path.join(ROOT, 'server', zf));
  const cP = require('./lib-port').ports(2, 36440), zP = cP + 1, cdb = `/tmp/t2464-c-${process.pid}.db`, zdb = `/tmp/t2464-z-${process.pid}.db`; tmp.push(...[cdb, zdb].flatMap((f) => [f, f + '-wal', f + '-shm']));
  const boot = (file, env) => { const p = spawn(process.execPath, [path.join(ROOT, 'server', file)], { cwd: ROOT, env: Object.assign({}, process.env, env), stdio: ['ignore', 'pipe', 'pipe'] }); p._out = ''; p._err = ''; p.stdout.on('data', (b) => { p._out = (p._out + b).slice(-200000); }); p.stderr.on('data', (b) => { p._err = (p._err + b).slice(-3000); }); procs.push(p); return p; };
  const c = boot('central.js', { PORT: String(cP), DB_PATH: cdb, PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' }), cu = FB.waitUp(c, /central server up on/, { name: 'central' });
  const zone = async () => { const z = boot(zf, { PORT: String(zP), ZONE_ID: 'hanbando', DB_PATH: zdb, CENTRAL_HOST: 'localhost', CENTRAL_PORT: String(cP), CENTRAL_URL: `http://localhost:${cP}`, ENABLE_VILLAGES: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', ENABLE_WILDLIFE: '0', E2E_GIVE: '1', FISH_WAIT_MIN_MS: '1500', FISH_WAIT_MAX_MS: '1500', FISH_WIN_BASE_MS: '4000', FISH_WIN_MIN_MS: '4000' });
    const u = await FB.waitUp(z, /zone server up on/, { name: 'zone', capMs: 300000 }); if (!u.ok) throw new Error('존 기동 ' + z._err.slice(-200)); return z; };
  const open = (token) => { const s = { ws: new WS(`ws://localhost:${zP}` + (token ? `?guest_token=${encodeURIComponent(token)}` : '')), inv: {}, st: null, notes: [], catches: 0 };
    s.ws.on('message', (d) => { let m; try { m = JSON.parse(d); } catch (e) { return; } if (m.type === 'welcome') { s.token = m.guestToken || token; s.name = m.name; } else if (m.type === 'fish_state') s.st = m; else if (m.type === 'fish_catch') s.catches++; else if (m.type === 'inventory') s.inv = m.inventory || {}; else if (m.type === 'notice') s.notes.push(String(m.text)); else if (m.type === 'kicked') s.kicked = true; });
    s.ws.on('error', () => {}); s.send = (o) => { try { s.ws.send(J(o)); } catch (e) {} }; return s; };
  const bod = async (s) => { try { const r = await (await fetch(`http://localhost:${zP}/bodydbg?name=${encodeURIComponent(s.name)}`, { signal: AbortSignal.timeout(5000) })).json(); return r.bodies[s.name] || null; } catch (e) { return null; } };
  const fill = async (s) => { let b = null; await until(async () => (b = await bod(s)), 8000); return b ? b.fishMix || null : 'no-body'; };
  if (!(await cu).ok) return { why: 'central' }; let z = await zone();
  const A = open(null); await until(() => A.name); A.send({ type: '__e2e_give', items: { twig: 4, fiber: 8, stick: 4 } }); await until(() => A.inv.twig >= 4); A.send({ type: 'craft', recipe: 'crude_rod' }); A.send({ type: 'equip', tool: 'crude_rod' }); await until(async () => ((await bod(A)) || {}).toolItems?.length, 8000);
  const { ZONES } = require(path.join(ROOT, 'server/zone-config')), TT = require(path.join(ROOT, 'server/terrain')), Fi = require(path.join(ROOT, 'server/fishing')); if (TT.setZonesMeta) TT.setZonesMeta(ZONES);
  const spots = []; for (let y = 3000; y < ZONES.hanbando.zoneHeight && spots.length < 12; y += 977) for (let x = 3000; x < ZONES.hanbando.zoneWidth && spots.length < 12; x += 197) { if (!TT.isWaterCellLocal('hanbando', x, y)) continue; const sp = Fi.spotAt(TT, 'hanbando', x, y); if (!sp.water || sp.kind === 'lake') continue;
    for (const [a, b] of [[64, 0], [-64, 0], [0, 64], [0, -64]]) if (!TT.isWaterCellLocal('hanbando', x + a, y + b) && !TT.isRockCellLocal('hanbando', x + a, y + b)) { spots.push([x + a, y + b]); break; } }
  for (const [x, y] of spots) { A.send({ type: 'teleport_debug', x, y }); const n = A.notes.length; A.send({ type: 'fish_cast', seen: 1 }); await until(() => A.st || A.notes.slice(n).some((t) => /닿지 않습니다|무는 고기가 없습니다|있어야/.test(t)), 5000); if (A.st) break; }
  await until(() => A.st && A.st.state === 'bite', 8000); A.send({ type: 'fish_cast', seen: 1 }); await until(() => A.catches, 5000);
  out.f0 = await fill(A);
  const B = open(A.token); await until(() => B.name && A.kicked); out.f1 = await fill(B); out.kicked = !!A.kicked;
  B.ws.close(); await until(async () => !(await bod(B)), 15000); const C = open(A.token); await until(() => C.name); out.f2 = await fill(C);
  C.ws.close(); await until(async () => !(await bod(C)), 15000); z.kill('SIGKILL'); await until(() => z.exitCode !== null || z.signalCode, 5000); z = await zone(); const D = open(A.token); await until(() => D.name); out.f3 = await fill(D); out.same = D.name === A.name;
  D.ws.close(); return out;
}

(async () => {
  console.log('\n=== T2464 많이 낚을수록 뜸하게 ===');
  const SRC = fs.readFileSync(ZFILE, 'utf8'), VSRC = fs.readFileSync(path.join(ROOT, 'server', 'villages.js'), 'utf8');
  const [A, O, B1, B2, B3, B4, R] = await Promise.all([run('on'), run('off'), run('b1'), run('b2'), run('b3'), run('b4'), real().catch((e) => ({ why: String(e.message) }))]);
  ok(!A.err && A.at && !O.err && O.at, '[전제] 존 아이가 켬 · 끔 둘 다 섰고 던져지는 물을 찾았다', A.err || O.err || '');
  const ex = (SRC.match(/^const T2464_FISH_MIX = (.*);$/m) || [])[1], on = (v) => !!new Function('process', 'return ' + ex)({ env: v === undefined ? {} : { T2464_FISH_MIX: v } });
  ok(!!ex && !on('0') && [undefined, '', '1'].every(on) && A.win === 'a' && O.win === null, "★① 손잡이 = '0' 만 끔 · 아무것도 안 주면 큰 물고기 창 a 와 함께 켬", `${ex} · 창 ${A.win}`);
  ok(O.same && O.same.cast && O.same.body && !O.same.parse && !O.same.keys.includes('mixDay') && O.lines.every((l) => l.w.every((w) => w === l.w[0])), '★★① 끔 — 찬 몫이 실려 있어도 기다림 · 쪽지 · 줄 칸 · 저장 글자가 없던 사람과 같다', J(O.same));
  ok(O.got && O.got.m && O.got.fill === null && O.trip && O.trip.fill === null && O.notes && O.notes.every((n) => n === '낚싯줄을 던졌습니다. 찌가 흔들리면 Shift+F를 누르십시오.'), '★★① 끔 — 낚아도 칸이 안 생기고 쪽지는 종전 글자', O.notes && O.notes[3]);
  const L = A.lines || [];
  ok(L.length === 40 && L.every((l, i) => l.w[0] === O.lines[i].w[0] && l.w[1] === l.w[0]), '★★② 안 낚은 사람의 기다림 = 끔(던짐 마흔)', L.length ? `첫 던짐 ${L[0].w[0]} ms` : '');
  ok(L.length && L.every((l) => [0.1, 0.25, 0.5, 0.75].every((s, i) => near(l.w[2 + i], l.w[0] + (l.w[6] - l.w[0]) * s, 1.5)) && l1(l)), '★★② 찬 몫에 곧게 는다 · 하루치를 넘기면 거기서 그친다 · 줄어드는 던짐 0', L.length ? `평균 ${[0, 4, 6].map((k) => (L.reduce((a, l) => a + l.w[k], 0) / L.length / 1000).toFixed(1)).join(' → ')}초(찬 몫 0 · 절반 · 하루치)` : '');
  ok(L.some((l) => l.w[6] > l.w[0] * 3), '② [전제] 어부 빠르기가 지금보다 세 배 넘게 뜸한 던짐이 있다');
  ok(fills(A), '★★③ 낚으면 그 물고기 단위 ÷ 어부 하루 몫만큼 찬다', J(A.got));
  ok(A.miss && A.miss.missed === 1 && A.miss.fill === null, '★③ 놓치면 안 찬다', J(A.miss));
  ok(drains(A), '★★③ 하루에 한 몫씩 빈다(0.9 → 반나절 뒤 0.4 → 이틀 뒤 0)', J([A.dr, A.dr0]));
  const wf = (/^function waterVillageAt\([\s\S]*?^}/m.exec(VSRC) || [''])[0], mkv = (n, cx, w) => ({ name: n, ccx: cx, ccy: 0, econ: { land: { water: w } } });
  const W = new Function('state', 'SZ', 'require', wf + '\nreturn waterVillageAt;')({ villages: [mkv('가', 100, 1.4), mkv('나', 900, 1.4), mkv('마른', 500, 0)] }, 32, (p) => require(path.join(ROOT, 'server', p))), nm = (v) => v && v.name;
  ok(nm(W(480 * 32, 0, true)) === '가' && nm(W(620 * 32, 0, true)) === '나' && W(480 * 32, 0) && nm(W(480 * 32, 0)) === '마른' && W(300 * 32, 0) === null && nm(W(120 * 32, 0)) === '가', '★★④ 먼 물 = 물 있는 가장 가까운 마을 · `far` 를 안 주면 종전(150칸 · 밖이면 없음)', J([nm(W(480 * 32, 0, true)), nm(W(620 * 32, 0, true)), nm(W(300 * 32, 0))]));
  const N = A.notes || [];
  ok(N[0] === O.notes[0] && N[1] === O.notes[0] && /하루치의 4할쯤/.test(N[2]) && /하루치를 다 낚아/.test(N[3]), '★⑤ 던질 때 까닭을 말한다(1할 밑이면 종전 글)', N[2]);
  ok(trips(A) && A.none && !A.none.ser && J(A.none.old) === J(['axe']), '★★⑥ 몸 저장 → 복원 → 얹기 왕복에 찬 몫이 그대로 · 없으면 칸도 없다 · 도구로 안 읽힌다', J([A.trip, A.none]));
  ok(!R.why && R.f0 && R.f0.s > 0 && R.f0.at > 0, '[전제 ⑦] 진짜 존에서 한 마리 낚아 몫이 찼다', R.why || J(R.f0));
  ok(R.kicked && R.f0 && J(R.f1) === J(R.f0), '★★⑦ 옛 소켓을 연 채 다시 붙어도 그대로', J(R.f1));
  ok(R.f0 && J(R.f2) === J(R.f0), '★★⑦ 끊고 다시 붙어도 그대로', J(R.f2));
  ok(R.f0 && R.same && J(R.f3) === J(R.f0), '★★⑦ 존을 죽였다 다시 켜고 붙어도 그대로', J(R.f3));
  const SL = A.slow || [], long = SL.filter((r) => r.says.length);
  ok(new Set(long.map((r) => r.sp)).size >= 2 && long.some((r) => r.says.length >= 2) && SL.some((r) => !r.says.length), '⑧ [전제] 1분 넘는 줄이 두 종 넘게 있고 · 두 번 넘게 말한 줄도 · 1분 안에 문 줄도 있다', J(long.map((r) => [r.sp, Math.round(r.wait), r.says.length])));
  ok(says(A) && long[0] && !/\d|잉어|큰|곧|초|분/.test(long[0].says[0][1]), '★★⑧ 말은 던진 지 60초 · 그 뒤 180초마다 · 글 하나(어느 물고기든 같다 · 종 · 크기 · 남은 시간 없음)', long[0] && long[0].says[0][1]);
  ok(A.slow0 && A.slow0.every((n) => n === 0) && O.slow && O.slow.every((r) => !r.says.length), '★⑧ 안 낚은 사람 · 끔 = 말 없음');
  const [r30, r70] = A.reel || [{}, {}];
  ok(r30.missed === 1 && /너무 일찍/.test(r30.last) && r70.missed === 0 && !r70.line && r70.last === '낚싯줄을 거두었습니다.', '★⑧ 말하기 전의 누름 = 종전(너무 일찍 · 놓침 1) · 말한 뒤의 누름 = 거두기(놓침 0)', J([r30.last, r70.last]));
  ok(!B1.err && B1.got && B1.got.m && !fills(B1) && drains(B1), '미끼 ㉠ 낚아도 안 참 → ③ 빨강 · 바꾼 자리 1(`server/zone` _fishLand)', B1.err || J(B1.got && B1.got.fill));
  ok(!B2.err && fills(B2) && !drains(B2), '미끼 ㉡ 비지 않음 → ③ 빨강 · 바꾼 자리 1(`server/zone` _t2464Fill)', B2.err || J(B2.dr));
  ok(!B3.err && fills(B3) && !trips(B3), '미끼 ㉢ 저장이 칸을 안 실음 → ⑥ 빨강 · 바꾼 자리 1(`server/zone` serializeBody)', B3.err || J(B3.trip && B3.trip.fill));
  ok(!B4.err && fills(B4) && B4.slow && !says(B4), '미끼 ㉣ 말하는 때를 무는 때에서 셈 → ⑧ 빨강 · 바꾼 자리 1(`server/zone` _t2470SlowSay)', B4.err || J((B4.slow || []).filter((r) => r.says.length).slice(0, 2).map((r) => r.says.map((x) => Math.round(x[0])))));
  console.log(`\n=== T2464 많이 낚을수록 뜸하게: ${pass} 통과 / ${fail} 실패 ===`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error('예외:', e); process.exit(1); });
function l1(l) { return l.w[7] === l.w[6] && l.w.every((w) => w >= l.w[0]); }
