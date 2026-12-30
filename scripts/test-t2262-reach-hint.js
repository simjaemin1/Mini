#!/usr/bin/env node
// @regress
// @bait 5   ← 미끼 다섯(BAITS) — 판정 줄도 다섯(T2304 에서 줄마다 풀어 씀 · lint ⑲b 는 판정 줄 글자 수를 봄)
// === scripts/test-t2262-reach-hint.js — 칸 물음: 걸어서 닿는 물 · 바위의 쪽과 걸음 (T2262 · PM 결정 · 손잡이 없음 · 값 무변) ==========
// ★왜 [지시 T2262 · T2257] 임업2 날 691 첫 밤 손님 넷 가운데 셋이 불을 못 피웠다 — 칸이 "보이는 바위는 물 건너 · 마을 땅 안 · 둘레에 없음 … 조금 걸어 보십시오"
//   만 말하고 손님은 들을 헤맸다. 바위는 물을 돌아 걸으면 닿는 자리에 있었다. 클라는 땅 칸을 다 모른다 → 서버가 "걸어서 닿는 쪽 · 걸음"을 답한다.
// 판(존 아이 하나 · 마을 켬 · 새 세계 · 쉼터 백필):
//   ① 바위 — 쉼터 문 앞 손님마다 하네스 따로 짠 길(8방 · 대각 모서리 자르기 금지 · 땅 + 벽 · 155걸음 · 남의 마을 땅 바위 뺌 · 캘 것 남은 것)의
//      걸음 = 서버 답 걸음 · 하네스가 못 찾으면 서버도 없음(전부)
//   ② ★바위가 물 건너에만 있어 곧게 가면 못 닿는 자리(곧은 줄이 물 칸을 지남)가 있고, 그 답은 "돌아감" · 걸음 = 하네스 길(하나 넘게)
//   ③ 물 — 같은 손님의 물 답 걸음 = 하네스 따로 짠 민물 길(T2161 물 술어 · 155걸음)
//   ④ 먼 들 손님(어느 마을 반경 + 155걸음 밖) — 답 없음 · out
//   ⑤ 같은 손님 같은 물음 1초 안 둘째는 막힘(답 한 통)
//   ⑥ 길 찾기 한 번 ms(조각 합) 가운데 · 가장 긴 것 · 한 조각 가장 긴 것(이 스레드 CPU · 그 사이 GC 뺌) < 8 ms(틱 몫)
//   ⑦ 덧: 쉼터 백필 앞에 접속한 손님 — 백필 뒤 상태 한 통이 다시 오고 그 쉼터 칸이 null 아님
// 미끼: ㉠ 걸음을 곧은 거리로 → ①② 빨강 · ㉡ 범위 문 없앰 → ④ 빨강 · ㉢ 같은 물음 문 없앰 → ⑤ 빨강 · ㉣ 백필 뒤 다시 보냄 없앰 → ⑦ 빨강 · ㉤ 바위 길에 벽 안 셈 → ① 빨강
'use strict';
if (require.main === module) require('./lib-port').noCentral();
const path = require('path');
const fs = require('fs');
const { spawnSync } = require('child_process');
const LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..');
const ZFILE = path.join(ROOT, 'server', 'zone.js');
const BAITS = {
  b1: [['const r = S.res, C = (t) => t * 32 + 16, steps = Math.max(1, Math.round(r.d));', 'const r = S.res, C = (t) => t * 32 + 16, steps = Math.max(1, Math.round(Math.hypot(r.path[r.path.length - 1][0] - r.sx, r.path[r.path.length - 1][1] - r.sy)));']],
  b2: [['if (!kept && _t2262Known(p.x, p.y) == null) { _t2262Stat.out++;', 'if (false) { _t2262Stat.out++;']],
  b3: [['if (now - (_t2262Last.get(key) || 0) < T2262_GAP_MS || _t2262Q.some((q) => q.pid === p.playerId && q.kind === kind)) { _t2262Stat.gated++; return; }', '']],
  b4: [['if (made) { let n = 0; for (const p of players.values()) if (p && !p.isNpc && p.ws && Onboarding.pushState(p)) n++;', 'if (false) { let n = 0;']],
  b5: [['const S = _t2262Open(p.x, p.y, true, T2190_FAR_STEPS, null);', 'const S = _t2262Open(p.x, p.y, false, T2190_FAR_STEPS, null);']],
};
const CAP = 155;   // = 서버 T2190_FAR_STEPS(아래 [전제]에서 글자로 맞춤)

