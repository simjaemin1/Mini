#!/usr/bin/env node
// @regress
// @bait 4
// (CI 자리 · T2326: 분류표 `ci-class.json` 긴 판(다 · 60초 넘음) — CI 잡 `long` 이 제품을 만진 가지에서만 돈다)
// === scripts/test-t2315-winter-ladder.js — 켠 겨울 새 손님: 먼 잔가지 자리를 말하고 그 길을 붙듦 · 고른 화덕을 닿을 때까지 붙듦 (T2315 · 켬만 `T2261_BERRY_SEASON`) ====
// ★왜 [지시 T2315] T2312 판(켠 겨울 · 날 319) 어촌1 손님이 「둘레에 보이는 먹을 것이 없습니다. 조금 걸어 보십시오」를 19.5분 들었다. 먹을 것 "없음" 답은 12.4분에 와 낚시 사다리가 섰는데,
//   낚싯대 재료 잔가지의 칸 물음(twig)이 155걸음 안에서 "없음"이라(철 밖 덤불은 E 를 거절 · 숲 바닥이 멂) 사다리가 끊는 규칙(T2304)으로 스스로 빠졌다 — 손님이 헤매다 잔가지가
//   155걸음 안에 든 32.2분에야 다시 섰다. 굽기 앞에서는 "걸어서 닿는 화덕" 쪽이 3.2분 동안 남 → 서 → 동 → 서로 바뀌었다(걸음마다 가장 가까운 불이 바뀜).
// 가. 서버(존 아이 · 새 세계 · 쉼터 문 앞 손님마다):
//   ① 켬 · 철 밖 달: 155걸음 안에 잔가지 자리가 없는 마을(끔 아이에서 twig 답 "없음")도 답이 섬 — `far` · 걸음 > 155 · 답의 걸음 끝 칸에서 E 한 번에 잔가지가 듦(전부)
//   ② 붙든 길: 그 길 가운데 칸에 서서 다시 물으면 먼 찾기를 다시 안 돌고(먼 찾기 수 그대로 · 붙든 길 답 +1) 같은 끝 칸 · 남은 걸음(앞 걸음 − 지나온 길 ± 3)
//   ③ 화덕 붙들기: 쉼터 앞에서 고른 화덕 A → 다른 화덕 B 바로 곁에서 다시 물어도 켬은 A(끔은 B — 가장 가까운 불) · A 의 걸음 끝 칸에 서면 놓고 B 곁에서 다시 B
//   ⑤ 끔(손잡이 없음): 답에 `far` 0 · 붙듦 0 · twig "없음" 마을이 있음(종전 그대로)
// 나. 클라(vm · 제품 `onbReachTxt` 글자 그대로):
//   ④ far 답도 종전 글 꼴 그대로("걸어서 닿는 잔가지 자리는 ○으로 돌아 n걸음입니다." — 걸음 수가 멂을 말함 · 클라 무변 · 판틀 guest12 가 "멀리 ○" 를 쪽으로 못 읽어 20분 섬 · T2315 첫 판)
//   ②′ 길 곁으로 5 ~ 8칸 비껴 선 칸(길 칸이 곧게 보임)도 붙든 길로 답(판 손님은 여덟 쪽 낱말로 걸어 길 곁으로 비껴 감 — T2315 둘째 판 광산4 가 붙듦을 놓쳐 4.5분 헤맴)
// 미끼: ㉠ 먼 찾기 부름을 뺌 → ① 빨강 · ㉡ 붙든 길을 안 씀 → ② 빨강 · ㉢ 화덕 붙들기를 뺌 → ③ 빨강 · ㉣ 길 곁 너그러움을 뺌 → ②′ 빨강
'use strict';
if (require.main === module) require('./lib-port').noCentral();
const path = require('path');
const fs = require('fs');
const vm = require('vm');
const { spawnSync } = require('child_process');
const LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..');
const ZFILE = path.join(ROOT, 'server', 'zone.js');
const LFILE = path.join(ROOT, 'public', 'client', '70-lobby.js');
const BAITS = {
  b1: [['    if (!q.S.res && _t2315FarNext(q)) continue;', '']],
  b2: [['  const held = _t2315FromHold(q);\n', '  const held = null;\n']],
  b3: [[" : _t2315CookHold(p, key, _t2304CookGoal(p)); S.goal", ' : _t2304CookGoal(p); S.goal']],
  b4: [['  if (bd > 2 && !(bd <= T2315_HOLD_SLACK && _t2262Clear(q.x, q.y, C(P[bi][0]), C(P[bi][1])))) {', '  if (bd > 2) {']],
};

