#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다
// @bait 1
// === scripts/test-t2285-sites-fast.js — 곁일 현장 훑기(`_t2154Sites`)의 "있나" 질의가 종전 칸 질의와 같은 답 · 같은 판 짓기 차례 (T2285 · 값 무변 · `T2285_SITES_FAST=0` = 종전) ==========
//
// ★왜: 날 경계 뒤 마을 하나의 첫 훑기가 영토 + 나무 고리 5 ~ 7만 칸을 칸마다 `t325TreesAtCell`(사분나무 원 질의 + 색인 배열)로 물어 30 ~ 110 ms 였다(보고/T2285 §1).
// ★이 하네스가 지키는 계약(`server/zone.js` `_t2285SiteProbe` · `server/villages.js` `_t2285Fast` · `_t2154SitesOld`):
//   ㉠ 칸마다 `has(cx, cy)` = 종전 `_actEntitiesAtCell(cx, cy, types).length > 0` — 나무 · 군락 두 종 · 사분나무에 꽂힌 자리(e.x)와 개체 자리(r.x)가 어긋난 개체 ·
//      칸 경계 · 원 24 밖 귀퉁이 · 색인에만 있는 칸 · 둘 다 없는 칸 · 색인이 던지는 칸까지 · 자명 통과 금지(참 · 거짓 · 사분나무 답 · 색인 답이 다 나옴)
//   ㉡ 판 짓기(`_ringTable`) 부름 줄(청크 · 차례 · 횟수)이 종전과 같다 — 사분나무에 그 칸 개체가 있으면 색인을 안 묻는 것까지
//   ㉢ 마을 훑기 — 새 길(`_t2285Fast`) ↔ 종전 길(`_t2154SitesOld`)의 현장 목록(차례까지) · 고리 칸 수가 같다(영토 · 고리 · 음수 칸 · 영토 빈 마을)
//   ㉣ `T2285_SITES_FAST=0` 이면 종전 길 · `verify` 면 둘 다 돌려 견줌 · 부르는 자리는 `_t2154Sites` 한 곳
//   ㉤ 미끼 — 색인 판 고리를 찾은 뒤 끊으면(바꾼 자리 1) ㉡ 이 빨강
// 실제 판 견줌: 로컬 꼴 실제 시계 판 `T2285_SITES_FAST=verify` = 보고/T2285 §3.
'use strict';
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const { Quadtree } = (() => { const m = require(path.join(ROOT, 'server', 'quadtree.js')); return m.Quadtree ? m : { Quadtree: m }; })();
const { cellChunksOf } = require(path.join(ROOT, 'server', 'chunk.js'));
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const ZS = fs.readFileSync(path.join(ROOT, 'server', 'zone.js'), 'utf8'), VS = fs.readFileSync(path.join(ROOT, 'server', 'villages.js'), 'utf8');
const grab = (S, re) => (S.match(re) || [''])[0];
const OLD_ACT = grab(ZS, /\nfunction _actEntitiesAtCell\(cellX, cellY, types, raw\) \{[\s\S]*?\n\}\n/);
const OLD_IDX = grab(ZS, /\nfunction _idxAtCell\(cellX, cellY, raw, day\) \{[\s\S]*?\n\}\n/);
const PROBE = grab(ZS, /\nfunction _t2285SiteProbe\(kind, x0, y0, x1, y1\) \{[\s\S]*?\n\}\n/);
const VFAST = grab(VS, /\nfunction _t2285Fast\(vil, j\) \{[\s\S]*?\n\}\n/), VOLD = grab(VS, /\nfunction _t2154SitesOld\(vil, j, f\) \{[\s\S]*?\n\}\n/);
const BAIT_LINE = 'const a = _ringTable(q[i], q[i + 1], false, day).get(c);';
ok(OLD_ACT && OLD_IDX && PROBE && VFAST && VOLD, '[전제] 다섯 함수 글자를 찾았다', [OLD_ACT, OLD_IDX, PROBE, VFAST, VOLD].map((s) => s.length).join(' · '));

