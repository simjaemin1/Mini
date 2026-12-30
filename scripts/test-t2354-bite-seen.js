#!/usr/bin/env node
// @regress
// @bait 4
// === scripts/test-t2354-bite-seen.js — 낚시: 채는 창은 찌가 화면에 보인 때부터 (T2354 · T2371 · 재민 판정 134 · 136 · `T2354_BITE_SEEN` · `T2354_BITE_SEEN_MAX_MS`) ====
// ★왜 [지시 T2354 · T2336 §4] 창이 문 때부터 서버 시계로만 닫혀, 그리기가 늦은 화면은 찌를 보고 채도 늘 놓쳤다. 화면이 "문 찌를 그렸다"를 한 번 알리면 거기서부터 잰다.
//   화면 말을 믿는 것이라 문 때 + 1.5초까지만 봐 준다. ★[T2371 · 판정 136] 보인 뒤에는 망 여유 150 ms 를 안 얹는다 · 끝은 종전(문 때 + 창 + 150)보다 이르지 않다 = max(종전 끝, 보인 때 + 창).
// 존 아이 · 가짜 소켓 사람 · 정본 함수(`tryFishCast` · `tryFishSeen` · `_fishPoll`)만 부른다 · 시계는 하네스가 쥔다(`Date.now` 고정 — 잠 0 · 틱 33 ms 흉내).
//   재는 것 = 알림이 문 뒤 s ms 에 닿았을 때 **낚이는 가장 늦은 누름**(문 때부터 ms · 붕어 0.3 kg · 메기 1.5 kg)
//   ① 느린 화면: 알림 700 ms → 붕어 · 메기 다 700 + 창 까지 낚음(종전은 창 + 150)
//   ② 속임: 알림을 2초 · 3초(+ 그 사이 아무 때)로 늦춰도 문 때 + 1.5초 + 창을 못 넘는다
//   ③ 빠른 화면: 알림이 문 뒤 150 ms 안이면 종전과 1 ms 도 안 다르고(짧아지지도 않고) · 그보다 늦으면 넘은 몫만 늘어난다
//   ④ 알림이 안 옴 · 알림을 모르는 화면 · 끔(`=0`) = 종전 · 기본(안 줌) = 켬 · 모르는 화면의 줄은 틱이 종전 그때 거둔다
//   ⑤ 한 번만 · 표지가 다르면 · 물기 전이면 버림 ⑥ 화면 글자: 던질 때 `seen: 1` · 문 찌를 그리는 갈래 안에서 한 번
// 미끼: ㉠ 위 끝을 뺌 → ② 빨강 · ㉡ 한 번 문을 뺌 → ⑤ 빨강 · ㉢ 보인 뒤에도 150 을 얹음 → ① ③ 빨강 · ㉣ 종전 끝 받침을 뺌 → ③ 빨강
'use strict';
if (require.main === module) require('./lib-port').noCentral();
const path = require('path');
const fs = require('fs');
const { spawnSync } = require('child_process');
const LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..');
const ZFILE = path.join(ROOT, 'server', 'zone.js');
const BAITS = {
  b1: ['Math.min(Date.now(), f.biteAt + T2354_BITE_SEEN_MAX_MS)', 'Date.now()'],
  b2: ['|| f.seenAt != null || biteAt !== f.biteAt', '|| biteAt !== f.biteAt'],
  b3: ['seenAt + f.windowMs)', 'seenAt + f.windowMs + Fishing.CFG.WIN_LAT_MS)'],
  b4: ['Math.max(old, seenAt + f.windowMs)', 'seenAt + f.windowMs'],
};
const CRU = 0.3, CAT = 1.5;

