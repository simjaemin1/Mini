#!/usr/bin/env node
// @regress
// @bait 3
// === scripts/test-t2194-diag-slide.js — 키 하나(화면 곧은 쪽 = 세계 두 축 입력) 걸음도 나무 줄기에서 멎지 않고 접선으로 비껴 간다 (T2194 · PM 결정 · 손잡이 없음 · 되돌림 = 있는 `T194_SLIDE=0`) ==========
// ★왜 [지시 T2194 · T2190 브라우저] 키 W 만 쥔 손님 두 판이 다 숲 줄기에 멎었다(0/2) — T194 접선 갈래는 한 축 입력에서만 돌고,
//   두 축이 다 막히면(줄기를 대각으로 받음) 두 성분을 다 버려 섰다. 고침: 이 틱 걸음이 0 이 된 때만 막은 줄기의 접선으로 같은 길이(`MoveModel.treeTangent`).
// 판(제품 글자 그대로 — 서버 `movePlayerStep` 의 나무 덩이 · 클라 `predictStep` 의 나무 덩이를 파일에서 잘라 같은 나무 · 같은 벽 · 같은 입력으로 돌린다):
//   ① 줄기 하나 × 여덟 쪽(화면 곧은 넷 = 세계 대각 · 화면 대각 넷 = 세계 한 축) × 옆 어긋남 여섯 — 멎지 않고 지나감(60틱 동안 멈춘 틱 0 · 가던 쪽으로 줄기 너머)
//   ② 줄기 둘 사이(몸이 지날 틈 있음) × 여덟 쪽 — 지나감 · 끼어 떨지 않음(옆 걸음 부호가 두 번 넘게 뒤집히지 않음 · 뒤로 가는 틱 0)
//      틈 없는 줄기 둘 — 서되(종전) 떨지 않음
//   ③ 줄기 한가운데 정면(옆 어긋남 0) × 여덟 쪽 — 한 축 T194 와 같은 고름(반지름의 왼쪽 수직)으로 비껴 감 · 떨지 않음
//   ④ 줄기 곁 벽 — 벽을 뚫지 않음(어느 틱도 벽 너머 0) · 접선이 벽으로 가면 종전대로 섬 · 반대 키로 걸어 나옴(끼임 없음)
//   ⑤ 서버 자리 = 클라 예측 자리 — ① ~ ④ 모든 틱 바이트 같음
//   ⑥ 입력 없는 몸(NPC · 짐승 — `inp` 없음)은 고침 줄을 뺀 덩이와 모든 틱 바이트 같음
//   ⑦ `T194_SLIDE=0`(slide 끔)이면 고침 줄을 뺀 덩이와 모든 틱 바이트 같음(종전 바이트) · 두 축 입력은 종전대로 섬
// 미끼: ㉠ 서버 고침 줄 끔 → ① 빨강 · ⑤ 빨강 · ㉡ 클라 고침 줄 끔 → ⑤ 빨강 · ㉢ 접선 "가던 쪽" 고름 뺌 → ①/② 빨강(되돌아 떪)
'use strict';
const path = require('path');
const fs = require('fs');
const LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..');
const ZSRC = fs.readFileSync(path.join(ROOT, 'server', 'zone.js'), 'utf8');
const CSRC = fs.readFileSync(path.join(ROOT, 'public', 'client', '31-m-move.js'), 'utf8');
const MMFILE = path.join(ROOT, 'public', 'move-model.js');
const MSRC = fs.readFileSync(MMFILE, 'utf8');

let pass = 0, fail = 0;
function ok(c, label, detail) { if (c) { pass++; console.log('  ✓ ' + label + (detail ? '  — ' + detail : '')); } else { fail++; console.log('  ✗ ' + label + (detail ? '  — ' + detail : '')); } }

