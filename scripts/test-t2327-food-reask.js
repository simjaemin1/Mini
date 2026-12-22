#!/usr/bin/env node
// @regress
// @bait 1
// === scripts/test-t2327-food-reask.js — 칸 물음 줄: 같은 자리에서 방금 "없음"을 받은 먹을 것 다시 물음은 뒤로 (T2327) ====
// ★왜 [지시 T2327 · PM 갈래 ㉢] 켠 겨울(`T2261_BERRY_SEASON=1` · 철 밖) 손님 셋의 먹을 것 "없음" 찾기(물음마다 120 ~ 250 조각 · 답 받고 1초 뒤 또 물음)가
//   칸 물음 줄(`_t2262Q`)의 ¾ 를 늘 차지해 T2325 의 두 줄 번갈아로도 임업1 먼 갈대 답이 3분 넘게 걸렸다(앞 나무 0.2 ~ 1.1분).
//   → 같은 칸 · 같은 날 · 같은 가방에서 방금 "없음"을 받은 food 물음(`q.reask`)은 줄에 다른 물음이 있으면 조각을 받지 않는다(`_t2325Front`). 값 · 틱 몫 무변 — 차례만.
// 존 아이 · 새 세계(철 밖 달) · 마을 쉼터 문 앞 손님:
//   ① 켬: 갈대 먼 찾기 한 손님 + 먹을 것 "없음" 세 손님(답 받으면 30틱 뒤 또 물음) → 첫 food 답 뒤로 갈대가 받은 조각 ÷ 줄에 있던 틱 ≥ 0.9 · 갈대 답 = 혼자 물은 답
//   ② 켬: 갈대 답이 나간 뒤 세 손님 다 food 답을 다시 받음(굶김 0) · 그 답 = 혼자 물은 답(늘 새로 찾은 값)
//   ③ 다시 물음이 아닌 것: 한 칸 옮김 · 가방 바뀜 · 날 바뀜 · 앞 답이 "있음"이면 `reask` 아님
//   ④ 묵은 "없음"을 되풀이하지 않음: 먹을 것이 닿는 자리에 "없음" 표를 세워 두고 물어도(다시 물음) 답은 새로 찾은 "있음"
// 미끼: ㉠ `_t2325Front` 의 다시 물음 건너뛰기를 뺌 → ① 빨강
'use strict';
if (require.main === module) require('./lib-port').noCentral();
const path = require('path');
const fs = require('fs');
const { spawnSync } = require('child_process');
const LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..');
const ZFILE = path.join(ROOT, 'server', 'zone.js');
const BAITS = { b1: [['if (q.reask) continue; ', '']] };

