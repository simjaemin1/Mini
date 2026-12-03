#!/usr/bin/env node
'use strict';
// @regress
// @bait 2
// === scripts/test-t1584-bld.js — 값 4 = 건물 색인 훑기 건넘(청크 건물 지도 쓰기 판) · bindMap 이 PMap 문을 지난다 [T1584] ===
//   존을 띄우지 않는다 — 자식 프로세스(손잡이 env 가 모듈을 읽을 때 정해지므로 팔마다 하나)가 진짜 `server/chunk.js`(ChunkManager · BMap) ·
//   `server/quadtree.js` · `server/awake-list.js` 를 싣고, `server/zone.js` 글자에서 `_rebuildSpatialInc` · `_spKeep` · `_bVerify`(제품 글자 그대로 — 사본 0)를 떠서 vm 에 싣는다.
//   ① 정적 — chunk.js `BMap` 이 set · delete · clear 셋 다 판을 올림 · `Chunk` 생성자 한 줄 · `.buildings = ` 재할당이 생성자 밖에 없음 ·
//      zone 건물 건넘 조건(`T1584_B` · `keysSame` · `bver()`) · `bindMap` 이 `Map.prototype` 을 바로 부르지 않음.
//   ② 동적(건물 색인) — 대본 600 틱(씨앗 고정): 건물 넣기 · 빼기 · 같은 열쇠 덮어쓰기(새 객체 · 같은 객체) · 문 밖 직접 지움 · 청크 비우기 · 옮기기(빼고 다시 넣기) ·
//      활성 청크 집합 바꾸기(창 옮김 · 같은 글자 새 객체 · 차례만 바꿈 · 크기 바뀜) · 청크 새로 생김 · 아무 일 없는 틱(대부분).
//      팔: 끔 ↔ 값 4 ↔ 값 4v: 틱마다 `S.bld`(항목 ref · x · y 차례) · `qtBuildings` 질의(rect · circle 차례) · `qtColl` 질의 · `S.kept/rebuilt.bld` 가 끔과 비트 같다.
//      값 4 는 실제로 건넜다(`bskip` · `bfull`) · 4v 는 `zvbad` 0 · `bv` 가 돈다 · 끔은 `bskip` 0.
//   ③ 동적(bindMap) — `T1348_LOOP` 켬(기본)에서 PMap + `BC.bindMap` 을 건 지도에 set · delete · clear 하면 PMap 의 쓰기가 실제로 돈다(`AW.wver` 오름 · 부름 셈).
//      종전 글자(`Map.prototype` 을 바로 부름 — 이 파일에 박음)로 바꾼 body-cols 사본은 그 문을 안 지난다(부름 0 · wver 그대로) — 같은 하네스 안에서 둘을 견준다.
//   ★미끼 둘 [T1356 규약 — 바꾼 자리 1곳 · 그 판정 줄이 빨강 · 사본이 문법 오류로 죽은 빨강은 거른다]:
//      ⓐ 문을 안 지나는 쓰기 — chunk.js 사본의 `BMap.delete` 에서 `_bver++` 를 뗌 → 값 4 의 ⓐ 색인 줄이 끔과 갈린다 · 4v 가 어긋남을 센다
//      ⓑ 끔에서 다른 사본 — zone 글자 사본에서 건물 건넘의 손잡이 문(건넘 조건의 `T1584_B && ` · 판 기록 줄의 `if (T1584_B)` — 바로 이어진 한 덩이)을 뗌 → 끔 팔이 끔(제품)과 갈리고 `bskip` > 0
//        (제품은 손잡이 문이 둘로 겹쳐 있다 — 하나만 떼면 끔에서 판이 안 적혀 건너지 않는다 = 방어가 겹쳤다는 뜻이라 한 덩이로 뗀다)
//   날짜 · 벽시계를 안 쓴다(틱 번호 · 고정 수 대본만).
const path = require('path'), fs = require('fs'), os = require('os'), vm = require('vm'), Module = require('module'), { spawnSync } = require('child_process');
if (require.main === module) require('./lib-port').noCentral();   // [T1288 ⑯d] 존을 안 띄운다
const ROOT = path.join(__dirname, '..');
const SV = path.join(ROOT, 'server');

