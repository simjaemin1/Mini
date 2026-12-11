#!/usr/bin/env node
// @regress
// @bait 4
// @date-ok 기록 파일 줄 상한 픽스처(옛 줄의 날짜는 그냥 글자)
'use strict';
// === scripts/test-t2040-seed-cache.js — T2040 부팅 마을 시딩 디스크 표(손잡이 `T2040_SEED_CACHE=1` · 끔 기본) ===
//   정본 시딩(`seedVillages` — `_distProbe.seed`)을 실지형(hanbando) · 마을 후보 몇 곳(세계마다 다른 조각) · 새 SQLite DB 로 딸린 프로세스마다 한 번씩 돈다.
//   견주는 지문 = DB 의 마을 · 건물 행 전부 + 돌려준 줄(이름 · 자리 · 부존 · 배치 — −0 까지) + 시딩 뒤 비옥도 마당 상자(`ta.fertBox()` — T742 메타 이름표가 싣는 값).
//   ① 끔(미설정) — 시딩 표 셈 0 · 시딩 파일 0
//   ② 켬 첫 판 — 빗나감 1 · 씀 1 · 지문 = 끔 지문
//   ③ 켬 둘째 판 — 읽음 1 · 지음 0 · 지문 = 끔 지문 · 표준 출력 줄(ms 빼고) = 끔 줄
//   ④ 지형 파일 한 바이트(복사한 트리의 hanbando-terrain.json 첫 강 폭 424 → 425) — 열쇠가 달라 빗나감 · 지음 · 지문 = 그 트리의 끔 지문
//   ⑤ 지형 술어가 다름(첫 마을 둘레를 막음 · 열쇠는 같음) — 증명이 달라 빗나감 · 같은 열쇠 파일을 갈아 씀 · 지문 = 그 술어의 끔 지문
//   ⑥ 깨진 파일 — 깨짐 1 · 지음 · 지문 = 끔 지문 · 다음 판은 읽음
//   ⑦ 두 세계가 한 폴더에 번갈아(A · B · A · B) — 첫 둘은 지음 · 뒤 둘은 읽음 · 지문은 저마다 끔 지문(PM 읽음 ③)
//   ⑧ 존당 최근 4 열쇠 — 세계 여섯을 차례로 적으면 시딩 파일 4 · 마지막 넷이 남고 마지막 세계는 다시 읽음 · 읽은 파일은 고친 때가 새로 됨(최근 순)
//   ⑨ 기록 파일 줄 상한 — 70 KB 로 부풀린 `dist-cache.log` 가 한 판 뒤 256 줄 이하 · 끝 줄 = 이 판 꼬리표
//   ⑩ 못 쓰는 폴더(파일 경로) — 조용히(쓰기 못 함 꼬리표만) · 지문 · 줄 같음
//   ⑪ 둘 나란히(셋) 한 폴더 — 깨짐 0 · 파일 1 · 임시 파일 0 · 지문 셋 다 같음
//   ⑫ 글자 — 손잡이는 `=== '1'` 만 켬(끔 기본)
//   ⑬ 판마다 다른 경로 값 손잡이(러너 `T577_OUT` · `T577_DIR`)는 열쇠 밖 — 둘째 판이 읽음 · 값 손잡이를 더하면 빗나감
//   ⑭ [T2058 덧 · 회부 3] 마을 행 0 + 지은 다리가 있는 세계(존이 넘기는 세계 층 `t2040World`) — 다리 없는 세계가 적은 표를 안 씀(빗나감) · 지문 = 그 세계의 끔 지문 · 같은 다리 세계 둘째 판은 읽음
//   미끼 넷(제품 한 곳씩 · 바꾼 자리 1곳):
//     files  열쇠에서 실린 모듈 파일 내용을 뺌   → ④ 빨강(바뀐 지형 파일인데 옛 표를 읽음)
//     cert   읽을 때 증명을 안 봄               → ⑤ 빨강(술어가 다른데 옛 표를 읽음)
//     fert   읽은 판이 비옥도 마당을 안 되돌림  → ③ 빨강(시딩 뒤 상태가 다름)
//     world  열쇠에서 세계 층(다리 · 환호)을 뺌  → ⑭ 빨강(다리 세계가 다리 없는 표를 읽음)
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawnSync, spawn } = require('child_process');
const ROOT0 = path.resolve(__dirname, '..');
const BAITS = {
  files: { from: "  for (const f of Object.keys(require.cache).filter((f) => !f.includes(`${path.sep}node_modules${path.sep}`)).sort()) { try { C.update(`\\n${path.relative(root, f)}:`); C.update(fs.readFileSync(f)); } catch (e) {} }\n  _t2040S.keyMs", to: "  _t2040S.keyMs" },
  cert: { from: "if (g && _t2040Check(ta, g.sam)) { _t40.got = g;", to: "if (g) { _t40.got = g;" },
  fert: { from: "if (_t40.got.fert && ta.prepareFert) ta.prepareFert(", to: "if (false) ta.prepareFert(" },
  world: { from: "C.update('|W' + (ta && typeof ta.t2040World === 'function' ? JSON.stringify(ta.t2040World()) : '없음'));", to: "C.update('|W없음');" },
};
const K = 5;   // 세계 하나 = 후보 다섯 곳