async function child(arm) {
  const TMP = path.join(require('./lib-tmp').dir('t2327'), `w-${arm}-${process.pid}.db`);
  Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require('./lib-port').port(39992)), DB_PATH: TMP, ENABLE_VILLAGES: '1', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', T2261_BERRY_SEASON: '1' });
  if (arm === 'off') delete process.env.T2261_BERRY_SEASON;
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
  const H = Zone.__testBind(), SV = H.SimVillages, CK = Zone.__t1861Bind();
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const out = {};
  const mk = (id) => { const got = []; return { id, got, g: { playerId: id, id, name: id, x: 0, y: 0, isNpc: false, hunger: 30, thirst: 60, hp: 100, maxHp: 100, inventory: {}, toolItems: [], ws: { readyState: 1, send: (s) => got.push(JSON.parse(s)) } } }; };
  const G = ['t2327-r', 't2327-f1', 't2327-f2', 't2327-f3'].map(mk);
  const clr = (o, k) => { H._t2262Last.delete(o.g.playerId + '|' + k); H._t2315Hold.delete(o.g.playerId + '|' + k); };
  const put = (o, x, y) => { o.g.x = x; o.g.y = y; H._t2182Wake(x, y); };
  const pick = (a) => a && { ok: a.ok, far: !!a.far, steps: a.steps, ex: a.ex, ey: a.ey, dir: a.dir, gx: a.gx, gy: a.gy, res: a.res };
  const alone = (o, kind) => { clr(o, kind); const n0 = o.got.length; H._t2262Ask(o.g, { kind }); let t = 0; for (; t < 400000 && H._t2262Q.length; t++) H._t2262Tick(2); return { a: pick(o.got.slice(n0).filter((m) => m.type === 'reach_hint' && m.kind === kind).pop()), ticks: t }; };
  const flag = (o) => { clr(o, 'food'); H._t2262Ask(o.g, { kind: 'food' }); const q = H._t2262Q.find((x) => x.pid === o.id && x.kind === 'food'); const r = q ? q.reask : null; for (let t = 0; t < 400000 && H._t2262Q.length; t++) H._t2262Tick(2); return r; };
  try {
    for (let k = 0; k < 12; k++) { const r = H._shelterBackfill(); if (!(r.left > 0)) break; await sleep(600); }
    const all = (SV.clientVillages() || []).filter((v) => { try { return !!SV.shelterOf(v.id); } catch (e) { return false; } });
    for (const v of all) { const sh = SV.shelterOf(v.id); H._t2182Wake(sh.x, sh.y); }
    for (const o of G) H.players.set('sess-' + o.id, o.g);
    out.farMonth = !!H._t2261Off({ type: 'berry_bush' });
    if (arm === 'off') {
      //   ④ 끔(철 안 · 먹을 것이 있는 마을): "없음" 표를 세워 두고 물음 → 다시 물음 표지 · 답은 새로 찾은 "있음"
      const o = G[1]; let hit = null;
      for (const v of all) { const sh = SV.shelterOf(v.id); put(o, sh.x, sh.y); const A = alone(o, 'food'); if (A.a && A.a.ok) { hit = { name: v.name, A }; break; } }
      if (hit) {
        H._t2327None.set(o.id, { cx: Math.floor(o.g.x / 32), cy: Math.floor(o.g.y / 32), day: Math.floor(H.gameDayNow()), inv: 0 });
        clr(o, 'food'); const n0 = o.got.length; H._t2262Ask(o.g, { kind: 'food' });
        const q = H._t2262Q.find((x) => x.pid === o.id && x.kind === 'food');
        for (let t = 0; t < 400000 && H._t2262Q.length; t++) H._t2262Tick(2);
        const a = pick(o.got.slice(n0).filter((m) => m.type === 'reach_hint' && m.kind === 'food').pop());
        out.stale = { name: hit.name, reask: q ? q.reask : null, ans: a, alone: hit.A.a, left: H._t2327None.has(o.id) };
      }
    } else {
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
        //   ③ 다시 물음 표지(혼자 물은 "없음" 뒤 — 같은 자리면 참 · 옮김 · 가방 · 날이 바뀌면 거짓)
        const o = F[0], x0 = o.g.x, y0 = o.g.y;
        const same = flag(o);
        put(o, x0 + 32, y0); const moved = flag(o); put(o, x0, y0); flag(o);
        o.g.inventory = { twig: 1 }; const bag = flag(o); o.g.inventory = {}; flag(o);
        const d0 = Math.floor(H.gameDayNow()); CK.setClock({ day: d0 + 1 }); const day = flag(o); CK.setClock(null); flag(o);
        out.flags = { same, moved, bag, day };
        //   ① ② 갈대 먼 찾기 + 먹을 것 "없음" 셋(앞 답이 "없음" — 첫 물음부터 다시 물음)
        put(R, rv.x, rv.y); fv.forEach((f, i) => put(F[i], f.x, f.y));
        clr(R, 'reed'); for (const q of F) clr(q, 'food');
        const nr = R.got.length, nf = F.map((q) => q.got.length), again = new Map(), foodGot = F.map(() => []), afterReed = F.map(() => []);
        H._t2262Ask(R.g, { kind: 'reed' }); F.forEach((q) => H._t2262Ask(q.g, { kind: 'food' }));
        const rq = H._t2262Q.find((q) => q.pid === R.id && q.kind === 'reed');
        let inQ = 0, slices = 0, reedT = -1, ans = null, endT = -1;
        for (let t = 1; t < 400000; t++) {
          const here = reedT < 0 && H._t2262Q.indexOf(rq) >= 0;
          H._t2262Tick(2);
          if (here) { inQ++; slices = rq.slices; }
          F.forEach((q, i) => {
            const m = q.got.slice(nf[i]).find((x) => x.type === 'reach_hint' && x.kind === 'food');
            if (m) { nf[i] = q.got.length; (reedT < 0 ? foodGot : afterReed)[i].push(pick(m)); again.set(i, t + 30); }
            if (again.has(i) && again.get(i) <= t) { again.delete(i); clr(q, 'food'); nf[i] = q.got.length; H._t2262Ask(q.g, { kind: 'food' }); }
          });
          if (reedT < 0) { const a = R.got.slice(nr).find((x) => x.type === 'reach_hint' && x.kind === 'reed'); if (a) { reedT = t; ans = pick(a); } }
          if (reedT > 0 && afterReed.every((x) => x.length >= 1)) { endT = t; break; }
        }
        out.together = { reedT, endT, inQ, slices, share: inQ ? +(slices / inQ).toFixed(3) : null, ans, alone: rv.A.a, foodDuring: foodGot.map((x) => x.length), foodAfter: afterReed.map((x) => x.length),
          foodSame: foodGot.concat(afterReed).every((x, j) => x.every((a) => JSON.stringify(a) === JSON.stringify(fv[j % 3].A.a))), reask: H._t2327Stat.reask };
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
console.log('\n=== 칸 물음 줄 — 같은 자리 먹을 것 "없음" 다시 물음은 뒤로 (T2327) ===');
const SRC = fs.readFileSync(ZFILE, 'utf8');
const ARMS = process.env.T2327_ARMS ? process.env.T2327_ARMS.split(',') : ['on', 'off', 'b1'];
const O = {}; for (const a of ARMS) O[a] = run(a);
if (process.env.T2327_DUMP) fs.writeFileSync(process.env.T2327_DUMP, JSON.stringify(O, null, 1));
const R = O.on || {}, T = R.together || {}, FL = R.flags || {};
ok(ARMS.every((a) => O[a] && !O[a].err), '[전제] 아이가 다 돌았다', ARMS.filter((a) => O[a] && O[a].err).map((a) => a + ': ' + O[a].err).join(' | '));
ok(R.farMonth && T.reedT > 0 && T.inQ >= 60, '[전제] 철 밖 달 · 갈대 먼 찾기 마을 + 먹을 것 "없음" 마을 셋을 찾음 · 갈대 물음이 60틱 넘게 줄에 있었음', JSON.stringify(R.pick));
ok(T.share >= 0.9, '① 켬: 다시 물음 셋이 함께 있어도 갈대 물음이 받은 조각 ÷ 줄에 있던 틱 ≥ 0.9', `몫 ${T.share} · 조각 ${T.slices} / 틱 ${T.inQ} · 답 틱 ${T.reedT} · 다시 물음 ${T.reask}`);
ok(T.ans && T.alone && JSON.stringify(T.ans) === JSON.stringify(T.alone) && T.ans.far, '① 켬: 그 갈대 답 = 혼자 물은 답(먼 답)', `${JSON.stringify(T.ans)} ↔ ${JSON.stringify(T.alone)}`);
ok(T.endT > 0 && (T.foodAfter || []).every((n) => n >= 1) && T.foodSame === true, '② 켬: 갈대 답 뒤 세 손님 다 food 답을 다시 받음 · 답 = 혼자 물은 답', `갈대 동안 ${JSON.stringify(T.foodDuring)} · 뒤 ${JSON.stringify(T.foodAfter)} · 끝 틱 ${T.endT} · 같음 ${T.foodSame}`);
ok(FL.same === true && FL.moved === false && FL.bag === false && FL.day === false, '③ 같은 자리면 다시 물음 · 한 칸 옮김 · 가방 · 날이 바뀌면 아님', JSON.stringify(FL));
const S = (O.off || {}).stale || {};
ok(S.reask === true && S.ans && S.ans.ok === true && JSON.stringify(S.ans) === JSON.stringify(S.alone) && S.left === false, '④ "없음" 표가 서 있어도 답은 새로 찾은 "있음"(묵은 없음 0) · 표가 지워짐', JSON.stringify(S));
console.log('\n미끼');
if (O.b1) { const B = O.b1.together || {}; ok(LB.count(SRC, BAITS.b1[0][0]) === 1 && !O.b1.err && B.inQ > 0 && !(B.share >= 0.9), '미끼 ㉠ 다시 물음 건너뛰기를 뺌 → ① 빨강 — 바꾼 자리 1곳', `${LB.count(SRC, BAITS.b1[0][0])} · 몫 ${B.share}`); }
console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