// 종전 글자(T1584 앞의 body-cols.js bindMap 첫 줄) — ③ 에서 이 줄로 바꾼 사본이 PMap 문을 건너뛴다는 것을 보인다
const OLD_BIND_LINE = 'const mget = Map.prototype.get, mset = Map.prototype.set, mdel = Map.prototype.delete, mclr = Map.prototype.clear;';
const NEW_BIND_LINE = 'const pr = Object.getPrototypeOf(M), mget = pr.get, mset = pr.set, mdel = pr.delete, mclr = pr.clear;';

// 제품 파일을 `realFile` 이름으로 싣는다(상대 require 가 server/ 기준으로 풀리게) — 글자는 사본이어도 된다(미끼)
function loadAs(realFile, srcText) { const m = new Module(realFile, module); m.filename = realFile; m.paths = Module._nodeModulePaths(path.dirname(realFile)); m._compile(srcText, realFile); return m.exports; }
const cut = (Z, a, b) => { const i = Z.indexOf(a), j = Z.indexOf(b, i); if (i < 0 || j < 0) throw new Error('자를 자리 없음: ' + a.slice(0, 40)); return Z.slice(i, j); };

// ── 자식 ② : 한 팔(env 가 손잡이) ─────────────────────────────────────────────────
if (process.argv[2] === '--child') {
  const zoneFile = process.argv[3], chunkFile = process.argv[4], outFile = process.argv[5];
  const Z = fs.readFileSync(zoneFile, 'utf8');
  const SS = require(path.join(SV, 'stand-skip.js')), AW = require(path.join(SV, 'awake-list.js')), BC = require(path.join(SV, 'body-cols.js'));
  const { Quadtree, QuadtreeInc } = require(path.join(SV, 'quadtree.js'));
  const CK = loadAs(path.join(SV, 'chunk.js'), fs.readFileSync(chunkFile, 'utf8'));
  const W = 1000, H = 1000, CS = 100;
  const cm = new CK.ChunkManager(W, H, CS);
  const players = new Map();
  for (let i = 0; i < 3; i++) players.set('h' + i, { pid: 'h' + i, x: 150 + i * 300, y: 200 + i * 250, hp: 10 });
  const T1498_AW1 = SS.AW_ON && AW.LEVEL >= 1;
  const T1584_B = T1498_AW1 && AW.LEVEL >= 4 && CK.BV_ON;   // zone 의 같은 식
  const ctx = { players, mobs: new Map(), SS, AW, BC, Quadtree, QuadtreeInc, process, console, Math, Object, Float64Array, Number, Infinity,
    T1554_Z: false, T1554_ZV: false, T1584_B, T1584_BV: T1584_B && AW.VERIFY, _CK: CK, T1498_AW2: false, T676_STAMP: true, T1322_PF: false,
    COLL_TYPES: new Set(['wall', 'door']), chunkManager: cm };
  vm.createContext(ctx);
  const head = cut(Z, 'const _spInc = ', 'function _t774Act(');
  const zsrc = cut(Z, 'const _zS = ', 'function _rebuildSpatialInc(');   // `_zVerify` · `_bS` · `_bVerify` · `_zSepV`
  const idx = cut(Z, 'function _rebuildSpatialInc(', 'function rebuildSpatialIndex(');
  const prelude = 'let activeChunkKeys = new Set(), qtPlayers, qtMobs, qtResources, qtBuildings, qtColl;\n';
  const epilog = '\nthis.__api = { rebuild: _rebuildSpatialInc, spInc: _spInc, bld: () => qtBuildings, coll: () => qtColl, setActive: (s) => { activeChunkKeys = s; }, active: () => activeChunkKeys };';
  vm.runInContext([prelude, head, zsrc, idx, epilog].join('\n'), ctx, { filename: 'zone-excerpt.js' });
  const api = ctx.__api;
  let sd = 1584; const r = () => ((sd = (sd * 1664525 + 1013904223) >>> 0) / 4294967296);
  const num = (v) => (Object.is(v, -0) ? '-0' : String(v));
  const TYPES = ['wall', 'hut', 'door', 'hut'];
  let bn = 0; const bl = [];   // 하네스가 따로 세는 살아 있는 건물(어느 팔이든 같은 대본)
  const mkb = (lo, hi) => ({ id: 'b' + (bn++), x: Math.floor(lo + r() * (hi - lo)), y: Math.floor(lo + r() * (hi - lo)), type: TYPES[Math.floor(r() * 4)] });
  const ins = (b) => { cm.insertBuilding(b); bl.push(b); };
  const del = (b) => { cm.removeBuilding(b); bl.splice(bl.indexOf(b), 1); };
  const ev = { ins: 0, del: 0, dup: 0, same: 0, raw: 0, clr: 0, mv: 0, win: 0, copy: 0, rev: 0, size: 0, newChunk: 0 };
  for (let i = 0; i < 40; i++) ins(mkb(0, 500));
  let wx = 1, wy = 1, ws = 3;
  const keysOf = () => { const s = new Set(); for (let dx = 0; dx < ws; dx++) for (let dy = 0; dy < ws; dy++) { if (wx + dx < 10 && wy + dy < 10) s.add(cm.keyOf(wx + dx, wy + dy)); } return s; };
  api.setActive(keysOf());
  const rects = [[0, 0, 500, 500], [200, 200, 300, 300], [450, 100, 400, 450], [0, 500, 1000, 500]];
  const trace = [];
  for (let t = 0; t < 600; t++) {
    // 1. 건물 쓰기(대부분 0건)
    const u = r(), nc = cm.chunks.size;
    // 쓰기가 활성 청크에 떨어지게 기운다(활성 밖 쓰기만 하면 색인이 안 변해 판을 안 올려도 같은 답 — 미끼가 못 문다)
    const pickB = () => { const act = api.active(), inA = bl.filter((x) => act.has(x._chunkKey)); return inA.length && r() < 0.75 ? inA[Math.floor(r() * inA.length)] : bl[Math.floor(r() * bl.length)]; };
    const mkIn = () => { if (r() < 0.5) return mkb(0, 1000); const b = mkb(0, 1); b.x = Math.floor((wx + r() * ws) * CS) % 1000; b.y = Math.floor((wy + r() * ws) * CS) % 1000; return b; };
    if (u < 0.035) { ins(mkIn()); ev.ins++; }
    else if (u < 0.060 && bl.length) { del(pickB()); ev.del++; }
    else if (u < 0.072 && bl.length) { const o = pickB(), nb = { id: o.id, x: o.x, y: o.y, type: o.type }; cm.insertBuilding(nb); bl[bl.indexOf(o)] = nb; ev.dup++; }   // 같은 열쇠 새 객체
    else if (u < 0.082 && bl.length) { const o = pickB(); cm.chunks.get(o._chunkKey).buildings.set(o.id, o); ev.same++; }   // 같은 열쇠 같은 객체
    else if (u < 0.090 && bl.length) { const o = pickB(); cm.chunks.get(o._chunkKey).buildings.delete(o.id); bl.splice(bl.indexOf(o), 1); ev.raw++; }   // 문 밖 직접 지움(villages.js 꼴)
    else if (u < 0.094 && cm.chunks.size) { const ks = [...cm.chunks.keys()], k = ks[Math.floor(r() * ks.length)]; cm.chunks.get(k).buildings.clear(); for (let i = bl.length - 1; i >= 0; i--) if (bl[i]._chunkKey === k) bl.splice(i, 1); ev.clr++; }
    else if (u < 0.102 && bl.length) { const o = pickB(); del(o); ins({ id: o.id, x: Math.floor(r() * 1000), y: Math.floor(r() * 1000), type: o.type }); ev.mv++; }   // 옮기기 = 빼고 다시 넣기
    if (cm.chunks.size > nc) ev.newChunk++;
    // 2. 활성 청크 집합(zone 은 틱마다 새로 짓는다 — 글자 · 차례가 같으면 같은 집합)
    const q = r();
    if (q < 0.04) { wx = Math.floor(r() * 8); wy = Math.floor(r() * 8); api.setActive(keysOf()); ev.win++; }
    else if (q < 0.10) { api.setActive(new Set(api.active())); ev.copy++; }
    else if (q < 0.12 && api.active().size > 1) { api.setActive(new Set([...api.active()].reverse())); ev.rev++; }
    else if (q < 0.14) { ws = 2 + Math.floor(r() * 3); api.setActive(keysOf()); ev.size++; }
    // 3. 공간 색인(틱 머리)
    api.rebuild(undefined, W, H);
    const S = api.spInc, qb = api.bld(), qc = api.coll();
    trace.push({
      bld: S.bld.map((e) => e.ref.id + ':' + num(e.x) + ',' + num(e.y)).join(' '),
      qb: rects.map(([x, y, w, h]) => qb.queryRect(x, y, w, h).map((e) => (e.ref || e).id).join(',')).join(' / ') + ' | ' + qb.queryCircle(400, 400, 260).map((e) => (e.ref || e).id).join(','),
      qc: rects.map(([x, y, w, h]) => qc.queryRect(x, y, w, h).map((e) => (e.ref || e).id).join(',')).join(' / ') + ' | ' + qc.queryCircle(300, 600, 300).map((e) => (e.ref || e).id).join(','),
      cnt: S.kept.bld + '/' + S.rebuilt.bld + ' ' + S.bld.length,
    });
  }
  fs.writeFileSync(outFile, JSON.stringify({ trace, ev, st: AW.st, t1584: T1584_B, bvOn: CK.BV_ON, isBMap: cm.chunks.size > 0 && cm.chunks.values().next().value.buildings.constructor.name }));
  return;
}

