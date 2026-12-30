#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh · 표 없으면 안 돈다)
// === scripts/test-fishing.js — 낚시 v2: 판단·위험·손맛 서버 E2E =================
//
// ★[재민 확정 2026-08-26] 지시 ①~⑥. **정본 함수만 부른다** — 물리를 하네스가 다시 짜면 사본이다.
//   자리 판정·분포·재고는 `server/fishing.js`, 왕복은 zone.js `__testBind()` 훅을 그대로 쓴다.
//
// ★★이 하네스의 제1 규약 (족보 재발 금지):
//   ㊻ **픽스처가 검사 대상을 오염시키지 않는지 먼저 본다.**
//      직전 배치들에서 두 번 당했다 — `__e2e_give` 가 `savePlayer` 를 불러 "미저장 상태"를 스스로
//      저장했고(B-6), 부족 픽스처가 게시판이 약속한 보상 품목을 깎았다(e2e-events).
//      ⇒ 여기서는 ⓐ 어장 재고를 **직접 세팅하지 않고** 정본 경로(어획)로만 움직이고
//        ⓑ 검사 전에 "그 상황이 실제로 성립했나"를 **먼저 assert** 한다
//        ⓒ 기록 보존 검사(⑥)는 픽스처가 `savePlayer` 를 부르지 않는 길(진짜 어획)로만 만든다.
//   ★그리고 **자명 통과 금지**: 자리 차등은 "두 자리가 실제로 다른 자리인가"를 먼저 재고,
//     분포는 "꼬리가 실제로 있나"를 먼저 잰다.
//
// 실행: node scripts/test-fishing.js
'use strict';
if (require.main === module) require('./lib-port').noCentral();   // [T1288] central 없이 존을 띄운다 — 존이 기본 localhost:3010(나란히 돌면 남의 central)에 붙지 않게 닿지 않는 주소를 준다
process.env.T1192_FISH_SPECIES='0';
// ★[T2470] 본 판은 종전 창 · 종전 입질을 잰다(되돌림 손잡이 둘을 적는다 · 새 기본은 ⑩ 하위 판과 test-t2464). 하위 판(`T609_SUB`)은 부르는 쪽이 준 그대로.
if (!process.env.T609_SUB) { process.env.T609_BIG_WINDOW = '0'; process.env.T2464_FISH_MIX = '0'; }
// ★[T1065 판 꾸밈] 이 하네스가 재는 것 = 낚시 물리 · 어장 · 손맛 — 도구 문(`T1065_TOOL_GATE` · 맨손 거부 · 활 없음)은 `test-t1065-tool-gate` 가 잰다. 단언 무변 · 손으로 켜 볼 수 있다(env 를 주면 그 값).
process.env.T1065_TOOL_GATE = process.env.T1065_TOOL_GATE || '0';
const path = require('path');
const fs = require('fs');
const ROOT = path.join(__dirname, '..');
const R = (p) => require(path.join(ROOT, p));

let pass = 0, fail = 0;
const ok = (c, m, extra) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (extra !== undefined ? `  ${extra}` : '')); };
const say = (m) => console.log(m);

// ── 실서버 in-process 기동(임시 DB·임시 포트) — test-mining 과 같은 문법 ──────
const TMP = `/tmp/test-fishing-${process.pid}.db`;
for (const f of [TMP, TMP + '-wal', TMP + '-shm']) { try { fs.unlinkSync(f); } catch (e) {} }
process.env.ZONE_ID = 'hanbando';
process.env.PORT = String(require('./lib-port').port(39000));
process.env.DB_PATH = TMP;
process.env.ENABLE_VILLAGES = process.env.ENABLE_VILLAGES || '1';   // ④ 자원 정합엔 마을이 필요하다
process.env.VILLAGE_MAX = process.env.VILLAGE_MAX || '2';
process.env.ENABLE_WILDLIFE = '0'; process.env.ENABLE_BANDITS = '0'; process.env.ENABLE_ROADS = '0';
process.env.FISH_TICK_MS = process.env.FISH_TICK_MS || '999000';    // 주기 확산은 검사가 직접 부른다(시각 통제)

const _l = console.log, _w = console.warn, _e = console.error;
console.log = () => {}; console.warn = () => {}; console.error = () => {};
const Zone = require(path.join(ROOT, 'server', 'zone.js'));
console.log = _l; console.warn = _w; console.error = _e;
const H = Zone.__testBind();
const F = H.Fishing, T = H.terrain, Z = H.ZONE_ID;
const SimVillages = require(path.join(ROOT, 'server', 'villages.js'));
const S = require(path.join(ROOT, 'server', 'sustain.js'));

// ── 가짜 소켓 — 서버가 보낸 메시지를 그대로 받아 둔다(하네스가 결과를 지어내지 않는다) ──
function mkPlayer(name) {
  const msgs = [];
  const ws = { readyState: 1, send: (s) => { try { msgs.push(JSON.parse(s)); } catch (e) {} } };
  const p = {
    pid: 'p_' + name, playerId: 'test_' + name, name, persistent: true,
    x: 0, y: 0, floor: 0, hp: 100, maxHp: 100, hunger: 100, thirst: 100,
    inventory: {}, toolItems: [], equipment: [], equipSlots: {}, craftSkill: {},
    oreLedger: {}, oreCarry: {}, ws, isDown: false,
  };
  p.__msgs = msgs;
  p.__last = (t) => { for (let i = msgs.length - 1; i >= 0; i--) if (msgs[i].type === t) return msgs[i]; return null; };
  p.__notices = () => msgs.filter((m) => m.type === 'notice').map((m) => m.text);
  return p;
}

// ── 물 자리 찾기(실지도) ─────────────────────────────────────────────────────
const ZONE = H.ZONE;
function scanSpots(step, cap) {
  const out = [];
  for (let y = 0; y < ZONE.zoneHeight && out.length < cap; y += step) {
    for (let x = 0; x < ZONE.zoneWidth && out.length < cap; x += step) {
      if (!H.isWaterTileLocal(x, y)) continue;
      const sp = F.spotAt(T, Z, x, y);
      if (!sp.water) continue;
      out.push({ x, y, sp, sc: F.spotScore(sp) });
    }
  }
  return out;
}

// ═══ [T609 ②] 하위 판 — 손잡이를 켠 채 **같은 서버**를 띄워 싸움 단계를 묻는다(본 판 ⑩ 이 `T609_SUB=fight` 로 부른다) ═══
if (process.env.T609_SUB === 'fight') {
  const out = { knob: F.T609_BIG_WINDOW };
  const sp0 = scanSpots(97, 400).filter((s) => s.sp.kind === 'river' || s.sp.kind === 'lake');
  let p = null;
  for (const s of sp0) { const q = mkPlayer('fg' + s.x); q.x = s.x; q.y = s.y; H.tryFishCast(q); if (q._fish) { p = q; break; } }
  out.cast = !!p;
  if (p) {
    H.players.set(p.ws, p);   // `_fishPoll` 은 존의 사람 목록을 돈다 — 하네스 사람을 그 목록에 올린다
    p._fish.biteAt = Date.now() - 50; p._fish.bit = true; p._fish.kg = 3; p._fish.fightMs = F.fightMsFor(3);
    out.fightMs = p._fish.fightMs; out.windowMs = p._fish.windowMs; out.planHasFight = true;
    H.tryFishStrike(p);
    out.state = p._fish && p._fish.state;
    out.fightNotice = p.__notices().some((t) => /끌어올립니다/.test(t));
    out.fightState = (p.__last('fish_state') || {}).state;
    H.tryFishCast(p);   // 싸움 중 다시 던지기 — 막혀야 한다
    out.busy = p.__notices().some((t) => /끌어올리는 중/.test(t)) && !!p._fish && p._fish.state === 'fight';
    const land = p._fish ? p._fish.landAt : 0, inv0 = Object.values(p.inventory).reduce((a, b) => a + b, 0);
    H._fishPoll(land - 1); out.early = !!p.__last('fish_catch');
    H._fishPoll(land + 1);
    const c = p.__last('fish_catch'); out.caught = !!c; out.item = c && c.item; out.big = p.__notices().find((t) => /월척/.test(t)); out.kg = c && c.kg; out.after = p._fish;
    out.inv = Object.values(p.inventory).reduce((a, b) => a + b, 0) - inv0;
    H.players.delete(p.ws);
  }
  process.stdout.write('@@' + JSON.stringify(out));
  for (const f of [TMP, TMP + '-wal', TMP + '-shm']) { try { fs.unlinkSync(f); } catch (e) {} }
  process.exit(0);
}

