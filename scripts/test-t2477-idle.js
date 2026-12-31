#!/usr/bin/env node
// @regress
// @bait 4
// === scripts/test-t2477-idle.js — 칸 물음을 틱과 틱 사이의 노는 시간에도 푼다 (T2477) ====
// ★왜 [지시 T2477] 켠 겨울에 손님 열둘이 흩어져 놀면 칸 물음 줄이 한 번도 안 비고 첫 답이 90 % 97초였다. 틱 하나가 쓰는 몫(2 ms · 본문이 길면 0.5 ms)은 작은데 다음 틱까지는 놀았다.
//   → 틱이 끝나고 틱 간격의 3/4 까지 조각을 이어 돈다(`_t2477Idle` · 초마다 상한 `T2477_IDLE` ms). 줄 차례 · 틱 몫 · 답은 그대로.
// 존 아이 · 새 세계 · 진짜 소켓 손님 하나가 접속해 존의 진짜 틱이 도는 채로(하네스가 틱을 안 부른다) 물음 여섯을 줄에 세운다:
//   ① 켬: 줄이 빌 때까지의 틱마다 푼 셈(ms ÷ 틱)이 같은 판 끔의 두 배 넘음(틱 몫 2 ms + 틱 사이 3 ms = 2.5배)  ② 켬 답 = 끔 답(물음마다 글자 그대로)
//   ③ 켬(상한 넉넉히): 틱 사이 조각은 다 틱 시작 뒤 3/4 간격 안에서 시작한다  ④ 줄이 비면 틱 사이 조각이 안 돈다 · 끔: 틱 사이 조각 0
//   ⑤ 켬(상한 90): 틱 사이 셈이 틱마다 상한 ÷ 30 을 거의 안 넘는다  ⑥ 켬: 앞 틱이 밀렸으면(80 ms 를 붙들어 만든다) 그 틈은 건너뛴다
// ★[T2489] 일 시계 — 셈이 쓰는 `process.hrtime` 을 "부른 번마다 2 µs"로 바꾼다(찾기는 칸마다 한 번 부른다). 짐 양이 칸 수로 정해져 상자 빠르기 · 곁 짐과 무관하게 답이 같다.
//   종전(진짜 시계 · 문턱 1.5 ms)은 짐이 걸린 상자에서 틱 뒤 남는 시간이 짧아 ① 과 미끼 ㉢ 이 빨강이었다(차이 0.59 · 1.69). 존의 진짜 틱이 부르는 것은 그대로다 —
//   다만 틱 사이 조각이 덜 끝난 채 다음 박자가 오면 그 박자는 건너뛴다(일 시계로는 아직 때가 아니다). 종전 꼴: `T2477_REAL=1`.
// 미끼: ㉠ 틱 끝의 부름을 뺌 → ① · ㉡ 멈추는 때를 틱 간격의 세 배로 → ③ · ㉢ 쓴 몫을 안 뺌 → ⑤ · ㉣ 밀림을 안 봄 → ⑥
'use strict';
if (require.main === module) require('./lib-port').noCentral();
const path = require('path'), fs = require('fs'), { spawn } = require('child_process');
const LB = require('./lib-bait'), ROOT = path.join(__dirname, '..'), ZFILE = path.join(ROOT, 'server', 'zone.js');
const BAITS = { b1: [['  _t2477Idle(_tickHr0);', '  ']], b2: [['T2477_END = 0.75,', 'T2477_END = 3,']], b3: [['_t2477Left -= ms;', '']], b4: [['T2477_LATE = 1.5;', 'T2477_LATE = 1e9;']] };
const REAL = process.env.T2477_REAL === '1', CALL_NS = 2e3;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const ENV = { off: '0', w: '3000', b2: '3000' }, env = (a) => ENV[a] || '90';   // 90 = 틱마다 3 ms · w(③ 자리)는 상한이 안 걸리게 넉넉히
async function child(arms) {
  const arm = arms[0];
  const PORT = require('./lib-port').port(39477), TMP = path.join(require('./lib-tmp').dir('t2477'), `w-${arm}-${process.pid}.db`);
  Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(PORT), DB_PATH: TMP, ENABLE_VILLAGES: '1', VILLAGE_MAX: '2', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', T2477_IDLE: env(arm) });
  //   일 시계(T2489) — `on` 을 켠 뒤부터. 틱 머리에서는 앞 틱 + 틱 간격까지 간다(벌써 지났으면 그대로 = 밀린 틱)
  const HR = process.hrtime, SI = global.setInterval, W = { on: false, ns: 0, last: 0, busy: () => false };
  const clk = (p) => { if (!W.on) return HR(p); W.ns += CALL_NS; const t = [Math.floor(W.ns / 1e9), W.ns % 1e9]; if (!p) return t; let a = t[0] - p[0], b = t[1] - p[1]; if (b < 0) { a--; b += 1e9; } return [a, b]; };
  clk.bigint = HR.bigint; process.hrtime = clk; let beats = 0;
  global.setInterval = function (f, ms, ...r) {
    if (typeof f !== 'function' || !String(f).includes('const _tickHr0 = process.hrtime()')) return SI(f, ms, ...r);
    beats++; return SI(() => { if (W.on) { if (W.busy()) return; W.ns = W.last = Math.max(W.ns, W.last + ms * 1e6); } f(); }, ms, ...r);
  };
  const Module = require('module'), c0 = Module.prototype._compile;
  Module.prototype._compile = function (s, f) {
    if (f === ZFILE) { for (const [a, b] of BAITS[arm] || []) { if (LB.count(s, a) !== 1) { process.stdout.write('@@' + JSON.stringify({ err: '미끼 ' + a.slice(0, 40) }) + '\n'); process.exit(3); } s = s.split(a).join(b); } s += '\nmodule.exports.__e77 = (q) => eval(q);'; }
    return c0.call(this, s, f);
  };
  const log = console.log; console.log = console.warn = console.error = () => {};
  let out = {}; const all = {}; process.on('uncaughtException', (e) => { out.err = String(e && e.stack || e).slice(0, 500); fin(); });
  const fin = () => { for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(TMP + s); } catch (e) {} } process.stdout.write('@@' + JSON.stringify(Object.assign(all, out.err ? Object.fromEntries(arms.filter((a) => !all[a]).map((a) => [a, out])) : {})) + '\n'); process.exit(0); };
  try {
    const Z = require(ZFILE), H = Z.__testBind(), E = Z.__e77, WS = require(path.join(ROOT, 'node_modules', 'ws')), T = E('_tick');
    let wel = false, ws = null; for (let i = 0; i < 100 && !wel; i++) { ws = new WS(`ws://localhost:${PORT}`); ws.on('error', () => {}); ws.on('message', (d) => { if (!wel && String(d).includes('"welcome"')) wel = true; }); for (let k = 0; k < 20 && !wel; k++) await sleep(50); }
    if (!wel) throw new Error('접속 실패'); const ping = setInterval(() => { try { ws.send('{"type":"ping"}'); } catch (e) {} }, 3000); ping.unref(); await sleep(1500);
    if (beats !== 1) throw new Error('틱 고리 ' + beats); W.busy = () => E('typeof _t2477Run !== "undefined" && _t2477Run');
    if (!REAL) { const h = HR(); W.ns = W.last = h[0] * 1e9 + h[1]; W.on = true; }
    const ticksPass = async (n) => { const a = T.n, t = Date.now(); while (T.n < a + n && Date.now() - t < 30000) await sleep(5); };
    const v = H.SimVillages.clientVillages()[0], free = (x, y) => { for (let r = 0; r < 20; r++) for (const [a, b] of [[r, 0], [-r, 0], [0, r], [0, -r]]) if (!H.isTerrainBlockedLocal((x + a) * 32 + 16, (y + b) * 32 + 16)) return [x + a, y + b]; return [x, y]; };
    //   물음 = 먼 데를 다 도는 찾기(155걸음 안에 없는 목표) — 같은 땅이라 두 갈래의 답이 같아야 한다
    //   첫 갈래는 제품 그대로, 뒤 갈래는 같은 존에서 `_t2477…` 토막만 글자를 바꿔 갈아 끼운다(부팅 15초를 한 번만)
    const SRC = fs.readFileSync(ZFILE, 'utf8'), blk = SRC.slice(SRC.indexOf('const T2477_IDLE ='), SRC.indexOf('function _t2262Tick('));
    for (const a of arms) { if (a !== arm) { let b = blk.split('process.env.T2477_IDLE').join(`'${env(a)}'`); for (const [x, y] of BAITS[a] || []) { if (LB.count(b, x) !== 1) throw new Error('미끼 ' + x); b = b.split(x).join(y); } global.__t2477Busy = null; E(`_t2477Idle = (() => { ${b}; globalThis.__t2477Busy = () => _t2477Run; return _t2477Idle; })()`); W.busy = global.__t2477Busy; }
    out = {}; const i0 = H._t2262Stat.idle | 0, m0 = H._t2262Stat.idleMs || 0, late0 = H._t2262Stat.idleLate | 0;
    const Q = [], G = [], ask = (tag) => { for (let i = 0; i < 6; i++) { const at = free(v.cx + [12, -12, 14, -14, 0, 0][i], v.cy + [0, 0, 10, -10, 14, -14][i]), got = [], id = 't2477-' + tag + i; const g = { playerId: id, id, name: id, x: at[0] * 32 + 16, y: at[1] * 32 + 16, isNpc: false, hunger: 30, thirst: 60, hp: 100, maxHp: 100, inventory: {}, toolItems: [], ws: { readyState: 1, send: (s) => got.push(JSON.parse(s)) } }; H._t2182Wake(g.x, g.y); G.push(got); H._t2262Ask(g, i < 3 ? { kind: 'fish' } : { kind: 'home', item: String(v.id) }); }
      for (let i = 0; i < 3; i++) { const at = free(v.cx + i * 8 - 8, v.cy + 8), S = E('_t2262Open')(at[0] * 32 + 16, at[1] * 32 + 16, true, 155, () => null), q = { p: { ws: { readyState: 1, send() {} } }, pid: tag + 'n' + i, kind: 'fish', S, x: at[0] * 32 + 16, y: at[1] * 32 + 16, ms: 0, slices: 0 }; Q.push(q); H._t2262Q.push(q); } };
    const late = [], T2 = E('_t2262Tick'); let H0 = null; const idle0 = E('typeof _t2477Idle === "function" ? _t2477Idle : null');
    if (idle0) { E('(f) => { const g = _t2477Idle; _t2477Idle = function (h) { f(h); return g(h); }; }')((h) => { H0 = h; }); const seen = { n: E('_t2262Stat.idle') }; E('(f) => { const g = _t2262Tick; _t2262Tick = function (b) { f(); return g(b); }; }')(() => { const n = E('_t2262Stat.idle'); if (n > seen.n && H0) { seen.n = n; const h = process.hrtime(H0); late.push((h[0] * 1e3 + h[1] / 1e6) / E('TICK_MS')); } }); }
    //   ⑤ 의 틱마다 = 밀려서 건너뛴 틱을 뺀 틱마다 — 느린 기계는 건너뛴 틱(셈 0)이 많아 그것까지 나누면 미끼 ㉢ 도 상한 밑으로 보였다(T2480 CI 8381 · 3.74)
    ask(a); const n0 = T.n, t0 = Date.now(); while (H._t2262Q.length && Date.now() - t0 < 120000) await sleep(20);
    const ticks = T.n - n0, ms = Q.reduce((a, q) => a + q.ms, 0); Object.assign(out, { ticks, ms: Math.round(ms), left: H._t2262Q.length, per: +(ms / Math.max(1, ticks)).toFixed(2), res: Q.map((q) => q.S.pops), ans: G.map((L) => L.filter((m) => m.type === 'reach_hint')), idle: (H._t2262Stat.idle | 0) - i0, idlePer: +(((H._t2262Stat.idleMs || 0) - m0) / Math.max(1, ticks - ((H._t2262Stat.idleLate | 0) - late0))).toFixed(2), lateN8: late.filter((x) => x > 0.8).length, lateP: +(late.filter((x) => x > 0.8).length / Math.max(1, late.length)).toFixed(3) });
    const i1 = H._t2262Stat.idle | 0; await ticksPass(10); out.rest = (H._t2262Stat.idle | 0) - i1;
    if ((a === 'on' || a === 'b4') && idle0) {   // ⑥ 줄이 찬 채로 80 ms 씩 다섯 번 붙든다(일 시계를 80 ms 민다)
      const l0 = H._t2262Stat.idleLate | 0; for (let i = 0; i < 5; i++) { if (H._t2262Q.length < 2) ask(a + 'c' + i); if (W.on) W.ns += 80e6; else { const t = Date.now(); while (Date.now() - t < 80); } await ticksPass(3); } out.lateN = (H._t2262Stat.idleLate | 0) - l0;
    }
    H._t2262Q.length = 0; await sleep(60); all[a] = out; if (T2) E('(f) => { _t2262Tick = f; }')(T2); }
  } catch (e) { out.err = String(e && e.stack || e).slice(0, 600); }
  fin();
}
if (process.argv[2] === '--child') { child(process.argv[3].split(',')); return; }

