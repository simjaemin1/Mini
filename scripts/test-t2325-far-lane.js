#!/usr/bin/env node
// @regress
// @bait 1
// === scripts/test-t2325-far-lane.js — 칸 물음 줄: 먼 찾기가 걸린 물음과 나머지를 두 줄로 번갈아 (T2325) ====
// ★왜 [지시 T2325] T2322 가 칸 물음 줄(`_t2262Q`)을 물음 하나하나 조각마다 번갈아 돌게 했더니(짧은 물음은 빨라짐) 켠 겨울(`T2261_BERRY_SEASON=1` · 날 319)의
//   먼 찾기(잔가지 · 갈대 — 155걸음 앞 찾기가 비면 650걸음 이어 찾기)가 조각을 1 ÷ 줄 길이만 받았다 — 손님 셋의 먹을 것 "없음" 찾기가 답 받으면 1초 뒤 또 물어 늘 줄에 있다.
//   판 a1 임업1: 「재료 자리를 찾고 있습니다」 332초(갈대 답 382초) · 같은 세계 같은 자리 계측(`계측/T2325_2026-12-21/farprobe.js`) 몫 0.27.
//   → 먼 찾기가 걸린 물음(`q.farLane` · 켬 · 철 밖 · 잔가지 · 갈대)의 줄과 나머지 줄을 조각마다 번갈아(`_t2325Front`) — 줄 안 차례 · 틱 몫 · 답의 값 그대로.
// 존 아이 · 새 세계(철 밖 달) · 마을 쉼터 문 앞 손님:
//   ① 켬: 갈대 먼 찾기 한 손님 + 먹을 것 "없음"(긴 찾기) 세 손님(답 받으면 30틱 뒤 또 물음)을 함께 → 갈대 물음이 받은 조각 ÷ 줄에 있던 틱 ≥ 0.45(두 줄 번갈아 = ½)
//   ② 켬: 그 갈대 답 = 혼자 물은 답(ok · far · 걸음 · 끝 칸 · 쪽)
//   ③ 켬: 먹을 것 답이 다 혼자 물은 답과 같음 · 갈대 물음이 줄에 있는 동안 세 손님 다 먹을 것 답을 받음(굶김 0)
//   ④ 끔(`T2261_BERRY_SEASON=0`): 먼 줄 물음 0(`farLane` · `far` 둘 다) — 줄 차례 종전 그대로
// 미끼: ㉠ `_t2325Front()` 부름을 뺌(T2322 꼴 — 물음마다 번갈아) → ① 빨강
'use strict';
if (require.main === module) require('./lib-port').noCentral();
const path = require('path');
const fs = require('fs');
const { spawnSync } = require('child_process');
const LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..');
const ZFILE = path.join(ROOT, 'server', 'zone.js');
// ★[T2406] 먹을 것 세 손님은 답을 받은 틱에 바로 또 묻는다 — 줄에 늘 넷이 있어 몫이 줄 차례만 따른다(켬 ½ · 미끼 ¼). 종전(30틱 쉼)은 빠른 기계에서 먹을 것 물음이
//   적은 틱에 끝나 줄이 비는 틱이 늘었고, 그 틱의 조각을 갈대가 다 받아 미끼 몫이 0.45 를 넘었다(CI 9판에 3판 · 0.453 ~ 0.463).
//   다시 만들기: `T2325_GAP=30 T2325_TICK_MS=4`(쉼 되살림 · 두 배 빠른 기계 흉내)
// ★[T2489] 일 시계 — 줄을 도는 동안(`_t2262Tick` 안)만 `process.hrtime` 이 "부른 번마다 0.7 µs"로 간다(찾기는 칸마다 한 번 부른다 · T2450 꼴). 종전은 진짜 2 ms 몫이라
//   줄에 있던 틱 수가 기계 빠르기를 따랐다(이 상자 229틱 ↔ 네 배 빠르면 60틱 밑 = [전제] 빨강). 종전 꼴: `T2325_REAL=1`.
const GAP = +(process.env.T2325_GAP || 0), TICK_MS = +(process.env.T2325_TICK_MS || 2);
const BAITS = { b1: [['    _t2325Front();\n', '']] };

