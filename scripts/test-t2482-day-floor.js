#!/usr/bin/env node
// @regress
// @bait 4
// === scripts/test-t2482-day-floor.js — 어부 몫이 작은 물에서도 제 끼니는 낚는다 · 뜸해지면 칸이 까닭과 다른 먹을 것을 말한다 (T2482) ===
// ★왜 [보고/T2476 4절 ㉰] 물이 거의 없는 마을 곁의 물은 하루 몫이 붕어 두 마리라, 겨울 광산4 손님이 9분 동안 한 번도 안 물렸다. 칸은 내내 "낚싯줄을 던지십시오"였다.
// 서버(제품 존 하나를 아이로 · 물 마을만 심음):
//   ① 손잡이 = '0' 만 끔  ② 하루 몫 = 어부 몫과 한 사람 하루 먹을 열량 가운데 큰 것 · 물이 넉넉하면 끔과 같은 기다림 · 물 부존을 조금 바꾸면 조금만 바뀐다
//   ③ 마른 물에서 붕어를 이어 낚아 9할이 되는 마리 수(끔 2 → 켬 하루치) · 다 찬 뒤의 기다림도 하루 몫만큼 짧다  ④ 어부 식 손잡이(T2152)만 켠 길은 안 바뀐다
// 화면(`70-lobby.js` 글자 그대로 · 진짜 지형 · `lib-t2457.js`):
//   ⑤ 서버가 실제로 보낸 던지기 글을 읽어 9할부터 서고 5할 밑에서 내린다(하루에 하나씩 빠짐)
//   ⑥ 뜸하면: 끼니를 잇던 중이라도 걸어서 닿는 먹을 것 · 가방의 물고기부터 굽기 · 가방의 것으로 채울 부탁 · (제 먹을 것 칸) 보이는 덤불 — 까닭과 함께  ⑦ 다른 것이 없으면 글자까지 종전 · 던지기 부탁 칸은 안 건드림
// 미끼: ㉠ 바닥을 나눗수에만 → ③ · ㉡ 바닥을 어부 식에도 → ④ · ㉢ 화면이 글을 안 읽음 → ⑤ · ㉣ 끼니를 잇는 동안 먹을 것 답을 안 들음 → ⑥
'use strict';
if (require.main === module) require('./lib-port').noCentral();
const path = require('path'), fs = require('fs'), { spawn } = require('child_process'), LB = require('./lib-bait'), ROOT = path.join(__dirname, '..'), ZFILE = path.join(ROOT, 'server', 'zone.js'), J = JSON.stringify;
const BAITS = { b1: ['const unitsDay = full * Math.max(0.05', 'const unitsDay = E.JOBS.fisher.base * (+ev.land.water || 0) * toolQ * Math.max(0.05'], b2: ['if (far && T2482_DAY_FLOOR && full > 0)', 'if (T2482_DAY_FLOOR && full > 0)'] };
const WS = []; for (let w = 0.08; w < 1.48; w += 0.05) WS.push(+w.toFixed(2));