// ── 자식 ③ : bindMap — PMap 문을 지나나 ─────────────────────────────────────────────
if (process.argv[2] === '--bind') {
  const outFile = process.argv[3], BCF = path.join(SV, 'body-cols.js');
  const SS = require(path.join(SV, 'stand-skip.js')), AW = require(path.join(SV, 'awake-list.js'));
  const BCnew = require(BCF);
  const src = fs.readFileSync(BCF, 'utf8');
  const nOld = src.split(NEW_BIND_LINE).length - 1;
  const BCold = nOld === 1 ? loadAs(BCF, src.replace(NEW_BIND_LINE, () => OLD_BIND_LINE)) : null;   // 바꾼 자리 1곳 — 종전 글자 사본
  const P = SS.LOOP ? SS.PMap : null, orig = { set: P && P.prototype.set, delete: P && P.prototype.delete, clear: P && P.prototype.clear };
  const calls = { set: 0, del: 0, clr: 0 };
  if (P) {   // bindMap 이 프로토타입 함수를 잡기 전에 감싼다(부름 셈)
    P.prototype.set = function (k, v) { calls.set++; return orig.set.call(this, k, v); };
    P.prototype.delete = function (k) { calls.del++; return orig.delete.call(this, k); };
    P.prototype.clear = function () { calls.clr++; return orig.clear.call(this); };
  }
  const probe = (B) => {
    const M = P ? new P() : new Map();
    calls.set = calls.del = calls.clr = 0;
    const w0 = AW.wver(), s0 = AW.st.set, d0 = AW.st.del, c0 = AW.st.clr;
    B.bindMap(M);
    M.set('a', { pid: 'a', isNpc: false }); M.set('a', { pid: 'a', isNpc: false }); M.set('b', { pid: 'b', isNpc: true });
    M.delete('a'); M.clear();
    return { calls: Object.assign({}, calls), dw: AW.wver() - w0, dset: AW.st.set - s0, ddel: AW.st.del - d0, dclr: AW.st.clr - c0, size: M.size, isP: !!P && M instanceof P };
  };
  const out = { nOld, loop: SS.LOOP, awOn: SS.AW_ON, level: AW.LEVEL, protoIsMap: !!P && Object.getPrototypeOf(new P()) === P.prototype };
  out.neu = probe(BCnew);
  out.old = BCold ? probe(BCold) : null;
  if (!P) { const M = new Map(); BCnew.bindMap(M); M.set('x', 1); out.plain = { got: M.get('x'), sameProto: Object.getPrototypeOf(M) === Map.prototype }; }
  fs.writeFileSync(outFile, JSON.stringify(out));
  return;
}