// 덩이 자르기 — 시작 글자부터 짝 맞는 `}` 까지
function block(src, head) {
  const i = src.indexOf(head);
  if (i < 0 || src.indexOf(head, i + 1) >= 0) throw new Error('덩이 머리 ' + (i < 0 ? '없음' : '둘') + ': ' + head.slice(0, 50));
  let d = 0, j = src.indexOf('{', i + head.length - 1);
  for (let k = j; k < src.length; k++) {
    const ch = src[k];
    if (ch === '{') d++; else if (ch === '}') { d--; if (d === 0) return src.slice(i, k + 1); }
  }
  throw new Error('덩이 끝 없음');
}
const S_HEAD = 'if (pf === 0 && !isBlockedByTree(p.x, p.y)) {';
const C_HEAD = 'if (trees && !clientIsBlockedByTree(myAbsPredicted.x, myAbsPredicted.y, trees)) {';
const S_FIX = 'if (!_slid && MOVE_PARAMS.slide && inp && inp.vx && inp.vy && nx === p.x && ny === p.y) {';
const C_FIX = 'if (!_slid && _moveParams.slide && wx && wy && nx === myAbsPredicted.x && ny === myAbsPredicted.y) {';
const MM_PICK = 'if (tx * dx + ty * dy < -1e-9 * L) { tx = -tx; ty = -ty; }';
const SB = block(ZSRC, S_HEAD), CB = block(CSRC, C_HEAD);
const SB_OLD = SB.replace(block(SB, S_FIX), ''), CB_OLD = CB.replace(block(CB, C_FIX), '');

function loadMM(src) { const m = { exports: {} }; new Function('module', 'exports', 'window', 'self', 'globalThis', src)(m, m.exports, undefined, undefined, {}); return m.exports; }
const MM = loadMM(MSRC);

// 나무 · 벽 술어(서버 `treeBlockerAt` · 클라 `clientTreeBlockerAt` 과 같은 식 — 반지름 = min(r, 9) + 6 · 바위 14 + 6)
const PLAYER_BODY_R = 6, TRUNK_COLLIDER_MAX = 9, ROCK_COLLIDER_R = 14;
function blockerAt(trees, x, y) {
  for (const t of trees) {
    const tr = t.rock ? ROCK_COLLIDER_R : Math.min(t.r, TRUNK_COLLIDER_MAX);
    if (Math.hypot(t.tx - x, t.ty - y) < tr + PLAYER_BODY_R) return { x: t.tx, y: t.ty, R: tr + PLAYER_BODY_R };
  }
  return null;
}
function mkServer(src, mm) {
  const f = new Function('p', 'inp', 'nx', 'ny', 'pf', 'trace', 'MOVE_PARAMS', 'MoveModel', 'isBlockedByTree', 'treeBlockerAt', 'isBlockedByWall', src + '\nreturn [nx, ny];');
  return (W, x, y, nx, ny, inp, slide) => f({ x, y }, inp, nx, ny, 0, null, { slide }, mm,
    (a, b) => !!blockerAt(W.trees, a, b), (a, b) => blockerAt(W.trees, a, b), (a, b, c, d) => W.wall(a, b, c, d));
}
function mkClient(src, mm) {
  const f = new Function('myAbsPredicted', 'nx', 'ny', 'wx', 'wy', 'trees', '_moveParams', 'MoveModel', 'clientIsBlockedByTree', 'clientTreeBlockerAt', 'clientIsBlockedByWall', 'myFloor', src + '\nreturn [nx, ny];');
  return (W, x, y, nx, ny, inp, slide) => f({ x, y }, nx, ny, inp ? inp.vx : 0, inp ? inp.vy : 0, W.trees, { slide }, mm,
    (a, b, t) => !!blockerAt(t, a, b), (a, b, t) => blockerAt(t, a, b), (a, b, c, d) => W.wall(a, b, c, d), 0);
}
const SRV = mkServer(SB, MM), CLI = mkClient(CB, MM), SRV_OLD = mkServer(SB_OLD, MM), CLI_OLD = mkClient(CB_OLD, MM);