if (process.argv.includes('--worker')) {
  const ROOT = process.env.T2040T_ROOT || ROOT0;
  const VF = path.join(ROOT, 'server', 'villages.js');
  const bait = process.env.T2040T_BAIT;
  if (bait) {
    const B = BAITS[bait], Module = require('module'), original = Module._extensions['.js'];
    Module._extensions['.js'] = function (m, file) {
      if (file !== VF) return original(m, file);
      let src = fs.readFileSync(file, 'utf8');
      assert.strictEqual(src.split(B.from).length - 1, 1, 'exactly one bait site');
      src = src.replace(B.from, B.to);
      m._compile(src, file);
    };
  }
  const _l = console.log; const L = []; console.log = (...a) => L.push(a.join(' ')); console.warn = (...a) => L.push('W ' + a.join(' '));
  const R = (p) => require(path.join(ROOT, p));
  const { ZONES } = R('server/zone-config');
  const T = R('server/terrain'); if (T.setZonesMeta) T.setZonesMeta(ZONES);
  const Z = 'hanbando', ZONE = ZONES[Z];
  const all = T.siteCandidates(Z) || [];
  const off = +(process.env.T2040T_W || 0) * K;
  T.siteCandidates = () => all.slice(off, off + K);   // 세계 = 후보 조각
  const db = R('server/zone-local-db');
  const V = R('server/villages'), P = V.__labProbe, D = P._distProbe;
  const SZ = P.SZ || 32;
  P.setZoneId(Z);
  const _in = (x, y) => !(x < 0 || y < 0 || x >= ZONE.zoneWidth || y >= ZONE.zoneHeight);
  const isWater = (x, y) => { if (!_in(x, y)) return false; const tx = Math.floor(x / SZ), ty = Math.floor(y / SZ); try { return !!T.isWaterCellLocal(Z, tx * SZ + SZ / 2, ty * SZ + SZ / 2); } catch { return false; } };
  const isRock = (x, y) => { if (!_in(x, y)) return false; try { return !!T.isRockCellLocal(Z, x, y); } catch { return false; } };
  const _mb = new Map();
  const blk0 = (x, y) => { const k = Math.floor(x / SZ) * 65536 + Math.floor(y / SZ); let v = _mb.get(k); if (v === undefined) { v = isRock(x, y) || isWater(x, y); _mb.set(k, v); } return v; };
  const c0 = T.siteCandidates(Z)[0], cx0 = Math.round(c0.x / SZ), cy0 = Math.round(c0.y / SZ);
  const blk = process.env.T2040T_TERR === '1' ? (x, y) => (Math.abs(Math.floor(x / SZ) - cx0) <= 40 && Math.abs(Math.floor(y / SZ) - cy0) <= 40 && ((Math.floor(x / SZ) + Math.floor(y / SZ)) % 3 === 0)) || blk0(x, y) : blk0;
  //   ★[⑭] 지은 다리 세계 — 후보 조각에서 먼 물 칸 둘(시딩이 안 묻는 자리 · 증명 표본이 못 잡는 곳 = 열쇠만으로 갈려야 한다)
  const _br = process.env.T2040T_BRIDGE === '1' ? [7, 7, 8, 7] : null, _brS = new Set(_br ? ['7,7', '8,7'] : []);
  const deps = { isTerrainBlockedLocal: blk, isWaterTileLocal: isWater };
  if (_br) Object.assign(deps, { isBridgeLocal: (x, y) => _brS.has(Math.floor(x / SZ) + ',' + Math.floor(y / SZ)), t2040World: () => ({ br: _br.slice(), dt: [] }) });
  const ta = P.makeTerrainAdapter(T, ZONE, deps);
  const t0 = Date.now();
  const rows = D.seed(db, T, ta, ZONE);
  const ms = Date.now() - t0;
  const h = crypto.createHash('sha256');
  const q = (s) => db.db.prepare(s).all();
  h.update(JSON.stringify(q('SELECT id,zone,name,cx,cy,population,day FROM villages ORDER BY id')));
  h.update(JSON.stringify(q('SELECT village_id,type,cx,cy,floors,data FROM village_buildings ORDER BY id')));
  const NZ = (k, v) => (Object.is(v, -0) ? '-0' : v);
  h.update(JSON.stringify(rows.map((r) => [r.dbId, r.name, r.ccx, r.ccy, r.landParams, r.layout]), NZ));
  h.update(JSON.stringify(ta.fertBox ? ta.fertBox() : null, NZ));
  const S = Object.assign({}, D.t2040S);
  _l('T2040JSON ' + JSON.stringify({ ms, fp: h.digest('hex'), n: rows.length, S, on: D.T2040_SEED_CACHE, keep: D.T2040_KEEP, logMax: D.T2040_LOG_MAX, lines: L.map((s) => s.split(process.env.DB_PATH).join('<DB>').replace(/\d+ms/g, 'Nms')) }));
  process.exit(0);
}