async function child(arm) {
  const TMP = path.join(require('./lib-tmp').dir('t2315'), `w-${arm}-${process.pid}.db`);
  Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require('./lib-port').port(39992)), DB_PATH: TMP, ENABLE_VILLAGES: '1', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0' });
  if (arm === 'off') process.env.T2261_BERRY_SEASON = '0'; else process.env.T2261_BERRY_SEASON = '1';
  process.env.T2316_WINTER_TWIG = '0';   // ★[T2333] 겨울 덤불 잔가지(켬 기본)면 155걸음 안에 자리가 없는 마을이 0 — 먼 찾기는 덤불이 잔가지를 안 줄 때의 길이라 끄고 잰다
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
  const out = { twig: [], cook: [], farField: 0 };
  const got = [];
  const g = { playerId: 't2315-g', id: 't2315-g', name: 't2315-g', x: 0, y: 0, isNpc: false, hunger: 100, thirst: 100, hp: 100, maxHp: 100, inventory: {}, toolItems: [], ws: { readyState: 1, send: (s) => got.push(JSON.parse(s)) } };
  const C = (t) => t * 32 + 16, cell = (v) => Math.floor(v / 32);
  try {
    for (let k = 0; k < 12; k++) { const r = H._shelterBackfill(); if (!(r.left > 0)) break; await sleep(600); }
    const all = (SV.clientVillages() || []).filter((v) => { try { return !!SV.shelterOf(v.id); } catch (e) { return false; } });
    for (const v of all) { const sh = SV.shelterOf(v.id); H._t2182Wake(sh.x, sh.y); }
    H.players.set('sess-' + g.playerId, g);
    async function ask(kind) {
      H._t2262Last.delete(g.playerId + '|' + kind);
      const n0 = got.length; H._t2262Ask(g, { kind });
      for (let i = 0; i < 400000 && H._t2262Q.length; i++) H._t2262Tick(5);
      const a = got.slice(n0).filter((m) => m.type === 'reach_hint'); const A = a.length ? a[a.length - 1] : null;
      if (A && A.far) out.farField++;
      return A;
    }
    const at = (x, y) => { g.x = x; g.y = y; H._t2182Wake(x, y); };
    // ①② 잔가지
    for (const v of all) {
      const sh = SV.shelterOf(v.id); at(sh.x, sh.y); g.inventory = {}; H._t2315Hold.delete(g.playerId + '|twig');
      const A = await ask('twig');
      const row = { name: v.name, ok: !!(A && A.ok), far: !!(A && A.far), steps: A && A.steps };
      if (A && A.ok && A.far) {
        const h = H._t2315Hold.get(g.playerId + '|twig');
        row.hold = !!h;
        if (h && h.path.length > 8) {
          const mi = Math.floor(h.path.length / 2), f0 = H._t2315Stat.far, h0 = H._t2315Stat.held;
          at(C(h.path[mi][0]), C(h.path[mi][1]));
          const B = await ask('twig');
          const want = A.steps - (h.cum[mi] - h.cum[0]);
          row.mid = { ok: !!(B && B.ok), sameEnd: !!(B && B.ex === A.ex && B.ey === A.ey), steps: B && B.steps, want: Math.round(want), farRuns: H._t2315Stat.far - f0, held: H._t2315Stat.held - h0, far: !!(B && B.far) };
          //   ②′ 길 곁으로 비껴 선 칸(5 ~ 8칸 옆 · 길 칸이 곧게 보임) — 155걸음 밖이면 붙든 길로 답(먼 찾기 다시 0)
          if (B && B.far) {
            const [ax, ay] = h.path[mi], [bx, by] = h.path[Math.min(h.path.length - 1, mi + 3)], L = Math.hypot(bx - ax, by - ay) || 1;
            for (const k of [5, -5, 6, -6, 7, -7, 8, -8]) {
              const ox = C(ax + Math.round(-(by - ay) / L * k)), oy = C(ay + Math.round((bx - ax) / L * k));
              if (H.isTerrainBlockedLocal(ox, oy) || !H._t2262Clear(ox, oy, C(ax), C(ay))) continue;
              const f1 = H._t2315Stat.far, h1 = H._t2315Stat.held; at(ox, oy); const S2 = await ask('twig');
              row.side = { k, ok: !!(S2 && S2.ok), sameEnd: !!(S2 && S2.ex === A.ex && S2.ey === A.ey), farRuns: H._t2315Stat.far - f1, held: H._t2315Stat.held - h1, far: !!(S2 && S2.far) };
              break;
            }
          }
        }
        //   손님은 걷는 동안 선 칸마다 다시 묻는다 — 먼 청크(자연물)는 다가가야 켜지므로 끝 칸에 서서 다시 물어 같은 칸이 나올 때까지(다섯 번까지) 따른다(T2304 하네스와 같은 걸음)
        let E = A; at(E.ex, E.ey);
        for (let k = 0; k < 5; k++) { const N = await ask('twig'); if (!(N && N.ok)) break; const same = cell(N.ex) === cell(g.x) && cell(N.ey) === cell(g.y); E = N; if (same) break; at(N.ex, N.ey); }
        g._forageAt = 0; g.thirst = 100;
        const n0 = +(g.inventory.twig || 0), m0 = got.length; H.tryGather(g); row.got = +(g.inventory.twig || 0) - n0;
        if (!(row.got >= 1)) row.why = got.slice(m0).filter((m) => m.type === 'notice').map((m) => m.text).slice(-1)[0] || Object.keys(g.inventory).join(',') || '빈손';
      }
      out.twig.push(row);
    }
    // ③ 화덕 붙들기 — 두 불 사이 가운데 칸에서 고른 불 A · 다른 불 B 손 닿는 칸에서 다시 · A 의 걸음 끝 칸에 서면 놓음 → B 칸에서 다시
    out.cookSkip = [];
    for (const v of all) {
      if (out.cook.length >= 12) break;
      const sh = SV.shelterOf(v.id); at(sh.x, sh.y);
      const G = H._t2304CookGoal(g), fires = new Map();
      for (const e of G.values()) { const k = Math.round(e[2]) + ',' + Math.round(e[3]); if (!fires.has(k)) fires.set(k, e); }
      const F = [...fires.values()]; if (F.length < 2) { out.cookSkip.push([v.name, 'fires', F.length]); continue; }
      let row = null;
      for (let i = 0; i < F.length && !row; i++) for (let j = 0; j < F.length && !row; j++) {
        if (i === j) continue;
        const P = F[i], Q = F[j];
        at((P[2] + Q[2]) / 2, (P[3] + Q[3]) / 2); H._t2315Hold.delete(g.playerId + '|cook');
        const A = await ask('cook'); if (!(A && A.ok) || A.here) continue;
        const Bf = (A.gx === Math.round(P[2]) && A.gy === Math.round(P[3])) ? Q : (A.gx === Math.round(Q[2]) && A.gy === Math.round(Q[3])) ? P : null; if (!Bf) continue;
        const mid = [g.x, g.y], Bc = [...G.values()].find((e) => e[2] === Bf[2] && e[3] === Bf[3]);
        row = { name: v.name, A: [A.gx, A.gy], B: [Math.round(Bf[2]), Math.round(Bf[3])], held1: !!H._t2315Hold.get(g.playerId + '|cook') };
        at(C(Bc[0]), C(Bc[1]));   // B 의 손 닿는 칸
        const A2 = await ask('cook'); row.nearB = A2 && A2.ok ? [A2.gx, A2.gy] : null;
        at(mid[0], mid[1]); H._t2315Hold.delete(g.playerId + '|cook'); const A3 = await ask('cook');
        if (A3 && A3.ok && A3.ex != null) {
          at(A3.ex, A3.ey); const A4 = await ask('cook'); row.atA = A4 && A4.ok ? { g: [A4.gx, A4.gy], here: !!A4.here } : null; row.heldAfter = !!H._t2315Hold.get(g.playerId + '|cook');
          at(C(Bc[0]), C(Bc[1])); const A5 = await ask('cook'); row.nearB2 = A5 && A5.ok ? [A5.gx, A5.gy] : null;
        }
      }
      if (row) out.cook.push(row); else out.cookSkip.push([v.name, 'no pair']);
    }
    out.holds = H._t2315Hold.size; out.stat = Object.assign({}, H._t2315Stat);
  } catch (e) { out.err = String(e && e.stack || e).slice(0, 600); }
  for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(TMP + s); } catch (e) {} }
  process.stdout.write('@@' + JSON.stringify(out) + '\n'); process.exit(0);
}