// ── 어미 ───────────────────────────────────────────────────────────────────────
let pass = 0, fail = 0;
const ok = (c, m, d) => { if (c) { pass++; console.log('  ✓ ' + m + (d !== undefined && d !== '' ? '  ' + d : '')); } else { fail++; console.log('  ✗ ' + m + (d !== undefined && d !== '' ? '  ' + d : '')); } };
const ZF = path.join(SV, 'zone.js'), ZS = fs.readFileSync(ZF, 'utf8'), CF = path.join(SV, 'chunk.js'), CS_ = fs.readFileSync(CF, 'utf8');
const BF = path.join(SV, 'body-cols.js'), BS = fs.readFileSync(BF, 'utf8');
const hasBMap = /class BMap extends Map/.test(CS_) && /\bbver\b/.test(CS_);
ok(hasBMap, '[전제] chunk.js 에 건물 쓰기 판(`BMap` · `bver`)이 있다(옛 코드면 여기서 빨강)');
if (!hasBMap) { console.log(`\n${pass} 통과 · ${fail} 실패`); process.exit(1); }

// ── ① 정적 ─────────────────────────────────────────────────────────────────────
console.log('\n① 정적 — 건물 쓰기 판 · 생성자 · 재할당 · 건넘 조건 · bindMap');
const codeOnly = require('./code-only.js');   // 정본 하나(T171)
const bm = /class BMap extends Map \{([\s\S]*?)\n\}/.exec(CS_), bmBody = bm ? bm[1] : '';
for (const [fn, re] of [['set', /\bset\(k, v\) \{ _bver\+\+; return super\.set\(k, v\); \}/], ['delete', /\bdelete\(k\) \{ _bver\+\+; return super\.delete\(k\); \}/], ['clear', /\bclear\(\) \{ _bver\+\+; return super\.clear\(\); \}/]]) {
  ok(re.test(bmBody), `① BMap.${fn} 가 판(_bver)을 올리고 종전 ${fn} 을 부른다`);
}
ok(/const _BV_ON = \/\^\[4-9\]v\?\$\/\.test\(/.test(CS_), '① 판 손잡이 `_BV_ON` = `T1498_AWAKE` 4 이상(`/^[4-9]v?$/`)');
const ctor = /class Chunk \{\s*constructor\(cx, cy\) \{([\s\S]*?)\n  \}/.exec(CS_);
ok(!!ctor && /this\.buildings = _BV_ON \? new BMap\(\) : new Map\(\);/.test(ctor[1]), '① `Chunk` 생성자가 `_BV_ON ? new BMap() : new Map()` 로 건물 지도를 짓는다');
const reassign = [];
const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const f = path.join(d, e.name); if (e.isDirectory()) { if (e.name !== 'node_modules') walk(f); } else if (/\.(js|cjs|mjs)$/.test(e.name)) { const L = codeOnly(fs.readFileSync(f, 'utf8')).split('\n'); L.forEach((l, i) => { if (/\.buildings\s*=(?!=)/.test(l)) reassign.push(path.relative(ROOT, f) + ':' + (i + 1)); }); } } };
walk(SV);
const ctorAt = CS_.slice(0, CS_.indexOf('this.buildings = _BV_ON')).split('\n').length;
ok(reassign.length === 1 && reassign[0] === 'server/chunk.js:' + ctorAt, '① 레포 server/ 어디에도 `.buildings = ` 재할당이 생성자 밖에 없다(밖에서 맨 Map 으로 바꾸면 쓰기 판이 샌다)', reassign.join(' · '));
ok(/if \(T1584_B && keysSame && _bS\.ok && _bS\.v === _CK\.bver\(\) && qtBuildings instanceof QuadtreeInc\) \{/.test(ZS), '① zone 건물 건넘 조건에 `T1584_B` · `keysSame` · `_bS.ok` · `bver()` 판 견줌 · 나무 꼴이 다 있다');
ok(/const T1584_B = T1498_AW1 && AW\.LEVEL >= 4 && _CK\.BV_ON, T1584_BV = T1584_B && AW\.VERIFY;/.test(ZS), '① 손잡이 `T1584_B` 는 값 4 이상 · 판이 서 있을 때만(`_CK.BV_ON`) · `4v` 가 verify');
const bi = BS.indexOf('function bindMap(M) {'), bj = BS.indexOf('\n}\n', bi), bind = codeOnly(BS.slice(bi, bj));
ok(bi >= 0 && /Object\.getPrototypeOf\(M\)/.test(bind) && !/Map\.prototype/.test(bind), '① `bindMap` 이 `Map.prototype` 을 바로 부르지 않고 지도 제 꼴(`getPrototypeOf(M)`)의 쓰기를 부른다');

// ── 자식 돌리기 ─────────────────────────────────────────────────────────────────
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 't1584-'));
let runN = 0;
const cleanEnv = (env) => { const e = Object.assign({}, process.env); for (const k of ['T1498_AWAKE', 'T1145_XY_COLS', 'T1348_LOOP', 'T1322_PREFILTER', 'T774_ACTIVE_COL']) delete e[k]; return Object.assign(e, env); };
function runChild(args, env) {
  const of = path.join(TMP, 'out-' + (++runN) + '.json');
  const r = spawnSync(process.execPath, [__filename, ...args, of], { env: cleanEnv(env), encoding: 'utf8', maxBuffer: 1 << 28 });
  try { return JSON.parse(fs.readFileSync(of, 'utf8')); } catch (x) { return { err: 'no-output ' + (r.stderr || '').slice(0, 600) }; }
}
const arm = (env, zf, cf) => runChild(['--child', zf || ZF, cf || CF], env);
const put = (name, src) => { const f = path.join(TMP, name); fs.writeFileSync(f, src); return f; };
const bait = (src, a, b) => { const n = src.split(a).length - 1; return { src: n === 1 ? src.replace(a, () => b) : null, n }; };
const COMP = [['bld', 'ⓐ 색인 줄(항목 ref · x · y 차례)'], ['qb', 'ⓑ 건물 나무 질의(rect · circle 차례)'], ['qc', 'ⓒ 벽 나무 질의(qtColl)'], ['cnt', 'ⓓ 지킴 · 새로 지음 셈(kept/rebuilt.bld)']];
const sameC = (A, B, c) => !!A && !!B && !A.err && !B.err && A.trace.length === B.trace.length && A.trace.every((row, i) => row[c] === B.trace[i][c]);
const firstDiff = (A, B, c) => { if (!A || !B || A.err || B.err) return '(판 없음)'; const i = A.trace.findIndex((row, k) => row[c] !== B.trace[k][c]); return i < 0 ? '' : '틱 ' + i; };

