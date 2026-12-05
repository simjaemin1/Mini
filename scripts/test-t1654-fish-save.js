#!/usr/bin/env node
// @regress
// @bait 2   ← [T1654] 미끼 둘 — 틱 저장 문이 만땅 칸을 메모리에서 안 지우는 사본(존 소스 바꾼 자리 1곳 → ⓐ 빨강) · 묶음 저장이 장부에 없는 열쇠를 안 지우는 사본(→ ⓑ 빨강)
// === scripts/test-t1654-fish-save.js — 어장 틱 저장을 묶는다(T1654_FISH_SAVE · 끔 기본) — 메모리 장부는 종전과 같고 DB 는 묶음 뒤 종전과 같다 ===
//   ⓐ 메모리 무변 — 같은 틱 저장 차례(번짐 끝 저장 · 만땅 지움 · 정리)를 종전 문(`_fishSave`)과 새 문(`_t1654Mark`)으로 돌리면 장부(칸 · 버킷)가 칸마다 같다
//   ⓑ DB 무변 — 새 문으로 돌리고 `_t1654Flush` 한 뒤의 DB 행 = 종전 문이 그때그때 쓴 DB 행(열쇠 · 재고 · t 다 같음 · 지운 열쇠 포함) · 한 번에 한 트랜잭션
//   ⓒ 존 소스 — 끔 = 종전 줄(틱 저장 `_fishSave` · 정리에서 바로 지움) · 켬 = 틱 24번(게임 하루)마다 묶음 · 곱게 내릴 때 묶음 · 어획 저장 문은 그대로
//   날짜 · 벽시계 0 — 판 시계 없음(존 소스의 T1654 갈래 글자를 떼어 가짜 장부 · 가짜 DB 위에서 돈다).
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const ZSRC_PATH = path.join(ROOT, 'server', 'zone.js');

// 미끼 사본 자리(정확히 1곳씩)
const BAITS = {
  nodel: ["  if (r.s >= Fishing.CFG.CELL_K) { if (key.startsWith('B:')) Fishing.fishBuckets.delete(key.slice(2)); else Fishing.fishCells.delete(key); }\n  _t1654Dirty.add(key);", "  _t1654Dirty.add(key);"],
  nodrop: ["    rows.push(r && r.s < Fishing.CFG.CELL_K ? [key, r.s, r.t] : [key, null, 0]);", "    if (r && r.s < Fishing.CFG.CELL_K) rows.push([key, r.s, r.t]);"],
};

let pass = 0, fail = 0; const failed = [];
function t(name, fn) { try { fn(); pass++; console.log('  ✓ ' + name); } catch (e) { fail++; failed.push(name); console.log('  ✗ ' + name + '  ' + String(e && e.message || e).replace(/\n[^]*/, "")); } }

function slice(src, a, b) { const i = src.indexOf(a); if (i < 0) throw new Error('자리 없음: ' + a.slice(0, 40)); const j = src.indexOf(b, i); if (j < 0) throw new Error('끝 없음: ' + b.slice(0, 40)); return src.slice(i, j); }

// 존 소스에서 `_fishSave` 와 T1654 갈래를 떼어 가짜 세계에 싣는다
function build(src) {
  const save = slice(src, 'function _fishSave(key, r) {', '\n// 회복은');
  const t54 = slice(src, 'const T1654_FISH_SAVE = ', '\nlet _t1596GameAt');
  const K = 1;
  const W = { fishCells: new Map(), fishBuckets: new Map(), rows: new Map(), tx: 0, ops: 0 };
  const Fishing = { CFG: { CELL_K: K }, fishCells: W.fishCells, fishBuckets: W.fishBuckets };
  const db = {
    upsertFishCell(k, s, t) { W.rows.set(k, [s, t]); W.ops++; },
    deleteFishCell(k) { W.rows.delete(k); W.ops++; },
    saveFishCellsTx(rows) { W.tx++; for (const r of rows) { if (r[1] == null) W.rows.delete(r[0]); else W.rows.set(r[0], [r[1], r[2]]); } },
  };
  const f = new Function('Fishing', 'db', 'ZONE_ID', 'process', save + '\n' + t54 + '\nreturn { _fishSave, _t1654Mark, _t1654Flush, _t1654Dirty };');
  const api = f(Fishing, db, 'test', { env: { T1654_FISH_SAVE: '1' } });
  return { W, api };
}