function child(arm) {
  const TMP = path.join(require('./lib-tmp').dir('t2482'), `w-${arm}-${process.pid}.db`);
  Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require('./lib-port').port(39366)), DB_PATH: TMP, ENABLE_VILLAGES: '0', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', LATENCY_MS: '0', FISH_TICK_MS: '999000' });
  for (const k of ['T2482_DAY_FLOOR', 'T2464_FISH_MIX', 'T2152_FISH_SAME_RULE', 'T609_BIG_WINDOW', 'T1065_TOOL_GATE']) delete process.env[k];
  if (/off/.test(arm)) process.env.T2482_DAY_FLOOR = '0';
  if (/^same|b2/.test(arm)) { process.env.T2152_FISH_SAME_RULE = '1'; process.env.T2464_FISH_MIX = '0'; }
  if (BAITS[arm]) { const [a, b] = BAITS[arm], Module = require('module'), _c = Module.prototype._compile;
    Module.prototype._compile = function (c, f) { if (f === ZFILE) { if (LB.count(c, a) !== 1) { process.stdout.write('@@' + J({ err: '미끼 자리 ' + LB.count(c, a) }) + '\n'); process.exit(3); } c = c.split(a).join(b); } return _c.call(this, c, f); }; }
  const _l = console.log; console.log = console.warn = console.error = () => {};
  const H = require(ZFILE).__testBind(); console.log = _l; const F = H.Fishing, _now = Date.now, out = {}; let T = 1.8e12, water = 0.08;
  try {
    Date.now = () => T; H.SimVillages.waterVillageAt = () => ({ name: '시험마을', econ: { land: { water }, _toolQ: 1.3 } });
    const mk = (at) => { const msgs = []; return { pid: 'a', playerId: 'a', name: 't', msgs, ws: { readyState: 1, send: (s) => msgs.push(JSON.parse(s)) }, x: at.x, y: at.y, floor: 0, hp: 100, maxHp: 100, hunger: 100, thirst: 100, inventory: {}, toolItems: [], equipment: [], equipSlots: {}, craftSkill: {}, oreLedger: {}, oreCarry: {}, lots: {}, isDown: false, persistent: false }; };
    let at = null; for (let y = 0; y < H.ZONE.zoneHeight && !at; y += 389) for (let x = 0; x < H.ZONE.zoneWidth && !at; x += 389) { if (!H.isWaterTileLocal(x, y)) continue; const g = H._castTargetFor(mk({ x, y })); if (g && H._t593Pool(g.sp, null, g.x, g.y).some((s) => s.id === 'crucian')) at = { x, y }; }
    out.at = !!at;
    const rod = (p) => { for (const [k, v] of Object.entries(H.RECIPES.crude_rod.cost)) p.inventory[k] = v; p.toolItems = []; H.doCraft(p, 'crude_rod'); H.doEquip(p, p.toolItems[0].id); };
    const cast = (n, s, w) => { water = w; F.fishCells.clear(); const p = mk(at); rod(p); p.msgs.length = 0; p._castN = n; if (s != null) p.fishMix = { s, at: T }; H.tryFishCast(p); return { p, f: p._fish, wait: p._fish.biteAt - T, note: (p.msgs.filter((m) => m.type === 'notice').pop() || {}).text }; };
    let cn = 0; while (cn < 400 && cast(cn, null, 1.47).f.species !== 'crucian') cn++; out.cn = cn;
    out.day = WS.map((w) => cast(cn, null, w).f.mixDay); out.full = WS.map((w) => cast(cn, 1, w).wait);
    out.rich = []; for (let n = 0; n < 30; n++) out.rich.push([null, 0.4, 1].map((s) => cast(n, s, 1.47).wait));
    out.dry = []; for (let n = 0; n < 30; n++) out.dry.push(cast(n, 1, 0.08).wait);
    out.notes = [null, 0.42, 0.72, 0.9, 1.2].map((s) => cast(cn, s, 1.47).note);
    { water = 0.08; let p = null, k = 0, fm = null; for (; k < 40; k++) { p = cast(cn, null, 0.08).p; if (fm) p.fishMix = fm; const f = p._fish; H.players.set(p.ws, p); T = f.biteAt + 10; H.tryFishCast(p); if (p._fish && p._fish.state === 'fight') { T = p._fish.landAt; H._fishPoll(T); } H.players.delete(p.ws); T = 1.8e12; fm = p.fishMix && { s: p.fishMix.s, at: T }; if (!fm) break; if (fm.s >= 0.9) { k++; break; } } out.n9 = [k, fm && fm.s, f1(p)]; }
    function f1(p) { return Object.entries(p.inventory).map((e) => e.join(' ')).join(); }
  } catch (e) { out.err = String(e && e.stack || e).slice(0, 600); }
  Date.now = _now; for (const s of ['', '-wal', '-shm']) try { fs.unlinkSync(TMP + s); } catch (e) {} process.stdout.write('@@' + J(out) + '\n'); process.exit(0);
}
if (process.argv[2] === '--child') { child(process.argv[3]); return; }

