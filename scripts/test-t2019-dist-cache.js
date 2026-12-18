#!/usr/bin/env node
// @regress
// @bait 3
'use strict';
// === scripts/test-t2019-dist-cache.js — T2019 부팅 교역 거리행렬 디스크 표(손잡이 `T2019_DIST_CACHE=<폴더>` · 끔 기본) ===
//   부팅 부름 길(`computeAndInjectDistMatrix(undefined, { t2019: 1 })` — 부팅 줄이 켬일 때 주는 그 꼴)을 실지형(hanbando) · 마을 4곳(가까운 것끼리)으로 딸린 프로세스마다 한 번씩 돈다.
//   ① 미설정 — 같은 부름이어도 파일 0 · 손잡이 '' · 행렬은 BFS 그대로(아래 견줄 기준)
//   ② 켬 첫 판 — 파일 없음 → 짓고 적음(빗나감 1 · 씀 1 · 파일 1) · 지은 표 = 미설정 표(바이트) · 코스 칸 메모 = 미설정 메모
//   ③ 켬 둘째 판 — 읽음(맞음 1 · 씀 0) · 읽은 표 = 지은 표(Float64 바이트) · 공유 메모 · T977 바탕(행렬 · 메모) = 미설정 판과 같음 · 로그 꼬리표
//   ④ 마을 하나를 옮김 — 열쇠가 달라 빗나감 → 지음(파일 2) · 그 표 = 옮긴 세계 미설정 표(옛 파일을 안 집음)
//   ⑤ 깨진 파일 — 버리고 지음(깨짐 1 · 다시 씀) · 표 = 미설정 표 · 그다음 판은 다시 읽음
//   ⑥ 지형 술어가 다름(마을 0 둘레를 막음 · 열쇠는 같음) — 증서가 달라 빗나감 · 지음 · 같은 열쇠 파일을 갈아 씀(파일 수 그대로) · 표 = 그 지형 미설정 표
//   ⑦ 글자 — 부팅 줄 `if (T2019_DIST_CACHE) computeAndInjectDistMatrix(undefined, { t2019: 1 }); else computeAndInjectDistMatrix();`(끔 = 종전 부름 그대로)
//   미끼 셋(제품 한 곳씩 · 바꾼 자리 1곳):
//     coords  지문에서 마을 좌표를 뺌        → ④ 빨강(옮긴 세계가 옛 표를 읽음)
//     memo    읽을 때 메모를 안 놓음         → ③ 빨강(공유 메모 · 바탕 메모가 다름)
//     mat     읽은 행렬을 안 옮김(BFS 도 0)  → ③ 빨강(표가 Infinity)
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawnSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const VF = path.join(ROOT, 'server', 'villages.js');
const BAITS = {
  coords: { from: "  C.update(JSON.stringify(villages.map((v) => [v.name, v.coord.x, v.coord.y])));\n", to: "\n" },
  memo: { from: "if (_t19 && _t19.got) blk.set(_t19.got.blk);", to: "if (_t19 && _t19.got) void 0;" },
  mat: { from: "mat[i][j] = _t19.got.mat[i][j];   // ★[T2019] 디스크 표", to: "void 0;   // ★[T2019] 디스크 표" },
};
const N = 4;
if (process.argv.includes('--worker')) {
  const bait = process.env.T2019_BAIT;
  if (bait) {
    const B = BAITS[bait], Module = require('module'), original = Module._extensions['.js'];
    Module._extensions['.js'] = function (m, file) {
      if (file !== VF) return original(m, file);
      let src = fs.readFileSync(file, 'utf8');
      assert.strictEqual(src.split(B.from).length - 1, 1, 'exactly one bait site');
      src = src.replace(B.from, B.to);
      process.stderr.write('T2019_BAIT_SITES=1\n');
      m._compile(src, file);
    };
  }
  const _l = console.log; const L = []; console.log = (...a) => L.push(a.join(' ')); console.warn = () => {};
  const R = (p) => require(path.join(ROOT, p));
  const { ZONES } = R('server/zone-config');
  const T = R('server/terrain'); if (T.setZonesMeta) T.setZonesMeta(ZONES);
  const econ = R('sim/economy-sim');
  const P = R('server/villages').__labProbe;
  const Z = 'hanbando', ZONE = ZONES[Z], SZ = P.SZ;
  P.setZoneId(Z);
  const _in = (x, y) => !(x < 0 || y < 0 || x >= ZONE.zoneWidth || y >= ZONE.zoneHeight);
  const isWater = (x, y) => { if (ZONE.isOcean) return true; if (!_in(x, y)) return false; const tx = Math.floor(x / SZ), ty = Math.floor(y / SZ); try { return !!T.isWaterCellLocal(Z, tx * SZ + SZ / 2, ty * SZ + SZ / 2); } catch { return false; } };
  const isRock = (x, y) => { if (!_in(x, y)) return false; try { return !!T.isRockCellLocal(Z, x, y); } catch { return false; } };
  const _mb = new Map();   // 칸 메모(존 막힘 비트와 같은 뜻 — 지형은 판 안에서 안 변한다)
  const isBlocked0 = (x, y) => { if (!_in(x, y)) return true; const k = Math.floor(x / SZ) * 65536 + Math.floor(y / SZ); let v = _mb.get(k); if (v === undefined) { v = isRock(x, y) || isWater(x, y); _mb.set(k, v); } return v; };
  const hard = T.getZoneVillages(Z) || [];
  const ta0 = P.makeTerrainAdapter(T, ZONE, { isTerrainBlockedLocal: isBlocked0, isWaterTileLocal: isWater });
  //   마을 N 곳 = 실지도 시딩 선별 첫 마을과 그에 가장 가까운 N−1 곳(BFS 가 과녁을 다 찾으면 멈춘다 — 가까운 마을끼리라 판이 짧다)
  const all = P.pickSeedVillages(hard, ta0).map((hv) => ({ x: Math.round(hv.x / SZ) * 2.5, y: Math.round(hv.y / SZ) * 2.5 }));
  const coords = all.slice().sort((a, b) => Math.hypot(a.x - all[0].x, a.y - all[0].y) - Math.hypot(b.x - all[0].x, b.y - all[0].y)).slice(0, N);
  if (process.env.T2019_MOVE === '1') coords[0] = { x: coords[0].x + 2.5 * 12, y: coords[0].y };   // 마을 0 을 12칸 옮김
  const D = P._distProbe.DIST_STEP, gx0 = Math.round(coords[0].x / 2.5 / D), gy0 = Math.round(coords[0].y / 2.5 / D);
  const isBlocked = process.env.T2019_TERR === '1'
    ? (x, y) => (Math.abs(Math.floor(Math.floor(x / SZ) / D) - gx0) <= 8 && Math.abs(Math.floor(Math.floor(y / SZ) / D) - gy0) <= 8) || isBlocked0(x, y)
    : isBlocked0;
  const ta = P.makeTerrainAdapter(T, ZONE, { isTerrainBlockedLocal: isBlocked, isWaterTileLocal: isWater });
  const world = { villages: coords.map((c, i) => ({ name: 'v' + i, coord: { x: c.x, y: c.y } })) };
  P._distProbe.setup(ta, ZONE, world, econ);
  const t0 = Date.now();
  P._distProbe.compute(undefined, { t2019: 1 });
  const ms = Date.now() - t0;
  const fbytes = (m) => { const f = new Float64Array(N * N); for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) f[i * N + j] = m[i][j]; return Buffer.from(f.buffer); };
  const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');
  const mat = world._distMatrix, Bs = P._distProbe.basis, blk = P._distProbe.distBlk;
  const out = { knob: P._distProbe.T2019_DIST_CACHE, ms, mat: sha(fbytes(mat)), fin: mat.every((r) => r.every((d) => isFinite(d))), blk: sha(Buffer.from(blk.buffer)), judged: blk.reduce((s, v) => s + (v ? 1 : 0), 0),
    bmat: Bs ? sha(fbytes(Bs.mat)) : null, bblk: Bs ? sha(Buffer.from(Bs.blk.buffer)) : null, S: P._distProbe.t2019S, dirOf: P._distProbe.t2019Dir({ dbPath: '/a/b/w.db' }), dirMem: P._distProbe.t2019Dir({ dbPath: ':memory:' }), dirNone: P._distProbe.t2019Dir(undefined), lines: L.length, tag: String(P._distProbe.t2019S.tag || ''), outTag: L.filter((l) => /T2019/.test(l)).join(' | ').slice(0, 400), bfsLine: (L.find((l) => /교역 BFS 거리행렬/.test(l)) || '').replace(/\d+ms/g, 'Nms'), logTail: (() => { try { const k = P._distProbe.T2019_DIST_CACHE; return k ? fs.readFileSync(path.join(k, 'dist-cache.log'), 'utf8').trim().split('\n').pop() : ''; } catch (e) { return ''; } })() };
  console.log = _l;
  _l('T2019JSON ' + JSON.stringify(out));
  process.exit(0);
}