let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const run = (arms) => new Promise((res) => { const p = spawn(process.execPath, ['--experimental-sqlite', __filename, '--child', arms.join(',')], { cwd: ROOT }); let o = '', e = ''; p.stdout.on('data', (b) => { o += b; }); p.stderr.on('data', (b) => { e += b; }); const t = setTimeout(() => p.kill('SIGKILL'), 400000);
  p.on('close', (rc) => { clearTimeout(t); try { res(JSON.parse(o.split('\n').filter((l) => l.startsWith('@@')).pop().slice(2))); } catch (x) { res(Object.fromEntries(arms.map((a) => [a, { err: `rc=${rc} ${e.slice(-300)}` }]))); } }); });
(async () => {
  console.log('\n=== 칸 물음 — 틱 사이의 노는 시간 (T2477) ===');
  const SRC = fs.readFileSync(ZFILE, 'utf8'), O = {}; await Promise.all([['off'], ['b1'], ['on', 'w', 'b2', 'b3', 'b4']].map(async (L) => Object.assign(O, await run(L))));
  if (process.env.T2477_DUMP) fs.writeFileSync(process.env.T2477_DUMP, JSON.stringify(O, null, 1));
  const A = O.on, B = O.off, say = (o) => JSON.stringify({ 틱: o.ticks, 셈ms: o.ms, 틱마다: o.per, 사이조각: o.idle, 늦은몫: o.lateP, err: o.err });
  const c1 = (o) => o.per > B.per * 2, c3 = (o) => o.idle > 0 && o.lateP <= 0.03, c5 = (o) => o.idlePer > 0 && o.idlePer <= 4, c6 = (o) => o.lateN >= 3;
  ok(!A.err && !B.err && A.left === 0 && B.left === 0 && A.ms > 40 && B.ms > 40, '[전제] 두 갈래 다 줄을 다 풂 · 셈이 40 ms 넘음', `${say(A)} ${say(B)}`);
  ok(c1(A), '① 켬은 틱마다 푸는 셈이 끔의 두 배 넘음(일 시계)', `${A.per} ↔ ${B.per}`);
  ok(A.ans && A.ans.filter((L) => L.length === 1).length >= 4 && JSON.stringify(A.ans) === JSON.stringify(B.ans) && JSON.stringify(A.res) === JSON.stringify(B.res), '② 켬 답 = 끔 답 · 돈 칸 수도 같음', JSON.stringify(A.res));
  ok(!O.w.err && c3(O.w), '③ 틱 사이 조각은 틱 간격의 3/4 안에서만 시작', `0.8 간격 뒤에 시작한 몫 ${O.w.lateP} · 조각 ${O.w.idle}`);
  ok(A.rest === 0 && B.idle === 0 && A.idle > 0, '④ 줄이 비면 안 돈다 · 끔이면 틱 사이 조각 0', `쉬는 동안 ${A.rest} · 켬 ${A.idle} · 끔 ${B.idle}`);
  ok(c5(A), '⑤ 틱 사이 셈이 상한(초마다 90 = 틱마다 3 ms) 안', `틱마다 ${A.idlePer}`);
  ok(c6(A), '⑥ 앞 틱이 밀리면 그 틈은 건너뛴다', `5번 붙들어 ${A.lateN}번`);
  console.log('\n미끼'); const n = (k) => LB.count(SRC, BAITS[k][0][0]);
  ok(n('b1') === 1 && !O.b1.err && !c1(O.b1), '미끼 ㉠ 틱 끝의 부름을 뺌 → ① 빨강 — 바꾼 자리 1곳', `${n('b1')} · ${O.b1.per}`);
  ok(n('b2') === 1 && !O.b2.err && !c3(O.b2), '미끼 ㉡ 멈추는 때를 세 배로 → ③ 빨강 — 바꾼 자리 1곳', `${n('b2')} · ${O.b2.lateP}`);
  ok(n('b3') === 1 && !O.b3.err && !c5(O.b3), '미끼 ㉢ 쓴 몫을 안 뺌 → ⑤ 빨강 — 바꾼 자리 1곳', `${n('b3')} · ${O.b3.idlePer}`);
  ok(n('b4') === 1 && !O.b4.err && !c6(O.b4), '미끼 ㉣ 밀림을 안 봄 → ⑥ 빨강 — 바꾼 자리 1곳', `${n('b4')} · ${O.b4.lateN}`);
  console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`); process.exit(fail ? 1 : 0);
})();