// ── ② 동적 ─────────────────────────────────────────────────────────────────────
console.log('\n② 동적 — 끔 ↔ 값 4 ↔ 값 4v: 600 틱 · 틱마다 같다');
const OFF = arm({}), ON4 = arm({ T1498_AWAKE: '4' }), ON4V = arm({ T1498_AWAKE: '4v' });
ok(![OFF, ON4, ON4V].some((x) => x.err), '[전제] 세 판이 돌았다', [OFF, ON4, ON4V].map((x) => x.err || 'ok').join(' · '));
ok(OFF.t1584 === false && OFF.bvOn === false && OFF.isBMap === 'Map' && ON4.t1584 === true && ON4.isBMap === 'BMap' && ON4V.t1584 === true && ON4V.isBMap === 'BMap', '[전제] 손잡이 — 끔은 맨 Map · 값 4 · 4v 는 BMap 과 건넘이 선다', `${OFF.isBMap}/${ON4.isBMap}/${ON4V.isBMap}`);
const ev = ON4.ev || {};
ok(ev.ins > 10 && ev.del > 8 && ev.dup > 3 && ev.same > 2 && ev.raw > 2 && ev.clr >= 1 && ev.mv > 2 && ev.win > 10 && ev.copy > 15 && ev.rev > 5 && ev.size > 5 && ev.newChunk > 3, '[전제] 대본이 갈래를 다 밟았다 — 넣기 · 빼기 · 덮어쓰기 둘 · 문 밖 지움 · 청크 비움 · 옮기기 · 활성 집합 넷 · 새 청크', JSON.stringify(ev));
for (const [nm, B] of [['값 4 = 끔', ON4], ['값 4v = 끔', ON4V]]) for (const [c, label] of COMP) ok(sameC(OFF, B, c), `② ${nm} — ${label}`, sameC(OFF, B, c) ? '' : firstDiff(OFF, B, c));
const s4 = ON4.st || {}, sv = ON4V.st || {}, s0 = OFF.st || {};
ok(s4.bskip > 300 && s4.bfull > 10 && s4.bskip + s4.bfull === 600, '② 값 4 는 실제로 건넜다 — 건넘 · 훑음(둘을 더하면 틱 수)', `bskip ${s4.bskip} bfull ${s4.bfull}`);
ok(sv.zvbad === 0 && sv.bv > 300 && sv.bskip > 300, '② 값 4v — 건넌 판마다 종전 훑기로 다시 셈해 견줌 · 어긋남 0', `bv ${sv.bv} zvbad ${sv.zvbad} bskip ${sv.bskip}`);
ok(s0.bskip === 0 && s0.bfull === 0 && s0.bv === 0, '② 끔은 아무것도 안 건넜다(셈 0)', `bskip ${s0.bskip} bfull ${s0.bfull}`);