// ── 꾸민 세계 — 160 × 160 칸 · 청크 1,024 px(32칸) · 산 개체(사분나무) + 색인 개체(청크 판) ──
const N = 160, CS = 1024;
let _s = 2285; const rnd = () => ((_s = (_s * 1103515245 + 12345) >>> 0) / 4294967296);
const KINDS = ['tree', 'sapling', 'bush', 'rock', 'berry_bush'];
function makeWorld() {
  const qt = new Quadtree(0, 0, N * 32, N * 32);
  let id = 0;
  for (let i = 0; i < 2600; i++) {   // 산 개체 — 일부는 칸 귀퉁이 · 경계 · 꽂힌 자리 어긋남
    const t = KINDS[(rnd() * KINDS.length) | 0]; let x = rnd() * N * 32, y = rnd() * N * 32;
    const u = rnd(); if (u < 0.15) { x = Math.floor(x / 32) * 32 + (rnd() < 0.5 ? 0 : 31.999); y = Math.floor(y / 32) * 32 + (rnd() < 0.5 ? 0 : 31.999); }   // 귀퉁이(원 24 안 · 22.6)
    const r = { id: 'q' + id++, type: t, x, y };
    const ex = u > 0.9 ? x + (rnd() - 0.5) * 60 : x, ey = u > 0.9 ? y + (rnd() - 0.5) * 60 : y;   // 꽂힌 자리 어긋남(사각은 e · 원은 r)
    qt.insert({ x: ex, y: ey, ref: r });
  }
  const tables = new Map();   // 청크 키 → Map(칸 번호 → 개체 배열)
  for (let i = 0; i < 9000; i++) {
    const t = KINDS[(rnd() * KINDS.length) | 0], x = rnd() * N * 32, y = rnd() * N * 32;
    const qx = Math.floor(x / CS), qy = Math.floor(y / CS), k = qx + '_' + qy, c = Math.floor(x / 32) * 65536 + Math.floor(y / 32);
    let T = tables.get(k); if (!T) tables.set(k, (T = new Map()));
    const a = T.get(c); const e = { type: t, x, y }; if (a) a.push(e); else T.set(c, [e]);
  }
  return { qt, tables };
}
function makeZone(W, src) {   // 종전 · 새 함수를 같은 가짜 존 위에서
  const log = [], warns = [];
  const ctx = {
    qtResources: W.qt, chunkManager: { chunkSize: CS }, cellChunksOf, _cellNum: (x, y) => x * 65536 + y,
    _T325_TYPES: { tree: 1, sapling: 1 }, _t347Types: () => ({ bush: 1, berry_bush: 1 }),
    gameDayNow: () => 7, _idxWarnOnce: (w, e) => warns.push(String(e && e.message)),
    _ringTable: (qx, qy, raw, day) => { log.push(qx + '_' + qy + (raw ? 'r' : '') + '@' + day); if (qx === 3 && qy === 4) throw new Error('판 못 지음'); return W.tables.get(qx + '_' + qy) || new Map(); },
  };
  const names = Object.keys(ctx);
  const fn = new Function(...names, `${OLD_IDX}\n${OLD_ACT}\n${src}\nreturn { act: _actEntitiesAtCell, probe: _t2285SiteProbe };`);
  return Object.assign(fn(...names.map((k) => ctx[k])), { log, warns, ctx });
}
const W = makeWorld();
const cells = []; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) cells.push([x, y]);
cells.push([-1, 5], [5, -1]);   // 음수 칸(종전도 묻는다)

