#!/usr/bin/env node
// @regress
// @bait 3
'use strict';
if (require.main === module) require('./lib-port').noCentral();   // [T1288 꼴] 존은 안 띄우지만(zone.js 글자만 읽음) 린트 ⑯d 자가 존 파일 이름을 띄우는 것으로 본다 — 머리 줄 하나로 맞춘다
// === scripts/test-t2058-tile-memo.js — T2058 지형 타일 메모 디스크 표(손잡이 `T2058_TILE_MEMO` · T2069 켬 기본 · `server/terrain-memo-disk.js`) ===
//   딸린 프로세스마다 실지형(hanbando) 타일 메모(`terrain-tilecache` · 존 크기 그대로)를 새로 짓고, 정해 둔 타일 물음(강 한 점 둘레 상자 + 무작위 20,000 타일)을
//   zone.js 와 같은 셈(`isWaterCellLocal / isRockCellLocal(존, 타일 가운데)`)으로 묻는다. 견주는 지문 = 답 차례 전부 · 메모 바이트 전부 · 셈 부름 수.
//   ① 끔(표 안 부름) — 파일 0 · 답 지문 = 바탕
//   ② 켬 첫 판 — 빗나감 1 · 씀 1 · 답 · 메모 = 끔 판
//   ③ 켬 둘째 판 — 읽음 1 · 셈 부름 0(물은 타일이 다 깔려 있음) · 답 · 메모 = 끔 판 · 새 칸 없으니 다시 안 씀
//   ④ 지형 한 칸 바꾼 사본(복사한 트리의 hanbando-terrain.json 강 한 점 폭 424 → 2424) — 열쇠가 달라 빗나감 · 다시 셈 · 답 = 그 트리의 끔 답 ≠ 바탕 답
//   ⑤ 열쇠 env(`T697_DAY_GC=1` — 값 같은 손잡이 · terrain.js 가 읽음 · 닫힘 파일은 그대로) — 빗나감 · 답 같음
//   ⑥ 메모에 넣는 함수 글자가 다름(zone.js 셈 함수가 바뀐 판) — 빗나감
//   ⑦ 깨진 파일 — 깨짐 1 · 다시 셈 · 다시 씀 · 다음 판 읽음
//   ⑧ 읽은 판이 새 타일을 더 물으면 합친 메모를 같은 열쇠로 다시 씀 — 다음 판은 두 물음 모두 셈 0
//   ⑨ 존 · 갈래마다 최근 4 열쇠(T2040 와 같은 `_t2040Prune` · 접두 `tile-<존>-`) — 다섯 열쇠 뒤 파일 4
//   ⑩ 열쇠 표 — 닫힘 파일 여덟(지형 JSON · zone-config · terrain · terrain-gen · segindex · region-profiles · minerals · tilecache) · env 에 지형 손잡이(T574_* · TERRAIN_SEG_INDEX · WORLD_SCALE · T1406_BRIDGES)
//   ⑪ 글자 — 켬 기본(T2069 · 미설정 = 켬 · `=0` 끔) · zone.js 가 셈 함수 셋의 글자를 열쇠에 넘기고 listen 둘째 줄(굽기 조각을 건 뒤 · 0칸)에서 적음
//   미끼 셋(제품 `server/terrain-memo-disk.js` 한 곳씩 · 바꾼 자리 1곳):
//     files  열쇠에서 닫힘 파일 내용을 뺌    → ④ 빨강(바뀐 지형인데 옛 메모를 읽음)
//     env    열쇠에서 env 값을 뺌            → ⑤ 빨강
//     fn     열쇠에서 함수 글자를 뺌         → ⑥ 빨강
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawnSync } = require('child_process');
const ROOT0 = path.resolve(__dirname, '..');
const BAITS = {
  files: { from: "H.update(path.basename(f) + '|' + buf.length + '|'); H.update(buf); H.update('\\n');", to: "H.update(path.basename(f) + '|');" },
  env: { from: "for (const k of env) H.update(k + '=' + (process.env[k] === undefined ? '\\u0000' : process.env[k]) + '\\n');", to: "for (const k of env) H.update(k + '\\n');" },
  fn: { from: "  H.update(o.fnText + '\\n');\n", to: "" },
};