// ── ③ bindMap ──────────────────────────────────────────────────────────────────
console.log('\n③ 동적 — bindMap 이 PMap 의 쓰기 문을 지난다(종전 글자는 안 지난다)');
const BD = runChild(['--bind'], { T1498_AWAKE: '3' }), BP = runChild(['--bind'], { T1348_LOOP: '0' });
ok(!BD.err && BD.loop === true && BD.awOn === true && BD.level === 3 && BD.protoIsMap === true, '[전제] T1348_LOOP 켬(기본) · 값 3 — players 는 PMap', BD.err || `loop ${BD.loop} awOn ${BD.awOn} level ${BD.level}`);
const nw = BD.neu || {}, od = BD.old || {};
ok(nw.calls && nw.calls.set === 3 && nw.calls.del === 1 && nw.calls.clr === 1 && nw.isP === true, '③ 지금 글자 — set 둘 · 새 열쇠 하나 · delete · clear 가 PMap 의 쓰기를 실제로 부른다(부름 3 · 1 · 1)', JSON.stringify(nw.calls));
ok(nw.dw >= 5 && nw.dset === 3 && nw.ddel >= 1 && nw.dclr === 1, '③ 지금 글자 — 깬 몸 줄 문이 돈다(`AW.wver` 오름 · 사람 줄 set 3 · del · clr 1)', `wver +${nw.dw} set ${nw.dset} del ${nw.ddel} clr ${nw.dclr}`);
ok(BD.nOld === 1 && od.calls && od.calls.set === 0 && od.calls.del === 0 && od.calls.clr === 0 && od.dw === 0 && od.dset === 0 && od.dclr === 0, '③ 종전 글자(`Map.prototype` 을 바로 부름 · 바꾼 자리 1곳)는 PMap 문을 건너뛴다 — 부름 0 · `wver` 그대로 · 사람 줄 0', od.calls ? JSON.stringify(od.calls) + ' dw ' + od.dw : '(종전 사본 없음)');
ok(nw.size === 0 && od.size === 0, '③ 두 글자 모두 지도 내용은 같다(set · delete · clear 가 끝에 빈 지도)', `${nw.size}/${od.size}`);
ok(!BP.err && BP.loop === false && BP.plain && BP.plain.got === 1 && BP.plain.sameProto === true && BP.neu.calls.set === 0, '③ 맨 Map(`T1348_LOOP=0`)이면 지도 제 꼴 = `Map.prototype` — 종전과 같은 함수라 동작이 같다', BP.err || JSON.stringify(BP.plain));