console.log('\n① 칸마다 같은 답 — 나무 · 군락');
for (const kind of ['tree', 'grove']) {
  const Zo = makeZone(W, PROBE), Zn = makeZone(W, PROBE);
  const types = kind === 'tree' ? Zo.ctx._T325_TYPES : Zo.ctx._t347Types();
  const has = Zn.probe(kind, -1, -1, N - 1, N - 1);
  let same = 0, yes = 0, qtYes = 0, idxYes = 0; const bad = [];
  for (const [cx, cy] of cells) {
    let a = null; try { a = Zo.act(cx, cy, types); } catch (e) { a = null; }
    const o = !!(a && a.length), n = has(cx, cy);
    if (o === n) same++; else if (bad.length < 4) bad.push(`${cx},${cy} 종전 ${o} 새 ${n}`);
    if (o) yes++;
    if (o) { const q = W.qt.queryCircle(cx * 32 + 16, cy * 32 + 16, 24).filter((r) => types[r.type] && Math.floor(r.x / 32) === cx && Math.floor(r.y / 32) === cy); if (q.length) qtYes++; else idxYes++; }
  }
  ok(same === cells.length, `① ${kind} 칸 ${cells.length} 같은 답`, `${same}/${cells.length} ${bad.join(' ; ')}`);
  ok(yes > 50 && yes < cells.length - 50 && qtYes > 20 && idxYes > 20, `① ${kind} 자명 통과 아님 — 있음 ${yes} · 사분나무 답 ${qtYes} · 색인 답 ${idxYes}`);
  console.log('\n② 판 짓기 부름 줄 같음 — ' + kind);
  ok(Zo.log.length > 1000 && Zo.log.join('|') === Zn.log.join('|'), `② ${kind} 판 짓기 ${Zo.log.length} ↔ ${Zn.log.length} 줄 같음(차례까지)`);
  ok(Zo.warns.length > 0 && Zo.warns.length === Zn.warns.length, `② ${kind} 색인이 던진 칸 — 경고 같은 수(종전 ${Zo.warns.length} · 새 ${Zn.warns.length})`);
}
// 꽂힌 자리 어긋남이 실제로 답을 가르는지(사각은 e · 원은 r) — 이 세계에 그런 개체가 있어야 ① 이 그 갈래를 본다
{ let n = 0; const walk = (q) => { for (const e of q.entities) if (e.x !== e.ref.x) n++; if (q.divided) { walk(q.nw); walk(q.ne); walk(q.sw); walk(q.se); } }; walk(W.qt); ok(n > 100, '① [전제] 꽂힌 자리 ≠ 개체 자리인 산 개체', n); }

console.log('\n③ 마을 훑기 — 새 길 ↔ 종전 길 목록 같음');
function vilRun(src, vil, j, Z) {
  const SZ = 32;
  const state = { deps: { t325TreesAtCell: (x, y) => Z.act(x, y, Z.ctx._T325_TYPES), t347GrovesAtCell: (x, y) => Z.act(x, y, Z.ctx._t347Types()), t2285SiteProbe: (k, a, b, c, d) => Z.probe(k, a, b, c, d) } };
  const _t398Cells = (v) => ({ xy: v._xy });
  const fn = new Function('state', 'SZ', '_t398Cells', `${VFAST}\n${VOLD}\nreturn { fast: _t2285Fast, old: _t2154SitesOld };`);
  const F = fn(state, SZ, _t398Cells);
  return src === 'fast' ? F.fast(vil, j) : F.old(vil, j, j === 'lumberjack' ? state.deps.t325TreesAtCell : state.deps.t347GrovesAtCell);
}
const vils = [];
for (let v = 0; v < 6; v++) {
  const t = new Set(), cx = 20 + ((rnd() * 120) | 0), cy = 20 + ((rnd() * 120) | 0);
  if (v !== 5) for (let i = 0; i < 300; i++) t.add((cx + ((rnd() * 30) | 0) - 15) + ',' + (cy + ((rnd() * 30) | 0) - 15));
  const xy = []; for (let dy = -25; dy <= 25; dy++) for (let dx = -25; dx <= 25; dx++) if (!t.has((cx + dx) + ',' + (cy + dy))) xy.push(cx + dx - (v === 1 ? 40 : 0), cy + dy);   // 마을 1 은 고리가 음수 칸까지
  vils.push({ name: 'v' + v, _terrSet: v === 5 ? new Set() : t, _xy: xy });
}
let lsame = 0, ltot = 0, lfound = 0, rfound = 0; const lbad = [];
for (const vil of vils) for (const j of ['lumberjack', 'forager']) {
  const Zo = makeZone(W, PROBE), Zn = makeZone(W, PROBE);
  const O = vilRun('old', vil, j, Zo), F = vilRun('fast', vil, j, Zn); ltot++;
  const a = JSON.stringify(O.list), b = JSON.stringify(F.list);
  if (a === b && O.n === F.n && Zo.log.join('|') === Zn.log.join('|')) lsame++; else lbad.push(`${vil.name} ${j} ${O.list.length}/${F.list.length} 고리 ${O.n}/${F.n}`);
  lfound += O.list.length; rfound += O.n;
}
ok(lsame === ltot, '③ 마을 6 × 갈래 2 — 목록(차례 · 자리) · 고리 칸 수 · 판 짓기 줄 같음', `${lsame}/${ltot} ${lbad.join(' ; ')}`);
ok(lfound > 500 && rfound > 200, '③ 자명 통과 아님 — 찾은 현장 · 그중 고리 칸', `${lfound} · ${rfound}`);