// 결정론 난수(시드 고정)
function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

// 한 판 = 틱 n 번: 칸 몇 개를 바꾸고(번짐 · 재생 꼴) 틱 저장 문으로 저장 · 만땅 정리(존 정리 줄과 같은 꼴) · 가끔 어획(즉시 `_fishSave`)
function play(mode, src, seed, ticks) {
  const { W, api } = build(src);
  const R = rng(seed);
  for (let i = 0; i < 40; i++) { W.fishCells.set(i + '_0', { s: R() * 0.9, t: 0 }); api._fishSave(i + '_0', W.fishCells.get(i + '_0')); }
  for (let i = 0; i < 6; i++) { W.fishBuckets.set('v' + i, { s: R() * 0.9, t: 0, K: null }); api._fishSave('B:v' + i, W.fishBuckets.get('v' + i)); }
  const sv = mode === 'old' ? api._fishSave : api._t1654Mark;
  for (let t = 1; t <= ticks; t++) {
    // 번짐 끝 저장(전 칸 · 값이 오르고 일부는 만땅) — 존 `diffuse` 마지막 고리 꼴
    for (const [k, r] of [...W.fishCells]) { r.s = Math.min(1, r.s + R() * 0.15); r.t = t; sv(k, r); }
    if (R() < 0.3) { const k = (40 + t) + '_0'; const r = { s: R() * 0.5, t }; W.fishCells.set(k, r); sv(k, r); }   // 새 칸(번짐이 지음)
    for (const [k, r] of [...W.fishBuckets]) { r.s = Math.min(1, r.s + R() * 0.2); r.t = t; sv('B:' + k, r); }
    // 정리(존 줄): 만땅 근처 칸 지움
    for (const [k, r] of [...W.fishCells]) if (r.s >= 1 - 1e-4) { W.fishCells.delete(k); if (mode === 'old') db_del(W, k); else api._t1654Dirty.add(k); }
    // 어획(즉시 저장 문 그대로)
    if (R() < 0.5) { const ks = [...W.fishCells.keys()]; if (ks.length) { const k = ks[(R() * ks.length) | 0]; const r = W.fishCells.get(k); r.s = Math.max(0, r.s - 0.3); api._fishSave(k, r); } }
    if (mode === 'new' && t % 24 === 0) api._t1654Flush();
  }
  if (mode === 'new') api._t1654Flush();   // 곱게 내림
  return W;
}
function db_del(W, k) { W.rows.delete(k); W.ops++; }
const memKey = (W) => JSON.stringify([[...W.fishCells].sort(), [...W.fishBuckets].sort()]);
const dbKey = (W) => JSON.stringify([...W.rows].sort());

function suite(src, tag) {
  console.log(`— ${tag}`);
  t('ⓐ 메모리 무변 — 종전 문 ↔ 새 문 장부 같음(시드 셋 · 틱 100)', () => {
    for (const seed of [1, 7, 42]) { const a = play('old', src, seed, 100), b = play('new', src, seed, 100); assert.strictEqual(memKey(b), memKey(a), '시드 ' + seed); }
  });
  t('ⓑ DB 무변 — 묶음 뒤 DB 행 = 종전 DB 행 · 트랜잭션은 하루 한 번 꼴', () => {
    for (const seed of [1, 7, 42]) {
      const a = play('old', src, seed, 100), b = play('new', src, seed, 100);
      assert.strictEqual(dbKey(b), dbKey(a), '시드 ' + seed);
      assert.ok(b.tx >= 4 && b.tx <= 5, '트랜잭션 수 ' + b.tx);
      assert.ok(a.ops > 10 * b.tx, '종전 쓰기 ' + a.ops);
    }
  });
}