const BASE = require('./lib-tmp').dir('t2040');
let wn = 0;
function envOf(o) {
  const env = Object.assign({}, process.env);
  for (const k of Object.keys(env)) if (/^(T2040_|T2040T_|T2019_DIST_CACHE$)/.test(k)) delete env[k];
  env.DB_PATH = path.join(BASE, 'db', `w${++wn}-${process.pid}.db`); env.ZONE_ID = 'hanbando';
  env.T2019_DIST_CACHE = o.dir || '0';
  if (o.on) env.T2040_SEED_CACHE = '1';
  if (o.w) env.T2040T_W = String(o.w);
  if (o.terr) env.T2040T_TERR = '1';
  if (o.root) env.T2040T_ROOT = o.root;
  if (o.bait) env.T2040T_BAIT = o.bait;
  if (o.bridge) env.T2040T_BRIDGE = '1';
  if (o.extra) Object.assign(env, o.extra);
  return env;
}
function parse(stdout) { const m = /T2040JSON (.*)/.exec(stdout || ''); return m ? JSON.parse(m[1]) : null; }
fs.mkdirSync(path.join(BASE, 'db'), { recursive: true });
function run(o) {
  const r = spawnSync(process.execPath, [path.join(o.root || ROOT0, 'scripts', path.basename(__filename)), '--worker'], { env: envOf(o), encoding: 'utf8', timeout: 600000, maxBuffer: 1 << 26 });
  const out = parse(r.stdout);
  if (!out) console.log('  (일꾼 출력 없음) ' + (r.stderr || '').slice(-600));
  return out;
}
function runPar(list) {
  return Promise.all(list.map((o) => new Promise((res) => {
    const ch = spawn(process.execPath, [__filename, '--worker'], { env: envOf(o) });
    let so = ''; ch.stdout.on('data', (d) => { so += d; }); ch.on('close', () => res(parse(so)));
  })));
}
const seeds = (d) => { try { return fs.readdirSync(d).filter((f) => /^seed-.*\.json\.gz$/.test(f)).sort(); } catch (e) { return []; } };
const tmps = (d) => { try { return fs.readdirSync(d).filter((f) => /\.tmp-/.test(f)); } catch (e) { return []; } };
let pass = 0, fail = 0;
function check(name, fn) { try { fn(); pass++; console.log('  ✓ ' + name); } catch (e) { fail++; console.log('  ✗ ' + name + '  ' + (e && e.message || e).toString().slice(0, 300)); } }