async function child(arm) {
  const TMP = path.join(require('./lib-tmp').dir('t2325'), `w-${arm}-${process.pid}.db`);
  Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require('./lib-port').port(39993)), DB_PATH: TMP, ENABLE_VILLAGES: '1', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', T2261_BERRY_SEASON: '1' });
  if (arm === 'off') process.env.T2261_BERRY_SEASON = '0';
  const pairs = BAITS[arm];
  if (pairs) {
    const Module = require('module'), _c = Module.prototype._compile;
    Module.prototype._compile = function (content, filename) {
      if (filename === ZFILE) for (const [a, b] of pairs) { if (LB.count(content, a) !== 1) { process.stdout.write('@@' + JSON.stringify({ err: 'bait ' + a.slice(0, 40) }) + '\n'); process.exit(3); } content = content.split(a).join(b); }
      return _c.call(this, content, filename);
    };
  }
  const _l = console.log; console.log = () => {}; console.warn = () => {}; console.error = () => {};
  const Zone = require(ZFILE); console.log = _l;
  const H = Zone.__testBind(), SV = H.SimVillages;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const out = {};
  const mk = (id) => { const got = []; return { id, got, g: { playerId: id, id, name: id, x: 0, y: 0, isNpc: false, hunger: 30, thirst: 60, hp: 100, maxHp: 100, inventory: {}, toolItems: [], ws: { readyState: 1, send: (s) => got.push(JSON.parse(s)) } } }; };
  const G = ['t2325-r', 't2325-f1', 't2325-f2', 't2325-f3'].map(mk);
  const clr = (o, k) => { H._t2262Last.delete(o.g.playerId + '|' + k); H._t2315Hold.delete(o.g.playerId + '|' + k); };
  const put = (o, x, y) => { o.g.x = x; o.g.y = y; H._t2182Wake(x, y); };
  const HR = process.hrtime, CALL_NS = 700, REAL = process.env.T2325_REAL === '1'; let ns = 0;
  const clk = (p) => { ns += CALL_NS; const t = [Math.floor(ns / 1e9), ns % 1e9]; if (!p) return t; let a = t[0] - p[0], b = t[1] - p[1]; if (b < 0) { a--; b += 1e9; } return [a, b]; };
  clk.bigint = HR.bigint;
  const turn = (ms) => { if (REAL) return H._t2262Tick(ms); process.hrtime = clk; try { H._t2262Tick(ms); } finally { process.hrtime = HR; } };
  const pick = (a) => a && { ok: a.ok, far: !!a.far, steps: a.steps, ex: a.ex, ey: a.ey, dir: a.dir, gx: a.gx, gy: a.gy };
  const alone = (o, kind) => { clr(o, kind); const n0 = o.got.length; H._t2262Ask(o.g, { kind }); let t = 0; for (; t < 400000 && H._t2262Q.length; t++) turn(2); return { a: pick(o.got.slice(n0).filter((m) => m.type === 'reach_hint' && m.kind === kind).pop()), ticks: t }; };
  try {
    for (let k = 0; k < 12; k++) { const r = H._shelterBackfill(); if (!(r.left > 0)) break; await sleep(600); }
    const all = (SV.clientVillages() || []).filter((v) => { try { return !!SV.shelterOf(v.id); } catch (e) { return false; } });
    for (const v of all) { const sh = SV.shelterOf(v.id); H._t2182Wake(sh.x, sh.y); }
    for (const o of G) H.players.set('sess-' + o.id, o.g);
    out.farMonth = !!H._t2261Off({ type: 'berry_bush' });
    if (arm === 'off') {
      //   ④ 끔: 갈대 · 잔가지 · 먹을 것을 함께 물어 줄에 든 물음의 먼 줄 표지를 셈(틱마다)
      let lane = 0, seen = 0;
      for (const v of all.slice(0, 12)) {
        const sh = SV.shelterOf(v.id);
        for (const o of G) put(o, sh.x, sh.y);
        clr(G[0], 'reed'); clr(G[1], 'twig'); clr(G[2], 'food');
        H._t2262Ask(G[0].g, { kind: 'reed' }); H._t2262Ask(G[1].g, { kind: 'twig' }); H._t2262Ask(G[2].g, { kind: 'food' });
        for (let t = 0; t < 400000 && H._t2262Q.length; t++) { for (const q of H._t2262Q) { seen++; if (q.farLane || q.far) lane++; } turn(2); }
      }
      out.off = { lane, seen };
    } else {
      //   갈대 먼 찾기 마을 하나 · 먹을 것 "없음"(긴 찾기) 마을 셋
      const R = G[0], F = G.slice(1);
      let rv = null; const fv = [];
      for (const v of all) {
        const sh = SV.shelterOf(v.id);
        if (!rv) { put(R, sh.x, sh.y); const A = alone(R, 'reed'); if (A.a && A.a.ok && A.a.far) { rv = { name: v.name, x: sh.x, y: sh.y, A }; continue; } }
        if (fv.length < 3) { const o = F[fv.length]; put(o, sh.x, sh.y); const A = alone(o, 'food'); if (A.a && A.a.ok === false && A.ticks >= 6) fv.push({ name: v.name, x: sh.x, y: sh.y, A }); }
        if (rv && fv.length >= 3) break;
      }
      out.pick = { reed: rv && { name: rv.name, ticks: rv.A.ticks, steps: rv.A.a.steps }, food: fv.map((f) => ({ name: f.name, ticks: f.A.ticks })) };
      if (rv && fv.length >= 3) {
        put(R, rv.x, rv.y); fv.forEach((f, i) => put(F[i], f.x, f.y));
        clr(R, 'reed'); for (const o of F) clr(o, 'food');
        const nr = R.got.length, nf = F.map((o) => o.got.length), again = new Map(), foodGot = F.map(() => []);
        H._t2262Ask(R.g, { kind: 'reed' }); F.forEach((o) => H._t2262Ask(o.g, { kind: 'food' }));
        let rq = H._t2262Q.find((q) => q.pid === R.id && q.kind === 'reed'), inQ = 0, slices = 0, reedT = -1, ans = null;
        for (let t = 1; t < 400000; t++) {
          const here = H._t2262Q.indexOf(rq) >= 0;
          turn(TICK_MS);
          if (here) { inQ++; slices = rq.slices; }
          F.forEach((o, i) => {
            const m = o.got.slice(nf[i]).find((x) => x.type === 'reach_hint' && x.kind === 'food');
            if (m) { nf[i] = o.got.length; foodGot[i].push(pick(m)); again.set(i, t + GAP); }
            if (again.has(i) && again.get(i) <= t) { again.delete(i); clr(o, 'food'); nf[i] = o.got.length; H._t2262Ask(o.g, { kind: 'food' }); }
          });
          const a = R.got.slice(nr).find((x) => x.type === 'reach_hint' && x.kind === 'reed');
          if (a) { reedT = t; ans = pick(a); break; }
        }
        out.together = { reedT, inQ, slices, share: inQ ? +(slices / inQ).toFixed(3) : null, ans, alone: rv.A.a, foodN: foodGot.map((x) => x.length),
          foodSame: foodGot.every((x, i) => x.every((a) => JSON.stringify(a) === JSON.stringify(fv[i].A.a))) };
      }
    }
  } catch (e) { out.err = String(e && e.stack || e).slice(0, 600); }
  for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(TMP + s); } catch (e) {} }
  process.stdout.write('@@' + JSON.stringify(out) + '\n'); process.exit(0);
}

