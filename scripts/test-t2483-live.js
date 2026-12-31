#!/usr/bin/env node
'use strict';
// @regress
// @bait 4
// === scripts/test-t2483-live.js — 건물 색인을 바뀐 청크만 갈아 끼운다(`T2483_BLD_LIVE` · 켬 기본) [T2483] ===
//   존을 안 띄운다. 제품 글자(`server/zone.js` 의 `_rebuildSpatialInc` · `_t2483Bld` · `_bVerify`)를 떠서 vm 에 싣고 진짜 `chunk.js` · `quadtree.js` 와 함께 돌린다.
//   ① 정적 — 켬 기본 값 4 · 손잡이 · 갈아 끼움이 값 4 문 안에만 선다
//   ② 대본 500 틱(씨앗 고정 · 청크마다 0 ~ 60채 · 빽빽한 칸 섞음): 끔(값 3 · 통째) ↔ 켬 — 틱마다 나무 둘이 칸 꼴 · 칸 안 차례까지 같고(`sameTree`) · 네모 · 원 · 빌려 쓰는 원 · 가장 가까운 것의 답이 차례까지 같다
//   ③ `4v` 어긋남 0 · 견줌이 실제로 돈다 · 실제로 일부만 갈아 끼웠다
//   ★미끼 넷(바꾼 자리 1곳): ⓐ 접기를 뗌 ⓑ 순번 판을 안 올림 ⓒ 청크 쓰기 판을 `delete` 에서 안 올림 ⓓ 꺼진 청크를 안 뺌 — 모두 켬 ↔ 끔이 갈리고 `4v` 가 센다
//   날짜 · 벽시계를 안 쓴다.
const path = require('path'), fs = require('fs'), vm = require('vm'), Module = require('module'), { spawn } = require('child_process');
if (require.main === module) require('./lib-port').noCentral();
const ROOT = path.join(__dirname, '..'), SV = path.join(ROOT, 'server'), rd = (f) => fs.readFileSync(path.join(SV, f), 'utf8');
const BAIT = {
  a: ['quadtree.js', 'if (top) top._fold();', ''],
  b: ['zone.js', 'qtBuildings.ov++; qtColl.ov++;', ''],
  c: ['zone.js', 'delete(k) { this.bv++;', 'delete(k) {'],
  d: ['zone.js', 'for (const [k, e] of R) if (e.t !== t) { out(e); R.delete(k); }', ''],
};
const src = (f, bait) => { let s = rd(f); const b = BAIT[bait]; if (b && b[0] === f) { if (s.split(b[1]).length !== 2) throw new Error('미끼 자리 ' + (s.split(b[1]).length - 1)); s = s.replace(b[1], () => b[2]); } return s; };
const load = (f, s) => { const p = path.join(SV, f), m = new Module(p, module); m.filename = p; m.paths = Module._nodeModulePaths(SV); m._compile(s, p); return m.exports; };
const cut = (Z, a, b) => { const i = Z.indexOf(a), j = Z.indexOf(b, i); if (i < 0 || j < 0) throw new Error('자를 자리 없음 ' + a); return Z.slice(i, j); };