async function child(arm) {
  const TMP = path.join(require('./lib-tmp').dir('t2262'), `w-${arm}-${process.pid}.db`);
  Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require('./lib-port').port(39960)), DB_PATH: TMP, ENABLE_VILLAGES: '1', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0' });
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
  const H = Zone.__testBind(), SV = H.SimVillages, BB = Zone.__t2023Bind();
  const Streams = require(path.join(ROOT, 'server', 'streams'));
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const out = {};
  //   ⑥ 조각 시간에서 GC 를 뺀다 — 긴 조각은 다 그 사이 GC(Scavenge · Mark-Compact) 탓이었다(T2262 `--trace-gc` 맞댐 · GC 는 어느 틱에나 옴)
  const PH = require('perf_hooks'), GC = [], SL = [];
  const gcObs = new PH.PerformanceObserver((l) => { for (const e of l.getEntries()) GC.push([e.startTime, e.duration]); }); gcObs.observe({ entryTypes: ['gc'] });
  const mk = (id, x, y) => { const got = []; const p = { playerId: id, id, name: id, x, y, isNpc: false, ws: { readyState: 1, send: (s) => got.push(JSON.parse(s)) } }; p.got = got; return p; };
  const KEY = (p) => 'sess-' + p.playerId;   // 존 `players` 열쇠는 접속 pid(playerId 와 다름 — T2262 첫 실제 판에서 답이 안 간 까닭)
  try {
    // ⑦ 덧 — 백필 앞에 들어온 손님(시작 마을 = 첫 마을)
    const v0 = (SV.clientVillages() || [])[0];
    const early = mk('t2262-early', v0.cx * 32 + 16, v0.cy * 32 + 16);
    H.players.set(KEY(early), early);
    try { H.Onboarding.stateOf(early.playerId).start_vid = v0.id; } catch (e) { out.earlyErr = String(e.message); }
    const sh0 = (() => { try { return SV.shelterOf(v0.id); } catch (e) { return null; } })();
    for (let k = 0; k < 12; k++) { const r = H._shelterBackfill(); if (!(r.left > 0)) break; await sleep(600); }
    const st = early.got.filter((m) => m.type === 'onboarding_state');
    out.early = { before: !!sh0, n: st.length, shelter: st.length ? st[st.length - 1].state && st[st.length - 1].state.shelter : null, resent: H._t2262Stat.resent };
    H.players.delete(KEY(early));

    const all = (SV.clientVillages() || []).filter((v) => { try { return !!SV.shelterOf(v.id); } catch (e) { return false; } });
    // ── 하네스 따로: 걷기 술어 · 민물 · 바위 · 길 ──
    const C = (t) => t * 32 + 16;
    const wells = []; for (const b of BB.buildings.values()) if (b && b.type === 'well' && b.data) wells.push([b.data.x0, b.data.y0]);
    const stream = (px, py) => { try { return !!(Streams.ON && Streams.load('hanbando') && Streams.isStreamLocal('hanbando', px, py)); } catch (e) { return false; } };
    const freshPx = (px, py) => { if (H.isWaterTileLocal(px, py)) return !H.isSeaTileLocal(px, py); const tx = Math.floor(px / 32), ty = Math.floor(py / 32); if (wells.some(([a, b]) => tx >= a && tx <= a + 1 && ty >= b && ty <= b + 1)) return true; return stream(px, py); };
    const pass = (tx, ty, nx, ny) => !H.isTerrainBlockedLocal(C(nx), C(ny)) && !H.isBlockedByWall(C(nx), C(ny), C(tx), C(ty), 0);
    function walk(x, y, hit) {   // 8방 · 대각은 두 곧은 이웃도 지나야 · CAP 걸음
      const sx = Math.floor(x / 32), sy = Math.floor(y / 32), D = new Map([[sx * 131072 + sy, 0]]), open = [[0, sx, sy]];
      const hp = (e) => { open.push(e); let i = open.length - 1; while (i > 0) { const j = (i - 1) >> 1; if (open[j][0] <= open[i][0]) break; [open[i], open[j]] = [open[j], open[i]]; i = j; } };
      const hpop = () => { const top = open[0], last = open.pop(); if (open.length) { open[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < open.length && open[l][0] < open[m][0]) m = l; if (r < open.length && open[r][0] < open[m][0]) m = r; if (m === i) break; [open[i], open[m]] = [open[m], open[i]]; i = m; } } return top; };
      while (open.length) {
        const [d, tx, ty] = hpop(); if (d > D.get(tx * 131072 + ty)) continue; if (d > CAP) break;
        if (hit(tx, ty)) return { d, tx, ty };
        for (const [dx, dy, c] of [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2]]) {
          const nx = tx + dx, ny = ty + dy;
          if (!pass(tx, ty, nx, ny) || (dx && dy && (!pass(tx, ty, tx + dx, ty) || !pass(tx, ty, tx, ty + dy)))) continue;
          const k = nx * 131072 + ny, nd = d + c; if (nd <= CAP + 0.5 && nd < (D.has(k) ? D.get(k) : Infinity)) { D.set(k, nd); hp([nd, nx, ny]); }
        }
      }
      return null;
    }
    const rockCells = (x, y) => {   // 캘 것 남은 바위(받은 자원 · 남의 마을 땅 아닌 것)의 칸 + 여덟 이웃
      const S = new Set(), R = CAP * 32;
      for (const r of H.resources.values()) {
        if (!r || r.type !== 'rock' || !(r.hp > 0) || Math.abs(r.x - x) > R || Math.abs(r.y - y) > R) continue;
        const rx = Math.floor(r.x / 32), ry = Math.floor(r.y / 32);
        let own = null; try { own = SV.villageOfCell(rx, ry); } catch (e) { own = null; } if (own) continue;
        for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) S.add((rx + a) * 131072 + (ry + b));
      }
      return S;
    };
    const waterHit = (tx, ty) => stream(C(tx), C(ty)) || [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => freshPx(C(tx + a), C(ty + b)));
    const crossesWater = (ax, ay, bx, by) => { const n = Math.ceil(Math.hypot(bx - ax, by - ay) / 8); for (let i = 1; i < n; i++) if (H.isWaterTileLocal(ax + (bx - ax) * i / n, ay + (by - ay) * i / n)) return true; return false; };
    async function ask(p, kind) {   // 진짜 문 — 물음 → 틱 꼬리 조각(2 ms)으로 다 돌 때까지
      H._t2262Last.delete(p.playerId + '|' + kind);
      const n0 = p.got.length; H._t2262Ask(p, { kind });
      for (let i = 0; i < 5000 && H._t2262Q.length; i++) { const t0 = PH.performance.now(), c0 = process.threadCpuUsage(); H._t2262Tick(2); const c1 = process.threadCpuUsage(c0); SL.push([t0, PH.performance.now() - t0, (c1.user + c1.system) / 1e3]); }
      const a = p.got.slice(n0).filter((m) => m.type === 'reach_hint'); return a.length ? a[a.length - 1] : null;
    }
    const g = mk('t2262-g', 0, 0); H.players.set(KEY(g), g);
    out.rows = [];
    for (const v of all) {
      const sh = SV.shelterOf(v.id); g.x = sh.x; g.y = sh.y;
      H._t2182Wake(sh.x, sh.y);
      const RC = rockCells(sh.x, sh.y);
      let rr = walk(sh.x, sh.y, (tx, ty) => RC.has(tx * 131072 + ty)); const rw = walk(sh.x, sh.y, waterHit);
      const A = await ask(g, 'rock'), W = await ask(g, 'water');
      if (!rr) {   // ★[T2366] 켜진 땅(둘레 5×5 청크)에 없으면 — 답을 받은 뒤 155걸음 둘레를 다 켜 놓고 같은 길로 다시(서버 답은 이제 잠든 땅까지 본다)
        for (let dx = -5120; dx <= 5120; dx += 1024) for (let dy = -5120; dy <= 5120; dy += 1024) H._t2182Wake(sh.x + dx, sh.y + dy);
        const RW = rockCells(sh.x, sh.y); rr = walk(sh.x, sh.y, (tx, ty) => RW.has(tx * 131072 + ty));
      }
      out.rows.push({ name: v.name, rock: A, refRock: rr ? Math.max(1, Math.round(rr.d)) : null, rockCross: !!(A && A.ok && crossesWater(sh.x, sh.y, A.gx, A.gy)), water: W, refWater: rw ? Math.max(1, Math.round(rw.d)) : null });
    }
    // ④ 먼 들 손님 — 어느 마을 반경 + 155걸음 밖
    let far = null; for (let x = 2000; x < 1e6 && !far; x += 4000) for (let y = 2000; y < 1e6 && !far; y += 4000) { if (H.isTerrainBlockedLocal(x, y)) continue; if (H._t2262Known(x, y) != null) continue; const ok = (SV.clientVillages() || []).every((v) => Math.hypot(x - C(v.cx), y - C(v.cy)) > (+v.r || 0) + CAP * 32 + 64); if (ok) far = [x, y]; }
    if (far) { g.x = far[0]; g.y = far[1]; out.far = { at: far, ans: await ask(g, 'rock'), q: H._t2262Q.length }; }
    // ⑤ 같은 물음 1초 안 둘째
    { const v = all[0], sh = SV.shelterOf(v.id); g.x = sh.x; g.y = sh.y; H._t2262Last.delete(g.playerId + '|water');
      const gated0 = H._t2262Stat.gated, n0 = g.got.length; H._t2262Ask(g, { kind: 'water' }); H._t2262Ask(g, { kind: 'water' });
      for (let i = 0; i < 5000 && H._t2262Q.length; i++) H._t2262Tick(2);
      out.gate = { gated: H._t2262Stat.gated - gated0, answers: g.got.slice(n0).filter((m) => m.type === 'reach_hint').length }; }
    await new Promise((r) => setTimeout(r, 100));
    const ms = H._t2262Stat.ms.slice().sort((a, b) => a - b);
    const noGc = SL.map(([t, d, cpu]) => Math.min(d, cpu) - GC.reduce((a, [g, gd]) => a + Math.max(0, Math.min(t + d, g + gd) - Math.max(t, g)), 0));   // 이 스레드 CPU(상자가 바빠 밀린 벽시계 빼고) − 그 사이 GC
    out.ms = { n: ms.length, med: ms.length ? ms[ms.length >> 1] : null, max: ms.length ? ms[ms.length - 1] : null, sliceMax: +H._t2262Stat.sliceMax.toFixed(2), sliceMaxNoGc: +Math.max(0, ...noGc).toFixed(2), slices: SL.length, gc: GC.length, slicesMax: H._t2262Stat.slicesMax };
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
console.log('\n=== 칸 물음 — 걸어서 닿는 물 · 바위의 쪽과 걸음 (T2262) ===');
const SRC = fs.readFileSync(ZFILE, 'utf8');
ok(LB.count(SRC, `const T2190_FAR_STEPS = ${CAP};`) === 1, '[전제] 하네스 걸음 상한 = 서버 먼 물 상한 글자', String(CAP));
const ARMS = process.env.T2262_ARMS ? process.env.T2262_ARMS.split(',') : ['real', 'b1', 'b2', 'b3', 'b4', 'b5'];
const O = {}; for (const a of ARMS) O[a] = run(a);
if (process.env.T2262_DUMP) fs.writeFileSync(process.env.T2262_DUMP, JSON.stringify(O, null, 1));
const R = O.real || {};
ok(ARMS.every((a) => O[a] && !O[a].err), '[전제] 아이가 다 돌았다', ARMS.filter((a) => O[a] && O[a].err).map((a) => a + ': ' + O[a].err).join(' | '));
const rows = (o) => (o && o.rows) || [];
ok(rows(R).length >= 40, '[전제] 쉼터 선 마을 40곳 넘음', String(rows(R).length));
const rockSame = (o) => { const L = rows(o); return L.length >= 40 && L.every((r) => (r.refRock == null ? !!(r.rock && r.rock.ok === false) : !!(r.rock && r.rock.ok && r.rock.steps === r.refRock))); };
const rockBad = (o) => rows(o).filter((r) => !(r.refRock == null ? (r.rock && r.rock.ok === false) : (r.rock && r.rock.ok && r.rock.steps === r.refRock))).map((r) => [r.name, r.refRock, r.rock && r.rock.steps]).slice(0, 4);
ok(rockSame(R), '① 바위 — 쉼터 문 앞 손님 전부 서버 걸음 = 하네스 길 걸음(없으면 둘 다 없음)', `닿음 ${rows(R).filter((r) => r.refRock != null).length}/${rows(R).length} · 어긋남 ${JSON.stringify(rockBad(R))}`);
const around = (o) => rows(o).filter((r) => r.rock && r.rock.ok && r.rock.around && r.rockCross && r.rock.steps === r.refRock && r.refRock > 1);
ok(around(R).length >= 1, '② ★바위가 물 건너(곧은 줄이 물을 지남) — 답 "돌아감" · 걸음 = 하네스 길', JSON.stringify(around(R).slice(0, 4).map((r) => [r.name, r.rock.dir, r.rock.steps])));
const waterSame = (o) => rows(o).length >= 40 && rows(o).every((r) => (r.refWater == null ? !!(r.water && r.water.ok === false) : !!(r.water && r.water.ok && r.water.steps === r.refWater)));
ok(waterSame(R), '③ 물 — 서버 걸음 = 하네스 민물 길 걸음(전부)', `닿음 ${rows(R).filter((r) => r.refWater != null).length}/${rows(R).length} · 어긋남 ${JSON.stringify(rows(R).filter((r) => !(r.refWater == null ? (r.water && r.water.ok === false) : (r.water && r.water.ok && r.water.steps === r.refWater))).map((r) => [r.name, r.refWater, r.water && r.water.steps]).slice(0, 4))}`);
const farOk = (o) => !!(o && o.far && o.far.ans && o.far.ans.ok === false && o.far.ans.out === true && o.far.q === 0);
ok(farOk(R), '④ 먼 들 손님(마을 반경 + 155걸음 밖) — 답 없음 · out · 길 찾기 안 함', JSON.stringify(R.far));
const gateOk = (o) => !!(o && o.gate && o.gate.gated === 1 && o.gate.answers === 1);
ok(gateOk(R), '⑤ 같은 손님 같은 물음 1초 안 둘째 — 막힘 · 답 한 통', JSON.stringify(R.gate));
ok(!!(R.ms && R.ms.n >= 80 && R.ms.sliceMaxNoGc < 8), '⑥ 길 찾기 한 번 ms(조각 합) · 한 조각 가장 긴 것(그 사이 GC 뺌) < 8 ms', JSON.stringify(R.ms));
const earlyOk = (o) => !!(o && o.early && !o.early.before && o.early.n >= 1 && o.early.shelter && o.early.resent >= 1);
ok(earlyOk(R), '⑦ 덧 — 백필 앞에 접속한 손님에게 백필 뒤 상태 한 통 · 쉼터 칸 null 아님', JSON.stringify(R.early));
console.log('\n미끼');
const nB = (k) => LB.count(SRC, BAITS[k][0][0]);   // 미끼 바꾼 자리 수
if (O.b1) ok(nB('b1') === 1 && !O.b1.err && (!rockSame(O.b1) && around(O.b1).length === 0), '미끼 ㉠ 걸음을 곧은 거리로 → ①② 빨강 — 바꾼 자리 1곳', `${nB('b1')} · ${JSON.stringify(rockBad(O.b1))}`);
if (O.b2) ok(nB('b2') === 1 && !O.b2.err && (!farOk(O.b2)), '미끼 ㉡ 범위 문 없앰 → ④ 빨강 — 바꾼 자리 1곳', `${nB('b2')} · ${JSON.stringify(O.b2.far)}`);
if (O.b3) ok(nB('b3') === 1 && !O.b3.err && (!gateOk(O.b3)), '미끼 ㉢ 같은 물음 문 없앰 → ⑤ 빨강 — 바꾼 자리 1곳', `${nB('b3')} · ${JSON.stringify(O.b3.gate)}`);
if (O.b4) ok(nB('b4') === 1 && !O.b4.err && (!earlyOk(O.b4)), '미끼 ㉣ 백필 뒤 다시 보냄 없앰 → ⑦ 빨강 — 바꾼 자리 1곳', `${nB('b4')} · ${JSON.stringify(O.b4.early)}`);
if (O.b5) ok(nB('b5') === 1 && !O.b5.err && (!rockSame(O.b5)), '미끼 ㉤ 바위 길에 벽 안 셈 → ① 빨강 — 바꾼 자리 1곳', `${nB('b5')} · ${JSON.stringify(rockBad(O.b5))}`);
console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