(async () => {
  say('\n=== 낚시 v2 — 판단·위험·손맛 (서버 정본 E2E) ===');

  // ═══ ⓪ 전제 — 실지도에 판정할 물이 실제로 있는가 ═══════════════════════════
  say('\n⓪ 전제');
  const spots = scanSpots(89, 900);
  // ★★마을 시딩을 **기다린다**. 존은 부팅 뒤 몇십 초 동안 마을을 앉히는데, 그 전에 물으면
  //   `waterVillageAt` 이 언제나 null 이라 ④ 가 "마을이 없어서" 실패한다(1차 실행에서 실제로 그랬다).
  //   이건 결함이 아니라 **하네스가 전제를 안 기다린 것**이다(사건 레이어 배치의 같은 함정).
  const cvReady = async () => {
    for (let i = 0; i < 120; i++) {
      const list = SimVillages.clientVillages ? SimVillages.clientVillages() : [];
      if (list && list.length) return list;
      await new Promise((r) => setTimeout(r, 1000));
    }
    return [];
  };
  const vlist = await cvReady();
  say(`    마을 시딩 대기 — ${vlist.length}곳`);
  // ★④(자원 정합)는 **마을 노동권 안의 물**이라야 성립한다. 지도에서 가장 깊은 칸은 대개 변방이라
  //   마을이 없다(1차 실행에서 실제로 그래서 못 쟀다). 그래서 마을 중심 둘레를 훑는다.
  const nearVil = [];
  for (const cv of vlist) {
    const cx0 = Math.round((cv.cx != null ? cv.cx : (cv.x / 32)) || 0), cy0 = Math.round((cv.cy != null ? cv.cy : (cv.y / 32)) || 0);
    for (let r = 4; r <= S.LABOR_R && nearVil.length < 60; r += 4) {
      for (let a = 0; a < 24; a++) {
        const x = (cx0 + Math.cos(a / 24 * 2 * Math.PI) * r) * 32, y = (cy0 + Math.sin(a / 24 * 2 * Math.PI) * r) * 32;
        if (x < 0 || y < 0 || x >= ZONE.zoneWidth || y >= ZONE.zoneHeight) continue;
        if (!H.isWaterTileLocal(x, y)) continue;
        const sp = F.spotAt(T, Z, x, y); if (!sp.water) continue;
        const vv = SimVillages.waterVillageAt ? SimVillages.waterVillageAt(x, y) : null;
        if (vv) { nearVil.push({ x, y, sp, sc: F.spotScore(sp), vil: vv }); break; }
      }
    }
  }
  ok(spots.length > 200, '★자명 통과 금지 — 실지도에 물 자리 표본이 충분하다', `${spots.length}곳`);
  const kinds = {}; for (const s of spots) kinds[s.sp.kind] = (kinds[s.sp.kind] || 0) + 1;
  ok((kinds.river || 0) > 20 && (kinds.lake || 0) > 20,
    '★전제 — 강과 호수가 **둘 다** 표본에 있다(자리 종류가 하나뿐이면 차등 검사가 무의미하다)', JSON.stringify(kinds));

  // ═══ ① 판단 — 자리가 어획에 실제로 차등을 만드는가 ═════════════════════════
  say('\n① 판단 — 자리 차등 (수심 → 크기 · 흐름 경계/합류부 → 빈도)');
  const rivers = spots.filter((s) => s.sp.kind === 'river' || s.sp.kind === 'mouth');
  const deep = rivers.slice().sort((a, b) => b.sp.depth01 - a.sp.depth01)[0];
  const seam = rivers.slice().sort((a, b) => (Math.max(b.sp.seam01, b.sp.conflu) - Math.max(a.sp.seam01, a.sp.conflu)))[0];
  ok(deep && deep.sp.depth01 > 0.6, '★전제 — 깊은 자리가 실제로 있다', deep ? `수심 ${deep.sp.depth01.toFixed(2)}` : 'X');
  ok(seam && Math.max(seam.sp.seam01, seam.sp.conflu) > 0.6, '★전제 — 흐름 경계/합류부가 실제로 있다',
    seam ? `경계 ${Math.max(seam.sp.seam01, seam.sp.conflu).toFixed(2)}` : 'X');
  ok(deep.x !== seam.x || deep.y !== seam.y, '★전제 — 두 자리가 서로 **다른 자리**다(같은 칸이면 차등이 자명 통과다)',
    `깊은(${deep.x},${deep.y}) vs 경계(${seam.x},${seam.y})`);

  // 표본 검정 — 정본 `plan()` 을 같은 씨로 N 회. 씨를 고정해 **자리만** 다르게 한다.
  const N = 4000;
  const mkRng = (seed) => { let s = seed >>> 0; return () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; }; };
  const sample = (sp, seed) => {
    const r = mkRng(seed); const kg = [], wait = [];
    for (let i = 0; i < N; i++) { const pl = F.plan(sp, 1, 0, r); kg.push(pl.kg); wait.push(pl.waitMs); }
    const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
    const sd = (a) => { const m = mean(a); return Math.sqrt(a.reduce((x, y) => x + (y - m) * (y - m), 0) / (a.length - 1)); };
    return { kg, wait, kgM: mean(kg), waitM: mean(wait), kgSd: sd(kg), waitSd: sd(wait) };
  };
  const A = sample(deep.sp, 777), B = sample(seam.sp, 777);
  // 웰치 t — 표본 4000×2. 이 정도 표본이면 |t|>4 는 우연이 아니다(p < 1e-4).
  const welch = (m1, s1, n1, m2, s2, n2) => (m1 - m2) / Math.sqrt(s1 * s1 / n1 + s2 * s2 / n2);
  const tKg = welch(A.kgM, A.kgSd, N, B.kgM, B.kgSd, N);
  const tWait = welch(B.waitM, B.waitSd, N, A.waitM, A.waitSd, N);
  say(`    깊은 자리: 평균 ${A.kgM.toFixed(3)}kg · 대기 ${Math.round(A.waitM)}ms`);
  say(`    경계 자리: 평균 ${B.kgM.toFixed(3)}kg · 대기 ${Math.round(B.waitM)}ms   (표본 ${N}×2)`);
  ok(tKg > 4, `★★① 깊은 자리가 **더 큰 놈**을 낸다 (Welch t=${tKg.toFixed(1)} > 4)`);
  ok(tWait > 4 || B.waitM < A.waitM * 0.9,
    `★★① 흐름 경계가 **더 자주** 문다 (대기 ${Math.round(B.waitM)}ms < ${Math.round(A.waitM)}ms · t=${tWait.toFixed(1)})`);
  // 반례 — 같은 자리끼리는 차이가 없어야 한다(위 판정이 표본 잡음을 잡은 게 아님을 보인다)
  const A2 = sample(deep.sp, 991);
  const tSelf = Math.abs(welch(A.kgM, A.kgSd, N, A2.kgM, A2.kgSd, N));
  ok(tSelf < 4, `★★반례 — 같은 자리 두 표본은 차이가 없다 (|t|=${tSelf.toFixed(1)} < 4) = 위 t 는 자리가 만든 것이다`);

  // ═══ ⑤ 크기 분포 — 로그정규 · 대어일수록 창이 짧다 ══════════════════════════
  say('\n⑤ 위험 — 크기 분포(로그정규)와 챔질 창');
  const ks = A.kg.slice().sort((a, b) => a - b);
  const q = (f) => ks[Math.min(ks.length - 1, Math.floor(ks.length * f))];
  const med = q(0.5), p95 = q(0.95), mx = ks[ks.length - 1];
  say(`    깊은 자리 ${N}표본 — 중앙 ${med.toFixed(2)}kg · 상위5% ${p95.toFixed(2)}kg · 최대 ${mx.toFixed(2)}kg`);
  ok(p95 / med > 2, `★⑤ 꼬리가 실제로 있다 — 상위5%가 중앙의 ${(p95 / med).toFixed(1)}배 (>2)`);
  ok(med < A.kgM, `★⑤ 로그정규의 표식 — 중앙(${med.toFixed(2)}) < 평균(${A.kgM.toFixed(2)}) = 오른쪽으로 치우쳤다`);
  // ln(kg) 이 정규에 가까운가 — 왜도로 본다(로그정규면 로그가 대칭이다)
  const ln = A.kg.map(Math.log).filter(Number.isFinite);
  const lm = ln.reduce((a, b) => a + b, 0) / ln.length;
  const lsd = Math.sqrt(ln.reduce((a, b) => a + (b - lm) ** 2, 0) / (ln.length - 1));
  const skew = ln.reduce((a, b) => a + ((b - lm) / lsd) ** 3, 0) / ln.length;
  ok(Math.abs(skew) < 0.35, `★⑤ ln(kg) 왜도 ${skew.toFixed(3)} ≈ 0 → 로그정규가 맞다`);
  const wMed = F.windowMsFor(med), wBig = F.windowMsFor(p95), wMax = F.windowMsFor(mx);
  say(`    챔질 창 — 중앙 ${wMed}ms · 상위5% ${wBig}ms · 최대어 ${wMax}ms`);
  ok(wBig < wMed && wMax <= wBig, `★★⑤ **대어일수록 창이 짧다** (${wMed} > ${wBig} ≥ ${wMax})`);
  ok(wMax >= F.CFG.WIN_MIN_MS, `★⑤ 창이 0으로 무너지지 않는다(하한 ${F.CFG.WIN_MIN_MS}ms)`);

  // ═══ ② 챔질 창 — 서버 시각이 권위다 ═════════════════════════════════════════
  say('\n② 위험 — 챔질 창(서버 시각 권위)');
  const P = mkPlayer('striker');
  P.x = deep.x; P.y = deep.y;                 // 물 위에 세운다(던질 자리를 서버가 고른다)
  H.tryFishCast(P);
  const st0 = P.__last('fish_state');
  ok(!!st0 && st0.state === 'wait', '★전제 — 던지기가 실제로 성립했다', st0 ? st0.state : P.__notices().slice(-1)[0]);
  ok(!!P._fish && P._fish.biteAt > Date.now(), '★전제 — 입질 시각이 **미래**로 잡혔다(서버가 정했다)',
    P._fish ? `${P._fish.biteAt - Date.now()}ms 뒤 · 창 ${P._fish.windowMs}ms` : 'X');

  // ⓐ 성급한 챔질 — 입질 전
  const before = P.__msgs.length;
  H.tryFishStrike(P);
  ok(/너무 일찍/.test(P.__notices().slice(-1)[0] || ''), '★★② 입질 **전** 챔질은 놓침이다', P.__notices().slice(-1)[0]);
  ok(P._fish === null, '★② 성급한 챔질 뒤엔 줄이 걷힌다(상태가 남지 않는다)');

  // ⓑ 창 **안** 챔질 — 성공
  const P2 = mkPlayer('intime'); P2.x = deep.x; P2.y = deep.y;
  H.tryFishCast(P2);
  ok(!!P2._fish, '★전제 — 두 번째 던지기 성립');
  P2._fish.biteAt = Date.now() - 50;          // 방금 물었다(서버 상태를 하네스가 당긴다 = 조업 진척 검사와 같은 문법)
  P2._fish.bit = true;
  const invBefore = { ...P2.inventory };
  H.tryFishStrike(P2);
  const cat = P2.__last('fish_catch');
  ok(!!cat, '★★② 창 **안** 챔질은 성공이다', cat ? `${cat.kg}kg ×${cat.n} ${cat.item}` : P2.__notices().slice(-1)[0]);
  ok(cat && Object.keys(P2.inventory).some((k) => (P2.inventory[k] || 0) > (invBefore[k] || 0)),
    '★② 잡은 물고기가 실제로 인벤에 들어온다', JSON.stringify(P2.inventory));

  // ⓒ 창 **밖** 챔질 — 놓침
  const P3 = mkPlayer('late'); P3.x = deep.x; P3.y = deep.y;
  H.tryFishCast(P3);
  P3._fish.biteAt = Date.now() - (P3._fish.windowMs + F.CFG.WIN_LAT_MS + 400);
  P3._fish.bit = true;
  const kgMissed = P3._fish.kg;
  H.tryFishStrike(P3);
  ok(/놓쳤습니다/.test(P3.__notices().slice(-1)[0] || ''), '★★② 창 **밖** 챔질은 놓침이다', P3.__notices().slice(-1)[0]);
  ok(!P3.__last('fish_catch'), '★② 놓쳤으면 물고기는 안 들어온다');

  // ⓓ **클라 시각 조작은 안 먹힌다** — 서버가 자기 시계만 본다
  const P4 = mkPlayer('cheat'); P4.x = deep.x; P4.y = deep.y;
  H.tryFishCast(P4);
  const realBite = P4._fish.biteAt;
  // 클라가 보낼 수 있는 것은 "지금 챘다"뿐이다. 시각 필드를 실어 보내도 서버는 안 읽는다.
  H.tryFishStrike(P4, { clientNow: realBite + 10, t: realBite + 10 });
  ok(/너무 일찍/.test(P4.__notices().slice(-1)[0] || ''),
    '★★② 클라가 시각을 실어 보내도 **서버 시계로** 판정한다(조작 거절)', P4.__notices().slice(-1)[0]);

  // ═══ ③ 고갈 · 리필 ═════════════════════════════════════════════════════════
  say('\n③ 판단 — 명당 고갈과 회복');
  F.fishCells.clear();
  const cx = Math.floor(deep.x / 32), cy = Math.floor(deep.y / 32);
  const r0 = F.stockRatioAt(cx, cy, Date.now());
  ok(Math.abs(r0 - 1) < 1e-6, '★전제 — 손 안 댄 자리는 만땅이다(암묵적 만땅 규약)', r0.toFixed(4));
  let caught = 0;
  const now0 = Date.now();
  for (let i = 0; i < 40; i++) {
    const P5 = mkPlayer('grind' + i); P5.x = deep.x; P5.y = deep.y;
    H.tryFishCast(P5);
    if (!P5._fish) continue;
    P5._fish.biteAt = Date.now() - 50; P5._fish.bit = true;
    H.tryFishStrike(P5);
    if (P5.__last('fish_catch')) caught++;
  }
  const r1 = F.stockRatioAt(cx, cy, Date.now());
  ok(caught >= 5, '★전제 — 연속 어획이 실제로 일어났다(0건이면 아래가 자명 통과다)', `${caught}/40건`);
  // ★이 자리가 **몇 마리 만에 바닥나나** — 재민이 손잡이를 돌릴 때 볼 수 있게 수치로 남긴다.
  say(`    자리 수명(실측): ${caught}마리에 재고 ${(1 - F.stockRatioAt(cx, cy, Date.now())).toFixed(2)} 소진` +
      ` (반경 ${F.CFG.DRAW_R} · ${F.fishCells.size}셀 · KG_PER_STOCK ${F.CFG.KG_PER_STOCK})`);
  ok(r1 < r0 * 0.85, `★★③ 같은 자리를 긁으면 **재고가 준다** (${r0.toFixed(3)} → ${r1.toFixed(3)})`);
  const planFull = F.plan(deep.sp, 1, 0, mkRng(5)), planLow = F.plan(deep.sp, r1, 0, mkRng(5));
  ok(planLow.waitMs > planFull.waitMs, `★★③ 빈 자리는 **덜 문다** (대기 ${planFull.waitMs} → ${planLow.waitMs}ms)`);
  // 회복 — 확산(총량 보존) + 재생(정본 r)
  const defBefore = F.deficitStock();
  const t1 = Date.now();
  for (let i = 0; i < 6; i++) F.diffuse(0.02, () => {});    // 게임일 0.12 ≈ 3분
  const r2 = F.stockRatioAt(cx, cy, t1);
  const defShort = F.deficitStock();
  ok(r2 > r1 + 0.05, `★★③ 몇 분이면 그 자리가 **눈에 띄게 회복한다** (${r1.toFixed(3)} → ${r2.toFixed(3)})`);
  ok(defShort > defBefore * 0.95,
    `★★③ 그런데 **총 결손은 거의 그대로다** — 자리 회복은 옆에서 온 것이지 만들어낸 게 아니다 (${(defShort / defBefore * 100).toFixed(1)}%)`);
  // 총량이 실제로 주는 유일한 길 = 정본 로지스틱 재생. 분 단위론 r=0.02/일 이라 사실상 0 이므로
  // **의미 있는 지평**(30 게임일)에서 잰다 — 안 그러면 이 판정이 부동소수점 잡음을 재게 된다.
  for (let i = 0; i < 30; i++) F.diffuse(1, () => {});
  const defLong = F.deficitStock();
  ok(defLong < defShort * 0.85,
    `★★③ 계절이 지나면 총 결손도 준다(정본 r=${S.L_FISHR}/일 로지스틱) (${defShort.toFixed(2)} → ${defLong.toFixed(2)})`);
  ok(F.fishCells.size > 0, '★③ 자투리가 보존된다(만땅 아닌 셀 레코드가 남아 있다)', `${F.fishCells.size}셀`);

  // ═══ ④ 자원 정합 — NPC 어부와 같은 물 ═══════════════════════════════════════
  say('\n④ 일관성 — 플레이어와 NPC 어부가 **같은 자원 풀**을 쓴다');
  ok(nearVil.length > 0, '★전제 — **마을 노동권 안의 물**을 실제로 찾았다(없으면 이 절이 자명 통과다)',
    nearVil.length ? `${nearVil.length}곳 · 첫 마을 ${nearVil[0].vil.name}` : '0곳');
  const target = nearVil[0] || null;
  const vil = target ? target.vil : null;
  if (!vil) {
    ok(false, '★④ 전제 — 이 물을 어장으로 치는 마을이 있다(없으면 검사 불가)');
  } else {
    // 그 마을 물에서 **실제로** 긁어 낸다 — ③ 에서 만든 결손은 변방이라 이 마을 것이 아니다.
    F.fishCells.clear();
    SimVillages.refreshFishSustain(vil, Date.now());
    for (let i = 0; i < 30; i++) {
      const Pv = mkPlayer('vfish' + i); Pv.x = target.x; Pv.y = target.y;
      H.tryFishCast(Pv);
      if (!Pv._fish) continue;
      Pv._fish.biteAt = Date.now() - 50; Pv._fish.bit = true;
      H.tryFishStrike(Pv);
    }
    const L = vil.econ.land;
    const base0 = L._fishBase != null ? L._fishBase : L.fishSustain;
    ok(base0 != null && base0 > 0, '★전제 — 그 마을에 어장 상한(MSY)이 실제로 잡혀 있다', `${base0}`);
    // ★★평시 무해 전제 — 만땅일 때 상한이 NPC 산출보다 훨씬 크면, 이 키를 채워도 **평시 NPC 산출은 안 변한다**.
    //   (상한이 실제로 물리기 시작하는 건 플레이어가 그만큼 긁어냈을 때뿐이다.)
    //   이 여유가 곧 "NPC 가 체감하려면 얼마나 잡아야 하나"의 답이기도 하다 — 수치로 남긴다.
    const JOBS_fisher_base = 1.2;   // sim/economy-sim.js JOBS.fisher.base (읽기 전용 상수 인용)
    const fisherN = (vil.econ.counts && vil.econ.counts.fisher) || 0;
    const rawNow = fisherN * JOBS_fisher_base * (L.water || 0);
    say(`    ${vil.name}: 어부 ${fisherN}명 · 산출 raw ${rawNow.toFixed(2)}/일 vs 어장 상한 ${base0}/일` +
        ` → 여유 ${rawNow > 0 ? (base0 / rawNow).toFixed(1) + '배' : '(어부 0)'}`);
    ok(rawNow === 0 || base0 > rawNow * 2,
      '★★전제 — 만땅 어장 상한이 NPC 산출보다 넉넉하다 = 이 키를 채워도 **평시 산출 불변**',
      `${base0} > ${(rawNow * 2).toFixed(2)}`);
    say(`    ⇒ NPC 가 체감하려면 플레이어가 결손 ${((base0 - rawNow) / F.stockToEcon(1)).toFixed(0)} stock` +
        ` (≈ ${(((base0 - rawNow) / F.stockToEcon(1)) * F.CFG.KG_PER_STOCK).toFixed(0)}kg) 을 긁어야 한다`);
    const info = SimVillages.refreshFishSustain(vil, Date.now());
    say(`    ${vil.name}: 기준 ${info.base} · 결손 ${info.deficitStock} stock → 감산 ${info.cut} · 지금 상한 ${info.fishSustain}`);
    ok(info.cut > 0, '★★④ 플레이어가 긁은 만큼 **그 수역의 econ 어장 상한이 내려간다**', `−${info.cut}`);
    ok(info.fishSustain < info.base, '★④ 정본 필드(v.land.fishSustain)에서 실제로 보인다',
      `${info.base} → ${info.fishSustain}`);
    // NPC 어부가 **같은 키**를 읽는지 — econ 정본 소스에서 확인(문자열이 아니라 실제 참조 경로를 본다)
    const src = fs.readFileSync(path.join(ROOT, 'sim', 'economy-sim.js'), 'utf8');
    ok(/_fishScale\s*=\s*\(v\.land\.fishSustain\s*!=\s*null/.test(src),
      '★★④ NPC 어부 산출이 **그 키를 그대로 읽는다**(같은 물이다) — econ 정본에서 확인');
    // 환산 계수가 sustain.js 정본인지 — 사본이면 여기서 갈린다
    const oneStock = F.stockToEcon(1);
    ok(Math.abs(oneStock - (S.L_FISHR / 4) * S.FISH_ECON_PER_STOCK) < 1e-12,
      '★④ stock→econ 환산이 sustain.js **정본 계수** 그대로다(사본 아님)', oneStock.toExponential(3));
    // 회복하면 상한도 돌아온다
    F.fishCells.clear();
    const back = SimVillages.refreshFishSustain(vil, Date.now());
    ok(Math.abs(back.fishSustain - back.base) < 1e-9, '★④ 어장이 회복하면 상한도 **원래대로** 돌아온다',
      `${back.fishSustain} = ${back.base}`);
  }

  // ═══ ⑥ 기록 누적 ═══════════════════════════════════════════════════════════
  say('\n⑥ 기록 — 마릿수·최대·놓친 최대');
  F.fishCells.clear();   // ★깨끗한 자리에서 — 앞 절이 비워 둔 물로 재면 "빈 바늘"만 나와 기록이 안 쌓인다
  const P6 = mkPlayer('recorder'); P6.x = deep.x; P6.y = deep.y;
  const st = H._fishStats(P6);
  ok(st.casts === 0 && st.caught === 0 && st.maxKg === 0, '★전제 — 새 사람의 기록은 비어 있다');
  // ★비교 대상은 **계획된** 크기가 아니라 **실제로 잡힌** 크기다(재고가 모자라면 덜 잡힌다).
  let bigSeen = 0, landed = 0;
  for (let i = 0; i < 25; i++) {
    H.tryFishCast(P6);
    if (!P6._fish) continue;
    P6._fish.biteAt = Date.now() - 50; P6._fish.bit = true;
    H.tryFishStrike(P6);
    const c = P6.__last('fish_catch');
    if (c && c.kg > bigSeen) { bigSeen = c.kg; }
    if (c) landed++;
  }
  ok(landed >= 5, '★전제 — 이 절에서 실제로 여러 마리를 잡았다', `${landed}/25`);
  // 놓친 최대 — 창을 지나쳐 본다
  H.tryFishCast(P6);
  const missKg = P6._fish ? P6._fish.kg : 0;
  if (P6._fish) { P6._fish.biteAt = Date.now() - (P6._fish.windowMs + 999); P6._fish.bit = true; H.tryFishStrike(P6); }
  const st2 = H._fishStats(P6);
  say(`    ${JSON.stringify(st2)}`);
  ok(st2.casts >= 25, '★⑥ 던진 횟수가 쌓인다', st2.casts);
  ok(st2.caught > 0, '★⑥ 잡은 마릿수가 쌓인다', st2.caught);
  ok(st2.maxKg > 0 && Math.abs(st2.maxKg - bigSeen) < 0.06,
    '★⑥ **최대 크기**가 실제로 그 판의 최대와 같다', `${st2.maxKg} vs ${bigSeen.toFixed(2)}`);
  ok(st2.maxMissedKg > 0 && Math.abs(st2.maxMissedKg - missKg) < 0.06,
    '★⑥ **놓친 최대**가 따로 쌓인다(놓친 대어가 기록에 남는다)', `${st2.maxMissedKg} vs ${missKg.toFixed(2)}`);
  ok(st2.missed >= 1, '★⑥ 놓침 횟수가 쌓인다', st2.missed);

  // ═══ ⑦ 픽스처 결백 — 이 하네스가 검사 대상을 오염시키지 않았는가 ═══════════
  say('\n⑦ 픽스처 결백(족보 ㊻)');
  const zsrc = fs.readFileSync(path.join(ROOT, 'server', 'zone.js'), 'utf8');
  ok(/function tryFishStrike\(player\)/.test(zsrc),
    '★⑦ 챔질은 **인자를 하나만** 받는다 = 클라 시각을 받을 자리가 애초에 없다');
  ok(!/_fish\.biteAt\s*=\s*[^;]*msg\./.test(zsrc), '★⑦ 클라 메시지가 입질 시각을 건드리는 경로가 없다');
  ok(F.CFG.KG_PER_STOCK > 0 && F.CFG.CELL_K > 0, '★⑦ 손잡이가 전부 살아 있다(env 미설정 = 채택값)',
    `KG_PER_STOCK ${F.CFG.KG_PER_STOCK} · CELL_K ${F.CFG.CELL_K}`);

  // ═══ ⑧ [T593] 바다 자리 · 물마다 종 · 철 ═══════════════════════════════════
  //   ★정본 함수만 부른다 — 자리(`spotAt` 바다 갈래) · 던질 자리(`_castTargetFor`) · 던짐/챔질(`tryFishCast`/`tryFishStrike`) ·
  //     표(`freshfish`·`seafish`). 하네스는 종 목록을 옮겨 적지 않는다(표에게 묻는다).
  say('\n⑧ [T593] 바다 자리 · 물마다 종 · 철(달력)');
  {
    const Fresh = require(path.join(ROOT, 'server', 'freshfish.js'));
    const Sea = require(path.join(ROOT, 'server', 'seafish.js'));
    ok(F.T593_SEA === true && F.T593_KG === true, '★⑧ 손잡이 `T593_SEA` 기본 **켬** · 곁가지 `T593_KG`(무게 = 그 종 kg) 기본 켬', `${F.T593_SEA} · ${F.T593_KG}`);
    const SEA = { isSea: H.isSeaTileLocal, isWater: H.isWaterTileLocal, cell: H.BUILDING_SIZE };
    // ⓐ 해안 물가 표본 — 정본 해안선 집합(`WATER_TILES`)에서 뭍 칸 곁의 바다 칸을 찾는다(지형을 하네스가 다시 짓지 않는다)
    const W = H.WATER_TILES, shoreSea = [], shoreLand = [];
    const each = (fn) => { if (typeof W.forEachTile === 'function') W.forEachTile(fn); else for (const k of W) { const [a, b] = k.split('_').map(Number); fn(a, b); } };
    let nSeen = 0;
    each((tx, ty) => {
      if (shoreSea.length >= 300 || (nSeen++ % 11)) return;
      const sx = tx * 32 + 16, sy = ty * 32 + 16;
      if (!H.isSeaTileLocal(sx, sy)) return;
      for (const [dx, dy] of [[32, 0], [-32, 0], [0, 32], [0, -32]]) {
        const lx = sx + dx, ly = sy + dy;
        if (lx < 0 || ly < 0 || lx >= ZONE.zoneWidth || ly >= ZONE.zoneHeight) continue;
        if (H.isWaterTileLocal(lx, ly) || H.isRockTileLocal(lx, ly)) continue;
        shoreSea.push([sx, sy]); shoreLand.push([lx, ly]); break;
      }
    });
    ok(shoreSea.length >= 100, '★전제 — 실지도에 뭍과 맞닿은 바다 칸이 충분하다(자명 통과 금지)', `${shoreSea.length}곳`);
    // ⓑ 끔과 같은 자리 — 바다 술어를 안 넘기면 종전 그대로(바다 칸 = 물 아님)
    const off = shoreSea.filter(([x, y]) => F.spotAt(T, Z, x, y).water).length;
    ok(off === 0, '★★⑧ⓑ 바다 술어 없이 부르면(끔 · 네 인자) 바다 칸은 **종전 그대로 물이 아니다**', `${off}/${shoreSea.length}`);
    // ⓒ 켬 — 바다 칸은 `kind: 'sea'` · 깊이·경계는 0..1 · 깊이는 해안 거리(뭍에 붙은 칸이 사거리 끝보다 얕다)
    const sps = shoreSea.map(([x, y]) => F.spotAt(T, Z, x, y, SEA));
    ok(sps.every((s) => s.water && s.kind === 'sea'), '★★⑧ⓒ 바다 칸이 **바다 자리**다(`water` · `kind: sea`)', `${sps.filter((s) => s.kind === 'sea').length}/${sps.length}`);
    ok(sps.every((s) => s.depth01 > 0 && s.depth01 <= 1 && s.seam01 >= 0 && s.seam01 <= 1), '⑧ⓒ 깊이·경계가 0..1 안이다');
    const adj = sps.filter((s) => s.shorePx <= 32 + 1e-9).length;
    ok(adj > 0 && sps.every((s) => s.shorePx > 0), '★⑧ⓒ 깊이 = 가장 가까운 뭍까지 — 뭍에 붙은 칸은 한 칸 거리', `한 칸 ${adj}/${sps.length}`);
    // 사거리 끝 바다 칸은 더 깊다 — 같은 해안에서 바다 쪽으로 사거리만큼 나간 칸(뭍 칸 → 바다 칸 방향)
    let deeper = 0, cmp = 0;
    for (let i = 0; i < shoreSea.length; i++) {
      const [sx, sy] = shoreSea[i], [lx, ly] = shoreLand[i];
      const ux = Math.sign(sx - lx), uy = Math.sign(sy - ly);
      const fx = sx + ux * (F.CFG.REACH_PX - 32), fy = sy + uy * (F.CFG.REACH_PX - 32);
      if (!H.isSeaTileLocal(fx, fy)) continue;
      cmp++; if (F.spotAt(T, Z, fx, fy, SEA).depth01 > sps[i].depth01) deeper++;
    }
    ok(cmp > 20 && deeper / cmp > 0.8, '★★⑧ⓒ 바다 쪽으로 나갈수록 **깊다**(해안 거리 = 깊이)', `${deeper}/${cmp}`);
    const seamy = sps.filter((s) => s.seam01 > 0).length;
    ok(seamy > 0 && seamy < sps.length, '★⑧ⓒ 경계(해안 굴곡)가 **어떤 자리엔 있고 어떤 자리엔 없다**(상수가 아니다)', `${seamy}/${sps.length}`);
    // ⓓ 던질 자리 — 해안 물가 사람은 바다를 고를 수 있다(배 없음 — 사거리 그대로)
    const casts = shoreLand.slice(0, 80).map(([x, y]) => { const p = mkPlayer('sea' + x); p.x = x; p.y = y; return H._castTargetFor(p); });
    const seaT = casts.filter((c) => c && c.sp.kind === 'sea');
    ok(seaT.length > 0, '★★⑧ⓓ 해안에 선 사람의 던질 자리가 **바다**다', `${seaT.length}/${casts.length}`);
    ok(seaT.every((c) => Math.hypot(c.x - shoreLand[casts.indexOf(c)][0], c.y - shoreLand[casts.indexOf(c)][1]) <= F.CFG.REACH_PX + 1e-9),
      '⑧ⓓ 바다 자리도 **사거리 안**이다(배 없음 — 던지기 사거리 무변)', `REACH ${F.CFG.REACH_PX}px`);
    // ⓔ 물마다 종 — 바다에서 던지면 바다 표 · 강·호수는 민물 표(같은 굴림 하나 · 서버가 정한다)
    const catchAt = (x, y, tag) => {
      F.fishCells.clear();
      const p = mkPlayer(tag); p.x = x; p.y = y;
      H.tryFishCast(p);
      if (!p._fish) return null;
      p._fish.biteAt = Date.now() - 50; p._fish.bit = true;
      const kind = p._fish.sp.kind, est = !!p._fish.sp.estuary, day = p._fish.day, cast = p._fish.species, planKg = p._fish.kg;
      H.tryFishStrike(p);
      const c = p.__last('fish_catch');
      return c ? { item: c.item, kind, est, day, cast, planKg, kg: c.kg } : null;
    };
    const seaGot = [], seaKinds = {};
    for (let i = 0; i < shoreLand.length && seaGot.length < 60; i++) {
      const r = catchAt(shoreLand[i][0], shoreLand[i][1], 'sc' + i);
      if (r && r.kind === 'sea') { seaGot.push(r.item); seaKinds[r.item] = (seaKinds[r.item] || 0) + 1; }
    }
    ok(seaGot.length >= 20, '★전제 — 바다에서 실제로 여러 번 낚았다', `${seaGot.length}마리`);
    ok(seaGot.every((it) => Sea.isFish(it)), '★★⑧ⓔ 바다에서 낚은 것은 **전부 바닷물고기 표**의 종이다', JSON.stringify(seaKinds));
    ok(!seaGot.some((it) => Fresh.isFish(it)), '★★⑧ⓔ 바다에서 **민물고기가 안 나온다**(종전: 바다에서 잉어)');
    const rivers2 = spots.filter((s) => s.sp.kind === 'river').slice(0, 40), lakes2 = spots.filter((s) => s.sp.kind === 'lake').slice(0, 40);
    const freshGot = [], lakeGot = [];
    for (const s of rivers2) { const r = catchAt(s.x, s.y, 'rv' + s.x); if (r && r.kind === 'river') freshGot.push(r.item); }
    for (const s of lakes2) { const r = catchAt(s.x, s.y, 'lk' + s.x); if (r && r.kind === 'lake') lakeGot.push(r.item); }
    ok(freshGot.length >= 10 && lakeGot.length >= 5, '★전제 — 강·호수에서도 실제로 낚았다', `강 ${freshGot.length} · 호수 ${lakeGot.length}`);
    ok(freshGot.every((it) => Fresh.isFish(it)) && lakeGot.every((it) => Fresh.isFish(it)),
      '★★⑧ⓔ 강·호수에서 낚은 것은 **전부 민물고기 표**(NPC 와 같은 표)의 종이다', `${[...new Set(freshGot)].join(' ')} / ${[...new Set(lakeGot)].join(' ')}`);
    ok(!freshGot.concat(lakeGot).some((it) => Sea.isFish(it)), '★★⑧ⓔ 강에서 **바닷물고기(명태)가 안 나온다**(종전: 강에서 명태)');
    const lakePool = new Set(Fresh.poolOf('lake', H.gameDayNow()).map((s) => s.id));
    ok(lakeGot.every((it) => lakePool.has(it)), '⑧ⓔ 호수 칸은 민물 표의 **호소** 갈래에서 뽑는다', [...lakePool].join(' '));
    // ★뽑기가 한 종에 갇히지 않는다 — 풀이 짝수(둘)일 때 굴림의 아랫비트가 비면 하루 내내 한 종만 나온다(1차 판이 그랬다)
    ok(lakePool.size < 2 || new Set(lakeGot).size >= 2, '★⑧ⓔ 풀이 둘 이상이면 **실제로 여러 종**이 나온다(뽑기가 한 종에 갇히지 않는다)',
      `호수 풀 ${lakePool.size} · 나온 종 ${new Set(lakeGot).size} · 강 나온 종 ${new Set(freshGot).size}`);
    // ⓕ 연어는 강어귀 바다에서만(표 `spots: ['mouth']`) — 표가 그 자리를 실제로 가른다
    //   ★[T602] 표에 연어 철(9~11월 회귀)이 섰다 — 그 철 안의 날로 묻는다 · 해역 열쇠는 그 자리 구간(`areaAt` · 끄면 바이옴)
    const Cal = require(path.join(ROOT, 'server', 'calendar.js'));
    const _salR = Sea.rowOf ? Sea.rowOf('salmon') : null;
    const _sd = (Sea.T602_SEA_TABLE && _salR && _salR.months) ? Cal.dayOf(1, _salR.months[0], 15) : 0;
    const _sa = Sea.areaAt ? Sea.areaAt(Z, shoreLand[0][0], shoreLand[0][1]) : Sea.areaOfZone(Z);
    ok(Sea.poolOf(_sa, 'coast', _sd).every((s) => s.id !== 'salmon') && Sea.poolOf(_sa, 'mouth', _sd).some((s) => s.id === 'salmon'),
      '★⑧ⓕ 연어는 **강어귀** 자리 풀에만 든다(해안 풀엔 없다)', `게임일 ${_sd}`);
    ok(!seaGot.includes('salmon') || sps.some((s) => s.spot === 'mouth'), '⑧ⓕ 해안 자리에서 연어가 나왔다면 강어귀 자리가 있어야 한다');
    // ⓕ' 강어귀(민물 쪽) — 해안선 띠 안의 강 칸(바다 곁)은 `estuary`(합류부) · 민물 표의 **하류** 갈래(카드 "민물 = 강·호수·하구")
    const estCells = [];
    { let k = 0;
      each((tx, ty) => {
        if (estCells.length >= 40 || (k++ % 3)) return;
        if (!H.isSeaTileLocal(tx * 32 + 16, ty * 32 + 16)) return;   // 그 띠 칸이 바다여야 곁의 강 칸이 강어귀다
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const fx = (tx + dx) * 32 + 16, fy = (ty + dy) * 32 + 16;
          if (!H.isWaterTileLocal(fx, fy) || H.isSeaTileLocal(fx, fy)) continue;
          const sp = F.spotAt(T, Z, fx, fy, SEA);
          if (sp.kind === 'river') { estCells.push([fx, fy, sp]); break; }
        }
      }); }
    ok(estCells.length > 0, '★전제 — 실지도에 바다와 맞닿은 강 칸(강어귀)이 있다', `${estCells.length}곳`);
    ok(estCells.every(([, , sp]) => sp.estuary === 1 && sp.conflu === 1), '★★⑧ⓕ\' 바다 곁 강 칸은 **강어귀** — 합류부(강×호수 하구와 같은 규칙)',
      `${estCells.filter(([, , sp]) => sp.estuary === 1).length}/${estCells.length}`);
    ok(estCells.every(([fx, fy]) => F.spotAt(T, Z, fx, fy).estuary === undefined), '⑧ⓕ\' 바다 술어 없이 부르면(끔) 강어귀 표식이 없다(종전 자리 그대로)');
    // 서버가 고르는 자리는 사거리 안의 **가장 좋은 칸**이다 — 강어귀 곁엔 더 깊은 바다(역시 합류부 'mouth')가 있어 대개 그쪽을 고른다.
    //   그래서 강어귀 강 칸이 **실제로 골라지는** 선 자리를 찾는다(강어귀 둘레 뭍 칸에서 던져 본다 — 서버 판정 그대로).
    const estGot = [];
    let estStand = 0;
    for (const [fx, fy] of estCells) {
      if (estGot.length >= 12) break;
      for (let dy = -96; dy <= 96 && estGot.length < 12; dy += 32) for (let dx = -96; dx <= 96; dx += 32) {
        const sx = fx + dx, sy = fy + dy;
        if (H.isWaterTileLocal(sx, sy) || H.isRockTileLocal(sx, sy)) continue;
        const tg = H._castTargetFor(Object.assign(mkPlayer('et'), { x: sx, y: sy }));
        if (!tg || tg.sp.kind !== 'river' || !tg.sp.estuary) continue;
        estStand++;
        const r = catchAt(sx, sy, 'es' + sx + '_' + sy);
        if (r && r.kind === 'river' && r.est) estGot.push(r);
        break;
      }
    }
    ok(estGot.length > 0, '★전제 — 서버가 강어귀 강 칸을 실제로 고른 선 자리에서 낚았다', `선 자리 ${estStand} · ${estGot.length}마리`);
    ok(estGot.length > 0 && estGot.every((r) => Fresh.poolOf('lower', r.day).some((s) => s.id === r.item)),
      '★★⑧ⓕ\' 강어귀에서 낚은 민물고기는 **하류** 갈래의 종이다', `${estGot.length}마리 · ${[...new Set(estGot.map((r) => r.item))].join(' ')}`);
    // ⓖ 철 — 달력 정본으로 거른다: 겨울 중류엔 사철 종만, 여름엔 여름 종도(표 `seasons` 그대로)
    const sum = Fresh.poolOf('mid', 120).map((s) => s.id), win = Fresh.poolOf('mid', 300).map((s) => s.id);
    ok(Fresh.seasonOf(120) === 'summer' && Fresh.seasonOf(300) === 'winter', '⑧ⓖ 전제 — 게임일 120 = 여름 · 300 = 겨울(달력 정본)', `${Fresh.seasonOf(120)} · ${Fresh.seasonOf(300)}`);
    //   무는 종은 **던질 때** 정한다(존 `_t593Pick` — 그 종의 kg 가 무게 중앙값) ⇒ 철은 그 함수에 날을 넣어 잰다(같은 함수 · 같은 자리).
    const rv = rivers2[0];
    const rvSp = rv ? F.spotAt(T, Z, rv.x, rv.y, SEA) : null;
    const SR = require(path.join(ROOT, 'server', 'seed-rand.js'));
    const pickN = (day, n) => { const out = []; for (let i = 1; i <= n; i++) { const s = H._t593Pick(rvSp, rv.x, rv.y, SR.seedOf(i, 0, 0, day, i), day); if (s) out.push(s.id); } return out; };
    const wGot = rv ? pickN(300, 200) : [], sGot = rv ? pickN(120, 200) : [];
    ok(wGot.length === 200 && wGot.every((it) => win.includes(it)), '★★⑧ⓖ 겨울 날 강에서 무는 종은 **겨울 종뿐**이다(철 거름)', `${[...new Set(wGot)].join(' ')} ⊂ {${win.join(' ')}}`);
    ok(new Set(sGot).size === sum.length && sGot.every((it) => sum.includes(it)), '★⑧ⓖ 여름 날엔 여름 풀 전부가 문다(풀이 실제로 넓어진다)', `${new Set(sGot).size}/${sum.length}종`);
    ok(sum.length > win.length, '⑧ⓖ 여름 풀이 겨울 풀보다 넓다(철이 실제로 거른다 — 자명 통과 금지)', `여름 ${sum.length} · 겨울 ${win.length}`);
    // ⓖ' 던질 때 정한 종 = 낚인 종 · 그 종 kg 가 무게의 중앙값(미꾸라지가 2kg 으로 낚이지 않는다)
    const recs = [];
    for (let i = 0; i < shoreLand.length && recs.length < 40; i += 3) { const r = catchAt(shoreLand[i][0], shoreLand[i][1], 'kw' + i); if (r) recs.push(r); }
    for (const s of rivers2.concat(lakes2)) { if (recs.length >= 120) break; const r = catchAt(s.x, s.y, 'kr' + s.x); if (r) recs.push(r); }
    ok(recs.length >= 40 && recs.every((r) => r.cast && r.item === r.cast), '★★⑧ⓖ\' 낚인 종 = **던질 때 정한 그 종**이다', `${recs.length}마리`);
    const anchor = (id) => (Sea.isFish(id) ? Sea.kgOf(id) : Fresh.kgOf(id));
    const ratios = recs.map((r) => r.planKg / anchor(r.item)).sort((a, b) => a - b);
    const medR = ratios[Math.floor(ratios.length / 2)];
    ok(medR > 0.5 && medR < 2.5, '★★⑧ⓖ\' 무게의 중앙값이 **그 종의 kg**(표)다 — 무게 ÷ 종 kg 의 중앙 ≈ 자리 크기 배수(1~1.85)', `중앙 ${medR.toFixed(2)} · 표본 ${ratios.length}`);
    const small = recs.filter((r) => anchor(r.item) <= 0.1), big = recs.filter((r) => anchor(r.item) >= 1.5);
    const med = (a) => { const s = a.map((r) => r.planKg).sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : null; };
    ok(small.length > 0 && big.length > 0 && med(small) < med(big), '⑧ⓖ\' 작은 종(표 ≤ 0.1kg)이 큰 종(≥ 1.5kg)보다 가볍게 낚인다', `중앙 ${med(small)} < ${med(big)} (${small.length} · ${big.length}마리)`);
    // ⓗ 손에 든 종이 이름표·말리기 입력에 있다(낚아서 말리는 길이 안 끊긴다)
    const got = [...new Set(seaGot.concat(freshGot, lakeGot))];
    ok(got.every((it) => F.isFish(it)), '★⑧ⓗ 낚은 종이 전부 **말리기 입력**(`FISH_ITEMS`)에 든다', got.join(' '));
    ok(got.every((it) => H.ITEM_LABEL_SERVER[it] && H.ITEM_LABEL_SERVER[it] !== it), '★⑧ⓗ 낚은 종이 전부 **한글 이름표**가 있다', got.map((it) => H.ITEM_LABEL_SERVER[it]).join(' '));

    // ═══ ⑨ [T602] 바다 표 = T592 고증 — 배 필요 종은 해안 표 밖 · 해역(해안 구간)·달·kg · 새 어종 일곱(기본 끔) ═══
    //   ★하네스는 표를 옮겨 적지 않는다 — 고증 문서(`설계/고증_바닷물고기.md`)의 줄을 **읽어** 코드 표(`seafish.TABLE`)와 맞댄다.
    say('\n⑨ [T602] 바다 표 = T592 고증(배 필요 뺌 · 해역 · 달 · kg · 새 어종 끔)');
    const { execFileSync } = require('child_process');
    const SP = require(path.join(ROOT, 'server', 'specialty.js'));
    const RP = require(path.join(ROOT, 'server', 'region-profiles.js'));
    ok(Sea.T602_SEA_TABLE === true && Sea.T602_GRADE === true && Sea.T602_NEW_FISH === false,
      '★⑨ 손잡이 — 표 `T602_SEA_TABLE` 기본 **켬** · 흔함 가중 `T602_GRADE` 켬 · 새 어종 `T602_NEW_FISH` 기본 **끔**', `${Sea.T602_SEA_TABLE} · ${Sea.T602_GRADE} · ${Sea.T602_NEW_FISH}`);
    // ⓐ 고증 문서 대조 — 줄마다 kg(보통 구간 · 큰 것) · 철(월) · kcal/100g
    const DOC = fs.readFileSync(path.join(ROOT, '설계', '고증_바닷물고기.md'), 'utf8').split('\n');
    const docRow = (r) => DOC.find((l) => l.startsWith(`| ${r.id} |`) || (r.ko && l.startsWith(`| **${r.ko}** |`)));
    const monthsOf = (cell) => {
      const out = new Set();
      for (const m of cell.matchAll(/(\d+)~(\d+)월/g)) { let a = +m[1]; const b = +m[2]; for (let k = 0; k < 12; k++) { out.add(a); if (a === b) break; a = a % 12 + 1; } }
      for (const m of cell.matchAll(/(\d+(?:,\d+)+)월/g)) for (const x of m[1].split(',')) out.add(+x);
      return out.size ? [...out].sort((a, b) => a - b) : null;
    };
    const asSet = (a) => (a ? a.slice().sort((x, y) => x - y).join(',') : '');
    let docN = 0, docBad = [];
    for (const r of Sea.TABLE) {
      const line = docRow(r); if (!line) { docBad.push(`${r.id}:줄 없음`); continue; }
      docN++;
      const c = line.split('|').map((x) => x.trim());
      const off = c[1].startsWith('**') ? 0 : 1;   // ⓐ 줄은 id·ko 두 칸 · ⓑ 줄은 이름 한 칸
      const kgCell = c[2 + off], monCell = c[5 + off] || '', kcCell = c[6 + off] || '';
      const km = /(\d+(?:\.\d+)?)~(\d+(?:\.\d+)?)/.exec(kgCell), bm = /·(\d+(?:\.\d+)?)\+?\(큰 것/.exec(kgCell);
      const kg = km ? [+km[1], +km[2]] : null, big = bm ? +bm[1] : null;
      if (JSON.stringify(kg) !== JSON.stringify(r.kg)) docBad.push(`${r.id} kg ${JSON.stringify(kg)}≠${JSON.stringify(r.kg)}`);
      if (big !== r.big) docBad.push(`${r.id} 큰 것 ${big}≠${r.big}`);
      if (asSet(monthsOf(monCell)) !== asSet(r.months)) docBad.push(`${r.id} 철 ${asSet(monthsOf(monCell))}≠${asSet(r.months)}`);
      const kc = /\*\*~?(\d+)\*\*/.exec(kcCell);
      if ((kc ? +kc[1] : null) !== r.kcal100) docBad.push(`${r.id} kcal ${kc ? kc[1] : null}≠${r.kcal100}`);
    }
    ok(Sea.TABLE.length === 25 && docN === 25 && docBad.length === 0, '★★⑨ⓐ 코드 표 25줄 = 고증 문서 25줄 — kg(보통 구간·큰 것)·철(월)·kcal/100g 이 **글자 그대로**', docBad.join(' / ') || `${docN}줄`);
    const marine = Object.keys(SP.RESOURCES).filter((k) => SP.RESOURCES[k].category === 'marine').sort();
    const tblOld = Sea.TABLE.filter((r) => !r.ko).map((r) => r.id).sort();
    ok(JSON.stringify(marine) === JSON.stringify(tblOld), '⑨ⓐ 표의 ⓐ 17줄 = 지금 세계의 marine 품목 그대로(빠짐·덤 0)', `${tblOld.length}줄`);
    ok(Sea.TABLE.every((r) => !r.areas || Object.values(r.areas).every((g) => g === null || Sea.GRADES.includes(g))), '⑨ⓐ 해역 칸은 T592 단계 낱말(많음·있음·드묾)이나 미확인(null)뿐이다');
    // ⓑ 해안 표 — 배 필요 종은 빠진다(품목은 그대로) · 손 채집·민물 겹침·미확인도 낚싯대 표 밖
    const boat = Sea.TABLE.filter((r) => r.gear === 'boat').map((r) => r.id);
    ok(['pollock', 'cod', 'lobster', 'skipjack'].every((id) => boat.includes(id)) && boat.every((id) => !Sea.isFish(id)),
      '★★⑨ⓑ **배 필요** 종(명태·대구·바닷가재·가다랑어)은 해안 표 밖이다(캐논 "배 없음")', boat.join(' '));
    ok(['pollock', 'cod', 'lobster'].every((id) => SP.RESOURCES[id]), '⑨ⓑ 그 품목은 **그대로 있다**(거래·곳간으로는 돈다)');
    ok(Sea.ids().every((id) => Sea.rowOf(id).gear === 'rod') && !Sea.ids().some((id) => ['oyster', 'abalone', 'seaweed', 'trout', 'carp', 'murex_shell'].includes(id)),
      '⑨ⓑ 해안 표 = 낚싯대 줄(`rod`)뿐 — 손 채집(갯벌)·민물 겹침·미확인은 안 든다', Sea.ids().join(' '));
    ok(Sea.ids().length === 8 && !Sea.ids().some((id) => Sea.NEW_IDS.includes(id)), '★⑨ⓑ 기본 해안 표 **8종**(T593 열 종 − 배 필요 둘) · 새 어종 0', `${Sea.ids().length}종`);
    const seaCatch = seaGot.length;
    ok(seaCatch >= 20 && !seaGot.some((it) => boat.includes(it)), '★★⑨ⓑ 실제로 해안에서 낚아도 **명태·대구가 안 나온다**(서버 던짐 그대로)', `${seaCatch}마리 · ${JSON.stringify(seaKinds)}`);
    // ⓒ 해역 = 해안 구간(T588 정본 `SECTIONS`) — 한반도 남변 세 몫 = 서·남·동해 · 닛폰 남변 두 몫·동변 · 중원 = 표 밖
    const ZC = require(path.join(ROOT, 'server', 'zone-config.js')).ZONES;
    const at = (z, fx, fy) => Sea.areaAt(z, ZC[z].zoneWidth * fx, ZC[z].zoneHeight * fy);
    const secs = [at('hanbando', 1 / 6, 0.999), at('hanbando', 0.5, 0.999), at('hanbando', 5 / 6, 0.999), at('nippon', 0.25, 0.999), at('nippon', 0.75, 0.999), at('nippon', 0.999, 0.4), at('jungwon_s', 0.999, 0.5)];
    ok(JSON.stringify(secs) === JSON.stringify([['W'], ['S'], ['E'], ['K', 'E'], ['T'], ['P'], null]),
      '★★⑨ⓒ 해역 = 그 자리의 해안 구간 — 한반도 서·남·동해 · 닛폰 대한해협·동해 쪽 / 세토 / 태평양 쪽 · 중원(황해) = 표 밖', JSON.stringify(secs));
    ok(seaGot.length > 0 && shoreLand.slice(0, 60).every(([x, y]) => Array.isArray(Sea.areaAt(Z, x, y))), '⑨ⓒ 한반도 해안 물가는 전부 해역이 있다(구간 밖 0)');
    // ⓓ 흔함 — 단계 = 존 특산 프로필의 단계 수(LV) · 고르게면 옛 해시 그대로
    const SA = at('hanbando', 0.5, 0.999), WA = at('hanbando', 1 / 6, 0.999), d0 = H.gameDayNow();
    const share = (area, id, n) => { let k = 0; for (let i = 0; i < n; i++) { const s = Sea.pick(area, 'coast', d0, (Math.imul(i + 1, 0x9e3779b1) ^ 0x51ed27) >>> 0); if (s && s.id === id) k++; } return k / n; };
    const poolS = Sea.poolOf(SA, 'coast', d0), wS = poolS.map((s) => Sea.weightOf(s, SA)), expA = RP.LV['많음'] / wS.reduce((a, b) => a + b, 0);
    const gotA = share(SA, 'anchovy', 20000);
    ok(Sea.gradeOf(poolS.find((s) => s.id === 'anchovy'), SA) === '많음' && Math.abs(gotA - expA) < 0.02,
      '★★⑨ⓓ 남해 해안에선 **멸치(많음)** 가 단계 수만큼 더 문다(많음 26 · 있음 = 보통 12.5 — region-profiles LV)', `멸치 몫 ${(gotA * 100).toFixed(1)}% · 기대 ${(expA * 100).toFixed(1)}% · 풀 ${poolS.length}`);
    let same = 0; const poolW = Sea.poolOf(WA, 'coast', d0);
    for (let i = 0; i < 2000; i++) { const h = (Math.imul(i + 7, 0x85ebca6b) ^ 0x1234) >>> 0, a = Sea.pick(WA, 'coast', d0, h), b = Fresh.pickFrom(poolW, d0, h, undefined, (id) => poolW.find((s) => s.id === id)); if (a && b && a.id === b.id) same++; }
    ok(same === 2000, '★⑨ⓓ 서해 해안(풀이 다 "보통")은 **옛 해시 그대로** — 가중이 고르게면 고르게 뽑기와 같은 종(2000/2000)', `${same}/2000`);
    const flat = JSON.parse(execFileSync(process.execPath, ['-e',
      `const S=require(${JSON.stringify(path.join(ROOT, 'server', 'seafish.js'))});const a=${JSON.stringify(SA)};let k=0;for(let i=0;i<20000;i++){const s=S.pick(a,'coast',${d0},(Math.imul(i+1,0x9e3779b1)^0x51ed27)>>>0);if(s&&s.id==='anchovy')k++;}process.stdout.write(JSON.stringify({g:S.T602_GRADE,k:k/20000,n:S.poolOf(a,'coast',${d0}).length}));`],
      { env: Object.assign({}, process.env, { T602_GRADE: '0' }), stdio: 'pipe' }).toString());
    ok(flat.g === false && Math.abs(flat.k - 1 / flat.n) < 0.02, '⑨ⓓ 곁가지 `T602_GRADE=0` 이면 남해도 **고르게**', `멸치 ${(flat.k * 100).toFixed(1)}% ≈ 1/${flat.n}`);
    // ⓔ 철 = 달(달력 정본) — 연어는 9~11월 강어귀에만
    const salMonths = []; for (let m = 1; m <= 12; m++) { const d = Cal.dayOf(1, m, 15); if (Sea.poolOf(SA, 'mouth', d).some((s) => s.id === 'salmon')) salMonths.push(m); }
    ok(JSON.stringify(salMonths) === JSON.stringify(Sea.rowOf('salmon').months.slice().sort((a, b) => a - b)), '★⑨ⓔ 연어가 무는 달 = 표의 철(9~11월 회귀 · 달력 정본 `dateOf`)', salMonths.join(','));
    ok([1, 4, 7, 10].every((m) => Sea.poolOf(SA, 'coast', Cal.dayOf(1, m, 15)).length > 0), '⑨ⓔ 어느 달이든 해안 풀이 빈 적 없다(철이 미확인인 종은 사철)');
    // ⓕ kg = 보통 구간의 중앙(민물 표 규약) — 그 kg 가 무게의 중앙값(⑧ⓖ' 가 같은 표로 잰다)
    ok(Sea.ids().every((id) => { const r = Sea.rowOf(id); return Math.abs(Sea.kgOf(id) - (r.kg[0] + r.kg[1]) / 2) < 1e-9; }), '⑨ⓕ kg = T592 "보통" 구간의 중앙', Sea.ids().map((id) => `${id} ${Sea.kgOf(id)}`).join(' · '));
    // ⓖ 새 어종 일곱 — 기본 끔이면 **아무 데도 없다** · 켜면 품목(형제 펴기)·이름표·열량·해안 표·말리기 입력에 같이 선다
    const K = require(path.join(ROOT, 'server', 'kcal.js'));
    ok(Sea.NEW_IDS.length === 7 && Sea.NEW_IDS.every((id) => !SP.RESOURCES[id] && !(id in K.KCAL_PER_KG) && !F.isFish(id) && !Sea.isFish(id)),
      '★★⑨ⓖ 끔(기본) — 새 어종 일곱은 품목표·열량표·말리기 입력·해안 표 어디에도 없다', Sea.NEW_IDS.join(' '));
    const on = JSON.parse(execFileSync(process.execPath, ['-e',
      `const R=(p)=>require(${JSON.stringify(ROOT)}+'/server/'+p);const SP=R('specialty'),K=R('kcal'),S=R('seafish'),F=R('fishing'),W=R('weights'),IL=R('itemlabel');const L=IL.itemLabels({},{});` +
      `process.stdout.write(JSON.stringify(S.NEW_IDS.map((id)=>({id,res:SP.RESOURCES[id]||null,kc:K.KCAL_PER_KG[id]||0,kg:W.kgOf(id),fish:F.isFish(id),sea:S.isFish(id),label:L[id]||null,seaKg:S.kgOf(id)}))));`],
      { env: Object.assign({}, process.env, { T602_NEW_FISH: '1' }), stdio: 'pipe' }).toString());
    const SIB = { red_seabream: 'salmon', sea_bass: 'salmon', mullet: 'pollock', black_porgy: 'pollock', rockfish: 'herring', horse_mackerel: 'herring', mackerel: 'herring' };
    ok(on.length === 7 && on.every((o) => o.res && o.res.ko === Sea.rowOf(o.id).ko && ['weight', 'baseValue', 'utility', 'category', 'harvest'].every((k) => o.res[k] === SP.RESOURCES[SIB[o.id]][k])
      && JSON.stringify(o.res.contributes) === JSON.stringify(SP.RESOURCES[SIB[o.id]].contributes)),
      '★★⑨ⓖ 켜면 일곱이 **품목**으로 선다 — 무게·값·효용·기여 = 형제 그대로(T574 문법 · 새 수 0 · 재민 판정 표)', on.map((o) => `${o.res && o.res.ko}=${SIB[o.id]}`).join(' '));
    const kcExp = (o) => { const r = Sea.rowOf(o.id); return r.kcal100 ? Math.round(r.kcal100 * 10 * 0.55) : K.KCAL_PER_KG[SIB[o.id]]; };
    ok(on.every((o) => o.kc === kcExp(o)) && Math.round(900 * 0.55) === K.KCAL_PER_KG.fish,
      '★⑨ⓖ 켜면 열량 줄 = T592 살 kcal/100g × 10 × 가식부 0.55(일반 생선 줄 `fish` 495 = 900 × 0.55 · 미확인 감성돔 = 형제 줄)', on.map((o) => `${o.id} ${o.kc}`).join(' · '));
    ok(on.every((o) => o.fish && o.sea && o.label === Sea.rowOf(o.id).ko && Math.abs(o.seaKg - (Sea.rowOf(o.id).kg[0] + Sea.rowOf(o.id).kg[1]) / 2) < 1e-9),
      '⑨ⓖ 켜면 해안 표·말리기 입력·한글 이름표에 같이 들고 kg = T592 보통 구간 중앙', on.map((o) => `${o.label} ${o.seaKg}`).join(' · '));
    // ⓗ 끄면(`T602_SEA_TABLE=0`) T593 표 글자 그대로
    const off602 = JSON.parse(execFileSync(process.execPath, ['-e',
      `const S=require(${JSON.stringify(path.join(ROOT, 'server', 'seafish.js'))});process.stdout.write(JSON.stringify({ids:S.ids(),area:S.areaAt('hanbando',10,10),knob:S.T602_SEA_TABLE,mouthWinter:S.poolOf(S.areaAt('hanbando',10,10),'mouth',300).map((s)=>s.id)}));`],
      { env: Object.assign({}, process.env, { T602_SEA_TABLE: '0' }), stdio: 'pipe' }).toString());
    ok(off602.knob === false && off602.ids.join(' ') === 'pollock cod herring sardine anchovy salmon octopus squid crab shrimp' && off602.area === 'forest' && off602.mouthWinter.length === 10,
      '★★⑨ⓗ 끄면 T593 표 그대로 — 열 종(명태·대구 포함) · 해역 열쇠 = 바이옴 · 철 빈칸(겨울 강어귀에도 열 종)', `${off602.ids.length}종 · ${off602.area}`);
  }

  // ═══ ⑩ [T609] 민물 표 = T603(손잡이 끔) · 큰 종 창 안 셋(손잡이 끔) ═══
  say('\n⑩ [T609] 민물 표 = T603 · 큰 종 창 안(민물 표는 끔 기본 · 큰 종 창은 T2470 부터 a 기본)');
  {
    const { execFileSync } = require('child_process');
    const Fresh = require(path.join(ROOT, 'server', 'freshfish.js'));
    const ks = [undefined, '', 'x', '0', 'a', 'b', 'c'].map((v) => { const env = Object.assign({}, process.env); delete env.T609_BIG_WINDOW; if (v !== undefined) env.T609_BIG_WINDOW = v;
      return execFileSync(process.execPath, ['-e', `const F=require(${JSON.stringify(path.join(ROOT, 'server', 'fishing.js'))});process.stdout.write(String(F.T609_BIG_WINDOW)+':'+F.windowFor(2.5,2.5)+':'+F.fightMsFor(2.5))`], { env, stdio: 'pipe' }).toString(); });
    ok(Fresh.T609_FRESH_TABLE === false && F.T609_BIG_WINDOW === null && ks.slice(0, 3).every((k) => k === 'a:350:750') && ks[3] === 'null:111:0' && ks[4] === ks[0] && ks[5].startsWith('b:') && ks[6].startsWith('c:'),
      '★★⑩ `T609_BIG_WINDOW` 기본 = **a**(잉어 2.5 kg 창 350 ms + 끌어올리기 750 ms) · `0` 만 끔(111 ms · 싸움 없음 = 종전) · 민물 표는 끔', ks.join(' '));
    // ⓐ 끔 = 지금 표 글자 그대로 — 존을 넘겨도 안 읽는다 · 계획에 싸움 칸이 없다 · 창 = 지금 식
    const offPool = Fresh.poolOf('lake', 120, 'nippon').map((s) => s.id).join(' ');
    ok(offPool === Fresh.poolOf('lake', 120).map((s) => s.id).join(' ') && offPool.includes('snakehead'), '⑩ⓐ 끄면 존을 넘겨도 풀이 같다(열도 가물치 그대로 · 옛 줄)', offPool);
    const rr = (() => { let k = 7; return () => { k = (k * 1103515245 + 12345) & 0x7fffffff; return k / 0x7fffffff; }; })();
    const pls = [0.05, 0.3, 1, 2, 3.5, 9].map((k0) => F.plan({ water: true, kind: 'lake', depth01: 0.6, seam01: 0, flow01: 0, conflu: 0 }, 1, 0, rr, k0));
    ok(pls.every((q) => !('fightMs' in q) && q.windowMs === F.windowMsFor(q.kg)) && [0.02, 0.5, 1, 2.9, 7].every((k) => F.windowFor(k, 2) === F.windowMsFor(k)),
      '★⑩ⓐ 끄면 창 = 지금 식(`windowMsFor`) · 계획에 싸움 칸 없음', pls.map((q) => `${q.kg}kg ${q.windowMs}`).join(' · '));
    // ⓑ T603 표(켬 판 정의) — 바뀐 칸은 구간 넷 + 열도 가물치뿐 · 철·kg 은 한 글자도 안 바뀐다 · 새 후보는 표만
    const S0 = new Map(Fresh.SPECIES.map((s) => [s.id, s])), S9 = Fresh.SPECIES_T609;
    const chg = S9.filter((s) => JSON.stringify(s.waters) !== JSON.stringify(S0.get(s.id).waters)).map((s) => s.id).sort();
    ok(JSON.stringify(chg) === JSON.stringify(['barbel', 'catfish', 'minnow', 'snakehead']) && S9.every((s) => s.t603),
      '★⑩ⓑ 켬 판 표 — 구간이 바뀐 종 = 메기·가물치·누치·피라미(T603 이 채운 8/10 중 넷) · 열 종 전부 T603 칸 표시', chg.join(' '));
    ok(S9.every((s) => s.kg === S0.get(s.id).kg && JSON.stringify(s.seasons) === JSON.stringify(S0.get(s.id).seasons)),
      '⑩ⓑ 철·kg 은 **바뀜 0**(T603: 일치 셋 · 산란기만 둘 · 금어기 · 미확인 — kg 은 길이만)');
    ok(S9.filter((s) => s.noZones).map((s) => s.id + ':' + s.noZones.join(',')).join(' ') === 'snakehead:nippon', '★⑩ⓑ 열도(닛폰)에서 빠지는 종 = 가물치 하나(근대 도입 — T603 §3 확실)');
    ok(Fresh.CANDIDATES.length === 5 && Fresh.CANDIDATES.every((c) => !Fresh.isFish(c.id) || c.id === 'trout') && Fresh.ids().length === 10,
      '⑩ⓑ 새 후보 다섯은 **표만**(민물 풀·품목 0 — 송어는 특산 품목이 이미 있다)', Fresh.CANDIDATES.map((c) => c.ko).join(' · '));
    const on = JSON.parse(execFileSync(process.execPath, ['-e',
      `const F=require(${JSON.stringify(path.join(ROOT, 'server', 'freshfish.js'))});const P=(w,d,z)=>F.poolOf(w,d,z).map((s)=>s.id);` +
      `let sn=0;for(let i=0;i<3000;i++){const s=F.pick('lake',120,(Math.imul(i+1,0x9e3779b1)^0x5bd1e995)>>>0,undefined,'nippon');if(s&&s.id==='snakehead')sn++;}` +
      `process.stdout.write(JSON.stringify({k:F.T609_FRESH_TABLE,lakeN:P('lake',120,'nippon'),lakeH:P('lake',120,'hanbando'),midH:P('mid',120,'hanbando'),lowH:P('lower',120,'hanbando'),winter:P('mid',300,'hanbando'),sn}));`],
      { env: Object.assign({}, process.env, { T609_FRESH_TABLE: '1' }), stdio: 'pipe' }).toString());
    ok(on.k === true && !on.lakeN.includes('snakehead') && on.lakeH.includes('snakehead') && on.sn === 0,
      '★★⑩ⓒ 켜면 **닛폰 호수엔 가물치가 없다**(풀 · 뽑기 3000번 0) · 한반도엔 그대로', `닛폰 ${on.lakeN.join(' ')} / 한반도 ${on.lakeH.join(' ')}`);
    ok(on.lakeH.includes('catfish') && on.midH.includes('snakehead') && on.lowH.includes('minnow') && JSON.stringify(on.winter) === JSON.stringify(['crucian']),
      '⑩ⓒ 켜면 메기가 호수에 · 가물치가 강(중류)에 · 피라미가 하류(강어귀)에 든다 · 겨울 강은 그대로 붕어만', `호수 ${on.lakeH.join(' ')} · 하류 ${on.lowH.join(' ')}`);
    // ⓓ 큰 종 창 안 셋(같은 함수 · 모드를 넘겨 잰다) — 하한 붙음 · 싸움 길이
    const kgs = [0.015, 0.2, 0.75, 1, 1.5, 2.5, 3.5, 6, 12];
    const floorOf = (m) => kgs.filter((k) => F.windowFor(k, 2.5, m) <= F.CFG.WIN_MIN_MS).length;
    ok(floorOf(null) > 0 && floorOf('a') === 0 && floorOf('b') === 0, '★★⑩ⓓ 안 a·b 는 **하한(90ms) 붙음 0**(지금 식은 큰 종이 붙는다)', `지금 ${floorOf(null)} · a ${floorOf('a')} · b ${floorOf('b')} · c ${floorOf('c')} (/${kgs.length})`);
    ok(kgs.every((k) => F.windowFor(k, 2.5, 'a') === F.windowMsFor(Math.min(k, 1)) && F.fightMsFor(k, 'a') === (k > 1 ? Math.round(F.CFG.WIN_AT_1KG * (Math.pow(k, F.CFG.WIN_POW) - 1)) : 0)),
      '⑩ⓓ 안 a — 1kg 위는 창이 기준점(350ms)에서 멈추고 넘는 무게는 싸움(`WIN_AT_1KG × (kg^WIN_POW − 1)` · 1kg 에서 0)', kgs.map((k) => `${k}:${F.windowFor(k, 2.5, 'a')}/${F.fightMsFor(k, 'a')}`).join(' '));
    ok(kgs.every((k) => F.windowFor(k, 2.5, 'b') === F.CFG.WIN_AT_1KG && F.fightMsFor(k, 'b') === Math.round(F.CFG.WIN_AT_1KG * Math.pow(k, F.CFG.WIN_POW))),
      '⑩ⓓ 안 b — 창은 무게와 무관한 `WIN_AT_1KG` · 무게는 싸움에만(`WIN_AT_1KG × kg^WIN_POW`)');
    ok(kgs.every((k) => F.windowFor(k, 2.5, 'c') === F.windowMsFor(k / 2.5) && F.fightMsFor(k, 'c') === 0) && F.windowFor(3, undefined, 'c') === F.windowMsFor(3),
      '⑩ⓓ 안 c — 창 = 그 종의 보통 크기에 견준 몸집(kg ÷ 종 kg)으로 지금 식 · 싸움 없음 · 종 kg 없으면 지금 식');
    // ⓔ 싸움 단계 — 기본(손잡이 안 줌 = a)으로 같은 서버를 띄워 건다 → 끌어올린다 → 손에 든다(하위 판 · 같은 하네스 파일)
    let sub = null;
    try {
      const raw = execFileSync(process.execPath, [__filename], { env: (() => { const e = Object.assign({}, process.env, { T609_SUB: 'fight' }); delete e.T609_BIG_WINDOW; delete e.T2464_FISH_MIX; return e; })(), stdio: 'pipe', timeout: 240000 }).toString();
      sub = JSON.parse(raw.slice(raw.lastIndexOf('@@') + 2));
    } catch (e) { sub = { err: String(e.message || e).slice(0, 200) }; }
    ok(sub && sub.knob === 'a' && sub.cast && sub.state === 'fight' && sub.fightState === 'fight' && sub.fightNotice && sub.fightMs === F.fightMsFor(3, 'a'),
      '★★⑩ⓔ 켜면(a) 창 안에 채도 바로 안 들고 **싸움 단계**로 간다(3kg → 끌어올리기 ' + (sub && sub.fightMs) + 'ms)', JSON.stringify(sub && { state: sub.state, fightMs: sub.fightMs, windowMs: sub.windowMs, err: sub.err }));
    ok(sub && sub.busy && !sub.early && sub.caught && sub.after === null && sub.inv === 1 && !!sub.big && !sub.big.includes('*'),
      '★⑩ⓔ 싸움 중엔 새로 못 던지고 · 끝나기 전엔 안 들고 · 끝나면 **손에 든다**(인벤 +1 · 상태 비움)', JSON.stringify(sub && { busy: sub.busy, early: sub.early, item: sub.item, kg: sub.kg, big: sub.big }));
  }

  say(`\n=== ${pass + fail}건 중 PASS ${pass} · FAIL ${fail} ===\n`);
  for (const f of [TMP, TMP + '-wal', TMP + '-shm']) { try { fs.unlinkSync(f); } catch (e) {} }
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