if (process.argv[2] === '--child') { child(process.argv[3]); return; }

let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };

// ── 나. 클라(vm) ──
const VVJ = (() => { const s = fs.readFileSync(path.join(ROOT, 'public/client/52-v-village-view.js'), 'utf8'), i0 = s.indexOf('function vvJosa('), i1 = s.indexOf('\n}\n', i0); return s.slice(i0, i1 + 3); })();
function clientTxt(src) {
  const Cx = { console, Math, JSON, Map, Set, Array, Object, String, Number, Date, isFinite, document: { getElementById: () => null, createElement: () => ({ style: {}, classList: { add() {}, remove() {} } }) }, window: {} };
  vm.createContext(Cx);
  vm.runInContext(src, Cx, { filename: 'public/client/70-lobby.js' });
  vm.runInContext(VVJ, Cx);
  const t = (A) => { Cx.__I = { reach: () => A }; return vm.runInContext("onbReachTxt(__I, 'twig', '잔가지 자리')", Cx); };
  return { far: t({ ok: true, far: true, dir: '남쪽', steps: 412, around: true }), near: t({ ok: true, dir: '남쪽', steps: 40, around: true }) };
}
const LSRC = fs.readFileSync(LFILE, 'utf8');
console.log('\n=== 켠 겨울 새 손님 — 먼 잔가지 · 화덕 붙들기 (T2315) ===');
const CT = clientTxt(LSRC);
ok(CT.far === '걸어서 닿는 잔가지 자리는 남쪽으로 돌아 412걸음입니다.' && CT.near === '걸어서 닿는 잔가지 자리는 남쪽으로 돌아 40걸음입니다.', '④ far 답도 종전 글 꼴(쪽 · 돌아 · 걸음) — 클라 무변', `${CT.far} | ${CT.near}`);