if (process.argv[2] === '--child') {   // 한 팔 = 미끼 하나(또는 없음). 끔 세계와 켬 세계를 한 프로세스에서 같은 대본으로 나란히
  const bait = process.argv[3], Z = src('zone.js', bait), QT = load('quadtree.js', src('quadtree.js', bait)), AW = require(path.join(SV, 'awake-list.js'));
  const W = 4000, H = 3000, CS = 200, COLL = new Set(['wall', 'door', 'fence', 'floor', 'stair']);
  const world = (live) => {
    const CK = load('chunk.js', src('chunk.js', bait)), cm = new CK.ChunkManager(W, H, CS);
    const ctx = { players: new Map(), mobs: new Map(), SS: {}, AW, BC: null, Quadtree: QT.Quadtree, QuadtreeInc: QT.QuadtreeInc, QuadtreeLive: QT.QuadtreeLive, sameTree: QT.sameTree, process, Math, Object, Float64Array, Number, Map, Set, Infinity,
      T1554_Z: false, T1554_ZV: false, T1584_B: live, T1584_BV: live, T2483_LIVE: live, _CK: CK, T1322_PF: false, COLL_TYPES: COLL, chunkManager: cm };
    vm.createContext(ctx);
    vm.runInContext('let activeChunkKeys = new Set(), qtPlayers, qtMobs, qtResources, qtBuildings, qtColl;\n' + cut(Z, 'const _spInc = ', 'function _t774Act(') + cut(Z, 'const _zS = ', 'function _rebuildSpatialInc(') + cut(Z, 'function _rebuildSpatialInc(', 'function rebuildSpatialIndex(')
      + '\nthis.api = { go: _rebuildSpatialInc, S: _spInc, X: _t2483, b: () => qtBuildings, c: () => qtColl, act: (s) => { activeChunkKeys = s; } };', ctx, { filename: 'zone-cut.js' });
    return { cm, api: ctx.api };
  };
  const A = world(false), B = world(true), both = (f) => { f(A); f(B); };
  let sd = 2483; const r = () => ((sd = (sd * 1664525 + 1013904223) >>> 0) / 4294967296), ri = (n) => Math.floor(r() * n);
  const TY = ['wall', 'floor', 'farmland', 'vtile', 'door', 'farmland']; let id = 0; const all = [];
  const mk = (cx, cy) => { const tight = r() < 0.4, b = { id: 'b' + id++, type: TY[ri(6)], x: cx * CS + (tight ? ri(12) : ri(CS)), y: cy * CS + (tight ? ri(12) : ri(CS)) }; return b; };
  const ins = (b) => { all.push(b); both((w) => w.cm.insertBuilding({ ...b })); };
  const at = (w, b) => w.cm.chunks.get(w.cm.keyOf(Math.floor(b.x / CS), Math.floor(b.y / CS))).buildings;
  const del = (i) => { const b = all.splice(i, 1)[0]; both((w) => at(w, b).delete(b.id)); };
  for (let cx = 0; cx < 20; cx++) for (let cy = 0; cy < 15; cy++) { const n = r() < 0.35 ? 0 : r() < 0.5 ? ri(4) : ri(60); for (let i = 0; i < n; i++) ins(mk(cx, cy)); }
  const V = [[3, 3], [9, 7], [15, 11], [4, 4]]; const out = { diff: null, ev: { mv: 0, rev: 0, ins: 0, del: 0, dup: 0, clr: 0, none: 0, jump: 0 }, q: 0, hit: 0 };
  const ids = (L) => L.map((b) => b.id).join();
  for (let t = 0; t < 500 && !out.diff; t++) {
    const u = r(), E = out.ev;
    if (u < 0.35) { const v = V[ri(4)]; v[0] = Math.max(0, Math.min(19, v[0] + ri(3) - 1)); v[1] = Math.max(0, Math.min(14, v[1] + ri(3) - 1)); E.mv++; }
    else if (u < 0.40) { V.reverse(); E.rev++; } else if (u < 0.43) { const v = V[ri(4)]; v[0] = ri(20); v[1] = ri(15); E.jump++; }
    else if (u < 0.55) { const v = V[ri(4)]; ins(mk(v[0], v[1])); E.ins++; } else if (u < 0.67) { const v = V[ri(4)], i = all.findIndex((b) => Math.floor(b.x / CS) === v[0] && Math.floor(b.y / CS) === v[1]); if (i >= 0) { del(i); E.del++; } }
    else if (u < 0.71) { const b = all[ri(all.length)]; both((w) => at(w, b).set(b.id, { ...b })); E.dup++; }
    else if (u < 0.72) { const v = V[ri(4)], k = v[0] + '_' + v[1]; both((w) => { const c = w.cm.chunks.get(k); if (c) c.buildings.clear(); }); for (let i = all.length - 1; i >= 0; i--) if (Math.floor(all[i].x / CS) === v[0] && Math.floor(all[i].y / CS) === v[1]) all.splice(i, 1); E.clr++; } else E.none++;
    const act = []; for (const [x, y] of V) for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) if (x + dx >= 0 && y + dy >= 0) act.push((x + dx) + '_' + (y + dy));
    both((w) => { w.api.act(new Set(act)); w.api.go(undefined, W, H); });
    const D = (w) => { out.diff = 't' + t + ' ' + w; };
    // 질의 먼저(차례를 읽는 길이 스스로 세운다) — 나무째 견줌은 그 뒤
    for (let n = 0; n < 12 && !out.diff; n++) { const v = V[ri(4)], x = (v[0] + r() * 2 - 0.5) * CS, y = (v[1] + r() * 2 - 0.5) * CS, R = [12, 40, 150, 500][ri(4)];
      for (const g of ['b', 'c']) { const a = A.api[g](), b = B.api[g](), q = ids(a.queryRect(x - R, y - R, R * 2, R * 1.5)); out.q++; if (q) out.hit++;
        if (q !== ids(b.queryRect(x - R, y - R, R * 2, R * 1.5))) D(g + ' 네모'); else if (ids(a.queryCircle(x, y, R)) !== ids(b.queryCircle(x, y, R))) D(g + ' 원');
        else if (ids(a.queryCircleScratch(x, y, R)) !== ids(b.queryCircleScratch(x, y, R))) D(g + ' 빌린 원'); else { const m = a.findNearest(x, y, R), k = b.findNearest(x, y, R); if ((m.ref && m.ref.id) !== (k.ref && k.ref.id) || m.dist !== k.dist) D(g + ' 가까운 것'); } } }
    if (!out.diff) for (const g of ['b', 'c']) { const strip = (q) => q.divided + '[' + q.entities.map((e) => e.ref.id + '@' + e.x + ',' + e.y).join() + ']' + (q.divided ? [q.nw, q.ne, q.sw, q.se].map(strip).join('') : ''), b = B.api[g]();
      QT.sameTree(b, b); if (strip(A.api[g]()) !== strip(b)) D(g + ' 나무 꼴'); }
  }
  // 갈린 뒤에도 4v 가 세는지 보게 남은 셈을 싣는다
  Object.assign(out, { zvbad: AW.st.zvbad, bv: AW.st.bv, bskip: AW.st.bskip, why: AW.st.vwhy, upd: B.api.X.upd, add: B.api.X.add, n: B.api.X.n, full: A.api.S.rebuilt.bld, len: A.api.S.bld.length });
  console.log(JSON.stringify(out)); return;
}
let pass = 0, fail = 0; const ok = (c, m, d) => { c ? pass++ : fail++; console.log(`  ${c ? '✓' : '✗'} ${m}${d ? '  ' + d : ''}`); };
const Z = rd('zone.js'), has = /function _t2483Bld\(/.test(Z);
ok(has, '[전제] `_t2483Bld` 가 있다(옛 코드면 여기서 빨강)'); if (!has) { console.log(`\n${pass} 통과 · ${fail} 실패`); process.exit(1); }
ok(/const DEF = '4';/.test(rd('awake-raw.js')), '① 깬 몸 줄 켬 기본 = 4');
ok(/const T2483_LIVE = T1584_B && process\.env\.T2483_BLD_LIVE !== '0';/.test(Z), '① 손잡이 — 켬 기본 · `=0` 끔 · 값 4 위에서만');
ok(/if \(T1584_B\) \{[^\n]*\n\s*if \(T2483_LIVE\) \{ _t2483Bld\(S, W, H\); return; \} \}/.test(Z), '① 갈아 끼움은 값 4 문 안에만 선다');
const run = (b) => new Promise((res) => { const c = spawn(process.execPath, [__filename, '--child', b], { env: { ...process.env, T1498_AWAKE: '4v' } }); let o = '', e = ''; c.stdout.on('data', (d) => { o += d; }); c.stderr.on('data', (d) => { e += d; }); c.on('close', () => { try { res(JSON.parse(o)); } catch (x) { res({ err: (e || o).slice(0, 500) }); } }); });
Promise.all(['-', 'a', 'b', 'c', 'd'].map(run)).then(([N, a, b, c, d]) => {
  ok(!N.err && Object.values(N.ev).every((v) => v > 0) && N.hit > N.q * 0.3, '[전제] 대본이 갈래를 다 밟았고 질의가 걸린다', N.err || JSON.stringify(N.ev) + ` 걸림 ${N.hit}/${N.q}`);
  ok(!N.err && N.diff === null, '② 켬 = 끔 — 500 틱 · 나무 둘의 칸 꼴 · 차례 · 질의 넷', N.diff || '');
  ok(N.zvbad === 0 && N.bv === 500 && N.bskip > 100, '③ `4v` 어긋남 0 · 틱마다 견줌', `견줌 ${N.bv} · 건넘 ${N.bskip} · 어긋남 ${N.zvbad}`);
  ok(N.n === N.len && N.add < N.upd * N.len * 0.5, '③ 실제로 일부만 갈아 끼웠다', `넣은 항목 ${N.add} ↔ 통째면 약 ${N.upd * N.len}`);
  const bt = (R) => !R.err && !!R.diff && R.zvbad > 0, bd = (R) => R.err || `${R.diff} · 어긋남 ${R.zvbad}`;   // 자리 수는 `src` 가 1곳이 아니면 던진다
  ok(bt(a), '미끼 ⓐ 접기를 뗌 — 바꾼 자리 1곳 · 끔과 갈리고 `4v` 가 센다', bd(a));
  ok(bt(b), '미끼 ⓑ 순번 판을 안 올림 — 바꾼 자리 1곳 · 끔과 갈리고 `4v` 가 센다', bd(b));
  ok(bt(c), '미끼 ⓒ `delete` 가 청크 쓰기 판을 안 올림 — 바꾼 자리 1곳 · 끔과 갈리고 `4v` 가 센다', bd(c));
  ok(bt(d), '미끼 ⓓ 꺼진 청크를 안 뺌 — 바꾼 자리 1곳 · 끔과 갈리고 `4v` 가 센다', bd(d));
  console.log(`\n${pass} 통과 · ${fail} 실패`); process.exit(fail ? 1 : 0);
});