console.log('\n④ 손잡이 · 부르는 자리');
const SITES = grab(VS, /\nfunction _t2154Sites\(vil, j, day\) \{[\s\S]*?\n\}\n/);
ok(/const T2285_SITES_FAST = \(\(\) => \{ const s = process\.env\.T2285_SITES_FAST; return s === '0' \? 0 : \(s === 'verify' \? 2 : 1\); \}\)\(\);/.test(VS), '④ 손잡이 — `0` 만 끔 · `verify` 견줌 · 그 밖 켬');
ok(/if \(T2285_SITES_FAST && f && state\.deps\.t2285SiteProbe\)/.test(SITES) && /_t2154SitesOld\(vil, j, f\)/.test(SITES), '④ `_t2154Sites` 가 켬일 때만 새 길 · 끔은 종전 글자(`_t2154SitesOld`)');
ok((VS.match(/_t2285Fast\(/g) || []).length === 2 && (ZS.match(/_t2285SiteProbe\(/g) || []).length === 2, '④ 부르는 자리 하나씩(정의 + 한 곳)');
for (const [env, want] of [['0', 'off'], ['verify', 'verify'], ['', 'on']]) {
  const out = execFileSync(process.execPath, ['-e', "process.stdout.write(require('./server/villages').__t2285().mode)"], { cwd: ROOT, env: Object.assign({}, process.env, { T2285_SITES_FAST: env }), encoding: 'utf8' });
  ok(out === want, `④ T2285_SITES_FAST='${env}' → ${want}`, out);
}

console.log('\n⑤ 미끼 — 색인 판 고리를 찾은 뒤 끊으면');
const BAIT = PROBE.replace(BAIT_LINE, 'if (hit) break; ' + BAIT_LINE);
{ const Zo = makeZone(W, PROBE), Zb = makeZone(W, BAIT); const hb = Zb.probe('tree', -1, -1, N - 1, N - 1);
  for (const [cx, cy] of cells) { try { Zo.act(cx, cy, Zo.ctx._T325_TYPES); } catch (e) {} hb(cx, cy); }
  ok(PROBE.split(BAIT_LINE).length === 2 && BAIT !== PROBE && Zo.log.join('|') !== Zb.log.join('|'), '⑤ 미끼(바꾼 자리 1) — 판 짓기 줄이 갈린다 = ② 가 빨강이 될 수 있다', `${Zo.log.length} ↔ ${Zb.log.length}`); }

console.log(`\n결과: ${pass}/${fail}`);
process.exit(fail ? 1 : 0);