if (process.argv.includes('--worker')) {
  const ROOT = process.env.T2058T_ROOT || ROOT0;
  const MF = path.join(ROOT, 'server', 'terrain-memo-disk.js');
  const bait = process.env.T2058T_BAIT;
  if (bait) {
    const B = BAITS[bait], Module = require('module'), original = Module._extensions['.js'];
    Module._extensions['.js'] = function (m, file) {
      if (file !== MF) return original(m, file);
      let src = fs.readFileSync(file, 'utf8');
      assert.strictEqual(src.split(B.from).length - 1, 1, 'exactly one bait site');
      m._compile(src.replace(B.from, B.to), file);
    };
  }
  const R = (p) => require(path.join(ROOT, p));
  const Z = 'hanbando', ZONE = R('server/zone-config').ZONES[Z];
  const T = R('server/terrain');
  const cache = R('server/terrain-tilecache').makeTileCache(Math.ceil(ZONE.zoneWidth / 32), Math.ceil(ZONE.zoneHeight / 32));
  let calls = 0;
  const cw = (tx, ty) => { calls++; return T.isWaterCellLocal(Z, tx * 32 + 16, ty * 32 + 16); };
  const cr = (tx, ty) => { calls++; return T.isRockCellLocal(Z, tx * 32 + 16, ty * 32 + 16); };
  const D = R('server/terrain-memo-disk');
  const dir = process.env.T2058T_DIR;
  let ctx = null;
  if (dir) {
    const P = R('server/villages').__labProbe._distProbe;
    ctx = D.load({ dir, zoneId: Z, ZONE, cache, terrain: T, fnText: process.env.T2058T_FN || 'fn-A', log: P.t2040Log, prune: P.t2040Prune, bump: P.t2040Bump });
  }
  // 물음 — 강 한 점(폭 424 인 첫 점 · 사본은 2424) 둘레 ±24 타일 상자 + 무작위(고정 씨) 20,000 타일 · 더 묻기(⑧)면 둘째 무작위 20,000
  const t = T.ZONE_TERRAIN[Z];
  let px = null;
  for (const r of t.rivers || []) { for (const p of r.path || []) { const w = p.width; if (w === 424 || w === 2424) { px = p.pos || p; break; } } if (px) break; }
  const ans = [], h = crypto.createHash('sha256');
  const ask = (tx, ty) => { const a = cache.water(tx, ty, cw) ? 1 : 0, b = cache.rock(tx, ty, cr) ? 1 : 0; ans.push(a * 2 + b); };
  const cx = Math.floor(px[0] / 32), cy = Math.floor(px[1] / 32);
  for (let y = cy - 24; y <= cy + 24; y++) for (let x = cx - 24; x <= cx + 24; x++) ask(x, y);
  let s = 12345; const rnd = () => { s = (Math.imul(s, 1103515245) + 12345) >>> 0; return s / 4294967296; };
  for (let i = 0; i < 20000; i++) ask(Math.floor(rnd() * cache.tilesW), Math.floor(rnd() * cache.tilesH));
  if (process.env.T2058T_MORE === '1') { let s2 = 999; const r2 = () => { s2 = (Math.imul(s2, 1103515245) + 12345) >>> 0; return s2 / 4294967296; }; for (let i = 0; i < 20000; i++) ask(Math.floor(r2() * cache.tilesW), Math.floor(r2() * cache.tilesH)); }
  h.update(Buffer.from(ans));
  const mh = crypto.createHash('sha256').update(cache._memo).digest('hex');
  const callsQ = calls;
  if (ctx) D.save();
  const K = D.makeKey({ zoneId: Z, ZONE, cache, terrain: T, fnText: 'x' });
  console.log('T2058JSON ' + JSON.stringify({ fp: h.digest('hex'), mh, calls: callsQ, n: ans.length, water: ans.filter((v) => v & 2).length, S: D.stat(),
    files: (K.files || []).map((f) => path.relative(ROOT, f)), env: K.env || [], why: K.why || null, px }));
  process.exit(0);
}