// 걸음: 입력 쪽(세계) 단위 벡터 × 3.2 px/틱(64 px/s · 20 Hz) — 벽은 덩이 밖 축별 세 줄(서버 · 클라 같은 글)을 그대로 흉내
const STEP = 3.2;
function walk(W, step, x0, y0, ux, uy, n, opt) {
  opt = opt || {};
  const L = Math.hypot(ux, uy), dx = ux / L * STEP, dy = uy / L * STEP;
  const inp = opt.noInp ? undefined : { vx: ux / L, vy: uy / L };
  let x = x0, y = y0; const tr = [[x, y]];
  for (let i = 0; i < n; i++) {
    let nx = x + dx, ny = y + dy;
    if (W.wall(nx, y, x, y)) nx = x;
    if (W.wall(x, ny, x, y)) ny = y;
    if (W.wall(nx, ny, x, y)) { nx = x; ny = y; }
    if (!blockerAt(W.trees, x, y)) [nx, ny] = step(W, x, y, nx, ny, inp, opt.slide !== false);
    x = nx; y = ny; tr.push([x, y]);
  }
  return tr;
}
function judge(tr, ux, uy) {
  const L = Math.hypot(ux, uy), ex = ux / L, ey = uy / L;
  let stops = 0, back = 0, flips = 0, lastS = 0;
  for (let i = 1; i < tr.length; i++) {
    const mx = tr[i][0] - tr[i - 1][0], my = tr[i][1] - tr[i - 1][1];
    if (mx === 0 && my === 0) { stops++; continue; }
    if (mx * ex + my * ey < -1e-9) back++;
    const lat = -mx * ey + my * ex;
    if (Math.abs(lat) > 0.05) { const s = Math.sign(lat); if (lastS && s !== lastS) flips++; lastS = s; }
  }
  const prog = (tr[tr.length - 1][0] - tr[0][0]) * ex + (tr[tr.length - 1][1] - tr[0][1]) * ey;
  return { stops, back, flips, prog: +prog.toFixed(2) };
}
const same = (a, b) => a.length === b.length && a.every((p, i) => p[0] === b[i][0] && p[1] === b[i][1]);

// 여덟 쪽(세계 입력) — 화면 곧은 넷: W(−1,−1) · D(1,−1) · S(1,1) · A(−1,1) / 화면 대각 넷: 세계 한 축(±1,0) · (0,±1)
const DIRS = [['W', -1, -1], ['D', 1, -1], ['S', 1, 1], ['A', -1, 1], ['W+D', 0, -1], ['D+S', 1, 0], ['S+A', 0, 1], ['A+W', -1, 0]];
const NOWALL = () => false;
const CX = 1000.5, CY = 2000.25;   // 줄기 중심(정수 아님 — 바이트 견줌이 우연히 같지 않게)
function start(ux, uy, off, back) {   // 줄기에서 back px 뒤 · 옆으로 off px
  const L = Math.hypot(ux, uy), ex = ux / L, ey = uy / L;
  return [CX - ex * back - ey * off, CY - ey * back + ex * off];
}
const N = 60;   // 60틱 = 192 px
const ALL = [];   // ⑤ ⑥ ⑦ 이 다시 도는 판들
function run(tag, W, ux, uy, x0, y0) { const s = walk(W, SRV, x0, y0, ux, uy, N), c = walk(W, CLI, x0, y0, ux, uy, N); ALL.push({ tag, W, ux, uy, x0, y0, s, c }); return s; }

console.log('① 줄기 하나 × 여덟 쪽 × 옆 어긋남 여섯');
{
  const W = { trees: [{ tx: CX, ty: CY, r: 20 }], wall: NOWALL };
  for (const [nm, ux, uy] of DIRS) {
    const rs = [];
    for (const off of [-13, -8, -3, 3, 8, 13]) { const [x0, y0] = start(ux, uy, off, 40); rs.push(judge(run('①' + nm + off, W, ux, uy, x0, y0), ux, uy)); }
    ok(rs.every((r) => r.stops === 0 && r.back === 0 && r.flips <= 1 && r.prog > 150), `${nm}(${ux},${uy}) 여섯 다 지나감 · 멈춘 틱 0 · 뒤로 0`, rs.map((r) => `${r.prog}/${r.stops}/${r.flips}`).join(' '));
  }
  const rk = { trees: [{ tx: CX, ty: CY, rock: 1 }], wall: NOWALL };
  const rs = DIRS.slice(0, 4).map(([, ux, uy]) => { const [x0, y0] = start(ux, uy, 5, 40); return judge(run('①바위', rk, ux, uy, x0, y0), ux, uy); });
  ok(rs.every((r) => r.stops === 0 && r.prog > 150), '바위(반지름 14 + 6)도 화면 곧은 넷 다 지나감', rs.map((r) => `${r.prog}/${r.stops}`).join(' '));
}

