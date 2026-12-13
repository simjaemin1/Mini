#!/usr/bin/env node
// @regress
// @bait 5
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
const S_FIX2 = 'if (MOVE_PARAMS.slide && inp && (inp.vx || inp.vy)) {';   // ★[T2201] 덩이 바깥 돌기
const C_FIX2 = 'if (_moveParams.slide && (wx || wy)) {';
const SB = block(ZSRC, S_HEAD), CB = block(CSRC, C_HEAD);
//   종전 덩이 = T2194 · T2201 고침 줄 둘 다 뺀 것(T194 까지) · T2194 덩이 = T2201 만 뺀 것
const SB_OLD = SB.replace(block(SB, S_FIX), '').replace(block(SB, S_FIX2), ''), CB_OLD = CB.replace(block(CB, C_FIX), '').replace(block(CB, C_FIX2), '');
const SB_94 = SB.replace(block(SB, S_FIX2), ''), CB_94 = CB.replace(block(CB, C_FIX2), '');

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
// 몸 둘레 ±40 상자 목록(서버 `_t2201TreesNear` · 클라 `clientNearbyTrees` 와 같은 상자 · 같은 R 식)
function near40(trees, x, y) { return trees.filter((t) => !(Math.abs(t.tx - x) > 40 || Math.abs(t.ty - y) > 40)); }
// 걸음 함수는 판마다 상태 `st` 를 쥔다 — 서버 몸 `st.p`(덩이 기억 `p._t2201Mem` 이 거기 붙음) · 클라 기억 `st.mem`
function mkServer(src, mm) {
  const f = new Function('p', 'inp', 'nx', 'ny', 'pf', 'trace', 'MOVE_PARAMS', 'MoveModel', 'isBlockedByTree', 'treeBlockerAt', 'isBlockedByWall', '_t2201TreesNear', src + '\nreturn [nx, ny];');
  return (W, st, x, y, nx, ny, inp, slide) => { st.p = st.p || {}; st.p.x = x; st.p.y = y;
    return f(st.p, inp, nx, ny, 0, null, { slide }, mm, (a, b) => !!blockerAt(W.trees, a, b), (a, b) => blockerAt(W.trees, a, b), (a, b, c, d) => W.wall(a, b, c, d),
      (a, b) => near40(W.trees, a, b).map((t) => ({ x: t.tx, y: t.ty, R: (t.rock ? ROCK_COLLIDER_R : Math.min(t.r, TRUNK_COLLIDER_MAX)) + PLAYER_BODY_R }))); };
}
function mkClient(src, mm) {
  const f = new Function('myAbsPredicted', 'nx', 'ny', 'wx', 'wy', 'trees', '_moveParams', 'MoveModel', 'clientIsBlockedByTree', 'clientTreeBlockerAt', 'clientIsBlockedByWall', 'myFloor', '_t2201Mem', 'ROCK_COLLIDER_R', 'TRUNK_COLLIDER_MAX', 'PLAYER_BODY_R', src + '\nreturn [nx, ny, _t2201Mem];');
  return (W, st, x, y, nx, ny, inp, slide) => { const r = f({ x, y }, nx, ny, inp ? inp.vx : 0, inp ? inp.vy : 0, near40(W.trees, x, y), { slide }, mm,
    (a, b, t) => !!blockerAt(t, a, b), (a, b, t) => blockerAt(t, a, b), (a, b, c, d) => W.wall(a, b, c, d), 0, st.mem || null, ROCK_COLLIDER_R, TRUNK_COLLIDER_MAX, PLAYER_BODY_R);
    st.mem = r[2]; return [r[0], r[1]]; };
}
const SRV = mkServer(SB, MM), CLI = mkClient(CB, MM), SRV_OLD = mkServer(SB_OLD, MM), CLI_OLD = mkClient(CB_OLD, MM), SRV_94 = mkServer(SB_94, MM);