if (process.argv[2] === '--child') { child(process.argv[3]); return; }

let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
function run(arm) {
  const r = spawnSync(process.execPath, ['--experimental-sqlite', __filename, '--child', arm], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26, timeout: 900000 });
  const line = String(r.stdout || '').split('\n').filter((l) => l.startsWith('@@')).pop();
  try { return JSON.parse(line.slice(2)); } catch (e) { return { err: `rc=${r.status} ${String(r.stderr || '').slice(-300)}` }; }
}
console.log('\n=== 칸 물음 줄 — 먼 찾기 줄 · 나머지 줄 번갈아 (T2325) ===');
const SRC = fs.readFileSync(ZFILE, 'utf8');
const ARMS = process.env.T2325_ARMS ? process.env.T2325_ARMS.split(',') : ['on', 'off', 'b1'];
const O = {}; for (const a of ARMS) O[a] = run(a);
if (process.env.T2325_DUMP) fs.writeFileSync(process.env.T2325_DUMP, JSON.stringify(O, null, 1));
const R = O.on || {}, T = R.together || {};
ok(ARMS.every((a) => O[a] && !O[a].err), '[전제] 아이가 다 돌았다', ARMS.filter((a) => O[a] && O[a].err).map((a) => a + ': ' + O[a].err).join(' | '));
ok(R.farMonth && T.reedT > 0 && T.inQ >= 60, '[전제] 철 밖 달 · 갈대 먼 찾기 마을 + 먹을 것 "없음" 마을 셋을 찾음 · 갈대 물음이 60틱 넘게 줄에 있었음', JSON.stringify(R.pick));
ok(T.share >= 0.45, '① 켬: 갈대 물음이 받은 조각 ÷ 줄에 있던 틱 ≥ 0.45(두 줄 번갈아)', `몫 ${T.share} · 조각 ${T.slices} / 틱 ${T.inQ} · 답 틱 ${T.reedT}`);
ok(T.ans && T.alone && JSON.stringify(T.ans) === JSON.stringify(T.alone) && T.ans.far, '② 켬: 그 갈대 답 = 혼자 물은 답(먼 답)', `${JSON.stringify(T.ans)} ↔ ${JSON.stringify(T.alone)}`);
ok(T.foodSame === true && (T.foodN || []).length === 3 && T.foodN.every((n) => n >= 1), '③ 켬: 먹을 것 답이 혼자 물은 답과 같음 · 세 손님 다 받음(굶김 0)', `${JSON.stringify(T.foodN)} · 같음 ${T.foodSame}`);
const F = (O.off || {}).off || {};
ok(F.seen > 0 && F.lane === 0, '④ 끔: 먼 줄 물음 0 — 줄 차례 종전 그대로', JSON.stringify(F));
console.log('\n미끼');
if (O.b1) { const B = O.b1.together || {}; ok(LB.count(SRC, BAITS.b1[0][0]) === 1 && !O.b1.err && B.inQ > 0 && !(B.share >= 0.45), '미끼 ㉠ `_t2325Front()` 부름을 뺌 → ① 빨강 — 바꾼 자리 1곳', `${LB.count(SRC, BAITS.b1[0][0])} · 몫 ${B.share}`); }
console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