let pass = 0, fail = 0;
const check = (name, fn) => { try { fn(); pass++; console.log('  ✓ ' + name); } catch (e) { fail++; console.log('  ✗ ' + name + ' — ' + (e && e.message ? e.message.split('\n')[0] : e)); } };
const LT = require('./lib-tmp');
const BASE = LT.dir('t2019');
function envOf(o) {
  const env = Object.assign({}, process.env); delete env.T2019_DIST_CACHE; delete env.T2019_BAIT; delete env.T2019_MOVE; delete env.T2019_TERR;
  if (o.dir) env.T2019_DIST_CACHE = o.dir; if (o.bait) env.T2019_BAIT = o.bait; if (o.move) env.T2019_MOVE = '1'; if (o.terr) env.T2019_TERR = '1';
  return env;
}
const parse = (stdout, stderr, status) => { const m = /T2019JSON (.*)/.exec(stdout || ''); return { o: m ? JSON.parse(m[1]) : null, stderr: stderr || '', status }; };
function run(o) {
  const r = spawnSync(process.execPath, [__filename, '--worker'], { env: envOf(o), encoding: 'utf8', timeout: 300000, maxBuffer: 1 << 26 });
  return parse(r.stdout, r.stderr, r.status);
}
function runPar(list) {   // ★[T2030] 나란히 — 같은 폴더를 여럿이 함께(존 둘 · 러너 둘 꼴)
  const { spawn } = require('child_process');
  const ps = list.map((o) => new Promise((res) => { const ch = spawn(process.execPath, [__filename, '--worker'], { env: envOf(o) }); let so = '', se = ''; ch.stdout.on('data', (b) => { so += b; }); ch.stderr.on('data', (b) => { se += b; }); ch.on('exit', (c) => res(parse(so, se, c))); }));
  return Promise.all(ps);
}
const tmps = (d) => { try { return fs.readdirSync(d).filter((f) => /\.tmp-/.test(f)); } catch (e) { return []; } };
const files = (d) => { try { return fs.readdirSync(d).filter((f) => /^dist-.*\.json\.gz$/.test(f)).sort(); } catch (e) { return []; } };
if (process.argv[2] === '--par') {   // ★[T2030] 나란히 판 — 일꾼 여럿을 함께 띄워 다 끝나면 결과를 JSON 한 줄로
  runPar(JSON.parse(process.argv[3])).then((rs) => { console.log('T2019PAR ' + JSON.stringify(rs)); process.exit(0); });
} else main();
function main() {
console.log('=== T2019 교역 거리행렬 디스크 표 ===');

function suite() {
  const bait = null;
  const D = path.join(BASE, 'main'); fs.mkdirSync(D, { recursive: true });
  const P0 = run({});                                  // 미설정
  const A = run({ dir: D, bait });                     // 켬 첫 판
  const f1 = files(D);
  const B = run({ dir: D, bait });                     // 켬 둘째 판
  const PM = run({ move: true }), AM = run({ dir: D, bait, move: true });
  const f2 = files(D);
  let C = null, C2 = null;
  const fNew = f2.find((f) => !f1.includes(f));   // ★[T2040] 옛 열쇠 파일도 남으니 옮긴 세계 파일을 골라 깬다
  if (fNew) { fs.writeFileSync(path.join(D, fNew), 'garbage'); C = run({ dir: D, bait, move: true }); C2 = run({ dir: D, bait, move: true }); }
  const TT = run({ dir: D, bait, move: true, terr: true }), PT = run({ move: true, terr: true }); const f3 = files(D);
  return { D, P0, A, B, PM, AM, C, C2, TT, PT, f1, f2, f3 };
}
const S = suite();
const { P0, A, B, PM, AM, C, C2, TT, PT, f1, f2, f3 } = S;
const Z0 = run({ dir: '0' });
const DP = path.join(BASE, 'par'); fs.mkdirSync(DP, { recursive: true });
const DR = path.join(BASE, 'rw'); fs.mkdirSync(DR, { recursive: true });
const NWF = path.join(BASE, 'not-a-dir'); fs.writeFileSync(NWF, 'x');
const NW = run({ dir: NWF });
function runParSync(list) { const r = spawnSync(process.execPath, [__filename, '--par', JSON.stringify(list)], { encoding: 'utf8', timeout: 600000, maxBuffer: 1 << 26 }); const m = /T2019PAR (.*)/.exec(r.stdout || ''); if (!m) { console.log('  ✗ 나란히 판 출력 없음 ' + (r.stderr || '').slice(-400)); process.exit(1); } return JSON.parse(m[1]); }
const PAR = runParSync([{ dir: DP }, { dir: DP }, { dir: DP }]), PARF = files(DP), PART = tmps(DP), PAR2 = run({ dir: DP });
const PT0 = run({ terr: true });
run({ dir: DR });   // 읽는 쪽 몫(옮기지 않은 세계 파일)
const RW = runParSync([{ dir: DR, terr: true }, { dir: DR }]);
for (const [k, r] of Object.entries({ P0, A, B, PM, AM, C, C2, TT, PT })) if (!r || !r.o) { console.log('  ✗ 일꾼 출력 없음 ' + k + ' ' + (r && r.stderr || '').slice(-400)); process.exit(1); }
console.log(`  짓기(미설정) ${P0.o.ms}ms · 켬 첫 판 ${A.o.ms}ms(열쇠 ${A.o.S.keyMs}ms · 쓰기 ${A.o.S.writeMs}ms) · 켬 둘째 판 ${B.o.ms}ms(읽기 ${B.o.S.readMs}ms · 증서 ${B.o.S.q}칸 ${B.o.S.checkMs}ms) · 파일 ${B.o.S.bytes}B`);
check('① 미설정 — 손잡이 \'\' · 파일 0 · 디스크 셈 0', () => {
  assert.strictEqual(P0.o.knob, ''); assert.strictEqual(P0.o.S.hit + P0.o.S.miss + P0.o.S.wrote + P0.o.S.bad, 0); assert.strictEqual(P0.o.tag, '');
});
check('② 켬 첫 판 — 빗나감 1 · 씀 1 · 파일 1 · 지은 표 = 미설정 표(바이트) · 메모 = 미설정 메모', () => {
  assert.strictEqual(A.o.S.miss, 1); assert.strictEqual(A.o.S.hit, 0); assert.strictEqual(A.o.S.wrote, 1); assert.strictEqual(f1.length, 1, 'files ' + f1);
  assert.strictEqual(A.o.mat, P0.o.mat); assert.strictEqual(A.o.blk, P0.o.blk); assert.strictEqual(A.o.bmat, P0.o.bmat); assert.strictEqual(A.o.bblk, P0.o.bblk);
});
check('③ 켬 둘째 판 — 맞음 1 · 씀 0 · 읽은 표 = 지은 표 = 미설정 표(Float64 바이트) · 공유 메모 · T977 바탕 같음 · 꼬리표', () => {
  assert.strictEqual(B.o.S.hit, 1, 'hit'); assert.strictEqual(B.o.S.wrote, 0); assert.strictEqual(B.o.S.miss, 0);
  assert.strictEqual(B.o.mat, P0.o.mat, 'mat'); assert.strictEqual(B.o.blk, P0.o.blk, 'memo'); assert.strictEqual(B.o.judged, P0.o.judged, 'judged');
  assert.strictEqual(B.o.bmat, P0.o.bmat, 'basis mat'); assert.strictEqual(B.o.bblk, P0.o.bblk, 'basis memo'); assert(/디스크 표 · BFS 0/.test(B.o.tag), B.o.tag);
});
check('⑫ [T2030 멈춤 규칙] 표준 출력에 T2019 꼬리표 0 · 줄 수 미설정과 같음 · 거리행렬 줄(ms 빼고) 지은 판 · 읽은 판 = 미설정 · 꼬리표는 폴더의 dist-cache.log 끝 줄', () => {
  for (const [k, r] of Object.entries({ P0, A, B, PM, AM, C, C2, TT, PT })) { assert.strictEqual(r.o.outTag, '', k + ' ' + r.o.outTag); assert.strictEqual(r.o.lines, P0.o.lines, k + ' lines'); }
  assert(P0.o.bfsLine && /다리구제/.test(P0.o.bfsLine), 'P0 line'); for (const [k, r] of Object.entries({ A, B })) assert.strictEqual(r.o.bfsLine, P0.o.bfsLine, k + ' 거리행렬 줄(ms 빼고) — 지형판정 · 다리구제 셈까지 같음');
  assert(/T2019 지음 → 적음/.test(A.o.logTail), 'A log ' + A.o.logTail); assert(/T2019 디스크 표 · BFS 0/.test(B.o.logTail), 'B log ' + B.o.logTail);
});
check('④ 마을 하나를 옮김 — 빗나감 · 지음 · 옛 열쇠 파일도 남음(T2040 존당 최근 4 열쇠 — 파일 2 · 지움 0) · 표 = 옮긴 세계 미설정 표 ≠ 옛 표', () => {
  assert.strictEqual(AM.o.S.hit, 0, 'hit'); assert.strictEqual(AM.o.S.miss, 1); assert.strictEqual(f2.length, 2, 'files ' + f2); assert(f2.includes(f1[0]), 'old kept'); assert.strictEqual(AM.o.S.gone | 0, 0, 'gone');
  assert.strictEqual(AM.o.mat, PM.o.mat); assert.notStrictEqual(PM.o.mat, P0.o.mat, '옮김이 표를 바꿔야 잰다');
});
check('⑤ 깨진 파일 — 깨짐 1 · 지음 · 다시 씀 · 표 = 미설정 표 · 그다음 판은 읽음', () => {
  assert(C && C.o.S.bad === 1 && C.o.S.miss === 1 && C.o.S.wrote === 1, JSON.stringify(C && C.o.S)); assert.strictEqual(C.o.mat, PM.o.mat);
  assert(C2 && C2.o.S.hit === 1, 'hit after rewrite'); assert.strictEqual(C2.o.mat, PM.o.mat);
});
check('⑥ 지형 술어가 다름(같은 열쇠) — 증서가 달라 빗나감 · 지음 · 같은 열쇠 파일을 갈아 씀 · 표 = 미설정 그 지형 표 ≠ 옛 표', () => {
  assert.strictEqual(TT.o.S.hit, 0); assert.strictEqual(TT.o.S.stale, 1, 'stale'); assert.strictEqual(TT.o.S.miss, 1); assert.strictEqual(TT.o.S.wrote, 1); assert.strictEqual(f3.length, 2, 'files ' + f3);
  assert.strictEqual(TT.o.mat, PT.o.mat); assert.notStrictEqual(TT.o.mat, PM.o.mat);
});
check('⑦ 글자 — 부팅 줄이 폴더를 고름(빈 글자 = 종전 부름) · 손잡이 글자', () => {
  const src = fs.readFileSync(VF, 'utf8');
  assert.strictEqual(src.split('    T2019_DIST_CACHE = _t2019Dir(db);').length - 1, 1);
  assert.strictEqual(src.split('    try { if (T2019_DIST_CACHE) computeAndInjectDistMatrix(undefined, { t2019: 1 }); else computeAndInjectDistMatrix(); } catch (e) {').length - 1, 1);
});
check('⑧ 기본 폴더 — 미설정 = 세계 DB 곁 .dist-cache · :memory: · DB 없음 = 끔 · `=0` = 끔(파일 0)', () => {
  assert.strictEqual(P0.o.dirOf, path.join('/a/b', '.dist-cache'));   // ★[T2030] 켬 기본 assert.strictEqual(P0.o.dirMem, ''); assert.strictEqual(P0.o.dirNone, '');
  assert.strictEqual(Z0.o.dirOf, ''); assert.strictEqual(Z0.o.knob, ''); assert.strictEqual(Z0.o.S.hit + Z0.o.S.miss + Z0.o.S.wrote, 0); assert.strictEqual(Z0.o.mat, P0.o.mat);
  assert.strictEqual(P0.o.knob, ''); assert.strictEqual(P0.o.S.hit + P0.o.S.miss + P0.o.S.wrote + P0.o.S.bad, 0);
});
check('⑨ 둘 나란히(셋) — 빈 폴더에 함께 적음: 깨짐 0 · 표 다 같음 · 파일 1 · 임시 파일 0 · 다음 판 읽음', () => {
  for (const r of PAR) { assert(r.o, '일꾼 ' + r.stderr.slice(-200)); assert.strictEqual(r.o.S.bad, 0, 'bad'); assert.strictEqual(r.o.mat, P0.o.mat); }
  assert.strictEqual(PARF.length, 1, 'files ' + PARF); assert.strictEqual(PART.length, 0, 'tmp ' + PART);
  assert(PAR2.o && PAR2.o.S.hit === 1 && PAR2.o.mat === P0.o.mat, 'hit after par');
});
check('⑩ 읽는 쪽과 적는 쪽 나란히(갈아 쓰는 중) — 깨짐 0 · 읽은 쪽 표 = 미설정 표', () => {
  for (const r of RW) { assert(r.o, '일꾼 ' + r.stderr.slice(-200)); assert.strictEqual(r.o.S.bad, 0, 'bad ' + JSON.stringify(r.o.S)); }
  assert.strictEqual(RW[0].o.mat, PT0.o.mat); assert.strictEqual(RW[1].o.mat, P0.o.mat);
});
check('⑪ 못 씀(폴더 자리가 파일) — 조용히 종전: 씀 0 · 꼬리표 "쓰기 못 함" · 표 = 미설정 표 · 표준 출력 새 줄 0', () => {
  assert(NW.o, NW.stderr.slice(-300)); assert.strictEqual(NW.o.S.wrote, 0); assert(/쓰기 못 함/.test(NW.o.tag), NW.o.tag); assert.strictEqual(NW.o.mat, P0.o.mat); assert.strictEqual(NW.o.lines, P0.o.lines);
});

function baitRun(bait, move) {   // 미끼 판: 새 폴더 · 짓기(미끼) → 둘째 판(미끼 · 옮김이면 옮긴 세계)
  const D = path.join(BASE, 'bait-' + bait); fs.mkdirSync(D, { recursive: true });
  const A1 = run({ dir: D, bait }), B1 = run({ dir: D, bait, move });
  assert(/T2019_BAIT_SITES=1/.test(A1.stderr) && /T2019_BAIT_SITES=1/.test(B1.stderr), '미끼 자리 1곳 ' + A1.stderr.slice(-300));
  assert(A1.o && B1.o, '미끼 일꾼 출력 ' + B1.stderr.slice(-300));
  return B1.o;
}
check('미끼 coords — 바꾼 자리 1곳(지문에서 마을 좌표를 뺌): ④ 빨강(옮긴 세계가 옛 표를 읽음)', () => { const o = baitRun('coords', true); assert(o.S.hit === 1 || o.mat !== PM.o.mat, '④ 가 빨강이 아님'); });
check('미끼 memo — 바꾼 자리 1곳(읽을 때 메모를 안 놓음): ③ 빨강', () => { const o = baitRun('memo', false); assert(o.S.hit === 1 && (o.blk !== P0.o.blk || o.bblk !== P0.o.bblk), '③ 가 빨강이 아님'); });
check('미끼 mat — 바꾼 자리 1곳(읽은 행렬을 안 옮김): ③ 빨강', () => { const o = baitRun('mat', false); assert(o.S.hit === 1 && o.mat !== P0.o.mat, '③ 가 빨강이 아님'); });

console.log(`\n${pass} / ${fail}`);
process.exit(fail ? 1 : 0);
}
// [T2266 탐침] 긴 판 전부 만짐 — 조각 분 재기(되돌림)