let pass = 0, fail = 0; const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const run = (arm) => new Promise((r) => { const p = spawn(process.execPath, [__filename, '--child', arm], { stdio: ['ignore', 'pipe', 'ignore'] }); let o = ''; p.stdout.on('data', (d) => { o += d; }); p.on('exit', (c) => { const l = o.split('\n').find((s) => s.startsWith('@@')); r(l ? JSON.parse(l.slice(2)) : { err: '아이 종료 ' + c }); }); });
const sum = (a) => a.reduce((x, y) => x + y, 0), near = (a, b) => Math.abs(a - b) < 1e-6;
(async () => {
  console.log('\n=== T2482 하루 몫의 바닥 · 뜸해진 까닭 ===');
  const [A, O, S1, S0, B1, B2] = await Promise.all(['on', 'off', 'same', 'same-off', 'b1', 'b2'].map(run)), SRC = fs.readFileSync(ZFILE, 'utf8');
  ok(!A.err && A.at && !O.err && O.day && O.day[0] > 0 && O.cn < 400, '[전제] 존 아이가 섰고 붕어가 무는 던짐을 찾았다', A.err || O.err || '');
  const ex = (SRC.match(/^const T2482_DAY_FLOOR = (.*);$/m) || [])[1], on = (v) => !!new Function('process', 'return ' + ex)({ env: v === undefined ? {} : { T2482_DAY_FLOOR: v } }); ok(!!ex && !on('0') && [undefined, '', '1'].every(on), "① 손잡이 = '0' 만 끔", ex);
  const Dy = A.day || [], Df = O.day || [];
  ok(Dy.length === WS.length && Dy.every((d, i) => near(d, Math.max(1, Df[i]))) && Df[0] < 0.2 && Df[Df.length - 1] > 2, '② 하루 몫 = 어부 몫과 하루치(1) 가운데 큰 것', `부존 0.08: ${(+Df[0]).toFixed(3)} → ${(+Dy[0]).toFixed(3)} · 1.43: ${(+Df[Df.length - 1]).toFixed(2)} → ${(+Dy[Dy.length - 1]).toFixed(2)}`);
  ok(J(A.rich) === J(O.rich) && A.rich.length === 30, '② 물이 넉넉한 마을의 기다림은 끔과 똑같다(던짐 서른 × 찬 몫 셋)');
  ok(Dy.length && Dy.every((d, i) => !i || (d >= Dy[i - 1] && d - Dy[i - 1] < 0.1)) && A.full.every((w, i) => !i || (w <= A.full[i - 1] && A.full[i - 1] - w < A.full[0] * 0.1)), '② 부존을 조금(0.05) 늘리면 몫 · 기다림이 조금만 · 한쪽으로만 바뀐다');
  const n9 = (R) => (R.n9 || [])[0], short = (R) => !!R.dry && sum(R.dry) < sum(O.dry) / 6;
  ok(n9(O) === 2 && n9(A) >= 14, '③ 마른 물에서 붕어를 이어 낚아 9할이 되는 마리 수', `${n9(O)} → ${n9(A)}(하루치 ÷ 붕어 하나)`);
  ok(short(A), '③ 다 찬 뒤의 기다림도 하루 몫만큼 짧다', `평균 ${(sum(O.dry) / 30000).toFixed(0)} → ${(sum(A.dry) / 30000).toFixed(0)}초`);
  const same = (R) => J([R.dry, R.full]) === J([S0.dry, S0.full]); ok(!S1.err && !S0.err && S0.dry.length === 30 && sum(S0.dry) > 0 && same(S1), '④ 어부 식 손잡이(T2152)만 켠 길은 안 바뀐다', S1.err || S0.err || '');
  ok(!B1.err && n9(B1) >= 14 && !short(B1), '미끼 ㉠ 바닥을 나눗수에만 → ③ 빨강 · 바꾼 자리 1', B1.err || `평균 ${(sum(B1.dry) / 30000).toFixed(0)}초`);
  ok(!B2.err && !same(B2), '미끼 ㉡ 바닥을 어부 식에도 → ④ 빨강 · 바꾼 자리 1', B2.err || '');

  // ── 화면 ──
  const L = require('./lib-t2457.js'), W = L.server('t2482c'), CS = fs.readFileSync(path.join(ROOT, 'public/client/70-lobby.js'), 'utf8'), VIL = JSON.parse(fs.readFileSync(path.join(ROOT, '계측/T2403_2026-12-26/villages.json'), 'utf8')), V = VIL.find((v) => v.name === '광산4'), DAYMS = 1440000, SAY = /요사이 많이 낚아 물고기가 뜸해졌습니다/;
  const b3 = LB.swap(CS, '  onbThinNote(text);\n', ''), b4 = LB.swap(CS, 'const A = I.fishThin ? I.reach(ONB_REACH_FOOD, ...a) : null;', 'const A = null;');
  const mkc = (src) => { const c = L.client(W, src); c.X.worldClock = { dayLengthMs: DAYMS }; return c; }, N = mkc(CS), NB3 = mkc(b3.src), NB4 = mkc(b4.src); W.season('winter'); const at = L.nearBank(W, V.cx, V.cy, 160), T0 = W.T, notes = A.notes || [];
  const hear = (c, t) => { c.X.__t = t; c.run('onbFishNote(__t)'); }, thin = (c) => c.run('typeof onbFishThin === "function" ? onbFishThin() : null'), fresh = (c, t) => { c.reset(); W.T = T0; hear(c, notes[0]); if (t) hear(c, t); };
  const reads = (c) => { fresh(c, notes[1]); const a = thin(c); fresh(c, notes[3]); const b = thin(c); fresh(c, notes[4]); return a === false && b === true && thin(c) === true; };
  ok(notes.length === 5 && /4할/.test(notes[1]) && /9할/.test(notes[3]) && /다 낚아/.test(notes[4]) && reads(N), '⑤ 서버가 보낸 던지기 글로 안다 — 4할 아님 · 9할 · 다 낚음', notes[3]);
  fresh(N, notes[2]); const t7 = thin(N); fresh(N, notes[4]); W.T = T0 + 0.45 * DAYMS; const a45 = thin(N); hear(N, notes[2]); const k7 = thin(N); hear(N, notes[1]); const k4 = thin(N); fresh(N, notes[4]); W.T = T0 + 0.55 * DAYMS; const a55 = thin(N);
  ok(t7 === false && a45 === true && k7 === true && k4 === false && a55 === false, '⑤ 7할로는 안 서고 · 선 뒤에는 7할까지 빠져도 그대로 · 4할이거나 반나절이 지나면 내린다', J([t7, a45, k7, k4, a55]));
  const Q = (o) => Object.assign({ x: at.x, y: at.y, hunger: 44, season: 'winter', bag: {} }, o), I = (c, o) => ({ I: Object.assign({ fishThin: thin(c) }, o) });
  const meal = { mealGo: true, bodyNeed: { thirst: 0, hunger: 1, cold: 0 }, reach: (k) => (k === 'food' ? { ok: true, res: 'mushroom_patch', steps: 58, dir: '북쪽', x: at.x, y: at.y - 58 * 32 } : null) };
  const two = (c, q, o, t) => { fresh(c); const a = c.plan(q, I(c, o)); fresh(c, t || notes[4]); return [a, c.plan(q, I(c, o))]; }, txt = (p) => (p ? `${p.item} | ${p.text}` : '칸 없음');
  const mealOn = (c, t) => { fresh(c, t); c.plan(Q(), I(c, meal)); c.X.__I.mealGo = true; const p = c.run('onbMealOn(__I, (k) => ({ k }))'); return p && Object.assign({}, p, { text: p.guide.map((g) => (typeof g === 'string' ? g : `[${g.k}]`)).join('') }); };   // 부탁 · 이웃 길보다 끼니를 앞세우는 갈래(T2429) — 종전은 먼 먹을 것 답을 안 듣는다
  const m0 = mealOn(N), m1 = mealOn(N, notes[4]), told = (p) => !!p && p.reach === 'food' && SAY.test(p.text) && /58걸음/.test(p.text);
  ok(m0 && m0.selfFood === 'fish' && told(m1), '⑥ 끼니를 잇던 중 — 걸어서 닿는 먹을 것이 있으면 그것을 까닭과 함께', txt(m1));
  const far = { fire: { x: at.x + 30 * 32, y: at.y }, bag: { crucian: 1 } }, [p0, p1] = two(N, Q(far), {});
  ok(p0 && /더 낚아 한꺼번에/.test(p0.text) && p1 && p1.selfFood === 'cook' && SAY.test(p1.text) && !/더 낚/.test(p1.text), '⑥ 가방의 물고기 — 더 모으라던 것을 까닭과 함께 굽게', txt(p1));
  const bf = { boardFood: () => ({ item: 'wood', give: 'wood', n: 2, rew: 'food', rewN: 3, vid: 1 }) }, [b0, bx] = two(N, Q({ bag: { wood: 2 } }), bf);
  ok(b0 && b0.selfFood === 'fish' && bx && bx.item === '게시판 부탁 채우기' && SAY.test(bx.text), '⑥ 가방의 것으로 채울 부탁(삯이 먹을 것)', txt(bx));
  const bush = { toolCfg: { bare: { berry: ['berry_bush'] }, verbs: {}, via: {} }, foodFx: Object.assign({ berry: { hunger: 4 } }, N.FX), nearRes: () => ({ x: at.x + 320, y: at.y, type: 'berry_bush', d: 320 }) };
  { fresh(N); const h0 = N.plan(Q({ st: 0, hunger: 70 }), Object.assign({ home: true }, I(N, bush))); fresh(N, notes[4]); const h1 = N.plan(Q({ st: 0, hunger: 70 }), Object.assign({ home: true }, I(N, bush))); ok(h0 && h0.selfFood === 'fish' && h1 && h1.selfFood === 'forage' && SAY.test(h1.text), '⑥ 제 먹을 것 칸 — 보이는 덤불이 낚시보다 먼저', txt(h1)); }
  const [n0, n1] = two(N, Q(), {}); ok(n0 && n0.selfFood === 'fish' && n1 && txt(n0) === txt(n1), '⑦ 다른 것이 없으면 글자까지 종전', txt(n1));
  const [f0, f1] = two(N, Q({ bag: { crucian: 1 } }), { fishAsk: '물고기 하나를 구한다고 합니다. ' }); ok(f0 && txt(f0) === txt(f1), '⑦ 물고기 부탁을 받은 칸은 안 건드린다', txt(f1));
  const x0 = mealOn(N), x1 = mealOn(N, notes[1]); ok(x0 && x1 && txt(x0) === txt(x1), '⑦ 4할이면 종전', txt(x1));
  ok(b3.n === 1 && !reads(NB3), '미끼 ㉢ 화면이 글을 안 읽음 → ⑤ 빨강', `바꾼 자리 ${b3.n}`);
  { const q = mealOn(NB4, notes[4]); ok(b4.n === 1 && q && !told(q), '미끼 ㉣ 끼니를 잇는 동안 먹을 것 답을 안 들음 → ⑥ 빨강', `바꾼 자리 ${b4.n} · ${q && q.item}`); }
  console.log(`\n=== T2482 하루 몫의 바닥 · 뜸해진 까닭: ${pass} 통과 / ${fail} 실패 ===`); process.exit(fail ? 1 : 0);
})().catch((e) => { console.error('예외:', e); process.exit(1); });