console.log('② 줄기 둘 사이');
for (const [gapNm, sep, through] of [['틈 있음(중심 사이 38 px · 몸 지날 틈 8)', 38, true], ['틈 없음(중심 사이 26 px)', 26, false]]) {
  for (const [nm, ux, uy] of DIRS) {
    const L = Math.hypot(ux, uy), ex = ux / L, ey = uy / L;
    const W = { trees: [{ tx: CX - ey * sep / 2, ty: CY + ex * sep / 2, r: 20 }, { tx: CX + ey * sep / 2, ty: CY - ex * sep / 2, r: 20 }], wall: NOWALL };
    const rs = [-2, 0.7, 3].map((off) => { const [x0, y0] = start(ux, uy, off, 40); return judge(run('②' + sep + nm + off, W, ux, uy, x0, y0), ux, uy); });
    if (through) ok(rs.every((r) => r.back === 0 && r.flips <= 2 && r.prog > 150), `${gapNm} ${nm} 지나감 · 떨지 않음`, rs.map((r) => `${r.prog}/${r.stops}/${r.flips}`).join(' '));
    else ok(rs.every((r) => r.back === 0 && r.flips <= 2), `${gapNm} ${nm} 떨지 않음(서거나 돌아 감)`, rs.map((r) => `${r.prog}/${r.stops}/${r.flips}`).join(' '));
  }
}

console.log('③ 줄기 한가운데 정면');
{
  const W = { trees: [{ tx: CX, ty: CY, r: 20 }], wall: NOWALL };
  for (const [nm, ux, uy] of DIRS) {
    const [x0, y0] = start(ux, uy, 0, 40);
    const tr = run('③' + nm, W, ux, uy, x0, y0), r = judge(tr, ux, uy);
    // 한 축 T194 의 고름 = 반지름 (rx, ry) 의 수직 (−ry, rx) — 정면이면 가던 쪽과 곱이 0 이라 그대로 = 이 판의 옆 부호 −1(여덟 쪽 다 같아야 함)
    const L = Math.hypot(ux, uy), ex = ux / L, ey = uy / L;
    const firstLat = (() => { for (let i = 1; i < tr.length; i++) { const mx = tr[i][0] - tr[i - 1][0], my = tr[i][1] - tr[i - 1][1]; const lat = -mx * ey + my * ex; if (Math.abs(lat) > 0.05) return Math.sign(lat); } return 0; })();
    ok(r.stops === 0 && r.back === 0 && r.flips <= 1 && r.prog > 150 && firstLat === -1, `${nm} 정면 — (−ry, rx) 쪽으로 비껴 지나감(한 축 T194 와 같은 고름)`, `${r.prog}/${r.stops}/${r.flips} · 첫 옆 ${firstLat}`);
  }
}

console.log('④ 줄기 곁 벽');
{
  // 벽 = x ≥ WX 칸(울타리처럼 그 칸에 못 들어감). 줄기는 벽에서 몸 하나 안쪽.
  const WX = CX + 18;
  const wall = (nx, ny, ox, oy) => nx >= WX && ox < WX;
  const W = { trees: [{ tx: CX, ty: CY, r: 20 }], wall };
  let pen = 0; const rs = [];
  for (const [nm, ux, uy] of DIRS) for (const off of [-8, -3, 3, 8]) {
    const [x0, y0] = start(ux, uy, off, 40);
    if (x0 >= WX) continue;
    const tr = run('④' + nm + off, W, ux, uy, x0, y0);
    pen += tr.filter((p) => p[0] >= WX).length;
    const r = judge(tr, ux, uy); rs.push(r);
    if (r.stops) {   // 섰으면 반대 키로 걸어 나온다
      const end = tr[tr.length - 1], out = walk(W, SRV, end[0], end[1], -ux, -uy, 20), ro = judge(out, -ux, -uy);
      if (!(ro.prog > 30)) pen += 1000;
    }
  }
  ok(pen === 0, '벽 너머 틱 0 · 선 자리에서 반대 키로 걸어 나옴(끼임 없음)', `판 ${rs.length} · 선 판 ${rs.filter((r) => r.stops).length} · 떪 ${rs.filter((r) => r.flips > 2 || r.back).length}`);
  ok(rs.every((r) => r.flips <= 2 && r.back === 0), '벽 곁에서 떨지 않음 · 뒤로 0');
}

console.log('⑤ 서버 자리 = 클라 예측 자리');
{
  const bad = ALL.filter((r) => !same(r.s, r.c));
  ok(ALL.length > 100 && bad.length === 0, `모든 판 모든 틱 바이트 같음(판 ${ALL.length})`, bad.slice(0, 3).map((r) => r.tag).join(' '));
  ok(SB.includes('MoveModel.treeTangent(') && CB.includes('MoveModel.treeTangent('), '서버 · 클라 둘 다 같은 함수 `MoveModel.treeTangent` 를 부름');
}