function child(arm) {
  const TMP = path.join(require('./lib-tmp').dir('t2354'), `w-${arm}-${process.pid}.db`);
  Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require('./lib-port').port(39354)), DB_PATH: TMP, ENABLE_VILLAGES: '0', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', LATENCY_MS: '0' });
  delete process.env.T2354_BITE_SEEN; delete process.env.T2354_BITE_SEEN_MAX_MS; process.env.T609_BIG_WINDOW = '0'; process.env.T2464_FISH_MIX = '0';   // ★[T2470] 종전 창에서 잰다(되돌림 둘을 적는다) — 큰 물고기 창은 test-fishing ⑩
  if (arm !== 'def') process.env.T2354_BITE_SEEN = arm === 'off' ? '0' : '1';   // def = 안 줌(기본 = 켬)
  if (BAITS[arm]) {
    const [a, b] = BAITS[arm], Module = require('module'), _c = Module.prototype._compile;
    Module.prototype._compile = function (content, filename) {
      if (filename === ZFILE) { if (LB.count(content, a) !== 1) { process.stdout.write('@@' + JSON.stringify({ err: 'bait ' + a.slice(0, 40) }) + '\n'); process.exit(3); } content = content.split(a).join(b); }
      return _c.call(this, content, filename);
    };
  }
  const _l = console.log; console.log = () => {}; console.warn = () => {}; console.error = () => {};
  const H = require(ZFILE).__testBind(); console.log = _l;
  const F = H.Fishing, _now = Date.now; let T = _now(), at = null, no = 0;
  const seen = H.tryFishSeen || (() => {});   // 옛 코드 = 알림을 모른다
  const out = {};
  const mk = (x, y) => ({ pid: 't2354-' + no, playerId: 't2354-' + no, name: 't', lost: 0, ws: null, x, y, floor: 0, hp: 100, maxHp: 100, hunger: 100, thirst: 100, inventory: {},
    toolItems: [{ id: 'r', type: 'crude_rod', d: 25 }], equipment: [], equipSlots: {}, craftSkill: {}, oreLedger: {}, oreCarry: {}, lots: {}, isDown: false, persistent: false });
  // 한 판: 던짐 → 묾 → 틱(33 ms)과 알림들(문 뒤 ms · 표지)을 차례로 → press ms 에 챔. 답 = 낚음 · 줄이 거둬진 때(ms)
  const play = (kg, tells, tellsAt, press, mark) => {
    no++; const p = mk(at.x, at.y); p.ws = { readyState: 1, send: (s) => { if (/놓쳤습니다|너무 일찍/.test(s)) p.lost++; } };
    for (const [k, v] of Object.entries(H.RECIPES.crude_rod.cost)) p.inventory[k] = v; p.toolItems = []; H.doCraft(p, 'crude_rod'); H.doEquip(p, p.toolItems[0].id);
    H.tryFishCast(p, tells); const f = p._fish; if (!f) return { no: 1 };
    f.kg = kg; f.windowMs = F.windowMsFor(kg);   // 고기만 정한다(창은 정본 식)
    H.players.set(p.ws, p);
    const b = f.biteAt, ev = tellsAt.map((ms) => [ms, 0]); let reel = null;
    for (let t = 0; t <= press; t += 33) ev.push([t, 1]);
    ev.push([press, 2]); ev.sort((x, y) => x[0] - y[0] || (x[0] === 0 ? y[1] - x[1] : x[1] - y[1]));   // 문 순간엔 틱(묾 알림)이 먼저
    for (const [ms, what] of ev) { T = b + ms; if (!p._fish) { if (reel == null) reel = ms; break; }
      if (what === 0) seen(p, mark === undefined ? b : mark); else if (what === 1) { H._fishPoll(T); if (!p._fish && reel == null) reel = ms; } else H.tryFishCast(p, tells); }
    H.players.delete(p.ws); const hit = !p.lost && !p._fish;   // 어장이 말라 빈 바늘이 와도 창 안에 챈 것이다
    T += 60000;
    return { hit, reel };
  };
  // 낚이는 가장 늦은 누름 — 뒤 구간부터(알림이 닿은 때 · 문 때) 그 머리가 낚이면 거기서 둘로 가른다
  const last = (kg, tells, tellsAt, mark) => {
    for (const from of [0, ...tellsAt.filter((s) => s > 0)].sort((x, y) => y - x)) {
      if (!play(kg, tells, tellsAt, from, mark).hit) continue;
      let lo = from, hi = from + 9000; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (play(kg, tells, tellsAt, m, mark).hit) lo = m; else hi = m; } return lo;
    }
    return -1;
  };
  try {
    Date.now = () => T;
    for (let y = 0; y < H.ZONE.zoneHeight && !at; y += 389) for (let x = 0; x < H.ZONE.zoneWidth && !at; x += 389) {
      if (!H.isWaterTileLocal(x, y)) continue; const g = H._castTargetFor(mk(x, y)); if (g && H._t593Pool(g.sp, null, g.x, g.y).length) at = { x, y };
    }
    out.at = !!at; out.lat = F.CFG.WIN_LAT_MS; out.win = { cru: F.windowMsFor(CRU) + F.CFG.WIN_LAT_MS, cat: F.windowMsFor(CAT) + F.CFG.WIN_LAT_MS };
    out.slow = { cru: last(CRU, true, [700]), cat: last(CAT, true, [700]) };
    out.cheat = {}; for (const s of [1400, 1500, 1600, 2000, 3000]) out.cheat[s] = { cru: last(CRU, true, [s]), cat: last(CAT, true, [s]) };
    out.fast = {}; for (const s of [0, 20, 50, 150, 151, 240]) out.fast[s] = { cru: last(CRU, true, [s]), cat: last(CAT, true, [s]) };
    out.none = { cru: last(CRU, true, []), cat: last(CAT, true, []) };
    out.old = { cru: last(CRU, false, [700]), cat: last(CAT, false, [700]) };
    out.reelOld = play(CAT, false, [], 5000).reel; out.reelTells = play(CAT, true, [], 5000).reel;
    out.twice = last(CAT, true, [200, 300, 340]); out.early = last(CAT, true, [-50]);
    out.mark = [1, null, 'x', NaN].map((m) => last(CAT, true, [300], m));
  } catch (e) { out.err = String(e && e.stack || e).slice(0, 600); }
  Date.now = _now;
  for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(TMP + s); } catch (e) {} }
  process.stdout.write('@@' + JSON.stringify(out) + '\n'); process.exit(0);
}
if (process.argv[2] === '--child') { child(process.argv[3]); return; }

