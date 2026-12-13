#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh)
// @bait 2
// === scripts/test-t1698-walk-carry.js — 캐러밴 몸이 창 뒤 한 틱에 몰아 걷지 않고 걸을 시간을 버리지 않는다 (T1698 · T1693 §2 · 2026-12-06) ==========
//
// ★왜 T1693: econ 날 시계(`_t1253Now`)가 하루 끝 · 마감 · 현지 자정 창 동안 닫는 날 끝에 섰다가 창이 닫힌 첫 틱에 그날 흐른 몫을 뛴다.
//   종전 몸 틱은 밀린 알갱이가 상한(cap 15 · 500 ms)을 넘으면 cap 만 걷고 원점을 지금으로 옮겨 나머지를 버렸다 — 그 틱에 몸마다 15걸음(여느 틱의 14배) · 날마다 몇 초를 잃는다.
//   손잡이 `T1698_WALK_CARRY`(★[T1761] 켬 기본 · `=0` 끔): 원점을 안 옮기고 한 틱에 제 몫 + 밀린 몫(≤ 제 몫)만 걷는다 · 밀린 알갱이를 저장에 싣는다(`act.bk`).
//
// ★판(존 안 띄움 · 운영 함수 그대로 — `__labProbe._caravanBodyProbe`): T1273 하네스의 장난감 세계(마을 둘 · 하루 4분)에서 몸 하나를 세우고 사흘을 돈다.
//   하루 꼴: 낮(몸 틱 · 33 ms 간격) → 하루 끝 뒤 econ 밀림 1.5초 → 마감 1.5초(몸 틱 쉼 · T1) → 마감 끝 경계 틱 → 다음 날.
//
// 지키는 것:
//   ① 켬 — 몸 걸음 시계(원점 + 걸은 알갱이)가 econ 날 시계를 따라잡는다: 사흘 뒤 걸은 알갱이 = 흐른 econ 시간 ÷ 알갱이(버림 0 · 남은 밀림 ≤ 1)
//   ② 켬 — 한 틱에 걷는 알갱이 ≤ 제 몫의 두 배(가장 큰 틱 ÷ 가운데 ≤ 2) · 종전은 cap(15)
//   ③ 켬 — 밀림이 남은 순간에 저장 → 되살림(같은 몸에 `_t1034Apply`) 해도 끝 자리 · 걸은 알갱이 합 = 되살림 없는 판(사라짐 0 · 두 번 0)
//   ④ 끔(기본) — 종전 그대로: 날마다 버림 > 0 · 가장 큰 틱 = cap(옛 코드 빨강의 근거 — ① ② 가 끔에서 빨강)
//   ⑥ ★[T1721] 느린 틱 1.5 · 2 · 3배 — 켬은 그날 끝 밀림 ≤ 1(밀림을 그날 남은 econ 시간에 고르게 · `_t1698Pace`) · 견줌으로 T1698 첫 꼴(한 틱 둘까지)의 밀림을 적는다
//   ⑤ 미끼 — 아이가 실을 때 villages.js 글자 한 자리만 바꿈: B1 되살림이 밀린 알갱이를 버림 ⇒ ③ 빨강 · B2 켬 갈래도 원점을 옮김 ⇒ ① 빨강
//
// 실행: node scripts/test-t1698-walk-carry.js   (아이 프로세스 여섯 · 몇 초)
'use strict';
const path = require('path'), fs = require('fs'), Module = require('module');
const { spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const VFILE = path.join(ROOT, 'server', 'villages.js');
const BAITS = [
  ['B1 되살림이 밀린 알갱이를 버림', 'body._t1182At-=_bk*1000/', 'body._t1182At-=0*1000/'],   // ★[T2230] 닻 = T2156 뒤 글자(밀림을 하루로 자른 `_bk` · 미끼 뜻 그대로)
  ['B2 켬 갈래도 원점을 옮김(종전 버림)', 'if (body._t1182At == null) body._t1182At = _o; body._t1253N = _n0 + _sn; _t1698.gr += _sn; if (k > _sn) _t1698.lag++; }', 'if (k > cap) { body._t1182At = _bn; body._t1253N = 0; } else { body._t1253N = _n0 + _sn; } _t1698.gr += _sn; }'],
];

//   ★[T1721] 견줌 팔(판정 줄 아님) — T1698 첫 꼴 '제 몫 + 하나'(min(k, cap, 2))
const TWO = ['T1698 첫 꼴(한 틱 둘까지)', '_sn = _t1698Pace(body, k, cap, _bn);', '_sn = Math.max(0, Math.min(k, cap, 2));'];
if (process.argv[2] === '--child') {
  const restoreAt = process.argv[4] === 'restore', SLOW = +(process.argv[5] || 1);
  const bait = process.argv[3] === 'two' ? TWO : process.argv[3] !== '-' ? BAITS[+process.argv[3]] : null;
  if (bait) {
    const old = Module._extensions['.js'];
    Module._extensions['.js'] = function (m, f) {
      if (f !== VFILE) return old(m, f);
      let src = fs.readFileSync(f, 'utf8'); const n = src.split(bait[1]).length - 1;
      if (n !== 1) { process.stdout.write('@@' + JSON.stringify({ err: `미끼 자리 ${n}곳` }) + '\n'); process.exit(3); }
      m._compile(src.replace(bait[1], bait[2]), f);
    };
  }
  const mute = (fn) => { const l = console.log, w = console.warn; console.log = () => {}; console.warn = () => {}; try { return fn(); } finally { console.log = l; console.warn = w; } };
  const V = require(VFILE), E2 = require(path.join(ROOT, 'sim', 'economy-sim-v2'));
  const P = V.__labProbe._caravanBodyProbe, H = V.__p3Bind({}), S = H.state, Q = V.__t1698;
  let out;
  try {
    let CLK = 0; Date.now = () => CLK;
    const E0 = 1.6e12, M = 240000, G0 = 4800, D0 = 100, LEFT = 60000, BASE = E0 + G0 * M + (M - LEFT), W0 = -150000, HZ = 30, TK = 1000 / HZ;
    const w = mute(() => E2.createWorldV2({ seed: 7, villageCount: 2, picker: 'rational', infoRange: 5000, raidPer100: 0 }));
    const [a, b] = w.villages; w.day = D0; w.caravans = [];
    const vA = { dbId: 1, name: '가', ccx: 10, ccy: 10, npcPids: [], econ: a }, vB = { dbId: 2, name: '나', ccx: 40, ccy: 22, npcPids: [], econ: b };
    const coarse = [{ x: 336, y: 336 }, { x: 2400, y: 336 }, { x: 2400, y: 1500 }, { x: 4200, y: 1500 }, { x: 1296, y: 720 }, { x: 9000, y: 9000 }];
    let nid = 0; const players = new Map(), npcs = new Map();
    Object.assign(S, { world: w, ready: false, dayMs: M, lastGameDay: G0, _t731Anchor: null, _t731: null, tickJobs: null, _t1253Edge: false, roads: null, xzone: null, villages: [vA, vB],
      byEcon: new Map([[a, vA], [b, vB]]), routeCache: new Map([['1_2', coarse]]), walkCache: new Map([['1_2', { coarse, pts: coarse }]]), _t1034Saved: null, _t775: null,
      deps: { players, npcs, moveSpeed: 64, isPositionActive: () => true, isBlockedByWall: () => false, setHp: (q, v) => { q.hp = v; return v; }, broadcast: () => {},
        spawnNpc: (o) => { const p = { pid: 'n' + (++nid), x: o.x, y: o.y, hp: 100, hunger: 100, thirst: 100, name: o.name }; players.set(p.pid, p); npcs.set(p.pid, p); return p; },
        xzonePost: () => new Promise(() => {}) },
      caravanBodies: new Map(), _carTickAt: undefined });
    if (V.__t1440 && V.__t1440.boot) V.__t1440.boot({ zoneWidth: 1 << 17, zoneHeight: 1 << 17 });   // ★[T1914] 길 규칙 켬 env — 꾸민 세계도 길 표 부팅을 거친다(끔 = 아무것도 안 함)
    let wall = W0, k = 0, dayEnd = LEFT, phase = 'day';
    const setClock = () => { CLK = BASE + wall; S.epoch = E0; };
    setClock();
    const c = { id: 11, from: a, to: b, trader: a.npcs[0], state: 'outbound', departDay: D0, arriveDay: D0 + 6, returnArriveDay: D0 + 9, escort: 0, giveRes: 'wood', giveAmt: 5 };
    w.caravans.push(c);
    const r = mute(() => P.spawn(c, Date.now(), 16));
    const body = S.caravanBodies.get(11);
    if (!body) throw new Error('몸 못 세움 ' + r);
    const o0 = mute(() => P.econNow());   // 걸음 시계 원점(세운 순간)
    const per = []; let restored = false, bkAt = null, gr0 = Q.stat.gr;
    const tick = () => { const g = Q.stat.gr; mute(() => P.tick(Date.now())); per.push(Q.stat.gr - g); };
    while (k < 30000) {
      wall += 33.333 * SLOW; k++; setClock();
      if (phase === 'day' && wall >= dayEnd + 1500) { phase = 'close'; w.day++; S.lastGameDay++; S.tickJobs = [{}]; continue; }
      if (phase === 'close' && wall >= dayEnd + 3000) { phase = 'day'; S.tickJobs = null; dayEnd += M; S._t1253Edge = true; try { tick(); } finally { S._t1253Edge = false; } continue; }
      if (phase === 'close') continue;
      tick();
      //   ③ 되살림 — 둘째 날 마감 끝 뒤 열 틱(밀림이 남은 순간)
      if (restoreAt && !restored && dayEnd === LEFT + M && wall >= LEFT + 3000 + 333) {
        const bk = Q.bk(body); const js = JSON.stringify(mute(() => P.pack())); S._t1034Saved = new Map(Object.entries(JSON.parse(js).b)); mute(() => P.restore(body, Date.now())); restored = true; bkAt = bk;
      }
      if (dayEnd >= LEFT + 2 * M && wall + 33.333 * SLOW >= dayEnd + 1500) break;   // 사흘째 마감 바로 앞 틱(★[T1721] 켬은 밀림을 그날 끝까지 고르게 갚으니 그날 끝에서 잰다)
    }
    const en = mute(() => P.econNow()), walked = Q.stat.gr - gr0, due = Math.floor((en - o0) / TK);
    const s = per.filter((x) => x > 0).sort((x, y) => x - y);
    out = { enEnd: +(en - (w.day + 1) * M).toFixed(1), wday: w.day, P: body._t1698P, on: Q.on, walked, due, left: due - walked, max: Math.max(...per), med: s[s.length >> 1], drop: Q.stat.drop, prog: +body.prog.toFixed(6), N: body._t1253N, bkAt, restored, ticks: per.length };
  } catch (e) { out = { err: String(e && e.stack || e).slice(0, 900) }; }
  process.stdout.write('@@' + JSON.stringify(out) + '\n');
  process.exit(0);
}

let pass = 0, fail = 0;
const ok = (c, m, d) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (d !== undefined && d !== '' ? `  ${d}` : '')); };
const child = (bait, on, mode, slow) => {
  const E = Object.assign({}, process.env); delete E.T1698_WALK_CARRY; delete E.T1253_CLOCK_FIX; E.T1698_WALK_CARRY = on ? '1' : '0';   // ★[T1761] 켬 기본 — 끔 팔은 '0' 을 준다
  const r = spawnSync(process.execPath, [__filename, '--child', bait == null ? '-' : String(bait), mode || '-', String(slow || 1)], { encoding: 'utf8', env: E, timeout: 120000, maxBuffer: 1 << 26 });
  const line = ((r.stdout || '') + '').split('\n').find((l) => l.startsWith('@@'));
  return line ? JSON.parse(line.slice(2)) : { err: ((r.stderr || '') + (r.stdout || '')).slice(-900) };
};
const J = (x) => JSON.stringify(x);
const good = (R) => !R.err && R.left >= 0 && R.left <= 1 && R.drop === 0;
const flat = (R) => !R.err && R.max <= 2 * R.med;
const same = (A, B) => !A.err && !B.err && A.prog === B.prog && A.walked === B.walked && A.left === B.left;
console.log('\n=== T1698 몸 걸음 — 몰아 걷지 않기 · 버리지 않기 ===');
const ON = child(null, true), ONR = child(null, true, 'restore'), OFF = child(null, false);
console.log('\n① 켬 — 버림 0');
ok(good(ON), '① 사흘 뒤 걸은 알갱이 = 흐른 econ 시간 ÷ 알갱이(남은 밀림 ≤ 1 · 버림 0)', J({ walked: ON.walked, due: ON.due, drop: ON.drop, err: ON.err }));
console.log('\n② 켬 — 몰아 걷지 않음');
ok(flat(ON), '② 한 틱 가장 큰 알갱이 ≤ 가운데 × 2', J({ max: ON.max, med: ON.med }));
console.log('\n③ 켬 — 밀린 몫이 저장 · 되살림을 지난다');
ok(ONR.restored && ONR.bkAt > 0, '③ 전제 — 밀림이 남은 순간에 저장 · 되살림', J({ bkAt: ONR.bkAt }));
ok(same(ON, ONR), '③ 되살린 판 끝 자리 · 걸은 알갱이 = 되살림 없는 판', J({ a: [ON.prog, ON.walked], b: [ONR.prog, ONR.walked] }));
console.log('\n④ 끔(기본) — 종전 그대로(옛 코드 빨강)');
ok(!OFF.err && OFF.drop > 0 && !good(OFF) && !flat(OFF), '④ 끔 = 버림 > 0 · 가장 큰 틱 = cap — ① ② 가 끔에서 빨강', J({ walked: OFF.walked, due: OFF.due, drop: OFF.drop, max: OFF.max, med: OFF.med, err: OFF.err }));
console.log('\n⑤ 미끼');
const b1 = child(0, true, 'restore'); ok(!b1.err && !same(ON, b1), '⑤ 미끼 B1 ' + BAITS[0][0] + ' ⇒ ③ 빨강(바꾼 자리 villages.js 한 곳)', J({ prog: b1.prog, walked: b1.walked, err: b1.err }));
const b2 = child(1, true); ok(!b2.err && !good(b2), '⑤ 미끼 B2 ' + BAITS[1][0] + ' ⇒ ① 빨강(바꾼 자리 villages.js 한 곳)', J({ walked: b2.walked, due: b2.due, err: b2.err }));
console.log('\n⑥ ★[T1721] 느린 틱 — 존 틱을 이름값의 1.5 · 2 · 3배로(사흘째 마감 바로 앞 밀림 알갱이)');
const SL = {};
for (const m of [1.5, 2, 3]) {
  const R = child(null, true, '-', m), T = child('two', true, '-', m); SL[m] = [R.left, T.left];
  ok(!R.err && R.left >= 0 && R.left <= 1 && R.drop === 0, `⑥ ${m}배 — 그날 끝에 밀림 ≤ 1(쌓이지 않음 · 버림 0)`, J({ left: R.left, max: R.max, med: R.med, err: R.err }));
  console.log(`    (견줌 · 판정 아님) T1698 첫 꼴 '한 틱 둘까지' ${m}배: 사흘째 끝 밀림 ${T.left} 알갱이 · 한 틱 최대 ${T.max}`);
}
console.log(`\n${fail ? '✗' : '✓'} T1698 ${pass}/${pass + fail}`);
process.exit(fail ? 1 : 0);