console.log('⑥ 입력 없는 몸(NPC · 짐승)');
{
  const bad = ALL.filter((r) => !same(walk(r.W, SRV, r.x0, r.y0, r.ux, r.uy, N, { noInp: true }), walk(r.W, SRV_OLD, r.x0, r.y0, r.ux, r.uy, N, { noInp: true })));
  ok(bad.length === 0, `inp 없음 = 고침 줄 뺀 덩이(판 ${ALL.length} 모든 틱)`, bad.slice(0, 3).map((r) => r.tag).join(' '));
}

console.log('⑦ T194_SLIDE=0');
{
  const bad = ALL.filter((r) => !same(walk(r.W, SRV, r.x0, r.y0, r.ux, r.uy, N, { slide: false }), walk(r.W, SRV_OLD, r.x0, r.y0, r.ux, r.uy, N, { slide: false }))
    || !same(walk(r.W, CLI, r.x0, r.y0, r.ux, r.uy, N, { slide: false }), walk(r.W, CLI_OLD, r.x0, r.y0, r.ux, r.uy, N, { slide: false })));
  ok(bad.length === 0, `slide 끔 = 고침 줄 뺀 덩이(서버 · 클라 · 판 ${ALL.length} 모든 틱 · 종전 바이트)`, bad.slice(0, 3).map((r) => r.tag).join(' '));
  const W = { trees: [{ tx: CX, ty: CY, r: 20 }], wall: NOWALL };
  const [x0, y0] = start(-1, -1, 3, 40);
  const r = judge(walk(W, SRV, x0, y0, -1, -1, N, { slide: false }), -1, -1);
  ok(r.stops > 30, 'slide 끔이면 키 W 는 종전대로 줄기에 섬', `멈춘 틱 ${r.stops}`);
  // 종전(고침 전) 덩이 + slide 켬 = 키 W 가 섬 — 고친 것이 바로 이것
  const o = judge(walk(W, SRV_OLD, x0, y0, -1, -1, N), -1, -1);
  ok(o.stops > 30, '고침 줄 뺀 덩이(slide 켬)는 키 W 가 섬 — T2190 브라우저 0/2 의 뿌리', `멈춘 틱 ${o.stops}`);
}

console.log('\n미끼');
{
  const W1 = { trees: [{ tx: CX, ty: CY, r: 20 }], wall: NOWALL };
  const probe = (S, C) => {
    let stops = 0, diff = 0, bad = 0;
    for (const [, ux, uy] of DIRS) for (const off of [-8, 3, 0]) {
      const [x0, y0] = start(ux, uy, off, 40);
      const s = walk(W1, S, x0, y0, ux, uy, N), c = walk(W1, C, x0, y0, ux, uy, N), r = judge(s, ux, uy);
      stops += r.stops; if (!same(s, c)) diff++; if (r.back || r.flips > 2 || r.prog < 150) bad++;
    }
    return { stops, diff, bad };
  };
  const B1 = LB.swap(SB, S_FIX, 'if (false) {'), M1 = probe(mkServer(B1.src, MM), CLI);
  ok(B1.n === 1 && M1.stops > 0 && M1.diff > 0, '미끼 ㉠ — 바꾼 자리 1곳(서버 고침 줄 끔) → ① 빨강(섬) · ⑤ 빨강(서버 ≠ 클라)', `${B1.n} · 멈춘 틱 ${M1.stops} · 어긋난 판 ${M1.diff}`);
  const B2 = LB.swap(CB, C_FIX, 'if (false) {'), M2 = probe(SRV, mkClient(B2.src, MM));
  ok(B2.n === 1 && M2.diff > 0, '미끼 ㉡ — 바꾼 자리 1곳(클라 고침 줄 끔) → ⑤ 빨강(서버 ≠ 클라)', `${B2.n} · 어긋난 판 ${M2.diff}`);
  const B3 = LB.swap(MSRC, MM_PICK, ''), MM3 = loadMM(B3.src);
  const M3 = probe(mkServer(SB, MM3), mkClient(CB, MM3));
  ok(B3.n === 1 && M3.bad > 0, '미끼 ㉢ — 바꾼 자리 1곳(접선 "가던 쪽" 고름 뺌) → ①/③ 빨강(되돌아 감 · 떪)', `${B3.n} · 나쁜 판 ${M3.bad}`);
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