// ── 미끼 ───────────────────────────────────────────────────────────────────────
console.log('\n★ 미끼 — 바꾼 자리 1곳 · 그 판정 줄이 빨강');
{ const b = bait(CS_, 'delete(k) { _bver++; return super.delete(k); }', 'delete(k) { return super.delete(k); }');
  const cf = b.src && put('chunk-bait.js', b.src), B4 = cf && arm({ T1498_AWAKE: '4' }, ZF, cf), B4V = cf && arm({ T1498_AWAKE: '4v' }, ZF, cf);
  ok(b.n === 1 && !B4.err && !B4V.err && !sameC(OFF, B4, 'bld'), '미끼 ⓐ chunk.js 사본의 `BMap.delete` 에서 `_bver++` 를 뗌 — 바꾼 자리 1곳 · 값 4 의 ⓐ 색인 줄 빨강(끔과 다름)', (B4 && B4.err) || firstDiff(OFF, B4 || {}, 'bld'));
  ok(b.n === 1 && !B4V.err && B4V.st && B4V.st.zvbad > 0, '미끼 ⓐ 같은 자리 — 4v 가 어긋남을 센다(zvbad > 0)', (B4V && B4V.err) || (B4V && B4V.st && 'zvbad ' + B4V.st.zvbad)); }
{ const i = ZS.indexOf('if (T1584_B && keysSame'), jm = 'if (T1584_B) {', j = ZS.indexOf(jm, i);
  const region = i >= 0 && j > i ? ZS.slice(i, j + jm.length) : '';
  const neu = region.replace('T1584_B && ', '').replace(jm, 'if (true) {');
  const b = bait(ZS, region, neu);   // 바로 이어진 한 덩이(건넘 조건 + 판 기록 줄의 손잡이 문) — 한 군데
  const zf = b.src && put('zone-bait.js', b.src), R = zf && arm({}, zf);
  ok(b.n === 1 && R && !R.err && !sameC(OFF, R, 'bld'), '미끼 ⓑ zone 글자 사본에서 건물 건넘의 손잡이 문을 뗌(한 덩이) — 바꾼 자리 1곳 · 끔 팔의 ⓐ 색인 줄이 끔(제품)과 갈려 빨강', (R && R.err) || firstDiff(OFF, R || {}, 'bld'));
  ok(b.n === 1 && R && !R.err && R.st && R.st.bskip > 0, '미끼 ⓑ 같은 자리 — 끔 팔이 건넌다(bskip > 0 · 끔은 0이어야 한다)', (R && R.err) || (R && R.st && 'bskip ' + R.st.bskip)); }

try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (e) {}
console.log(`\n${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
