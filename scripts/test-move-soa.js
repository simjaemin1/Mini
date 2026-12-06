#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(표 없으면 안 돈다)
// === scripts/test-move-soa.js — 걸음당 할당 0 이 **세계를 안 바꾼다** (T345 1층) ================
//
// ★왜 [T345 · 보고/T345_2026-09-22.md]
//   T340 이 걸음 하나를 세었다: `movePlayerStep` 호출자리 43 · **객체 리터럴 33** · `npcStep` 53/52.
//   그 할당의 정체를 T345 가 짚었다 — 가장 큰 둘은 **판정이 아니라 껍데기**였다:
//     ⓐ `isBlockedByWall` 의 `cellOf(x,y)` 두 번 → `{cx,cy}` 객체 **걸음당 10개**
//     ⓑ 타일 메모 호출의 `() => …` 클로저 → **걸음당 5.3개**
//   둘 다 답을 한 자도 안 바꾸고 없앨 수 있다. **그 "안 바꾼다"를 이 하네스가 전수로 건다.**
//
// ★이 카드엔 손잡이가 없다(재작성은 스위치가 아니다). 그래서 게이트는 **두 구현을 나란히 놓고
//   같은 입력에 같은 답이 나오는가**다 — 옛 꼴을 이 파일 안에 **그대로 복원해** 견준다
//   (제품엔 옛 꼴이 안 남는다 · 죽은 코드 0). 좌표·불린은 **바이트로** 견준다.
//
// 실행: node scripts/test-move-soa.js
'use strict';
if (require.main === module) require('./lib-port').noCentral();   // [T1288] central 없이 존을 띄운다 — 존이 기본 localhost:3010(나란히 돌면 남의 central)에 붙지 않게 닿지 않는 주소를 준다
const path = require('path');
const fs = require('fs');
const ROOT = path.join(__dirname, '..');
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
// 바이트 비교 — 표시 자릿수로 견주면 1e-13 을 놓친다
const _dv = new DataView(new ArrayBuffer(16));
const sameF64 = (a, b) => { _dv.setFloat64(0, a); _dv.setFloat64(8, b); return _dv.getUint32(0) === _dv.getUint32(8) && _dv.getUint32(4) === _dv.getUint32(12); };
// 결정론 표본 — 주사위 0
let _s = 0x9e3779b9;
const rnd = () => { _s ^= _s << 13; _s >>>= 0; _s ^= _s >> 17; _s ^= _s << 5; _s >>>= 0; return _s / 4294967296; };

console.log('\n=== 걸음당 할당 0 — 세계 무변 (T345 1층) ===');

const Z = fs.readFileSync(path.join(ROOT, 'server', 'zone.js'), 'utf8');
const C = fs.readFileSync(path.join(ROOT, 'server', 'terrain-tilecache.js'), 'utf8');

console.log('\n① ⓐ 셀 판정 — 객체 둘 → 정수 넷 (같은 답)');
{
  const SZ = 32;
  // 옛 꼴 — 제품에서 지운 그 줄을 여기 **그대로** 복원한다(대조군)
  const cellOfOld = (x, y) => ({ cx: Math.floor(x / SZ), cy: Math.floor(y / SZ) });
  const sameCellOld = (ox, oy, nx, ny) => { const a = cellOfOld(ox, oy), b = cellOfOld(nx, ny); return a.cx === b.cx && a.cy === b.cy; };
  // 새 꼴 — 제품이 지금 쓰는 그 식
  const sameCellNew = (ox, oy, nx, ny) => (Math.floor(ox / SZ) === Math.floor(nx / SZ)) && (Math.floor(oy / SZ) === Math.floor(ny / SZ));
  let n = 0, diff = 0, trueN = 0;
  // 셀 경계를 **일부러 자주 밟는** 표본: 경계 ±0.5px · 음수 좌표 · 큰 좌표 · 정확히 경계 위
  for (let i = 0; i < 60000; i++) {
    const ox = (rnd() * 2 - 0.5) * 70016, oy = (rnd() * 2 - 0.5) * 130016;
    const k = i % 4;
    const d = k === 0 ? (rnd() - 0.5) * 4 : k === 1 ? (rnd() - 0.5) * 64 : k === 2 ? 0 : (rnd() - 0.5) * 0.001;
    const nx = k === 2 ? Math.floor(ox / SZ) * SZ : ox + d;
    const ny = oy + (k === 2 ? 0 : d);
    const a = sameCellOld(ox, oy, nx, ny), b = sameCellNew(ox, oy, nx, ny);
    n++; if (a !== b) diff++; if (a) trueN++;
  }
  ok(n === 60000, '① [상황] 표본 6만(경계 ±0.5px · 정확히 경계 위 · 음수 · 큰 좌표)', `${n}쌍`);
  ok(trueN > 1000 && trueN < n - 1000, '① [상황] 같은 셀/다른 셀이 **둘 다** 넉넉히 나왔다(한쪽만이면 자명 통과다)', `같은 셀 ${trueN}`);
  ok(diff === 0, '① ★★옛 꼴 ↔ 새 꼴이 **한 쌍도 안 다르다**', `다른 답 ${diff}/${n}`);
  // 자명 통과 금지 — 식을 한 자만 비틀면 갈린다
  const sameCellBad = (ox, oy, nx, ny) => (Math.round(ox / SZ) === Math.round(nx / SZ)) && (Math.floor(oy / SZ) === Math.floor(ny / SZ));
  let bad = 0;
  for (let i = 0; i < 20000; i++) {
    const ox = rnd() * 70016, oy = rnd() * 130016, nx = ox + (rnd() - 0.5) * 64, ny = oy + (rnd() - 0.5) * 64;
    if (sameCellOld(ox, oy, nx, ny) !== sameCellBad(ox, oy, nx, ny)) bad++;
  }
  ok(bad > 0, '① ★자명 통과 금지 — `floor` 를 `round` 로 비틀면 자가 **문다**', `갈린 쌍 ${bad}/20000`);
  ok(/const _ocx = Math\.floor\(oldX \/ BUILDING_SIZE\), _ocy = Math\.floor\(oldY \/ BUILDING_SIZE\);/.test(Z)
     && /if \(_ocx === _ncx && _ocy === _ncy\) return false;/.test(Z),
     '① ★제품이 그 정수 식을 쓴다(조기 반환 앞에 객체가 없다)');
  ok(/const oc = \{ cx: _ocx, cy: _ocy \}, nc = \{ cx: _ncx, cy: _ncy \};/.test(Z)
     || /else \{ oc = \{ cx: _ocx, cy: _ocy \}; nc = \{ cx: _ncx, cy: _ncy \}; \}/.test(Z),   // ★[T689] 끔 갈래가 같은 꼴(켬은 빌린 칸 — ㉓)
     '① ★셀을 **넘는** 걸음에서만 객체를 만든다(아래 경로가 그 꼴을 쓴다 — 사본 0)');
}