function run(arm) {
  const r = spawnSync(process.execPath, ['--experimental-sqlite', __filename, '--child', arm], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26, timeout: 900000 });
  const line = String(r.stdout || '').split('\n').filter((l) => l.startsWith('@@')).pop();
  try { return JSON.parse(line.slice(2)); } catch (e) { return { err: `rc=${r.status} ${String(r.stderr || '').slice(-300)}` }; }
}
const SRC = fs.readFileSync(ZFILE, 'utf8');
const ARMS = process.env.T2315_ARMS ? process.env.T2315_ARMS.split(',') : ['on', 'off', 'b1', 'b2', 'b3', 'b4'];
const O = {}; for (const a of ARMS) O[a] = run(a);
if (process.env.T2315_DUMP) fs.writeFileSync(process.env.T2315_DUMP, JSON.stringify(O, null, 1));
const R = O.on || {}, F = O.off || {};
ok(ARMS.every((a) => O[a] && !O[a].err), '[전제] 아이가 다 돌았다', ARMS.filter((a) => O[a] && O[a].err).map((a) => a + ': ' + O[a].err).join(' | '));
const noneOff = new Set(((R.twig) || []).filter((x) => x.far).map((x) => x.name));   // 켬 · 철 밖에서 155걸음 안에 잔가지 자리가 없던 마을(먼 찾기로 답한 곳)
const farRows = (o) => ((o && o.twig) || []).filter((x) => noneOff.has(x.name));
const s1 = (o) => { const r = farRows(o); return { n: r.length, good: r.filter((x) => x.ok && x.far && x.steps > 155 && x.got >= 1).length }; };
ok(noneOff.size >= 10, '[전제] 켬: 155걸음 안에 잔가지 자리가 없는 마을(철 밖 덤불 · 숲 바닥 멂)이 있음', `${noneOff.size}/${((R.twig) || []).length}`);
ok(F.twig && F.twig.length >= 30 && !F.farField && !F.holds && !(F.stat && (F.stat.far || F.stat.held)), '⑤ 끔: 답에 far 0 · 붙듦 0 · 먼 찾기 0', JSON.stringify({ far: F.farField, holds: F.holds, stat: F.stat }));
ok(s1(R).n >= 10 && s1(R).good === s1(R).n, '① 켬: 그 마을들도 답이 섬 — far · 걸음 > 155 · 끝 칸에서 E 한 번에 잔가지(전부)', JSON.stringify(s1(R)) + ' ' + JSON.stringify(farRows(R).filter((x) => !(x.ok && x.far && x.got >= 1)).slice(0, 3)));
const m2 = (m) => m.ok && m.farRuns === 0 && (m.held === 1 ? (m.sameEnd && m.far && Math.abs(m.steps - m.want) <= 3) : (!m.far && m.steps <= 155));   // 붙든 길 답이면 같은 끝 · 남은 걸음 · 155걸음 안에 잔가지가 섰으면 종전 답
const s2 = (o) => { const r = farRows(o).filter((x) => x.mid); return { n: r.length, good: r.filter((x) => m2(x.mid)).length, held: r.filter((x) => x.mid.held === 1).length, bad: r.filter((x) => !m2(x.mid)).slice(0, 2).map((x) => [x.name, x.mid]) }; };
const s2b = (o) => { const r = farRows(o).filter((x) => x.side); return { n: r.length, good: r.filter((x) => x.side.ok && (x.side.held === 1 ? (x.side.sameEnd && x.side.farRuns === 0) : !x.side.far)).length, held: r.filter((x) => x.side.held === 1).length }; };
ok(s2b(R).n >= 3 && s2b(R).good === s2b(R).n && s2b(R).held >= 3, '②′ 길 곁 5 ~ 8칸(길 칸이 곧게 보임) — 붙든 길로 답(먼 찾기 다시 0 · 같은 끝 칸)', JSON.stringify(s2b(R)));
ok(s2(R).n >= 10 && s2(R).good === s2(R).n && s2(R).held >= 5, '② 붙든 길 가운데 칸 — 먼 찾기 다시 0 · 붙든 길 답이면 같은 끝 칸 · 남은 걸음(±3)(마을 둘레 밖 들판 포함) · 155걸음 안에 잔가지가 서면 종전 답', JSON.stringify(s2(R)));
const cookOn = (o) => ((o && o.cook) || []);
const s3 = (o) => { const r = cookOn(o); return { n: r.length, keepA: r.filter((x) => x.held1 && x.nearB && x.nearB[0] === x.A[0] && x.nearB[1] === x.A[1]).length, release: r.filter((x) => x.atA && !x.heldAfter && x.nearB2 && x.nearB2[0] === x.B[0] && x.nearB2[1] === x.B[1]).length }; };
ok(s3(R).n >= 5 && s3(R).keepA === s3(R).n && s3(R).release === s3(R).n, '③ 켬: 고른 화덕 A 를 B 곁에서도 붙듦 · A 끝 칸에 서면 놓고 B 곁에서 B', JSON.stringify(s3(R)));
const s3f = cookOn(F).filter((x) => x.nearB && x.nearB[0] === x.B[0] && x.nearB[1] === x.B[1]).length;
ok(cookOn(F).length >= 5 && s3f === cookOn(F).length, '⑤ 끔: B 곁에서 묻으면 가장 가까운 불 B(종전 그대로)', `${s3f}/${cookOn(F).length}`);
console.log('\n미끼');
if (O.b1) ok(LB.count(SRC, BAITS.b1[0][0]) === 1 && !O.b1.err && s1(O.b1).good < s1(O.b1).n, '미끼 ㉠ 먼 찾기 부름을 뺌 → ① 빨강 — 바꾼 자리 1곳', `${LB.count(SRC, BAITS.b1[0][0])} · ${JSON.stringify(s1(O.b1))}`);
if (O.b2) ok(LB.count(SRC, BAITS.b2[0][0]) === 1 && !O.b2.err && s2(O.b2).good < s2(O.b2).n, '미끼 ㉡ 붙든 길을 안 씀 → ② 빨강 — 바꾼 자리 1곳', `${LB.count(SRC, BAITS.b2[0][0])} · ${JSON.stringify(s2(O.b2)).slice(0, 200)}`);
if (O.b4) ok(LB.count(SRC, BAITS.b4[0][0]) === 1 && !O.b4.err && s2b(O.b4).good < s2b(O.b4).n, '미끼 ㉣ 길 곁 너그러움을 뺌 → ②′ 빨강 — 바꾼 자리 1곳', `${LB.count(SRC, BAITS.b4[0][0])} · ${JSON.stringify(s2b(O.b4))}`);
if (O.b3) ok(LB.count(SRC, BAITS.b3[0][0]) === 1 && !O.b3.err && s3(O.b3).keepA < s3(O.b3).n, '미끼 ㉢ 화덕 붙들기를 뺌 → ③ 빨강 — 바꾼 자리 1곳', `${LB.count(SRC, BAITS.b3[0][0])} · ${JSON.stringify(s3(O.b3))}`);
console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