const BASE = require('./lib-tmp').dir('t2058');
function envOf(o) {
  const env = Object.assign({}, process.env);
  for (const k of Object.keys(env)) if (/^(T2058|TERRAIN_SEG_INDEX$|T697_DAY_GC$)/.test(k)) delete env[k];
  if (o.dir) env.T2058T_DIR = o.dir;
  if (o.root) env.T2058T_ROOT = o.root;
  if (o.bait) env.T2058T_BAIT = o.bait;
  if (o.fn) env.T2058T_FN = o.fn;
  if (o.more) env.T2058T_MORE = '1';
  if (o.extra) Object.assign(env, o.extra);
  return env;
}
function run(o) {
  const r = spawnSync(process.execPath, [path.join(ROOT0, 'scripts', path.basename(__filename)), '--worker'], { env: envOf(o || {}), encoding: 'utf8', timeout: 600000, maxBuffer: 1 << 26 });
  const m = /T2058JSON (.*)/.exec(r.stdout || '');
  if (!m) { console.log('  (일꾼 출력 없음) ' + (r.stderr || '').slice(-600)); return null; }
  return JSON.parse(m[1]);
}
const tiles = (d) => { try { return fs.readdirSync(d).filter((f) => /^tile-.*\.json\.gz$/.test(f)).sort(); } catch (e) { return []; } };
let pass = 0, fail = 0;
function check(name, fn) { try { fn(); pass++; console.log('  ✓ ' + name); } catch (e) { fail++; console.log('  ✗ ' + name + '  ' + (e && e.message || e).toString().slice(0, 300)); } }

// 지형 한 칸 바꾼 트리(server 만 · node_modules 잇기)
function copyTree() {
  const T = path.join(BASE, 'tree');
  fs.rmSync(T, { recursive: true, force: true }); fs.mkdirSync(T, { recursive: true });
  fs.cpSync(path.join(ROOT0, 'server'), path.join(T, 'server'), { recursive: true });
  try { fs.symlinkSync(fs.realpathSync(path.join(ROOT0, 'node_modules')), path.join(T, 'node_modules')); } catch (e) {}
  for (const d of ['sim', 'public']) { try { fs.symlinkSync(path.join(ROOT0, d), path.join(T, d)); } catch (e) {} }
  const J = path.join(T, 'server', 'hanbando-terrain.json');
  const s = fs.readFileSync(J, 'utf8'), a = '"width":424}', i = s.indexOf(a);
  assert(i > 0, 'terrain cell site');
  fs.writeFileSync(J, s.slice(0, i) + '"width":2424}' + s.slice(i + a.length));
  return T;
}