let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
function run(arm) {
  const r = spawnSync(process.execPath, [__filename, '--child', arm], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26, timeout: 300000 });
  const line = String(r.stdout || '').split('\n').filter((l) => l.startsWith('@@')).pop();
  try { return JSON.parse(line.slice(2)); } catch (e) { return { err: `rc=${r.status} ${String(r.stderr || '').slice(-300)}` }; }
}
const S = (x) => JSON.stringify(x);
const A = run('on'), O = run('off'), N = run('def'), W = A.win || {}, LAT = A.lat, MAX = 1500;   // W = 종전 끝(창 + 150)
const both = (o, d) => !!o && o.cru === W.cru + d && o.cat === W.cat + d;   // 종전 끝 + d
const gain = (s) => Math.max(0, Math.min(s, MAX) - LAT);   // 알림이 문 뒤 s ms 일 때 종전보다 느는 몫 — 보인 때 + 창 · 종전보다 짧지 않게
ok(!A.err && A.at && W.cru > W.cat && LAT === 150, '[전제] 존 아이가 섰고 던져지는 물을 찾았다 · 붕어 창 > 메기 창 · 망 여유 150', A.err || S(W));
ok(both(A.slow, 700 - LAT), '★★① 느린 화면(알림 문 뒤 700 ms) — 딱 보인 때 + 창 까지 낚인다(보인 뒤 여유 0)', S(A.slow));
const ch = A.cheat || {};
ok(both(ch[1400], gain(1400)) && both(ch[1500], gain(1500)), '★② 1.4 · 1.5초에 닿은 알림은 그때부터 센다', S({ 1400: ch[1400], 1500: ch[1500] }));
const capped = (c) => !!c && [1600, 2000, 3000].every((s) => c[s] && c[s].cru <= W.cru + gain(MAX) && c[s].cat <= W.cat + gain(MAX));
ok(capped(ch) && both(ch[1600], gain(MAX)), '★★② 속임 — 알림을 1.6 · 2 · 3초로 늦춰도 문 때 + 1.5초 + 창보다 더 벌지 못한다', S({ 1600: ch[1600], 2000: ch[2000], 3000: ch[3000] }));
const floor = (f) => !!f && [0, 20, 50, 150].every((s) => both(f[s], 0)), over = (f) => !!f && [151, 240].every((s) => both(f[s], gain(s)));
ok(floor(A.fast), '★★③ 빠른 화면(0 · 20 · 50 · 150 ms 에 보임) = 종전과 1 ms 도 안 다르다 — 종전보다 짧지 않음', S(A.fast));
ok(over(A.fast), '★★③ 150 ms 보다 늦게 보이면 넘은 몫만 늘어난다(151 → 1 · 240 → 90 ms)', S(A.fast && { 151: A.fast[151], 240: A.fast[240] }));
ok(both(A.none, 0), '★④ 알림이 안 오면 챔질은 문 때부터 센다(종전)', S(A.none));
ok(both(A.old, 0) && A.reelOld > W.cat && A.reelOld <= W.cat + 33, '★④ 알림을 모르는 화면 = 종전(틱이 거두는 때도 그대로)', S({ last: A.old, reel: A.reelOld }));
ok(A.reelTells > W.cat + gain(MAX) && A.reelTells <= W.cat + gain(MAX) + 33, '④ 알리는 화면이 끝내 안 알리면 문 때 + 1.5초 + 창 에 거둔다(안 새어 남는다)', S(A.reelTells));
ok(A.twice === W.cat + gain(200), '★⑤ 한 번만 — 둘째 · 셋째 알림은 창을 안 늘린다', S(A.twice));
ok(A.early === W.cat && Array.isArray(A.mark) && A.mark.every((v) => v === W.cat), '★⑤ 물기 전 알림 · 표지가 다른 알림은 버린다', S({ early: A.early, mark: A.mark }));
ok(!O.err && both(O.slow, 0) && both(O.cheat && O.cheat[3000], 0) && O.reelTells === A.reelOld, '★★④ 끔(`T2354_BITE_SEEN=0`) = 종전', O.err || S({ slow: O.slow, reel: O.reelTells }));
ok(!N.err && S(N) === S(A), '★★④ 기본(손잡이 안 줌) = 켬과 모든 수가 같다', N.err || S({ slow: N.slow, reel: N.reelTells }));
const RL = fs.readFileSync(path.join(ROOT, 'public/client/34-m-renderloop.js'), 'utf8'), MN = fs.readFileSync(path.join(ROOT, 'public/client/99-main.js'), 'utf8');
const iArc = RL.indexOf('bite ? 4.5 : 3.5'), iSeen = RL.indexOf("type: 'fish_seen'"), iFx = RL.indexOf('if (fishFx)', iArc);
ok(LB.count(RL, "type: 'fish_seen'") === 1 && iArc > 0 && iSeen > iArc && iSeen < iFx && /fishState\.state === 'bite' && !fishState\.told/.test(RL) && /type: 'fish_cast', seen: 1/.test(MN), '⑥ 화면 — 문 찌를 그린 바로 뒤 한 번 알리고 · 던질 때 알리는 화면이라 말한다');
const B1 = run('b1'), B2 = run('b2'), B3 = run('b3'), B4 = run('b4');
ok(!B1.err && both(B1.slow, gain(700)) && !capped(B1.cheat), '미끼 ㉠ 위 끝을 뺌 → ② 빨강 · 바꾼 자리 1(`server/zone` tryFishSeen)', B1.err || S(B1.cheat));
ok(!B2.err && both(B2.slow, gain(700)) && B2.twice > W.cat + gain(200), '미끼 ㉡ 한 번 문을 뺌 → ⑤ 빨강 · 바꾼 자리 1(`server/zone` tryFishSeen)', B2.err || S(B2.twice));
ok(!B3.err && both(B3.none, 0) && both(B3.slow, 700) && !floor(B3.fast), '미끼 ㉢ 보인 뒤에도 망 여유를 얹음(판정 134 식) → ① ③ 빨강 · 바꾼 자리 1(`server/zone` _fishEndAt)', B3.err || S(B3.slow));
ok(!B4.err && both(B4.slow, gain(700)) && !floor(B4.fast) && B4.fast[0].cat < W.cat, '미끼 ㉣ 종전 끝 받침을 뺌 → ③ 빨강(빠른 화면이 짧아짐) · 바꾼 자리 1(`server/zone` _fishEndAt)', B4.err || S(B4.fast));
console.log(`\n=== T2354 찌가 보인 때부터: ${pass} 통과 / ${fail} 실패 ===`);
process.exit(fail ? 1 : 0);