// 걸음: 입력 쪽(세계) 단위 벡터 × 3.2 px/틱(64 px/s · 20 Hz) — 벽은 덩이 밖 축별 세 줄(서버 · 클라 같은 글)을 그대로 흉내
const STEP = 3.2;
function walk(W, step, x0, y0, ux, uy, n, opt) {
  opt = opt || {};
  const L = Math.hypot(ux, uy), dx = ux / L * STEP, dy = uy / L * STEP;
  const inp = opt.noInp ? undefined : { vx: ux / L, vy: uy / L };
  let x = x0, y = y0; const tr = [[x, y]]; const st = {};
  for (let i = 0; i < n; i++) {
    let nx = x + dx, ny = y + dy;
    if (W.wall(nx, y, x, y)) nx = x;
    if (W.wall(x, ny, x, y)) ny = y;
    if (W.wall(nx, ny, x, y)) { nx = x; ny = y; }
    if (!blockerAt(W.trees, x, y)) [nx, ny] = step(W, st, x, y, nx, ny, inp, opt.slide !== false);
    x = nx; y = ny; tr.push([x, y]);
  }
  return tr;
}
function judge(tr, ux, uy) {
  const L = Math.hypot(ux, uy), ex = ux / L, ey = uy / L;
  let stops = 0, back = 0, flips = 0, lastS = 0, backLen = 0, cum = 0, best = 0, rapid = 0, lastF = -99;
  for (let i = 1; i < tr.length; i++) {
    const mx = tr[i][0] - tr[i - 1][0], my = tr[i][1] - tr[i - 1][1];
    if (mx === 0 && my === 0) { stops++; continue; }
    const pr = mx * ex + my * ey; if (pr < -1e-9) back++;
    cum += pr; if (cum > best) best = cum; if (best - cum > backLen) backLen = best - cum;   // 가장 앞선 자리에서 뒤로 물러난 가장 큰 길이
    const lat = -mx * ey + my * ex;
    if (Math.abs(lat) > 0.05) { const s = Math.sign(lat); if (lastS && s !== lastS) { flips++; if (i - lastF <= 4) rapid++; lastF = i; } lastS = s; }   // rapid = 4틱 안에 다시 뒤집힘(제자리 떪)
  }
  // dither = 제자리 떪: 8틱 동안 틱마다 움직였는데(선 틱 없음) 8틱 앞 자리에서 한 걸음(3.2 px)도 못 벗어난 창 수
  let dither = 0;
  for (let i = 8; i < tr.length; i++) { let movedAll = true; for (let j = i - 7; j <= i; j++) if (tr[j][0] === tr[j - 1][0] && tr[j][1] === tr[j - 1][1]) { movedAll = false; break; }
    if (movedAll && Math.hypot(tr[i][0] - tr[i - 8][0], tr[i][1] - tr[i - 8][1]) < STEP) dither++; }
  const prog = (tr[tr.length - 1][0] - tr[0][0]) * ex + (tr[tr.length - 1][1] - tr[0][1]) * ey;
  return { stops, back, flips, rapid, dither, prog: +prog.toFixed(2), backLen: +backLen.toFixed(2) };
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
    else ok(rs.every((r) => r.stops === 0 && r.flips <= 2 && r.prog > 150 && r.backLen <= 15), `${gapNm} ${nm} ★[T2201] 붙은 덩이 바깥을 돌아 지나감 · 선 틱 0 · 떪 0 · 물러남 ≤ 15`, rs.map((r) => `${r.prog}/${r.stops}/${r.flips}/${r.backLen}`).join(' '));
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

console.log('⑧ ★[T2201] 실제 붙은 쌍(임업1 둘레 · `scripts/t2194-pairs.json`) × 여덟 쪽 × 어긋남 셋');
{
  const PJ = JSON.parse(fs.readFileSync(path.join(__dirname, 't2194-pairs.json'), 'utf8'));
  let runs = 0, stuck = 0, jit = 0, backMax = 0, slow = 0, pass94 = 0, longWay = 0; const backs = []; const badT = []; let uTurn = 0;
  PJ.pairs.forEach((pr, pi) => {
    const W = { trees: pr.near.map(([x, y, R]) => (R >= 20 ? { tx: CX + x, ty: CY + y, rock: 1 } : { tx: CX + x, ty: CY + y, r: R - PLAYER_BODY_R })), wall: NOWALL };
    for (const [nm, ux, uy] of DIRS) for (const off of [-4, 0.5, 4]) {
      let back = 46, x0, y0; do { [x0, y0] = start(ux, uy, off, back); back += 4; } while (blockerAt(W.trees, x0, y0) && back < 120);
      if (blockerAt(W.trees, x0, y0)) continue;
      const tr = run('⑧' + pi + nm + off, W, ux, uy, x0, y0), r = judge(tr, ux, uy); runs++;
      if (r.stops) { stuck++; if (badT.length < 4) badT.push(`${pi}${nm}${off}:선${r.stops}`); }
      if (r.dither >= 3) { jit++; if (badT.length < 4) badT.push(`${pi}${nm}${off}:떪${r.dither}`); }
      if (r.dither > 0 && r.dither < 3) uTurn++;
      if (r.flips > 2) longWay++;
      if (r.backLen > backMax) backMax = r.backLen; backs.push(r.backLen);
      if (r.prog < 100) slow++;
      if (!judge(walk(W, SRV_94, x0, y0, ux, uy, N), ux, uy).stops) pass94++;
    }
  });
  ok(runs > 2500 && stuck === 0, `실제 쌍 ${PJ.pairs.length} × 여덟 쪽 × 셋 = ${runs}판 선 판 0`, `선 ${stuck} · 떪 ${jit} · 덜 감(<100 px) ${slow} · 고치기 전(T2194 까지) 안 선 판 ${pass94}/${runs} · ${badT.join(' ')}`);
  ok(jit === 0, `떪 0(틱마다 움직이는데 8틱 동안 한 걸음도 못 벗어난 창이 셋 넘는 판 0 — 제자리 떪)`, `${jit} · 주머니에 들었다 한 번 돌아 나온 판(창 1 ~ 2) ${uTurn} · 덩이를 크게 돌아 옆 부호가 세 번 넘게 바뀐 판 ${longWay}(판마다 지나감)`);
  const b15 = backs.filter((b) => b > 15).length;
  ok(backMax <= 30, `가장 앞선 자리에서 뒤로 물러난 길이 ≤ 줄기 지름 30(주머니 꼴 덩이는 입구까지 뒤로 나와야 함)`, `가장 큰 것 ${backMax} · 반지름 15 넘은 판 ${b15}/${runs}`);
}

console.log('⑨ ★[T2201] 지어낸 셋 덩이(V · 줄 · 굽은 줄) × 여덟 쪽 × 어긋남 셋');
{
  const SHAPES = { V: [[-14, -6], [0, 6], [14, -6]], 줄: [[-24, 0], [-2, 0], [20, 0]], 굽음: [[-20, -8], [0, 0], [16, 10]], 넷: [[-20, 0], [-2, 5], [16, 0], [-2, -16]] };
  for (const [sn, pts] of Object.entries(SHAPES)) {
    const rs = [];
    for (const [nm, ux, uy] of DIRS) {
      const L = Math.hypot(ux, uy), ex = ux / L, ey = uy / L;   // 모양을 가던 쪽 기준 자리로(첫 칸 = 옆 · 둘째 칸 = 앞)
      const W = { trees: pts.map(([a, b]) => ({ tx: CX - ey * a + ex * b, ty: CY + ex * a + ey * b, r: 20 })), wall: NOWALL };
      for (const off of [-3, 0.5, 3]) { const [x0, y0] = start(ux, uy, off, 50); rs.push(judge(run('⑨' + sn + nm + off, W, ux, uy, x0, y0), ux, uy)); }
    }
    ok(rs.every((r) => r.stops === 0 && r.dither === 0 && r.prog > 120 && r.backLen <= 15), `${sn} 덩이 스물넷 판 — 선 틱 0 · 떪 0 · 지나감 · 물러남 ≤ 15`, `선 ${rs.filter((r) => r.stops).length} · 떪 ${rs.filter((r) => r.dither).length} · 덜 감 ${rs.filter((r) => r.prog <= 120).length} · 물러남 최대 ${Math.max(...rs.map((r) => r.backLen))}`);
  }
}

console.log('⑩ ★[T2201] 벽 곁 덩이');
{
  const WX = CX + 22;
  const wall = (nx, ny, ox, oy) => nx >= WX && ox < WX;
  let pen = 0, n = 0, stopN = 0, jit = 0;
  for (const [, ux, uy] of DIRS) {
    const L = Math.hypot(ux, uy), ex = ux / L, ey = uy / L;
    const W = { trees: [[-13, 0], [13, 0]].map(([a, b]) => ({ tx: CX - ey * a + ex * b, ty: CY + ex * a + ey * b, r: 20 })), wall };
    for (const off of [-3, 0.5, 3]) { const [x0, y0] = start(ux, uy, off, 45); if (x0 >= WX) continue; const tr = run('⑩' + ux + uy + off, W, ux, uy, x0, y0); n++;
      pen += tr.filter((q) => q[0] >= WX).length; const r = judge(tr, ux, uy); if (r.stops) stopN++; if (r.dither) jit++; }
  }
  ok(n > 0 && pen === 0 && jit === 0, `벽 너머 틱 0 · 떪 0(판 ${n} · 벽에 막혀 종전대로 선 판 ${stopN})`, `벽 너머 ${pen} · 떪 ${jit}`);
}

console.log('⑪ ★[T2201] 되감기 — 서버가 k 틱 늦게 ack(위치 · 덩이 기억 selfSide · 마지막 ack 입력)를 주고 클라가 앵커해 남은 입력을 다시 걸어도 서버와 바이트 같음');
{
  // 서버: 입력 하나씩 걸음 · 틱마다 (자리, selfSide) 기록. 클라: 틱 t 에 서버 틱 t−k 의 상태로 앵커(기억 = selfSide 와 그 ack 입력) → 입력 t−k+1 … t 를 다시 걸음 → 서버 틱 t 자리와 견줌.
  const cases = [];
  const PJ = JSON.parse(fs.readFileSync(path.join(__dirname, 't2194-pairs.json'), 'utf8'));
  PJ.pairs.slice(0, 40).forEach((pr) => cases.push({ trees: pr.near.map(([x, y, R]) => (R >= 20 ? { tx: CX + x, ty: CY + y, rock: 1 } : { tx: CX + x, ty: CY + y, r: R - PLAYER_BODY_R })) }));
  cases.push({ trees: [[-14, -6], [0, 6], [14, -6]].map(([a, b]) => ({ tx: CX + a, ty: CY + b, r: 20 })) });
  let nCmp = 0, bad = 0, held = 0; const badT = [];
  const stepOnce = (step, W, st, x, y, inp) => { const L = Math.hypot(inp.vx, inp.vy); let nx = x + inp.vx / L * STEP, ny = y + inp.vy / L * STEP;
    if (!blockerAt(W.trees, x, y)) [nx, ny] = step(W, st, x, y, nx, ny, inp, true); return [nx, ny]; };
  cases.forEach((cs, ci) => {
    const W = { trees: cs.trees, wall: NOWALL };
    for (const [nm, ux, uy] of DIRS) for (const k of [1, 3, 6]) {
      // 입력 열: 40틱 그 쪽 · 그다음 8틱 옆 쪽(입력 바뀜 → 기억 놓음) · 다시 그 쪽 20틱
      const L0 = Math.hypot(ux, uy), e = { vx: ux / L0, vy: uy / L0 }, side = { vx: -uy / L0, vy: ux / L0 };
      const ins = [...Array(40).fill(e), ...Array(8).fill(side), ...Array(20).fill(e)];
      let [x, y] = start(ux, uy, 0.5, 46); if (blockerAt(W.trees, x, y)) continue;
      const S = [], sst = {};
      for (const inp of ins) { [x, y] = stepOnce(SRV, W, sst, x, y, inp); S.push({ x, y, side: sst.p && sst.p._t2201Mem ? sst.p._t2201Mem.s * (sst.p._t2201Mem.k + 12) : 0, hit: sst.p && sst.p._t2201Mem ? [sst.p._t2201Mem.hx, sst.p._t2201Mem.hy] : null }); if (sst.p && sst.p._t2201Mem) held++; }
      for (let t = k; t < ins.length; t++) {
        const a = S[t - k]; const cst = { mem: a.side ? { s: Math.sign(a.side), k: Math.abs(a.side) - 12, hx: a.hit[0], hy: a.hit[1], vx: ins[t - k].vx, vy: ins[t - k].vy } : null };   // 클라 `applyServerCorrection` 의 그 풀이
        let cx = a.x, cy = a.y;
        for (let j = t - k + 1; j <= t; j++) [cx, cy] = stepOnce(CLI, W, cst, cx, cy, ins[j]);
        nCmp++; if (cx !== S[t].x || cy !== S[t].y) { bad++; if (badT.length < 3) badT.push(`${ci}${nm}k${k}t${t}`); }
      }
    }
  });
  ok(nCmp > 5000 && held > 100 && bad === 0, `앵커 + 다시 걸음 ${nCmp}번 모두 서버 자리와 바이트 같음(기억 쥔 틱 ${held})`, badT.join(' '));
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
  {
    // ㉣ 기억을 뺌(틱마다 다시 고름) → 실제 쌍 · 지어낸 덩이에서 떪 또는 섬
    const B4 = LB.swap(SB, 'if (p._t2201Mem && (p._t2201Mem.vx !== inp.vx || p._t2201Mem.vy !== inp.vy)) p._t2201Mem = null;', 'p._t2201Mem = null;');
    const S4 = mkServer(B4.src, MM); let badN = 0;
    const PJ4 = JSON.parse(fs.readFileSync(path.join(__dirname, 't2194-pairs.json'), 'utf8'));
    for (const pi of [53, 75, 91, 97, 115, 116, 13, 14]) { const pr = PJ4.pairs[pi]; if (!pr) continue;
      const W = { trees: pr.near.map(([x, y, R]) => (R >= 20 ? { tx: CX + x, ty: CY + y, rock: 1 } : { tx: CX + x, ty: CY + y, r: R - PLAYER_BODY_R })), wall: NOWALL };
      for (const [, ux, uy] of DIRS) for (const off of [-4, 0.5, 4]) {
        let back = 46, x0, y0; do { [x0, y0] = start(ux, uy, off, back); back += 4; } while (blockerAt(W.trees, x0, y0) && back < 120);
        if (blockerAt(W.trees, x0, y0)) continue;
        const r = judge(walk(W, S4, x0, y0, ux, uy, N), ux, uy); if (r.dither || r.stops) badN++;
      } }
    ok(B4.n === 1 && badN > 0, '미끼 ㉣ — 바꾼 자리 1곳(덩이 기억을 틱마다 놓음 = 다시 고름) → ⑧ 빨강(주머니 꼴 실제 덩이에서 떪 · 섬)', `${B4.n} · 나쁜 판 ${badN}`);
    // ㉤ 클라 고름 뒤집음 → 서버 ≠ 클라
    const B5 = LB.swap(CB, 'if (_s) _t2201Mem = { s: _s, k: 0, hx: myAbsPredicted.x, hy: myAbsPredicted.y, vx: wx, vy: wy };', 'if (_s) _t2201Mem = { s: -_s, k: 0, hx: myAbsPredicted.x, hy: myAbsPredicted.y, vx: wx, vy: wy };');
    const C5 = mkClient(B5.src, MM); let diff = 0;
    for (const [, ux, uy] of DIRS) { const L = Math.hypot(ux, uy), ex = ux / L, ey = uy / L;
      const W = { trees: [[-13, 0], [13, 0]].map(([a, b]) => ({ tx: CX - ey * a + ex * b, ty: CY + ex * a + ey * b, r: 20 })), wall: NOWALL };
      const [x0, y0] = start(ux, uy, 2, 45); if (!same(walk(W, SRV, x0, y0, ux, uy, N), walk(W, C5, x0, y0, ux, uy, N))) diff++; }
    ok(B5.n === 1 && diff > 0, '미끼 ㉤ — 바꾼 자리 1곳(클라 덩이 고름 뒤집음) → ⑤ 빨강(서버 ≠ 클라)', `${B5.n} · 어긋난 판 ${diff}`);
  }
  const B3 = LB.swap(MSRC, MM_PICK, ''), MM3 = loadMM(B3.src);
  const M3 = probe(mkServer(SB, MM3), mkClient(CB, MM3));
  ok(B3.n === 1 && M3.bad > 0, '미끼 ㉢ — 바꾼 자리 1곳(접선 "가던 쪽" 고름 뺌) → ①/③ 빨강(되돌아 감 · 떪)', `${B3.n} · 나쁜 판 ${M3.bad}`);
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