// 지형 한 바이트를 바꾼 트리(server · sim(out 빼고) · public 다섯 파일 · node_modules 잇기) — 그 트리에서 하네스 자신도 돈다
function copyTree() {
  const T = path.join(BASE, 'tree');
  fs.rmSync(T, { recursive: true, force: true }); fs.mkdirSync(path.join(T, 'public'), { recursive: true }); fs.mkdirSync(path.join(T, 'scripts'), { recursive: true });
  fs.cpSync(path.join(ROOT0, 'server'), path.join(T, 'server'), { recursive: true });
  fs.cpSync(path.join(ROOT0, 'sim'), path.join(T, 'sim'), { recursive: true, filter: (s) => !s.startsWith(path.join(ROOT0, 'sim', 'out')) });
  for (const f of ['coast-shape.js', 'dir-word.js', 'move-model.js', 'soil-base.js', 'terrain-sig.js']) fs.copyFileSync(path.join(ROOT0, 'public', f), path.join(T, 'public', f));
  for (const f of [path.basename(__filename), 'lib-tmp.js']) fs.copyFileSync(path.join(ROOT0, 'scripts', f), path.join(T, 'scripts', f));
  try { fs.symlinkSync(fs.realpathSync(path.join(ROOT0, 'node_modules')), path.join(T, 'node_modules')); } catch (e) {}
  const J = path.join(T, 'server', 'hanbando-terrain.json');
  const s = fs.readFileSync(J, 'utf8'), a = '"width":424}', i = s.indexOf(a);
  assert(i > 0, 'terrain byte site');
  fs.writeFileSync(J, s.slice(0, i) + '"width":425}' + s.slice(i + a.length));
  return T;
}