(() => {
  console.log('=== T2058 지형 타일 메모 디스크 표 ===');
  const Dm = path.join(BASE, 'main');
  const F0 = run({});
  const A1 = run({ dir: Dm }), A2 = run({ dir: Dm });
  const sA = tiles(Dm);
  const TR = copyTree();
  const FT = run({ root: TR }), AT = run({ dir: Dm, root: TR }), AT2 = run({ dir: Dm, root: TR });
  const AE = run({ dir: Dm, extra: { T697_DAY_GC: '1' } });
  const Df = path.join(BASE, 'fn'); run({ dir: Df }); const AF = run({ dir: Df, fn: 'fn-B' });
  const Dc = path.join(BASE, 'corrupt'); run({ dir: Dc }); for (const f of tiles(Dc)) fs.writeFileSync(path.join(Dc, f), 'garbage');
  const C1 = run({ dir: Dc }), C2 = run({ dir: Dc });
  const Dg = path.join(BASE, 'grow'); const G1 = run({ dir: Dg }); const G2 = run({ dir: Dg, more: 1 }); const G3 = run({ dir: Dg, more: 1 }); const FM = run({ more: 1 });
  const Dk = path.join(BASE, 'keep'); const KW = []; for (const fn of ['k1', 'k2', 'k3', 'k4', 'k5']) KW.push(run({ dir: Dk, fn }));
  const sK = tiles(Dk);
  for (const [k, r] of Object.entries({ F0, A1, A2, FT, AT, AT2, AE, AF, C1, C2, G1, G2, G3, FM })) if (!r) { console.log('  ✗ 일꾼 출력 없음 ' + k); process.exit(1); }
  console.log(`  물음 ${F0.n}타일(물 ${F0.water}) · 끔 셈 ${F0.calls}번 · 켬 첫 판 열쇠 ${A1.S.keyMs}ms · 쓰기 ${A1.S.writeMs}ms · ${A1.S.bytes}B · 둘째 판 읽기 ${A2.S.readMs}ms · 셈 ${A2.calls}번`);
  check('① 끔 — 파일 0 · 표 셈 0', () => { assert.strictEqual(F0.S.on, false); assert.strictEqual(F0.S.hit + F0.S.miss + F0.S.wrote, 0); assert(F0.calls > 30000, 'calls ' + F0.calls); assert(F0.water > 50, 'water ' + F0.water); });
  check('② 켬 첫 판 — 빗나감 1 · 씀 1 · 파일 1 · 답 · 메모 = 끔', () => {
    assert.strictEqual(A1.S.miss, 1); assert.strictEqual(A1.S.wrote, 1, A1.S.why); assert.strictEqual(sA.length, 1, 'files ' + sA);
    assert.strictEqual(A1.fp, F0.fp); assert.strictEqual(A1.mh, F0.mh); assert.strictEqual(A1.calls, F0.calls);
  });
  check('③ 켬 둘째 판 — 읽음 1 · 셈 0 · 답 · 메모 = 끔 · 다시 안 씀', () => {
    assert.strictEqual(A2.S.hit, 1, 'hit ' + A2.S.why); assert.strictEqual(A2.calls, 0); assert.strictEqual(A2.fp, F0.fp); assert.strictEqual(A2.mh, F0.mh);
    assert.strictEqual(A2.S.wrote, 0); assert.strictEqual(A2.S.skip, 1);
  });
  check('④ 지형 한 칸 바꾼 사본(강 한 점 폭 424 → 2424) — 빗나감 · 다시 셈 · 답 = 사본의 끔 답 ≠ 바탕 답 · 사본 둘째 판은 읽음', () => {
    assert.notStrictEqual(FT.fp, F0.fp, '바꾼 칸이 답을 바꿔야 이 줄이 뜻이 있다');
    assert.strictEqual(AT.S.hit, 0, '바뀐 지형인데 옛 메모를 읽음'); assert.strictEqual(AT.S.miss, 1); assert.strictEqual(AT.calls, FT.calls); assert.strictEqual(AT.fp, FT.fp); assert.strictEqual(AT.mh, FT.mh);
    assert.strictEqual(AT2.S.hit, 1); assert.strictEqual(AT2.fp, FT.fp);
  });
  check('⑤ 열쇠 env(T697_DAY_GC=1 — 값 같음 · 닫힘 같음) — 빗나감 · 답 같음', () => { assert.strictEqual(AE.S.hit, 0, 'env 가 열쇠 밖'); assert.strictEqual(AE.S.miss, 1); assert.strictEqual(AE.fp, F0.fp); });
  check('⑥ 함수 글자가 다름 — 빗나감', () => { assert.strictEqual(AF.S.hit, 0, '함수 글자가 열쇠 밖'); assert.strictEqual(AF.fp, F0.fp); });
  check('⑦ 깨진 파일 — 깨짐 1 · 다시 셈 · 씀 · 다음 판 읽음', () => {
    assert.strictEqual(C1.S.bad, 1); assert.strictEqual(C1.calls, F0.calls); assert.strictEqual(C1.S.wrote, 1); assert.strictEqual(C1.fp, F0.fp); assert.strictEqual(C2.S.hit, 1); assert.strictEqual(C2.calls, 0);
  });
  check('⑧ 읽은 판이 새 타일을 더 물으면 합친 메모를 다시 씀 — 다음 판 셈 0 · 답 · 메모 = 끔(더 묻기)', () => {
    assert.strictEqual(G2.S.hit, 1); assert(G2.calls > 0 && G2.calls < FM.calls, 'calls ' + G2.calls); assert.strictEqual(G2.S.wrote, 1, 'merged rewrite');
    assert.strictEqual(G3.S.hit, 1); assert.strictEqual(G3.calls, 0); assert.strictEqual(G3.fp, FM.fp); assert.strictEqual(G3.mh, FM.mh); assert.strictEqual(G2.fp, FM.fp);
  });
  check('⑨ 존 · 갈래마다 최근 4 열쇠 — 다섯 열쇠 뒤 파일 4 · 가장 오래된 것이 나감', () => {
    assert(KW.every((r) => r && r.S.wrote === 1)); assert.strictEqual(sK.length, 4, 'files ' + sK); assert(!sK.includes(path.basename(KW[0].S.file)), 'k1 가 나갔어야');
  });
  check('⑩ 열쇠 표 — 닫힘 파일 여덟 · env 에 지형 손잡이', () => {
    const want = ['server/hanbando-minerals.js', 'server/hanbando-terrain.json', 'server/region-profiles.js', 'server/terrain-gen.js', 'server/terrain-segindex.js', 'server/terrain-tilecache.js', 'server/terrain.js', 'server/zone-config.js'];
    assert.deepStrictEqual(F0.files, want); assert.strictEqual(F0.why, null);
    for (const k of ['T574_REGION', 'T574_S0', 'T574_NEW_ITEMS', 'TERRAIN_SEG_INDEX', 'T697_DAY_GC', 'WORLD_SCALE', 'T1406_BRIDGES']) assert(F0.env.includes(k), 'env ' + k);
  });
  check('⑪ 글자 — 켬 기본(미설정 = 켬 · `=0` 끔) · zone.js 가 셈 함수 셋을 열쇠에 넘김 · listen 둘째 줄(굽기 조각을 건 뒤 · 0칸)에서 적음', () => {
    const z = fs.readFileSync(path.join(ROOT0, 'server', 'zone.js'), 'utf8');
    assert(z.includes("const T2058_TILE_MEMO = process.env.T2058_TILE_MEMO !== '0';"));
    assert(z.includes("fnText: [_computeWaterCell, _computeRockCell, _t333Prebake].map(String).join('\\n')"));
    assert(/server\.listen\(PORT, \(\) => \{\n  _t333Prebake\(\);[^\n]*\n  if \(_t2058\) \{ try \{ require\('\.\/terrain-memo-disk'\)\.save\(\);/.test(z));
  });
  function baitDir(n) { const d = path.join(BASE, 'bait-' + n); fs.rmSync(d, { recursive: true, force: true }); return d; }
  check('미끼 files — 바꾼 자리 1곳(열쇠에서 닫힘 파일 내용을 뺌): ④ 빨강(바뀐 지형인데 옛 메모를 읽음)', () => {
    const d = baitDir('files'); run({ dir: d, bait: 'files' }); const o = run({ dir: d, bait: 'files', root: TR });
    assert(o.S.hit === 1 && o.fp !== FT.fp, '④ 가 빨강이 아님');
  });
  check('미끼 env — 바꾼 자리 1곳(열쇠에서 env 값을 뺌): ⑤ 빨강', () => {
    const d = baitDir('env'); run({ dir: d, bait: 'env' }); const o = run({ dir: d, bait: 'env', extra: { T697_DAY_GC: '1' } });
    assert(o.S.hit === 1, '⑤ 가 빨강이 아님');
  });
  check('미끼 fn — 바꾼 자리 1곳(열쇠에서 함수 글자를 뺌): ⑥ 빨강', () => {
    const d = baitDir('fn'); run({ dir: d, bait: 'fn' }); const o = run({ dir: d, bait: 'fn', fn: 'fn-B' });
    assert(o.S.hit === 1, '⑥ 이 빨강이 아님');
  });
  console.log(`\n${pass} / ${fail}`);
  process.exit(fail ? 1 : 0);
})();