function count(src, a) { let n = 0, i = 0; while ((i = src.indexOf(a, i)) >= 0) { n++; i += a.length; } return n; }
function baitRed(src, name) {   // 사본 위에서 ⓐ ⓑ 를 돌려 빨강이 된 줄 이름을 돌려준다(셈은 되돌린다)
  const [a, b] = BAITS[name];
  const p0 = pass, f0 = fail, fl0 = failed.length, quiet = console.log;
  console.log = () => {};
  try { suite(src.replace(a, b), '미끼 ' + name); } finally { console.log = quiet; }
  const red = failed.slice(fl0);
  pass = p0; fail = f0; failed.length = fl0;
  return red;
}
function main() {
  const src = fs.readFileSync(ZSRC_PATH, 'utf8');
  suite(src, '제품');
  t('ⓒ 존 소스 — 끔 = 종전 줄 · 켬 = 묶음(틱 24번 · 종료) · 어획 저장 문 그대로', () => {
    assert.ok(src.includes("const T1654_FISH_SAVE = process.env.T1654_FISH_SAVE === '1';"), '손잡이 끔 기본');
    assert.ok(src.includes('const _sv = T1654_FISH_SAVE ? _t1654Mark : _fishSave;'), '틱 저장 문 갈림');
    assert.ok(src.includes('Fishing.diffuse(dtDays, _sv, now) : Fishing.diffuse(dtDays, _sv);'), '번짐이 _sv');
    assert.ok(src.includes('Fishing.bucketDiffuse(dtDays, SimVillages._t1217BucketK, _sv)'), '버킷 번짐이 _sv');
    assert.ok(src.includes("if (T1654_FISH_SAVE) _t1654Dirty.add(key); else { try { db.deleteFishCell(key); } catch (e) {} }"), '정리 끔 = 바로 지움');
    assert.ok(src.includes('if (T1654_FISH_SAVE && ++_t1654Ticks % 24 === 0) _t1654Flush();'), '틱 24번마다');
    assert.ok(/function _shutdownFlush\(\) \{\n  if \(T1654_FISH_SAVE\) \{ try \{ const n = _t1654Flush\(\);/.test(src), '종료 묶음');
    assert.ok(src.includes('t1610DrawProp: (cx, cy, stock, now) => Fishing.drawProp(cx, cy, stock, now, _fishSave)'), '어획 저장 문 그대로');
    const ldb = fs.readFileSync(path.join(ROOT, 'server', 'zone-local-db.js'), 'utf8');
    assert.ok(/function saveFishCellsTx\(rows\) \{\n  db\.exec\('BEGIN IMMEDIATE'\);/.test(ldb), 'DB 한 트랜잭션');
  });
  // 미끼 — 사본은 메모리 위에서만(파일 안 바꿈) · 바꾼 자리 정확히 1곳 · 정해진 줄만 빨강
  const nA = count(src, BAITS.nodel[0]), nB = count(src, BAITS.nodrop[0]);
  t('미끼 nodel(만땅 칸을 메모리에서 안 지움) — 바꾼 자리 1곳 · ⓐ 빨강', () => { assert.strictEqual(nA, 1, '자리 ' + nA); const red = baitRed(src, 'nodel'); assert.ok(red.some((x) => x.startsWith('ⓐ')), '빨강: ' + red.join(' · ')); });
  t('미끼 nodrop(장부에 없는 열쇠를 안 지움) — 바꾼 자리 1곳 · ⓑ 빨강', () => { assert.strictEqual(nB, 1, '자리 ' + nB); const red = baitRed(src, 'nodrop'); assert.ok(red.some((x) => x.startsWith('ⓑ')), '빨강: ' + red.join(' · ')); });
  console.log(`\n=== test-t1654-fish-save 결과: ${pass} 통과 / ${fail} 실패 ===`);
  process.exit(fail ? 1 : 0);
}
main();