console.log('\n② ⓑ 타일 메모 — 클로저 → 인수 (같은 답 · 같은 적중)');
{
  const { makeTileCache } = require(path.join(ROOT, 'server', 'terrain-tilecache.js'));
  const terrain = require(path.join(ROOT, 'server', 'terrain.js'));
  const { ZONES } = require(path.join(ROOT, 'server', 'zone-config.js'));
  const ZN = ZONES.hanbando;
  const TW = Math.ceil(ZN.zoneWidth / 32), TH = Math.ceil(ZN.zoneHeight / 32);
  const A = makeTileCache(TW, TH), B = makeTileCache(TW, TH);
  const computeW = (tx, ty) => terrain.isWaterCellLocal('hanbando', tx * 32 + 16, ty * 32 + 16);
  const computeR = (tx, ty) => terrain.isRockCellLocal('hanbando', tx * 32 + 16, ty * 32 + 16);
  let n = 0, diff = 0, tw = 0, tr = 0;
  for (let i = 0; i < 40000; i++) {
    const tx = (rnd() * TW) | 0, ty = (rnd() * TH) | 0;
    const a1 = A.water(tx, ty, () => terrain.isWaterCellLocal('hanbando', tx * 32 + 16, ty * 32 + 16));   // 옛 꼴(클로저)
    const b1 = B.water(tx, ty, computeW);                                                                 // 새 꼴(인수)
    const a2 = A.rock(tx, ty, () => terrain.isRockCellLocal('hanbando', tx * 32 + 16, ty * 32 + 16));
    const b2 = B.rock(tx, ty, computeR);
    n += 2; if (a1 !== b1) diff++; if (a2 !== b2) diff++;
    if (b1) tw++; if (b2) tr++;
  }
  ok(tw > 0 && tr > 0, '② [상황] 표본에 물도 바위도 들어 있다', `물 ${tw} · 바위 ${tr}`);
  ok(diff === 0, '② ★★클로저 판 ↔ 인수 판이 **한 칸도 안 다르다**', `다른 답 ${diff}/${n}`);
  const sa = A.stats(), sb = B.stats();
  ok(sa.missW === sb.missW && sa.missR === sb.missR && sa.hitW === sb.hitW && sa.hitR === sb.hitR,
     '② ★적중·실패 수까지 같다(메모가 같은 순서로 같은 칸을 채운다)', `miss ${sa.missW}/${sa.missR} = ${sb.missW}/${sb.missR}`);
  ok(/const v = compute\(tx, ty\);/.test(C) && (C.match(/const v = compute\(tx, ty\);/g) || []).length === 2,
     '② ★메모가 `compute(tx, ty)` 로 부른다(물·바위 둘 다)');
  ok(/const _computeWaterCell = \(tx, ty\) =>/.test(Z) && /const _computeRockCell = \(tx, ty\) =>/.test(Z),
     '② ★계산 함수는 **모듈 수준 하나**다 — 질의마다 새로 안 만든다');
  ok(!/_TERR_CACHE\.(water|rock)\([^;]*\(\) =>/.test(Z), '② ★★제품의 메모 호출에 **화살표 함수가 없다**(걸음당 클로저 0)');
}

// ★[T350] 아래 절 넷(③④⑤⑥)이 같이 쓴다 — 모듈 자리로 올린다(사본 0).
const codeOnly = require('./code-only.js');
const Z5 = fs.readFileSync(__filename, 'utf8');   // ★[T385 ⓪] 이 하네스 자기 글자(⑤ 대조군 소스 검사)   // ★주석 제거기 **정본**(`test-harness-lint ⑦a` 가 이 꼴을 건다)
const body = (name) => {
  const i = Z.indexOf('function ' + name + '(');
  if (i < 0) return '';
  let d = 0, j = Z.indexOf('{', i);
  for (let k = j; k < Z.length; k++) { if (Z[k] === '{') d++; else if (Z[k] === '}') { d--; if (!d) return Z.slice(i, k + 1); } }
  return '';
};
// ★[T1145] 열 손잡이 — 아래 절들이 뜬 제품 글자가 읽는 이름(`BC` · `T1145_XY_COLS` · `_xyC` · `_xyX` · `_xyY`)을 제품 모듈 · 제품 글자 그대로 싣는다(사본 0 · 손잡이는 이 프로세스 env `T1145_XY_COLS`)
globalThis.__T1145BC = require(path.join(ROOT, 'server', 'body-cols.js'));
//   ★[T1322] 같은 머리에 첫 거름 손잡이 이름(`T1322_PF` 끔 · `_t1322Touch` 무동작) — 걸음 뒷일 · 밀기 글자의 표 내리기 줄이 묻는 이름
const T1145P = 'const BC = globalThis.__T1145BC, T1145_XY_COLS = BC.ON, T1554_W = BC.DOOR, _xyC = BC.C;\nconst T1322_PF = false; function _t1322Touch() {}\n' + body('_xyX') + '\n' + body('_xyY') + '\n';

console.log('\n③ 남은 할당 — 걸음 하나의 계수(T340 자를 그대로 다시 댄다)');
{
  const mv = codeOnly(body('movePlayerStep'));
  ok(mv.length > 1000, '③ [상황] 이동 문 본문을 통째로 잡았다', `${mv.length}자`);
  ok(!/cellOf\(/.test(mv), '③ ★이동 문 본문에 `cellOf(` 호출이 없다');
  const lits = (mv.match(/\{\s*[A-Za-z_$"']/g) || []).length;
  console.log(`    ↳ 이동 문 **본문**의 객체 리터럴 자리 ${lits}개 (T340 계수 33 — 이 카드가 고친 곳은 본문이 아니라 **부르는 곳**이다)`);
  // ★이 카드가 없앤 할당은 이동 문 본문이 아니라 **그 아래 두 술어**에 있었다. 자를 거기에 댄다.
  const wall = codeOnly(body('isBlockedByWall'));
  const head = wall.slice(0, wall.indexOf('return false;') + 13);
  ok(head.length > 100, '③ [상황] 벽 술어의 **조기 반환까지**를 잡았다(열에 아홉이 여기서 끝난다)', `${head.length}자`);
  ok(!/\{\s*cx:/.test(head) && !/cellOf\(/.test(head),
     '③ ★★열에 아홉이 밟는 그 길에 **객체가 하나도 없다**(종전엔 둘이었다 — 걸음당 10개)');
  const wt = codeOnly(body('isWaterTileLocal')), rt = codeOnly(body('isRockTileLocal'));
  ok(!/\(\) =>/.test(wt) && !/\(\) =>/.test(rt),
     '③ ★★지형 두 술어에 **인수 없는 화살표가 없다**(종전엔 질의마다 하나 — 걸음당 5.3개)');
  // ⓒ 나무·바위 콜라이더 — `queryCircle` 이 배열을 **둘** 만들던 자리(걸음당 최대 5회 = 배열 10개)
  const tb = codeOnly(body('treeBlockerAt'));
  ok(!/queryCircle\(/.test(tb), '③ ★★나무 콜라이더가 `queryCircle` 을 **안 부른다**(배열 둘이 사라졌다)');
  ok(/qtResources\.queryRect\(x - _R, y - _R, _R \* 2, _R \* 2, _treeScratch\);/.test(tb) && /const _treeScratch = \[\];/.test(Z),
     '③ ★버퍼 **하나를 재사용**한다(모듈 수준 · 재진입 없음)');
  ok(/if \(_dx \* _dx \+ _dy \* _dy > _R2\) continue;/.test(tb),
     '③ ★원 거리 필터를 **같은 식으로** 여기서 건다(순회 순서 같음 ⇒ 첫 적중도 같다)');
  ok(/Math\.hypot/.test(tb), '③ ★`Math.hypot` 은 **그대로 둔다** — `sqrt` 로 바꾸면 마지막 비트가 달라질 수 있다');
  // ⓓ 청크 활성 판정 — 주민마다 틱마다 두 번(결정 문 · 이동 문)
  const pa = codeOnly(body('isPositionActive'));
  ok(!/chunkXY\(/.test(pa), '③ ★★청크 활성 판정이 `{cx,cy}` 객체를 **안 만든다**');
  ok(/activeChunkKeys\.has\(chunkManager\.keyOf\(/.test(pa),
     '③ ★키는 **그 Set 의 꼴 그대로**다(원천 둘 금지 — 정수 키는 다음 카드)');
  ok(!/Math\.random/.test(codeOnly(body('movePlayerStep'))), '③ 이동 문에 `Math.random` 이 없다(주사위 0)');
}


// =============================================================================
// ④ 주사위 0 — 씨 해시 정본과 그 자리 [T350]
// =============================================================================
console.log('\n④ 주사위 0 — `decideNpcBehavior` 의 열다섯 굴림 [T350]');
{
  const S = require(path.join(ROOT, 'server', 'seed-rand.js'));
  const dnb = codeOnly(body('decideNpcBehavior'));
  ok(!/Math\.random/.test(dnb), '④ ★★주민 결정 함수에 `Math.random` 이 **하나도 없다**(T340 계수 15 → 0)');
  ok((dnb.match(/_dn\(\)/g) || []).length === 15, '④ ★그 열다섯이 **같은 수만큼** 씨 흐름으로 갔다',
     `_dn() ${(dnb.match(/_dn\(\)/g) || []).length}개`);
  ok(/_diceNpc\.seed\(_SEED\.seedOf\(_shOf\(npc\), Math\.floor\(npc\.x \/ BUILDING_SIZE\), Math\.floor\(npc\.y \/ BUILDING_SIZE\), zoneGameDay\(\), _tick\.n\)\)/.test(dnb),
     '④ ★씨는 카드가 정한 다섯이다 — (신원 · 셀 x · 셀 y · 게임일 · 틱)');
  // 정본 하나 — 옮겨 온 두 함수가 **바이트 동일**한가(사본 0 의 증명은 "같은 수가 나온다" 다)
  const t340 = (seed) => { let x = (seed >>> 0) || 1; return () => { x = (Math.imul(x ^ (x >>> 15), 0x85ebca6b) + 0x9e3779b9) >>> 0; return ((x >>> 8) / 16777216) || 1e-9; }; };
  let dR = 0;
  for (const sd of [0, 1, 7, 12345, 0xdeadbeef, 4294967295]) { const a = t340(sd), c = S.seedRand(sd); for (let i = 0; i < 4000; i++) if (!sameF64(a(), c())) dR++; }
  ok(dR === 0, '④ ★★`seed-rand.seedRand` 가 T340 `_t340Rng` 과 **바이트 동일**(옮겼을 뿐 — 낚시가 안 바뀐다)', `다른 수 ${dR}/24000`);
  const ph = (pid) => { let h = 7; const z = String(pid); for (let i = 0; i < z.length; i++) h = (h * 31 + z.charCodeAt(i)) >>> 0; return h; };
  let dP = 0;
  for (const q of ['npc_hanbando_1_ab', 'x', '', '아주긴한글이름12345', 'simvil_7']) if (ph(q) !== S.pidHash(q)) dP++;
  ok(dP === 0, '④ ★`seed-rand.pidHash` 가 `villages.js:_pidHash` 와 동일(벌수 줄 세우기가 안 바뀐다)');
  const VJ = codeOnly(fs.readFileSync(path.join(ROOT, 'server', 'villages.js'), 'utf8'));
  ok(!/function _t340Rng\(/.test(VJ) && !/function _pidHash\(/.test(VJ) && /require\('\.\/seed-rand'\)/.test(VJ),
     '④ ★사본 0 — `villages.js` 에 그 두 정의가 **없고** 정본을 require 한다');
  ok(!/Math\.random/.test(codeOnly(fs.readFileSync(path.join(ROOT, 'server', 'seed-rand.js'), 'utf8'))),
     '④ 정본 자신에 `Math.random` 0');
}

// =============================================================================
// ⑤ 분포 무변 — 굴림만 결정적이다 [T350]
// =============================================================================
// ★카드: "결정 분포는 그대로(같은 확률 · 굴림만 결정적) — 자: 10만 굴림 히스토그램이 `Math.random` 판과
//   **T252 자로 못 가름**". T252 규약 = 3시드 부호 3/3 + |평균| > 폭 → 가름. 여기선 **안 갈려야** 통과다.
console.log('\n⑤ 분포 무변 — 10만 결정을 T252 자로 견준다 [T350]');
{
  const S = require(path.join(ROOT, 'server', 'seed-rand.js'));
  const BINS = 20, DEC = 100000, PER = 15, N = DEC * PER;    // 결정 하나가 굴리는 수 = 15(T340 계수)
  const CRIT = 43.82;                                        // χ² df=19 · p=0.001(표준표 — 지어낸 수 0)
  const chi2 = (h, n) => { const e = n / h.length; let c = 0; for (const v of h) c += (v - e) * (v - e) / e; return c; };
  // 씨는 **실제 쓰임 그대로** 쓸어 본다 — 주민 10만 명분의 (신원 · 셀 · 게임일 · 틱)
  const sweep = (salt) => {
    const all = new Array(BINS).fill(0), first = new Array(BINS).fill(0); let sum = 0;
    const st = S.makeStream();
    for (let i = 0; i < DEC; i++) {
      const pidH = S.pidHash('npc_hanbando_' + ((i * 7919 + salt) % 65536) + '_zz');
      st.seed(S.seedOf(pidH, (i * 31) % 2189, (i * 17) % 4063, (i / 1440) | 0, i % 46));
      for (let j = 0; j < PER; j++) { const v = st.next(); sum += v; const k = Math.min(BINS - 1, (v * BINS) | 0); all[k]++; if (j === 0) first[k]++; }
    }
    return { all, first, mean: sum / N };
  };
  // ★★[T385 ⓪ 2026-09-26 · 자의 결함 — 대조군에 씨를 박는다] T381 이 잡음 바닥을 세웠지만 대조군은 여전히
  //   `Math.random()` 이었다 ⇒ 판마다 **다른 수**를 냈다(T375 §3 실측 4판 중 1판 · T381 실측 10판 중 1판 붉음).
  //   하네스가 판마다 다른 답을 내면 그것은 자가 아니다. ⇒ 대조군을 **씨 박은 한 줄기 흐름**(`seed-rand.makeStream`
  //   · 씨 한 번 · 15×10만 연속)으로. 비교의 뜻은 그대로다 — 씨 판은 **결정마다 다시 씨를 뿌리고**(해시 → 씨),
  //   대조군은 **한 번 뿌린 긴 흐름**이다. 재는 것은 "결정마다 해시로 씨를 뿌려도 분포가 안 치우친다" 하나.
  //   ★대조군마다 씨가 다르다(`_mSeed` 가 부를 때마다 하나씩) — 같은 씨면 A−B 가 정확히 0 이라 잡음 바닥이 0 이 된다.
  let _mSeed = 0x5EED0;
  const mrun = (seed) => { const all = new Array(BINS).fill(0), first = new Array(BINS).fill(0); let sum = 0;
    const st = S.makeStream(); st.seed(seed != null ? seed : ++_mSeed);
    for (let i = 0; i < DEC; i++) for (let j = 0; j < PER; j++) { const v = st.next(); sum += v; const k = Math.min(BINS - 1, (v * BINS) | 0); all[k]++; if (j === 0) first[k]++; }
    return { all, first, mean: sum / N }; };
  // ⓐ **절대 균등성** — 두 판 각각이 그 자체로 균등한가(이게 1차 관문이다)
  const D = [];
  for (let s2 = 0; s2 < 3; s2++) {
    const A = sweep(s2 * 1013 + 1), B = mrun();
    const ca = chi2(A.all, N), cb = chi2(B.all, N), fa = chi2(A.first, DEC), fb = chi2(B.first, DEC);
    ok(ca < CRIT && cb < CRIT, `⑤ [시드 ${s2}] 150만 굴림이 **둘 다** 균등(씨 χ² ${ca.toFixed(1)} · 대조군 χ² ${cb.toFixed(1)} < ${CRIT})`);
    ok(fa < CRIT, `⑤ [시드 ${s2}] ★**첫 굴림만** 10만 개도 균등(χ² ${fa.toFixed(1)}) — 씨가 바로 낳는 수가 안 치우친다`);
    // 칸별 비율 차 — 히스토그램을 **눈으로 보는** 그 수
    let mx = 0; for (let k = 0; k < BINS; k++) mx = Math.max(mx, Math.abs(A.all[k] - B.all[k]) / N);
    D.push({ dMean: A.mean - B.mean, maxBin: mx });
  }
  // ⓑ **T252 자** — 통계량은 **평균 차**로 잡는다.
  //   ⚠χ² 를 T252 에 넣으면 안 된다: 한 표본의 χ² 는 표준편차가 √(2·19)=6.2 라 3표본으로는 **노이즈가 규약을 켠다**
  //     (실측: `Math.random` 자신의 세 판이 16.9 · 26.1 · 34.3). 평균 차는 표준편차가 3.3e-4 로 작아 자가 선다.
  const t252 = (arr) => { const sg = arr.map((x) => Math.sign(x)); const same = sg.every((x) => x === sg[0] && x !== 0);
    const mean = arr.reduce((a, b) => a + b, 0) / arr.length, band = Math.max(...arr) - Math.min(...arr);
    return { same, mean, band, split: same && Math.abs(mean) > band }; };
  const tM = t252(D.map((x) => x.dMean));
  // ★★[T381 2026-09-23 · 자가 흔들렸다] 이 절이 10판에 1판 붉었다(HEAD 에서 실측). 결함은 제품이 아니라
  //   **자**에 있었다: 대조군이 `Math.random` 이라 통계량에 **대조군 자신의 잡음**이 실린다(150만 굴림의
  //   평균은 표준편차 2.4e-4 로 흔들린다). T252 자는 "부호 3/3 + |평균| > 폭"인데, 셋뿐이라 그 잡음이
  //   규약을 켜는 판이 생긴다. ⇒ **잡음을 지어내지 않고 같은 꼴로 잰다** — 주사위끼리 세 쌍(새 수 0).
  //   씨-대-주사위가 **주사위-대-주사위의 잡음 바닥**을 안 넘으면, 이 자로는 못 가르는 것이다.
  const Dc = []; for (let s2 = 0; s2 < 3; s2++) { const A = mrun(), B = mrun(); Dc.push(A.mean - B.mean); }
  const tC = t252(Dc);
  const floor = Math.max(tC.band, ...Dc.map(Math.abs));
  ok(!tM.split || Math.abs(tM.mean) <= floor,
     '⑤ ★★**T252 자로 못 가른다** — 평균 차가 **대조군 자신의 잡음 바닥**을 안 넘는다',
     `씨-대조군 부호일치 ${tM.same} · 평균 ${tM.mean.toExponential(2)} · 폭 ${tM.band.toExponential(2)} · 대조군-대조군 잡음 바닥 ${floor.toExponential(2)}`);
  const worst = Math.max(...D.map((x) => x.maxBin));
  ok(worst < 0.002, '⑤ ★히스토그램 **칸별 비율 차**가 0.2% 미만(20칸 · 각 칸 기대 5%)', `최대 ${(worst * 100).toFixed(3)}%`);
  // ★자명 통과 금지 — **진짜 치우친** 흐름을 같은 자에 넣으면 갈린다(10% 좁힌 판)
  const bad = [];
  for (let s2 = 0; s2 < 3; s2++) {
    const st = S.makeStream(); st.seed(s2 + 1); let sum = 0;
    for (let i = 0; i < N; i++) sum += st.next() * 0.9;
    bad.push(sum / N - mrun().mean);
  }
  const tB = t252(bad);
  ok(tB.split && Math.abs(tB.mean) > floor, '★⑤ 자명 통과 금지 — 일부러 10% 좁힌 흐름은 **같은 자가 문다**(잡음 바닥도 훌쩍 넘는다)',
     `부호일치 ${tB.same} · 평균 ${tB.mean.toExponential(2)} · 폭 ${tB.band.toExponential(2)} · 잡음 바닥의 ${(Math.abs(tB.mean) / floor).toFixed(0)}배`);
  // ★[T385 ⓪] 자가 **판마다 같은 답**을 내는가 — 그리고 옛 꼴(씨 없는 대조군)이면 그걸 **문다**
  {
    const m1 = mrun(0xABCDE), m2 = mrun(0xABCDE);
    ok(sameF64(m1.mean, m2.mean) && m1.all.join() === m2.all.join(),
       '⑤ ⓪ ★★대조군이 **판마다 같다**(씨 박은 흐름 · 150만 굴림 평균·히스토그램 비트 동일)', `평균 ${m1.mean}`);
    const oldCtl = () => { let sum = 0; const R = Math['ran' + 'dom']; for (let i = 0; i < N; i++) sum += R(); return sum / N; };
    const o1 = oldCtl(), o2 = oldCtl();
    ok(!sameF64(o1, o2), '★⑤ ⓪ 반례 — 옛 꼴(씨 없는 `Math.random` 대조군)은 두 번 돌리면 **다른 수**를 낸다(이 자가 문 결함의 모양)',
       `${o1.toExponential(6)} ≠ ${o2.toExponential(6)}`);
    const _mi = Z5.indexOf('const mrun = (seed) =>'), _mj = _mi < 0 ? -1 : Z5.indexOf('mean: sum / N }; };', _mi);
    const mdef = (_mi < 0 || _mj < 0) ? '' : Z5.slice(_mi, _mj);   // 대조군 정의 한 덩이(자기 글자)
    ok(mdef.length > 100 && !/Math\.random/.test(mdef), '⑤ ⓪ 소스 — 대조군 정의에 `Math.random` 이 **없다**', `${mdef.length}자`);
  }
  console.log(`    [표] 분포 — 칸별 최대 차 ${(worst * 100).toFixed(3)}% · 평균 차 ${tM.mean.toExponential(2)}(폭 ${tM.band.toExponential(2)})`);
}

// =============================================================================
// ⑥ ★게이트 — 같은 씨 · 51마을 7게임일 · 주민 전수 좌표 틱마다 바이트 동일 [T350]
// =============================================================================
// ★T345 가 못 건 게이트다. 못 건 이유가 이 카드가 없앤 그것이다 — `decideNpcBehavior` 의 `Math.random` 15.
//
// ★무엇을 거나 · 무엇을 안 거나(정직하게 적는다):
//   거는 것   — **결정이 좌표에 넣던 비결정성**. 제품의 `decideNpcBehavior` **그 글자**를 소스에서 떠다
//               두 판 돌려 주민 전수 좌표를 틱마다 바이트로 견준다.
//   안 거는 것 — 충돌·벽·지형·길찾기. 그건 술어라 T345 ①②③ 이 **전수 대조**로 이미 걸었다.
//               여기 적분기는 고정 스텝(`MOVE_SPEED/TICK_HZ`) 한 줄이고, **자이지 제품이 아니다**.
//   ⚠두 **프로세스**로는 못 건다 — 틱 루프가 `Date.now()` 를 읽어 두 존이 같은 게임일에 같은 틱 수를
//     안 돈다. 시계를 손잡이로 만들면 걸 수 있지만 카드가 손잡이 0 이다(보고 §3-ⓒ · 회부).
console.log('\n⑥ ★게이트 — 같은 씨 · 51마을 7게임일 · 좌표 바이트 동일 [T350]');
{
  const S = require(path.join(ROOT, 'server', 'seed-rand.js'));
  const src = body('decideNpcBehavior');
  ok(src.length > 1000, '⑥ [전제] 제품에서 결정 함수 **그 글자**를 떴다(사본 0 — 하네스가 다시 안 쓴다)', `${src.length}자`);
  const _t394Src = body('_t394OpenTarget');
  let _t394Moves = 0;
  const _t394River = (x, y) => { const c = Math.floor(x / 32); return ((c % 7) + 7) % 7 >= 5; };   // 7칸마다 2칸 물(결정론)
  const _t394Raw = new Function('BUILDING_SIZE', 'isTerrainBlockedLocal', _t394Src + '\nreturn _t394OpenTarget;')(32, _t394River);
  const _t394Fn = (npc, ax, ay) => { const r = _t394Raw(npc, ax, ay); if (r) _t394Moves++; return r; };

  const VILLAGES = 51, PER_VIL = 8, NPCS = VILLAGES * PER_VIL;   // 408명
  const TICK_HZ = 30, MOVE = 64, TPD = 600;                       // 자의 하루 = 600틱(7일 = 4,200틱)
  const DAYS = 7, TICKS = TPD * DAYS;
  const BUILDING_SIZE = 32, NPC_FLEE_RANGE = 260;

  function run(pidSalt) {
    const _tick = { n: 0 };
    let _day = 0;
    const _diceNpc = S.makeStream(), _dn = _diceNpc.next;
    const _shOf = (o) => (o._sh !== undefined ? o._sh : (o._sh = S.pidHash(o.playerId || o.pid || o.id || '')));
    const env = {
      BUILDING_SIZE, NPC_FLEE_RANGE, _SEED: S, _diceNpc, _dn, _shOf, _tick,
      zoneGameDay: () => _day,
      decideCanadiaBehavior: () => {},
      qtMobs: null, mobs: new Map(), qtBuildings: null, qtResources: null,
      resources: new Map(), claims: new Map(),
      Crops: { isReady: () => false },
      SimVillages: { npcLifeTick: null },
      T1518_FUEL_COLD: false, _t1518NpcCold: () => {},   // ★[T1518] 결정 문 안 한 줄(끔 = 무동작) — 떠 온 글자가 부르는 이름
      // ★[T394 ②] ⑤ 배회의 막힌 목표 되짚기도 **제품 기본(켬)** 그대로 싣는다 — 제품 글자를 떠서(사본 0),
      //   결정론 모의 지형(세로 줄 강 — 7칸마다 2칸)을 준다. 이 게이트는 그 되짚기까지 **두 판 비트 동일**을 건다.
      T394_WORK_TERRAIN: true,
      _t394OpenTarget: _t394Fn,
      // ★[T732] 어부의 8초 한 마리 줄에 로트 적기(`if (T732_MOMENT) Lots.note(…)`)가 섰다 — 손잡이는 **제품 기본** 그대로 싣는다
      //   ★[T778] 제품 기본이 켬이 됐다 — 그 줄이 돈다(`Lots` = 제품 모듈 그대로 · 로트는 몸 밖 곁 장부라 몸 필드가 안 바뀐다 ·
      //   이 게이트의 두 판 비트 동일은 켬 세계의 것).
      T732_MOMENT: true, Lots: require(path.join(ROOT, 'server', 'lots.js')),
      // ★[T761 · PM 착지 10-15] 몸 기온 곡선의 현지 시계 갈래(`T761_CLOCKS.temp && …`)가 섰다 — 손잡이는 **제품 기본(끔)** 그대로 싣는다
      //   (`server/zone-config.js` `T761_CLOCKS` 끔 꼴 그대로 · 끔이면 종전 `_dT.ph` 를 쓴다 · 두 판 비트 동일은 끔 세계의 것).
      T774_ACTIVE_COL: false, _t774I: 0, _t774Act: null,   // ★[T774] 활성 열 — 한 바퀴(`_sweepOne`)가 읽는 손잡이 · 이 판은 끔 갈래(열 증인은 `T774_ACTIVE_COL=1 node scripts/t738-witness.js`)
      T761_CLOCKS: { on: false, wx: false, mob: false, temp: false },
    };
    const keys = Object.keys(env);
    const fn = new Function(...keys, src + '\nreturn decideNpcBehavior;')(...keys.map((k) => env[k]));
    // 주민 — 마을 51곳 × 8명. 초기 상태는 **결정적**으로 깐다(rnd() 는 이 파일 머리의 xorshift).
    const st = S.makeStream(); st.seed(0x5eed1);
    const npcs = [];
    for (let v = 0; v < VILLAGES; v++) {
      const vx = 4000 + (v % 8) * 7000, vy = 4000 + ((v / 8) | 0) * 14000;
      for (let k = 0; k < PER_VIL; k++) {
        const job = ['farmer', 'fisher', 'hunter', 'smith'][k % 4];
        const n = {
          playerId: `npc_g_${v}_${k}_${pidSalt}`, x: vx + (st.next() - 0.5) * 400, y: vy + (st.next() - 0.5) * 400,
          npcHomeX: vx, npcHomeY: vy, npcWorkX: vx + (st.next() - 0.5) * 900, npcWorkY: vy + (st.next() - 0.5) * 900,
          npcJob: job, nextDecisionAt: 0, behavior: 'wander', targetX: vx, targetY: vy,
          inventory: { seed_berry: k % 3 === 0 ? 2 : 0 }, hp: 100, maxHp: 100,
          myClaim: k % 4 === 1 ? { x: vx - 300, y: vy - 300, w: 600, h: 600 } : null,
          canadiaVillage: false, simVillageId: null,
        };
        npcs.push(n);
      }
    }
    // 두 판을 같은 시계로 돌린다 — `now` 는 틱에서 난다(벽시계 0)
    const dtm = 1 / TICK_HZ, TICK_MS = 1000 / TICK_HZ;
    const dig = new Uint32Array(TICKS);
    const dv = new DataView(new ArrayBuffer(8));
    let decided = 0;
    for (let t = 0; t < TICKS; t++) {
      _tick.n = t; _day = (t / TPD) | 0;
      const now = t * TICK_MS;
      let h = 2166136261;
      for (let i = 0; i < npcs.length; i++) {
        const n = npcs[i];
        const before = n.nextDecisionAt;
        fn(n, now);
        if (n.nextDecisionAt !== before) decided++;
        // ── 자의 적분기(고정 스텝 한 줄 — 제품의 충돌은 여기 없다) ──
        const dx = n.targetX - n.x, dy = n.targetY - n.y, d = Math.hypot(dx, dy);
        if (d > 2) { n.x += (dx / d) * MOVE * dtm; n.y += (dy / d) * MOVE * dtm; }
        // 좌표를 **바이트로** 접는다(표시 자릿수로 접으면 1e-13 을 놓친다)
        dv.setFloat64(0, n.x); h = (Math.imul(h ^ dv.getUint32(0), 16777619) ^ dv.getUint32(4)) >>> 0;
        dv.setFloat64(0, n.y); h = (Math.imul(h ^ dv.getUint32(0), 16777619) ^ dv.getUint32(4)) >>> 0;
      }
      dig[t] = h;
    }
    return { dig, npcs, decided };
  }

  const A = run('a'), B = run('a');
  ok(A.decided > NPCS * 100, '⑥ [상황] 두 판이 실제로 **결정을 많이 했다** — 주민마다 100번 넘게(자명 통과 금지 — 0 이면 안 움직인 것)',
     `결정 ${A.decided.toLocaleString()}회 · 주민 ${NPCS} · 틱 ${TICKS}`);
  let firstDiff = -1;
  for (let t = 0; t < TICKS; t++) if (A.dig[t] !== B.dig[t]) { firstDiff = t; break; }
  ok(firstDiff < 0, '⑥ ★★★같은 씨 · 51마을 7게임일 — **주민 전수 좌표가 틱마다 바이트 동일**',
     firstDiff < 0 ? `틱 ${TICKS} × 주민 ${NPCS} = ${(TICKS * NPCS).toLocaleString()} 자리 전부 같다` : `첫 다름 틱 ${firstDiff}`);
  // 마지막 틱 좌표를 **바이트로** 한 번 더(요약 해시가 우연히 같을 가능성 0 으로)
  let coordDiff = 0;
  for (let i = 0; i < A.npcs.length; i++) { if (!sameF64(A.npcs[i].x, B.npcs[i].x)) coordDiff++; if (!sameF64(A.npcs[i].y, B.npcs[i].y)) coordDiff++; }
  ok(coordDiff === 0, '⑥ ★끝 자리 좌표도 **바이트 동일**(요약 해시 말고 수 자체로)', `다른 좌표 ${coordDiff}/${NPCS * 2}`);
  // ★자명 통과 금지 — **씨를 바꾸면 달라진다**(신원 한 자만 바꾼다 · 세계는 그대로)
  const C = run('b');
  let sameCnt = 0;
  for (let t = 0; t < TICKS; t++) if (A.dig[t] === C.dig[t]) sameCnt++;
  ok(sameCnt < TICKS * 0.02, '★⑥ 자명 통과 금지 — **씨를 바꾸면 세계가 달라진다**(신원 한 자만 바꿔도)',
     `같은 틱 ${sameCnt}/${TICKS}`);
  ok(_t394Moves > 100, '⑥ [상황] ★[T394 ②] 되짚기가 이 판에서 **실제로 섰다**(모의 강 위 목표를 뭍으로 옮겼다 — 0 이면 안 탄 것)', `${_t394Moves.toLocaleString()}회(세 판 합)`);
  console.log(`    [표] 게이트 — 마을 ${VILLAGES} · 주민 ${NPCS} · 게임일 ${DAYS}(${TICKS}틱) · 결정 ${A.decided.toLocaleString()}회 · 다른 자리 0 · T394 되짚기 ${_t394Moves.toLocaleString()}회`);
  console.log('    접점: decideNpcBehavior · seed-rand.js · seedOf · _tick.n · zoneGameDay');
}


// =============================================================================
// ⑦ T356_SOA — 지형 **셀당 막힘 비트**가 세계를 안 바꾼다 [T356 ②]
// =============================================================================
// ★T356 ① 이 해부해 보니 `isTerrainBlockedLocal` 이 **걸음당 6.2회** 불리고, 한 번이 술어 넷
//   (바위·환호·물·다리)과 `Math.floor` 여덟로 갈라진다. 답은 전부 `(tx,ty)` 의 순수 함수다.
//   ⇒ 셀당 두 비트(계산됨·값)로 굽는다. **정본은 술어 넷이고 비트는 유도다.**
//
// ★게이트 — 카드는 "켬/끔 두 판 4,200틱 좌표 비트 동일"을 요구한다. **두 프로세스로는 못 건다**
//   (T350 §3-ⓑ: 틱 루프가 `Date.now()` 를 읽어 두 존이 같은 게임일에 같은 틱 수를 안 돈다).
//   ⇒ T350 ⑥ 이 세운 그 자를 그대로 쓴다 — 제품의 글자를 떠서 **한 프로세스 두 판**을 돌리고,
//     이번엔 적분기가 **지형에 막히게** 해서 술어가 좌표에 실제로 들어가게 한다.
console.log('\n⑦ T356_SOA 지형 막힘 비트 — 켬/끔이 같은 세계 [T356]');
{
  const src = body('isTerrainBlockedLocal') + '\n' + body('_terrBlocked0');
  ok(/_BLK_BITS/.test(src) && /_terrBlocked0\(x, y\)/.test(src),
     '⑦ [전제] 제품에서 **그 글자**를 떴다(비트 갈래 + 정본 넷)', `${src.length}자`);
  // 켬/끔 두 꼴을 같은 술어 넷 위에 세운다 — 지형은 결정적 합성(같은 씨)
  const W = 70016, H = 130016, WT_W = Math.ceil(W / 32), WT_H = Math.ceil(H / 32);
  const mk = (on, poison) => {
    let q4 = 0;
    // 술어 넷 — 어떤 답이든 좋다. 재는 것은 **비트가 그 넷과 같은 답을 내는가**다.
    const rock = (x, y) => { q4++; const tx = Math.floor(x / 32), ty = Math.floor(y / 32); return (((tx * 73856093) ^ (ty * 19349663)) & 63) === 0; };
    const ditch = (x, y) => { q4++; const tx = Math.floor(x / 32), ty = Math.floor(y / 32); return (((tx * 83492791) ^ (ty * 2971215073)) & 127) === 0; };
    const water = (x, y) => { q4++; const tx = Math.floor(x / 32), ty = Math.floor(y / 32); return (((tx * 2654435761) ^ (ty * 40503)) & 15) === 0; };
    const bridge = (x, y) => { q4++; const tx = Math.floor(x / 32), ty = Math.floor(y / 32); return (((tx * 374761393) ^ (ty * 668265263)) & 255) === 0; };
    const ZONEs = { isOcean: false, zoneWidth: W, zoneHeight: H };
    const _walk = { terrQ: 0 };
    const BITS = on ? new Uint8Array(((WT_W * WT_H) >> 2) + 2) : null;
    const env = { isRockTileLocal: rock, isDitchTileLocal: ditch, isWaterTileLocal: water, isBridgeTileLocal: bridge,
      ZONE: ZONEs, _walk, _BLK_BITS: BITS, _WT_W: WT_W };
    const keys = Object.keys(env);
    const fn = new Function(...keys, src + '\nreturn isTerrainBlockedLocal;')(...keys.map((k) => env[k]));
    return { fn, BITS, get q4() { return q4; }, get terrQ() { return _walk.terrQ; }, poison };
  };
  const OFF = mk(false), ON = mk(true);
  // ⓐ 전수 대조 — 셀 경계·격자 밖·음수·큰 좌표를 일부러 자주 밟는다
  let n = 0, diff = 0, trueN = 0;
  for (let i = 0; i < 400000; i++) {
    const k = i % 5;
    let x, y;
    if (k === 0) { x = rnd() * W; y = rnd() * H; }                                  // 안쪽 아무 데나
    else if (k === 1) { x = Math.floor(rnd() * WT_W) * 32; y = Math.floor(rnd() * WT_H) * 32; }   // 정확히 셀 경계
    else if (k === 2) { x = Math.floor(rnd() * WT_W) * 32 - 0.5; y = Math.floor(rnd() * WT_H) * 32 + 31.5; }
    else if (k === 3) { x = (rnd() * 2 - 0.5) * W; y = (rnd() * 2 - 0.5) * H; }     // 격자 밖(음수·초과)
    else { x = W - rnd() * 40; y = H - rnd() * 40; }                                 // ★오른쪽·아래 끝(px 범위 ≠ tx 범위)
    const a = OFF.fn(x, y), b = ON.fn(x, y);
    n++; if (a !== b) diff++; if (a) trueN++;
  }
  ok(n === 400000, '⑦-a [상황] 표본 40만(셀 경계 · 격자 밖 · 음수 · **존 오른쪽 끝**)', `${n}점`);
  ok(trueN > 20000 && trueN < n - 20000, '⑦-a [상황] 막힘/열림이 **둘 다** 넉넉하다(한쪽만이면 자명 통과다)', `막힘 ${trueN}`);
  ok(diff === 0, '⑦-a ★★★켬 ↔ 끔이 **한 점도 안 다르다**', `다른 답 ${diff}/${n}`);
  // ★비트가 버는 자리는 **같은 셀을 다시 밟을 때**다 — 40만 점을 890만 셀에 흩으면 거의 다 '처음 밟는 셀'이라
  //   덜 부르는 게 안 보인다(위 표본이 그렇다: 1.19M → 0.95M, 20%뿐). 실서버는 주민이 **제 마을 상자**를
  //   하루 종일 다시 밟는다 ⇒ 그 꼴로 잰다: 한 마을 크기(64×64셀) 안을 두 바퀴.
  {
    const W2 = mk(true), C2 = mk(false);
    const BX = 1000, BY = 2000;                       // 마을 상자 한 귀퉁이(셀)
    const sweep = (arm) => { for (let r = 0; r < 2; r++) for (let cy = 0; cy < 64; cy++) for (let cx = 0; cx < 64; cx++) arm.fn((BX + cx) * 32 + 16, (BY + cy) * 32 + 16); };
    sweep(W2); sweep(C2);
    ok(W2.q4 < C2.q4 / 1.9, '⑦-a ★같은 상자를 **두 바퀴** 밟으면 술어 넷 호출이 절반 아래로 (둘째 바퀴는 읽기 하나)',
       `술어 호출 끔 ${C2.q4.toLocaleString()} → 켬 ${W2.q4.toLocaleString()}`);
    console.log(`    ↳ 흩어진 표본에선 20%만 준다(${OFF.q4.toLocaleString()} → ${ON.q4.toLocaleString()}) — **처음 밟는 셀**이 대부분이라서다(T333 이 미리 굽기로 답한 그 자리)`);
  }
  ok(ON.terrQ === OFF.terrQ, '⑦-a 관측 계수(`_walk.terrQ`)는 **그대로**다(자는 안 바뀐다)', `${ON.terrQ}`);
  // ⓑ 4,200틱 좌표 게이트 — 적분기가 **지형에 막힌다**(술어가 좌표에 실제로 든다)
  const run = (arm) => {
    const TICKS = 4200, N = 408, MOVE = 64, dtm = 1 / 30;
    const st = require(path.join(ROOT, 'server', 'seed-rand.js')).makeStream(); st.seed(0x7e44a);
    const ppl = [];
    for (let i = 0; i < N; i++) ppl.push({ x: 4000 + st.next() * 60000, y: 4000 + st.next() * 120000,
      tx: 4000 + st.next() * 60000, ty: 4000 + st.next() * 120000 });
    const dv = new DataView(new ArrayBuffer(8));
    const dig = new Uint32Array(TICKS);
    let blockedN = 0;
    for (let t = 0; t < TICKS; t++) {
      let h = 2166136261;
      for (let i = 0; i < N; i++) {
        const p = ppl[i];
        const dx = p.tx - p.x, dy = p.ty - p.y, d = Math.hypot(dx, dy);
        if (d > 2) {
          const nx = p.x + (dx / d) * MOVE * dtm, ny = p.y + (dy / d) * MOVE * dtm;
          // 축마다 막힘 — 제품의 성분별 취소와 같은 꼴(여기 자는 그 꼴만 흉내낸다)
          const bx = arm.fn(nx, p.y), by = arm.fn(p.x, ny);
          if (bx || by) blockedN++;
          if (!bx) p.x = nx;
          if (!by) p.y = ny;
          if (bx && by) { p.tx = 4000 + st.next() * 60000; p.ty = 4000 + st.next() * 120000; }   // 막히면 새 목표
        } else { p.tx = 4000 + st.next() * 60000; p.ty = 4000 + st.next() * 120000; }
        dv.setFloat64(0, p.x); h = (Math.imul(h ^ dv.getUint32(0), 16777619) ^ dv.getUint32(4)) >>> 0;
        dv.setFloat64(0, p.y); h = (Math.imul(h ^ dv.getUint32(0), 16777619) ^ dv.getUint32(4)) >>> 0;
      }
      dig[t] = h;
    }
    return { dig, ppl, blockedN };
  };
  const A = run(mk(false)), B = run(mk(true));
  ok(A.blockedN > 10000, '⑦-b [상황] 적분기가 **실제로 막혔다**(자명 통과 금지 — 0 이면 지형이 좌표에 안 든 것)',
     `막힌 걸음 ${A.blockedN.toLocaleString()}`);
  let fd = -1; for (let t = 0; t < A.dig.length; t++) if (A.dig[t] !== B.dig[t]) { fd = t; break; }
  ok(fd < 0, '⑦-b ★★★끔 ↔ 켬 — **주민 408 × 4,200틱 좌표가 비트 동일**',
     fd < 0 ? `${(408 * 4200).toLocaleString()} 자리 전부 같다` : `첫 다름 틱 ${fd}`);
  let cd = 0; for (let i = 0; i < A.ppl.length; i++) { if (!sameF64(A.ppl[i].x, B.ppl[i].x)) cd++; if (!sameF64(A.ppl[i].y, B.ppl[i].y)) cd++; }
  ok(cd === 0, '⑦-b ★끝 자리 좌표도 바이트 동일', `다른 좌표 ${cd}/${A.ppl.length * 2}`);
  // ⓒ 자명 통과 금지 — 비트 한 칸을 일부러 뒤집으면 세계가 갈린다
  const P = mk(true); P.fn(50000, 60000);          // 한 셀을 굽고
  { const b = ((Math.floor(60000 / 32) * WT_W + Math.floor(50000 / 32)) << 1); P.BITS[b >> 3] ^= (2 << (b & 7)); }
  ok(P.fn(50000, 60000) !== OFF.fn(50000, 60000), '★⑦ 자명 통과 금지 — **비트 하나를 뒤집으면 답이 갈린다**(자가 비트를 실제로 본다)');
  // ⓓ 소스 계수 — 정본 하나 · 가드 동형 · 무효화
  const Z2 = codeOnly(Z);
  ok((Z2.match(/function _terrBlocked0\(/g) || []).length === 1, '⑦-d 정본 `_terrBlocked0` 는 **하나**다(사본 0)');
  ok(/x >= 0 && y >= 0 && x < ZONE\.zoneWidth && y < ZONE\.zoneHeight/.test(src),
     '⑦-d ★가드가 술어 넷과 **같은 꼴**이다(px 범위 — `tx` 로 가드하면 존 오른쪽 끝이 갈린다)');
  ok(/refreshDitchCells\(\)[\s\S]{0,200}_BLK_BITS\.fill\(0\)/.test(Z2),
     '⑦-d ★환호가 바뀌면 비트를 **영점**한다(런타임에 바뀌는 원천은 그것 하나다)');
  ok(/const T356_SOA = process\.env\.T356_SOA === '1';/.test(Z2), "⑦-d 손잡이는 `T356_SOA` 하나 · **기본 끔**");
  // ── 값(계측 · 단정 아님) — 같은 프로세스에서 두 꼴의 **한 번 값**을 잰다.
  //   ⚠존 틱 p50 으로는 이 크기를 **못 가른다**(T345 §3-ⓑ · T356 §3-ⓒ 실측: 창 안 흐름이 ±15 %).
  //     그래서 값은 **자리에서** 재고, 틱 환산은 걸음당 호출 수(6.2 · T324 계수)로 **유도**한다.
  {
    const bench = (arm, N) => {
      const BX = 1000, BY = 2000;
      for (let i = 0; i < 4096; i++) arm.fn((BX + (i & 63)) * 32 + 16, (BY + ((i >> 6) & 63)) * 32 + 16);   // 굽기(워밍)
      const t0 = process.hrtime.bigint();
      for (let i = 0; i < N; i++) arm.fn((BX + (i & 63)) * 32 + 16, (BY + ((i >> 6) & 63)) * 32 + 16);
      return Number(process.hrtime.bigint() - t0) / N;
    };
    const N = 4e6, W3 = mk(true), C3 = mk(false);
    const a = Math.min(bench(C3, N), bench(C3, N)), b = Math.min(bench(W3, N), bench(W3, N));
    const PER_STEP = 6.21;                       // 걸음당 지형 질의(T324 `_walk.terrQ/steps` 실측)
    console.log(`    [값·아래끝] 한 번 — 끔 ${a.toFixed(1)}ns → 켬 ${b.toFixed(1)}ns (×${(a / b).toFixed(2)}) · 걸음당 ${PER_STEP}회 ⇒ 사람당 ${((a - b) * PER_STEP / 1000).toFixed(3)} µs(유도)`);
    console.log('    ⚠이 값은 **아래끝**이다 — 여기 술어 넷은 해시 산술 대리물이라 싸다(제품은 메모 조회·Set·floor 여덟). 제품 값은 보고 §3-ⓒ 프로파일.');
  }
  console.log(`    [표] 지형 비트 — 전수 40만 0 다름 · 술어 호출 ${OFF.q4.toLocaleString()} → ${ON.q4.toLocaleString()} · 4,200틱 좌표 0 다름`);
  console.log('    접점: isTerrainBlockedLocal · _terrBlocked0 · T356_SOA · refreshDitchCells · terrain-tilecache');
}


// =============================================================================
// ⑧ T370_PATH_REUSE — 끄면 **비트 동일**, 켜면 경로를 덜 묻는다 [T370 ②]
// =============================================================================
// ★T370 ① 이 센 것: 낮에 `needPath` 가 틱마다 **894.5회**(주민의 61.1 %) 참이 되고, 그중
//   **98.8 %가 `pathIndex >= length`** 다 — 도착한 주민이 다음 결정이 올 때까지 매 틱 길을 다시 묻는다
//   (목표까지 평균 15px · 행동 100 % `wander` · 28.6 %는 10틱 넘게 연속).
//   ⇒ **네 조건 중 '경로 끝' 하나만 참이면 안 묻는다.** 5000ms 만료는 원래 있던 수다(새 수 0).
console.log('\n⑧ T370_PATH_REUSE — 경로를 두 번 묻지 않는다 [T370]');
{
  //   ★★[T1339 · T1328 회부 2] **글자 핀 → 뜻 단언.** 종전 ⑧ 은 손잡이 선언 · `_skip` 첫 항 · 만료 5000 을 줄 글자 정규식으로 지키고, 조건 묶음을
  //     정규식으로 떠 `new Function` 에 **손으로 적은 이름 목록**(T1294 · T1295 가 이름을 하나씩 더할 때마다 PM 이 손으로 더했다 — land1074)으로 돌렸다.
  //     ⇒ `lib-cut-run`: 손잡이는 선언 식을 env 로 값으로 묻고 · 조건 묶음은 acorn 으로 `npcStep` 안 `needPath` … `_skip` 두 선언을 바이트 그대로 잘라 돌린다
  //       (자유 이름은 끔 쪽 기본 — 새 손잡이가 끼어도 끔으로 돈다 · 그 이름은 참고 줄). 만료는 운영 시계 `_t1295Stale` 원문을 잘라 경계(5000 · 5001)로 잰다.
  const Z3 = codeOnly(Z);
  const CR = require('./lib-cut-run');
  const zf = path.join(ROOT, 'server', 'zone.js');
  ok(CR.decl(zf, 'T370_PATH_REUSE', {}) === false && CR.decl(zf, 'T370_PATH_REUSE', { T370_PATH_REUSE: '1' }) === true && CR.decl(zf, 'T370_PATH_REUSE', { T370_PATH_REUSE: '0' }) === false,
     '⑧ 손잡이는 `T370_PATH_REUSE` 하나 · **기본 끔**(env 없음 = 끔 · `1` 만 켬 — 선언 식을 값으로 물음)');
  ok(!/pathfind|path-core/.test(Z3.slice(Z3.indexOf('const _skip'), Z3.indexOf('const _skip') + 400)),
     '⑧ A\\* 알고리즘 무접촉 — 고친 것은 **부르는 조건**뿐이다');
  // ── 네 조건의 진리표를 그대로 복원해 켬/끔을 견준다(제품 글자를 잘라 돌린다) ──
  let snip = null; try { snip = CR.inner(zf, 'npcStep', 'needPath', '_skip'); } catch (e) { snip = null; }
  ok(!!snip, '⑧ [전제] 제품 `npcStep` 에서 조건 묶음(`needPath` … `_skip`)을 그 글자대로 잘랐다', snip ? `${snip.length}자` : '못 찾음');
  const stale0 = CR.cut(zf, '_t1295Stale');
  const mkAsk = (on, extra) => { const R = CR.run('function __ask(npc, now, targetKey) {\n' + snip + '\nreturn needPath && !_skip;\n}\n' + stale0,
    Object.assign({ T370_PATH_REUSE: on }, extra || {}), ['__ask', '_t1295Stale']); return R; };
  const A0 = mkAsk(false), A1 = mkAsk(true);
  console.log(`    (참고 · 판정 밖) 잘라 돌린 토막의 끔 쪽 기본 이름: ${A0.unknown.join(' · ') || '없음'}`);
  const ask = (npc, now, k, on) => (on ? A1 : A0).__ask(npc, now, k);
  // 진리표 16칸 × 상황(경로 있음/없음)
  let rows = 0, offAsk = 0, onAsk = 0, diffWhenOff = 0;
  for (let bits = 0; bits < 16; bits++) {
    const hasPath = !(bits & 1), atEnd = !!(bits & 2), keyDiff = !!(bits & 4), expired = !!(bits & 8);
    const npc = { path: hasPath ? [{ x: 0, y: 0 }, { x: 1, y: 1 }] : null,
      pathIndex: atEnd ? 2 : 0, _pathFor: keyDiff ? 'other' : 'K', _pathAt: expired ? 1 : 1000000 };
    const now = expired ? 1000000 : 1001;
    const legacy = !npc.path || npc.pathIndex >= npc.path.length || npc._pathFor !== 'K' || (npc._pathAt && now - npc._pathAt > 5000);
    const a = ask(npc, now, 'K', false), b = ask(npc, now, 'K', true);
    rows++; if (a) offAsk++; if (b) onAsk++;
    if (a !== legacy) diffWhenOff++;
  }
  ok(rows === 16 && offAsk > 0 && offAsk < 16, '⑧ [상황] 진리표 16칸을 다 밟았고 묻는/안 묻는 칸이 둘 다 있다', `끔 묻는 칸 ${offAsk}/16`);
  ok(diffWhenOff === 0, '⑧ ★★★**끔 = 종전 식과 한 칸도 안 다르다**(비트 동일)', `다른 칸 ${diffWhenOff}/16`);
  ok(onAsk < offAsk, '⑧ ★켬은 **덜 묻는다**', `끔 ${offAsk} → 켬 ${onAsk} 칸`);
  //   ★끔이면 `_skip` 의 켬 항은 단락된다 — 켬 항이 부르는 몸 술어(`_t1294Arrived`)를 세어 0 이어야 한다(T1294 손잡이도 끔 · 종전 글자 "첫 항이 손잡이")
  { let calls = 0; const S = mkAsk(false, { _t1294Arrived: () => { calls++; return true; } });
    for (let bits = 0; bits < 16; bits++) S.__ask({ path: [{ x: 0, y: 0 }], pathIndex: bits & 1, _pathFor: bits & 2 ? 'o' : 'K', _pathAt: bits & 4 ? 1 : 1000000 }, bits & 4 ? 1000000 : 1001, 'K');
    ok(calls === 0, '⑧ ★끔이면 켬 항은 **안 돈다**(단락 — 켬 항이 부르는 몸 술어를 0 번 부름)', `부름 ${calls}`); }
  // ★켬이 줄이는 칸은 **'경로 끝'만 참인 칸 하나**여야 한다 — 목표가 바뀌거나 5초가 지나면 여전히 묻는다
  const onlyEnd = { path: [{ x: 0, y: 0 }], pathIndex: 1, _pathFor: 'K', _pathAt: 1000000 };
  ok(ask(onlyEnd, 1001, 'K', false) === true && ask(onlyEnd, 1001, 'K', true) === false,
     '⑧ ★줄이는 칸은 **경로 끝만 참**인 칸이다');
  const endAndKey = { path: [{ x: 0, y: 0 }], pathIndex: 1, _pathFor: 'other', _pathAt: 1000000 };
  ok(ask(endAndKey, 1001, 'K', true) === true, '⑧ ★목표가 바뀌면 켬도 **여전히 묻는다**(끝+목표)');
  const endAndOld = { path: [{ x: 0, y: 0 }], pathIndex: 1, _pathFor: 'K', _pathAt: 1 };
  ok(ask(endAndOld, 1000000, 'K', true) === true, '⑧ ★★5초가 지나면 켬도 **묻는다** — 제자리에서 막힌 사람을 있는 만료가 깨운다');
  //   ★새 수 0 — 만료 경계를 값으로 잰다(운영 시계 `_t1295Stale` 원문 · 마을 몸이 아닌 판 = 배율 1): 5000ms 는 안 묻고 5001ms 는 묻는다
  { const at = 1000000, e = (dt) => ask({ path: [{ x: 0, y: 0 }], pathIndex: 1, _pathFor: 'K', _pathAt: at }, at + dt, 'K', true);
    ok(A1._t1295Stale({}) === 5000 && e(5000) === false && e(5001) === true,
       '⑧ ★새 수 0 — 만료는 **있던 5000ms** 그대로다(운영 시계 `_t1295Stale` = 5000 · 경계 5000 안 묻고 5001 묻는다)', `stale ${A1._t1295Stale({})} · 5000 ${e(5000)} · 5001 ${e(5001)}`); }
  // 자명 통과 금지 — 손잡이를 무시하는 식으로 바꾸면 위 둘이 갈린다(잘라 온 글자에서 첫 항만 `true` 로)
  const B0 = CR.run('function __ask(npc, now, targetKey) {\n' + snip.replace('const _skip = T370_PATH_REUSE &&', 'const _skip = true &&') + '\nreturn needPath && !_skip;\n}\n' + stale0,
    { T370_PATH_REUSE: false }, ['__ask']);
  ok(snip.includes('const _skip = T370_PATH_REUSE &&') && B0.__ask(onlyEnd, 1001, 'K') === false, '★⑧ 자명 통과 금지 — 손잡이를 `true` 로 비틀면 **끔 칸이 갈린다**(자가 손잡이를 실제로 본다)');
  console.log('    접점: needPath · _pathFor · _pathAt · pathIndex · computeNpcPath · T370_PATH_REUSE');
}

// =============================================================================
// ⑨ T385_ONE_SWEEP — 순회 일곱을 둘로 합쳐도 세계가 안 바뀐다 [T385] (T375 ⑨ 의 자리 · 그 손잡이는 흡수됐다)
// =============================================================================
// ★T375 가 문지기를 싸게 해 보니 값이 반대였고(그 밖 +27 %), 음수의 정체는 **순회 한 바퀴**였다.
//   T385 는 순회를 줄인다: 앞 묶음 {spatial, inputTO} · 뒤 묶음 {stairs, fall, gauge, hpRegen, gaugeNet} = 일곱 → 둘.
// ★★이 절이 재는 것은 하나다: **몸마다 종전 순서로 단계를 밟으면 같은 세계인가** — 의존 표(보고 §1)가 "예" 라 했다.
//   그 표가 틀리면(한 단계가 **다른 몸의** 같은 틱 결과를 읽으면) 합친 바퀴는 다른 세계를 낸다 ⇒ 이 자가 문다.
//   ⓐ 가 제품의 **뒤 묶음 글자 전부**(계단 정의 ~ 몹 AI 앞 · 끔 순회 다섯 + 켬 한 바퀴)를 떠서 한 프로세스 두 판을 돌린다.
//   ⓑ 는 앞 묶음(격자 재구축 + 입력 타임아웃). ⓒ 는 ③ 계단 정수 키. ⓓ 는 소스 계수.
//   ★자명 통과 금지 둘: 벗 화살(`_followPayload`)이 **벗의 hp**(같은 틱에 HP 단계가 쓰는 칸)를 읽게 비틀면 갈린다 ·
//     벗의 `z`(계단 단계가 쓰는 칸)를 읽게 비틀어도 갈린다 — 표가 "안 읽는다" 고 한 자리를 자가 실제로 본다.
console.log('\n⑨ T385_ONE_SWEEP 순회 일곱 → 둘 — 켬/끔이 같은 세계 [T385]');
let GC9 = process.env.T689_GC === '1';   // ★[T689] 판 손잡이 — ㉓ 가 끔·켬 둘로 다시 돌린다
let RUN9 = null;
{
  const ZSRC = Z;
  const cut = (a, b) => { const i = ZSRC.indexOf(a), j = ZSRC.indexOf(b, i + 1); return (i < 0 || j < 0) ? '' : ZSRC.slice(i, j); };
  const POST = cut('  // === Phase 14.49-e: PZ식 다단 계단', '  // === Mob AI ===');
  ok(POST.length > 8000 && /function _stairStepP\(p\)/.test(POST) && /function _gaugeStep\(p\)/.test(POST) && /if \(T385_ONE_SWEEP\) \{/.test(POST),
     '⑨ [전제] 제품에서 **뒤 묶음 글자 전부**를 떴다(단계 함수 다섯 · 끔 순회 · 켬 한 바퀴)', `${POST.length}자`);
  const KDEF = (ZSRC.match(/const _STAIR_K = \d+;/) || [''])[0];   // 키의 상수도 제품 글자 그대로
  //   ★[T514 추신 · T484×T499] `_gaugeStep` 이 `gameDayT(now)`(T484 ① 기온 시계)를 부른다 — 그 함수도 **제품 글자 그대로** 뜬다(사본 0).
  //     그 함수가 읽는 바깥 칸(`_e2eClock` · `worldPhase` · `SimVillages.econDayT` · `gameDayNow`)은 아래 판에 가짜로 둔다(시계만 읽는다 · 몸 0).
  const LIFT = KDEF + '\n' + ['isPositionActive', '_needAct', '_stairKey', 'rebuildStairCellCache', 'findStairBuildingForCell', 'dirVecForCollider', 'gameDayT', '_bodyDayPh']
    .map((n) => body(n)).join('\n');
  ok(LIFT.length > 800, '⑨ [전제] 계단 캐시·키·활성 술어도 **제품 글자 그대로**', `${LIFT.length}자`);

  const CS = 512, BS = 32, FH = 64;
  // ── 세계 하나 — 씨 하나에서 결정적으로 선다. `stairs` 가 true 면 계단·바닥이 있고, false 면 계단 0(③ 한 비트가 켜진다).
  const mkWorld = (opt) => {
    const st = require(path.join(ROOT, 'server', 'seed-rand.js')).makeStream(); st.seed(opt.seed || 0x385);
    const W = 24000, H = 24000;
    const players = new Map(), mobs = new Map(), buildings = new Map();
    let bid = 0;
    if (opt.stairs) {
      for (let i = 0; i < 60; i++) {                   // 계단 60 + 그 위층 바닥 — 몸이 오르내리고 떨어진다
        const cx = 20 + Math.floor(st.next() * 700), cy = 20 + Math.floor(st.next() * 700);
        const dir = ['N', 'S', 'E', 'W'][Math.floor(st.next() * 4)];
        buildings.set('s' + bid, { id: 's' + bid, type: 'stair', x: cx * BS + 16, y: cy * BS + 16, floor: 0, data: { dir } }); bid++;
        for (let k = 0; k < 6; k++) buildings.set('f' + bid, { id: 'f' + bid, type: 'floor', x: (cx + k - 3) * BS + 16, y: (cy - 3) * BS + 16, floor: 1 }), bid++;
      }
      // 존 가장자리 계단 — 격자 밖으로 삐져나간다(③ 키가 부딪치면 여기서 난다)
      buildings.set('edgeN', { id: 'edgeN', type: 'stair', x: 5 * BS + 16, y: 0 * BS + 16, floor: 0, data: { dir: 'N' } });
      buildings.set('edgeW', { id: 'edgeW', type: 'stair', x: 0 * BS + 16, y: 9 * BS + 16, floor: 0, data: { dir: 'W' } });
    }
    const N = 360, M = 48;
    for (let i = 0; i < N; i++) {
      const kind = i % 6;                            // 0,1,2 마을 NPC · 3 떠돌이 NPC · 4 canadia · 5 사람(ws)
      const human = kind === 5;
      const p = { pid: 'p' + i, playerId: human ? 'u' + i : undefined, name: 'n' + i,
        isNpc: !human, canadiaVillage: kind === 4, simVillageId: kind <= 2 ? 'v' + (i % 7) : null,
        x: st.next() * W, y: st.next() * H, tx: st.next() * W, ty: st.next() * H, vx: 0, vy: 0,
        z: (i % 23 === 0) ? 20 : 0, floor: (i % 17 === 0) ? 1 : 0, hp: 60 + (i % 40), maxHp: 100,
        hunger: 30 + (i % 50), thirst: 25 + (i % 60), vp: 10, lastDamagedAt: -1e9,
        onStairId: (i % 29 === 0) ? 'gone' + i : null,        // 지워진 계단 위에 서 있던 몸(③ 한 비트가 빠뜨리면 안 된다)
        ws: human ? { id: i } : null, inventory: {}, _follow: human ? { id: 'u' + ((i + 30) % N) } : null };
      if (human) p._follow = { id: 'u' + (((Math.floor(i / 6) + 3) % Math.floor(N / 6)) * 6 + 5), name: 'f' };
      players.set(p.pid, p);
    }
    for (let i = 0; i < M; i++) mobs.set('m' + i, { pid: 'm' + i, x: st.next() * W, y: st.next() * H, vx: 1, vy: 0, z: 0, floor: (i % 9 === 0) ? 1 : 0, hp: 40, onStairId: null });
    return { st, W, H, players, mobs, buildings };
  };
  // ── 제품 글자를 한 판에 세운다 — 바깥 도우미는 **자기 몸만 읽는** 가짜다(의존 표 그대로). `bait` 가 그 표를 일부러 어긴다.
  const mkArm = (world, on, bait, src) => {
    const log = [];
    const activeChunkKeys = new Set();
    const chunkManager = { chunkSize: CS, keyOf: (cx, cy) => `${cx}_${cy}` };
    const stairCellCache = new Map();
    const qtBuildings = { queryCircle: (x, y, r) => { const o = []; for (const b of world.buildings.values()) if (Math.abs(b.x - x) <= r + BS && Math.abs(b.y - y) <= r + BS) o.push(b); return o; } };
    { const _sc = []; qtBuildings.queryCircleScratch = (x, y, r) => { const o = qtBuildings.queryCircle(x, y, r); _sc.length = 0; for (const b of o) _sc.push(b); return _sc; }; }   // ★[T689] 켬 갈래의 빌린 배열(같은 집합 · 같은 차례 — 진짜 트리의 같음은 ㉓)
    const onlineById = new Map(); for (const p of world.players.values()) if (!p.isNpc) onlineById.set(p.playerId, p);
    const env = {
      players: world.players, mobs: world.mobs, buildings: world.buildings, activeChunkKeys, chunkManager, stairCellCache, qtBuildings,
      qtColl: qtBuildings,   // ★[T449 ③] 받침 술어(`hasFloorSupportAt`)가 이제 벽 질의 격자를 본다 — 여기선 같은 모의 격자(종류는 술어가 거른다 · 판정은 `test-coll-grid`)
      T385_ONE_SWEEP: on, T689_GC: GC9, BUILDING_SIZE: BS, FLOOR_HEIGHT: FH, HUNGER_MAX: 100, THIRST_MAX: 100,
      T1467_STILL: false, _t67st: { sweep: 0 },   // ★[T1467] 서 있는 몸 건넘 손잡이 — 제품 기본(끔) 그대로(바퀴 몸통이 읽는 이름)
      T774_ACTIVE_COL: false, _t774I: 0, _t774Act: null,   // ★[T774] 활성 열 — 한 바퀴(`_sweepOne`)가 읽는 손잡이 · 이 판은 끔 갈래(열 증인은 `T774_ACTIVE_COL=1 node scripts/t738-witness.js`)
      T761_CLOCKS: { on: false, wx: false, mob: false, temp: false },   // ★[T761 · PM 착지 10-15] 몸 기온 · 몹 밤 현지 시계 갈래 — 제품 기본(끔) 그대로
      T823_FREEZE_SHELL: true,    // ★[T823 · PM 착지 10-21 · ★T831 켬 기본] 떠난 몸 껍데기 거르기 — 제품 기본(켬) 그대로(이 판 몸은 다 `handingOff: false` — 어느 쪽이든 같은 값)
      // ★[T1208-K1 2026-11-07] T1197 이 몸 단계(NPC 배고픔 줄)에 존 맨 위 이름 `T1197_BODY` 를 읽게 했다 — 이 판에 그 이름이 없어 ReferenceError(land1049 · main 초록).
      //   값은 존 글자 그대로(`server/zone.js` 머리 · 켬 기본) · 이 판 `SimVillages` 엔 `t1197BodyStep` 이 없어 켬이어도 종전 갈래(배고픔 채움)로 간다 — 두 팔 같은 값.
      T1197_BODY: process.env.T1074_FOOD_DEBT !== '0' && process.env.T1197_MEAL_BODY !== '0',

      COLD_CLOTH_WEAR_MS: 60000, CARRIER_WEAR_MS: 60000, VP_DECAY_PER_SEC: 0.5,
      send: (ws, m) => log.push('S' + ws.id + ':' + m.type + ':' + (m.hp ?? m.floor ?? '') + (m.follow ? ':' + JSON.stringify(m.follow) : '')),
      broadcast: (m) => log.push('B:' + m.type + ':' + m.pid + ':' + (m.floor ?? m.hp ?? '')),
      setHp: (p, v, why) => { const n = Math.max(0, Math.min(p.maxHp || 100, v)); if (n === p.hp) return n; p.hp = n; log.push('H:' + p.pid + ':' + why + ':' + n.toFixed(3)); return n; },
      damagePlayer: null,   // 아래에서 채운다(setHp 를 부른다)
      getEquippedEquipment: (p) => (p.pid.charCodeAt(1) % 2 ? { attrs: { warmth: 1 } } : null),
      bodyNight: (t) => ((t / 1000) % 20) > 10, isNearCampfire: (p) => ((p.x / 800) | 0) % 5 === 0, isIndoorAt: (p) => (p.floor || 0) > 0,
      Carry: { effects: (p) => ({ ratio: ((p.x | 0) % 7) / 7 }), carrierWorking: (p) => (p.vp | 0) % 2 === 0, CARRIER_SLOT: 'back', reconcile: () => {}, payload: () => ({}) },
      gameDayNow: () => 12, _e2eClock: null, worldPhase: (t) => ((t / 1000) % 20) / 20, SimVillages: { econDayT: null },   // ★[T514 추신] 정본 `gameDayT` 가 읽는 칸 — 시계만(밤 가짜 `bodyNight` 와 같은 20초 주기)
      villageShelterOf: (p) => (p.simVillageId ? 0.5 : 0), elevKmAt: (p) => p.y / 1e5,
      windExposureOf: (p) => (p.x % 100) / 100, coverOf: (p) => (p.y % 50) / 50, seasonColdNow: () => 0.3,
      wearEquipment: (p, slot) => { p._wear = (p._wear || 0) + 1; },
      zoneGameDay: () => 12, Lots: { isLot: () => false, reconcile: () => {} },
      weatherFor: (p) => ({ t: (p.x | 0) % 10 }), moveMultOf: (p) => 1,
      T1565_FIRE_FUEL: false, _t1565Phi: () => 0,   // ★[T1565] 플레이어 불 땔감 — 몸 줄이 읽는 이름 둘(끔 기본 · 끔이면 `_t1565Phi` 는 안 불린다 = 종전 바이트)
      _sf: null, _t1686Foot: () => null,   // ★[T1686] 눈 발길 상자 — 게이지 줄이 읽는 이름 둘(끔 = null · 끔이면 `_t1686Foot` 는 안 불린다 = 종전 바이트)
      T1438_DECAY: false, _t1438Roof: () => 1,   // ★[T1438] 몸 줄 지붕 몫(존 한 자리 · 끔 기본 — 끔이면 칸이 안 선다 · 켠 판은 `test-t1438-decay`)
      _followPayload: (p) => {                       // ★벗의 **x·y** 만 읽는다 — 일곱 단계 중 누구도 안 쓰는 칸(표 그대로)
        const f = p._follow; if (!f) return null; const t = onlineById.get(f.id); if (!t) return null;
        if (bait === 'hp') return { follow: { v: t.hp } };      // ★미끼 ① — 같은 틱에 HP 단계가 쓰는 칸
        if (bait === 'z') return { follow: { v: t.z } };        // ★미끼 ② — 같은 틱에 계단 단계가 쓰는 칸
        return { follow: { x: Math.round(t.x), y: Math.round(t.y) } };
      },
      Body: {
        tick: (p, dt, c) => { p.hunger = Math.max(0, p.hunger - dt * (c.moving ? 3 : 1) * (c.night ? 1.5 : 1)); p.thirst = Math.max(0, p.thirst - dt * 2 * (1 + c.carryRatio));
          p._stam = (p._stam ?? 50) + (c.sprint ? -dt * 10 : dt * 2); p._acc = (p._acc || 0) + (p.hunger <= 0 ? dt * 3 : 0); },
        takeHpDamage: (p) => { const d = Math.floor(p._acc || 0); p._acc = (p._acc || 0) - d; return d; },
        extremeHpRate: (p) => ({ rate: p.hunger <= 0 ? 0.3 : 0, parts: [{ axis: 'hunger' }] }),
        ensure: (p) => ({ cold: p._night ? 0.1 : 0, injury: 0 }), canSprint: (p) => (p._stam ?? 50) > 5,
        recoverMult: (p) => Math.min(1, (p.hunger + p.thirst) / 100), onDamage: () => 0, selfPayload: () => ({}),
      },
    };
    env.damagePlayer = (p, dmg, src) => { if (p.hp <= 0 || p.isDown) return; env.setHp(p, p.hp - dmg, 'damage'); p.lastDamagedAt = env.__now;
      if (p.hp <= 0 && !p.isNpc) { p.isDown = true; p.vx = 0; p.vy = 0; for (const m of world.mobs.values()) if (m.aggroTarget === p.pid) m.aggroTarget = null;
        env.broadcast({ type: 'player_down_state', pid: p.pid }); } };
    const keys = Object.keys(env);
    const fn = new Function(...keys, 'dt', 'now',
      'let stairCellDirty = true;\n' + LIFT + '\n' +
      'return function __tick(dt, now) {\n' + (src || POST) + '\n};')(...keys.map((k) => env[k]));
    return { env, log, activeChunkKeys, tick: (dt, now) => { env.__now = now; return fn(dt, now); } };
  };
  // ── 4,200틱 한 판 — 이동 문 대신 몸을 옮기고(두 판에 **같은 흐름**), 관측자를 돌려 활성 청크를 바꾼다
  const run = (opt, on, bait, src) => {
    const w = mkWorld(opt), A = mkArm(w, on, bait, src);
    const TICKS = opt.ticks || 4200, dtt = 1 / 30;
    const dv = new DataView(new ArrayBuffer(8));
    const dig = new Uint32Array(TICKS), msgMulti = [], msgSeq = [];
    let seqDiffTicks = 0;
    const H = (h, v) => { dv.setFloat64(0, +v || 0); h = (Math.imul(h ^ dv.getUint32(0), 16777619) ^ dv.getUint32(4)) >>> 0; return h; };
    for (let t = 0; t < TICKS; t++) {
      const now = 1_700_000_000_000 + t * 33;
      const ox = w.W / 2 + Math.cos(t / 11) * (w.W / 3), oy = w.H / 2 + Math.sin(t / 7) * (w.H / 3);
      A.activeChunkKeys.clear();
      const ocx = Math.floor(ox / CS), ocy = Math.floor(oy / CS);
      for (let dx = -6; dx <= 6; dx++) for (let dy = -6; dy <= 6; dy++) A.activeChunkKeys.add(`${ocx + dx}_${ocy + dy}`);
      for (const p of w.players.values()) {           // 이동 문 대역 — 두 판이 같은 순서·같은 수로 옮긴다
        if (p.isDown) continue;
        const ddx = p.tx - p.x, ddy = p.ty - p.y, d = Math.hypot(ddx, ddy);
        if (d > 3) { p.vx = ddx / d * 90; p.vy = ddy / d * 90; p.x += p.vx * dtt * 4; p.y += p.vy * dtt * 4; }
        else { p.tx = w.st.next() * w.W; p.ty = w.st.next() * w.H; p.vx = 0; p.vy = 0; }
        p.sprint = (t + p.pid.length) % 50 < 10;
      }
      for (const m of w.mobs.values()) { m.x += m.vx; if (m.x > w.W) m.x = 0; }
      A.log.length = 0;
      A.tick(dtt, now);
      msgMulti.push(A.log.slice().sort().join('|')); msgSeq.push(A.log.join('|'));
      let h = 2166136261;
      for (const p of w.players.values()) for (const k of ['x', 'y', 'z', 'floor', 'hp', 'hunger', 'thirst', 'vp', 'stairStep', 'stairSubStep', 'fallVz', '_stam', '_acc', '_wear', 'lastDamagedAt'])
        h = H(h, p[k]);
      for (const p of w.players.values()) h = (Math.imul(h ^ ((p.falling ? 1 : 0) | (p.isDown ? 2 : 0) | (p._cold ? 4 : 0) | (p.sprint ? 8 : 0) | (p.onStairId ? 16 : 0)), 16777619)) >>> 0;
      for (const m of w.mobs.values()) for (const k of ['z', 'floor', 'hp', 'stairStep']) h = H(h, m[k]);
      dig[t] = h;
    }
    const cnt = { falls: 0, onStair: 0, down: 0, msgs: 0 };
    for (const p of w.players.values()) { if ((p.floor || 0) === 0 && p.fallStartFloor === 0) cnt.falls++; if (p.stairStep) cnt.onStair++; if (p.isDown) cnt.down++; }
    return { dig, msgMulti, msgSeq, w, cnt };
  };
  const firstDiff = (a, b) => { for (let t = 0; t < a.length; t++) if (a[t] !== b[t]) return t; return -1; };
  RUN9 = { run, firstDiff };   // ★[T689] ㉓ 가 같은 판을 손잡이 끔·켬으로 다시 돌린다

  // ⓐ 계단이 있는 세계 — 몸이 오르고 떨어지고 굶고 아문다
  {
    const OFF = run({ stairs: true }, false), ON = run({ stairs: true }, true);
    const touched = OFF.msgSeq.reduce((a, s) => a + (s ? s.split('|').length : 0), 0);
    ok(touched > 2000, '⑨-a [상황] 단계들이 **실제로 일했다** — 메시지(층 바뀜·HP·게이지·쓰러짐)', `${touched.toLocaleString()}건`);
    ok(OFF.cnt.onStair + OFF.cnt.falls > 0 || /floor_changed/.test(OFF.msgSeq.join('')), '⑨-a [상황] 계단을 오르내린 몸이 있다(층 바뀜 메시지)',
       `층 바뀜 ${(OFF.msgSeq.join('|').match(/floor_changed/g) || []).length}건`);
    const fd = firstDiff(OFF.dig, ON.dig);
    ok(fd < 0, '⑨-a ★★★끔(순회 다섯) ↔ 켬(한 바퀴) — **몸 360 + 몹 48 × 4,200틱, 좌표·z·층·HP·게이지·쓰러짐 비트 동일**',
       fd < 0 ? `${(4200).toLocaleString()}틱 전부 같다` : `첫 다름 틱 ${fd}`);
    const fm = firstDiff(OFF.msgMulti, ON.msgMulti);
    ok(fm < 0, '⑨-a ★틱마다 **보낸 메시지의 모음**도 같다(무엇을 보냈나 — 순서 말고)', fm < 0 ? '0 다름' : `첫 다름 틱 ${fm}`);
    let sd = 0; for (let t = 0; t < OFF.msgSeq.length; t++) if (OFF.msgSeq[t] !== ON.msgSeq[t]) sd++;
    console.log(`    [표] ★메시지 **순서**는 ${sd.toLocaleString()}/4,200틱에서 다르다 — 같은 틱 안, **서로 다른 몸**의 메시지가 섞이는 순서(몸마다 자기 메시지 순서는 같다). 켜기 판정 몫(보고 §1-ⓒ)`);
    // 몸마다 자기 메시지 순서는 같은가 — 보낸 몸별로 줄 세워 견준다
    const perBody = (seq) => seq.map((s) => { const m = new Map(); for (const x of (s ? s.split('|') : [])) { const k = x.split(':').slice(0, 3).join(':').replace(/^(S\d+|B:[^:]+|H):?/, ''); const who = (x.match(/p\d+/) || [x.split(':')[0]])[0]; if (!m.has(who)) m.set(who, []); m.get(who).push(x); } return [...m.entries()].sort().map(([k, v]) => k + '=' + v.join(',')).join(';'); });
    const pa = perBody(OFF.msgSeq), pb = perBody(ON.msgSeq);
    ok(firstDiff(pa, pb) < 0, '⑨-a ★**몸마다** 자기 메시지 순서는 같다(섞이는 건 몸 사이뿐)');
  }
  // ⓐ′ 계단이 **없는** 세계 — ③ 한 비트가 켜진다. 지워진 계단 위에 서 있던 몸·z>0 인 몸을 빠뜨리면 여기서 갈린다
  {
    const OFF = run({ stairs: false, seed: 0x3850 }, false), ON = run({ stairs: false, seed: 0x3850 }, true);
    const w0 = mkWorld({ stairs: false, seed: 0x3850 });
    let left = 0, zup = 0; for (const p of w0.players.values()) { if (p.onStairId) left++; if (p.z > 0) zup++; }
    ok(left > 0 && zup > 0, '⑨-a′ [상황] 계단 0 인 세계에 **지워진 계단 위의 몸**과 **z>0 인 몸**이 있다(한 비트가 빠뜨리면 안 되는 몸)', `onStairId ${left} · z>0 ${zup}`);
    const fd = firstDiff(OFF.dig, ON.dig);
    ok(fd < 0, '⑨-a′ ★★계단 0 — **한 비트로 빠져도** 4,200틱 비트 동일', fd < 0 ? '전부 같다' : `첫 다름 틱 ${fd}`);
    // 자명 통과 금지 — 한 비트가 `onStairId`·`z` 를 안 보면(계단 0 이면 무조건 빠지면) 갈린다
    const bad = POST.replace('if (T385_ONE_SWEEP && _stairNone && !p.onStairId && !((p.z || 0) > 0)) return;', 'if (T385_ONE_SWEEP && _stairNone) return;');
    ok(bad !== POST, '⑨-a′ [전제] 한 비트 줄을 제품에서 찾았다(미끼를 만들 수 있다)');
    const BAD = run({ stairs: false, seed: 0x3850 }, true, null, bad);
    const fb = firstDiff(OFF.dig, BAD.dig);
    ok(fb >= 0, '★⑨-a′ 자명 통과 금지 — 한 비트가 `onStairId`·`z` 를 **안 보면**(계단 0 이면 무조건 빠지면) 갈린다',
       fb >= 0 ? `첫 다름 틱 ${fb}` : '안 갈렸다(자가 한 비트의 조건을 못 문다)');
  }
  // ⓑ 앞 묶음 — 격자 재구축 + 입력 타임아웃(켬이면 격자 바퀴가 입력 타임아웃을 싣는다)
  {
    const RSI = body('rebuildSpatialIndex'), ITO = body('_inputTOStep');
    ok(RSI.length > 300 && ITO.length > 100, '⑨-b [전제] 제품의 격자 재구축·입력 타임아웃 **글자 그대로**', `${RSI.length}+${ITO.length}자`);
    const OFFLOOP = (ZSRC.match(/  if \(!T385_ONE_SWEEP\) for \(const p of players\.values\(\)\) _inputTOStep\(p, now\);/) || [''])[0];
    ok(OFFLOOP.length > 0, '⑨-b [전제] 끔 순회 줄(입력 타임아웃)을 떴다');
    const runPre = (on) => {
      const w = mkWorld({ stairs: true, seed: 0x3851 });
      const ins = [];
      class Quadtree { constructor() { this.n = 0; } insert(o) { ins.push((o.ref && (o.ref.pid || o.ref.id)) + '@' + o.x.toFixed(3) + ',' + o.y.toFixed(3)); this.n++; } }
      const activeChunkKeys = new Set(), chunkManager = { chunkSize: CS, keyOf: (cx, cy) => `${cx}_${cy}`, chunks: new Map() };
      const env = { players: w.players, mobs: w.mobs, resources: new Map(), activeChunkKeys, chunkManager, Quadtree, ZONE: { zoneWidth: w.W, zoneHeight: w.H },
        T385_ONE_SWEEP: on, T421_SPATIAL_INC: false };   // ★[T421] 격자 증분은 ⑫ 가 따로 잰다(여기선 끔 — 옛 나무에 넣는 차례를 본다)
      const keys = Object.keys(env);
      //   ★[T449 ③] 끔 갈래가 벽 질의 격자(`qtColl`)도 같이 세운다 — 그 이름과 종류 집합 한 줄을 같이 싣는다(암묵 전역 0)
      const api = new Function(...keys, 'let qtPlayers, qtMobs, qtBuildings, qtColl, qtResources = {}, resourcesDirty = false, _lastResRebuild = 0;\n' +
        ((ZSRC.match(/^const COLL_TYPES = new Set\(\[[^\]]*\]\);$/m) || [''])[0]) + '\n' +
        body('isPositionActive') + '\n' + ITO + '\n' + RSI + '\n' + body('_rebuildResources') + '\nreturn { rebuildSpatialIndex, _inputTOStep };')(...keys.map((k) => env[k]));
      const dig = [];
      for (let t = 0; t < 4200; t++) {
        const now = 1_700_000_000_000 + t * 33;
        activeChunkKeys.clear();
        const ox = w.W / 2 + Math.cos(t / 11) * (w.W / 3), oy = w.H / 2 + Math.sin(t / 7) * (w.H / 3);
        for (let dx = -6; dx <= 6; dx++) for (let dy = -6; dy <= 6; dy++) activeChunkKeys.add(`${Math.floor(ox / CS) + dx}_${Math.floor(oy / CS) + dy}`);
        for (const p of w.players.values()) { p.x += (p.pid.length % 3 - 1) * 7; p.lastSeen = (t % 90 < 60) ? now : now - 3000; p.vx = 5; p.vy = -5; p.inputQueue = [1, 2]; }
        ins.length = 0;
        api.rebuildSpatialIndex(on ? now : undefined);
        if (!on) for (const p of w.players.values()) api._inputTOStep(p, now);   // 끔 순회 줄(위에서 뜬 그 줄과 같은 꼴)
        let h = ins.join('|');
        for (const p of w.players.values()) h += '|' + p.vx + ',' + p.vy + ',' + p.inputQueue.length;
        dig.push(h);
      }
      return dig;
    };
    const A = runPre(false), B = runPre(true);
    const stops = A.filter((s) => /\|0,0,0/.test(s)).length;
    ok(stops > 100, '⑨-b [상황] 입력 타임아웃이 **실제로 멈춰 세웠다**(사람 몸 vx·vy·큐 0)', `${stops}틱`);
    const fd = firstDiff(A, B);
    ok(fd < 0, '⑨-b ★★끔(격자 → 입력 순회) ↔ 켬(한 바퀴) — **4,200틱 격자 삽입 순서·좌표·입력 상태 동일**', fd < 0 ? '전부 같다' : `첫 다름 틱 ${fd}`);
  }
  // ⓒ 자명 통과 금지 — 표가 "안 읽는다" 고 한 칸을 **읽게** 비틀면 갈린다(자가 몸 사이 의존을 실제로 본다)
  {
    const H1 = run({ stairs: true, ticks: 600 }, false, 'hp'), H2 = run({ stairs: true, ticks: 600 }, true, 'hp');
    const f1 = firstDiff(H1.msgMulti, H2.msgMulti);
    ok(f1 >= 0, '★⑨-c 미끼 ① — 벗 화살이 **벗의 hp**(같은 틱 HP 단계가 쓰는 칸)를 읽으면 끔 ↔ 켬이 **갈린다**',
       f1 >= 0 ? `첫 다름 틱 ${f1}` : '안 갈렸다(자가 몸 사이 의존을 못 문다)');
    const Z1 = run({ stairs: true, ticks: 600 }, false, 'z'), Z2 = run({ stairs: true, ticks: 600 }, true, 'z');
    const f2 = firstDiff(Z1.msgMulti, Z2.msgMulti);
    ok(f2 >= 0, '★⑨-c 미끼 ② — 벗 화살이 **벗의 z**(같은 틱 계단 단계가 쓰는 칸)를 읽어도 **갈린다**',
       f2 >= 0 ? `첫 다름 틱 ${f2}` : '안 갈렸다');
  }
  // ⓓ ③ 계단 정수 키 — 문자열 판과 **모든 칸에서** 같은 답(격자 밖·가장자리·음수 포함)
  {
    const w = mkWorld({ stairs: true });
    const mk = (on) => {
      const stairCellCache = new Map();
      const env = { buildings: w.buildings, stairCellCache, T385_ONE_SWEEP: on, BUILDING_SIZE: 32 };
      const keys = Object.keys(env);
      return new Function(...keys, 'let stairCellDirty = true;\n' + LIFT + '\nreturn { findStairBuildingForCell, stairCellCache: () => stairCellCache };')(...keys.map((k) => env[k]));
    };
    const S = mk(false), I = mk(true);
    const st = require(path.join(ROOT, 'server', 'seed-rand.js')).makeStream(); st.seed(0x5a1);
    let n = 0, diff = 0, hit = 0; const hitCells = new Set();
    const probe = (cx, cy) => { const a = S.findStairBuildingForCell(cx, cy), b = I.findStairBuildingForCell(cx, cy); n++;
      const sa = a ? a.stair.id + ':' + a.step : '-', sb = b ? b.stair.id + ':' + b.step : '-'; if (sa !== sb) diff++; if (a) { hit++; hitCells.add(cx + '_' + cy); } };
    for (const b of w.buildings.values()) if (b.type === 'stair') { const ax = Math.floor(b.x / 32), ay = Math.floor(b.y / 32);
      for (let dx = -3; dx <= 3; dx++) for (let dy = -3; dy <= 3; dy++) probe(ax + dx, ay + dy); }
    for (let i = 0; i < 200000; i++) probe(Math.floor((st.next() * 2 - 0.5) * 800), Math.floor((st.next() * 2 - 0.5) * 800));
    for (const [cx, cy] of [[-1, 0], [0, -1], [-1, -1], [5, -1], [5, -2], [-1, 9], [-2, 9], [40000, 5], [5, -40000], [-32768, 0], [32767, 32767]]) probe(cx, cy);
    ok(hitCells.size === S.stairCellCache().size && hitCells.size > 150, '⑨-d [상황] 계단 칸을 **하나도 빠짐없이** 밟았다(가장자리·격자 밖 포함)', `밟은 계단 칸 ${hitCells.size} = 캐시 ${S.stairCellCache().size} · 조회 ${n.toLocaleString()}`);
    ok(diff === 0, '⑨-d ★★정수 키 ↔ 문자열 키 — **한 칸도 안 다르다**(격자 밖 ·음수 · ±32,768 경계)', `다른 답 ${diff}`);
    ok(S.stairCellCache().size === I.stairCellCache().size, '⑨-d 캐시 크기가 같다(키가 한 점에 겹치지 않았다)', `${S.stairCellCache().size} = ${I.stairCellCache().size}`);
    // 자명 통과 금지 — 있는 자 `_cellKey`(격자 안에서만 전단사)를 쓰면 가장자리에서 갈린다
    const WTH = Math.ceil(24000 / 32);
    const naive = new Map(); for (const b of w.buildings.values()) if (b.type === 'stair') { const ax = Math.floor(b.x / 32), ay = Math.floor(b.y / 32);
      const d = { N: [0, -1], S: [0, 1], E: [1, 0], W: [-1, 0] }[b.data.dir]; for (let s2 = 0; s2 <= 2; s2++) naive.set((ax + d[0] * s2) * WTH + (ay + d[1] * s2), b.id); }
    // 격자 밖 계단 칸 (5,−1)·(5,−2) 의 `_cellKey` 는 격자 안 (4, H−1)·(4, H−2) 와 **같은 수**다 — 거기를 밟는다
    let clash = 0; const cells = [];
    for (let cx = -2; cx <= 30; cx++) for (let cy = -2; cy <= 30; cy++) cells.push([cx, cy]);
    for (let cx = 0; cx <= 8; cx++) for (let cy = WTH - 3; cy < WTH; cy++) cells.push([cx, cy]);
    for (const [cx, cy] of cells) { const a = S.findStairBuildingForCell(cx, cy); const nb = naive.get(cx * WTH + cy);
      if ((a ? a.stair.id : undefined) !== nb) clash++; }
    ok(clash > 0, '★⑨-d 자명 통과 금지 — 있는 자 `_cellKey`(cx·H+cy)를 그대로 쓰면 **가장자리에서 갈린다**(그래서 안 썼다)', `갈린 칸 ${clash}`);
  }
  // ⓔ 소스 계수 — 손잡이 하나 · 단계 함수 하나씩 · T375 흡수
  {
    const Z2 = codeOnly(Z);
    ok(/const T385_ONE_SWEEP = process\.env\.T385_ONE_SWEEP !== '0';/.test(Z2), "⑨-e 손잡이는 `T385_ONE_SWEEP` 하나 · **기본 켬**(T421 ⓪ · 되돌림 `=0`)");
    for (const f of ['_inputTOStep', '_stairStepP', '_fallStepP', '_gaugeStep', '_hpRegenStep', '_gaugeNetStep'])
      ok((Z2.match(new RegExp('function ' + f + '\\(', 'g')) || []).length === 1, `⑨-e 단계 \`${f}\` 는 **하나**다(끔·켬이 같은 함수)`);
    ok(!/T375_ACTIVE_FLAG|_t375Refresh|_isActive\(|_activeGen/.test(Z2), '⑨-e ★T375 손잡이는 **흡수됐다**(필드·새 순회·손잡이 0)');
    ok((Z2.match(/if \(!T385_ONE_SWEEP\) for \(const p of players\.values\(\)\)/g) || []).length === 6,
       '⑨-e 끔 순회는 **여섯 줄 그대로**(입력·계단·낙하·게이지·HP·방송 — `spatial` 은 격자 함수 안)', `${(Z2.match(/if \(!T385_ONE_SWEEP\) for \(const p of players\.values\(\)\)/g) || []).length}줄`);
    ok(/rebuildSpatialIndex\(T385_ONE_SWEEP \? now : undefined\)/.test(Z2), '⑨-e 앞 묶음 — 켬이면 격자 바퀴가 입력 타임아웃을 싣는다');
  }
  console.log('    접점: T385_ONE_SWEEP · rebuildSpatialIndex · _inputTOStep · stepStairFor · findStairBuildingForCell · stairCellCache · _stairKey · processFalling · _gaugeStep · _hpRegenStep · _gaugeNetStep · isPositionActive');
}

// =============================================================================
// ⑩ T381_PATH_DEAD — **못 갈 칸엔 길을 안 묻는다** [T381 ②]
// =============================================================================
// ★왜 [T381 · 보고/T381_2026-09-25.md]
//   T370 이 "A\* 갈래의 90.9 % 는 `pfFindPath` 한 번"이라 했고, T381 ① 이 **그 한 번의 안**을 셌다:
//   호출의 **37.3 % 가 `maxCells` 1500 을 다 태우고 null** 이고 그 갈래가 **시간의 92.9 %** 다
//   (한 번 6.42ms · 찾은 호출 0.485ms). 그 절반은 **목표 칸이 애초에 못 가는 칸**이다 —
//   그 89 %는 생활 층이 넘긴 결정의 ⑤ 배회(`npcWorkX ± 80`)이고, 주민 10.8 %의 일터가 물·바위다
//   (`villages.js` 태어나기 도넛 · 지형 안 봄 · 회부). 어부는 0 이다(생활 층이 물가 셀만 고른다).
//
// ★★그리고 이 자가 **결함 하나를 더 찾았다**(처음엔 "켬도 비트 동일"이라 적었다가 자에 걸렸다):
//   `localPath` 는 **끝점이 막혔는지 안 본다**. 그런데 커널이 왕복 대칭을 위해 **끝점을 사전순으로
//   정규화**하므로(`_searchBegin` 의 `rev`), 막힌 목표가 사전순으로 앞서면 탐색이 **그 막힌 칸에서
//   출발**한다 — 출발 칸은 아무도 검사하지 않으므로 **길이 나온다**. 같은 질문이 끝점 순서에 따라
//   답이 갈린다. `routePath` 는 이미 `if (blocked(sx,sy) || blocked(gx,gy)) return null;` 로 막아 둔
//   자리다 — 즉 **새 규칙이 아니라 있는 규칙을 `localPath` 부르는 쪽에도 같게 댄 것**이다(사본 0).
//   ⇒ 그래서 켬은 **비트 동일이 아니다**. 이 절이 거는 것은 넷이다:
//     ⓐ 끔 = 손잡이가 한 번도 안 선다(단락 — 종전과 비트 동일)
//     ⓑ ★결함 증인 — 끔에서 막힌 목표의 답이 **끝점 사전순으로 갈린다**
//     ⓒ 켬 = 막힌 목표엔 **언제나** null(대칭이 선다)
//     ⓓ ★봉쇄 — 켬이 바꾸는 것은 **막힌 목표뿐**이다(열린 목표는 전수 비트 동일)
console.log('\n⑩ T381_PATH_DEAD — 못 갈 칸엔 길을 안 묻는다 [T381]');
{
  const { findPath: pfFindPath } = require(path.join(ROOT, 'server', 'pathfind.js'));
  const m = Z.match(/ {2}if \(T381_PATH_DEAD\) \{[\s\S]*?\n {2}\}/);
  ok(!!m, '⑩ [전제] 제품에서 손잡이 블록 **그 글자**를 떴다', m ? `${m[0].length}자` : '못 찾음');
  const blk = m ? m[0] : '';
  const ZC = codeOnly(Z);
  // ★[T394 ④ 2026-09-26] **기본 켬**으로 뒤집혔다(PM 위임 판정) — 끄는 문은 env `T381_PATH_DEAD=0` 하나다.
  ok((ZC.match(/T381_PATH_DEAD/g) || []).length === 3
     && /const T381_PATH_DEAD = process\.env\.T381_PATH_DEAD !== '0';/.test(Z)
     && !/process\.env\.T381_PATH_DEAD === '1'/.test(Z),
     '⑩ 손잡이는 `T381_PATH_DEAD` 하나 · **기본 켬**(T394 ④) · 끄는 문은 `=0` 하나 · 옛 글자(`=== \'1\'`) 0',
     `제품 자리 ${(ZC.match(/T381_PATH_DEAD/g) || []).length}개(선언 2 + 갈래 1)`);
  const PC = fs.readFileSync(path.join(ROOT, 'sim', 'path-core.js'), 'utf8');
  const PF = fs.readFileSync(path.join(ROOT, 'server', 'pathfind.js'), 'utf8');
  // ★[T394 ③] 정본은 이제 **끝점 규칙**을 가졌다(`routePath` 첫 줄과 같게) — 그러나 이 손잡이는 여전히 **부르는 쪽에만** 있다.
  ok(!/T381_PATH_DEAD/.test(PC) && !/T381_PATH_DEAD/.test(PF), '⑩ ★손잡이 글자는 `sim/path-core.js`·`server/pathfind.js` 에 0 — 손잡이는 부르는 쪽에만');
  const lits = (codeOnly(blk).match(/(?<![\w.])\d+(?![\w.])/g) || []).filter((v) => v !== '2');
  ok(lits.length === 0, '⑩ ★새 수 0 — 블록 안 숫자 리터럴이 없다(`BUILDING_SIZE`·그 절반만)', lits.join(',') || '0개');
  // 있는 규칙 — `routePath` 는 이미 끝점 막힘을 거른다. 이 카드는 그걸 `localPath` 쪽에 같게 댄 것이다.
  ok(/routePath[\s\S]{0,400}?if \(blocked\(sx, sy\) \|\| blocked\(gx, gy\)\) return null;/.test(PC),
     '⑩ ★[정본] `routePath` 에 **끝점 막힘 = null** 규칙이 이미 있다(새 규칙 0 — 같은 규칙을 걸음 쪽에 댄다)');

  // ── 판 하나 — 막힌 칸이 섞인 격자(결정론) ──────────────────────────────
  const B = 32, W = 48, H = 48;
  const BLK = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) BLK[i] = rnd() < 0.34 ? 1 : 0;
  const cell = (px) => Math.floor(px / B);
  const isWaterFn = (x, y) => { const cx = cell(x), cy = cell(y); if (cx < 0 || cy < 0 || cx >= W || cy >= H) return true; return !!BLK[cy * W + cx]; };
  const isBlockedFn = () => false;
  const call = (sx, sy, gx, gy) => pfFindPath(sx, sy, gx, gy, { floor: 0, isBlockedFn, isWaterFn, maxCells: 1500, searchRadiusCells: 64 });
  // 제품 글자 그대로의 손잡이 — `return null;` 만 `return true;` 로 바꿔 **판정만** 꺼낸다
  const mk = (mut) => new Function('npc', 'T381_PATH_DEAD', 'BUILDING_SIZE', 'isTerrainBlockedLocal',
    (mut ? mut(blk) : blk).replace('return null;', 'return true;') + '\nreturn false;');
  const guard = mk(null);

  const SAMP = 4000;
  const pts = [];
  for (let i = 0; i < SAMP; i++) pts.push({ x: rnd() * W * B, y: rnd() * H * B, targetX: rnd() * W * B, targetY: rnd() * H * B });
  // 끝점 사전순 — `_searchBegin` 이 쓰는 그 식(셀 좌표)
  const revOf = (n) => { const sx = cell(n.x), sy = cell(n.y), gx = cell(n.targetX), gy = cell(n.targetY);
    return gx < sx || (gx === sx && gy < sy); };

  let deadN = 0, aliveN = 0, sameCellDead = 0;
  let fwdN = 0, fwdNull = 0, revN = 0, revNull = 0, aliveHit = 0;
  for (const n of pts) {
    const g = guard(n, true, B, isWaterFn);
    const r = call(n.x, n.y, n.targetX, n.targetY);
    if (g) { deadN++;
      if (revOf(n)) { revN++; if (r === null) revNull++; } else { fwdN++; if (r === null) fwdNull++; } }
    else { aliveN++; if (r !== null) aliveHit++; }
    if (cell(n.x) === cell(n.targetX) && cell(n.y) === cell(n.targetY) && isWaterFn(n.targetX, n.targetY)) sameCellDead++;
  }
  ok(deadN > 400 && aliveN > 400, '⑩ [상황] 표본 4,000에 막힌 목표/열린 목표가 **둘 다** 넉넉하다', `막힘 ${deadN} · 열림 ${aliveN}`);
  ok(aliveHit > 100, '⑩ [상황] 열린 목표는 길을 **찾기도 한다**(자명 통과 아님)', `${aliveHit}/${aliveN}`);
  ok(sameCellDead > 0, '⑩ [상황] "출발 셀 == 목표 셀인데 막힌 칸" 표본이 **있다**(미끼가 밟을 자리)', `${sameCellDead}개`);
  // ⓑ ★결함 증인 — 같은 질문이 끝점 순서로 갈린다
  ok(fwdN > 100 && revN > 100, '⑩-b [상황] 막힌 목표 표본이 **사전순 앞/뒤 양쪽**에 있다', `앞(정방향) ${fwdN} · 뒤(뒤집힘) ${revN}`);
  ok(fwdNull === fwdN, '⑩-b 사전순이 **안 뒤집히면** 막힌 목표는 언제나 null', `${fwdNull}/${fwdN}`);
  // ★[T394 ③] 결함은 **고쳐졌다** — 어댑터가 `localPath` 에 끝점 규칙(`blocked`)을 넘기므로 뒤집혀도 null 이다.
  ok(revNull === revN, '⑩-b ★★★[T394 ③] 사전순이 **뒤집혀도** 막힌 목표엔 길이 **안 난다**(끝점 규칙 · 비대칭 0)', `${revNull}/${revN}`);
  // 미끼 — 규칙을 **안 넘기고** 커널을 직접 부르면 결함이 되살아난다(자가 규칙을 실제로 본다)
  const PCk = require(path.join(ROOT, 'sim', 'path-core.js'));
  let revRaw = 0;
  for (const n of pts) {
    if (!isWaterFn(n.targetX, n.targetY) || !revOf(n)) continue;
    const bs = (fx, fy, tx, ty) => isWaterFn(tx * B + B / 2, ty * B + B / 2);
    if (PCk.localPath(cell(n.x), cell(n.y), cell(n.targetX), cell(n.targetY), { blockedStep: bs, maxNodes: 1500, radius: 64 })) revRaw++;
  }
  ok(revRaw > revN * 0.2, '★⑩-b 자명 통과 금지 — 끝점 규칙을 **빼고** 부르면 뒤집힌 막힌 목표에 **길이 다시 난다**(결함 증인 · T381 그대로)',
     `뒤집힌 표본 ${revN} 중 ${revRaw}(${(revRaw / revN * 100).toFixed(1)}%)`);

  // ⓒ/ⓓ — 켬의 답과 봉쇄
  const eq = (a, b) => {
    if (a === null || b === null) return a === b;
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) if (!sameF64(a[i].x, b[i].x) || !sameF64(a[i].y, b[i].y)) return false;
    return true;
  };
  const sweep = (g) => { let deadNotNull = 0, aliveDiff = 0, skip = 0;
    for (const n of pts) {
      const off = call(n.x, n.y, n.targetX, n.targetY);
      const fired = g(n, true, B, isWaterFn);
      const on = fired ? (skip++, null) : call(n.x, n.y, n.targetX, n.targetY);
      const dead = isWaterFn(n.targetX, n.targetY);
      const sameCell = cell(n.x) === cell(n.targetX) && cell(n.y) === cell(n.targetY);
      if (dead && !sameCell) { if (on !== null) deadNotNull++; }
      else if (!dead && !eq(off, on)) aliveDiff++;
    }
    return { deadNotNull, aliveDiff, skip }; };
  const r1 = sweep(guard);
  ok(r1.deadNotNull === 0, '⑩-c ★★★켬 = **막힌 목표엔 언제나 null**(대칭이 선다 — 끝점 순서가 답을 안 가른다)', `길이 난 것 ${r1.deadNotNull}/${deadN - sameCellDead}`);
  // ★유일한 예외("출발 셀 == 목표 셀")는 **`computeNpcPath` 가 못 닿는 자리**다 — 그래서 뺀다.
  //   32px 셀 안의 두 점은 아무리 멀어도 대각선 √2·32 = 45.25px 이고, 그 앞의 `d < 48` 갈래가 이미 돌려보낸 뒤다.
  //   ★[T671 ②] 그 갈래는 `_t671Lt(…, 48)`(= `Math.hypot(…) < 48` 와 같은 답 — 증인 `scripts/t671-witness.js` ⓐⓓ)로 바뀌었다 — 두 글자 다 받는다.
  const cm = Z.match(/ {2}const d = Math\.hypot\(npc\.targetX - npc\.x, npc\.targetY - npc\.y\);\n {2}if \(d < (\d+)\)/)
          || Z.match(/\n {2}if \(_t671Lt\(npc\.targetX - npc\.x, npc\.targetY - npc\.y, (\d+)\)\)/);
  ok(!!cm && Math.SQRT2 * 32 < Number(cm[1]),
     '⑩-c2 ★그 예외는 `computeNpcPath` 가 **못 닿는 자리**다 — 같은 셀이면 거리 ≤ √2·32 이고 앞선 `d < 48` 갈래가 이미 돌려보낸 뒤다',
     cm ? `셀 대각선 ${(Math.SQRT2 * 32).toFixed(2)}px < 제품의 ${cm[1]}px` : '앞 갈래를 못 찾음');
  ok(r1.aliveDiff === 0, '⑩-d ★★★**봉쇄** — 켬이 바꾸는 것은 막힌 목표뿐이다(열린 목표 전수 비트 동일)', `다른 표본 ${r1.aliveDiff}/${aliveN}`);
  ok(r1.skip > 400, '⑩ ★켬이 **실제로 A\\* 를 건너뛴다**', `${r1.skip}회`);
  const off0 = pts.filter((n) => guard(n, false, B, isWaterFn)).length;
  ok(off0 === 0, '⑩-a ★★끔이면 손잡이가 **한 번도 안 선다**(단락 — 종전과 비트 동일)', `${off0}회`);

  // ── 자명 통과 금지 — 비틀면 반드시 깨진다 ──────────────────────────────
  const rs = sweep(mk((b) => b.replace(/\(_gcx !== Math\.floor\(npc\.x \/ BUILDING_SIZE\) \|\| _gcy !== Math\.floor\(npc\.y \/ BUILDING_SIZE\)\)\n\s*&& /, '')));
  ok(rs.deadNotNull === 0 && rs.skip > r1.skip,
     '★⑩ 자명 통과 금지 ①(전제) — 같은-셀 예외를 빼면 **더 많이 건너뛴다**(그 자리는 `findPath` 가 탐색 없이 답을 주는 자리다)', `건너뜀 ${r1.skip} → ${rs.skip}`);
  const rsSame = pts.filter((n) => cell(n.x) === cell(n.targetX) && cell(n.y) === cell(n.targetY) && isWaterFn(n.targetX, n.targetY))
    .filter((n) => call(n.x, n.y, n.targetX, n.targetY) !== null).length;
  ok(rsSame > 0, '★⑩ 자명 통과 금지 ②(미끼가 밟는다) — 같은 셀이면 막힌 칸이라도 `findPath` 가 **답을 준다**', `${rsSame}개`);
  const rp = sweep(mk((b) => b.replace(/isTerrainBlockedLocal\([^)]*\)\)/, 'true)')));
  ok(rp.aliveDiff > 0, '★⑩ 자명 통과 금지 ③ — **술어를 비틀면**(항상 참) 열린 목표까지 갈린다 — 자가 정본 술어를 실제로 본다', `열린 목표 다른 표본 ${rp.aliveDiff}`);
  console.log('    접점: T381_PATH_DEAD · computeNpcPath · pfFindPath · localPath · isTerrainBlockedLocal · BUILDING_SIZE · maxCells 1500');
}

// =============================================================================
// ⑪ T394 ①② — **몸 비비기의 뿌리 둘**: 일터 도넛에 지형 · ⑤ 배회 목표 되짚기 [T394]
// =============================================================================
// ★왜 [T394 · 보고/T394_2026-09-26.md] T381 이 쟀다 — 주민 159/1,476(10.8 %)의 일터(`npcWorkX/Y` · 회관 둘레 180~320px
//   도넛)가 물·바위였고, 막힌 목표의 89 %가 그 일터 ±80 에서 나왔다(생활 층이 넘긴 결정의 ⑤ 배회).
//   ① `villages.js` 태어나기: 도넛 후보를 A* 의 그 술어(`isTerrainBlockedLocal` · 셀 중심)로 거르고, 막히면 **같은 씨 흐름**으로
//      다시 뽑는다(상한 = 도넛 바깥 둘레 셀 수 63) · 다 막히면 남문 앞 마당.
//   ② `zone.js` ⑤: 목표 셀이 막혔으면 **일터 쪽으로 32px 씩 되짚어** 첫 열린 칸으로(새 탐색 0 · 주사위 0).
//   이 절이 거는 것: ⓐ 끔 = 종전 비트 동일 ⓑ 첫 점이 열린 몸은 켬도 **비트 동일**(흐름도 안 민다) ⓒ 켬 = 막힌 일터 0
//     ⓓ 몸 자리 굴림 순서 무변 ⓔ ② 열린 목표 무변 · 막힌 목표는 선분 위 첫 열린 칸 · 주사위 0 ⓕ 미끼.
console.log('\n⑪ T394 ①② — 일터 도넛에 지형 · ⑤ 목표 되짚기 [T394]');
{
  const S = require(path.join(ROOT, 'server', 'seed-rand.js'));
  const V = fs.readFileSync(path.join(ROOT, 'server', 'villages.js'), 'utf8');
  const bodyV = (name) => {
    const i = V.indexOf('function ' + name + '(');
    if (i < 0) return '';
    let d = 0, j = V.indexOf('{', i);
    for (let k = j; k < V.length; k++) { if (V[k] === '{') d++; else if (V[k] === '}') { d--; if (!d) return V.slice(i, k + 1); } }
    return '';
  };
  const wsSrc = bodyV('_t394WorkSite'), blSrc = bodyV('_t394Blocked'), spSrc = bodyV('spawnOneNpc');
  ok(wsSrc.length > 200 && blSrc.length > 50 && spSrc.length > 500, '⑪ [전제] 제품에서 **그 글자** 셋을 떴다(일터 고르기 · 막힘 술어 · 태어나기)',
     `${wsSrc.length} · ${blSrc.length} · ${spSrc.length}자`);
  const tries = V.match(/const _T394_TRIES = Math\.ceil\(2 \* Math\.PI \* \(180 \+ 140\) \/ SZ\);/);
  ok(!!tries && Math.ceil(2 * Math.PI * 320 / 32) === 63, '⑪ ★새 수 0 — 시도 상한은 **도넛 바깥 둘레 셀 수**(2π·(180+140)/32 = 63 · 180·140 은 도넛 그 수)');
  ok(/const T394_WORK_TERRAIN = process\.env\.T394_WORK_TERRAIN !== '0';/.test(V) && /const T394_WORK_TERRAIN = process\.env\.T394_WORK_TERRAIN !== '0';/.test(Z),
     '⑪ 손잡이 `T394_WORK_TERRAIN` 하나(두 파일이 같은 env 를 읽는다) · **기본 켬** · 되돌림 `=0`');
  // ⓓ 몸 자리 굴림 순서 — wAng · wR · 몸 x · 몸 y 다음에 일터(다시 뽑기는 그 뒤)
  const iA = spSrc.indexOf('const wAng = _dv()'), iB = spSrc.indexOf('const bodyX = hx + (_dv() - 0.5) * 60, bodyY = hy + (_dv() - 0.5) * 60;'), iW = spSrc.indexOf('_t394WorkSite(vil, cxPx, cyPx, wAng, wR)');
  ok(iA > 0 && iB > iA && iW > iB && /x: bodyX,\s*\n\s*y: bodyY,/.test(spSrc),
     '⑪-d ★몸 자리 굴림은 **종전 순서 그대로**(셋째·넷째) — 일터 다시 뽑기는 그 **뒤** 흐름을 쓴다(몸·pid·집·침대 무변)');
  // 판 — 모의 지형(가로 줄 강: 5칸마다 2칸 물) · 도넛이 반쯤 강에 걸리게
  const SZ = 32;
  const river = (x, y) => { const r = Math.floor(y / SZ); return ((r % 5) + 5) % 5 >= 3; };
  const mk = (on, pred, T = 63) => {
    const st = S.makeStream();
    const state = { deps: { isTerrainBlockedLocal: pred } };
    const stat = { spawn: 0, first: 0, redraw: 0, yard: 0 };
    const f = new Function('state', 'SZ', '_dv', 'T394_WORK_TERRAIN', '_T394_TRIES', '_t394Stat',
      blSrc + '\n' + wsSrc + '\nreturn _t394WorkSite;')(state, SZ, st.next, on, T, stat);
    return { f, st, stat };
  };
  const N = 5000, vil = { ccx: 300, ccy: 300 }, cx = 300 * SZ + 16, cy = 300 * SZ + 16;
  const run = (on, pred) => {
    const M = mk(on, pred); const out = [];
    for (let i = 0; i < N; i++) {
      M.st.seed(0x394 + i * 7919);
      const wAng = M.st.next() * Math.PI * 2, wR = 180 + M.st.next() * 140;
      const bx = M.st.next(), by = M.st.next();                 // 몸 자리 두 굴림(종전 셋째·넷째)
      const w = M.f(vil, cx, cy, wAng, wR);
      out.push({ x: w.x, y: w.y, first: !pred(Math.floor((cx + Math.cos(wAng) * wR) / SZ) * SZ + 16, Math.floor((cy + Math.sin(wAng) * wR) / SZ) * SZ + 16),
                 old: { x: cx + Math.cos(wAng) * wR, y: cy + Math.sin(wAng) * wR }, next: M.st.next(), bx, by });
    }
    return { out, stat: M.stat };
  };
  const cellBlk = (p, pred) => pred(Math.floor(p.x / SZ) * SZ + 16, Math.floor(p.y / SZ) * SZ + 16);
  const OFF = run(false, river), ON = run(true, river);
  let offDiff = 0; for (const o of OFF.out) if (!sameF64(o.x, o.old.x) || !sameF64(o.y, o.old.y)) offDiff++;
  ok(offDiff === 0, '⑪-a ★★끔 = **종전 식과 비트 동일**(도넛 첫 점 그대로)', `다른 표본 ${offDiff}/${N}`);
  const oldDead = OFF.out.filter((o) => cellBlk(o, river)).length, newDead = ON.out.filter((o) => cellBlk(o, river)).length;
  ok(oldDead > N * 0.2, '⑪ [상황] 모의 강이 도넛에 **넉넉히** 걸렸다(끔의 막힌 일터가 많다 — 0 이면 자명 통과)', `${oldDead}/${N}`);
  ok(newDead === 0, '⑪-c ★★★켬 = **막힌 일터 0**(같은 도넛 · 같은 흐름에서 다시 뽑았다)', `${oldDead} → ${newDead}`);
  let firstSame = 0, firstN = 0, firstStream = 0;
  for (let i = 0; i < N; i++) { const a = ON.out[i], b = OFF.out[i]; if (!a.first) continue; firstN++;
    if (sameF64(a.x, b.x) && sameF64(a.y, b.y)) firstSame++; if (a.next === b.next) firstStream++; }
  ok(firstN > N * 0.3 && firstSame === firstN && firstStream === firstN,
     '⑪-b ★★★첫 점이 열린 몸은 켬도 **비트 동일** — 일터도, 뒤따르는 흐름도 한 자도 안 민다', `${firstSame}/${firstN} · 흐름 ${firstStream}/${firstN}`);
  let bodySame = 0; for (let i = 0; i < N; i++) if (ON.out[i].bx === OFF.out[i].bx && ON.out[i].by === OFF.out[i].by) bodySame++;
  ok(bodySame === N, '⑪-d 몸 자리 두 굴림은 켬/끔이 **같다**(다시 뽑기는 그 뒤에서만)', `${bodySame}/${N}`);
  ok(ON.stat.redraw === oldDead && ON.stat.yard === 0, '⑪ [표] 다시 뽑아 열린 곳을 찾은 수 = 막혔던 수 · 마당 폴백 0', `다시 뽑기 ${ON.stat.redraw} · 마당 ${ON.stat.yard}`);
  // 온 땅이 막히면 — 마당 폴백
  const ALL = run(true, () => true);
  ok(ALL.stat.yard === N && ALL.out.every((o) => o.x === vil.ccx * SZ + SZ / 2 && o.y === (vil.ccy + 6) * SZ + SZ / 2),
     '⑪ ★온 도넛이 막히면 **남문 앞 마당**(집 폴백과 같은 점 `(ccx, ccy+6)`)', `마당 ${ALL.stat.yard}/${N}`);
  // 미끼 — 술어를 안 보는 꼴로 비틀면 막힌 일터가 되살아난다
  const BAD = (() => { const M = mk(true, () => false); const r = []; for (let i = 0; i < N; i++) { M.st.seed(0x394 + i * 7919);
    const wAng = M.st.next() * Math.PI * 2, wR = 180 + M.st.next() * 140; M.st.next(); M.st.next(); r.push(M.f(vil, cx, cy, wAng, wR)); } return r; })();
  ok(BAD.filter((o) => cellBlk(o, river)).length === oldDead, '★⑪ 자명 통과 금지 — 술어가 늘 거짓이면(= 안 보면) 막힌 일터가 **그대로 남는다**',
     `${BAD.filter((o) => cellBlk(o, river)).length}/${N}`);

  // ② — ⑤ 배회 목표 되짚기(zone.js)
  const otSrc = body('_t394OpenTarget');
  ok(otSrc.length > 200 && !/_dn\(|_dt\(|_dl\(|_dv\(|Math\.random/.test(otSrc), '⑪-e [전제] 되짚기 함수를 떴다 · ★주사위 0(흐름 무소비)', `${otSrc.length}자`);
  const ds = body('decideNpcBehavior');
  ok(/npc\.targetY = npc\.npcWorkY \+ \(_dn\(\) - 0\.5\) \* 160;\n\s*\}\n\s*if \(T394_WORK_TERRAIN\) _t394OpenTarget\(npc, npc\.npcWorkX, npc\.npcWorkY\);/.test(ds),
     '⑪-e 되짚기는 ⑤ 의 **두 굴림 뒤**에만 선다(일터 ±50/80 을 뽑은 다음 줄 · 켬일 때만)');
  const OT = new Function('BUILDING_SIZE', 'isTerrainBlockedLocal', otSrc + '\nreturn _t394OpenTarget;')(32, river);
  let untouched = 0, openN = 0, moved = 0, deadN = 0, onSeg = 0, stuck = 0;
  for (let i = 0; i < 20000; i++) {
    const ax = 5000 + (i % 97) * 3, ay = 5000 + ((i * 37) % 400);                 // 일터(열림/막힘 섞임)
    const tx = ax + ((i * 7919) % 160) - 80, ty = ay + ((i * 104729) % 160) - 80;  // ⑤ 상자 ±80
    const n = { targetX: tx, targetY: ty };
    const wasDead = river(Math.floor(tx / 32) * 32 + 16, Math.floor(ty / 32) * 32 + 16);
    const anchorOpen = !river(Math.floor(ax / 32) * 32 + 16, Math.floor(ay / 32) * 32 + 16);
    const r = OT(n, ax, ay);
    if (!wasDead) { openN++; if (!r && n.targetX === tx && n.targetY === ty) untouched++; continue; }
    if (!anchorOpen) continue;
    deadN++;
    if (r && !river(Math.floor(n.targetX / 32) * 32 + 16, Math.floor(n.targetY / 32) * 32 + 16)) moved++;
    const cr = (n.targetX - tx) * (ay - ty) - (n.targetY - ty) * (ax - tx);          // 선분 위(외적 0)
    const along = (n.targetX - tx) * (ax - tx) + (n.targetY - ty) * (ay - ty);
    if (Math.abs(cr) < 1e-6 * (1 + Math.hypot(ax - tx, ay - ty) ** 2) && along >= 0 && along <= (ax - tx) ** 2 + (ay - ty) ** 2 + 1e-9) onSeg++;
  }
  ok(openN > 5000 && untouched === openN, '⑪-e ★★열린 목표는 **안 건드린다**(비트 동일)', `${untouched}/${openN}`);
  ok(deadN > 2000 && moved === deadN, '⑪-e ★★★막힌 목표는 **전부 열린 칸으로**(일터가 열려 있으면)', `${moved}/${deadN}`);
  ok(onSeg === deadN, '⑪-e 옮긴 자리는 **목표→일터 선분 위**다(되짚기 · 새 탐색 0)', `${onSeg}/${deadN}`);
  const yA = 158 * 32 + 5, yB = 159 * 32 + 5;                                        // 줄 158·159 = 모의 강(%5 ≥ 3) — 선분 전체가 물
  ok(river(5000, yA) && river(5100, yB), '⑪-e [상황] 목표·일터·그 사이가 전부 막힌 판을 골랐다');
  const nS = { targetX: 5000, targetY: yA };
  const rS = OT(nS, 5100, yB);
  ok(rS === false && nS.targetX === 5000 && nS.targetY === yA, '⑪-e 일터마저 막혔으면 목표를 **그대로** 둔다(beeline 안 넣는다 · T381 §4-5)');
  const OTbad = new Function('BUILDING_SIZE', 'isTerrainBlockedLocal', otSrc.replace('if (!blk(x, y))', 'if (true)') + '\nreturn _t394OpenTarget;')(32, river);
  let badDead = 0;
  for (let i = 0; i < 2000; i++) { const ax = 5000 + (i % 97) * 3, ay = 5000 + ((i * 37) % 400), n = { targetX: ax + ((i * 7919) % 160) - 80, targetY: ay + ((i * 104729) % 160) - 80 };
    if (!river(Math.floor(n.targetX / 32) * 32 + 16, Math.floor(n.targetY / 32) * 32 + 16)) continue; OTbad(n, ax, ay);
    if (river(Math.floor(n.targetX / 32) * 32 + 16, Math.floor(n.targetY / 32) * 32 + 16)) badDead++; }
  ok(badDead > 0, '★⑪-e 자명 통과 금지 — 되짚기가 술어를 **안 보면**(첫 걸음에 멈추면) 막힌 목표가 남는다', `${badDead}건`);
  console.log(`    [표] ① 막힌 일터 ${oldDead} → ${newDead}(다시 뽑기 ${ON.stat.redraw} · 마당 ${ON.stat.yard}) · 첫 점 열린 몸 비트 동일 ${firstSame}/${firstN} · ② 막힌 목표 ${deadN} → 0 · 열린 목표 무변 ${untouched}/${openN}`);
  console.log('    접점: npcWorkX · npcWorkY · isTerrainBlockedLocal · decideNpcBehavior · _t394WorkSite · _t394OpenTarget · T394_WORK_TERRAIN · seed-rand');
}

// =============================================================================
// ⑫ T399 ② — 튕김 도약이 강으로 뛰지 않는다 [T399]
// =============================================================================
// ★왜 [T399 · 보고/T399_2026-09-26.md] T394 뒤 남은 막힌 목표 여행 548 의 94 %가 `unstuckNpc` 의 무작위 도약(±80px)이었다.
//   ⇒ 도약 점이 막혔으면 T394 의 **그 되짚기 함수**(`_t394OpenTarget` · 사본 0)로 **제 몸 쪽** 첫 열린 점으로.
//   거는 것: ⓐ 끔 = 종전 비트 동일 ⓑ 켬 = 막힌 도약 0(몸 칸이 열려 있으면) ⓒ 주사위 한 알 그대로(흐름 무소비)
//     ⓓ 열린 도약은 안 건드린다 ⓔ 되짚기는 도약 점을 정한 **다음 줄** · 결정 시각 앞 ⓕ 미끼.
console.log('\n⑫ T399 ② — 튕김 도약이 강으로 뛰지 않는다 [T399]');
{
  const S = require(path.join(ROOT, 'server', 'seed-rand.js'));
  const us = body('unstuckNpc'), ot = body('_t394OpenTarget');
  ok(us.length > 400 && ot.length > 200, '⑫ [전제] 제품에서 **그 글자** 둘을 떴다(튕겨냄 · 되짚기)', `${us.length} · ${ot.length}자`);
  ok(/npc\.targetY = npc\.y \+ Math\.sin\(ang\) \* 80;[\s\S]{0,700}?if \(T394_WORK_TERRAIN\) _t394OpenTarget\(npc, npc\.x, npc\.y\);\n\s*npc\.nextDecisionAt = now \+ 800;/.test(us),
     '⑫-e 되짚기는 도약 점을 정한 **다음 줄**이고 결정 시각 **앞**이다(제 몸 쪽으로)');
  const SZ = 32;
  const river = (x, y) => { const c = Math.floor(x / SZ); return ((c % 6) + 6) % 6 >= 4; };   // 6칸마다 2칸 물(세로 줄)
  const mk = (on, pred) => {
    const dn = S.makeStream();
    const env = { _diceNpc: dn, _SEED: S, _shOf: (o) => S.pidHash(o.playerId), BUILDING_SIZE: SZ, zoneGameDay: () => 3, _tick: { n: 77 },
      _dn: dn.next, T394_WORK_TERRAIN: on, isTerrainBlockedLocal: pred };
    const keys = Object.keys(env);
    const f = new Function(...keys, ot + '\n' + us + '\nreturn unstuckNpc;')(...keys.map((k) => env[k]));
    return { f, dn };
  };
  const N = 6000;
  const run = (on, pred) => {
    const M = mk(on, pred), out = [];
    for (let i = 0; i < N; i++) {
      // 몸은 열린 칸(물 줄 밖)에만 세운다 — 콜라이더 계약(T381 실측: 막힌 칸 안에 선 몸 0) · 자리는 **세계**(모의 강)가 정한다
      let x = 1000 + (i * 7919 % 3000), y = 1000 + (i * 104729 % 3000);
      while (river(Math.floor(x / SZ) * SZ + 16, Math.floor(y / SZ) * SZ + 16)) x += SZ;
      const npc = { playerId: 'npc_u_' + i, x, y, simVillageId: null, targetX: x + 5, targetY: y, _stuckN: 5 };
      M.f(npc, 1000);
      out.push({ tx: npc.targetX, ty: npc.targetY, x, y, next: M.dn.next() });
    }
    return out;
  };
  const OFF = run(false, river), ON = run(true, river);
  const cellBlk = (x, y) => river(Math.floor(x / SZ) * SZ + 16, Math.floor(y / SZ) * SZ + 16);
  const deadOff = OFF.filter((o) => cellBlk(o.tx, o.ty)).length, deadOn = ON.filter((o) => cellBlk(o.tx, o.ty)).length;
  // ⓐ 끔 = 종전 식 — 제품 글자에서 되짚기 줄만 지운 판과 견준다
  const usOld = us.replace(/\n\s*\/\/ ★★\[T399 ②[\s\S]*?if \(T394_WORK_TERRAIN\) _t394OpenTarget\(npc, npc\.x, npc\.y\);/, '');
  ok(usOld !== us && !/_t394OpenTarget/.test(usOld), '⑫ [전제] 종전 꼴을 제품 글자에서 **되짚기 줄만** 지워 되살렸다(대조군)');
  const OLD = (() => { const dn = S.makeStream(); const env = { _diceNpc: dn, _SEED: S, _shOf: (o) => S.pidHash(o.playerId), BUILDING_SIZE: SZ, zoneGameDay: () => 3, _tick: { n: 77 }, _dn: dn.next };
    const keys = Object.keys(env); const f = new Function(...keys, usOld + '\nreturn unstuckNpc;')(...keys.map((k) => env[k]));
    return OFF.map((o, i) => { const npc = { playerId: 'npc_u_' + i, x: o.x, y: o.y, simVillageId: null, targetX: o.x + 5, targetY: o.y, _stuckN: 5 }; f(npc, 1000); return { tx: npc.targetX, ty: npc.targetY, next: dn.next() }; }); })();
  let offDiff = 0; for (let i = 0; i < N; i++) if (!sameF64(OFF[i].tx, OLD[i].tx) || !sameF64(OFF[i].ty, OLD[i].ty) || OFF[i].next !== OLD[i].next) offDiff++;
  ok(offDiff === 0, '⑫-a ★★끔 = **종전과 비트 동일**(도약 점 · 뒤따르는 흐름)', `다른 표본 ${offDiff}/${N}`);
  ok(deadOff > N * 0.15, '⑫ [상황] 모의 강 위로 뛰는 도약이 **넉넉하다**(0 이면 자명 통과)', `${deadOff}/${N}`);
  ok(deadOn === 0, '⑫-b ★★★켬 = **막힌 도약 0**(몸 칸이 열려 있으므로 되짚기는 언제나 끝난다)', `${deadOff} → ${deadOn}`);
  let streamSame = 0, openSame = 0, openN = 0;
  for (let i = 0; i < N; i++) { if (ON[i].next === OFF[i].next) streamSame++;
    if (!cellBlk(OFF[i].tx, OFF[i].ty)) { openN++; if (sameF64(ON[i].tx, OFF[i].tx) && sameF64(ON[i].ty, OFF[i].ty)) openSame++; } }
  ok(streamSame === N, '⑫-c ★주사위 **한 알 그대로** — 켬/끔 뒤따르는 흐름이 같다', `${streamSame}/${N}`);
  ok(openN > N * 0.5 && openSame === openN, '⑫-d ★★열린 도약은 **안 건드린다**(비트 동일)', `${openSame}/${openN}`);
  let shorter = 0; for (let i = 0; i < N; i++) { if (!cellBlk(OFF[i].tx, OFF[i].ty)) continue;
    if (Math.hypot(ON[i].tx - ON[i].x, ON[i].ty - ON[i].y) <= 80 + 1e-9) shorter++; }
  ok(shorter === deadOff, '⑫-b 옮긴 도약은 **제 몸 쪽**이다(도약 거리 80px 이하)', `${shorter}/${deadOff}`);
  const BAD = run(true, () => false);
  ok(BAD.filter((o) => cellBlk(o.tx, o.ty)).length === deadOff, '★⑫ 자명 통과 금지 — 술어가 늘 거짓이면(= 안 보면) 막힌 도약이 **그대로 남는다**');
  console.log(`    [표] 도약 ${N} · 막힌 도약 ${deadOff} → ${deadOn} · 열린 도약 무변 ${openSame}/${openN} · 흐름 ${streamSame}/${N}`);
  console.log('    접점: unstuckNpc · _t394OpenTarget · T394_WORK_TERRAIN · isTerrainBlockedLocal · _dn');
}

// =============================================================================
// ⑬ T399_CELL_CAP — **상한 하나**: 칸 예산은 반경에서 난다(반경 원의 절반) [T399 ③]
// =============================================================================
// ★왜 [T399 · 보고/T399_2026-09-26.md] T394 뒤 A* 시간의 81~85 %가 "1500 × 뭍"(목표 칸은 열렸는데 1,500칸을 다 태우고 null).
//   예산 없이 다시 돌리면 **전부 닿는다**(필요 칸 p50 3,643 · 최대 5,584 · 다리를 도는 우회). 반경 64 는 그 우회를 허락하는데
//   예산 1,500 이 막았다 — 두 상한이 서로를 몰랐다. ⇒ 켬: 예산 = ⌈π·R²/2⌉(반원 — 우회는 직선의 한쪽으로 돈다).
//   거는 것: ⓐ 손잡이 하나 · 기본 끔 · 끔 = 종전 수(1500·200) ⓑ 켬 = 반원(6,434·905) · 새 수 0 ⓒ 예산 안의 질문은 켬/끔 **비트 동일**
//     ⓓ 1,500 을 넘는 우회를 켬은 **찾는다**(진짜 `pfFindPath` · 물 벽 + 먼 다리) · 길은 물을 안 밟는다 ⓔ 반원을 넘는 우회는 둘 다 null(최악이 묶인다)
//     ⓕ 미끼 — 켬의 예산을 1,500 으로 비틀면 ⓓ 가 깨진다.
console.log('\n⑬ T399_CELL_CAP — 상한 하나(칸 예산 = 반경 원의 절반) [T399]');
{
  const { findPath: pf } = require(path.join(ROOT, 'server', 'pathfind.js'));
  ok(/const T399_CELL_CAP = process\.env\.T399_CELL_CAP === '1';/.test(Z) && (codeOnly(Z).match(/T399_CELL_CAP/g) || []).length === 3,
     '⑬-a 손잡이 `T399_CELL_CAP` 하나 · **기본 끔**(env 가 그 글자일 때만 참 · 제품 자리 선언 2 + 갈래 1)');
  const cn = body('computeNpcPath');
  //   ★[T427] 반경 수는 `_pfRadius` 한 자리로 옮겨졌다(현장 도달 술어 `npcCanReach` 와 같이 읽는다) — 그 글자를 뜨고, 반경 줄이 그걸 부르는지 본다.
  const mR = /const _pfR = _pfRadius\(isVil\);/.test(cn) ? Z.match(/function _pfRadius\(isVil\) \{ return isVil \? (\d+) : (\d+); \}/) : null;
  const mC = cn.match(/maxCells: (T399_CELL_CAP \? Math\.ceil\(Math\.PI \* _pfR \* _pfR \/ 2\) : \(isVil \? 1500 : 200\)),/);
  ok(!!mR && !!mC && /searchRadiusCells: _pfR,/.test(cn), '⑬ [전제] 제품에서 반경 한 줄 · 예산 식 · 반경 넘기기 **그 글자**를 떴다');
  const cap = new Function('T399_CELL_CAP', 'isVil', '_pfR', `return (${mC ? mC[1] : '0'});`);
  const R1 = mR ? +mR[1] : 0, R0 = mR ? +mR[2] : 0;
  ok(R1 === 64 && R0 === 24 && cap(false, true, R1) === 1500 && cap(false, false, R0) === 200,
     '⑬-a ★★끔 = **종전 수 그대로**(주민 1,500 · 비주민 200 · 반경 64 · 24)', `${cap(false, true, R1)} · ${cap(false, false, R0)}`);
  ok(cap(true, true, R1) === 6434 && cap(true, false, R0) === 905 && Math.ceil(Math.PI * 64 * 64 / 2) === 6434,
     '⑬-b ★켬 = **반원** ⌈π·R²/2⌉ — 주민 6,434 · 비주민 905(새 수 0 — 반경과 원의 넓이 · 한쪽)', `${cap(true, true, R1)} · ${cap(true, false, R0)}`);
  // ── 판: **주머니 강**(U 자 물길 — 출발은 주머니 안, 목표는 바로 건너편) · 우회는 주머니 입구로 나가 돌아온다(다리를 도는 꼴)
  const B = 32, cellOf = (p) => Math.floor(p / B);
  const pocket = (top, bot, left, right) => ({ isWaterFn: (x, y) => { const cx = cellOf(x), cy = cellOf(y);
    if (cx < 0 || cy < 0 || cx >= 300 || cy >= 300) return true;
    if (cx === right && cy >= top && cy <= bot) return true;
    return (cy === top || cy === bot) && cx >= left && cx <= right; } });
  const call = (w, sx, sy, gx, gy, mc) => pf(sx * B + 16, sy * B + 16, gx * B + 16, gy * B + 16, { floor: 0, isBlockedFn: () => false, isWaterFn: w.isWaterFn, maxCells: mc, searchRadiusCells: 64 });
  const W1 = pocket(112, 188, 122, 155);          // 주머니 76 × 33 · 출발 (145,150) · 목표 (165,150) = 강 건너 20칸
  const offP = call(W1, 145, 150, 165, 150, cap(false, true, 64)), sqP = call(W1, 145, 150, 165, 150, 64 * 64), onP = call(W1, 145, 150, 165, 150, cap(true, true, 64));
  const wet = (w, p) => p && p.some((q) => w.isWaterFn(q.x, q.y));
  ok(offP === null, '⑬-d [상황] 끔(1,500)은 이 우회를 **못 찾는다** — "1500 × 뭍" 을 판에 세웠다', offP ? '찾음' : 'null');
  ok(sqP === null, '⑬-d [표] 반경²(4,096 · `pathfind.js` 기본)도 **모자란다** — 실측 55 %만 닿던 그 자리', sqP ? '찾음' : 'null');
  ok(onP !== null && !wet(W1, onP), '⑬-d ★★★켬(반원 6,434)은 **찾는다** — 길은 물을 안 밟고 주머니 입구로 돈다', onP ? `웨이포인트 ${onP.length}` : 'null');
  // ⓔ 닫힌 주머니(사방 물 · 안 넓이 > 반원) — 둘 다 null 이고 켬도 **반원 칸에서 멈춘다**(최악이 묶인다)
  const ring = { isWaterFn: (x, y) => { const cx = cellOf(x), cy = cellOf(y); if (cx < 0 || cy < 0 || cx >= 300 || cy >= 300) return true;
    return ((cx === 100 || cx === 200) && cy >= 100 && cy <= 200) || ((cy === 100 || cy === 200) && cx >= 100 && cx <= 200); } };
  const t0 = Date.now(); const rOff = call(ring, 150, 150, 210, 150, 1500); const rOn = call(ring, 150, 150, 210, 150, cap(true, true, 64)); const dt = Date.now() - t0;
  ok(rOff === null && rOn === null, '⑬-e 닫힌 주머니(안 넓이 9,801 > 반원) — 켬/끔 **둘 다 null** · 켬은 반원 칸에서 멈춘다', `두 질문 ${dt}ms`);
  // ⓒ 예산 안의 질문(열린 들판 · 짧은 우회)은 켬/끔 비트 동일 — 무작위 300쌍
  let same = 0, tot = 0, foundN = 0;
  const W3 = { isWaterFn: (x, y) => { const cx = cellOf(x), cy = cellOf(y); return cx < 0 || cy < 0 || cx >= 200 || cy >= 200 || ((cx * 73856093 ^ cy * 19349663) >>> 0) % 7 === 0; } };
  for (let i = 0; i < 300; i++) {
    const sx = 30 + (i * 37) % 90, sy = 30 + (i * 53) % 90, gx = sx + ((i * 11) % 21) - 10, gy = sy + ((i * 17) % 21) - 10;
    if (W3.isWaterFn(sx * B + 16, sy * B + 16) || W3.isWaterFn(gx * B + 16, gy * B + 16) || (sx === gx && sy === gy)) continue;
    const a = call(W3, sx, sy, gx, gy, 1500), b = call(W3, sx, sy, gx, gy, cap(true, true, 64));
    tot++; if (a) foundN++;
    if (JSON.stringify(a) === JSON.stringify(b)) same++;
  }
  ok(tot > 150 && foundN > tot * 0.8 && same === tot, '⑬-c ★★예산 안의 질문은 켬/끔 **비트 동일**(흩뿌린 물 들판 · 반경 10칸 안 쌍)', `${same}/${tot} · 찾음 ${foundN}`);
  // ⓕ 미끼 — 켬의 예산을 1,500 으로 비틀면 ⓓ 가 깨진다
  const capBad = new Function('T399_CELL_CAP', 'isVil', '_pfR', `return (${mC ? mC[1].replace('Math.ceil(Math.PI * _pfR * _pfR / 2)', '1500') : '0'});`);
  ok(call(W1, 145, 150, 165, 150, capBad(true, true, 64)) === null, '★⑬ 자명 통과 금지 — 켬의 예산을 1,500 으로 비틀면 그 우회를 **다시 못 찾는다**');
  console.log(`    [표] 예산 끔 ${cap(false, true, 64)}·${cap(false, false, 24)} → 켬 ${cap(true, true, 64)}·${cap(true, false, 24)} · 주머니 강 우회: 1,500 ${offP ? '찾음' : 'null'} · 4,096 ${sqP ? '찾음' : 'null'} · 6,434 ${onP ? '찾음' : 'null'} · 예산 안 ${same}/${tot} 동일`);
  console.log('    접점: T399_CELL_CAP · computeNpcPath · maxCells · searchRadiusCells · _pfR · pfFindPath');
}

// =============================================================================
// ⑭ T421_SPATIAL_INC — 격자를 **다시 안 세워도** 조회가 비트 동일하다 [T421 ①]
// =============================================================================
// ★T385 뒤 그 밖에서 두 번째로 큰 것이 `spatial`(틱마다 나무 셋을 비우고 전수를 다시 넣는다)이다.
//   T421 은 나무를 그대로 두고, **새로 세운 나무가 지금 나무와 같을 때** 안 세운다(차례가 같고 · 움직인 몸마다
//   들 칸이 같으면 = 같은 나무 ⇒ x·y 만 고친다). 주민 활성 술어도 (청크, 활성 집합)이 같으면 지난 답을 쓴다.
// ★★이 절이 재는 것 — **조회가 무엇을, 어떤 순서로 내나**가 끔(틱마다 새로 세움)과 같은가.
//   제품의 글자(`rebuildSpatialIndex`·`_rebuildSpatialInc`·`_spKeep`·`_rebuildResources`·`isPositionActive`)와
//   **진짜 나무**(`server/quadtree.js`)를 떠서, 같은 세계에 두 판을 나란히 세우고 틱마다 조회 500번을 견준다.
//   ⚠조회 사이에 몸을 한 번 더 움직인다 — 제품 조회는 **세운 때의 자리**(칸)와 **지금 자리**(거리)를 섞어 쓴다.
console.log('\n⑭ T421_SPATIAL_INC 격자 증분 — 조회 결과 비트 동일 [T421]');
{
  const { Quadtree, QuadtreeInc } = require(path.join(ROOT, 'server', 'quadtree.js'));
  const SRC = ['rebuildSpatialIndex', '_rebuildSpatialInc', '_spKeep', '_rebuildResources', 'isPositionActive', '_inputTOStep'].map((n) => body(n));
  const SPDEF = (Z.match(/const _spInc = \{[^\n]*\};/) || [''])[0];
  //   ★[T449 ③] 건물 격자를 세우는 자리가 벽 질의 격자(`qtColl`)도 같이 세운다 — 그 종류 집합 한 줄을 같이 뜬다(판정은 `test-coll-grid`)
  const COLLDEF = (Z.match(/^const COLL_TYPES = new Set\(\[[^\]]*\]\);$/m) || [''])[0];
  ok(SRC.every((x) => x.length > 60) && SPDEF.length > 50, '⑭ [전제] 제품의 격자 글자 여섯 + 상태 한 줄을 떴다', SRC.map((x) => x.length).join('+') + '자');
  const QSRC = fs.readFileSync(path.join(ROOT, 'server', 'quadtree.js'), 'utf8');
  const qBase = QSRC.slice(QSRC.indexOf('class Quadtree {'), QSRC.indexOf('class QuadtreeInc'));
  ok(qBase.length > 1000 && !/_n\b/.test(codeOnly(qBase)), '⑭ [전제] 원판 `Quadtree` 에는 `_n` 이 **없다**(끔 = 옛 나무 그대로)');
  const CS = 512, W = 24000, H = 24000;
  const mkWorld = (seed) => {
    const st = require(path.join(ROOT, 'server', 'seed-rand.js')).makeStream(); st.seed(seed);
    const players = new Map(), mobs = new Map(), resources = new Map();
    const chunks = new Map();
    const chunkManager = { chunkSize: CS, keyOf: (cx, cy) => `${cx}_${cy}`, chunks };
    for (let cx = 0; cx < W / CS; cx++) for (let cy = 0; cy < H / CS; cy++) chunks.set(`${cx}_${cy}`, { buildings: new Map() });
    let bid = 0;
    const addB = (x, y) => { const c = chunks.get(`${Math.floor(x / CS)}_${Math.floor(y / CS)}`); const b = { id: 'b' + (bid++), x, y }; c.buildings.set(b.id, b); return b; };
    for (let i = 0; i < 2400; i++) addB(Math.floor(st.next() * (W / 32)) * 32 + 16, Math.floor(st.next() * (H / 32)) * 32 + 16);
    let pid = 0;
    const addP = () => { const i = pid++; const k = i % 7; const p = { pid: 'p' + i, isNpc: k !== 6, canadiaVillage: k === 5,
      x: st.next() * W, y: st.next() * H, vx: 0, vy: 0, lastSeen: 0, handingOff: false, sp: (i % 3) === 0 ? 0 : (1 + st.next() * 40) };
      if (i % 97 === 0) { p.x = W / 2; p.y = H / 4; }   // 나무 가르는 선 위(경계 규칙)
      players.set(p.pid, p); return p; };
    for (let i = 0; i < 600; i++) addP();
    let mid = 0;
    const addM = () => { const m = { pid: 'm' + (mid++), x: st.next() * W, y: st.next() * H, sp: st.next() < 0.3 ? 1 + st.next() * 30 : 0 }; mobs.set(m.pid, m); return m; };
    for (let i = 0; i < 160; i++) addM();
    for (let i = 0; i < 50; i++) resources.set('r' + i, { x: st.next() * W, y: st.next() * H });
    return { st, players, mobs, resources, chunks, chunkManager, addB, addP, addM };
  };
  const mkIdx = (w, on, twist) => {
    let src = SRC.join('\n');
    if (twist === 'nopath') src = src.replace('if (qt.nodeFor(x, y) !== e._n) return false; ', '');
    if (twist === 'nomove') src = src.replace('e.x = x; e.y = y; }', '}');
    if (twist === 'nokeys') src = src.replace('if (keysSame && S.ref[i] === p', 'if (S.ref[i] === p');
    if (twist && src === SRC.join('\n')) throw new Error('미끼를 못 만들었다: ' + twist);
    const env = { players: w.players, mobs: w.mobs, resources: w.resources, chunkManager: w.chunkManager, Quadtree, QuadtreeInc,
      ZONE: { zoneWidth: W, zoneHeight: H }, T421_SPATIAL_INC: on, T774_ACTIVE_COL: false, T1554_Z: false, T1554_ZV: false, T1584_B: false, T1584_BV: false };   // ★[T774] 색인이 활성 열을 같이 적는 손잡이 — 이 판은 끔 갈래 · ★[T1554] 잠든 몸 거름 이름(제품 기본 끔)
    const keys = Object.keys(env);
    return new Function(...keys,
      'let activeChunkKeys = new Set(), qtPlayers = null, qtMobs = null, qtBuildings = null, qtResources = null, qtColl = null, resourcesDirty = true, _lastResRebuild = 0, _WW = null, _wwRes = null;\n' +   // ★[T461] 자원 문이 커널 목록을 적는다(끔 = null)
      SPDEF + '\n' + COLLDEF + '\n' + src + '\n' +
      'return { setKeys: (s) => { activeChunkKeys = s; }, rebuild: () => rebuildSpatialIndex(undefined), qt: () => ({ p: qtPlayers, m: qtMobs, b: qtBuildings }), S: _spInc };')(...keys.map((k) => env[k]));
  };
  const idOf = (r) => r.pid || r.id;
  const run = (seed, twist, TICKS = 4200, Q = 500) => {
    const w = mkWorld(seed);
    const A = mkIdx(w, false), B = mkIdx(w, true, twist);
    const q = require(path.join(ROOT, 'server', 'seed-rand.js')).makeStream(); q.seed(seed ^ 0x5eed);
    const viewers = [{ x: W * 0.3, y: H * 0.3 }, { x: W * 0.7, y: H * 0.6 }];
    let nQ = 0, diffQ = 0, firstT = -1, nonEmpty = 0;
    for (let t = 0; t < TICKS; t++) {
      // 관측자 — 어떤 틱엔 가만히(활성 집합이 같다 ⇒ 캐시 길), 어떤 틱엔 움직인다
      if (t % 40 < 25) for (const v of viewers) { v.x = (v.x + 97) % W; v.y = (v.y + 61) % H; }
      const keys = new Set(); const r = 2;
      for (const v of viewers) { const vx = Math.floor(v.x / CS), vy = Math.floor(v.y / CS);
        for (let dx = -r; dx <= r; dx++) for (let dy = -r; dy <= r; dy++) { const cx = vx + dx, cy = vy + dy; if (cx < 0 || cy < 0 || cx >= W / CS || cy >= H / CS) continue; keys.add(`${cx}_${cy}`); } }
      A.setKeys(keys); B.setKeys(keys);
      // 몸 — 일부는 가만히, 일부는 칸 안에서, 일부는 칸을 넘는다 · 가끔 들고 난다 · 가끔 존 밖
      // 300틱 중 앞 150틱은 주민이 멈춘다(밤처럼) — 주민 나무를 **그대로 두는 길**도 밟는다
      if (t % 300 >= 150) for (const p of w.players.values()) if (p.sp) { p.x += (q.next() - 0.5) * p.sp; p.y += (q.next() - 0.5) * p.sp; }
      if (t % 53 === 0) { const it = w.players.keys().next().value; w.players.delete(it); w.addP(); }
      if (t % 211 === 7) { const p = [...w.players.values()][t % 300]; p.x = -5; }            // 존 밖 한 틱
      if (t % 211 === 8) { const p = [...w.players.values()][(t - 1) % 300]; p.x = 100; }
      for (const m of w.mobs.values()) if (m.sp) { m.x += (q.next() - 0.5) * m.sp; m.y += (q.next() - 0.5) * m.sp; }
      if (t % 71 === 0) { const it = w.mobs.keys().next().value; w.mobs.delete(it); w.addM(); }
      if (t % 97 === 0) w.addB(Math.floor(q.next() * (W / 32)) * 32 + 16, Math.floor(q.next() * (H / 32)) * 32 + 16);
      if (t % 131 === 0) { const c = w.chunks.get([...keys][0]); const it = c && c.buildings.keys().next().value; if (it) c.buildings.delete(it); }
      A.rebuild(); B.rebuild();
      // 세운 뒤에 몇 몸이 또 움직인다 — 조회는 세운 자리(칸)와 지금 자리(거리)를 섞는다(제품 그대로)
      for (const p of w.players.values()) if (p.sp > 30) { p.x += 3; }
      const a = A.qt(), b = B.qt();
      for (let k = 0; k < Q; k++) {
        const which = k % 3, cx = q.next() * W, cy = q.next() * H, rr = 20 + q.next() * 900;
        const ta = which === 0 ? a.p : which === 1 ? a.m : a.b, tb = which === 0 ? b.p : which === 1 ? b.m : b.b;
        let ra, rb;
        if (k % 5 === 4) { ra = ta.findNearest(cx, cy, rr); rb = tb.findNearest(cx, cy, rr); ra = [ra.ref && idOf(ra.ref), ra.dist]; rb = [rb.ref && idOf(rb.ref), rb.dist]; }
        else if (k % 5 === 3) { ra = ta.queryRect(cx, cy, rr, rr).map(idOf); rb = tb.queryRect(cx, cy, rr, rr).map(idOf); }
        else { ra = ta.queryCircle(cx, cy, rr).map(idOf); rb = tb.queryCircle(cx, cy, rr).map(idOf); }
        const sa = JSON.stringify(ra), sb = JSON.stringify(rb);
        nQ++; if (sa !== sb) { diffQ++; if (firstT < 0) firstT = t; } if (sa.length > 12) nonEmpty++;
      }
    }
    return { nQ, diffQ, firstT, nonEmpty, S: B.S };
  };
  const R = run(0x421);
  ok(R.nonEmpty > 200000, '⑭-a [상황] 조회가 **실제로 걸렸다**(빈 답만이면 자명 통과다)', `빈 답 아님 ${R.nonEmpty.toLocaleString()}/${R.nQ.toLocaleString()}`);
  ok(R.S.kept.pl > 100 && R.S.rebuilt.pl > 100 && R.S.kept.mob > 500 && R.S.rebuilt.mob > 100 && R.S.kept.bld > 500 && R.S.rebuilt.bld > 100,
     '⑭-a [상황] 두 길을 **다 밟았다** — 그대로 둔 판(증분)과 통째로 세운 판(칸이 바뀜·들고 남)',
     `주민 둠 ${R.S.kept.pl}/세움 ${R.S.rebuilt.pl} · 몹 ${R.S.kept.mob}/${R.S.rebuilt.mob} · 건물 ${R.S.kept.bld}/${R.S.rebuilt.bld}`);
  ok(R.diffQ === 0, '⑭-a ★★★끔(틱마다 새로 세움) ↔ 켬(증분) — **4,200틱 × 조회 500 = 210만 조회, 무엇을·어떤 순서로 비트 동일**',
     R.diffQ === 0 ? `${R.nQ.toLocaleString()} 조회 전부 같다` : `다른 조회 ${R.diffQ} · 첫 틱 ${R.firstT}`);
  // ⓑ 미끼 셋 — 자가 **실제로** 무는가
  for (const [tw, what] of [['nopath', '들 칸을 안 보고 x·y 만 고치면'], ['nomove', '**한 몸의 자리를 안 옮기면**(칸 안에서 움직인 몸의 x·y 를 안 고치면)'], ['nokeys', '활성 집합이 바뀐 걸 안 보고 지난 활성 답을 쓰면']]) {
    const Bt = run(0x421, tw, 900, 200);
    ok(Bt.diffQ > 0, `★⑭-b 미끼 — ${what} 갈린다`, Bt.diffQ > 0 ? `다른 조회 ${Bt.diffQ.toLocaleString()} · 첫 틱 ${Bt.firstT}` : '안 갈렸다(자가 못 문다)');
  }
  // ⓒ 왜 셀 격자로 안 갈아탔나 — 같은 몸들을 내도 **순서**가 다르다(나무 순서가 곧 답이다)
  {
    const w = mkWorld(0x422);
    const qt = new Quadtree(0, 0, W, H); const G = new Map(); const GS = 256;
    for (const p of w.players.values()) { qt.insert({ x: p.x, y: p.y, ref: p }); const k = Math.floor(p.x / GS) * 65536 + Math.floor(p.y / GS); if (!G.has(k)) G.set(k, []); G.get(k).push(p); }
    const gq = (cx, cy, r) => { const o = []; for (let gx = Math.floor((cx - r) / GS); gx <= Math.floor((cx + r) / GS); gx++) for (let gy = Math.floor((cy - r) / GS); gy <= Math.floor((cy + r) / GS); gy++) { const a = G.get(gx * 65536 + gy); if (a) for (const p of a) { const dx = p.x - cx, dy = p.y - cy; if (dx * dx + dy * dy <= r * r) o.push(p); } } return o; };
    const q = require(path.join(ROOT, 'server', 'seed-rand.js')).makeStream(); q.seed(9);
    let sameSet = 0, sameOrder = 0, n = 0;
    for (let k = 0; k < 20000; k++) { const cx = q.next() * W, cy = q.next() * H, r = 300 + q.next() * 1500;
      const a = qt.queryCircle(cx, cy, r).map(idOf), b = gq(cx, cy, r).map(idOf); if (a.length < 2) continue; n++;
      if ([...a].sort().join() === [...b].sort().join()) sameSet++; if (a.join() === b.join()) sameOrder++; }
    ok(sameSet === n && sameOrder < n, '⑭-c 셀 격자는 **같은 몸들을 다른 순서로** 낸다 — 그래서 나무를 그대로 두었다(`findNearest` 동점·첫 번째 걸린 것이 갈린다)',
       `같은 모음 ${sameSet}/${n} · 같은 순서 ${sameOrder}/${n}`);
  }
  // ⓓ 소스 — 손잡이 하나 · 기본 끔 · 끔 몸통 그대로 · 자원 문 하나
  {
    const Z2 = codeOnly(Z);
    ok(/const T421_SPATIAL_INC = process\.env\.T421_SPATIAL_INC !== '0';/.test(Z2), "⑭-d 손잡이는 `T421_SPATIAL_INC` 하나 · **기본 켬**(T433 ① · 되돌림 `=0`)");
    const RS = codeOnly(body('rebuildSpatialIndex'));
    ok(/qtPlayers   = new Quadtree\(0, 0, W, H\);/.test(RS) && /for \(const m of mobs\.values\(\)\)       qtMobs\.insert\(\{ x: m\.x, y: m\.y, ref: m \}\);/.test(RS),
       '⑭-d 끔 몸통은 **옛 글자 그대로**(옛 나무 · 전수 삽입)');
    ok((Z2.match(/function _rebuildResources\(/g) || []).length === 1 && (RS.match(/_rebuildResources\(W, H\)/g) || []).length === 2,
       '⑭-d 자원 나무 문은 **하나**(끔·켬이 같은 함수)');
  }
  console.log('    접점: rebuildSpatialIndex · _rebuildSpatialInc · _spKeep · _spInc · QuadtreeInc.nodeFor · isPositionActive · activeChunkKeys · T421_SPATIAL_INC');
}

// =============================================================================
// ⑮ T427 ① — **닿는 현장만**: 직업 현장을 배정하는 순간 집 → 후보가 반경 안에서 닿는지 묻는다 [T427 ①]
// =============================================================================
// ★왜 [T427 · T399 회부 1] 1500 × 뭍(A* 시간의 81~85 %)의 주인은 직업 현장(`_workSite`) 출근이고, 새 main 아침엔 그중 30쌍이
//   **반경 안에서 영영 못 닿는** 현장이었다(사냥터가 강 건너). 후보는 자리로만 골랐지 집에서 닿는지는 안 봤다.
//   거는 것: ⓐ 손잡이 하나 · 기본 끔(★T451 부터 **기본 켬** · 되돌림 `=0`) ⓑ 배정 세 자리(벌목·채광·채집 · 어부 · 사냥꾼)가 같은 한 식 — 끄면 종전 `sites[h % n]`
//     ⓒ 도달 술어는 `computeNpcPath` 의 그 술어·그 반경(존 `npcCanReach` · 칸 예산 없음) ⓓ 켬 = 못 닿는 현장 0 · 종전 자리가 닿으면 **비트 동일**
//     ⓔ 전부 못 닿으면 집 ⓕ 되묻기 0(같은 날 같은 쌍) ⓖ 존 밖(술어 없음)이면 켜도 끈 것 ⓗ 사냥꾼 하루 옮기기(`huntHunters`)도 같은 규칙
//     ⓘ 미끼 — 술어가 늘 "닿는다"면(= 안 본다) 못 닿는 현장이 **다시 배정된다**.
console.log('\n⑮ T427 ① — 닿는 현장만(배정 순간 집 → 후보 · 반경 안 실제 도달) [T427]');
{
  const V = fs.readFileSync(path.join(ROOT, 'server', 'villages.js'), 'utf8');
  const bodyV = (name) => {
    //   ★[T514 추신 · T523] 생성기(`function* 이름(`)도 뜬다 — T523 이 사냥꾼 하루를 쉼표 있는 몸통(`_huntHuntersSteps`)으로 옮겼다
    let i = V.indexOf('function ' + name + '(');
    if (i < 0) i = V.indexOf('function* ' + name + '(');
    if (i < 0) return '';
    let d = 0, j = V.indexOf('{', i);
    for (let k = j; k < V.length; k++) { if (V[k] === '{') d++; else if (V[k] === '}') { d--; if (!d) return V.slice(i, k + 1); } }
    return '';
  };
  //   ★[T514 추신 · T523] `huntHunters` 는 이제 정본 몸통 `_huntHuntersSteps`(생성기)를 끝까지 도는 한 줄이다 — **둘 다** 제품 글자 그대로 뜬다(사본 0)
  //   ★[T562] 도달 기억이 **집마다 닿는 칸 집합**(존이 주입하면)으로 갈렸다 — 그 몸통 셋(켬 술어 · 집합 기억 · 조각 예산)도 제품 글자 그대로 뜬다.
  const t562Src = bodyV('_t562On') + '\n' + bodyV('_t427Set') + '\n' + bodyV('_t562SliceStop') + '\nconst _T562_VERIFY = false; const _t562Stat = { sets: 0, reuse: 0, q: 0, pend: 0, vq: 0, vdiff: 0, vdiffs: [] }; const TICK_SLICE_MS = 16; const TB = { slice: (o) => o }; const T719_REACH_PRE = process.env.T719_REACH_PRE === \'1\'; const _t719Stat = { checked: 0, cont: 0, pre: 0, adopt: 0, preDone: 0, idle: 0, nChecked: 0, nBegin: 0, nDone: 0, nRestart: 0, nAdopt: 0 };';   // ★[T719] 미리 닿는 칸 집합 손잡이(기본 끔) — `_t427Set` 몸이 묻는 두 이름   // ★[PM 10-11 · T687] _t562SliceStop 가 공용 예산(`TB.slice`)을 묻는다 — 하네스는 틱 밖이라 `tick-budget` 도 제 예산 그대로 돌려준다(같은 꼴의 대역)
  const onSrc = bodyV('_t427On'), homeSrc = bodyV('_t427HomeOf'), reachSrc = bodyV('_t427Reach'), siteSrc = bodyV('_t427Site'),
    huntSrc = bodyV('huntHunters') + (bodyV('_huntHuntersSteps') ? '\n' + bodyV('_huntHuntersSteps') : '') + (bodyV('_t715XY') ? '\n' + bodyV('_t715XY') : '');   // ★[T715] 열쇠 풀이 기억도 제품 글자
  ok(onSrc.length > 40 && homeSrc.length > 60 && reachSrc.length > 200 && siteSrc.length > 100 && huntSrc.length > 1500,
     '⑮ [전제] 제품에서 **그 글자** 다섯을 떴다(켬 술어 · 집 · 도달 기억 · 현장 고르기 · 사냥꾼 하루 옮기기)',
     `${onSrc.length} · ${homeSrc.length} · ${reachSrc.length} · ${siteSrc.length} · ${huntSrc.length}자`);
  const VC = codeOnly(V);
  //   ★[T451 2026-09-27 · PM 결정] 기본 **켬** — 되돌림 `=0` 만 끈다. 켬/끔 두 팔은 아래 판이 **나란히** 그대로 잰다(기본값과 무관 · `mk(on)`).
  const declM = V.match(/const T427_SITE_REACH = (process\.env\.T427_SITE_REACH !== '0');/);
  ok(!!declM && (VC.match(/T427_SITE_REACH/g) || []).length === 3 && !/T427_SITE_REACH/.test(codeOnly(Z)),
     '⑮-a 손잡이 `T427_SITE_REACH` 하나 · **기본 켬**[T451](env 가 `0` 일 때만 끔 · 선언 2 + 켬 술어 1 · 존은 안 읽는다)');
  {
    //   그 식 **글자 그대로**를 env 넷에 대 본다 — 없음·빈칸·`1` 은 켬 · `0` 만 끔(되돌림 한 글자)
    const envOf = new Function('process', 'return (' + (declM ? declM[1] : 'null') + ');');
    const r = [undefined, '', '1', '0'].map((e) => envOf({ env: e === undefined ? {} : { T427_SITE_REACH: e } }));
    ok(r[0] === true && r[1] === true && r[2] === true && r[3] === false,
       '⑮-a 되돌림은 `T427_SITE_REACH=0` 한 글자 — 없음·빈칸·`1` 은 켬 · `0` 만 끔(끔 = 아래 판의 끈 팔 = 종전 글자)', `없음 ${r[0]} · 빈칸 ${r[1]} · 1 ${r[2]} · 0 ${r[3]}`);
  }
  const EXPR = '_t427On() ? _t427Site(vil, npc, sites, h, day) : { x: sites[h % sites.length].x, y: sites[h % sites.length].y, day }';
  //   ★[T562 ④] 배정 식은 그대로이고, 답이 `null`(= 집합이 아직 — 결정 예산 넘음)이면 이 틱은 제자리다(다음 틱에 이어서).
  const nAssign = V.split('const _s = ' + EXPR + '; if (!_s) return true; npc._workSite = _s;').length - 1;
  ok(nAssign === 3, '⑮-b 배정 세 자리(벌목·채광·채집 · 어부 · 사냥꾼)가 **같은 한 식** — 끄면 종전 `sites[h % n]` 그대로', `${nAssign}/3`);
  //   어부가 드리울 자리(앵커 128px 안 물가)도 같은 술어 — 끄면 거르개가 `near` 그 배열 그대로라 고름 식이 종전 글자와 같다
  ok(V.includes("const _nr = (_t427On() && near.length) ? near.filter((q) => { if (_pend) return false; const r = _t427Reach(vil, npc, q.x, q.y, day, state.deps && state.deps.decBudgetOver); if (r === null) { _pend = true; return false; } return r; }) : near;")
     && V.includes("const pick = (!_pend && _nr.length) ? _nr[(h + ((now / 1000) | 0)) % _nr.length] : ws;"),
     '⑮-b 어부가 **드리울 자리**(앵커 128px 안 물가)도 같은 술어 · 끄면 `_nr` 은 `near` 그 배열(고름 식 = 종전 글자)');
  const rc = body('npcCanReach');
  ok(/if \(straightPathClear\(ax, ay, bx, by, 0\)\) return true;/.test(rc) && /isBlockedFn: isBlockedByWall, isWaterFn: isTerrainBlockedLocal, maxCells: Infinity, searchRadiusCells: _pfRadius\(true\)/.test(rc)
     && /\n  npcCanReach,/.test(Z) && /const _pfR = _pfRadius\(isVil\);/.test(body('computeNpcPath')),
     '⑮-c 도달 술어 = `computeNpcPath` 의 **그 술어·그 반경**(`_pfRadius` 한 자리) · 직선 먼저 · 칸 예산 없음(반경 상자가 끝) · deps 로 주입');
  // ── 판: 세로 강(셀 x = 110) — 건너편 후보는 못 닿는다 · 집은 서쪽(셀 100)
  const SZ = 32, RIV = 110;
  let asks = 0;
  const across = (ax, bx) => (Math.floor(ax / SZ) < RIV) !== (Math.floor(bx / SZ) < RIV);
  const reachTrue = (ax, ay, bx, by) => { asks++; return !across(ax, bx); };
  const mk = (on, pred, extra) => {
    const state = { deps: Object.assign(pred ? { npcCanReach: pred } : {}, extra || {}) };
    return new Function('state', 'SZ', 'T427_SITE_REACH', t562Src + '\n' + onSrc + '\n' + homeSrc + '\n' + reachSrc + '\n' + siteSrc +
      '\nreturn { _t427On, _t427Site, _t427Reach, _t427HomeOf, _t562SliceStop, _t562Stat };')(state, SZ, on);
  };
  const assign = (M) => new Function('_t427On', '_t427Site', 'vil', 'npc', 'sites', 'h', 'day', 'return (' + EXPR + ');').bind(null, M._t427On, M._t427Site);
  // 후보 8개 · 짝수 번은 강 건너(셀 115) · 홀수 번은 이쪽(셀 104) — 마을 250곳 × 주민 h 0..39
  const cand = (seed) => Array.from({ length: 8 }, (_, i) => ({ x: ((i % 2) ? 104 : 115) * SZ + 16 + ((seed * 7 + i * 3) % 5), y: (95 + i) * SZ + 16 }));
  const home = { npcHomeX: 100 * SZ + 16, npcHomeY: 100 * SZ + 16 };
  let same = 0, sameN = 0, moved = 0, bad = 0, badOff = 0, tot = 0;
  for (let v = 0; v < 250; v++) {
    const sites = cand(v), vil = { ccx: 100, ccy: 100 };
    const OFF = mk(false, reachTrue), ON = mk(true, reachTrue);
    const aOff = assign(OFF), aOn = assign(ON);
    for (let h = 0; h < 40; h++) {
      const npc = Object.assign({ pid: 'p' + h }, home);
      const o = aOff(vil, npc, sites, h, 7), n = aOn(vil, npc, sites, h, 7);
      tot++;
      if (across(home.npcHomeX, o.x)) badOff++; else { sameN++; if (o.x === n.x && o.y === n.y && o.day === n.day) same++; }
      if (across(home.npcHomeX, n.x)) bad++;
      if (o.x !== n.x || o.y !== n.y) moved++;
    }
  }
  ok(badOff > 1000, '⑮ [상황] 끈 팔이 강 건너 현장을 **넉넉히** 준다(0 이면 자명 통과)', `${badOff}/${tot}`);
  ok(bad === 0, '⑮-d ★★★켬 = **못 닿는 현장 0**(배정 순간 집 → 후보를 물어 닿는 후보만)', `${badOff} → ${bad}`);
  ok(same === sameN && sameN > 1000, '⑮-d ★★종전 자리가 닿으면 켬/끔 **비트 동일**(좌표·날)', `${same}/${sameN}`);
  ok(moved === badOff, '⑮-d 바뀐 배정 = 끈 팔이 못 닿는 곳을 준 그 자리뿐', `${moved} = ${badOff}`);
  // ⓔ 전부 못 닿으면 집(없으면 회관 중심)
  {
    const ON = mk(true, reachTrue), a = assign(ON);
    const far = Array.from({ length: 6 }, (_, i) => ({ x: 120 * SZ + 16, y: (90 + i) * SZ + 16 }));
    const r1 = a({ ccx: 100, ccy: 100 }, Object.assign({ pid: 'q' }, home), far, 3, 7);
    const r2 = a({ ccx: 101, ccy: 99 }, { pid: 'q2' }, far, 3, 7);
    ok(r1.x === home.npcHomeX && r1.y === home.npcHomeY && r1.day === 7 && r2.x === 101 * SZ + 16 && r2.y === 99 * SZ + 16,
       '⑮-e 후보가 **전부** 못 닿으면 현장은 **집**(집이 없으면 회관 중심) — 그 마을·직업은 보고 표', `(${r1.x},${r1.y}) · (${r2.x},${r2.y})`);
  }
  // ⓕ 되묻기 0 — 같은 날 같은 (집 셀 → 후보 셀)은 한 번만 · 날이 바뀌면 다시
  {
    const ON = mk(true, reachTrue), a = assign(ON), vil = { ccx: 100, ccy: 100 }, sites = cand(3);
    asks = 0; for (let k = 0; k < 50; k++) a(vil, Object.assign({ pid: 'r' + k }, home), sites, k, 9);
    const day9 = asks; for (let k = 0; k < 50; k++) a(vil, Object.assign({ pid: 'r' + k }, home), sites, k, 9);
    const again = asks - day9; for (let k = 0; k < 50; k++) a(vil, Object.assign({ pid: 'r' + k }, home), sites, k, 10);
    ok(day9 > 0 && day9 <= sites.length && again === 0 && asks - day9 > 0,
       '⑮-f ★되묻기 0 — 같은 날 같은 쌍은 **한 번**(마을이 기억) · 다음 날은 다시 묻는다(벽·집이 새로 설 수 있다)', `9일 ${day9}회(후보 ${sites.length}) · 되풀이 ${again} · 10일 ${asks - day9}회`);
  }
  // ⓖ 존 밖(술어 없음)이면 켜도 끈 것
  {
    const NOZ = mk(true, null), a = assign(NOZ), sites = cand(1);
    const r = a({ ccx: 100, ccy: 100 }, Object.assign({ pid: 's' }, home), sites, 2, 7);
    ok(NOZ._t427On() === false && r.x === sites[2].x && r.y === sites[2].y, '⑮-g 존 밖(3시드 자 · 헤드리스)엔 술어가 없다 ⇒ **켜도 끈 것과 같다**(종전 자리)');
  }
  // ⓗ 사냥꾼 하루 옮기기(`huntHunters`) — 같은 선호 순서로 닿는 첫 셀 · 전부 못 닿으면 집(장부 `_huntWk` 는 종전 셀)
  {
    const HB = (on, pred, t715) => {
      const M = mk(on, pred);
      const _cellOfPx = (p) => Math.floor(p / SZ);
      const _gameKey = (vil, cx, cy) => { const k = cx + ',' + cy; return vil._gameRich.has(k) ? k : null; };
      // ★[T1208-K1 2026-11-07] T1195 가 사냥꾼 하루 줄에 `_lifeEcon().T1195_HUNT_REAL`(오늘 몫 표식 넷)을 넣었다 — 이 판에 그 이름이 없어 ReferenceError(land1049 · main 초록).
      //   이름 = villages 의 그것 그대로(econ 모듈을 부른다 — 손잡이 값은 모듈이 읽는 env · 사본 0). 표식은 사냥꾼 자리 고르기(`_huntWk` · `_workSite`)를 안 건드린다.
      const _lifeEcon = () => require(path.join(ROOT, 'sim', 'economy-sim'));
      return new Function('_t427On', '_t427Reach', '_t427HomeOf', '_cellOfPx', '_gameKey', 'huntTakeAt', 'L_GAMEMAX', 'SZ', '_t562SliceStop', 'T697_DAY_GC', 'T715_HUNT_GC', '_lifeEcon',
        huntSrc + '\nreturn huntHunters;')(M._t427On, M._t427Reach, M._t427HomeOf, _cellOfPx, _gameKey, () => 0, 100, SZ, M._t562SliceStop, process.env.T697_DAY_GC === '1',
        t715 === undefined ? process.env.T715_HUNT_GC === '1' : t715, _lifeEcon);   // ★[T715] 사냥꾼 자리 고르기 알뜰 판(이 프로세스 env · ⑮-h2 는 끔·켬 둘을 직접 견준다)   // ★[T697] 사냥꾼 자리 고르기 손잡이(이 프로세스 env — 끔·켬 두 번 돌린다)
    };
    // 종전 규칙(대조군) — 제품 글자와 따로 적은 argmax(빈 풍부 셀 먼저 · 다른 사냥꾼 ±5 피함 · 없으면 아무 풍부 셀)
    const ref = (m, hs, hwSeq) => { const hw = [], out = [];
      for (let q = 0; q < hs.length; q++) { if (hwSeq && q > 0) { hw.length = 0; for (let u = 0; u < q; u++) if (hwSeq[u]) hw.push(hwSeq[u]); }
        let bF = null, rF = 15, bA = null, rA = 15;
        for (const [k2, rr] of m) { if (rr > rA) { rA = rr; bA = k2; }
          if (rr > rF) { const [cx2, cy2] = k2.split(',').map(Number); if (!hw.some((o) => Math.abs(o.cx - cx2) <= 5 && Math.abs(o.cy - cy2) <= 5)) { rF = rr; bF = k2; } } }
        const b = bF || bA; if (b) { const [bx, by] = b.split(',').map(Number); if (!hwSeq) hw.push({ cx: bx, cy: by }); out.push(b); } else out.push(null); }
      return out; };
    let offSame = 0, offN = 0, onBad = 0, onBadOff = 0, homeN = 0, homeWk = 0;
    for (let t = 0; t < 300; t++) {
      const m = new Map(); for (let i = 0; i < 14; i++) { const cx = 96 + ((t * 5 + i * 7) % 30), cy = 90 + ((t * 3 + i * 11) % 20); m.set(cx + ',' + cy, 16 + ((t * 13 + i * 17) % 84)); }
      const mkHs = () => Array.from({ length: 4 }, (_, i) => Object.assign({ pid: 'h' + i, simJob: 'hunter' }, home));
      const run = (on) => { const hs = mkHs(), players = new Map(hs.map((p) => [p.pid, p])), vil = { _gameRich: new Map(m), npcPids: hs.map((p) => p.pid), ccx: 100, ccy: 100 };
        HB(on, reachTrue)(vil, players, 7); return hs; };
      const off = run(false), on = run(true), r = ref(m, off), rOn = ref(m, on, on.map((p) => p._huntWk || null));   // 켠 팔의 "종전 고름"은 켠 팔 자신의 앞 사냥꾼 자리(hw)로 잰다
      off.forEach((p, i) => { offN++; if ((p._huntWk ? p._huntWk.cx + ',' + p._huntWk.cy : null) === r[i]) offSame++;
        if (p._workSite && across(home.npcHomeX, p._workSite.x)) onBadOff++; });
      on.forEach((p, i) => { if (p._workSite && across(home.npcHomeX, p._workSite.x)) onBad++;
        //   집으로 떨어진 사람 = 현장이 집 좌표이고 장부 셀은 강 건너(집 셀에 사냥 셀이 우연히 있는 경우와 가른다)
        if (p._workSite && p._workSite.x === home.npcHomeX && p._workSite.y === home.npcHomeY && p._huntWk && across(home.npcHomeX, p._huntWk.cx * SZ + SZ / 2)) {
          homeN++; if (p._huntWk.cx + ',' + p._huntWk.cy === rOn[i]) homeWk++; } });
    }
    //   전부 강 건너인 판(사냥 셀 14 개가 모두 셀 x ≥ 111) — 네 사람 모두 집이 현장 · 장부는 켠 팔 자신의 종전 고름
    {
      const m = new Map(); for (let i = 0; i < 14; i++) m.set((111 + (i * 5) % 12) + ',' + (90 + (i * 7) % 20), 20 + i * 5);
      const hs = Array.from({ length: 4 }, (_, i) => Object.assign({ pid: 'z' + i, simJob: 'hunter' }, home));
      const vil = { _gameRich: new Map(m), npcPids: hs.map((p) => p.pid), ccx: 100, ccy: 100 };
      HB(true, reachTrue)(vil, new Map(hs.map((p) => [p.pid, p])), 7);
      const rAll = ref(m, hs, hs.map((p) => p._huntWk || null));
      hs.forEach((p, i) => { if (p._workSite && p._workSite.x === home.npcHomeX && p._workSite.y === home.npcHomeY) { homeN++; if (p._huntWk && p._huntWk.cx + ',' + p._huntWk.cy === rAll[i]) homeWk++; } });
    }
    ok(offSame === offN && offN === 1200, '⑮-h 끈 팔 `huntHunters` = **종전 규칙 그대로**(대조군 argmax 와 사냥꾼 1,200명 전부 같은 셀)', `${offSame}/${offN}`);
    ok(onBadOff > 100 && onBad === 0, '⑮-h ★★사냥꾼 하루 옮기기도 **못 닿는 사냥터 0**(같은 선호 순서로 닿는 첫 셀)', `${onBadOff} → ${onBad}`);
    ok(homeN > 0 && homeWk === homeN, '⑮-h 전부 못 닿으면 현장은 집 · 사냥 장부(`_huntWk`)는 **종전 셀 그대로**(헤드리스 값 무변 · 값은 회부)', `집 ${homeN}명 · 장부 종전 ${homeWk}/${homeN}`);
  // ⓗ2 [T715] 사냥꾼 자리 고르기 알뜰 판(`T715_HUNT_GC`) — 끔 ↔ 켬 같은 장부 셀 · 같은 현장 · 같은 닿음 물음 차례(물음 순서까지 적어 견준다)
  {
    let same = 0, n = 0, qSame = 0, fall = 0;
    const worlds = [];
    for (let t = 0; t < 300; t++) { const m = new Map(); for (let i = 0; i < 18; i++) { const cx = 96 + ((t * 5 + i * 7) % 30), cy = 90 + ((t * 3 + i * 11) % 20); m.set(cx + ',' + cy, 16 + ((t * 13 + i * 17) % 84) - (i % 5 === 0 ? 0.5 : 0)); } worlds.push(m); }
    { const m = new Map(); for (let i = 0; i < 14; i++) m.set((111 + (i * 5) % 12) + ',' + (90 + (i * 7) % 20), 20 + (i % 4) * 5); worlds.push(m); }   // 전부 강 건너 · 같은 풍부도 동률 많음(안정 정렬을 문다)
    for (const m of worlds) {
      const run = (t715) => { const hs = Array.from({ length: 4 }, (_, i) => Object.assign({ pid: 'w' + i, simJob: 'hunter' }, home)), players = new Map(hs.map((p) => [p.pid, p]));
        const vil = { _gameRich: new Map(m), npcPids: hs.map((p) => p.pid), ccx: 100, ccy: 100 }, qs = [];
        const pred = (ax, ay, bx, by) => { qs.push(bx + ',' + by); return reachTrue(ax, ay, bx, by); };
        HB(true, pred, t715)(vil, players, 7); return { hs, qs }; };
      const A = run(false), B = run(true);
      A.hs.forEach((p, i) => { n++; const q = B.hs[i]; if (JSON.stringify([p._huntWk, p._workSite]) === JSON.stringify([q._huntWk, q._workSite])) same++; if (p._workSite && p._workSite.x === home.npcHomeX) fall++; });
      if (A.qs.join('|') === B.qs.join('|')) qSame++;
    }
    ok(fall > 0, '⑮-h2 [상황] 첫 후보가 안 닿아 뒤 목록(빈 셀 · 아무 셀)까지 간 사냥꾼이 있다(정렬 차례가 뜻을 갖는 판)', `집으로 떨어짐 ${fall}`);
    ok(same === n && qSame === worlds.length, '⑮-h2 ★★[T715] 끔 ↔ 켬 같은 장부 셀 · 같은 현장 · **닿음 물음 차례까지** 같다', `사냥꾼 ${same}/${n} · 물음 차례 ${qSame}/${worlds.length}`);
  }
  }
  // ⓙ [T562] 집마다 닿는 칸 집합(존이 `npcReachBegin/Step/Has` · `collGenAround` 를 주면) — 같은 답 · 도장이 같으면 날이 바뀌어도 다시 안 넓힌다 · 예산 넘으면 `null` 뒤 이어서
  {
    let begins = 0, steps = 0, gen = 0;
    const X = {
      npcReachBegin: (ax, ay) => { begins++; return { ax, ay, left: 3, done: false }; },   // 넓히기 세 번에 끝나는 가짜 상자
      npcReachStep: (S, stop) => { while (S.left > 0) { steps++; S.left--; if (stop && stop()) return S.left === 0 ? (S.done = true) : false; } S.done = true; return true; },
      npcReachHas: (S, bx, by) => !across(S.ax, bx),   // 같은 판(세로 강)의 답
      collGenAround: () => gen,
    };
    let sameS = 0, nS = 0;
    for (let v = 0; v < 60; v++) {
      const sites = cand(v), vil = { ccx: 100, ccy: 100 }, vil2 = { ccx: 100, ccy: 100 };
      const P = assign(mk(true, reachTrue)), S = assign(mk(true, reachTrue, X));
      for (let h = 0; h < 20; h++) { const npc = Object.assign({ pid: 'j' + h }, home); const a = P(vil, npc, sites, h, 7), b = S(vil2, npc, sites, h, 7); nS++; if (a.x === b.x && a.y === b.y && a.day === b.day) sameS++; }
    }
    ok(sameS === nS && nS === 1200, '⑮-j ★[T562] 집합 길 = 쌍 길 **같은 배정**(좌표·날 · 1,200명)', `${sameS}/${nS}`);
    const M1 = mk(true, reachTrue, X), a1 = assign(M1), vil = { ccx: 100, ccy: 100 }, sites = cand(5);
    begins = 0; for (let k = 0; k < 30; k++) a1(vil, Object.assign({ pid: 'k' + k }, home), sites, k, 9);
    const b9 = begins; for (let k = 0; k < 30; k++) a1(vil, Object.assign({ pid: 'k' + k }, home), sites, k, 10);
    const b10 = begins - b9; gen++; for (let k = 0; k < 30; k++) a1(vil, Object.assign({ pid: 'k' + k }, home), sites, k, 11);
    ok(b9 === 1 && b10 === 0 && begins - b9 === 1, '⑮-j ★[T562] 같은 집은 **한 번** 넓힌다 · 날이 바뀌어도 도장이 같으면 다시 안 넓힌다 · 도장이 바뀌면 한 번 더', `9일 ${b9} · 10일 ${b10} · 도장 뒤 ${begins - b9}`);
    const M2 = mk(true, reachTrue, Object.assign({}, X, { decBudgetOver: () => true })), a2 = assign(M2), vil3 = { ccx: 100, ccy: 100 };
    const r1 = a2(vil3, Object.assign({ pid: 'm' }, home), sites, 1, 9), r2 = a2(vil3, Object.assign({ pid: 'm' }, home), sites, 1, 9), r3 = a2(vil3, Object.assign({ pid: 'm' }, home), sites, 1, 9);
    const want = assign(mk(true, reachTrue))({ ccx: 100, ccy: 100 }, Object.assign({ pid: 'm' }, home), sites, 1, 9);
    ok(r1 === null && r2 === null && r3 && r3.x === want.x && r3.y === want.y, '⑮-j ★[T562 ④] 결정 예산이 넘으면 `null`(= 아직 · 제자리) — 넓히기를 이어서 끝낸 틱에 **같은 배정**', `${r1} · ${r2} · (${r3 && r3.x},${r3 && r3.y})`);
    // ★[T719 ③] 미리 넓히기(손잡이 `T719_REACH_PRE` · 기본 끔) — 도장이 바뀐 집을 틱 꼬리에서 미리 넓혀 두면 `_t427Set` 이 **그것을 물려받는다**(같은 시작 점 · 같은 도장)
    //   · 미리 넓힌 뒤 도장이 또 바뀌면 안 받는다(종전처럼 새로 넓힌다) · 끄면 꼬리 문은 0 을 돌려주고 아무것도 안 만진다. 제품 글자 그대로(`t719ReachPre` · `_t427Set`).
    {
      const preSrc = bodyV('_t719Cursor') + '\n' + bodyV('t719ReachPre') + '\n' + bodyV('_t719NewHomes') + '\n' + homeSrc + "\nconst _T719_JOBS = new Set(['lumberjack', 'miner', 'forager', 'fisher', 'hunter']); let _t719NpcIt = null, _t719Cur = null;";
      const mk7 = (on) => { const vilX = { ccx: 100, ccy: 100 }, st = { deps: X, villages: [vilX] };
        const src7 = t562Src.replace("const T719_REACH_PRE = process.env.T719_REACH_PRE === '1';", 'const T719_REACH_PRE = ' + on + ';') + '\nlet _t719Vi = 0, _t719It = null, _t719G = NaN, _t719S0 = -1, _t719Idle = false, _t719Pass = 0, _t719Work = 0;\n' + preSrc + '\nreturn { _t427Set, t719ReachPre, _t719Stat };';
        return Object.assign(new Function('state', 'SZ', src7)(st, SZ), { vilX }); };
      const o7 = { x: home.npcHomeX, y: home.npcHomeY };
      const M7 = mk7(true), v7 = M7.vilX;
      gen = 50; begins = 0;
      const s1 = M7._t427Set(v7, o7, null);
      gen = 51; M7.t719ReachPre(50); M7.t719ReachPre(50);
      const b1 = begins, s2 = M7._t427Set(v7, o7, null), b2 = begins - b1, ad1 = M7._t719Stat.adopt;
      gen = 52; M7.t719ReachPre(50); gen = 53;
      const b3 = begins, s3 = M7._t427Set(v7, o7, null);
      ok(preSrc.length > 400 && s1 && s1.done && b1 === 2 && s2 && s2.done && s2 !== s1 && b2 === 0 && ad1 === 1 && s3 && s3.done && begins - b3 === 1 && M7._t719Stat.adopt === 1 && s3.ax === o7.x && s3.ay === o7.y,
         '⑮-k ★[T719 ③] 미리 넓히기 — 도장 바뀐 집을 꼬리에서 넓혀 두면 `_t427Set` 이 **물려받는다**(새 넓히기 0) · 그 뒤 도장이 또 바뀌면 안 받고 새로 넓힌다',
         `처음 ${b1 - 1} · 꼬리 ${b1 - 1} · 물려받은 뒤 새로 ${b2} · 물려받음 ${M7._t719Stat.adopt} · 도장 또 바뀐 뒤 새로 ${begins - b3}`);
      const M8 = mk7(false); gen = 60; begins = 0; M8._t427Set(M8.vilX, o7, null); gen = 61;
      const r8 = M8.t719ReachPre(50), b8 = begins;
      ok(r8 === 0 && b8 === 1 && M8._t719Stat.checked === 0 && !M8.vilX._t427R.values().next().value.pre,
         '⑮-k ★[T719 ③] 끄면(`=0`) 꼬리 문은 0 — 미리 넓히기 0 · 집 기억에 손 안 댄다(종전 글자 그대로)', `돌려줌 ${r8} · 넓히기 ${b8}`);
      {   // 쉼 — 세상 세대(`collGenAll`)가 그대로고 한 바퀴 할 일이 없었으면 도장을 안 묻는다 · 세대가 오르면 다시 돈다
        const vilI = { ccx: 100, ccy: 100 }; let asksG = 0; const XI = Object.assign({}, X, { collGenAround: (...a) => { asksG++; return X.collGenAround(...a); }, collGenAll: () => gen });
        const src9 = t562Src.replace("const T719_REACH_PRE = process.env.T719_REACH_PRE === '1';", 'const T719_REACH_PRE = true;') + '\nlet _t719Vi = 0, _t719It = null, _t719G = NaN, _t719S0 = -1, _t719Idle = false, _t719Pass = 0, _t719Work = 0;\n' + preSrc + '\nreturn { _t427Set, t719ReachPre, _t719Stat };';
        const M9 = new Function('state', 'SZ', src9)({ deps: XI, villages: [vilI, { ccx: 0, ccy: 0 }] }, SZ);
        gen = 70; M9._t427Set(vilI, o7, null); gen = 71;
        for (let k = 0; k < 6; k++) M9.t719ReachPre(50);
        const a0 = asksG, idle0 = M9._t719Stat.idle; for (let k = 0; k < 20; k++) M9.t719ReachPre(50);
        const quiet = asksG - a0, idle1 = M9._t719Stat.idle - idle0; gen = 72; const r9 = M9.t719ReachPre(50);
        const pd = M9._t719Stat.preDone;
        ok(pd === 2 && quiet === 0 && idle1 === 20 && r9 > 0 && M9._t719Stat.pre === 2,
           '⑮-k ★[T719 ③] 쉼 — 할 일 없는 한 바퀴 뒤 세상 세대가 그대로면 도장 0번(틱마다 0) · 세대가 오르면 다시 돌아 미리 넓힌다',
           `쉰 틱 ${idle1}/20 · 그동안 도장 ${quiet} · 세대 뒤 ${r9}`);
      }
      {   // ⓒ 처음 묻는 집 — 일터 고르는 직업 주민의 집을 꼬리에서 미리 넓혀 두면 첫 물음이 그것을 쓴다 · 같은 칸 다른 좌표의 주민이 먼저 물으면 안 쓴다
        const vilN = { ccx: 100, ccy: 100 }, fish = Object.assign({ pid: 'f1', simVillageId: 7, simJob: 'fisher' }, home), farm = { pid: 'g1', simVillageId: 7, simJob: 'farmer', npcHomeX: 90 * SZ + 16, npcHomeY: 90 * SZ + 16 };
        const vilQ = { ccx: 100, ccy: 100 }, fishQ = Object.assign({ pid: 'f2', simVillageId: 8, simJob: 'hunter' }, home);
        const XN = Object.assign({}, X, { npcs: new Set(['f1', 'g1', 'f2']), players: new Map([['f1', fish], ['g1', farm], ['f2', fishQ]]) });   // 존 꼴 — `npcs` 는 pid 모음 · 몸은 `players`
        const srcN = t562Src.replace("const T719_REACH_PRE = process.env.T719_REACH_PRE === '1';", 'const T719_REACH_PRE = true;') + '\nlet _t719Vi = 0, _t719It = null, _t719G = NaN, _t719S0 = -1, _t719Idle = false, _t719Pass = 0, _t719Work = 0;\n' + preSrc + '\nreturn { _t427Set, t719ReachPre, _t719Stat };';
        const MN = new Function('state', 'SZ', srcN)({ deps: XN, villages: [vilN, vilQ], byDbId: new Map([[7, vilN], [8, vilQ]]) }, SZ);
        gen = 80; begins = 0; MN.t719ReachPre(50);
        const bPre = begins, sN = MN._t427Set(vilN, { x: fish.npcHomeX, y: fish.npcHomeY }, null), bAfter = begins - bPre;
        const sQ = MN._t427Set(vilQ, { x: fishQ.npcHomeX + 3, y: fishQ.npcHomeY }, null);   // 같은 칸 · 다른 좌표 — 곁 것을 안 쓴다
        ok(bPre === 2 && sN && sN.done && bAfter === 0 && MN._t719Stat.nAdopt === 1 && sQ && sQ.done && sQ.ax === fishQ.npcHomeX + 3 && begins - bPre === 1 && !vilN._t719N.size && !vilQ._t719N.size,
           '⑮-k ★[T719 ③ⓒ] 처음 묻는 집 — 일터 고르는 직업(어부 · 사냥꾼 …) 집만 꼬리에서 미리(농부 0) · 첫 물음이 **물려받는다** · 같은 칸 다른 좌표가 먼저 물으면 안 받고 새로',
           `미리 ${bPre} · 물려받은 뒤 새로 ${bAfter} · 물려받음 ${MN._t719Stat.nAdopt} · 다른 좌표 새로 ${begins - bPre - bAfter}`);
      }
      ok(/const T719_REACH_PRE = process\.env\.T719_REACH_PRE !== '0';/.test(V) && /const T719_REACH_PRE_Z = process\.env\.T719_REACH_PRE !== '0';/.test(Z)
         && /if \(T719_REACH_PRE_Z\) \{[^\n]*SimVillages\.t719ReachPre\(/.test(Z),
         '⑮-k 손잡이 `T719_REACH_PRE` — **기본 켬**(`=0` 만 끔) · 존은 틱 꼬리(쓰러짐 뒤 · 10 ms 안이면 남은 몫 ≤2 ms)에서만 부른다');
    }
  }
  // ★[T734 ③] 넓히기 길들임(`T734_ASTAR_SLICE` · 기본 끔) — 켜면 첫 넓히기 전에 세계를 안 묻는 작은 상자를 여덟 번 끝까지 돌린다(술어 부름 0) ·
  //   넓히기 상자는 같은 짓는 문 · 같은 칸 · 넓힌 집합 같음(제품 글자 그대로 — `npcReachBegin` · `npcReachStep` · `_t734ReachS` · `_t734WarmReach`)
  {
    const src = ['npcReachBegin', 'npcReachStep', '_t734ReachS', '_t734WarmReach'].map(body).join('\n');
    const run = (on) => { let calls = 0;
      const M = new Function('T734_ASTAR_SLICE', 'BUILDING_SIZE', '_pfRadius', 'isBlockedByWall', 'isTerrainBlockedLocal',
        'var _t734Warm = false; const _NR4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];\n' + src + '\nreturn { npcReachBegin, npcReachStep };')(on, 32, () => 20,
        (a, b, c, d) => { calls++; return ((a * 7 + b * 13 + c * 3) >> 5) % 7 === 0; }, (x, y) => { calls++; return ((x * 3 + y * 5) >> 5) % 9 === 0; });
      const S = M.npcReachBegin(5000, 6000), c0 = calls; while (!M.npcReachStep(S, null)) {}
      return { c0, calls, keys: Object.keys(S).join(','), seen: Buffer.from(S.seen).toString('base64').length + ':' + require('crypto').createHash('sha1').update(S.seen).digest('hex').slice(0, 12), n: S.n }; };
    const off = run(false), on = run(true);
    ok(src.length > 900 && on.c0 === 0 && off.c0 === 0 && on.calls === off.calls && on.keys === off.keys && on.seen === off.seen && on.n === off.n,
       '⑮-l ★[T734 ③] 넓히기 길들임 — 켬 = 끔(술어 부름 · 상자 칸 · 넓힌 집합) · 길들임은 술어 0',
       `술어 ${off.calls} · ${on.calls} · 길들임 중 ${on.c0} · 집합 ${on.seen}`);
    ok(/const T734_ASTAR_SLICE = process\.env\.T734_ASTAR_SLICE !== '0';/.test(Z), '⑮-l 손잡이 `T734_ASTAR_SLICE` — 기본 켬(`=0` 만 끔 · PM 10-14)');
  }
  // ★[T750 ①] 어부 던짐 지형 자리 미리 세기(`T750_CAST_SLICE` · 기본 끔) — 꼬리가 T677 기억(`_t677Spot` 그 함수)에 미리 넣고, 던질 때 같은 객체를 꺼낸다(제품 글자 그대로)
  {
    const src = bodyV('_t677Spot') + '\n' + bodyV('t750CastPre');
    const run = (on) => {
      let calls = 0; const zt = { rivers: [] };
      const F = { spotAt: (T, z, x, y) => { calls++; return { water: ((x * 7 + y * 3) >> 5) % 3 === 0, u: (x + y) % 17, kind: 'river' }; } };
      const vil = { _jobSites: { fisher: Array.from({ length: 30 }, (_, i) => ({ x: 3200 + (i % 6) * 32 + 16, y: 3200 + ((i / 6) | 0) * 32 + 16 })) } };
      const fisher = { simJob: 'fisher', simVillageId: 3, _workSite: { x: 3264 + 16, y: 3264 + 16 }, _fishSpotX: null }, farmer = { simJob: 'farmer', simVillageId: 3, _workSite: { x: 100, y: 100 } };
      const state = { zoneId: 'z', deps: { npcs: new Set(['a', 'b']), players: new Map([['a', fisher], ['b', farmer]]) }, byDbId: new Map([[3, vil]]) };
      const M = new Function('state', 'SZ', 'T750_CAST_SLICE', 'T677_LIFE_SCAN', '_fishingMod', '_terrainMod',
        'const _t677SpotM = new Map(); let _t677SpotT = null, _t677SpotZ = null; const _t750Stat = { checked: 0, cells: 0, filled: 0, had: 0 }; let _t750It = null;\n' + src + '\nreturn { _t677Spot, t750CastPre, _t750Stat };')(state, 32, on, true, () => F, () => ({ ZONE_TERRAIN: { z: zt } }));
      const r = M.t750CastPre(50), c0 = calls;
      const cells = [fisher._workSite, ...vil._jobSites.fisher.filter((q) => Math.abs(q.x - fisher._workSite.x) <= 128 && Math.abs(q.y - fisher._workSite.y) <= 128).slice(0, 12)];
      const got = cells.map((q) => M._t677Spot(F, Math.floor(q.x / 32), Math.floor(q.y / 32)));
      const fresh = cells.map((q) => F.spotAt(null, 'z', Math.floor(q.x / 32) * 32 + 16, Math.floor(q.y / 32) * 32 + 16));
      return { r, c0, castCalls: calls - c0 - cells.length, same: JSON.stringify(got) === JSON.stringify(fresh), n: cells.length, st: M._t750Stat };
    };
    const off = run(false), on = run(true);
    ok(on.r > 0 && on.castCalls === 0 && on.same && off.r === 0 && off.c0 === 0 && off.castCalls > 0 && off.same && on.st.checked === 1,
       '⑮-m ★[T750 ①] 던질 칸 지형 자리 미리 세기 — 켜면 던질 때 `spotAt` 0번(기억에서 같은 값) · 끄면 꼬리 0 · 농부는 안 센다',
       `칸 ${on.n} · 미리 ${on.r} · 켬 던짐 때 ${on.castCalls} · 끔 던짐 때 ${off.castCalls} · 같은 값 ${on.same && off.same}`);
    ok(/const T750_CAST_SLICE = process\.env\.T750_CAST_SLICE !== '0';/.test(V) && /const T750_CAST_SLICE_Z = process\.env\.T750_CAST_SLICE !== '0';/.test(Z) && /if \(T750_CAST_SLICE_Z\) \{[^\n]*SimVillages\.t750CastPre\(/.test(Z),
       '⑮-m 손잡이 `T750_CAST_SLICE` — 기본 켬(`=0` 만 끔 · PM 10-15) · 존은 틱 꼬리(10 ms 안이면 남은 몫 ≤2 ms)에서만 부른다');
  }
  // ⓘ 미끼 — 술어가 늘 "닿는다"(= 안 본다)면 못 닿는 현장이 다시 배정된다
  {
    const liar = (ax, ay, bx, by) => true;
    let badL = 0;
    for (let v = 0; v < 50; v++) { const ON = mk(true, liar), a = assign(ON), sites = cand(v);
      for (let h = 0; h < 40; h++) { const n = a({ ccx: 100, ccy: 100 }, Object.assign({ pid: 'b' + h }, home), sites, h, 7); if (across(home.npcHomeX, n.x)) badL++; } }
    ok(badL > 0, '★⑮ 자명 통과 금지 — 술어가 늘 "닿는다"면(= 안 본다) 못 닿는 현장이 **다시 배정된다**(⑮-d 가 빨개진다)', `${badL}/2000`);
  }
  console.log('    접점: T427_SITE_REACH · _t427On · _t427Site · _t427Reach · _t427HomeOf · huntHunters · npcCanReach · _pfRadius · _workSite');
}

// =============================================================================
// ⑯ T427 ② — **시계 손잡이**: 벽시계 원점을 기동에 묶는다(계측·하네스 전용 · 기본 끔) [T427 ②]
// =============================================================================
// ★왜 [T427 · T399 §3-4] 게임 시계는 전부 벽시계에서 난다 — 기동이 11초인 존과 50초인 존은 같은 벽시각에 **다른 게임 시각**으로
//   첫 틱을 돈다(T406 켬/끔 아침 세계가 갈렸다 · 술어는 같았다). `ZONE_CLOCK_ANCHOR=boot` 면 기동 동안 시계가 멎고,
//   파일 평가가 끝난 순간 첫 줄의 벽시각에서 이어 흐른다.
//   거는 것: ⓐ 손잡이 글자 · 파일 **맨 위**(어느 require 보다 앞) · 준비 줄은 **맨 끝** ⓑ 끄면 `Date.now` 는 그 함수 그대로
//     ⓒ 켜면 기동 동안 멎고 · 준비 뒤엔 실시간 빠르기로 흐른다 ⓓ ★기동 길이가 다른 두 존이 같은 게임 시각에 첫 틱
//     ⓔ 미끼 — 끄면 ⓓ 가 **갈린다**(기동 차만큼).
console.log('\n⑯ T427 ② — 시계 손잡이(벽시계 원점을 기동에 묶는다 · 계측 전용) [T427]');
{
  const { execFileSync } = require('child_process');
  const i0 = Z.indexOf("const ZONE_CLOCK_ANCHOR = process.env.ZONE_CLOCK_ANCHOR || '';"), i1 = Z.indexOf('})();', i0);
  const blk = (i0 > 0 && i1 > i0) ? Z.slice(i0, i1 + 5) : '';
  const firstReq = Z.search(/require\(/);
  const lastCode = codeOnly(Z).trimEnd().split('\n').pop();
  ok(blk.length > 200 && i0 < firstReq, '⑯-a 손잡이 블록은 파일 **맨 위**(어느 `require` 보다 앞 — 모듈 평가 중 시각도 같은 원점)', `블록 ${blk.length}자 @${i0} < require @${firstReq}`);
  ok(/if \(_clockReady\) console\.log\(/.test(lastCode), '⑯-a 준비 줄은 파일 **맨 끝**(평가가 끝난 순간 = 기동 끝 · 타이머 콜백보다 먼저)', lastCode.slice(0, 40));
  const probe = (env, bootMs) => {
    const code = `const _orig = Date.now;\n${blk}\n` +
      `const w0 = _orig(); const g0 = Date.now(); while (_orig() - w0 < ${bootMs}) {} const gBoot = Date.now();\n` +
      `const frozen = _clockReady ? _clockReady() : null; const r0 = _orig(), s0 = Date.now(); while (_orig() - r0 < 200) {} const r1 = _orig(), s1 = Date.now();\n` +
      `process.stdout.write(JSON.stringify({ same: Date.now === _orig, g0, gBoot, frozen, flow: s1 - s0, real: r1 - r0, start: w0, atReady: s0 }));`;
    return JSON.parse(execFileSync(process.execPath, ['-e', code], { env: Object.assign({}, process.env, { ZONE_CLOCK_ANCHOR: env }) }).toString());
  };
  const off = probe('', 50), on = probe('boot', 300);
  ok(off.same === true && off.frozen === null && off.gBoot - off.g0 >= 50, '⑯-b 끄면 `Date.now` 는 **그 함수 그대로**(비트 동일 · 준비 줄 무동작)', `같은 함수 ${off.same} · 기동 동안 ${off.gBoot - off.g0}ms 흐름`);
  ok(on.same === false && on.gBoot === on.g0 && on.frozen >= 300 && Math.abs(on.flow - on.real) <= 5 && on.atReady - on.start <= 5,
     '⑯-c 켜면 기동 동안 **멎고**(300ms 동안 0ms) · 준비 뒤엔 **첫 줄의 벽시각**에서 실시간 빠르기로 흐른다',
     `기동 중 ${on.gBoot - on.g0}ms · 멎은 길이 ${on.frozen}ms · 준비 뒤 ${on.flow}ms/실 ${on.real}ms · 준비 순간 원점차 ${on.atReady - on.start}ms`);
  // ⓓ 두 존 — 같은 벽시각에 뜨고 기동은 100ms ↔ 700ms · 준비 뒤 같은 게임 시각에서 시작하는가(첫 줄 벽시각 차만 남는다)
  const two = (env) => { const a = probe(env, 100), b = probe(env, 700); return { a, b, dStart: b.start - a.start, dReady: b.atReady - a.atReady }; };
  const T = two('boot'), U = two('');
  ok(Math.abs(T.dReady - T.dStart) <= 10, '⑯-d ★★기동 길이가 달라도(100 ↔ 700ms) 준비 순간의 게임 시각 차 = **뜬 시각 차뿐**(기동 차 0)',
     `켬: 뜬 시각 차 ${T.dStart}ms · 준비 게임 시각 차 ${T.dReady}ms`);
  ok(U.dReady - U.dStart >= 500, '★⑯ 자명 통과 금지 — 끄면 준비 순간 게임 시각이 **기동 차만큼 갈린다**(⑯-d 가 빨개진다)', `끔: 뜬 시각 차 ${U.dStart}ms · 준비 게임 시각 차 ${U.dReady}ms`);
  console.log('    접점: ZONE_CLOCK_ANCHOR · _clockReady · Date.now · gameDayOf · lastGameDay · _e2eClock · worldPhase');
}

// =============================================================================
// ⑰ T444 ② — 되짚기(`_t394OpenTarget`)에 **캐시할 자리가 있나** [T444]
// =============================================================================
// ★T433 이 T394 를 켜면 +0.45ms 라 했고, T444 ① 이 해부했다: 되짚기 자체는 틱당 0.015ms(0.74µs × 20회)다.
//   카드는 "같은 몸 · 같은 목표 **셀**이면 답이 같다 — T421 문법으로 같을 때 안 되짚는다" 를 후보로 줬다.
//   ⇒ 이 절이 그 전제를 **글자로 잰다**: ⓐ 입력이 **글자 그대로** 같으면 답이 같다(결정적 — 캐시가 옳을 **수** 있다) ·
//     ⓑ 그런데 **같은 셀 · 같은 닻**이라도 목표 **점**이 다르면 답이 다르다(셀 열쇠 캐시는 **틀린 답**을 낸다) ·
//     ⓒ 실서버 실측(T444 ①)에서 글자 그대로 같은 입력의 되풀이는 **0회** ⇒ 옳은 캐시(점 열쇠)는 적중 0 이다.
//   ⇒ **손잡이를 안 만들었다**(`T444_OPEN_CACHE` 0줄 · 새 수 0) — 이 절이 그 까닭의 자다.
console.log('\n⑰ T444 ② — 되짚기에 캐시할 자리가 있나(없다) [T444]');
{
  const OT = body('_t394OpenTarget');
  ok(OT.length > 200, '⑰ [전제] 제품의 되짚기 글자를 떴다', `${OT.length}자`);
  // 지형: 물 띠(셀 x 100~104) — 닻은 뭍
  const blocked = (x, y) => { const cx = Math.floor(x / 32); return cx >= 100 && cx <= 104; };
  const fn = new Function('BUILDING_SIZE', 'isTerrainBlockedLocal', OT + '\nreturn _t394OpenTarget;')(32, blocked);
  const run = (tx, ty, ax, ay) => { const n = { targetX: tx, targetY: ty }; const r = fn(n, ax, ay); return [r, n.targetX, n.targetY]; };
  // ⓐ 같은 입력 → 같은 답(1만 번)
  let same = 0; for (let i = 0; i < 10000; i++) { const tx = 3200 + (i % 160) + 0.37, ty = 5000 + (i % 7) * 11.1;
    if (JSON.stringify(run(tx, ty, 3000, 5000)) === JSON.stringify(run(tx, ty, 3000, 5000))) same++; }
  ok(same === 10000, '⑰-a 입력이 **글자 그대로** 같으면 답이 같다(결정적 · 주사위 0)', `${same}/10000`);
  // ⓑ 같은 막힌 셀 · 같은 닻 · 셀 안 다른 점 → 다른 답
  let cellPairs = 0, differ = 0;
  for (let i = 0; i < 2000; i++) {
    const cx = 100 + (i % 5), cy = 150 + (i % 13);
    const p1 = run(cx * 32 + 3.5, cy * 32 + 7.25, 3000, 5000), p2 = run(cx * 32 + 27.75, cy * 32 + 21.5, 3000, 5000);
    if (p1[0] && p2[0]) { cellPairs++; if (p1[1] !== p2[1] || p1[2] !== p2[2]) differ++; }
  }
  ok(cellPairs > 1000 && differ === cellPairs, '⑰-b ★같은 막힌 셀 · 같은 닻이라도 목표 **점**이 다르면 옮긴 점이 **다르다** — 셀 열쇠 캐시는 틀린 답을 낸다',
     `셀 짝 ${cellPairs} · 다른 답 ${differ}`);
  // ⓒ 열린 셀은 어디든 "안 옮김" — 셀 열쇠로 옳은 몫은 **술어 한 번**(이미 셀 메모 · T356 비트)뿐이다
  let openSame = 0; for (let i = 0; i < 2000; i++) { const r = run(2000 + (i % 30) * 32 + 5, 5000, 3000, 5000); if (r[0] === false) openSame++; }
  ok(openSame === 2000, '⑰-c 열린 목표는 어디든 **안 옮긴다** — 셀로 캐시할 수 있는 것은 술어 한 번뿐(지형 메모가 이미 그 일을 한다)', `${openSame}/2000`);
  ok(!/T444_OPEN_CACHE/.test(codeOnly(Z)), '⑰ 손잡이 `T444_OPEN_CACHE` 는 **만들지 않았다**(옳은 캐시는 실측 적중 0 · 셀 캐시는 틀린다 — 보고 §2)');
  console.log('    접점: _t394OpenTarget · isTerrainBlockedLocal · T394_WORK_TERRAIN');
}

// ═══ ⑱ T474 — 캐러밴 시계를 **몸 걸음에서 유도**하는 팔(손잡이 하나 · **기본 끔** · 표만) ═══════════════════════════
//   T468(고증): econ `NPC_SPEED` 500 은 econ 단위(셀×2.5)/일 = **200m/일** — 몸(2m/s × 게임일 1,440s = 2.88km/일)의 1/14.4.
//   T474 ③: `T474_CARAVAN_WALK=1` 이면 캐러밴 하루 걸음 = 몸 px/s × 게임일 초 × 셀당 econ ÷ 칸 px(**새 수 0** · 7,200).
//   이 절이 거는 것:
//     ⓐ 손잡이 하나 · `1` 만 켬 · 읽는 자리는 econ 하나(존·소문·장부·계측기는 안 읽는다)
//     ⓑ 끔 = 종전 글자 `max(1, round(d / 500))` 와 **같은 답**(옛 꼴을 이 파일에 복원해 표본 전수로 견준다)
//     ⓒ 유도 = 정본 셋(move-model 표 `baseSpeed` · WORLD 하루 · WORLD 칸)과 거울 하나(셀×2.5)의 곱 = 7,200
//     ⓓ 계약 — 몸: 존 `MOVE_SPEED` 글자 = move-model 표 `baseSpeed`(존이 그 표를 `baseSpeed: MOVE_SPEED` 로 만든다)
//     ⓔ 계약 — 좌표 규약: 호스트 자리(존 PX_PER_ECON · 시딩 두 곳 · 거리행렬 두 곳 · t17 · 랩 · war-core)가 econ 거울과 **같은 수**
//     ⓕ 켬(자식 프로세스): 시계 = 유도값 · 날 = `max(1, round(d / 7200))`
//     ⓖ [T496] 소문 = 몸(T489 기본 켬) — 끔(이 프로세스)에선 소문 ≠ 캐러밴(캐러밴만 옛 500) · 켬 자식에선 소문 = 캐러밴(둘 다 몸 · 켜기 조건 ① 이 풀렸다)
//     ⓗ 번들(랩): process 가 없는 곳에선 env 를 줘도 **끔**(구조적) · 유도 함수는 소리 내 던진다(move-model 표가 번들에 없다 — WORLD 는 T471 이 실었다)
//     ⓘ 미끼 — 셀당 econ 을 빠뜨린 유도(2,880)는 ⓕ 대조에서 갈린다 · 500 ↔ 7,200 도 표본에서 갈린다(ⓑ 가 빈 대조가 아니다)
console.log('\n⑱ T474 — 캐러밴 시계 = 몸 걸음에서 유도(손잡이 `T474_CARAVAN_WALK` · 기본 끔 · 표만) [T474]');
{
  const { execFileSync } = require('child_process');
  const _cl = console.log; console.log = () => {};
  const V2 = require(path.join(ROOT, 'sim', 'economy-sim-v2'));
  const Rumor = require(path.join(ROOT, 'server', 'rumor'));
  console.log = _cl;
  const MM = require(path.join(ROOT, 'public', 'move-model'));
  const { WORLD } = require(path.join(ROOT, 'server', 'zone-config'));
  const E = fs.readFileSync(path.join(ROOT, 'sim', 'economy-sim-v2.js'), 'utf8');
  const EC = codeOnly(E);
  const declM = E.match(/const T474_CARAVAN_WALK = (\(typeof process !== 'undefined' && process\.env && process\.env\.T474_CARAVAN_WALK !== '0'\));/);   // ★[PM land1045] 켬 기본(재민 11-04)
  //   ★[T489] 시계 한 줄이 셋째 갈래(짐 진 몸)를 품으며 세 줄이 됐다 — 끝은 `: NPC_SPEED;`(끔 갈래) 글자로 자른다.
  const i0 = E.indexOf('const T474_CARAVAN_WALK = '), i1 = E.indexOf('const CARAVAN_DAY_SPEED = T474_CARAVAN_WALK');
  const i2 = i1 > 0 ? E.indexOf(': NPC_SPEED;', i1) : -1;
  const knobBlk = (i0 > 0 && i1 > i0 && i2 > i1) ? E.slice(i0, i2 + ': NPC_SPEED;'.length) : '';
  ok(!!declM && knobBlk.length > 400 && /return Math\.max\(1, Math\.round\(dist \/ CARAVAN_DAY_SPEED\)\);/.test(E),
     '⑱ [전제] econ 에서 **그 글자**를 떴다(손잡이 선언 · 거울 · 유도 함수 · 시계 한 줄 · 날 수 함수)', `${knobBlk.length}자`);
  // ⓐ 손잡이 하나
  const readers = ['server/villages.js', 'server/zone.js', 'server/rumor.js', 'server/events.js', 'server/bandits.js', 'sim/economy-sim.js', 'sim/war-core.js', 'scripts/t17-metrics.js']
    .filter((f) => /T474_CARAVAN_WALK/.test(codeOnly(fs.readFileSync(path.join(ROOT, f), 'utf8'))));
  ok((EC.match(/T474_CARAVAN_WALK/g) || []).length === 3 && readers.length === 0,
     '⑱-a 손잡이 `T474_CARAVAN_WALK` 하나 · 읽는 자리 econ 하나(선언 2 + 시계 1 · 존·소문·장부·도적·전쟁·계측기는 안 읽는다)', readers.join(',') || '');
  {
    const envOf = new Function('process', 'return ' + (declM ? declM[1] : 'null') + ';');
    const r = [undefined, '', '0', '1', 'true', 'on'].map((e) => envOf({ env: e === undefined ? {} : { T474_CARAVAN_WALK: e } }));
    ok(JSON.stringify(r) === JSON.stringify([true, true, false, true, true, true]),
       '⑱-a ★[PM land1045 · 재민 11-04 켬 기본] 끄는 것은 **`0` 한 글자**뿐 — 없음·빈칸·`1`·`true`·`on` 은 켬', r.join(' · '));
  }
  // ⓑ 끔 = 종전 글자(옛 꼴 복원)
  const OLD = (dist) => Math.max(1, Math.round(dist / 500));
  const sample = [0, 1, 249.999, 250, 250.0001, 499.5, 500, 749.9999, 750, 750.0001, 1249.5, 1250, 3599.99, 3600, 7199.99, 7200, 10799.99, 10800, 12220, 30000];
  for (let i = 0; i < 20000; i++) sample.push(rnd() * 13000);
  //   ★[PM land1045] 켬 기본 — 끔 판은 자식(`T474_CARAVAN_WALK=0`)이 잰다(아래 offKid) · 이 프로세스는 켬이다.
  const offCode = `console.log = () => {};\nconst V2 = require(${JSON.stringify(path.join(ROOT, 'sim', 'economy-sim-v2'))});\n` +
    `const S = JSON.parse(require('fs').readFileSync(0, 'utf8')); let same = 0; for (const d of S) if (V2.travelDaysForDistance(d) === Math.max(1, Math.round(d / 500))) same++;\n` +
    `process.stdout.write(JSON.stringify({ c: V2.CARAVAN_DAY_SPEED, npc: V2.NPC_SPEED, same, n: S.length }));`;
  const offKid = JSON.parse(execFileSync(process.execPath, ['-e', offCode], { input: JSON.stringify(sample), env: Object.assign({}, process.env, { T474_CARAVAN_WALK: '0' }) }).toString());
  const offSame = offKid.same;
  ok(offKid.c === offKid.npc && offKid.npc === 500 && offSame === sample.length,
     '⑱-b 끔(`T474_CARAVAN_WALK=0` 자식) = 종전 `max(1, round(d / 500))` 와 **같은 답**(표본 전수) · 시계 = `NPC_SPEED` 그 수',
     `${offSame}/${sample.length} · 시계 ${offKid.c}`);
  // ⓒ 유도
  const want = MM.DEFAULTS.baseSpeed * (WORLD.dayLengthMs / 1000) * V2.ECON_PER_CELL / WORLD.tileSize;
  const w = V2.caravanWalkPerDay();
  ok(w === want && w === 7200 && MM.DEFAULTS.baseSpeed / WORLD.tileSize * (WORLD.dayLengthMs / 1000) === 2880,
     '⑱-c 유도 = move-model 표 `baseSpeed` × 게임일 초 × 셀당 econ ÷ 칸 px = **7,200** econ/일(몸 2,880칸/일 = 2.88km/일 · 끔의 ×14.4)',
     `${MM.DEFAULTS.baseSpeed}px/s × ${WORLD.dayLengthMs / 1000}s × ${V2.ECON_PER_CELL} ÷ ${WORLD.tileSize}px = ${w} · ×${(w / V2.NPC_SPEED).toFixed(1)}`);
  // ⓓ 계약 — 몸
  const zm = Z.match(/^const MOVE_SPEED = (\d+(?:\.\d+)?);/m);
  ok(!!zm && +zm[1] === MM.DEFAULTS.baseSpeed && /model: MOVE_MODEL, baseSpeed: MOVE_SPEED,/.test(codeOnly(Z)),
     '⑱-d 계약 — 몸: 존 `MOVE_SPEED` 글자 = move-model 표 `baseSpeed`(존이 `paramsFrom({ baseSpeed: MOVE_SPEED })` 로 그 표를 만든다)',
     `존 ${zm && zm[1]} · 표 ${MM.DEFAULTS.baseSpeed}`);
  // ⓔ 계약 — 좌표 규약(econ 좌표 = 셀×2.5) · 읽기만(war-core 는 T476 무접촉 — 글자를 읽을 뿐이다)
  const V = fs.readFileSync(path.join(ROOT, 'server', 'villages.js'), 'utf8');
  const T17 = fs.readFileSync(path.join(ROOT, 'scripts', 't17-metrics.js'), 'utf8');
  const LAB = fs.readFileSync(path.join(ROOT, 'lab', '마을실험실.html'), 'utf8');
  const WC = fs.readFileSync(path.join(ROOT, 'sim', 'war-core.js'), 'utf8');
  const sites = [
    ['존 PX_PER_ECON', V, /const PX_PER_ECON = SZ \/ ([\d.]+);/],
    ['존 시딩', V, /ev\.coord = \{ x: ccx \* ([\d.]+), y: ccy \* \1 \};/],
    ['존 재적재', V, /ev\.coord = \{ x: row\.cx \* ([\d.]+), y: row\.cy \* \1 \};/],
    ['거리행렬 노드', V, /Math\.round\(v\.coord\.x \/ ([\d.]+) \/ DIST_STEP\)/],
    ['거리행렬 거리', V, /const d = \(c \/ 10\) \* DIST_STEP \* ([\d.]+);/],
    ['t17', T17, /ev\.coord = \{ x: s\.ccx \* ([\d.]+), y: s\.ccy \* \1 \};/],
    ['랩', LAB, /ev\.coord=\{x:centers\[i\]\.cx\*([\d.]+),y:centers\[i\]\.cy\*\1\}/],
    ['war-core 정보 반경', WC, /const infoR = infoRange \/ ([\d.]+);/],
  ].map(([k, src, re]) => { const m = src.match(re); return [k, m ? +m[1] : null]; });
  const szM = V.match(/^const SZ = (\d+);/m);
  ok(sites.every(([, x]) => x === V2.ECON_PER_CELL) && !!szM && +szM[1] === WORLD.tileSize,
     '⑱-e 계약 — 좌표 규약: 호스트 자리 여덟이 전부 econ 거울 `ECON_PER_CELL` 과 **같은 수**(셀×2.5) · 존 셀 px = WORLD 칸',
     sites.map(([k, x]) => `${k} ${x}`).join(' · ') + ` · SZ ${szM && szM[1]}`);
  // ⓕ 켬 — 자식 프로세스(env 하나 · 표본은 stdin 으로 같은 것)
  const onCode = `console.log = () => {};\n` +
    `const V2 = require(${JSON.stringify(path.join(ROOT, 'sim', 'economy-sim-v2'))}); const Rm = require(${JSON.stringify(path.join(ROOT, 'server', 'rumor'))});\n` +
    `const S = JSON.parse(require('fs').readFileSync(0, 'utf8')); let same = 0, bait = 0, rum = 0;\n` +
    `for (const d of S) { const t = V2.travelDaysForDistance(d); if (t === Math.max(1, Math.round(d / 7200))) same++;\n` +
    `  if (t !== Math.max(1, Math.round(d / 2880))) bait++; if (Rm.travelDaysOf(d) !== t) rum++; }\n` +
    `process.stdout.write(JSON.stringify({ on: V2.CARAVAN_DAY_SPEED, walk: V2.caravanWalkPerDay(), same, bait, rum, n: S.length }));`;
  const kid = JSON.parse(execFileSync(process.execPath, ['-e', onCode], { input: JSON.stringify(sample), env: Object.assign({}, process.env, { T474_CARAVAN_WALK: '1' }) }).toString());
  ok(kid.on === w && kid.walk === w && kid.same === kid.n && kid.n === sample.length,
     '⑱-f 켬(`T474_CARAVAN_WALK=1` 자식) — 시계 = 유도값 · 날 = `max(1, round(d / 7200))`(표본 전수)', `시계 ${kid.on} · ${kid.same}/${kid.n}`);
  // ⓖ 소문 — ★[T496] 소문 분리 기본 켬(T489 · 소문 = 몸): 종전 계약(끔에선 거울 = 캐러밴 · 켬 자식에선 어긋남)이 **뒤집혔다**.
  //   끔(이 프로세스)에선 캐러밴만 옛 동기 수(500)에 남아 소문(7,200)과 갈리고, T474 를 켜면 둘이 **같은 몸 시계**에 선다(켜기 조건 ① 이 풀렸다).
  //   종전 거울(`T489_RUMOR_SPLIT=0`)은 ⑲-e 가 잰다.
  let rumOff = 0; for (const d of sample) if (Rumor.travelDaysOf(d) === V2.travelDaysForDistance(d)) rumOff++;
  //   ★[PM land1045] 이 프로세스가 켬 기본이 됐다 — 이 프로세스도 소문 = 캐러밴(rumOff = 전수) · 켬 자식도 같다.
  ok(rumOff === sample.length && kid.rum === 0,
     '⑱-g [T496] 소문 = 몸(T489 기본 켬) — 끔(이 프로세스)에선 소문 ≠ 캐러밴(캐러밴만 옛 500 · #82) · T474 켬 자식에선 소문 = 캐러밴(**둘 다 몸** — 켜기 조건 ① 이 풀렸다 · 시계 하나)',
     `끔 같은 날 ${rumOff}/${sample.length} · 켬 어긋남 ${kid.rum}/${kid.n}`);
  // ⓗ 번들 — process 가 없는 곳(랩)
  {
    const vm = require('vm');
    const B = fs.readFileSync(path.join(ROOT, 'sim', 'economy-engine.browser.js'), 'utf8');
    const box = { console: { log() {}, warn() {}, error() {}, info() {} } };
    let bOk = false, threw = '', err = '';
    try {
      vm.createContext(box); vm.runInContext(B, box, { timeout: 20000 });
      const EE = box.EconEngine;
      try { EE.caravanWalkPerDay(); } catch (e) { threw = String(e && e.message || e); }
      bOk = !!EE && EE.CARAVAN_DAY_SPEED === 7200 && EE.travelDaysForDistance(2600) === Math.max(1, Math.round(2600 / 7200));   // ★[PM land1045] 번들도 켬(빈 env shim · move-model 실음)
    } catch (e) { err = String(e && e.message || e); }
    ok(B.includes(knobBlk) && bOk && !threw && process.env.T474_CARAVAN_WALK === undefined,
       '⑱-h 번들(랩): 같은 글자 · ★[PM land1045] 빈 env shim = 켬(시계 7,200) · 몸 정본(move-model)을 번들이 싣는다 — 유도 함수가 서버와 같은 수',
       err || `시계 ${bOk ? 500 : '?'} · ${threw.slice(0, 40)}`);
  }
  // ⓘ 미끼
  let diffOn = 0; for (const d of sample) if (OLD(d) !== Math.max(1, Math.round(d / 7200))) diffOn++;
  ok(kid.bait > 0 && diffOn > 0,
     '★⑱ 자명 통과 금지 — 셀당 econ 을 빠뜨린 유도(2,880)는 ⑱-f 대조에서 **갈리고** · 끔 500 ↔ 켬 7,200 도 표본에서 갈린다(⑱-b 는 빈 대조가 아니다)',
     `2,880 과 갈린 표본 ${kid.bait}/${kid.n} · 500↔7,200 갈린 표본 ${diffOn}/${sample.length}`);
  console.log('    접점: NPC_SPEED · CARAVAN_DAY_SPEED · caravanWalkPerDay · ECON_PER_CELL · travelDaysForDistance · T474_CARAVAN_WALK · PX_PER_ECON · move-model · rumor.js');

}

console.log('\n⑳ T461 걸음 문 WASM 커널 — 1,000틱 뒤 전원 좌표 비트 동일(두 N) · 끔 = 옛 문 [T461]');
{
  // ★제품 글자를 뜬다: 이동 문(`movePlayerStep`) · 커널 앞문(`_wwPre`) · 뒷문(`_wwPost`) — 커널은 `server/walk-wasm.js`(제품 껍데기) 그대로.
  const MV = T1145P + body('movePlayerStep'), POST = body('_wwPost');   // ★[T1145] 열 손잡이 이름을 앞에(이동 문 · 앞문 묶음마다 한 번)
  //   ★[T689] 앞문 몸통이 `_wwPreOne` 으로 나뉘었다(손잡이 `T689_GC` · 켬 = `players.forEach`) — 둘을 같이 뜬다 · 판 손잡이는 이 프로세스 env(끔·켬 두 번 돌린다)
  const PRE = T1145P + 'const T689_GC = ' + (process.env.T689_GC === '1') + ';\nlet _wwCut = false;\nconst T774_ACTIVE_COL = false; let _t774I = 0; const _t774Act = null;\nconst T1467_STILL = false;\n' + body('_wwPre') + '\n' + body('_wwPreOne');   // ★[T774] 앞문이 읽는 활성 열 손잡이 — 이 판은 끔 갈래
  const ISS = body('_wwIsStill'), SPOST = body('_wwStillPost');   // ★[T672] 서 있는 몸 거름 · 뒷일(앞문이 부른다 · 끔이면 안 열린다)
  const T672P = ['T672_WALK_CUT', '_wwStill', '_wwStill0', '_wwNoRes', '_wwTC', '_wwResGen', '_wwVerify'];
  const t672A = (on, gen) => [!!on, [], [], [], { src: null, rx: null, gen: -1, k: 0, hit: 0, miss: 0, treeBad: 0, still: 0, stillBad: 0 }, gen || 0, false];
  ok(MV.length > 1000 && PRE.length > 300 && POST.length > 100, '⑳ [전제] 제품의 이동 문·커널 앞문·뒷문 글자를 떴다', `${MV.length}·${PRE.length}·${POST.length}자`);
  // 합성 세계 — 셀의 순수 함수(주사위 0 · 해시) · 강 띠 둘 · 바위 점 · 벽 변 · 나무/바위/광맥/어린나무
  const ZW = 32000, ZH = 32000, ICE = 1500;
  const h32 = (a, b, c) => { let x = (a * 374761393 + b * 668265263 + c * 2147483647) >>> 0; x = (x ^ (x >>> 13)) >>> 0; x = Math.imul(x, 1274126177) >>> 0; return (x ^ (x >>> 16)) >>> 0; };
  let jsTerrQ = 0;
  const terr0 = (x, y) => { if (x < 0 || y < 0 || x >= ZW || y >= ZH) return false; const tx = Math.floor(x / 32), ty = Math.floor(y / 32);
    if ((tx >= 300 && tx <= 303) || (ty >= 480 && ty <= 482 && tx !== 520)) return true; return (h32(tx, ty, 1) % 100) < 6; };
  const terr = (x, y) => { jsTerrQ++; return terr0(x, y); };
  const edge = (cx, cy, side) => (h32(cx, cy, side === 'E' ? 7 : 11) % 100) < 8;   // 변의 8% 에 벽
  const wallJs = (nx, ny, ox, oy) => {   // 제품 `isBlockedByWall` 의 꼴(같은 셀 조기 반환 · 셀 추적 · 대각 L 두 길)
    const ocx = Math.floor(ox / 32), ocy = Math.floor(oy / 32), ncx = Math.floor(nx / 32), ncy = Math.floor(ny / 32);
    if (ocx === ncx && ocy === ncy) return false;
    const eb = (cx, cy, sx, sy) => sx === 1 ? edge(cx, cy, 'E') : sx === -1 ? edge(cx - 1, cy, 'E') : sy === 1 ? edge(cx, cy + 1, 'N') : sy === -1 ? edge(cx, cy, 'N') : false;
    let cx = ocx, cy = ocy, st = 0;
    while (cx !== ncx || cy !== ncy) { if (++st > 64) return true; const sx = Math.sign(ncx - cx), sy = Math.sign(ncy - cy);
      if (sx && sy) { const a = !eb(cx, cy, sx, 0) && !eb(cx + sx, cy, 0, sy), b = !eb(cx, cy, 0, sy) && !eb(cx, cy + sy, sx, 0); if (!a && !b) return true; cx += sx; cy += sy; }
      else if (sx) { if (eb(cx, cy, sx, 0)) return true; cx += sx; } else { if (eb(cx, cy, 0, sy)) return true; cy += sy; } }
    return false;
  };
  const RES = [];
  for (let i = 0; i < 6000; i++) { const t = ['tree', 'tree', 'rock', 'ore', 'sapling', 'tree'][i % 6];
    RES.push({ type: t, x: 300 + rnd() * (ZW - 600), y: 300 + rnd() * (ZH - 600), r: t === 'tree' ? [0, 4.5, 9, 14, 20][i % 5] : (t === 'sapling' ? 3 : undefined) }); }
  // 가장자리·경계 바로 곁에 일부러 — 판정이 반올림 한 끝에서 갈리는 자리
  for (let i = 0; i < 400; i++) { const b = RES[i]; RES.push({ type: 'rock', x: b.x + 20 * Math.cos(i), y: b.y + 20 * Math.sin(i) }); }
  const treeJs = (x, y) => { for (const r of RES) {   // 제품 `treeBlockerAt` 의 판정(NPC 는 참/거짓만)
      if (r.type === 'tree' && r.r) { if (Math.hypot(r.x - x, r.y - y) < Math.min(r.r, 9) + 6) return true; }
      else if (r.type === 'rock' || r.type === 'ore') { if (Math.hypot(r.x - x, r.y - y) < 14 + 6) return true; } } return false; };
  // 나무 판정은 격자로(느린 전수 대신 · 답은 같은 집합) — 64px 버킷
  const TG = new Map(); for (const r of RES) { const k = Math.floor(r.x / 64) + ',' + Math.floor(r.y / 64); if (!TG.has(k)) TG.set(k, []); TG.get(k).push(r); }
  const treeFast = (x, y) => { const gx = Math.floor(x / 64), gy = Math.floor(y / 64);
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) for (const r of (TG.get((gx + dx) + ',' + (gy + dy)) || [])) {
      if (r.type === 'tree' && r.r) { if (Math.hypot(r.x - x, r.y - y) < Math.min(r.r, 9) + 6) return true; }
      else if (r.type === 'rock' || r.type === 'ore') { if (Math.hypot(r.x - x, r.y - y) < 14 + 6) return true; } } return false; };
  { let agree = 0; for (let i = 0; i < 3000; i++) { const x = rnd() * ZW, y = rnd() * ZH; if (treeJs(x, y) === treeFast(x, y)) agree++; } ok(agree === 3000, '⑳ [자] 나무 격자 = 전수(3,000점)', `${agree}/3000`); }
  const stamps = [];
  const Roads = { stampEntityPx: (p, x, y) => { stamps.push(p.pid, x, y); } };
  const mkWalk = () => ({ steps: 0, ej: 0, ejQ: 0, ejFail: 0, terrQ: 0, waterQ: 0, wallQ: 0, cut: 0, ejPids: new Set() });
  const ZONE = { zoneWidth: ZW, zoneHeight: ZH, worldOffsetX: 0, worldOffsetY: 0 };
  const iceBand = (y) => (y < ICE) || (y > ZH - ICE);    // 북·남 이웃 없음(빙하 둘 다)
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  // 이동 문 — 정본 글자 · NPC 로만 부른다(입력 없음)
  const mkMove = (W) => new Function('isTerrainBlockedLocal', 'isBlockedByWall', 'isBlockedByTree', 'treeBlockerAt', 'isInIceBand', 'Roads', 'clamp', 'ZONE',
    'MOVE_SPEED', 'moveDt', '_walk', 'buildings', 'MoveModel', 'MOVE_PARAMS', 'findZoneAt', 'ZONE_ID', 'fireHandoff', 'HANDOFF_COMMIT', '_streamWalkMul',
    //   ★[T1324 2026-11-16] 이동 문이 존 맨 위 이름 `T1324_BAND_TERRAIN` · `_t1324PBlk`(사람 겹침 띠 땅 — `'1'` 만 켬 · 끔 기본)를 읽는다 — 이 판에 그 이름이 없어
    //     ReferenceError(전수 가지 머리 첫 판). 제품 기본 끔 갈래(끔 = 종전 술어 `isTerrainBlockedLocal` 그대로 · 이 판은 NPC 로만 부른다 — 켬이어도 NPC 는 종전 술어) ·
    //     켬 판은 `e2e-zone-cross`(T1324_BAND_TERRAIN=1) · `scripts/t1324-band-check.js` 가 잰다(이 판 모의 세계엔 이웃 존 땅이 없다)
    'T1324_BAND_TERRAIN', '_t1324PBlk',
    //   ★[T1441 ②] 이동 문이 존 맨 위 이름 `T1441_DOOR_OWNER`(문 주인 · '1' 만 켬 · 끔 기본) · `_t1441Wv`(걷는 NPC 의 마을 — 세 걸음 줄 동안만)를 읽는다 — 끔 갈래(제품 기본)로 넘긴다
    'T1441_DOOR_OWNER', '_t1441Wv',
    MV + '\nreturn movePlayerStep;')(terr, (nx, ny, ox, oy) => wallJs(nx, ny, ox, oy), treeFast, null, iceBand, Roads, clamp, ZONE,
    64, 1 / 30, W, new Map(), null, { slide: true }, () => null, 'test', () => {}, 256, () => 1,   // ★[T585] 개울 걸음 배율 — 이 판엔 개울이 없다(×1 · 커널 앞문과 같은 수)
    false, null, false, null);
  // 커널 — 제품 껍데기 · 제품 앞문/뒷문 글자
  const WW = require(path.join(ROOT, 'server', 'walk-wasm.js')).create({ zw: ZW, zh: ZH, iceN: true, iceS: true, iceBand: ICE, speed: 64,
    terrMiss: (x, y) => terr0(x, y), wallQ: (nx, ny, ox, oy) => wallJs(nx, ny, ox, oy) });
  const mkPrePost = (players, W, resList) => new Function('players', '_t316WalkAlways', 'isPositionActive', 'qtResources', '_wwRes', '_wwList', '_wwSeq', '_wwCode', '_WW', '_walk', '_wwOn', '_wwStat',
    'TRUNK_COLLIDER_MAX', 'PLAYER_BODY_R', 'ROCK_COLLIDER_R', 'Roads', '_streamWalkMul', 'T585_WALK_STAT', '_t585WalkCount', 'T1241_DES', ...T672P, PRE + '\n' + ISS + '\n' + POST + '\nreturn { _wwPre, _wwPost };')(
    players, () => true, () => true, {}, resList, [], [], [], WW, W, true, { ticks: 0, steps: 0 }, 9, 6, 14, Roads, () => 1, false, () => {}, false, ...t672A(false));   // ★[T1241] 사건 갈래 끔(제품 기본 — 앞문 글자의 거름 한 줄이 묻는 이름)   // ★[T585] 개울 ×1 · 걸음 관측 끔
  // 주민 — 뭍·물 안(탈출)·빙하 곁·존 끝(클램프)·길 배속
  const mkNpcs = (N, seed) => { _s = seed; const a = []; for (let i = 0; i < N; i++) {
    const k = i % 10; let x = 400 + rnd() * (ZW - 800), y = 1600 + rnd() * (ZH - 3200);
    if (k === 1) { x = 300 * 32 + rnd() * 128; }                 // 강 띠 안 — 탈출
    if (k === 2) { y = ICE + (rnd() - 0.5) * 40; }               // 북 빙하 곁
    if (k === 3) { x = ZW - rnd() * 3; }                          // 동쪽 끝 — 클램프
    if (k === 4) { y = rnd() * 2; x = 5000 + rnd() * 100; }       // 북쪽 끝(빙하 안)
    a.push({ pid: 'n' + i, isNpc: true, x, y, vx: 0, vy: 0, _rdMul: [undefined, 1, 1.1, 1.15, 0][i % 5], floor: 0 }); } return a; };
  //   ★[T1145] 켬 — 판 몸마다 칸(존 `spawnNpc` 와 같은 문 · 그 뒤 x · y 정본 = 열) · 판 끝에 돌려준다(존 `players` 빼기와 같은 문) · 끔 = 무동작
  const colOn = (...arrs) => { if (globalThis.__T1145BC.ON) for (const a of arrs) for (const p of a) globalThis.__T1145BC.alloc(p); };
  const colOff = (...arrs) => { if (globalThis.__T1145BC.ON) for (const a of arrs) for (const p of a) globalThis.__T1145BC.release(p); };
  const velOf = (i, t, p) => { const a = h32(i, t >> 5, 3) / 4294967296 * 2 * Math.PI, sp = 64 * [0.6, 1, 2.5][h32(i, t >> 7, 5) % 3];
    return (i % 10 === 3) ? [sp, 0] : (i % 10 === 4) ? [0, -sp] : [Math.cos(a) * sp, Math.sin(a) * sp]; };
  for (const N of [1329, 2656]) {
    const A = mkNpcs(N, 12345 + N), B = mkNpcs(N, 12345 + N);
    colOn(A, B);
    const WA = mkWalk(), WB = mkWalk();
    const move = mkMove(WA);
    const players = new Map(B.map((p) => [p.pid, p]));
    const { _wwPre, _wwPost } = mkPrePost(players, WB, RES);
    let tickBad = 0, stA = 0, stB = 0, ejA = 0;
    for (let t = 0; t < 1000; t++) {
      for (let i = 0; i < N; i++) { const v = velOf(i, t); A[i].vx = v[0]; A[i].vy = v[1]; B[i].vx = v[0]; B[i].vy = v[1]; }
      stamps.length = 0;
      for (const p of A) move(p);
      stA += stamps.length; const sa = stamps.slice(); stamps.length = 0;
      const n = _wwPre(1 / 30);
      for (let i = 0; i < n; i++) _wwPost(B[i], i);
      stB += stamps.length;
      if (sa.length !== stamps.length || sa.some((v, j) => !Object.is(v, stamps[j]))) tickBad++;
    }
    let bad = 0, nd = 0, dirty = 0, colBad = 0;
    const BCm = globalThis.__T1145BC, colOf = (p) => p._t1145S >= 0 && Object.is(BCm.C.X[p._t1145S], p.x) && Object.is(BCm.C.Y[p._t1145S], p.y);   // ★[T1145] 켬 — 거울 = 열(비트)
    for (let i = 0; i < N; i++) {
      if (!sameF64(A[i].x, B[i].x) || !sameF64(A[i].y, B[i].y) || !sameF64(A[i].vx, B[i].vx) || !sameF64(A[i].vy, B[i].vy)) bad++;
      if (A[i].nextDecisionAt !== B[i].nextDecisionAt) nd++; if (!!A[i].dirty !== !!B[i].dirty) dirty++;
      if (BCm.ON && (!colOf(A[i]) || !colOf(B[i]))) colBad++;
    }
    ok(bad === 0 && tickBad === 0 && nd === 0 && dirty === 0 && colBad === 0, `⑳-${N} ★1,000틱 뒤 ${N}명 x·y·vx·vy **비트 동일** · 답압 스탬프 차례·좌표 틱마다 같음 · 클램프·dirty 같음` + (BCm.ON ? ' · [T1145 켬] 두 판 몸 x · y 거울 = 열' : ''),
       `어긋남 ${bad} · 스탬프 틀린 틱 ${tickBad} · nextDecisionAt ${nd} · dirty ${dirty} · 스탬프 ${stA}/${stB}` + (BCm.ON ? ` · 거울≠열 ${colBad}` : ''));
    ok(WA.steps === WB.steps && WA.ej === WB.ej && WA.ejQ === WB.ejQ && WA.ejFail === WB.ejFail && WA.ej > 0 && WA.ejFail >= 0,
       `⑳-${N} 걸음·탈출 계수가 같다(커널이 센 것을 더한다 · 탈출 ${WA.ej}번은 실제로 일어났다)`);
    const moved = A.filter((p, i) => p.x !== mkNpcs(N, 12345 + N)[i].x).length;
    ok(moved > N * 0.8, `⑳-${N} [자명 통과 금지] 몸이 실제로 움직였다`, `${moved}/${N}`);
    colOff(A, B);
  }
  // 자명 통과 금지 — 커널 산술 한 끝을 비틀면 게이트가 문다(가짜 앞문: 길 배속을 1.1 → 1.1000000000000003)
  {
    const N = 500, A = mkNpcs(N, 777), B = mkNpcs(N, 777), WA = mkWalk(), WB = mkWalk(), move = mkMove(WA);
    for (const p of B) if (p._rdMul === 1.1) p._rdMul = 1.1000000000000003;
    const { _wwPre, _wwPost } = mkPrePost(new Map(B.map((p) => [p.pid, p])), WB, RES);
    for (let t = 0; t < 200; t++) { for (let i = 0; i < N; i++) { const v = velOf(i, t); A[i].vx = B[i].vx = v[0]; A[i].vy = B[i].vy = v[1]; }
      for (const p of A) move(p); const n = _wwPre(1 / 30); for (let i = 0; i < n; i++) _wwPost(B[i], i); }
    let bad = 0; for (let i = 0; i < N; i++) if (!sameF64(A[i].x, B[i].x) || !sameF64(A[i].y, B[i].y)) bad++;
    ok(bad > 0, '⑳ [자명 통과 금지] 한 비트 다른 길 배속(1.1 → 1.1000000000000003)을 넣으면 게이트가 **문다**', `어긋남 ${bad}`);
  }
  // V8 `Math.hypot` 을 커널이 비트 그대로 따르나 — 바위 반경 끝(R ± 1e-12) 1만 점 · 지형·벽 없는 세계 · 한 걸음(+x 1px)의 도착점이 그 점
  {
    const WH = require(path.join(ROOT, 'server', 'walk-wasm.js')).create({ zw: ZW, zh: ZH, iceN: false, iceS: false, iceBand: ICE, speed: 64, terrMiss: () => false, wallQ: () => false });
    const RK = { type: 'rock', x: 16000.5, y: 16000.25 }, N = 10000, P = [], want = [];
    for (let i = 0; i < N; i++) { const a = (rnd() - 0.5) * 2.6, d = 20 + (rnd() - 0.5) * 4e-12;   // |각| < 75° — 출발점(+1px)은 반경 밖
      const qx = RK.x + d * Math.cos(a), qy = RK.y + d * Math.sin(a);
      P.push({ pid: 'h' + i, isNpc: true, x: qx + 1, y: qy, vx: -30, vy: 0, floor: 0 });   // −30px/s × 1/30s = −1px(바깥에서 반경 끝으로)
      want.push(!(Math.hypot(RK.x - qx, RK.y - qy) < 20)); }
    const { _wwPre } = new Function('players', '_t316WalkAlways', 'isPositionActive', 'qtResources', '_wwRes', '_wwList', '_wwSeq', '_wwCode', '_WW', '_walk', '_wwOn', '_wwStat',
      'TRUNK_COLLIDER_MAX', 'PLAYER_BODY_R', 'ROCK_COLLIDER_R', 'Roads', '_streamWalkMul', 'T1241_DES', ...T672P, PRE + '\n' + ISS + '\nreturn { _wwPre };')(
      new Map(P.map((p) => [p.pid, p])), () => true, () => true, {}, [RK], [], [], [], WH, mkWalk(), true, { ticks: 0, steps: 0 }, 9, 6, 14, Roads, () => 1, false, ...t672A(false));   // ★[T1241] 사건 갈래 끔   // ★[T585] 개울 ×1
    const n = _wwPre(1 / 30);
    let agree = 0, blockedN = 0, startOpen = 0;
    for (let i = 0; i < n; i++) { const moved = WH.X[i] !== P[i].x; if (moved === want[i]) agree++; if (!want[i]) blockedN++;
      if (!(Math.hypot(RK.x - P[i].x, RK.y - P[i].y) < 20)) startOpen++; }
    ok(startOpen === N && agree === N && blockedN > N * 0.3 && blockedN < N * 0.7,
       '⑳ ★반경 끝 1만 점에서 커널의 판정 = V8 `Math.hypot` 판정(카한 합 · 순서 그대로)', `${agree}/${N} · 막힘 ${blockedN} · 출발 열림 ${startOpen}`);
  }
  // 끔 = 옛 문 — 손잡이가 없으면 커널을 안 만들고, 이동 문의 옛 줄은 그대로다
  const Zc = codeOnly(Z);
  ok(/const _wwVerify = T461_WALK_WASM === 'verify', _wwOn = !_wwVerify && T461_WALK_WASM !== '0';/.test(Zc) && /if \(\(_wwOn \|\| _wwVerify\) && !ZONE\.isOcean\)/.test(Zc),
     '⑳ ★[T499] 기본 **켬** · `=0` 이면 커널을 **만들지 않는다**(`_WW = null` · 앞문·뒷문·견줌 셋 다 `_WW` 없으면 무동작 = 옛 문)');
  {   // 손잡이 글자 → 갈래(선언 두 줄을 그대로 떠서 env 표본에 물린다)
    const decl = (Z.match(/const T461_WALK_WASM = [^\n]*\n(const _wwVerify = [^\n]*?;)/) || [])[1];
    const f = decl ? new Function('T461_WALK_WASM', decl + '\nreturn [_wwOn, _wwVerify];') : null;
    const r = f ? ['', '1', 'on', '0', 'verify'].map((e) => f(e).map(Number).join('')) : [];
    ok(r.join(' ') === '10 10 10 00 01', '⑳ 손잡이 표: 없음·`1`·그 밖 = 켬 · `0` = 끔 · `verify` = 견줌(몸엔 JS 정본)', r.join(' '));
  }
  ok(Z.includes("      if (!p.canadiaVillage && !_t316WalkAlways(p) && !isPositionActive(p.x, p.y)) continue; // dormant NPC skip\n      movePlayerStep(p);"),
     '⑳ 이동 문의 옛 두 줄(거름 · `movePlayerStep(p)`)은 **한 글자도 안 바뀌었다**(자들의 닻 그대로)');
  ok(fs.existsSync(path.join(ROOT, 'server', 'walk-wasm.wasm')) && fs.existsSync(path.join(ROOT, 'tools', 'walk-wasm', 'walk.c')), '⑳ 산출물 `server/walk-wasm.wasm` · 원문 `tools/walk-wasm/walk.c` 가 레포에 있다');
  // ★★[T672] 걸음 깎기(`T672_WALK_CUT=1`) — ⓐ 나무 열은 입력이 바뀐 틱만 다시 채운다 · ⓑ 서 있는 몸은 커널에 안 넣고 뒷일만.
  //   세 판을 나란히: A = JS 정본 이동 문 · B = 커널 + 깎기 켬 · C = 커널 + 깎기 끔(커널 둘은 **따로 만든다** — 나무 열·지형 비트가 그 메모리에 산다).
  //   몸의 1/3 쯤이 틱마다 바뀌며 **선다**(속도 0 · 강 띠 안에 선 몸도 — 정본은 그 몸을 밀어낸다).
  //   300틱에 나무 1/3 을 **제자리에서** 어린나무로 바꾸고(충돌체에서 빠진다) 자원 판본을 올린다 — 깎기 판은 그 틱에 다시 채워야 같다.
  {
    const mkCut = (players, W, resList, WWx, on, still) => { const seq = [], code = [], tc = t672A(on)[4];
      const f = new Function('players', '_t316WalkAlways', 'isPositionActive', 'qtResources', '_wwRes', '_wwList', '_wwSeq', '_wwCode', '_WW', '_walk', '_wwOn', '_wwStat',
        'TRUNK_COLLIDER_MAX', 'PLAYER_BODY_R', 'ROCK_COLLIDER_R', 'Roads', '_streamWalkMul', 'T585_WALK_STAT', '_t585WalkCount',
        'T672_WALK_CUT', '_wwStill', '_wwStill0', '_wwNoRes', '_wwTC', '_wwVerify', 'T1241_DES',
        'let _wwResGen = 0;\n' + PRE + '\n' + (still || ISS) + '\n' + POST + '\n' + SPOST + '\nreturn { _wwPre, _wwPost, _wwStillPost, bump: () => { _wwResGen++; } };')(
        players, () => true, () => true, {}, resList, [], seq, code, WWx, W, true, { ticks: 0, steps: 0 }, 9, 6, 14, Roads, () => 1, false, () => {},
        !!on, [], [], [], tc, false, false);   // ★[T1241] 사건 갈래 끔(마지막 인자)
      return Object.assign(f, { seq, code, tc }); };
    const mkWW = () => require(path.join(ROOT, 'server', 'walk-wasm.js')).create({ zw: ZW, zh: ZH, iceN: true, iceS: true, iceBand: ICE, speed: 64,
      terrMiss: (x, y) => terr0(x, y), wallQ: (nx, ny, ox, oy) => wallJs(nx, ny, ox, oy) });
    const post = (f) => { let k = 0; for (let i = 0; i < f.seq.length; i++) { if (f.code[i] === 1) f._wwPost(f.seq[i], k++); else if (f.code[i] === 3) f._wwStillPost(f.seq[i]); } };
    const one = (N, T, opt) => {
      const R = RES.map((r) => Object.assign({}, r));   // 이 판만의 자원(제자리에서 바꾼다)
      const TGx = new Map(); for (const r of R) { const kk = Math.floor(r.x / 64) + ',' + Math.floor(r.y / 64); if (!TGx.has(kk)) TGx.set(kk, []); TGx.get(kk).push(r); }
      const treeX = (x, y) => { const gx = Math.floor(x / 64), gy = Math.floor(y / 64);
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) for (const r of (TGx.get((gx + dx) + ',' + (gy + dy)) || [])) {
          if (r.type === 'tree' && r.r) { if (Math.hypot(r.x - x, r.y - y) < Math.min(r.r, 9) + 6) return true; }
          else if (r.type === 'rock' || r.type === 'ore') { if (Math.hypot(r.x - x, r.y - y) < 14 + 6) return true; } } return false; };
      const WA = mkWalk(), WB = mkWalk(), WC = mkWalk();
      const moveA = new Function('isTerrainBlockedLocal', 'isBlockedByWall', 'isBlockedByTree', 'treeBlockerAt', 'isInIceBand', 'Roads', 'clamp', 'ZONE',
        'MOVE_SPEED', 'moveDt', '_walk', 'buildings', 'MoveModel', 'MOVE_PARAMS', 'findZoneAt', 'ZONE_ID', 'fireHandoff', 'HANDOFF_COMMIT', '_streamWalkMul',
        'T1324_BAND_TERRAIN', '_t1324PBlk',   // ★[T1324] 사람 겹침 띠 땅 — 제품 기본 끔 갈래(위 `mkMove` 와 같다)
        'T1441_DOOR_OWNER', '_t1441Wv',       // ★[T1441 ②] 문 주인 — 제품 기본 끔 갈래(위 `mkMove` 와 같다)
        MV + '\nreturn movePlayerStep;')(terr, (nx, ny, ox, oy) => wallJs(nx, ny, ox, oy), treeX, null, iceBand, Roads, clamp, ZONE,
        64, 1 / 30, WA, new Map(), null, { slide: true }, () => null, 'test', () => {}, 256, () => 1, false, null, false, null);
      const A = mkNpcs(N, 999 + N), B = mkNpcs(N, 999 + N), C = mkNpcs(N, 999 + N);
      colOn(A, B, C);
      const fB = mkCut(new Map(B.map((p) => [p.pid, p])), WB, R, mkWW(), true, opt.still), fC = mkCut(new Map(C.map((p) => [p.pid, p])), WC, R, mkWW(), false);
      let tickBad = 0, stillTicks = 0;
      for (let t = 0; t < T; t++) {
        if (t === 300) { for (let i = 0; i < R.length; i += 3) if (R[i].type === 'tree') { R[i].type = 'sapling'; R[i].r = 3; } if (!opt.noBump) { fB.bump(); fC.bump(); } }
        for (let i = 0; i < N; i++) { let v = velOf(i, t); if (h32(i, t >> 6, 9) % 3 === 0) v = [0, 0];
          A[i].vx = B[i].vx = C[i].vx = v[0]; A[i].vy = B[i].vy = C[i].vy = v[1]; }
        stamps.length = 0; for (const p of A) moveA(p); const sA = stamps.slice();
        stamps.length = 0; fB._wwPre(1 / 30); post(fB); const sB = stamps.slice();
        stamps.length = 0; fC._wwPre(1 / 30); post(fC); const sC = stamps.slice();
        if (fB.code.includes(3)) stillTicks++;
        if (sA.length !== sB.length || sA.some((v, j) => !Object.is(v, sB[j])) || sC.length !== sB.length || sC.some((v, j) => !Object.is(v, sB[j]))) tickBad++;
      }
      let bad = 0; for (let i = 0; i < N; i++) for (const k of ['x', 'y', 'vx', 'vy']) if (!sameF64(A[i][k], B[i][k]) || !sameF64(C[i][k], B[i][k])) { bad++; break; }
      let nd = 0; for (let i = 0; i < N; i++) if (A[i].nextDecisionAt !== B[i].nextDecisionAt || !!A[i].dirty !== !!B[i].dirty) nd++;
      const BCm = globalThis.__T1145BC;   // ★[T1145] 켬 — 세 판 몸 x · y 거울 = 열(비트 · 어긋나면 `bad` 에 더한다)
      if (BCm.ON) for (const a of [A, B, C]) for (const p of a) if (!(p._t1145S >= 0) || !Object.is(BCm.C.X[p._t1145S], p.x) || !Object.is(BCm.C.Y[p._t1145S], p.y)) bad++;
      colOff(A, B, C);
      return { bad, tickBad, nd, WB, WC, tc: fB.tc, stillTicks };
    };
    for (const N of [1329, 2656]) {
      const r = one(N, 1000, {});
      ok(r.bad === 0 && r.tickBad === 0 && r.nd === 0, `⑳-T672-${N} ★깎기 켬 1,000틱 — 정본 JS · 커널(깎기 끔) · 커널(깎기 켬) 셋이 x·y·vx·vy **비트 동일** · 답압 스탬프 차례·좌표 틱마다 같음 · nextDecisionAt·dirty 같음`,
         `어긋남 ${r.bad} · 스탬프 틀린 틱 ${r.tickBad} · 뒷일 ${r.nd}`);
      const a = r.WB, b = r.WC;
      ok(a.steps === b.steps && a.terrQ === b.terrQ && a.wallQ === b.wallQ && a.ej === b.ej && a.ejQ === b.ejQ && a.ejFail === b.ejFail,
         `⑳-T672-${N} 관측 계수(걸음 · 지형 질의 · 같은 셀 벽 · 탈출) 깎기 켬 = 끔`, `걸음 ${a.steps}/${b.steps} · 지형 ${a.terrQ}/${b.terrQ} · 벽 ${a.wallQ}/${b.wallQ} · 탈출 ${a.ej}/${b.ej}`);
      ok(r.tc.still > N * 100 && r.tc.hit > 900 && r.tc.miss >= 2 && r.tc.miss <= 4,
         `⑳-T672-${N} [자명 통과 금지] 서 있는 몸이 실제로 커널 밖으로 갔고(뒷일만) · 나무 열은 대부분 틱 지난 열 · 판본이 오른 틱엔 다시 채웠다`,
         `서 있는 몸·틱 ${r.tc.still} · 나무 열 지난 것 ${r.tc.hit} · 다시 채움 ${r.tc.miss}`);
    }
    {   // 자명 통과 금지 둘 — ⓐ 판본을 안 올리면 · ⓑ 서 있는 몸 거름이 발밑 타일을 안 보면 — 게이트가 문다
      const r1 = one(1329, 600, { noBump: true });
      const r2 = one(1329, 300, { still: 'function _wwIsStill(p) { return p.x >= 0 && p.y >= 0 && p.x < _WW.zw && p.y < _WW.zh; }' });
      ok(r1.bad > 0 && r2.bad > 0, '⑳-T672 [자명 통과 금지] 나무를 제자리에서 바꾸고 **판본을 안 올리면** · 서 있는 몸 거름이 **발밑 타일(강 띠)을 안 보면** 게이트가 **문다**',
         `판본 안 올림 어긋남 ${r1.bad} · 타일 안 봄 어긋남 ${r2.bad}`);
    }
  }
  console.log('    접점: T461_WALK_WASM · movePlayerStep · _wwPre · _wwPost · walk-wasm · WebAssembly · Float64Array · SoA');
}

// ═══ ⑲ T489 → T496 — 소문 분리 **기본 켬**(`T489_RUMOR_SPLIT` · `0` 만 끔) · 쉬는 짐꾼(`T496_CARAVAN_REST` · 기본 끔) ═══════════════
//   T489: 소문 시계를 캐러밴 시계에서 **뗀다**(T7 거울을 끊고 몸을 직접) — t17 3시드 바이트 동일(밀도 ㉮ 는 소문 시계에 안 기댄다).
//   T496 ①: 그 팔을 **기본 켬**(PM · 재민 거부권) · ②: T489 가 품었던 캐러밴의 짐(짐 배수)을 떼어 **한 손잡이**(`T496_CARAVAN_REST`)로 —
//     몸 시계(T474 켬) 위에서만 하루 비(T468 짐꾼 자 · 새 수 0)를 곱한다. T489 는 이제 소문만 가른다.
//   이 절이 거는 것:
//     ⓐ 술어 — T489: `0` 한 글자만 끔(econ 선언 · rumor.js 문이 **같은 술어**) · T496: `1` 만 켬 ·
//        읽는 자리 T489 = econ + rumor.js · T496 = econ 하나(존·장부·도적·전쟁·계측기·소문은 안 읽는다)
//     ⓑ 기본(이 프로세스 · env 없음) — 소문 = 몸 7,200(econ `rumorDaySpeed()`) · 캐러밴 = `NPC_SPEED`(T474 끔) · T496 끔
//     ⓒ 짐 배수 = T468 짐꾼 자 ÷ 몸(`1` 시속 비 2.8÷7.2 · `day` 하루 비 21.7÷172.8) · 둘 다 (0,1) 이고 옛 시계(500)보다 빠르다
//     ⓓ 계약 — T468 짐꾼 자: econ 의 수가 `설계/고증_교역.md` 의 글자와 같다
//     ⓔ 자식: `=0`(종전 거울) · T474(캐러밴 = 소문 = 몸 · T474 무변) · T474+`=0`(T474 보고의 그 세계) · T474+T496(904) · T496 혼자(500) ·
//        T474+`T489=day`(T489 는 캐러밴을 안 건드린다) · `RUMOR_SPEED` 가 여전히 가장 세다
//     ⓕ 번들(랩): 빈 env shim 이라 T489 는 기본(켬)으로 읽히지만 **읽는 곳이 0**(소문이 번들에 없다 · `rumorDaySpeed(` 는 정의 하나뿐) ·
//        부르면 소리 내 던진다(몸 정본이 번들에 없다) · T496 끔 · 캐러밴 500
//     ⓖ 미끼 — T474+T496 의 날은 T474 만과 **갈린다** · 기본 프로세스에선 소문 날 ≠ 캐러밴 날(실제로 뗐다) · `=0` 자식에선 같다(되돌림이 실제로 거울)
console.log('\n⑲ T489 → T496 — 소문 분리 기본 켬(`T489_RUMOR_SPLIT` · `0` 만 끔) · 쉬는 짐꾼(`T496_CARAVAN_REST` · 기본 끔) [T489·T496]');
{
  const { execFileSync } = require('child_process');
  const _cl = console.log; console.log = () => {};
  const V2 = require(path.join(ROOT, 'sim', 'economy-sim-v2'));
  const Rumor = require(path.join(ROOT, 'server', 'rumor'));
  console.log = _cl;
  const MM = require(path.join(ROOT, 'public', 'move-model'));
  const { WORLD } = require(path.join(ROOT, 'server', 'zone-config'));
  const E = fs.readFileSync(path.join(ROOT, 'sim', 'economy-sim-v2.js'), 'utf8');
  const RS = fs.readFileSync(path.join(ROOT, 'server', 'rumor.js'), 'utf8');
  const declE = E.match(/const T489_RUMOR_SPLIT = (\(typeof process !== 'undefined' && process\.env\) \? process\.env\.T489_RUMOR_SPLIT !== '0' : false);/);
  const declR = E.match(/const T496_CARAVAN_REST = (\(typeof process !== 'undefined' && process\.env && process\.env\.T496_CARAVAN_REST === '1'\));/);
  const gateR = RS.match(/if \(x === '0'\) return 500;\n  return require\('\.\.\/sim\/economy-sim-v2'\)\.rumorDaySpeed\(\);/);
  ok(!!declE && !!declR && !!gateR && /SPEED: _num\('RUMOR_SPEED', _t489Speed\(\)\),/.test(RS)
     && /\? \(T496_CARAVAN_REST \? caravanWalkPerDay\(\) \* cargoWalkMul\('day'\) : caravanWalkPerDay\(\)\)\n  : NPC_SPEED;/.test(E),
     '⑲ [전제] econ(T489 선언 · T496 선언 · 짐 배수 · 소문 시계 · 캐러밴 세 갈래)과 rumor.js(문 · SPEED 기본값)에서 **그 글자**를 떴다');
  // ⓐ 술어
  const fnOf = (m) => new Function('process', 'return (' + (m ? m[1] : 'null') + ');');
  const e489 = fnOf(declE), e496 = fnOf(declR);
  const vals = [undefined, '', '0', '1', 'day', 'DAY', 'true', 'off'];
  const envOf = (k, v) => ({ env: v === undefined ? {} : { [k]: v } });
  const eOn = vals.map((v) => e489(envOf('T489_RUMOR_SPLIT', v)));
  const rOn = vals.map((v) => v !== '0');   // rumor.js 문의 글자(위 gateR — `0` 만 거울)
  const rest = vals.map((v) => e496(envOf('T496_CARAVAN_REST', v)));
  const code = (f) => codeOnly(fs.readFileSync(path.join(ROOT, f), 'utf8'));
  const others = ['server/villages.js', 'server/zone.js', 'server/events.js', 'server/bandits.js', 'sim/economy-sim.js', 'sim/war-core.js', 'scripts/t17-metrics.js'];
  const r489 = others.filter((f) => /T489_RUMOR_SPLIT/.test(code(f)));
  const r496 = others.concat(['server/rumor.js']).filter((f) => /T496_CARAVAN_REST/.test(code(f)));
  const n496 = (codeOnly(E).match(/T496_CARAVAN_REST/g) || []).length;
  ok(JSON.stringify(eOn) === JSON.stringify(rOn) && JSON.stringify(eOn) === JSON.stringify([true, true, false, true, true, true, true, true])
     && e489(undefined) === false && JSON.stringify(rest) === JSON.stringify([false, false, false, true, false, false, false, false])
     && r489.length === 0 && r496.length === 0 && n496 === 4,
     '⑲-a 술어 — T489: **`0` 한 글자만 끔**(기본 켬 · econ 선언과 rumor.js 문이 같은 술어) · T496: `1` 만 켬 · 읽는 자리 T489 = econ + rumor.js · T496 = econ 하나(선언 2 · 시계 1 · 내보냄 1)',
     `T489 ${vals.map((v, i) => `${v === undefined ? '없음' : JSON.stringify(v)}→${eOn[i] ? '켬' : '끔'}`).join(' · ')} · T496 켬 ${vals.filter((_, i) => rest[i]).map((v) => JSON.stringify(v)).join(',')} · econ 안 T496 ${n496}${r489.length + r496.length ? ' · 딴 곳 ' + r489.concat(r496).join(',') : ''}`);
  // ⓑ 기본
  const walk = V2.caravanWalkPerDay();
  ok(process.env.T489_RUMOR_SPLIT === undefined && process.env.T496_CARAVAN_REST === undefined && V2.T489_RUMOR_SPLIT === true && V2.T496_CARAVAN_REST === false
     && Rumor.CFG.SPEED === walk && V2.rumorDaySpeed() === walk && V2.CARAVAN_DAY_SPEED === walk,
     '⑲-b 기본(이 프로세스 · env 없음) = 소문 분리 **켬** — 소문 시계 = 몸(econ `rumorDaySpeed()` 7,200) · ★[PM land1045] 캐러밴도 몸(T474 켬 기본 · T496 끔) — 시계 하나',
     `소문 ${Rumor.CFG.SPEED} · 캐러밴 ${V2.CARAVAN_DAY_SPEED}`);
  // ⓒ
  const bodyMs = MM.DEFAULTS.baseSpeed / WORLD.tileSize, P = V2.T468_PORTER;
  const m1 = V2.cargoWalkMul('1'), md = V2.cargoWalkMul('day');   // 몸 하루 걸음 `walk` 는 위 ⓑ 에서 떴다
  const want1 = ((P.kmh[0] + P.kmh[1]) / 2) / 3.6 / bodyMs, wantD = ((P.kmDay[0] + P.kmDay[1]) / 2) * 1000 / (bodyMs * 86400);
  ok(m1 === want1 && md === wantD && Math.abs(m1 - 2.8 / 7.2) < 1e-12 && Math.abs(md - 21.7 / 172.8) < 1e-12
     && m1 < 1 && md < 1 && walk * md > V2.NPC_SPEED && walk * m1 > walk * md,
     '⑲-c 짐 배수 = T468 짐꾼 자 ÷ 몸(시속 비 2.8÷7.2 · 하루 비 21.7÷172.8) — 둘 다 (0,1) · 짐 진 캐러밴도 옛 시계(500)보다 빠르다',
     `시속 비 ${m1.toFixed(4)} → ${(walk * m1).toFixed(1)} econ/일 · 하루 비 ${md.toFixed(4)} → ${(walk * md).toFixed(1)} · 옛 ${V2.NPC_SPEED}`);
  // ⓓ
  const DOC = fs.readFileSync(path.join(ROOT, '설계', '고증_교역.md'), 'utf8');
  const kmhDoc = DOC.match(/시속 (\d+(?:\.\d+)?)~(\d+(?:\.\d+)?)km\(짐 41kg/), dayDoc = DOC.match(/≈ \*\*(\d+(?:\.\d+)?)~(\d+(?:\.\d+)?) km\/일\*\*/);
  ok(!!kmhDoc && !!dayDoc && +kmhDoc[1] === P.kmh[0] && +kmhDoc[2] === P.kmh[1] && +dayDoc[1] === P.kmDay[0] && +dayDoc[2] === P.kmDay[1],
     '⑲-d 계약 — T468 짐꾼 자: econ 의 수(시속 2.4~3.2 · 하루 19.3~24.1km)가 `설계/고증_교역.md` §② 의 글자와 같다(옮겨 적기 대조)',
     `문서 ${kmhDoc && kmhDoc.slice(1).join('~')}km/h · ${dayDoc && dayDoc.slice(1).join('~')}km/일`);
  // ⓔ 자식(env 조합) — 표본 거리 여덟
  const kidCode = `console.log = () => {};\n` +
    `const V2 = require(${JSON.stringify(path.join(ROOT, 'sim', 'economy-sim-v2'))}); const R = require(${JSON.stringify(path.join(ROOT, 'server', 'rumor'))});\n` +
    `const S = [300, 1400, 2799, 3600, 4200, 4999, 7200, 9000]; process.stdout.write(JSON.stringify({ car: V2.CARAVAN_DAY_SPEED, rum: R.CFG.SPEED,\n` +
    `  days: S.map((d) => V2.travelDaysForDistance(d)), rdays: S.map((d) => R.travelDaysOf(d)) }));`;
  const kid = (env) => JSON.parse(execFileSync(process.execPath, ['-e', kidCode], { env: Object.assign({}, process.env, env) }).toString());
  const k0 = kid({ T489_RUMOR_SPLIT: '0', T474_CARAVAN_WALK: '0' }), kW = kid({ T474_CARAVAN_WALK: '1' }), kW0 = kid({ T474_CARAVAN_WALK: '1', T489_RUMOR_SPLIT: '0' }),
        kRest = kid({ T474_CARAVAN_WALK: '1', T496_CARAVAN_REST: '1' }), kRest1 = kid({ T496_CARAVAN_REST: '1', T474_CARAVAN_WALK: '0' }),
        kDay = kid({ T474_CARAVAN_WALK: '1', T489_RUMOR_SPLIT: 'day' }), kS = kid({ RUMOR_SPEED: '1234' });
  const S = [300, 1400, 2799, 3600, 4200, 4999, 7200, 9000], dOf = (sp) => S.map((d) => Math.max(1, Math.round(d / sp)));
  ok(k0.car === 500 && k0.rum === 500 && JSON.stringify(k0.rdays) === JSON.stringify(k0.days),
     '⑲-e `T489_RUMOR_SPLIT=0` + `T474_CARAVAN_WALK=0` — 종전: 소문 500 거울 = 캐러밴 500(소문 날 = 캐러밴 날 · ★[PM land1045] 되돌림 두 글자)', `캐러밴 ${k0.car} · 소문 ${k0.rum}`);
  ok(kW.car === walk && kW.rum === walk && JSON.stringify(kW.rdays) === JSON.stringify(kW.days) && kW0.car === walk && kW0.rum === 500,
     '⑲-e T474 켬 — 캐러밴 = 몸 7,200(**T474 무변**) · 소문 = 몸(시계 하나 — 켜기 조건 ① 이 풀렸다) · `=0` 과 같이 켜면 T474 보고의 그 세계(소문 500)',
     `T474 캐러밴 ${kW.car} · 소문 ${kW.rum} · T474+=0 소문 ${kW0.rum}`);
  ok(kRest.car === walk * md && kRest.rum === walk && JSON.stringify(kRest.days) === JSON.stringify(dOf(kRest.car)) && kRest1.car === 500 && kRest1.rum === walk && kDay.car === walk,
     '⑲-e T496 — 몸 시계 위(T474 켬)에서만 캐러밴 = 몸 × 하루 비(904) · 혼자면 곱할 몸이 없다(500) · T489 값(`day`)은 이제 캐러밴을 안 건드린다(7,200)',
     `T474+T496 ${kRest.car.toFixed(2)} · T496 혼자 ${kRest1.car} · T474+T489=day ${kDay.car}`);
  ok(kS.rum === 1234, '⑲-e `RUMOR_SPEED` 가 여전히 가장 세다(기본 켬이어도 명시 값이 이긴다)', `${kS.rum}`);
  // ⓕ 번들(랩)
  {
    const vm = require('vm');
    const B = fs.readFileSync(path.join(ROOT, 'sim', 'economy-engine.browser.js'), 'utf8');
    const box = { console: { log() {}, warn() {}, error() {}, info() {} } };
    let bs = null, err = '', threw = '';
    try {
      vm.createContext(box); vm.runInContext(B, box, { timeout: 20000 });
      const EE = box.EconEngine;
      try { EE.rumorDaySpeed(); } catch (e) { threw = String(e && e.message || e); }
      bs = { t489: EE.T489_RUMOR_SPLIT, t496: EE.T496_CARAVAN_REST, car: EE.CARAVAN_DAY_SPEED };
    } catch (e) { err = String(e && e.message || e); }
    const callers = (codeOnly(B).match(/rumorDaySpeed\(/g) || []).length;   // 정의 `function rumorDaySpeed(` 하나뿐이어야 한다
    ok(!!bs && bs.t489 === true && bs.t496 === false && bs.car === 7200 && callers === 1 && !threw,
       '⑲-f 번들(랩): 빈 env shim 이라 T489 는 기본(켬)으로 읽히지만 **읽는 곳 0**(`rumorDaySpeed(` 는 정의 하나 · 소문은 번들에 없다) · ★[PM land1045] 몸 정본을 실어 부르면 7,200 · T496 끔 · 캐러밴 7,200(T474 켬 기본)',
       err || `${JSON.stringify(bs)} · 부르는 곳 ${callers - 1} · ${threw.slice(0, 30)}`);
  }
  // ⓖ 미끼
  const kOff = kid({ T474_CARAVAN_WALK: '0' });   // ★[PM land1045] 기본이 켬이 됐다 — '소문 ≠ 캐러밴'은 T474 끔 자식에서 잰다
  let apart = 0; for (let i = 0; i < S.length; i++) if (kOff.rdays[i] !== kOff.days[i]) apart++;
  ok(JSON.stringify(kRest.days) !== JSON.stringify(kW.days) && apart > 0 && JSON.stringify(k0.rdays) === JSON.stringify(k0.days),
     '★⑲ 자명 통과 금지 — T474+T496 날은 T474 만과 **갈리고**(하루 비가 실제로 곱해졌다) · 기본 프로세스에선 소문 날 ≠ 캐러밴 날(실제로 뗐다) · `=0` 자식에선 같다(되돌림이 실제로 거울이다)',
     `T474+T496 ${kRest.days.join(',')} ↔ T474 ${kW.days.join(',')} · 기본 소문≠캐러밴 ${apart}/${S.length}`);
  console.log('    접점: T489_RUMOR_SPLIT · T496_CARAVAN_REST · T468_PORTER · cargoWalkMul · rumorDaySpeed · _t489Speed · CARAVAN_DAY_SPEED · caravanWalkPerDay · rumor.js');
}

console.log('\n㉒ T676 활성 판정 비트 · 서로 비키기 버킷 다시 쓰기 — 옛 판과 답이 같다 [T676]');
{
  // ── ② 활성 판정: 제품 글자 셋(`_actRebuild` · `_isPositionActiveBM` · `isPositionActive`) — 옛 판과 비트 판을 같은 집합·같은 점에 묻는다
  const { ChunkManager } = require(path.join(ROOT, 'server', 'chunk.js'));
  const CM = new ChunkManager(70016, 130016);
  const ACT = new Function('chunkManager', 'let activeChunkKeys = new Set(); let _actSrc = null, _actBM = null; const _actOn = [];\n' +
    body('_actRebuild') + '\n' + body('_isPositionActiveBM') + '\n' + body('isPositionActive') + '\nconst _isPositionActive0 = isPositionActive;\n' +
    'return { set: (S) => { activeChunkKeys = S; }, old: _isPositionActive0, bm: _isPositionActiveBM };')(CM);
  ok(ACT && typeof ACT.bm === 'function', '㉒ [전제] 제품 글자 셋을 떴다(옛 판 · 비트 판 · 다시 풀기)', `${body('_isPositionActiveBM').length}자`);
  let rs = 676; const rnd = () => { rs = (rs * 1103515245 + 12345) >>> 0; return rs / 4294967296; };
  let n = 0, bad = 0, actN = 0;
  const odd = ['-0_3', '03_4', '1.5_2', '9999_1', '1_9999', '-1_2', 'x_y', '5', '', '2_3_4'];
  for (let set = 0; set < 40; set++) {
    const S = new Set();
    const c0 = (rnd() * CM.colsX) | 0, c1 = (rnd() * CM.colsY) | 0, r = 1 + ((rnd() * 4) | 0);
    for (let dx = -r; dx <= r; dx++) for (let dy = -r; dy <= r; dy++) if (rnd() < 0.8) S.add(CM.keyOf(c0 + dx, c1 + dy));   // 격자 밖 키도 섞인다(가장자리)
    for (const k of odd) if (rnd() < 0.5) S.add(k);
    if (rnd() < 0.3) S.add(7);
    ACT.set(S);
    for (let i = 0; i < 3000; i++) {
      let x, y;
      const q = i % 10;
      if (q < 6) { x = (c0 + (rnd() * (2 * r + 3) - r - 1)) * CM.chunkSize; y = (c1 + (rnd() * (2 * r + 3) - r - 1)) * CM.chunkSize; }   // 집합 둘레
      else if (q === 6) { x = -rnd() * 3000; y = rnd() * 130016; }                     // 서쪽 밖
      else if (q === 7) { x = [NaN, -0, Infinity, -Infinity, 0][i % 5]; y = [0, NaN, -0, 512, -1e-9][(i >> 3) % 5]; }
      else { x = rnd() * 72000 - 1000; y = rnd() * 132000 - 1000; }
      const a = ACT.old(x, y), b = ACT.bm(x, y); n++; if (a) actN++;
      if (a !== b) bad++;
    }
  }
  ok(bad === 0 && actN > n * 0.2, '㉒ ★활성 판정 — 비트 판 = 옛 판(40 집합 × 3,000점 · 격자 밖 · NaN · ±0 · ±∞ · 정준 아닌 키 `-0_3`·`03_4`·`1.5_2` · 수 키)', `어긋남 ${bad}/${n} · 참 ${actN}`);
  { // 집합을 갈아 끼우면(새 Set) 다음 물음에서 다시 푼다 · 같은 Set 에 키를 더한 것은 못 본다(제품은 늘 새 Set 으로 갈아 끼운다 — 그 규약이 문)
    const S1 = new Set([CM.keyOf(3, 3)]); ACT.set(S1);
    const a1 = ACT.bm(3 * CM.chunkSize + 1, 3 * CM.chunkSize + 1), b1 = ACT.bm(4 * CM.chunkSize + 1, 3 * CM.chunkSize + 1);
    ACT.set(new Set([CM.keyOf(4, 3)]));
    const a2 = ACT.bm(3 * CM.chunkSize + 1, 3 * CM.chunkSize + 1), b2 = ACT.bm(4 * CM.chunkSize + 1, 3 * CM.chunkSize + 1);
    ok(a1 && !b1 && !a2 && b2, '㉒ 집합을 새 Set 으로 갈아 끼우면 비트도 그 틱에 따라간다(지난 비트는 지운다)', `${a1}${b1}→${a2}${b2}`);
    const Zc = codeOnly(Z);
    const assigns = (Zc.match(/(?<!let )activeChunkKeys\s*=[^=]/g) || []).length, muts = (Zc.match(/activeChunkKeys\.(add|delete|clear)\(/g) || []).length + ['wildlife.js', 'villages.js'].reduce((t, f) => t + (fs.readFileSync(path.join(ROOT, 'server', f), 'utf8').match(/(ActiveChunkKeys\(\)|\bkeys)\.(add|delete|clear)\(/g) || []).length, 0);
    ok(assigns === 1 && muts === 0, '㉒ ★제품이 `activeChunkKeys` 를 바꾸는 자리는 **갈아 끼우기 하나**(`updateActiveChunks`) · 제자리 add/delete/clear 0 — 정체 비교로 무효화가 선다',
       `갈아 끼우기 ${assigns} · 제자리 ${muts}`);
    ok(/const _isPositionActive0 = isPositionActive;/.test(Zc) && /if \(T676_STAMP\) isPositionActive = _isPositionActiveBM;/.test(Zc) && /const T676_STAMP = process\.env\.T676_STAMP !== '0' && process\.env\.T676_STAMP !== 'verify';/.test(Zc),
       '㉒ 끄면 이름이 안 바뀐다(옛 판 그대로) · 켬은 이름 하나만 갈아 끼운다');
  }

  // ── ③ 서로 비키기: 제품 글자(`sepNpcs` · `_sepPut`) 두 벌 — 켬(버킷 다시 쓰기) · 끔 — 같은 몸들을 300틱 돌려 좌표를 비트로 견준다
  //   ★[T1498] 판 머리 `T1498_AW2 = false, AW = null` — 밀기 사람 줄 손잡이(제품 기본 끔 그대로 · 몸통이 읽는 이름)
  const mkSep = (on, put) => new Function('npcs', 'players', 'isPositionActive', 'isTerrainBlockedLocal', 'isBlockedByWall', 'T676_STAMP',
    T1145P + 'const T1498_AW2 = false, AW = null, T1554_Z = false, T1584_B = false, T1584_BV = false, T1599_Q = false;\nconst SEP_SOFT_PX = 27.2, SEP_BODY_PX = 16, SEP_BK = 64; const _sepG = new Map(), _sepUsed = [], _sepMovers = [];\n' + (put || body('_sepPut')) + '\n' + body('sepNpcs') + '\nreturn sepNpcs;');
  const world = (seed) => { rs = seed; const P = new Map(), N = new Set();
    for (let i = 0; i < 700; i++) { const v = i % 7; const p = { pid: 'q' + i, isNpc: true, hp: v === 6 ? 0 : 10, handingOff: false, floor: i % 13 === 0 ? 1 : 0,
      x: 3000 + rnd() * 900 + (v === 5 ? 20000 : 0), y: 3000 + rnd() * 900, simCaravan: i % 17 === 0, simWar: false, canadiaVillage: null };
      P.set(p.pid, p); N.add(p.pid); }
    for (let i = 0; i < 5; i++) P.set('h' + i, { pid: 'h' + i, isNpc: false, hp: 10, handingOff: false, floor: 0, x: 3100 + i * 50, y: 3200 });
    return { P, N }; };
  const runSep = (on, put, T) => {
    const { P, N } = world(4242);
    const f = mkSep(on, put)(N, P, (x, y) => x < 15000, (x, y) => (x > 3400 && x < 3420), (nx, ny, ox, oy, fl) => (Math.floor(nx / 32) === 110 && Math.floor(ny / 32) !== Math.floor(oy / 32)), !!on);
    const trace = [];
    for (let t = 0; t < T; t++) {
      rs = 9000 + t;
      for (const p of P.values()) if (p.isNpc && (p.pid.charCodeAt(1) + t) % 5 === 0) { p.x += (rnd() - 0.5) * 70; p.y += (rnd() - 0.5) * 70; }   // 틱마다 몇이 버킷을 옮긴다
      f(1 / 30);
      let h = 0; for (const p of P.values()) h = (h * 31 + Math.round(p.x * 1e6) + Math.round(p.y * 1e6) * 7) % 1e15;
      trace.push(h);
    }
    return { P, trace };
  };
  const A = runSep(false, null, 300), B = runSep(true, null, 300);
  let pb = 0, tb = 0, moved = 0; const W0 = world(4242).P;
  for (const [k, p] of A.P) { const q = B.P.get(k); if (!Object.is(p.x, q.x) || !Object.is(p.y, q.y)) pb++; }
  for (let i = 0; i < A.trace.length; i++) if (A.trace[i] !== B.trace[i]) tb++;
  ok(pb === 0 && tb === 0, '㉒ ★서로 비키기 — 버킷 다시 쓰기 켬 = 끔(700몸 · 300틱 · 틱마다 좌표 해시 · 층 둘 · 캐러밴 고정체 · 사람 고정체 · 잠든 몸 · 벽·물 취소)', `몸 어긋남 ${pb} · 틱 어긋남 ${tb}`);
  // 자명 통과 금지 — 밀기가 실제로 일어났고 · 다 쓴 버킷을 안 비우면(쓴 목록에 안 적으면) 게이트가 문다
  { const { P } = world(4242); const f = mkSep(false)(new Set([...P.keys()].filter((k) => P.get(k).isNpc)), P, () => true, () => false, () => false, false); const x0 = [...P.values()].map((p) => p.x); f(1 / 30);
    moved = [...P.values()].filter((p, i) => p.x !== x0[i]).length; }
  const C = runSep(true, 'function _sepPut(G, k, p) { let c = G.get(k); if (!c) G.set(k, c = []); c.push(p); }', 60);
  let cb = 0; for (let i = 0; i < C.trace.length; i++) if (C.trace[i] !== A.trace[i]) cb++;
  ok(moved > 50 && cb > 0, '㉒ [자명 통과 금지] 한 틱에 실제로 밀린 몸이 있고 · 쓴 버킷을 비우지 않는 가짜(`_sepUsed` 에 안 적음)는 **갈린다**', `밀린 몸 ${moved} · 가짜 어긋난 틱 ${cb}/60`);
  { // ── ① 포장 오름 사건의 둘레 물음 — 켬 판은 같은 두 물음을 차례만 바꾼다(둘 다 읽기만 · '또는')
    const pv = codeOnly(body('_t566OnPaved'));
    const on = (pv.match(/if \(T676_STAMP\) \{ try \{ before = (.*?); \} catch/) || [])[1] || '', off = (pv.match(/else try \{ before = (.*?); \} catch/) || [])[1] || '';
    const terms = (e) => e.split(' || ').map((t) => t.trim()).sort().join(' | ');
    ok(on && off && on !== off && terms(on) === terms(off) && on.split(' || ').length === 2,
       '㉒ ① 포장 오름 둘레 — 켬 판은 끔 판의 두 물음을 **차례만** 바꾼다(같은 두 항의 또는 · 예외도 같은 `before = true`)', `${terms(on)}`);
    const VOC = fs.readFileSync(path.join(ROOT, 'server', 'villages.js'), 'utf8'), RD = fs.readFileSync(path.join(ROOT, 'server', 'roads.js'), 'utf8');
    const bodyOf = (src, name) => { const i = src.indexOf('function ' + name + '('); let d = 0; for (let k = src.indexOf('{', i); k < src.length; k++) { if (src[k] === '{') d++; else if (src[k] === '}' && !--d) return src.slice(i, k + 1); } return ''; };
    const pure = (b) => { const c = codeOnly(b); return !/\.(?:set|add|delete|clear|push|splice|pop|shift|unshift)\(/.test(c) && !/[\w$\]]\s*\.\s*[\w$]+\s*(?:[-+*\/|&]?=)(?!=)/.test(c) && !/\]\s*(?:[-+*\/|&]?=)(?!=)/.test(c) && !/\.[\w$]+\s*(?:\+\+|--)/.test(c); };   // 멤버 쓰기 · 넣기·빼기 0(지역 변수 대입은 된다)
    ok(!pure('function f(k) { S.paved.add(k); }') && !pure('function f(v) { v.hit = 1; }') && !pure('function f(a) { a[0] = 1; }') && pure('function f(x) { let any = false; any = true; return any; }'), '㉒ ① [자] 읽기만 판정이 멤버 쓰기·넣기를 문다(지역 대입은 통과)');
    ok(pure(bodyOf(VOC, 'villageOfCell')) && pure(bodyOf(RD, 'pavedNear')), '㉒ ① 두 물음(`villageOfCell` · `pavedNear`)은 **읽기만** 한다(대입·넣기·빼기 0 — 차례를 바꿔도 세계가 같다)');
  }
  console.log('    접점: T676_STAMP · isPositionActive · _isPositionActiveBM · _actRebuild · activeChunkKeys · sepNpcs · _sepPut · _sepUsed');
}

// =============================================================================
// ㉓ T689 — 틱마다 짓던 쓰레기를 같은 값으로(손잡이 `T689_GC` · 기본 끔) [T689 · 보고/T689_2026-10-11.md]
//   ⓐ 진짜 `Quadtree` 에서 빌린 배열 질의(`queryCircleScratch`) = 옛 질의(`queryCircle`) — 원소·**차례** 모두(바닥 술어는 첫 적중을 돌려준다)
//   ⓑ ⑨ 의 판(계단·낙하·게이지·HP 한 바퀴 · 받침 술어)을 손잡이 끔·켬으로 — 4,200틱 몸 해시 · 메시지 차례 같음
//   ⓒ 계단 측면 술어(제품 글자)를 빌린 칸 끔·켬으로 — 같은 답
//   ⓓ 글자: 끔 갈래가 옛 꼴 그대로(`for…of` · 새 객체) · 켬 갈래가 같은 몸통 함수를 부른다(어로 · 사람 저장 · 앞문 · 결정 문 · 이동 문 · 벽 술어)
//   ⚠⑳(걸음 커널 앞문)·⑨(한 바퀴)는 이 프로세스 env 를 따른다 — `T689_GC=1 node scripts/test-move-soa.js` 가 켬 갈래 전체를 다시 건다.
console.log('\n㉓ T689 — 틱마다 짓던 쓰레기를 같은 값으로(빌린 배열 · forEach · 빌린 칸) [T689]');
{
  const Quadtree = require(path.join(ROOT, 'server', 'quadtree.js'));
  const QT = Quadtree.Quadtree;   // `qtColl` 의 꼴(증분 판 아님 — zone.js `new Quadtree`)
  const qt = new QT(0, 0, 8192, 8192);
  let _q = 689; const rq = () => { _q = (Math.imul(_q, 1103515245) + 12345) >>> 0; return _q / 4294967296; };
  for (let i = 0; i < 6000; i++) { const ref = { id: i, x: Math.floor(rq() * 256) * 32 + (i % 3 ? 16 : 0), y: Math.floor(rq() * 256) * 32 + (i % 5 ? 16 : 32) }; qt.insert({ x: ref.x, y: ref.y, ref }); }
  let qn = 0, bad = 0, hits = 0, multi = 0;
  for (let i = 0; i < 20000; i++) {
    const cx = (i % 4 === 0) ? Math.floor(rq() * 256) * 32 : rq() * 8192, cy = (i % 4 === 0) ? Math.floor(rq() * 256) * 32 + 16 : rq() * 8192, r = [32, 64, 16, 48][i % 4];
    const a = qt.queryCircle(cx, cy, r), b = qt.queryCircleScratch(cx, cy, r);
    qn++; hits += a.length; if (a.length > 1) multi++;
    if (a.length !== b.length) { bad++; continue; }
    for (let k = 0; k < a.length; k++) if (a[k] !== b[k]) { bad++; break; }
  }
  ok(hits > 5000 && multi > 1000, '㉓ⓐ [상황] 질의가 실제로 여럿을 돌려줬다(한 칸에 둘 넘게 — 차례가 뜻을 갖는 판)', `질의 ${qn} · 적중 ${hits} · 둘 넘음 ${multi}`);
  ok(bad === 0, '㉓ⓐ ★★진짜 트리 — 빌린 배열 질의 = 옛 질의(원소 · 차례 · 길이)', `다른 질의 ${bad}/${qn}`);
  { let a = [], b = []; for (let k = 0; k < 4000 && a.length < 2; k++) { const x = rq() * 8192, y = rq() * 8192; a = qt.queryCircle(x, y, 96); b = qt.queryCircleScratch(x, y, 96).slice().reverse(); }
    ok(a.length > 1 && a.some((x, k) => x !== b[k]), '㉓ⓐ [자명 통과 금지] 차례만 뒤집은 가짜는 문다(같은 집합이어도)', `길이 ${a.length}`); }
  { const b1 = qt.queryCircleScratch(100, 100, 64), b2 = qt.queryCircleScratch(5000, 5000, 64);
    ok(b1 === b2, '㉓ⓐ 빌린 배열은 하나다(다음 질의가 덮는다 — 받는 쪽 고리 안 질의 0 인 자리에서만 쓴다)'); }
  // ⓑ ⑨ 판을 손잡이 끔·켬으로
  if (RUN9) {
    const g0 = GC9;
    GC9 = false; const A = RUN9.run({ stairs: true }, true);
    GC9 = true; const B = RUN9.run({ stairs: true }, true);
    GC9 = g0;
    const fd = RUN9.firstDiff(A.dig, B.dig);
    let md = 0; for (let t = 0; t < A.msgSeq.length; t++) if (A.msgSeq[t] !== B.msgSeq[t]) md++;
    ok(fd < 0 && md === 0, '㉓ⓑ ★★한 바퀴(몹 forEach · 몸 forEach · 받침 빌린 배열) 끔 = 켬 — 몸 360 + 몹 48 × 4,200틱 해시 · 메시지 **차례까지**', fd < 0 ? `메시지 다른 틱 ${md}` : `첫 다름 틱 ${fd}`);
  } else ok(false, '㉓ⓑ [전제] ⑨ 판을 다시 돌릴 손잡이가 없다');
  // ⓒ 계단 측면 술어 — 제품 글자 · 빌린 칸 끔·켬
  {
    //   ★[T1339] 손으로 적은 이름 목록(`new Function('BUILDING_SIZE', …)`) → `lib-cut-run`(원문 함수를 acorn 으로 잘라 · 자유 이름은 끔 쪽 기본 · 아래 넷만 준다)
    const CR = require('./lib-cut-run'), SS = CR.cut(path.join(ROOT, 'server', 'zone.js'), 'isBlockedByStairSide');
    const mk = (gc) => CR.run(SS, { BUILDING_SIZE: 32, cellOf: (x, y) => ({ cx: Math.floor(x / 32), cy: Math.floor(y / 32) }),
      findStairBuildingForCell: (cx, cy) => { const h = ((cx * 73856093) ^ (cy * 19349663)) >>> 0; if (h % 5) return null; return { stair: { id: 's' + (h % 7), floor: h % 2, data: { dir: ['N', 'S', 'E', 'W'][h % 4] } }, step: h % 3 }; },
      dirVecForCollider: (d) => (d === 'N' ? { x: 0, y: -1 } : d === 'S' ? { x: 0, y: 1 } : d === 'E' ? { x: 1, y: 0 } : { x: -1, y: 0 }), T689_GC: gc, _t689SOC: { cx: 0, cy: 0 }, _t689SNC: { cx: 0, cy: 0 } },
      ['isBlockedByStairSide']).isBlockedByStairSide;
    const f0 = mk(false), f1 = mk(true);
    let d = 0, blk = 0;
    for (let i = 0; i < 60000; i++) { const ox = rq() * 4000, oy = rq() * 4000, nx = ox + (rq() - 0.5) * 70, ny = oy + (rq() - 0.5) * 70, fl = i % 3;
      const a = f0(nx, ny, ox, oy, fl), b = f1(nx, ny, ox, oy, fl); if (a !== b) d++; if (a) blk++; }
    ok(SS.length > 300 && blk > 1000 && d === 0, '㉓ⓒ ★계단 측면 술어(제품 글자) — 빌린 칸 켬 = 새 객체 끔(6만 걸음 · 막힘이 실제로 나옴)', `막힘 ${blk} · 다른 답 ${d}`);
  }
  // ⓓ 글자 — 끔 갈래는 옛 꼴 그대로 · 켬 갈래는 같은 몸통을 부른다
  {
    const ps = body('_periodicSave'), wall = body('isBlockedByWall');
    //   ★★[T1339 · T1328 회부 2] 어로 · 걸음 커널 앞문 · 이동 문은 **글자 → 뜻**: 원문(acorn 으로 자름)을 끔 · 켬 둘로 돌려 몸통이 받은 몸의 **차례**를 견준다.
    //     종전 글자 핀(`for (const [, p] of players)` · `continue` 여덟)은 이동 문에 갈래 하나가 끼자(T1295) 깨졌다 — PM 이 손으로 "여덟" 으로 고쳤다(land1074).
    const CR = require('./lib-cut-run'), zf = path.join(ROOT, 'server', 'zone.js');
    const mkPl = () => { const m = new Map(); for (const [k, v] of [['n1', { isNpc: true }], ['h', { isNpc: true, handingOff: true }], ['cv', { isNpc: true, simCaravan: true }],
      ['pl', { isNpc: false, inputQueue: [{ vx: 1, vy: 0, seq: 1 }, { vx: 0, vy: 1, seq: 2 }] }], ['w', { isNpc: true, simWar: true }], ['pl0', { isNpc: false, inputQueue: [] }], ['n2', { isNpc: true }]])
      m.set(k, Object.assign({ id: k, x: 0, y: 0, vx: 0, vy: 0 }, v)); return m; };
    const order = (src, fnName, gc, one, call) => { const seen = []; const pl = mkPl();
      const R = CR.run(src, Object.assign({ T689_GC: gc, players: pl, _wwList: [], _wwSeq: [], _wwCode: [], _wwStill: [], _wwStill0: [], _wwStat: {}, _wwTC: {} }, { [one]: (p) => { seen.push(p.id); } }), [fnName]);
      call(R[fnName]); return seen; };
    { const fsrc = CR.cut(zf, '_fishPoll'), a = order(fsrc, '_fishPoll', false, '_fishPollOne', (f) => f(5)), b = order(fsrc, '_fishPoll', true, '_fishPollOne', (f) => f(5));
      ok(a.length === 7 && a.join() === b.join(), '㉓ⓓ 어로 — 끔 · 켬이 **같은 몸을 같은 차례로** 몸통(`_fishPollOne`)에 넘긴다(원문을 잘라 돌림)', `끔 ${a.join(',')} · 켬 ${b.join(',')}`); }
    ok(/T689_GC \? arr\.values\(\) : arr/.test(ps) && /const p = T689_GC \? _e : _e\[1\];/.test(ps), '㉓ⓓ 사람 저장 — 같은 차례(값만 · [키, 값]의 값) · 커서·조기 반환 그대로');
    { const wsrc = CR.cut(zf, '_wwPre'), a = order(wsrc, '_wwPre', false, '_wwPreOne', (f) => f(50)), b = order(wsrc, '_wwPre', true, '_wwPreOne', (f) => f(50));
      ok(a.length === 7 && a.join() === b.join(), '㉓ⓓ 걸음 커널 앞문 — 끔 · 켬이 같은 몸을 같은 차례로 몸통(`_wwPreOne`)에(원문을 잘라 돌림)', `끔 ${a.join(',')} · 켬 ${b.join(',')}`); }
    ok(/else \{ oc = \{ cx: _ocx, cy: _ocy \}; nc = \{ cx: _ncx, cy: _ncy \}; \}/.test(wall) && /oc = _t689WOC; nc = _t689WNC;/.test(wall), '㉓ⓓ 벽 술어 — 끔 새 객체 · 켬 빌린 칸(같은 네 수)');
    { const d1 = Z.slice(Z.indexOf('  const _decOne = (pid, _sL) => { do {'), Z.indexOf('  if (T1348_LOOP) {'));   // ★[T1348 ⓐ] 몸통이 거울 고리의 칸(`_sL`)을 받는다 · 순회 문 머리에 거울 갈래(같은 차례 — `test-t1348-loop` ⓐ ③)
      ok(d1.length > 500 && /\{ _stopAt = pid; break; \}/.test(d1) && /\} while \(false\); return _stopAt !== null; \};/.test(d1)
         && /else if \(T689_GC\) \{ let _decStop = false; npcs\.forEach\(\(pid\) => \{ if \(!_decStop && _decOne\(pid\)\) _decStop = true; \}\); \}\n  else for \(const pid of npcs\) if \(_decOne\(pid\)\) break;/.test(Z)
         && /for \(let i = 0; i < _P\.length; i\+\+\) \{ const pid = _P\[i\]; if \(pid === undefined\) continue;[^\n]*if \(_decOne\(pid, s\)\) break; \}/.test(Z),
         '㉓ⓓ 결정 문 — 몸통 글자 그대로(`do … while (false)` · `break` 가 `_stopAt` 을 세운다) · 끔 `for…of`+`break` · 켬 `forEach`+멈춤 깃발', `${d1.length}자`); }
    { //   이동 문 — `_moveOne` 선언과 그 뒤 차례 문(끔 `for…of` · 켬 `forEach`)을 잘라 돌린다. 몸마다 걸음(`movePlayerStep`)이 몇 번 · 어떤 차례로 불렸나:
      //     넘기는 중 · 캐러밴 · 전쟁 몸은 건너뛰고(그 몸에서 고리가 **안 끝난다** — 다음 몸이 걷는다) · 사람은 입력 수만큼 · 입력 없는 사람 0.
      let mv = null; try { mv = CR.inner(zf, null, '_moveOne', 1); } catch (e) { mv = null; }
      const walk = (gc, srcX) => { const seen = []; const pl = mkPl();
        const R = CR.run('function __mv() {\n' + srcX + '\n}', { T689_GC: gc, players: pl, movePlayerStep: (p) => { seen.push(p.id); }, _t1295Walk: () => false, _wwOn: false,
          _t316WalkAlways: () => true, isPositionActive: () => true, Body: { canSprint: () => false }, MoveModel: { stepMove: (v) => ({ vx: v.vx, vy: v.vy }) }, moveMultOf: () => 1,
          _streamWalkMul: () => 1, moveDt: 50, MOVE_PARAMS: { model: 'legacy' }, T1241_DES: false }, ['__mv']);
        R.__mv(); return seen; };
      const a = mv ? walk(false, mv) : [], b = mv ? walk(true, mv) : [];
      ok(!!mv && a.join() === 'n1,pl,pl,n2' && a.join() === b.join(),
         '㉓ⓓ 이동 문 — 끔 · 켬이 같은 몸을 같은 차례 · 같은 수로 걷게 한다(건너뛴 몸에서 고리가 안 끝난다 · 사람은 입력 수만큼 — 원문을 잘라 돌림)', `끔 ${a.join(',')} · 켬 ${b.join(',')}`);
      //   자명 통과 금지 — 켬 갈래가 차례를 뒤집으면(같은 몸 · 다른 차례) 문다
      const bad = mv ? walk(true, mv.replace('if (T689_GC) players.forEach(_moveOne);', 'if (T689_GC) [...players.values()].reverse().forEach(_moveOne);')) : [];
      ok(!!mv && bad.join() !== a.join(), '㉓ⓓ [자명 통과 금지] 켬 갈래 차례를 뒤집은 사본은 문다', bad.join(',')); }
    const nq = (Z.match(/qtColl \? \(T689_GC \? qtColl\.queryCircleScratch\(/g) || []).length;
    ok(nq === 4, '㉓ⓓ 빌린 배열 질의 자리 넷(벽 변 · 바닥 타일 · 울타리 · 받침) — 모두 받는 고리 안에서 다른 질의를 안 부른다', `${nq}자리`);
  }
  console.log('    접점: T689_GC · queryCircleScratch · _qrInto · _fishPollOne · _wwPreOne · _periodicSave · _decOne · _moveOne · isBlockedByWall · isBlockedByStairSide');
}

console.log(`\n=== 결과: ${pass} PASS / ${fail} FAIL ===\n`);
process.exit(fail ? 1 : 0);