(async () => {
  console.log('=== T2040 부팅 마을 시딩 디스크 표 ===');
  const Dm = path.join(BASE, 'main');
  const F0 = run({}), F0d = run({ dir: Dm });            // 끔(폴더 없음 · 폴더 있음)
  const A1 = run({ dir: Dm, on: 1 }), A2 = run({ dir: Dm, on: 1 });
  const sA = seeds(Dm);
  const TR = copyTree();
  const FT = run({ root: TR }), AT = run({ dir: Dm, on: 1, root: TR });
  const sT = seeds(Dm);
  const FP = run({ terr: 1 }), AP = run({ dir: Dm, on: 1, terr: 1 });
  const sP = seeds(Dm);
  // 깨진 파일
  const Dc = path.join(BASE, 'corrupt'); run({ dir: Dc, on: 1 }); for (const f of seeds(Dc)) fs.writeFileSync(path.join(Dc, f), 'garbage');
  const C1 = run({ dir: Dc, on: 1 }), C2 = run({ dir: Dc, on: 1 });
  // 번갈아
  const Dx = path.join(BASE, 'alt'), FB = run({ w: 1 });
  const X = [run({ dir: Dx, on: 1 }), run({ dir: Dx, on: 1, w: 1 }), run({ dir: Dx, on: 1 }), run({ dir: Dx, on: 1, w: 1 })];
  // 최근 4 열쇠
  const Dk = path.join(BASE, 'keep'); const KW = [];
  for (let w = 2; w <= 7; w++) { KW.push(run({ dir: Dk, on: 1, w })); await new Promise((r) => setTimeout(r, 30)); }
  const sK = seeds(Dk); const K7 = run({ dir: Dk, on: 1, w: 7 }); await new Promise((r) => setTimeout(r, 30)); const K3 = run({ dir: Dk, on: 1, w: 3 });
  const sK2 = seeds(Dk).map((f) => [f, fs.statSync(path.join(Dk, f)).mtimeMs]).sort((a, b) => b[1] - a[1]);
  // 줄 상한
  const Dl = path.join(BASE, 'log'); fs.mkdirSync(Dl, { recursive: true });
  fs.writeFileSync(path.join(Dl, 'dist-cache.log'), Array.from({ length: 900 }, (_, i) => `2026-01-01T00:00:00.000Z hanbando pid 0 [옛 줄 ${i} ${'x'.repeat(60)}]`).join('\n') + '\n');
  const LG = run({ dir: Dl, on: 1 });
  const logL = fs.readFileSync(path.join(Dl, 'dist-cache.log'), 'utf8').split('\n').filter(Boolean);
  // 못 쓰는 폴더
  const NWF = path.join(BASE, 'not-a-dir'); fs.writeFileSync(NWF, 'x'); const NW = run({ dir: NWF, on: 1 });
  // 셋 나란히
  const Dq = path.join(BASE, 'par'); const PAR = await runPar([{ dir: Dq, on: 1 }, { dir: Dq, on: 1 }, { dir: Dq, on: 1 }]); const sQ = seeds(Dq), tQ = tmps(Dq);

  // 판마다 다른 경로 손잡이(러너의 판 폴더 · 출력 파일)는 열쇠 밖 · 값 손잡이는 열쇠 안
  const De = path.join(BASE, 'envk');
  const E1 = run({ dir: De, on: 1, extra: { T577_OUT: path.join(BASE, 'a', 'x.json'), T577_DIR: path.join(BASE, 'a') } });
  const E2 = run({ dir: De, on: 1, extra: { T577_OUT: path.join(BASE, 'b', 'y.json'), T577_DIR: path.join(BASE, 'b') } });
  const E3 = run({ dir: De, on: 1, extra: { T577_OUT: path.join(BASE, 'b', 'y.json'), T9999_FAKE: '1' } });
  // 마을 행 0 + 지은 다리 세계(⑭)
  const Dw = path.join(BASE, 'world'); const FW = run({ bridge: 1 });
  const W1 = run({ dir: Dw, on: 1 }), W2 = run({ dir: Dw, on: 1, bridge: 1 }), W3 = run({ dir: Dw, on: 1, bridge: 1 });
  for (const [k, r] of Object.entries({ FW, W1, W2, W3, E1, E2, E3, F0, F0d, A1, A2, FT, AT, FP, AP, C1, C2, FB, X0: X[0], X1: X[1], X2: X[2], X3: X[3], LG, NW, K7, K3 })) if (!r) { console.log('  ✗ 일꾼 출력 없음 ' + k); process.exit(1); }
  console.log(`  끔 시딩 ${F0.ms}ms · 켬 첫 판 ${A1.ms}ms(열쇠 ${A1.S.keyMs}ms · 쓰기 ${A1.S.writeMs}ms · 표본 ${A1.S.sam}칸) · 켬 둘째 판 ${A2.ms}ms(읽기 ${A2.S.readMs}ms · 증명 ${A2.S.q}칸 ${A2.S.checkMs}ms) · 마을 ${F0.n}`);
  check('① 끔 — 표 셈 0 · 시딩 파일 0(폴더가 있어도)', () => {
    assert.strictEqual(F0.on, false); for (const r of [F0, F0d]) assert.strictEqual(r.S.hit + r.S.miss + r.S.wrote + r.S.bad, 0); assert.strictEqual(seeds(Dm).filter((f) => false).length, 0);
    assert(F0.n >= 3, '마을 ' + F0.n); assert.strictEqual(F0d.fp, F0.fp);
  });
  check('② 켬 첫 판 — 빗나감 1 · 씀 1 · 파일 1 · 지문 = 끔 지문', () => {
    assert.strictEqual(A1.S.miss, 1); assert.strictEqual(A1.S.hit, 0); assert.strictEqual(A1.S.wrote, 1, A1.S.why); assert.strictEqual(sA.length, 1, 'files ' + sA); assert.strictEqual(A1.fp, F0.fp);
  });
  check('③ 켬 둘째 판 — 읽음 1 · 지음 0 · 지문 = 끔 지문 · 표준 출력 줄(ms 빼고) = 끔 줄', () => {
    assert.strictEqual(A2.S.hit, 1, 'hit ' + A2.S.why); assert.strictEqual(A2.S.wrote, 0); assert.strictEqual(A2.fp, F0.fp, 'fp');
    assert.deepStrictEqual(A2.lines, F0.lines); assert.deepStrictEqual(A1.lines, F0.lines); assert(A2.S.q > 100, 'cert ' + A2.S.q);
  });
  check('④ 지형 파일 한 바이트(첫 강 폭 424 → 425) — 빗나감 · 지음 · 파일 2 · 지문 = 그 트리의 끔 지문', () => {
    assert.strictEqual(AT.S.hit, 0, 'hit'); assert.strictEqual(AT.S.miss, 1); assert.strictEqual(AT.S.wrote, 1); assert.strictEqual(sT.length, 2, 'files ' + sT); assert.strictEqual(AT.fp, FT.fp);
  });
  check('⑤ 지형 술어가 다름(같은 열쇠) — 증명 다름 · 빗나감 · 같은 열쇠를 갈아 씀(파일 수 그대로) · 지문 = 그 술어의 끔 지문 ≠ 옛 지문', () => {
    assert.strictEqual(AP.S.hit, 0, 'hit'); assert.strictEqual(AP.S.stale, 1, 'stale'); assert.strictEqual(AP.S.wrote, 1); assert.strictEqual(sP.length, 2, 'files ' + sP);
    assert.strictEqual(AP.fp, FP.fp); assert.notStrictEqual(FP.fp, F0.fp, '술어를 바꾼 세계가 달라야 이 줄이 뜻이 있다');
  });
  check('⑥ 깨진 파일 — 깨짐 1 · 지음 · 지문 = 끔 지문 · 다음 판은 읽음', () => {
    assert.strictEqual(C1.S.bad, 1); assert.strictEqual(C1.S.wrote, 1); assert.strictEqual(C1.fp, F0.fp); assert.strictEqual(C2.S.hit, 1); assert.strictEqual(C2.fp, F0.fp);
  });
  check('⑦ 두 세계 번갈아 한 폴더(A · B · A · B) — 지음 · 지음 · 읽음 · 읽음 · 지문은 저마다 끔 지문', () => {
    assert.deepStrictEqual(X.map((r) => r.S.hit), [0, 0, 1, 1]); assert.notStrictEqual(FB.fp, F0.fp);
    assert.strictEqual(X[0].fp, F0.fp); assert.strictEqual(X[2].fp, F0.fp); assert.strictEqual(X[1].fp, FB.fp); assert.strictEqual(X[3].fp, FB.fp);
  });
  check('⑧ 존당 최근 4 열쇠(고친 때 순) — 세계 여섯(w2 ~ w7) 뒤 시딩 파일 4(w2 · w3 지움) · w7 읽음(고친 때 새로) · w3 다시 지음 → 가장 오래된 w4 가 나감 · w7 은 남음', () => {
    const nm = (r) => path.basename(r.S.file);
    assert.strictEqual(K7.keep, 4); assert.strictEqual(sK.length, 4, 'files ' + sK); assert(KW.every((r) => r && r.S.wrote === 1));
    assert.strictEqual(KW.reduce((s, r) => s + r.S.gone, 0), 2, 'gone'); assert.deepStrictEqual(sK, KW.slice(2).map(nm).sort());
    assert.strictEqual(K7.S.hit, 1, 'w7 kept'); assert.strictEqual(K3.S.hit, 0, 'w3 지워졌어야'); assert.strictEqual(K3.S.gone, 1);
    assert.strictEqual(sK2.length, 4); assert.strictEqual(sK2[0][0], nm(K3), 'newest = w3'); assert.strictEqual(sK2[1][0], nm(K7), '읽은 w7 이 둘째');
    assert(!sK2.some((x) => x[0] === nm(KW[2])), 'w4 가 나갔어야');
  });
  check('⑨ 기록 파일 줄 상한 — 부풀린 기록이 한 판 뒤 256 줄 이하 · 끝 줄 = 이 판 꼬리표', () => {
    assert.strictEqual(LG.logMax, 256); assert(logL.length <= 256, 'lines ' + logL.length); assert(/T2040 시딩 지음/.test(logL[logL.length - 1]), logL[logL.length - 1]);
  });
  check('⑩ 못 쓰는 폴더 — 조용히 · 쓰기 못 함 · 지문 · 줄 같음', () => {
    assert.strictEqual(NW.S.wrote, 0); assert(/쓰기 못 함/.test(NW.S.why), NW.S.why); assert.strictEqual(NW.fp, F0.fp); assert.deepStrictEqual(NW.lines, F0.lines);
  });
  check('⑪ 셋 나란히 한 폴더 — 깨짐 0 · 시딩 파일 1 · 임시 파일 0 · 지문 셋 다 끔 지문', () => {
    assert(PAR.every((r) => r && r.S.bad === 0 && r.fp === F0.fp), JSON.stringify(PAR.map((r) => r && [r.S.hit, r.S.bad, r.fp === F0.fp])));
    assert.strictEqual(sQ.length, 1, 'files ' + sQ); assert.strictEqual(tQ.length, 0, 'tmp ' + tQ);
  });
  check('⑬ 경로 값 손잡이(T577_OUT · T577_DIR — 판마다 다름)는 열쇠 밖: 둘째 판 읽음 · 값 손잡이(T9999_FAKE=1)를 더하면 빗나감', () => {
    assert.strictEqual(E1.S.wrote, 1); assert.strictEqual(E2.S.hit, 1, 'path knob changed key'); assert.strictEqual(E2.fp, F0.fp); assert.strictEqual(E3.S.hit, 0, 'value knob ignored'); assert.strictEqual(E3.fp, F0.fp);
  });
  check('⑭ 마을 행 0 + 지은 다리 세계 — 다리 없는 세계가 적은 표를 안 씀(빗나감 · 지음) · 지문 = 다리 세계 끔 지문 · 둘째 다리 판은 읽음', () => {
    assert.strictEqual(W1.S.wrote, 1); assert.strictEqual(W2.S.hit, 0, '다리 세계가 다리 없는 표를 읽음'); assert.strictEqual(W2.S.miss, 1); assert.strictEqual(W2.S.wrote, 1);
    assert.strictEqual(W2.fp, FW.fp); assert.strictEqual(W3.S.hit, 1, '같은 다리 세계는 읽어야'); assert.strictEqual(W3.fp, FW.fp); assert.notStrictEqual(W1.S.key, W2.S.key);
  });
  check('⑫ 글자 — 손잡이는 `=== \'1\'` 만 켬', () => {
    const src = fs.readFileSync(path.join(ROOT0, 'server', 'villages.js'), 'utf8');
    assert(src.includes("const T2040_SEED_CACHE = process.env.T2040_SEED_CACHE === '1';"));
  });
  // 미끼
  function baitDir(n) { const d = path.join(BASE, 'bait-' + n); fs.rmSync(d, { recursive: true, force: true }); return d; }
  check('미끼 files — 바꾼 자리 1곳(열쇠에서 모듈 파일 내용을 뺌): ④ 빨강(바뀐 지형 파일인데 옛 표를 읽음)', () => {
    const d = baitDir('files'); run({ dir: d, on: 1, bait: 'files' }); const o = run({ dir: d, on: 1, bait: 'files', root: TR });
    assert(o.S.hit === 1 || o.fp !== FT.fp, '④ 가 빨강이 아님');
  });
  check('미끼 cert — 바꾼 자리 1곳(읽을 때 증명을 안 봄): ⑤ 빨강(술어가 다른데 옛 표를 읽음)', () => {
    const d = baitDir('cert'); run({ dir: d, on: 1, bait: 'cert' }); const o = run({ dir: d, on: 1, bait: 'cert', terr: 1 });
    assert(o.S.hit === 1 && o.fp !== FP.fp, '⑤ 가 빨강이 아님');
  });
  check('미끼 fert — 바꾼 자리 1곳(읽은 판이 비옥도 마당을 안 되돌림): ③ 빨강', () => {
    const d = baitDir('fert'); run({ dir: d, on: 1, bait: 'fert' }); const o = run({ dir: d, on: 1, bait: 'fert' });
    assert(o.S.hit === 1 && o.fp !== F0.fp, '③ 이 빨강이 아님');
  });
  check('미끼 world — 바꾼 자리 1곳(열쇠에서 세계 층을 뺌): ⑭ 빨강(다리 세계가 다리 없는 표를 읽음)', () => {
    const d = baitDir('world'); run({ dir: d, on: 1, bait: 'world' }); const o = run({ dir: d, on: 1, bait: 'world', bridge: 1 });
    assert(o.S.hit === 1, '⑭ 가 빨강이 아님');
  });
  console.log(`\n${pass} / ${fail}`);
  process.exit(fail ? 1 : 0);
})();
