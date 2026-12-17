'use strict';
// ═══ ★★[T1440 2026-11-22 · ★재민 판정 47 · 48 · 49 · 50] 처음 길 — 보호는 땅의 권리에서 · 길은 사유지와 마을 것을 비켜 간다 · 주인 없는 땅의 길 위 것은 부순다 ═══
//   손잡이 `T1440_ROAD_RULE`('1' 만 켬 · ★끔 기본 — 끔이면 villages.js · zone.js 가 이 모듈을 부르지 않는다 = 종전 바이트).
//   정본 = `설계/길막기_코너케이스_2026-11-22.md` §7 · 카드 `지시/지시_T1440.md`(셋째 판 · 판정 49 · 50).
//   이 모듈은 세 표와 판정 하나다(존 · 마을 시뮬이 같이 쓴다 — 한 프로세스에 하나):
//   ① 구조물 표(S) — 걸음을 막는 것을 땅의 급으로 나눈다(판정 50 급: ① 주인 없는 땅 < ② 마을 밖 개인 사유지 < ③ 마을 땅 위 개인 사유지 < ④ 마을 것):
//      U = 주인 없는 땅의 구조물(벽 · 문 · 울타리 · 움집터 — 사유지 밖 · 마을 땅 밖 · 마을 주인 아님) — 길 구하기 첫째 걸음만 비킨다 · 길 위에 있으면 누구든 부순다
//      V = 마을 것(NPC 마을 · 마을 주인 행 · 마을 땅 위 것) — 늘 비킨다
//      P = 개인 사유지 칸 안의 구조물 — 길 계산은 그 사유지 칸이 맡는다(몸은 부딪는다)
//      사유지 칸(② · ③) — 선포 시각 · "길이 지나는 칸"(내준 칸 — 길이 그대로 지난다). 표시 붙은 조각(길이 지나는 칸에 세운 막는 것)은 없는 것.
//   ② 길 표(R) — 저장된 길(마을 쌍 → px 꺾은 줄)이 지나는 칸을 8×8 칸 덩이로 묶은 역색인(메모리 · 저장 0 — 부팅 때 다시 세운다).
//   ③ 처음 길(F) — 쌍마다 처음 길의 길이 · 꺾은 줄 — 3배의 기준(조금씩 돌려 넘기는 것을 막는다 · 존 DB 에 남긴다).
//   ④ 판정(J) — 사유지 선포 · 마을 건물 때만(그 칸이 저장된 길에 닿을 때). 그 쌍들의 길을 걸음마다 다시 구한다 — 급이 낮은 것부터 길을 내준다:
//      걸음 1 다 피해서 · 2 주인 없는 구조물은 없는 것 · 3 마을 밖 사유지를 나중 칸부터 · 4 마을 땅 위 사유지를 나중 칸부터 · 5 3배 없이 가장 짧은 길(마을 건물만).
//      놓는 것의 급이 갈 걸음을 정한다: 마을 밖 사유지 = 2 · 마을 땅 위 사유지 = 3 · 마을 건물 = 5(NPC 마을 = 2 — PM 결정). 걸음 1 ~ 4 는 처음 길의 3배 안.
//      한 걸음 안은 종전 셋(줄기 고쳐 잇기 → 마디 다시 구하기 → 쌍 전체 다시 구하기). 3배 = T1406 자의 수(새 수 0). 상자 둘레 16 · 48 칸 · 문턱 1 · 2 · 4 … 는 구현 상한.
const ON = process.env.T1440_ROAD_RULE !== '0';   // ★[T1974] 켬 기본(되돌림 `=0`)
const SZ = 32;
const K = (x, y) => y * 65536 + x;                              // 칸 열쇠
const KX = (k) => k % 65536, KY = (k) => (k / 65536) | 0;
const EK = (cx, cy, side) => K(cx, cy) * 2 + (side === 'E' ? 1 : 0);   // 변 열쇠 — N = (cx,cy) 윗변 · E = (cx,cy) 오른변(zone `_edgeScan` 꼴)
const cpu = () => { const u = process.cpuUsage(); return (u.user + u.system) / 1000; };   // 판정 시간(ms) — 가상 시계 판에서도 흐르는 CPU 시간
const _plen = (pts) => { let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y); return L; };
//   ★[T1914] 켬(`T1492_ROAD_SLICE` — 존이 `setPlenMemo`) — 길 점 배열마다 길이를 한 번만 잰다(같은 배열 = 같은 값 · 길 표의 길은 고쳐 쓰지 않고 갈아 끼운다) · 판정 한 번에 쌍 수백 × 점 수백을 여러 번 재던 몫(첫 칸 12 ms)
//   ⚠배열을 그 자리에서 고치는 곳(push · splice)이 있으면 틀린다 — 그래서 점 수까지 열쇠에 둔다(늘어나면 다시 잰다)
let PLEN_MEMO = null;
function setPlenMemo(v) { PLEN_MEMO = v ? new WeakMap() : null; }
function plenWarm(pts) { if (PLEN_MEMO && pts && pts.length >= 64) { plen(pts); _segIdx(pts); } }   // ★[T1914] 마디 상자 색인도(아래 `_segsNear`)   // 길 표에 길이 설 때 미리(판정 첫 몫이 차갑지 않게 · 같은 값)
const plen = (pts) => { if (!PLEN_MEMO || !pts || pts.length < 64) return _plen(pts); const o = PLEN_MEMO.get(pts); if (o && o.n === pts.length) return o.L; const L = _plen(pts); PLEN_MEMO.set(pts, { n: pts.length, L }); return L; };
const MULT = 3;                      // 돌아갈 길 = 처음 길 × 3 안(T1406 자)
const REPAIR_PAD = [16, 48];         // 줄기 고쳐 잇기 상자 둘레(칸) — 구현 상한(넘는 돌아감은 마디 다시 구하기 · 코스 격자)
const REPAIR_MAX_NODES = 600000;     // 칸 A* 상한(상자 하나)
const FIX_PAD = [16, 48, 128, 256];  // 막힌 이음 고치기 상자 둘레(칸) — 끝 칸이 긴 담 건너 코스 마디에 붙은 이음(드물다)
const NEWEST = [1, 2, 4, 8, 16, 32, Infinity];   // 걸음 3 · 4 — 나중 칸부터 몇 장까지 내주게 하나(가장 적게 — 선포 시각 문턱을 좁힌다)
const CLAIM_NEAR = 64;               // 걸음 3 · 4 의 사유지 후보 = 그 쌍의 지금 길 상자 둘레(칸)
const WIN = 40 * SZ;                 // 줄기 고쳐 잇기 창(px) — 조각이 닿는 마디가 길면 조각 앞뒤 40칸에서 끊어 그 사이만 고친다(긴 곧은 마디의 두 끝 = 큰 상자 · 칸 A* 상한)
// ═══ ★★[T1492 2026-11-30 · 재민 판정 79 · T1466 회부 1] 판정이 틱을 막지 않게 — 덩어리를 끊어 돈다(손잡이 `T1492_ROAD_SLICE` · 마을 시뮬이 `job.slice` 를 단다) ═══
//   진단(보고 T1492 §1): 틱 하나를 가장 길게 막은 것은 판정 몫 안의 덩어리 하나였다 — 줄 당기기(`_pullWin` — 마디 훑기 뒤 쌍마다 · 한 몫 953 ms) ·
//     끊김 보기(`_fixCut` — 한 번 227 ~ 358 ms) · 칸 A*(`_fine` — 28 ms). 몫은 덩어리 사이에서만 봤다.
//   ⇒ 덩어리를 생성기로(같은 글자 · 같은 차례) — 몫 시계 `Y`({ c0 · b · n } · 판정 몫마다 `judgeStep` 이 고친다)를 받으면 일 몇 번마다 몫을 보고 선다(다음 몫에 그 자리부터).
//     Y 가 없으면(null) 한 번도 안 선다 — 종전 이름(`_fine` · `_fixCut` · `_pull` · `_pullWin` · `fixDoomed` · `fixRoute`)은 생성기를 끝까지 돌리는 겉이다(사본 0 · 끔 = 같은 차례 · 같은 값).
//   몫을 보는 때 = 일 무게 합 256 마다(T1466 꺼냄 256 번마다 그 수 · 새 수 0): 칸 하나 꺼냄 · 넓힘 = 1 · 곧은 줄 하나 = 64.
//   켬은 같은 판정 안 셈을 기억한다(답 같음 — 같은 조각 · 같은 걸음 · 같은 세계 — 세계가 바뀌면 판정을 다시 세운다): 곧은 줄 열림(일 하나 안 — 쌍마다 줄 당기기가 같은 마디를 거듭 본다) ·
//     끊김 보기(판정 하나 안 — 두 끝 · 걸음).
function _yo(Y, w) { if (!Y || !(Y.b > 0)) return false; Y.n += w; if (Y.n < 256) return false; Y.n = 0; if ((Y.clk ? Y.clk() : cpu()) - Y.c0 < Y.b) return false; st.yo = (st.yo | 0) + 1; return true; }   // st.yo = 덩어리 안에서 선 수
//   ★[T2159] `Y.clk` 가 있으면 몫 시계를 그것으로(마을 시뮬 재개형 문 `_routeResume` 의 끝 줄 고치기 — 그 문의 A* 와 같은 벽시계 `Date.now` · 가상 시계 판은 한 콜백 안 시계가 서 있어 한 번도 안 선다 = 한 틱 판 그대로) · 없으면 종전 CPU 시계
function _drive(g) { let r = g.next(); while (!r.done) r = g.next(); return r.value; }
//   바뀐 곳 기록 — 구조물 표가 바뀔 때마다 [판 번호, 칸 상자](사유지 표를 다시 세우면 상자 없음 = 어디인지 모른다) · 낡은 판정을 다시 세울 때(`judgeRebegin`) 바뀐 곳에 안 닿는 셈만 넘긴다
const CHG = [];
function _chg(box) { CHG.push([S.ver, box]); if (CHG.length > 512) CHG.shift(); }   // 512 = 존 판정 메모 상한(`_t1440Jc`)과 같은 수
function _chgSince(v) { if (!CHG.length || CHG[0][0] > v + 1) return null; const out = []; for (const [ver, box] of CHG) if (ver > v) { if (!box) return null; out.push(box); } return out; }
const _boxHit = (B, x0, y0, x1, y1) => { for (const b of B) if (!(x1 < b[0] - 1 || x0 > b[2] + 1 || y1 < b[1] - 1 || y0 > b[3] + 1)) return true; return false; };
const st = { judge: 0, free: 0, protected: 0, yield: 0, step: [0, 0, 0, 0, 0, 0], stepFail: 0, rep: 0, repFail: 0, seg: 0, segFail: 0, full: 0, fullFail: 0, cpu: [], pairs: [], marks: 0, idx: { add: 0, del: 0 }, rIdx: 0, rDel: 0, firstSet: 0 };

// ── ① 구조물 표 ─────────────────────────────────────────────────────
const CLS = ['U', 'V', 'P'];
const S = {
  byId: new Map(),                                              // id → { piece, cls }
  cell: { U: new Map(), V: new Map(), P: new Map() },           // 칸 → 수
  edge: { U: new Map(), V: new Map(), P: new Map() },           // 변 → 수
  phys: { U: new Map(), V: new Map(), P: new Map() },           // 몸이 부딪는 칸(울타리 — 발자국 렉트는 길만 막는다)
  blkW: 0, blkH: 0, blk: null,                                  // 16×16 칸 덩이마다 표에 든 칸 · 변 · 사유지 칸 수(빠른 '없음')
  claimCells: new Map(), claimIds: new Map(), claimsDirty: true, claimsIter: null,   // 칸 → { id, t, lvl(2|3), pass }
  marked: new Set(), ver: 0,
};
function init(o) {   // o = { W, H } (칸) — 존이 처음 물을 때 한 번
  if (S.blk) return;
  S.blkW = Math.ceil((o.W || 0) / 16) + 2; S.blkH = Math.ceil((o.H || 0) / 16) + 2;
  S.blk = new Uint32Array(Math.max(1, S.blkW * S.blkH));
}
function _bi(x, y) { const bx = x >> 4, by = y >> 4; if (bx < 0 || by < 0 || bx >= S.blkW || by >= S.blkH) return -1; return by * S.blkW + bx; }
function _bump(M, k, d) { const v = (M.get(k) || 0) + d; if (v > 0) M.set(k, v); else M.delete(k); }
function _blkAdd(x, y, d) { if (!S.blk) return; const i = _bi(x, y); if (i >= 0) S.blk[i] = Math.max(0, S.blk[i] + d); }
function _none(x, y) { if (!S.blk) return false; const i = _bi(x, y); return i >= 0 && !S.blk[i]; }
//   조각 = { cells: [칸 열쇠], edges: [변 열쇠], phys } · 급 cls ∈ U · V · P
function sAdd(id, piece, cls) {
  if (!piece || S.marked.has(id)) return false;
  if (S.byId.has(id)) sDel(id);
  const c = CLS.includes(cls) ? cls : 'U';
  S.byId.set(id, { piece, cls: c });
  for (const k of piece.cells) { _bump(S.cell[c], k, 1); if (piece.phys) _bump(S.phys[c], k, 1); _blkAdd(KX(k), KY(k), 1); }
  for (const e of piece.edges) { _bump(S.edge[c], e, 1); const k = Math.floor(e / 2); _blkAdd(KX(k), KY(k), 1); }
  if (!String(id).startsWith('__')) { S.ver++; st.idx.add++; _chg(pieceBox(piece)); }   // '__' = 판정이 잠깐 넣는 조각(표 판이 안 바뀐 것으로 친다) · ★[T1492] 바뀐 곳 기록
  return true;
}
function sDel(id) {
  const o = S.byId.get(id); if (!o) return false;
  S.byId.delete(id);
  const p = o.piece, c = o.cls;
  for (const k of p.cells) { _bump(S.cell[c], k, -1); if (p.phys) _bump(S.phys[c], k, -1); _blkAdd(KX(k), KY(k), -1); }
  for (const e of p.edges) { _bump(S.edge[c], e, -1); const k = Math.floor(e / 2); _blkAdd(KX(k), KY(k), -1); }
  if (!String(id).startsWith('__')) { S.ver++; st.idx.del++; _chg(pieceBox(p)); }
  return true;
}
function sGet(id) { return S.byId.get(id) || null; }
//   사유지 — 존이 준 순회(`claimsIter() → [[id, [[cx,cy]…], marked, t, lvl, pass]…]`)로 늦게 다시 센다(바뀌면 존이 `claimsDirty()`)
function claimsUse(iter) { S.claimsIter = iter; S.claimsDirty = true; }
function claimsDirty() { S.claimsDirty = true; }
function _claimsBuild() {
  S.claimsDirty = false;
  for (const [, o] of S.claimIds) for (const k of o.cells) _blkAdd(KX(k), KY(k), -1);
  S.claimCells.clear(); S.claimIds.clear(); S.pinN = 0;
  if (!S.claimsIter) return;
  for (const [id, cells, marked, t, lvl, pass, pin] of S.claimsIter()) {
    if (marked) continue;
    const L = [], o = { id, t: +t || 0, lvl: lvl === 3 ? 3 : 2, pass: !!pass, cells: L };
    if (pin) { o.pin = true; S.pinN = (S.pinN | 0) + 1; }   // ★[T1470] 못(주인이 길을 받아들인 칸 — 끔 = 안 온다)
    for (const [x, y] of cells) { const k = K(x, y); S.claimCells.set(k, o); _blkAdd(x, y, 1); L.push(k); }
    S.claimIds.set(id, o);
  }
  S.ver++; _chg(null);   // ★[T1492] 사유지 표를 통째로 다시 세웠다 — 어디가 바뀌었는지 모른다
}
const pinOf = (v) => v === 2;   // ★[T1470] 사유지 칸 저장 값 → 못(2 = 주인이 길을 받아들임 · 1 = 내줌으로 지나는 칸)
function claimAt(x, y) { if (S.claimsDirty) _claimsBuild(); return S.claimCells.get(K(x, y)) || null; }
//   걸음(모드) — { U: 주인 없는 구조물을 비키나 · P2 · P3: null = 그 급 사유지 칸이 다 막는다 · 'all' = 다 지난다 · Set(id) = 그 사유지만 지난다 }
const M1 = { U: true, P2: null, P3: null };    // 걸음 1 — 다 피해서(일반 길 구하기의 첫째 걸음)
const M2 = { U: false, P2: null, P3: null };   // 걸음 2 — 주인 없는 구조물은 없는 것(일반 길 구하기의 둘째 걸음 · 저장된 길 검사 · 걸음 5 의 막힘)
function _claimBlk(o, M) {
  if (!o || o.pass) return false;                 // 길이 지나는 칸(내준 칸)
  const a = o.lvl === 3 ? M.P3 : M.P2;
  if (a === 'all') return false;
  if (a && a.has(o.id)) return false;
  return true;
}
function cellBlkM(x, y, M) {
  if (S.claimsDirty) _claimsBuild();
  if (_none(x, y)) return false;
  const k = K(x, y);
  if (S.cell.V.has(k)) return true;
  if (M.U && S.cell.U.has(k)) return true;
  const o = S.claimCells.get(k);
  return o ? _claimBlk(o, M) : false;
}
function _ek(fx, fy, tx, ty) {
  if (tx === fx + 1 && ty === fy) return EK(fx, fy, 'E');
  if (tx === fx - 1 && ty === fy) return EK(tx, ty, 'E');
  if (ty === fy + 1 && tx === fx) return EK(tx, ty, 'N');
  if (ty === fy - 1 && tx === fx) return EK(fx, fy, 'N');
  return -1;
}
function edgeStepM(fx, fy, tx, ty, M) {
  const e = _ek(fx, fy, tx, ty); if (e < 0) return false;
  const c = Math.floor(e / 2); if (_none(KX(c), KY(c))) return false;
  return S.edge.V.has(e) || (M.U && S.edge.U.has(e));
}
//   저장된 길 검사 · 걷는 길 — 걸음 2(주인 없는 구조물은 캐러밴이 친다 · 길이 안 비킨다)
function cellBlk(x, y) { return cellBlkM(x, y, M2); }
function edgeStep(fx, fy, tx, ty) { return edgeStepM(fx, fy, tx, ty, M2); }
function stepBlk(fx, fy, tx, ty) { return cellBlk(tx, ty) || edgeStep(fx, fy, tx, ty); }
function stepBlk8(fx, fy, tx, ty) {
  const sx = tx - fx, sy = ty - fy;
  if (sx && sy) {
    if (cellBlk(tx, ty)) return true;
    const a = !edgeStep(fx, fy, fx + sx, fy) && !cellBlk(fx + sx, fy) && !edgeStep(fx + sx, fy, tx, ty);
    const b = !edgeStep(fx, fy, fx, fy + sy) && !cellBlk(fx, fy + sy) && !edgeStep(fx, fy + sy, tx, ty);
    return !(a || b);
  }
  return stepBlk(fx, fy, tx, ty);
}
//   몸 걸음(8방) — 몸이 멈추는 것(마을 것 V · 사유지 안 P 의 벽 · 문 변 · 울타리 칸 — 콜라이더가 보는 그것). 주인 없는 것(U)은 멈추지 않고 친다(존 `_t1440MarkHit`).
function stepPhys8(fx, fy, tx, ty) {
  const pc = (x, y) => { if (_none(x, y)) return false; const k = K(x, y); return S.phys.V.has(k) || S.phys.P.has(k); };
  const pe = (ax, ay, bx, by) => { const e = _ek(ax, ay, bx, by); if (e < 0) return false; const c = Math.floor(e / 2); if (_none(KX(c), KY(c))) return false; return S.edge.V.has(e) || S.edge.P.has(e); };
  const sx = tx - fx, sy = ty - fy;
  if (sx && sy) {
    if (pc(tx, ty)) return true;
    const a = !pe(fx, fy, fx + sx, fy) && !pe(fx + sx, fy, tx, ty);
    const b = !pe(fx, fy, fx, fy + sy) && !pe(fx, fy + sy, tx, ty);
    return !(a || b);
  }
  return pc(tx, ty) || pe(fx, fy, tx, ty);
}
//   주인 없는 구조물(U)이 그 칸 · 변에 있나(존이 친다 — 열쇠만)
function uAtCell(x, y) { return S.cell.U.has(K(x, y)); }
function uAtEdge(fx, fy, tx, ty) { const e = _ek(fx, fy, tx, ty); return e >= 0 && S.edge.U.has(e); }
//   주인 없는 구조물(U)이 그 칸 상자에 있나 — 없으면 걸음 2(U 는 없는 것)가 걸음 1 과 같은 답이다(판정이 같은 탐색을 두 번 안 한다)
function uIn(x0, y0, x1, y1) {
  if (!S.cell.U.size && !S.edge.U.size) return false;
  for (const k of S.cell.U.keys()) { const x = KX(k), y = KY(k); if (x >= x0 && x <= x1 && y >= y0 && y <= y1) return true; }
  for (const e of S.edge.U.keys()) { const c = Math.floor(e / 2), x = KX(c), y = KY(c); if (x >= x0 - 1 && x <= x1 + 1 && y >= y0 - 1 && y <= y1 + 1) return true; }
  return false;
}
//   두 px 끝 · 길이 문턱(px)의 타원이 든 칸 상자
function _ellBox(ax, ay, bx, by, bound) { const d = Math.hypot(bx - ax, by - ay), r = Math.max(0, (bound - d) / 2) + 4 * 4 * SZ; return [Math.floor((Math.min(ax, bx) - r) / SZ), Math.floor((Math.min(ay, by) - r) / SZ), Math.ceil((Math.max(ax, bx) + r) / SZ), Math.ceil((Math.max(ay, by) + r) / SZ)]; }
function hasAny() { if (S.claimsDirty) _claimsBuild(); return S.byId.size > 0 || S.claimCells.size > 0; }
//   조각 만들기 — 칸 · 변 · 렉트
function pieceCell(cx, cy, phys) { return { cells: [K(cx, cy)], edges: [], phys: !!phys }; }
function pieceEdge(cx, cy, side) { return { cells: [], edges: [EK(cx, cy, side === 'E' ? 'E' : 'N')] }; }
function pieceRect(x0, y0, x1, y1) { const cells = []; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) cells.push(K(x, y)); return { cells, edges: [] }; }
function pieceCells(list) { return { cells: list.map(([x, y]) => K(x, y)), edges: [] }; }
function pieceBox(p) {   // 조각이 닿는 칸 상자(변은 양쪽 칸)
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  const add = (x, y) => { if (x < x0) x0 = x; if (y < y0) y0 = y; if (x > x1) x1 = x; if (y > y1) y1 = y; };
  for (const c of p.cells) add(KX(c), KY(c));
  for (const e of p.edges) { const c = Math.floor(e / 2), x = KX(c), y = KY(c); add(x, y); if (e & 1) add(x + 1, y); else add(x, y - 1); }
  return [x0, y0, x1, y1];
}
function edgeCells(e) { const c = Math.floor(e / 2), x = KX(c), y = KY(c); return (e & 1) ? [K(x, y), K(x + 1, y)] : [K(x, y - 1), K(x, y)]; }
//   표시 — 길을 닫는 조각(길이 지나는 칸에 세운 막는 것 · 길 계산에서 없는 것 · 표에서 뺀다 · 다시 넣지 않는다)
function mark(id) { const o = S.byId.get(id); S.marked.add(id); sDel(id); st.marks++; S.ver++; _chg(o ? pieceBox(o.piece) : null); }
function unmark(id) { S.marked.delete(id); }
function isMarked(id) { return S.marked.has(id); }

// ── ② 길 표(역색인) ────────────────────────────────────────────────────
const B8 = (x, y) => K(x >> 3, y >> 3);
const R = { pid: new Map(), keys: [], blocks: new Map(), pairBlocks: [], ver: 0, cellsOf: null, routeOf: null, viewOf: null };
//   ★[T1914] 저장 줄 전용 역색인(`T1492_ROAD_SLICE` 켬 · 마을 시뮬 `_t1899` 줄에 선 쌍의 **새 길**이 갈린 곳의 칸 상자) — 줄에 넣을 때 한 번 적고 저장(또는 버림)되면 지운다 · 끔 = 늘 비었다
const RP = { of: new Map(), lazy: new Set() };   // lazy = 줄에 섰지만 상자를 아직 안 적은 쌍(늘 후보 — 틱 몫이 적는다)
function _pid(key) { let i = R.pid.get(key); if (i === undefined) { i = R.keys.length; R.keys.push(key); R.pid.set(key, i); } return i; }
//   ctx = { cellsOf(a, b, fn) — 길 줄이 지나는 칸(villages `_t1327Cells`) · routeOf(key) → pts | null | undefined }
function bindRoutes(ctx) { R.cellsOf = ctx.cellsOf; R.routeOf = ctx.routeOf; R.viewOf = ctx.viewOf || null; }   // ★[T1914] viewOf = 판정 쪽 읽기(줄에 선 쌍은 줄의 새 길 · 저장을 끌어오지 않는다) — 없으면 routeOf
const _rv = (k) => (R.viewOf ? R.viewOf(k) : R.routeOf(k));
function _segCells(a, b, fn) { R.cellsOf(a, b, (cx, cy) => { fn(cx, cy); return false; }); }
function rIndex(key, pts) {
  rUnindex(key);
  if (!pts || pts.length < 2 || !R.cellsOf) return;
  const i = _pid(key), S8 = new Set();
  for (let s = 1; s < pts.length; s++) _segCells(pts[s - 1], pts[s], (cx, cy) => { S8.add(B8(cx, cy)); });
  const arr = [...S8];
  for (const b of arr) { const L = R.blocks.get(b); if (L) L.push(i); else R.blocks.set(b, [i]); }
  R.pairBlocks[i] = arr; R.ver++; st.rIdx++;
}
function rUnindex(key) {
  const i = R.pid.get(key); if (i === undefined) return;
  const arr = R.pairBlocks[i]; if (!arr) return;
  for (const b of arr) { const L = R.blocks.get(b); if (!L) continue; const j = L.indexOf(i); if (j >= 0) { L[j] = L[L.length - 1]; L.pop(); } if (!L.length) R.blocks.delete(b); }
  R.pairBlocks[i] = null; R.ver++; st.rDel++;
}
function rClear() { R.blocks.clear(); R.pairBlocks = []; R.ver++; }
//   ★[T1914] 줄에 선 쌍의 새 길 상자(칸 · ±1) — `base` = 길 표의 지금 길(역색인 `R.blocks` 에 이미 든 길): 둘이 같은 앞 · 뒤 마디는 그쪽 덩이가 이미 후보를 내므로
//   **갈린 가운데 마디의 점 상자만** 적는다(판정은 닿은 창만 갈아 끼운다 · 칸을 걷지 않는다 — 놓는 틱에 쌍 수백 × 칸 수십을 걷던 몫 21 ms) · 후보가 넓은 쪽으로만 틀린다 = 닿음 검사는 새 길로 다시 한다
const _ptEq = (p, q) => p === q || (p && q && p.x === q.x && p.y === q.y);
function pIndex(key, pts, base) {
  pUnindex(key);
  if (!pts || pts.length < 2) return;
  let lo = 0, hi = pts.length - 1;
  if (base && base.length >= 2 && R.pairBlocks[R.pid.get(key)]) {
    const n = Math.min(pts.length, base.length);
    while (lo < n - 1 && _ptEq(pts[lo], base[lo]) && _ptEq(pts[lo + 1], base[lo + 1])) lo++;
    let k = 0; while (k < n - 1 && pts.length - 2 - k > lo && _ptEq(pts[pts.length - 2 - k], base[base.length - 2 - k]) && _ptEq(pts[pts.length - 1 - k], base[base.length - 1 - k])) k++;
    hi = pts.length - 1 - k;
  }
  st.pIdx = (st.pIdx | 0) + 1; st.pSeg = (st.pSeg | 0) + Math.max(0, hi - lo);
  if (hi <= lo) return;   // 길 표의 길과 같다 — 그쪽 덩이가 후보를 낸다
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let s = lo; s <= hi; s++) { const x = Math.floor(pts[s].x / SZ), y = Math.floor(pts[s].y / SZ); if (x < x0) x0 = x; if (y < y0) y0 = y; if (x > x1) x1 = x; if (y > y1) y1 = y; }
  RP.of.set(key, [x0 - 1, y0 - 1, x1 + 1, y1 + 1]);
}
function pUnindex(key) { RP.of.delete(key); RP.lazy.delete(key); }
function pLazy(key) { RP.of.delete(key); RP.lazy.add(key); }
//   상자(칸 [x0, y0, x1, y1])에 닿는 줄 쌍 — 덩이 후보(8×8 · ±1 칸)보다 넓게
function _pHit(x0, y0, x1, y1, fn) { for (const k of RP.lazy) fn(k); for (const [k, b] of RP.of) if (b[0] <= x1 + 8 && b[2] >= x0 - 8 && b[1] <= y1 + 8 && b[3] >= y0 - 8) fn(k); }
function pClear() { RP.of.clear(); RP.lazy.clear(); }
function pSize() { return RP.of.size + RP.lazy.size; }
//   마디마다 지나는 칸(조각 상자 ±1 안 마디만) — [[마디 번호, 칸 집합]…]
//   ★[T1914] 켬(`setPlenMemo` 와 같은 문) — 길 점 배열마다 마디 상자 색인(16×16 칸 덩이 → 마디 번호)을 한 번 세워 상자 둘레 마디만 본다(같은 마디 · 같은 차례 = 같은 답)
//     쌍 수백 × 점 수백의 상자 거르기가 닿는 쌍 모으기의 8할이었다(판 P2b 프로파일)
const _SI = new WeakMap();
function _segIdxHas(pts) { const o = _SI.get(pts); return !!(o && o.n === pts.length); }   // 세운 색인만 쓴다(첫 물음에 세우면 거르기 한 번보다 비싸다 — 길 표에 설 때 · 줄 상자를 적을 때 세운다)
function _segIdx(pts) {
  let o = _SI.get(pts); if (o && o.n === pts.length) return o.M;
  const M = new Map();
  for (let s = 1; s < pts.length; s++) {
    const a = pts[s - 1], b = pts[s];
    const ax = Math.floor(a.x / SZ), ay = Math.floor(a.y / SZ), bx = Math.floor(b.x / SZ), by = Math.floor(b.y / SZ);
    for (let gy = Math.min(ay, by) >> 4; gy <= Math.max(ay, by) >> 4; gy++) for (let gx = Math.min(ax, bx) >> 4; gx <= Math.max(ax, bx) >> 4; gx++) { const k = gy * 65536 + gx, L = M.get(k); if (L) L.push(s); else M.set(k, [s]); }
  }
  _SI.set(pts, { n: pts.length, M }); return M;
}
function _segsNear(pts, box) {
  const [x0, y0, x1, y1] = box, out = [];
  if (PLEN_MEMO && pts.length >= 64 && _segIdxHas(pts)) {
    const M = _segIdx(pts), S2 = new Set();
    for (let gy = (y0 - 1) >> 4; gy <= (y1 + 1) >> 4; gy++) for (let gx = (x0 - 1) >> 4; gx <= (x1 + 1) >> 4; gx++) { const L = M.get(gy * 65536 + gx); if (L) for (const s of L) S2.add(s); }
    for (const s of [...S2].sort((p, q) => p - q)) {
      const a = pts[s - 1], b = pts[s];
      const ax = Math.floor(a.x / SZ), ay = Math.floor(a.y / SZ), bx = Math.floor(b.x / SZ), by = Math.floor(b.y / SZ);
      if (Math.max(ax, bx) < x0 - 1 || Math.min(ax, bx) > x1 + 1 || Math.max(ay, by) < y0 - 1 || Math.min(ay, by) > y1 + 1) continue;
      const C = new Set(); _segCells(a, b, (cx, cy) => { C.add(K(cx, cy)); });
      out.push([s, C]);
    }
    return out;
  }
  for (let s = 1; s < pts.length; s++) {
    const a = pts[s - 1], b = pts[s];
    const ax = Math.floor(a.x / SZ), ay = Math.floor(a.y / SZ), bx = Math.floor(b.x / SZ), by = Math.floor(b.y / SZ);
    if (Math.max(ax, bx) < x0 - 1 || Math.min(ax, bx) > x1 + 1 || Math.max(ay, by) < y0 - 1 || Math.min(ay, by) > y1 + 1) continue;
    const C = new Set(); _segCells(a, b, (cx, cy) => { C.add(K(cx, cy)); });
    out.push([s, C]);
  }
  return out;
}
//   그 마디가 조각에 닿나 — 칸이 겹치거나 · 변의 양쪽 칸을 다 지난다(곧은 줄이 변을 건넌다)
function _segTouch(C, piece) {
  for (const c of piece.cells) if (C.has(c)) return true;
  for (const e of piece.edges) { const [u, v] = edgeCells(e); if (C.has(u) && C.has(v)) return true; }
  return false;
}
//   조각에 닿는 쌍 + 쌍마다 닿는 마디 [처음 마디, 끝 마디]
function rTouching(piece) {
  const box = pieceBox(piece), cand = new Set();
  for (let y = (box[1] - 1) >> 3; y <= (box[3] + 1) >> 3; y++) for (let x = (box[0] - 1) >> 3; x <= (box[2] + 1) >> 3; x++) { const L = R.blocks.get(K(x, y)); if (L) for (const i of L) cand.add(i); }
  if (RP.of.size || RP.lazy.size) _pHit(box[0] - 1, box[1] - 1, box[2] + 1, box[3] + 1, (k) => cand.add(_pid(k)));   // ★[T1914] 줄에 선 쌍은 새 길 상자로도 후보
  const out = [];
  for (const i of cand) {
    const key = R.keys[i], pts = R.routeOf ? _rv(key) : null; if (!pts) continue;
    let s0 = -1, s1 = -1;
    for (const [s, C] of _segsNear(pts, box)) if (_segTouch(C, piece)) { if (s0 < 0) s0 = s; s1 = s; }
    if (s0 >= 0) out.push({ key, pts, i0: s0 - 1, i1: s1 });
  }
  return out;
}
//   ★[T1914] 조각에 닿는 쌍이 하나라도 있나(첫 쌍에서 멈춘다 — 존 고름 문이 비켜 가게 · 고를 것 없음만 가를 때 · 답은 `rTouching(piece).length > 0` 과 같다)
function rAny(piece) {
  const box = pieceBox(piece), seen = new Set();
  const one = (i) => { if (seen.has(i)) return false; seen.add(i); const pts = R.routeOf ? _rv(R.keys[i]) : null; if (!pts) return false; for (const [, C] of _segsNear(pts, box)) if (_segTouch(C, piece)) return true; return false; };
  for (let y = (box[1] - 1) >> 3; y <= (box[3] + 1) >> 3; y++) for (let x = (box[0] - 1) >> 3; x <= (box[2] + 1) >> 3; x++) { const L = R.blocks.get(K(x, y)); if (L) for (const i of L) if (one(i)) return true; }
  let hit = false; if (RP.of.size || RP.lazy.size) _pHit(box[0] - 1, box[1] - 1, box[2] + 1, box[3] + 1, (k) => { if (!hit && one(_pid(k))) hit = true; });
  return hit;
}
//   칸 열쇠들 둘레(±1 칸)의 8×8 덩이에 든 쌍 열쇠 — 부분 무효화의 후보(`_t1440Flush`)
function rNear(cells) {
  const B = new Set(), out = new Set();
  for (const c of cells) { const x = KX(c), y = KY(c); for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) B.add(B8(x + dx, y + dy)); }
  for (const b of B) { const L = R.blocks.get(b); if (L) for (const i of L) out.add(R.keys[i]); }
  if ((RP.of.size || RP.lazy.size) && cells.length) { let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for (const c of cells) { const x = KX(c), y = KY(c); if (x < x0) x0 = x; if (y < y0) y0 = y; if (x > x1) x1 = x; if (y > y1) y1 = y; } _pHit(x0 - 1, y0 - 1, x1 + 1, y1 + 1, (k) => out.add(k)); }   // ★[T1914] 줄에 선 쌍은 새 길 상자로도 후보
  return out;
}
//   ★[T2098] 길 표 역색인을 종료 저장에 싣고 다시 뜬 판이 그대로 세운다(값 무변 · 손잡이 0) — 다시 뜬 판이 교역로 줄을 되돌릴 때 색인을 다시 세우면
//     덩이 안 쌍 차례(지우기가 뒤 것을 앞으로 옮긴 자국)가 한 번에 돈 판과 달라 판정이 닿는 쌍을 다른 차례로 본다 — 차례째 싣는다.
function rDump() { return { keys: R.keys.slice(), pb: R.pairBlocks.map((a) => (a ? a.slice() : null)), blocks: [...R.blocks].map(([b, L]) => [b, L.slice()]), ver: R.ver }; }
function rLoad(o) {
  if (!o || !Array.isArray(o.keys) || !Array.isArray(o.pb) || !Array.isArray(o.blocks)) return false;
  R.keys = o.keys.slice(); R.pid = new Map(); for (let i = 0; i < R.keys.length; i++) R.pid.set(R.keys[i], i);
  R.pairBlocks = o.pb.map((a) => (a ? a.slice() : null)); R.blocks = new Map(o.blocks.map(([b, L]) => [b, L.slice()])); R.ver = o.ver;
  return true;
}
function rStats() { let refs = 0; for (const L of R.blocks.values()) refs += L.length; return { pairs: R.pairBlocks.filter(Boolean).length, blocks: R.blocks.size, refs }; }

// ── ③ 처음 길 ──────────────────────────────────────────────────────
const F = new Map();   // key → { len, pts }
let _firstPersist = null;
function firstUse(rows, persist) { for (const [k, len, pts] of rows || []) F.set(k, { len, pts }); _firstPersist = persist || null; }
function firstGet(key) { return F.get(key) || null; }
function firstSet(key, pts) {   // 없을 때만(처음 길은 바뀌지 않는다)
  if (F.has(key) || !pts || pts.length < 2) return false;
  const o = { len: plen(pts), pts }; F.set(key, o); st.firstSet++;
  if (_firstPersist) { try { _firstPersist(key, o.len, pts); } catch (e) {} }
  return true;
}
function firstCount() { return F.size; }

//   칸 A*(8방 · 곧은 1 · 대각 √2 · 대각은 두 L 길 가운데 하나가 열려야) — 상자 안 · 막힘 = 지형 ∨ 표 ∨ 조각
function _fine(ax, ay, bx, by, blk, step8, pad) { return _drive(_fineG(ax, ay, bx, by, blk, step8, pad, null)); }
function* _fineG(ax, ay, bx, by, blk, step8, pad, Y) {   // ★[T1492] 생성기 — Y 가 있으면 꺼냄 256 번마다 몫을 본다(끔 · Y 없음 = 한 번에)
  const x0 = Math.min(ax, bx) - pad, y0 = Math.min(ay, by) - pad, x1 = Math.max(ax, bx) + pad, y1 = Math.max(ay, by) + pad;
  const W = x1 - x0 + 1, H = y1 - y0 + 1, N = W * H; if (N > REPAIR_MAX_NODES * 4) return null;
  if (blk(ax, ay) || blk(bx, by)) return null;
  const g = new Float64Array(N).fill(Infinity), came = new Int32Array(N).fill(-1), cl = new Uint8Array(N);
  const id = (x, y) => (y - y0) * W + (x - x0);
  const hh = (x, y) => { const dx = Math.abs(x - bx), dy = Math.abs(y - by); return Math.max(dx, dy) + 0.41421356 * Math.min(dx, dy); };
  const HF = [], HI = [];
  const push = (f, i) => { HF.push(f); HI.push(i); let j = HF.length - 1; while (j > 0) { const p = (j - 1) >> 1; if (HF[p] <= HF[j]) break; [HF[p], HF[j]] = [HF[j], HF[p]]; [HI[p], HI[j]] = [HI[j], HI[p]]; j = p; } };
  const pop = () => { const i = HI[0], lf = HF.pop(), li = HI.pop(); if (HF.length) { HF[0] = lf; HI[0] = li; let j = 0; for (;;) { const l = 2 * j + 1, r = l + 1; let s = j; if (l < HF.length && HF[l] < HF[s]) s = l; if (r < HF.length && HF[r] < HF[s]) s = r; if (s === j) break; [HF[s], HF[j]] = [HF[j], HF[s]]; [HI[s], HI[j]] = [HI[j], HI[s]]; j = s; } } return i; };
  const s0 = id(ax, ay), gi = id(bx, by); g[s0] = 0; push(hh(ax, ay), s0); let pops = 0;
  while (HF.length) {
    const i = pop(); if (cl[i]) continue; cl[i] = 1;
    if (i === gi) break;
    if (++pops > REPAIR_MAX_NODES) return null;
    if (Y && _yo(Y, 1)) yield 0;
    const x = x0 + (i % W), y = y0 + ((i / W) | 0);
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      const nx = x + dx, ny = y + dy; if (nx < x0 || ny < y0 || nx > x1 || ny > y1) continue;
      if (blk(nx, ny)) continue;
      if (dx && dy && (blk(x + dx, y) || blk(x, y + dy))) continue;   // 지형 모서리 깎기 0(걸음과 같은 규칙)
      if (step8(x, y, nx, ny)) continue;
      const j = id(nx, ny); if (cl[j]) continue;
      const ng = g[i] + (dx && dy ? Math.SQRT2 : 1);
      if (ng < g[j]) { g[j] = ng; came[j] = i; push(ng + hh(nx, ny), j); }
    }
  }
  if (!cl[gi]) return null;
  const out = []; for (let c = gi; c !== -1; c = came[c]) out.push([x0 + (c % W), y0 + ((c / W) | 0)]);
  return out.reverse();
}
//   ★[T1492] 상자 둘레를 넓혀 가며(그 차례 · 처음 찾은 것) — `for (const pad of pads) { cells = _fine(…); if (cells) break; }` 그 셈
function* _fineAnyG(ax, ay, bx, by, blk, step8, pads, Y) { for (const pad of pads) { const c = yield* _fineG(ax, ay, bx, by, blk, step8, pad, Y); if (c) return c; } return null; }
//   두 px 점 곧은 줄이 열렸나(지나는 칸 전부 · 칸 사이 변) — 줄 당기기
function clearLine(cellsOf, a, b, blk, step4) {
  //   지나는 칸이 막혔거나 · 바로 앞 칸(또는 그 앞 칸 — 꼭짓점을 정확히 지나는 줄은 옆 두 칸을 다 들른다)에서 4방으로 넘는 변이 막혔으면 닫힘
  //   `cellsOf` = 마을 시뮬의 길 줄 칸 걷기(`_t1327Cells`) — 길 줄 검사와 같은 칸
  let ok = true, p1x = null, p1y = null, p2x = null, p2y = null;
  const adj = (ax, ay, bx, by) => ax !== null && Math.abs(ax - bx) + Math.abs(ay - by) === 1;
  cellsOf(a, b, (cx, cy) => {
    if (blk(cx, cy)) { ok = false; return true; }
    if (adj(p1x, p1y, cx, cy) && step4(p1x, p1y, cx, cy)) { ok = false; return true; }
    if (adj(p2x, p2y, cx, cy) && step4(p2x, p2y, cx, cy)) { ok = false; return true; }
    p2x = p1x; p2y = p1y; p1x = cx; p1y = cy; return false;
  });
  return ok;
}
function _clear(a, b, blk, step4) { return clearLine(R.cellsOf, a, b, blk, step4); }
//   ★[T1492] 곧은 줄 열림을 기억한다(켬 · 일 하나 안 — 같은 두 점 · 같은 술어 = 같은 답) · cm 없으면 종전 그대로
function _clearM(a, b, blk, step4, cm) {
  if (!cm) return _clear(a, b, blk, step4);
  const k = a.x + ',' + a.y + ',' + b.x + ',' + b.y; let v = cm.get(k);
  if (v === undefined) { v = _clear(a, b, blk, step4); cm.set(k, v); st.cmMiss = (st.cmMiss | 0) + 1; } else st.cmHit = (st.cmHit | 0) + 1;
  return v;
}
function _pull(cells, a, b, blk, step4) { return _drive(_pullG(cells, a, b, blk, step4, null, null)); }
function* _pullG(cells, a, b, blk, step4, Y, cm) {   // 칸 열 → px 꺾은 줄(시작 a · 끝 b 는 그 px 그대로) · 곧은 줄이 열린 동안 건너뛴다 · ★[T1492] 생성기(곧은 줄 하나 = 무게 64)
  const P = cells.map(([x, y]) => ({ x: x * SZ + SZ / 2, y: y * SZ + SZ / 2 }));
  P[0] = { x: a.x, y: a.y }; P[P.length - 1] = { x: b.x, y: b.y };
  const out = [P[0]];
  for (let i = 0; i < P.length - 1;) {
    let j = P.length - 1;
    while (j > i + 1 && !_clearM(P[i], P[j], blk, step4, cm)) { j--; if (Y && _yo(Y, 64)) yield 0; }
    out.push(P[j]); i = j;
  }
  return out;
}
//   꺾은 줄 한 토막(인덱스 lo..hi)을 다시 당긴다 — 고쳐 이은 마디 앞뒤 꼭짓점까지(이어 붙인 자리의 V 꼴을 편다 · 곧은 줄이 열린 동안 건너뛴다 · 짧아지기만 한다)
function _pullWin(P, lo, hi, blk, step4) { return _drive(_pullWinG(P, lo, hi, blk, step4, null, null)); }
function* _pullWinG(P, lo, hi, blk, step4, Y, cm) {   // ★[T1492] 생성기(곧은 줄 하나 = 무게 64 · cm = 곧은 줄 기억)
  lo = Math.max(0, lo); hi = Math.min(P.length - 1, hi);
  if (hi - lo < 2) return P;
  const out = [P[lo]];
  for (let i = lo; i < hi;) { let j = hi; while (j > i + 1 && !_clearM(P[i], P[j], blk, step4, cm)) { j--; if (Y && _yo(Y, 64)) yield 0; } out.push(P[j]); i = j; }
  return P.slice(0, lo).concat(out, P.slice(hi + 1));
}
//   막힌 이음 고치기 — 꺾은 줄의 마디가 막혔으면(칸 · 변) 그 두 끝 사이 칸 A*(상자를 넓혀 가며) + 줄 당기기로 갈아 끼운다 · 못 고치면 그 마디 그대로(셈)
//   (교역로 A* 의 몸 칸 잇기 `_t1327Finish` 가 못 이은 이음 — 코스 격자 마디가 긴 담 건너편에 붙은 끝 · 켬에서만 부른다)
//   ★[T1466] 막힌 이음 고치기 앞 — `_fine` 이 받을 가장 큰 상자(FIX_PAD 큰 차례 · 칸 수 문턱 그대로) 안에서 두 끝을 양쪽에서 번갈아 넓힌다(같은 걸음 술어 — 막힌 칸 · 대각 모서리 · 변).
//     한쪽이 다 돌도록 못 만나면 끊김 = 그보다 작은 상자도 다 끊김(작은 상자 ⊂ 큰 상자) · 받을 상자가 없거나 끝 칸이 막혔으면 `_fine` 이 늘 null. 만나면 종전 차례 그대로 고친다.
let FAST_FIX = false;
function setFastFix(v) { FAST_FIX = !!v; }
function _fixCut(ax, ay, bx, by, blk, step8) { return _drive(_fixCutG(ax, ay, bx, by, blk, step8, null)); }
//   ★[T1492] 끊김 보기 기억(켬 · 판정 하나 안 · 걸음마다 따로 받은 Map — 두 끝 · 같은 술어 = 같은 답)
function* _fixCutM(ax, ay, bx, by, blk, step8, Y, fm) {
  if (!fm) return yield* _fixCutG(ax, ay, bx, by, blk, step8, Y);
  const k = ax + ',' + ay + ',' + bx + ',' + by; let v = fm.get(k);
  if (v === undefined) { v = yield* _fixCutG(ax, ay, bx, by, blk, step8, Y); fm.set(k, v); st.fmMiss = (st.fmMiss | 0) + 1; } else st.fmHit = (st.fmHit | 0) + 1;
  return v;
}
function* _fixCutG(ax, ay, bx, by, blk, step8, Y) {   // ★[T1492] 생성기(넓힘 한 쌍 = 무게 2)
  let pad = -1; for (let k = FIX_PAD.length - 1; k >= 0; k--) { const p = FIX_PAD[k], W = Math.abs(ax - bx) + 2 * p + 1, H = Math.abs(ay - by) + 2 * p + 1; if (W * H <= REPAIR_MAX_NODES * 4) { pad = p; break; } }
  if (pad < 0 || blk(ax, ay) || blk(bx, by)) return true;
  const x0 = Math.min(ax, bx) - pad, y0 = Math.min(ay, by) - pad, x1 = Math.max(ax, bx) + pad, y1 = Math.max(ay, by) + pad, W = x1 - x0 + 1, N = W * (y1 - y0 + 1);
  const mk = new Uint8Array(N), QA = [ax, ay], QB = [bx, by];
  mk[(ay - y0) * W + (ax - x0)] = 1; mk[(by - y0) * W + (bx - x0)] = 2;
  let ha = 0, hb = 0;
  const go = (fx, fy, tx, ty) => { const dx = tx - fx, dy = ty - fy; if (blk(tx, ty)) return false; if (dx && dy && (blk(fx + dx, fy) || blk(fx, fy + dy))) return false; return !step8(fx, fy, tx, ty); };   // = `_fine` 이웃 술어(fx,fy → tx,ty)
  const grow = (Q, h, side) => {   // 한 칸 넓힌다 — 돌려줌: 0 이어 감 · 1 만났다
    const x = Q[h], y = Q[h + 1];
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      const nx = x + dx, ny = y + dy; if (nx < x0 || ny < y0 || nx > x1 || ny > y1) continue;
      if (side === 1 ? !go(x, y, nx, ny) : !go(nx, ny, x, y)) continue;   // 뒤쪽(b)은 그 칸으로 드는 걸음
      const j = (ny - y0) * W + (nx - x0), m = mk[j];
      if (m === side) continue; if (m) return 1;
      mk[j] = side; Q.push(nx, ny);
    }
    return 0;
  };
  for (;;) {
    if (Y && _yo(Y, 2)) yield 0;
    if (ha >= QA.length || hb >= QB.length) return true;   // 한쪽이 다 돌았다 — 끊김
    if (grow(QA, ha, 1)) return false; ha += 2;
    if (grow(QB, hb, 2)) return false; hb += 2;
  }
}
//   ★[T1466] 고치기 전에 — 고쳐도 줄 검사(`clearRoute(·, M)`)에서 떨어질 것이 뻔한가: 막힌 이음 가운데 가장 큰 상자에서도 끊긴(`_fixCut`) 것이 있고, 그 곧은 줄(고치기가 그대로 남긴다)이
//     그 걸음의 막힘을 지난다 = 다른 이음을 어떻게 고쳐도 그 길은 줄 검사에서 떨어진다(같은 답 · 칸 A* 를 안 돌린다)
function fixDoomed(pts, blk, step4, M) { return _drive(fixDoomedG(pts, blk, step4, M, null, null)); }
function* fixDoomedG(pts, blk, step4, M, Y, fm) {   // ★[T1492] 생성기 · fm = 끊김 보기 기억(켬)
  if (!pts || pts.length < 2) return false;
  const e8 = (fx, fy, tx, ty) => { const sx = tx - fx, sy = ty - fy; if (sx && sy) { const a = !step4(fx, fy, fx + sx, fy) && !step4(fx + sx, fy, tx, ty); const b = !step4(fx, fy, fx, fy + sy) && !step4(fx, fy + sy, tx, ty); return !(a || b); } return step4(fx, fy, tx, ty); };
  const cb = (x, y) => cellBlkM(x, y, M), eb = (fx, fy, tx, ty) => edgeStepM(fx, fy, tx, ty, M);
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i];
    if (clearLine(R.cellsOf, a, b, blk, step4)) continue;
    if (clearLine(R.cellsOf, a, b, cb, eb)) continue;
    if (yield* _fixCutM(Math.floor(a.x / SZ), Math.floor(a.y / SZ), Math.floor(b.x / SZ), Math.floor(b.y / SZ), blk, e8, Y, fm)) { st.fixDoom = (st.fixDoom | 0) + 1; return true; }
  }
  return false;
}
function fixRoute(pts, blk, step4) { return _drive(fixRouteG(pts, blk, step4, null, null)); }
function* fixRouteG(pts, blk, step4, Y, fm) {   // ★[T1492] 생성기 · fm = 끊김 보기 기억(켬)
  if (!pts || pts.length < 2) return pts;
  const e8 = (fx, fy, tx, ty) => { const sx = tx - fx, sy = ty - fy; if (sx && sy) { const a = !step4(fx, fy, fx + sx, fy) && !step4(fx + sx, fy, tx, ty); const b = !step4(fx, fy, fx, fy + sy) && !step4(fx, fy + sy, tx, ty); return !(a || b); } return step4(fx, fy, tx, ty); };
  let out = null;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i];
    if (clearLine(R.cellsOf, a, b, blk, step4)) { if (out) out.push(b); continue; }
    if (!out) out = pts.slice(0, i);
    if (FAST_FIX && (yield* _fixCutM(Math.floor(a.x / SZ), Math.floor(a.y / SZ), Math.floor(b.x / SZ), Math.floor(b.y / SZ), blk, e8, Y, fm))) { st.fixFail = (st.fixFail | 0) + 1; st.fixCut = (st.fixCut | 0) + 1; out.push(b); continue; }   // ★[T1466] 가장 큰 상자 안에서도 두 끝이 안 이어진다 = 상자마다 칸 A* 가 다 못 찾는다(같은 답 · 먼저 안다)
    const cells = yield* _fineAnyG(Math.floor(a.x / SZ), Math.floor(a.y / SZ), Math.floor(b.x / SZ), Math.floor(b.y / SZ), blk, e8, FIX_PAD, Y);
    if (!cells) { st.fixFail = (st.fixFail | 0) + 1; out.push(b); continue; }
    const mid = yield* _pullG(cells, a, b, blk, step4, Y, null); for (let k = 1; k < mid.length; k++) out.push(mid[k]);
    st.fix = (st.fix | 0) + 1;
  }
  return out || pts;
}
//   길 전체(또는 상자 [x0,y0,x1,y1] 둘레 마디만)가 막혔나 — 걸음 2 의 막힘(마을 것 · 사유지 칸 · 지나는 칸은 열림 · 주인 없는 구조물은 안 본다 — 캐러밴이 친다)
//   M = 그 걸음(판정이 구한 길은 그 걸음의 막힘으로 본다 — 걸음 3 · 4 는 내준 사유지가 열림) · 지형은 안 본다(지형은 길을 판 A* 가 이미 본다 · 끔 판의 곧은 줄 폴백과 같은 뜻)
function clearRoute(pts, box, M) {
  if (!pts || pts.length < 2) return true;
  const cb = M ? (x, y) => cellBlkM(x, y, M) : cellBlk, eb = M ? (fx, fy, tx, ty) => edgeStepM(fx, fy, tx, ty, M) : edgeStep;
  if (box && PLEN_MEMO && pts.length >= 64 && _segIdxHas(pts)) {   // ★[T1914] 켬 — 마디 상자 색인으로 상자 둘레 마디만(같은 마디 · 같은 답)
    const SI = _segIdx(pts), S2 = new Set();
    for (let gy = Math.floor(box[1] - 3) >> 4; gy <= Math.floor(box[3] + 3) >> 4; gy++) for (let gx = Math.floor(box[0] - 3) >> 4; gx <= Math.floor(box[2] + 3) >> 4; gx++) { const L = SI.get(gy * 65536 + gx); if (L) for (const i of L) S2.add(i); }
    for (const i of [...S2].sort((p, q) => p - q)) {
      const a = pts[i - 1], b = pts[i];
      const ax = a.x / SZ, ay = a.y / SZ, bx = b.x / SZ, by = b.y / SZ; if (Math.max(ax, bx) < box[0] - 2 || Math.min(ax, bx) > box[2] + 2 || Math.max(ay, by) < box[1] - 2 || Math.min(ay, by) > box[3] + 2) continue;
      if (!clearLine(R.cellsOf, a, b, cb, eb)) return false;
    }
    return true;
  }
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i];
    if (box) { const ax = a.x / SZ, ay = a.y / SZ, bx = b.x / SZ, by = b.y / SZ; if (Math.max(ax, bx) < box[0] - 2 || Math.min(ax, bx) > box[2] + 2 || Math.max(ay, by) < box[1] - 2 || Math.min(ay, by) > box[3] + 2) continue; }
    if (!clearLine(R.cellsOf, a, b, cb, eb)) return false;
  }
  return true;
}
//   길이 지나는 사유지 칸들(그 길이 지나는 칸 가운데 사유지인 것 — 걸음 3 · 4 가 내준 칸 · 사유지가 내준 칸)
function claimsOn(pts) {
  if (S.claimsDirty) _claimsBuild();
  const out = new Map();
  if (!pts || !S.claimCells.size) return out;
  for (let i = 1; i < pts.length; i++) R.cellsOf(pts[i - 1], pts[i], (x, y) => { const o = S.claimCells.get(K(x, y)); if (o) { let s = out.get(o.id); if (!s) out.set(o.id, s = new Set()); s.add(K(x, y)); } return false; });
  return out;
}
//   구조물 표 지문(급마다 칸 · 변 · 사유지 칸 열쇠 · 지나는 칸을 정렬해 sha1 앞 12) — 교역로 디스크 캐시 열쇠(같은 세계 · 같은 구조물 = 같은 길)
function sig() {
  if (S.claimsDirty) _claimsBuild();
  const a = [];
  for (const c of CLS) { for (const k of S.cell[c].keys()) a.push(c + 'c' + k); for (const k of S.edge[c].keys()) a.push(c + 'e' + k); }
  for (const [k, o] of S.claimCells) a.push('p' + o.lvl + (o.pass ? 'x' : '') + k);
  return require('crypto').createHash('sha1').update(a.sort().join(',')).digest('hex').slice(0, 12);
}
// ── ④ 판정 ───────────────────────────────────────────────────────
//   ctx(마을 시뮬이 준다) = { terrBlk(x,y) — 지형(물 · 바위 · 다리 칸 열림) · routeTemp(piece, x0,y0,x1,y1, M) → pts|null — 그 조각을 잠깐 넣고 그 걸음(모드)으로 교역로 A* ·
//     ends(key) → [x0,y0,x1,y1] 쌍 두 끝(px) }
let J = null;
function bindJudge(ctx) { J = ctx; }
//   meta = { cls: 2(마을 밖 사유지) | 3(마을 땅 위 사유지) | 4(마을 건물), max: 갈 걸음(2 · 3 · 5 — NPC 마을 = 2), early: 처음 내줌에서 끝(NPC 터 고르기 · 사유지 한 칸 — 한 쌍이라도 못 비키면 그 칸은 길이 지나는 칸이라 다른 쌍도 그대로 지난다) }
function judgeBegin(piece, meta) {
  if (S.claimsDirty) _claimsBuild();   // 판 번호를 잡기 앞에 사유지 표를 세운다(안 그러면 판정 첫 물음이 표를 세우며 판을 올려 막 시작한 판정이 낡는다)
  const m = Object.assign({ cls: 4, max: 5, early: false }, meta || {});
  return { piece, meta: m, phase: 'pairs', touch: null, groups: null, q: null, res: new Map(), stepOf: new Map(), passBy: new Map(), fail: [], ratios: [], verdict: null, cpu: 0, n: { rep: 0, seg: 0, full: 0, s3: 0, s4: 0, s5: 0, hit: 0 }, tm: { rep: 0, seg: 0, full: 0, s3: 0, s4: 0, s5: 0 }, cache: new Map(), Ms: new Map(), sVer: S.ver, t0: Date.now(), fs: null, tg: null, tt: null };   // fs = ★[T1466] 한 번 훑기 판정의 일 칸(끔 = null)
}
//   긴 마디에 창 — 첫 닿는 마디에서 조각 투영점 WIN 앞 · 끝 닿는 마디에서 WIN 뒤에 꼭짓점을 넣는다(같은 줄 위 — 길은 그대로 · 사본)
function _window(m, pc) {
  const P = m.pts, i0 = m.i0, i1 = m.i1;
  const cut = (a, b, back) => { const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy); if (L < 2 * WIN) return null; let t = ((pc.x - a.x) * dx + (pc.y - a.y) * dy) / (L * L); t = Math.max(0, Math.min(1, t)); const tt = back ? t - WIN / L : t + WIN / L; if (tt <= 0.02 || tt >= 0.98) return null; return { x: Math.round(a.x + dx * tt), y: Math.round(a.y + dy * tt) }; };
  const c0 = cut(P[i0], P[i0 + 1], true), c1 = cut(P[i1 - 1], P[i1], false);
  if (!c0 && !c1) return;
  const Q = P.slice(); let j0 = i0, j1 = i1;
  if (c1) Q.splice(j1, 0, c1);
  if (c0) { Q.splice(j0 + 1, 0, c0); j0 += 1; j1 += 1; }
  m.pts = Q; m.i0 = j0; m.i1 = j1;
}
function _spliced(m, mid) { return m.pts.slice(0, m.i0 + 1).concat(mid.slice(1, mid.length - 1), m.pts.slice(m.i1)); }
function _spanLen(m) { let L = 0; for (let i = m.i0 + 1; i <= m.i1; i++) L += Math.hypot(m.pts[i].x - m.pts[i - 1].x, m.pts[i].y - m.pts[i - 1].y); return L; }
function _base(key, pts) { const f = F.get(key); return f ? f.len : plen(pts); }
const _idNum = (id) => { const m = /(\d+)$/.exec(String(id)); return m ? +m[1] : 0; };
//   걸음 3 · 4 의 사유지 후보 — 그 쌍의 지금 길 상자 둘레(CLAIM_NEAR 칸) 사유지(그 급 · 지나는 칸 아닌 것) · 나중 선포부터
function _claimCand(m, lvl) {
  if (S.claimsDirty) _claimsBuild();
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const p of m.pts) { const x = p.x / SZ, y = p.y / SZ; if (x < x0) x0 = x; if (y < y0) y0 = y; if (x > x1) x1 = x; if (y > y1) y1 = y; }
  x0 -= CLAIM_NEAR; y0 -= CLAIM_NEAR; x1 += CLAIM_NEAR; y1 += CLAIM_NEAR;
  const L = [];
  for (const o of S.claimIds.values()) { if (o.lvl !== lvl || o.pass) continue; const k = o.cells[0]; const x = KX(k), y = KY(k); if (x >= x0 && x <= x1 && y >= y0 && y <= y1) L.push(o); }
  L.sort((a, b) => b.t - a.t || _idNum(b.id) - _idNum(a.id) || String(b.id).localeCompare(String(a.id)));   // 같은 시각이면 나중에 선 행(존 사유지 id 의 수)
  return L;
}
// ═══ ★★[T1466 2026-11-23] 떠나는 마을마다 한 번 훑기(㉮ · 손잡이 `T1466_ROAD_FAST` — 마을 시뮬이 `job.fast` 를 단다 · 끔 = 아래를 아무도 안 부른다) ═══
//   쌍 전체를 다시 구해야 하는 쌍(줄기 고쳐 잇기가 못 한 쌍 — T1440 의 마디 다시 구하기 · 쌍 전체 자리)을 끝 마을로 묶는다:
//     떠나는 마을 = 그 판정이 닿은 쌍 가운데 더 많은 쌍에 끼인 끝(같으면 열쇠 앞) · 그 마을에서 그 마을이 끼인 아직 안 끝난 쌍의 목적 마을 전부까지 한 번에(J.multiBegin · J.multiStep).
//   쌍 하나의 답 = 그 훑기의 길(같은 3배 · 같은 당기기 · 같은 걸음 내림 — T1440 'full' 줄 그대로). 걸음 3 · 4 · 5 는 T1440 그대로(걸음마다 사유지 허락이 쌍마다 다르다).
//   한 칸 조각(또는 끝까지 다 보는 판정)이면 차수 큰 쌍부터 본다 — 답은 같다(한 칸이면 내준 쌍이 누구든 길이 지나는 칸은 그 칸 · 보호면 쌍마다 따로) · 처음 내줌을 빨리 만난다.
function _fastPairs(job) {
  const deg = new Map();
  for (const m of job.touch) { const ab = String(m.key).split('_'); m.a = ab[0]; m.b = ab[1]; for (const v of ab) deg.set(v, (deg.get(v) || 0) + 1); }
  job.fs = { deg, S: new Map(), runs: 0, pops: 0, cpu: 0, keys: new Set(), cur: null };
  const free = !(job.meta.early && job.piece.cells.length > 1);   // 여러 칸 조각 · 처음 내줌에서 끝 = 내준 쌍이 길이 지나는 칸을 정한다 — T1440 차례 그대로
  if (free) {
    const src = (m) => { const da = deg.get(m.a) || 0, db = deg.get(m.b) || 0; return da >= db ? da : db; };
    for (const g of job.groups) g.dmax = Math.max(...g.members.map(src));
    job.groups.sort((x, y) => y.dmax - x.dmax);   // 안정 정렬 — 같은 차수는 T1440 차례
  }
}
function _fastQ(job, pend, s) { for (let i = pend.length - 1; i >= 0; i--) if (!job.res.has(pend[i].key)) job.q.unshift({ k: 'mfull', m: pend[i], s }); }
//   그 쌍의 훑기(떠나는 마을 · 걸음) — 없으면 세운다(목적 = 그 마을이 끼인 쌍 가운데 아직 안 끝난 쌍의 다른 끝 전부)
function _fastSearch(job, m, s, M) {
  const F = job.fs, da = F.deg.get(m.a) || 0, db = F.deg.get(m.b) || 0, vid = da >= db ? m.a : m.b;
  const sk = s + '|' + vid; let SS = F.S.get(sk);
  if (SS) return SS;
  if (s === 2 && !S.cell.U.size && !S.edge.U.size && F.S.has('1|' + vid)) { SS = F.S.get('1|' + vid); F.S.set(sk, SS); F.same = (F.same | 0) + 1; return SS; }   // 주인 없는 구조물이 하나도 없다 = 걸음 2 그래프 = 걸음 1 그래프(같은 답)
  const e = J.ends(m.key); if (!e) return null;
  const src = vid === m.a ? { x: e[0], y: e[1] } : { x: e[2], y: e[3] }, seen = new Set(), tg = [];
  for (const o of job.touch) {
    if (job.res.has(o.key) || o.pins || (o.a !== vid && o.b !== vid)) continue;   // ★[T1470] 못 쌍은 제 마디로
    const other = o.a === vid ? o.b : o.a; if (seen.has(other)) continue;
    const eo = J.ends(o.key); if (!eo) continue;
    seen.add(other); const eb = MULT * _base(o.key, o.pts); tg.push(o.a === vid ? { id: other, x: eo[2], y: eo[3], rev: false, eb } : { id: other, x: eo[0], y: eo[1], rev: true, eb });   // eb = T1440 쌍 전체 다시 구하기의 3배 타원(같은 두 끝 · 같은 문턱)
  }
  SS = J.multiBegin(job.piece, M, src, tg, job.fast); SS.vid = vid; F.S.set(sk, SS); F.cur = SS; _sliceOn(job, SS);
  return SS;
}
//   마디 훑기 — 창 앞 끝(px 그대로)에서 같은 앞 끝 · 같은 걸음의 무리 뒤 끝 전부까지(길은 앞 끝 → 뒤 끝 · T1440 `routeTemp(a → b)` 차례)
const _gbId = (g) => 'gb:' + g.b.x + ',' + g.b.y;
function _segSearch(job, g, s, M) {
  const F = job.fs, sk = 's' + s + '|' + g.a.x + ',' + g.a.y; let SS = F.S.get(sk);
  if (SS) return SS;
  const seen = new Set(), tg = [];
  for (const o of job.groups) { if (o.a.x !== g.a.x || o.a.y !== g.a.y) continue; const id = _gbId(o); if (seen.has(id)) continue; seen.add(id); let eb = 0; for (const m of o.members) eb = Math.max(eb, MULT * _base(m.key, m.pts) - (plen(m.pts) - _spanLen(m))); if (eb > 0) tg.push({ id, x: o.b.x, y: o.b.y, rev: false, eb }); }   // eb = 그 무리 마디 문턱(쌍마다 3배 − 마디 밖 길이 · 가장 너그러운 것 — T1440 은 아직 못 비킨 쌍만으로 잰다 · 이것은 그 위)
  SS = J.multiBegin(job.piece, M, { x: g.a.x, y: g.a.y }, tg, job.fast); SS.vid = null; F.S.set(sk, SS); F.cur = SS; _sliceOn(job, SS);
  return SS;
}
//   ★[T1492] 켬 — 한 번 훑기도 과녁마다 몸 칸 길(잇기 · 고치기)을 끊어 돈다 · 끊김 보기 기억은 판정 하나가 나눠 쓴다(걸음 물건마다 따로)
function _sliceOn(job, SS) { if (job.slice && SS) { SS.slice = true; SS.fm = job.fm || (job.fm = new Map()); } }
//   판정을 버리거나 다시 세울 때 — 쥔 버퍼를 놓는다
function fastFree(job) { if (!job || !job.fs || !J || !J.multiFree) return; for (const SS of job.fs.S.values()) J.multiFree(SS); }
//   ★★[T1470] 못 — 주인이 "길이 그대로 지나가게"를 고른 사유지 칸(claims 의 길이 지나는 칸 가운데 그 고름 · 끔 = 없음). 그 쌍의 지금 길이 지나는 못을 지나는 차례대로.
//     못은 개인 사유지 급(마을 밖 2 · 마을 땅 3) — 이 판정의 급이 더 크면(마을 건물 등) 못이 내준다(판정 50 급 그대로) · 조각 안 칸은 못이 아니다(남의 칸은 못 잡는다).
function _pinsOn(pts, Pc, cls) {
  const out = [], seen = new Set();
  if (!pts || pts.length < 2) return out;
  for (let i = 1; i < pts.length; i++) R.cellsOf(pts[i - 1], pts[i], (x, y) => { const k = K(x, y), o = S.claimCells.get(k); if (o && o.pin && o.lvl >= cls && !Pc.has(k) && !seen.has(k)) { seen.add(k); out.push({ k, id: o.id, i }); } return false; });
  return out;
}
//   못에서 나눈 마디로 새 길 — 조각에 안 닿는 마디는 지금 길 그대로 · 닿는 마디는 두 끝 사이를 그 걸음으로(T1466 켬이면 한 번 훑기 틀 · 끔이면 T1440 routeTemp) · 다 이으면 줄 검사
//     돌려줌: 길 | null(못 잇는다 · 3배 넘음) | 'wait'(한 번 훑기가 몫을 다 썼다 — 이 일을 다시)
function _pinRoute(job, m, M, t, left) {
  const P = m.ref, pins = m.pins, Pc = new Set(job.piece.cells);
  if (!t.sec) {
    const B = [{ x: P[0].x, y: P[0].y, i: 1 }].concat(pins.map((q) => ({ x: KX(q.k) * SZ + SZ / 2, y: KY(q.k) * SZ + SZ / 2, i: q.i })));
    const secs = [];
    for (let j = 0; j < B.length; j++) {
      const a = B[j], end = j + 1 < B.length ? B[j + 1] : null, pts = [{ x: a.x, y: a.y }];
      const i1 = end ? end.i : P.length; for (let i = a.i; i < i1; i++) pts.push(P[i]);
      pts.push(end ? { x: end.x, y: end.y } : P[P.length - 1]);
      if (!end) pts.splice(pts.length - 1, 1);   // 마지막 마디 끝 = 지금 길 끝(위 줄에서 이미 넣었다)
      let hit = false; for (let i = 1; i < pts.length && !hit; i++) R.cellsOf(pts[i - 1], pts[i], (x, y) => { if (Pc.has(K(x, y))) { hit = true; return true; } return false; });
      secs.push({ pts, hit, len: plen(pts) });
    }
    t.sec = secs; t.si = 0;
  }
  const base = _base(m.key, P), secs = t.sec;
  for (; t.si < secs.length; t.si++) {
    const q = secs[t.si]; if (!q.hit || q.done) continue;
    const other = secs.reduce((a, z, i) => a + (i === t.si ? 0 : z.len), 0);
    if (MULT * base - other <= 0) return null;
    //   먼저 창(그 마디에서 조각에 닿는 줄 앞 · 뒤로 WIN — T1440 창과 같은 자) 사이만 · 못 찾으면 마디 전체
    if (!q.win) {
      let i0 = -1, i1 = -1;
      for (let i = 1; i < q.pts.length; i++) { let h = false; R.cellsOf(q.pts[i - 1], q.pts[i], (x, y) => { if (Pc.has(K(x, y))) { h = true; return true; } return false; }); if (h) { if (i0 < 0) i0 = i; i1 = i; } }
      const back = (i, d) => { let p = q.pts[i]; for (let k = i; k > 0; k--) { const a = q.pts[k - 1], L = Math.hypot(p.x - a.x, p.y - a.y); if (L >= d) { const f = d / L; return { pt: { x: Math.round(p.x + (a.x - p.x) * f), y: Math.round(p.y + (a.y - p.y) * f) }, k: k - 1 }; } d -= L; p = a; } return { pt: q.pts[0], k: -1 }; };
      const fwd = (i, d) => { let p = q.pts[i]; for (let k = i; k < q.pts.length - 1; k++) { const b = q.pts[k + 1], L = Math.hypot(b.x - p.x, b.y - p.y); if (L >= d) { const f = d / L; return { pt: { x: Math.round(p.x + (b.x - p.x) * f), y: Math.round(p.y + (b.y - p.y) * f) }, k: k + 1 }; } d -= L; p = b; } return { pt: q.pts[q.pts.length - 1], k: q.pts.length }; };
      const ws = back(i0 - 1, WIN), we = fwd(i1, WIN);
      const head = ws.k < 0 ? [] : q.pts.slice(0, ws.k + 1), tail = we.k >= q.pts.length ? [] : q.pts.slice(we.k);
      q.win = { ws, we, head, tail, keep: plen(head.concat([ws.pt])) + plen([we.pt].concat(tail)), stage: 0 };
    }
    const W0 = q.win, whole = W0.stage === 1;
    const a = whole ? q.pts[0] : W0.ws.pt, b = whole ? q.pts[q.pts.length - 1] : W0.we.pt, bound = MULT * base - other - (whole ? 0 : W0.keep);
    let mid = null;
    if (bound > 0) {
      const ck = (M === M1 ? '1' : M === M2 ? '2' : 'J') + '|' + a.x + ',' + a.y + ',' + b.x + ',' + b.y, C0 = job.pinC || (job.pinC = new Map());
      if (C0.has(ck) && (C0.get(ck).mid || C0.get(ck).bound >= bound)) mid = C0.get(ck).mid;
      else {
        if (job.fast && J.multiBegin) {
          if (!t.SS) { t.SS = J.multiBegin(job.piece, M, { x: a.x, y: a.y }, [{ id: 'pin', x: b.x, y: b.y, rev: false, eb: bound }], job.fast); _sliceOn(job, t.SS); }
          if (t.SS.ph !== 3 && !J.multiStep(t.SS, left, job.head)) return 'wait';
          mid = t.SS.out.get('pin') || null; if (J.multiFree) J.multiFree(t.SS); t.SS = null;
        } else mid = J.routeTemp(job.piece, a.x, a.y, b.x, b.y, M, bound);
        if (mid && plen(mid) > bound) mid = null;
        C0.set(ck, { mid, bound });
      }
    }
    if (!mid || mid.length < 2) { if (!whole) { W0.stage = 1; t.si--; continue; } return null; }   // 창 안에 없으면 마디 전체로 한 번 더
    const inner = mid.slice(1, mid.length - 1);
    q.pts = whole ? [{ x: a.x, y: a.y }].concat(inner, [{ x: b.x, y: b.y }]) : W0.head.concat([W0.ws.pt], inner, [W0.we.pt], W0.tail);
    q.len = plen(q.pts); q.done = true;
  }
  const out = [];
  for (const q of secs) for (const p of q.pts) { const l = out[out.length - 1]; if (!l || l.x !== p.x || l.y !== p.y) out.push(p); }
  t.sec = null;
  return clearRoute(out, null, M) ? out : null;
}
function judgeStep(job, budgetMs) {
  const c0 = cpu();
  const over = () => budgetMs > 0 && cpu() - c0 >= budgetMs;   // 몫 = CPU 시간(가상 시계 판에서도 닳는다)
  //   ★[T1492] 몫 시계 — 이 몫의 시작 · 몫(앞 몫에서 선 일이 이 몫에 다시 돈다 — 일 생성기 · 덩어리 생성기가 이 칸을 읽는다)
  const CK = job.ck || (job.ck = { c0: 0, b: 0, n: 0 }); CK.c0 = c0; CK.b = budgetMs; CK.n = 0;
  const Y = job.slice ? CK : null;   // 켬만 덩어리가 선다
  const left = () => (CK.b > 0 ? Math.max(0.5, CK.b - (cpu() - CK.c0)) : 0);
  const piece = job.piece, meta = job.meta;
  const Pc = new Set(piece.cells), Pe = new Set(piece.edges);
  const blkOf = (M) => (x, y) => J.terrBlk(x, y) || cellBlkM(x, y, M) || Pc.has(K(x, y));
  const e4Of = (M) => (fx, fy, tx, ty) => edgeStepM(fx, fy, tx, ty, M) || (Pe.size > 0 && Pe.has(_ek(fx, fy, tx, ty)));
  const e8Of = (e4) => (fx, fy, tx, ty) => { const sx = tx - fx, sy = ty - fy; if (sx && sy) { const a = !e4(fx, fy, fx + sx, fy) && !e4(fx + sx, fy, tx, ty); const b = !e4(fx, fy, fx, fy + sy) && !e4(fx, fy + sy, tx, ty); return !(a || b); } return e4(fx, fy, tx, ty); };
  const MS = { 1: M1, 2: M2 };
  const ok = (m, s, pts, M) => {   // 그 쌍이 이 걸음에서 통과
    job.res.set(m.key, pts); job.stepOf.set(m.key, s); st.step[s]++;
    if (pts) job.ratios.push(plen(pts) / _base(m.key, m.pts));
    if (s >= 3 && pts) { const on = claimsOn(pts); const pb = new Map(); for (const [id, cs] of on) { const o = S.claimIds.get(id); if (o && !o.pass && ((o.lvl === 2 && M.P2) || (o.lvl === 3 && M.P3))) pb.set(id, [...cs]); } if (pb.size) job.passBy.set(m.key, pb); }
  };
  const next = (m, s) => {   // 이 걸음에서 못 했다 — 다음 걸음(급이 허락하는 데까지)
    const n = s + 1;
    if (m.pins && (n >= 3 || n > meta.max)) { const F = job.pinFail || (job.pinFail = new Set()); for (const q of m.pins) F.add(q.id); }   // ★[T1470] 못을 지나야 하는 쌍이 못 비켰다 — 못 주인을 적는다(물음 글)
    if (m.pins && n >= 3 && n <= meta.max) { job.fail.push(m); st.stepFail++; if (meta.early) { job.res.clear(); job.stepOf.clear(); job.passBy.clear(); job.verdict = 'yield'; job.phase = 'done'; } return; }   // ★[T1470] 못 쌍은 걸음 1 · 2 까지(남의 사유지를 지나게 하지 않는다 — 걸음 3 · 4 는 남의 사유지가 내주는 걸음)
    if (n > meta.max) { job.fail.push(m); st.stepFail++; if (meta.early) { job.res.clear(); job.stepOf.clear(); job.passBy.clear(); job.verdict = 'yield'; job.phase = 'done'; } return; }   // early = 처음 내줌에서 끝(그 조각은 내준다 — 앞서 비킨 쌍도 길을 안 바꾼다)
    if (n === 2 && m.pins) job.q.unshift({ k: 'pin', m, s: 2 });   // ★[T1470]
    else if (n === 2) job.q.unshift({ k: 'rep', g: { a: m.pts[m.i0], b: m.pts[m.i1], members: [m], pend: [] }, s: 2 });   // 걸음 2 도 줄기 고쳐 잇기부터(같은 두 끝 = 같은 답 — 판정 안 메모)
    else job.q.unshift({ k: 's' + n, m, s: n });
  };
  //   ★★[T1492] 일 하나 = 생성기(아래 갈래 글자 그대로 · `continue` → `return` · 한 번 훑기 몫이 다하면 `yield` — 다음 몫에 그 자리부터 · 켬이면 덩어리 안에서도 선다)
  //     끔(Y 없음 · cm 없음)은 한 번 훑기 몫에서만 선다 — 종전은 그 일을 줄 머리에 되돌려 다음 몫에 처음부터 했다(그 앞 글자는 같은 훑기를 다시 집는 것뿐 — 같은 셈 · 같은 답).
  function* task(t) {
    const cm = job.slice ? new Map() : null;   // ★[T1492] 곧은 줄 기억 — 이 일 안(쌍마다 줄 당기기가 같은 마디를 거듭 본다)
      if (t.k === 'rep') {
        const g = t.g, M = MS[t.s], blk = blkOf(M), e4 = e4Of(M);
        job.n.rep++; st.rep++;
        const ax = Math.floor(g.a.x / SZ), ay = Math.floor(g.a.y / SZ), bx = Math.floor(g.b.x / SZ), by = Math.floor(g.b.y / SZ);
        const ck = 'r' + t.s + '|' + ax + ',' + ay + ',' + bx + ',' + by, ck1 = 'r1|' + ax + ',' + ay + ',' + bx + ',' + by, P0 = REPAIR_PAD[REPAIR_PAD.length - 1];
        let cells = job.cache.get(ck);
        if (cells === undefined && t.s === 2 && job.cache.has(ck1) && !uIn(Math.min(ax, bx) - P0, Math.min(ay, by) - P0, Math.max(ax, bx) + P0, Math.max(ay, by) + P0)) { cells = job.cache.get(ck1); job.n.same = (job.n.same | 0) + 1; }   // 상자에 U 없음 = 걸음 1 과 같은 답
        if (cells === undefined) { cells = yield* _fineAnyG(ax, ay, bx, by, blk, e8Of(e4), REPAIR_PAD, Y); job.cache.set(ck, cells); } else job.n.hit++;
        if (!cells) { st.repFail++; g.pend = g.members.slice(); job.q.unshift({ k: 'seg', g, s: t.s }); return; }
        const mid = yield* _pullG(cells, g.a, g.b, blk, e4, Y, cm), dl = plen(mid);
        g.pend = [];
        for (const m of g.members) {
          const nl = plen(m.pts) - _spanLen(m) + dl;
          if (nl <= MULT * _base(m.key, m.pts)) ok(m, t.s, yield* _pullWinG(_spliced(m, mid), m.i0 - 3, m.i0 + mid.length - 1 + 3, blk, e4, Y, cm), M);
          else g.pend.push(m);
        }
        if (g.pend.length) job.q.unshift({ k: 'seg', g, s: t.s });
      } else if (t.k === 'seg') {
        const g = t.g, M = MS[t.s], blk = blkOf(M), e4 = e4Of(M);
        let sb = 0; for (const m of g.pend) sb = Math.max(sb, MULT * _base(m.key, m.pts) - (plen(m.pts) - _spanLen(m)));   // 그 마디가 쓸 수 있는 길이(쌍마다 3배 − 마디 밖 길이 · 가장 너그러운 것)
        const ck = 'g' + t.s + '|' + g.a.x + ',' + g.a.y + ',' + g.b.x + ',' + g.b.y, c = job.cache.get(ck);   // 같은 두 끝 · 같은 걸음 = 같은 답(못 찾았으면 그 길이 문턱 안에서는 없다)
        const c1 = t.s === 2 ? job.cache.get('g1|' + g.a.x + ',' + g.a.y + ',' + g.b.x + ',' + g.b.y) : null;
        let mid;
        if (c && (c.mid || c.sb >= sb)) { mid = c.mid; job.n.hit++; }
        else if (c1 && !c1.mid && c1.sb >= sb && !uIn(..._ellBox(g.a.x, g.a.y, g.b.x, g.b.y, sb))) { mid = null; job.n.same = (job.n.same | 0) + 1; }   // 걸음 1 이 못 찾았고 그 타원에 U 없음 = 같은 답
        else if (job.fast && sb > 0) {   // ★[T1466] 마디 다시 구하기 = 창 앞 끝에서 한 번 훑기(같은 앞 끝을 쓰는 무리의 뒤 끝 전부 · 재개형) — 그 길이 3배 문턱(sb)을 넘으면 T1440 타원 안에서는 못 찾은 길이다
          const SS = _segSearch(job, g, t.s, M);
          if (SS.ph !== 3) {
            while (!J.multiStep(SS, left(), job.head)) yield 0;   // ★[T1492] 한 번 훑기 몫이 다했다 — 다음 몫에 여기부터(종전: 일을 줄 머리에 되돌려 처음부터 — 같은 훑기 · 같은 답)
            job.fs.runs++; job.fs.pops += SS.pops; job.fs.cpu += SS.cpu; job.fs.seg = (job.fs.seg | 0) + 1;
          }
          mid = SS.out.get(_gbId(g)) || null; if (mid && plen(mid) > sb) mid = null;
          job.cache.set(ck, { mid, sb });
        }
        else { mid = sb > 0 ? J.routeTemp(piece, g.a.x, g.a.y, g.b.x, g.b.y, M, sb) : null; job.cache.set(ck, { mid, sb }); }
        job.n.seg++; st.seg++;
        let keep = g.pend;
        if (!mid || mid.length < 2) st.segFail++;
        else {
          const dl = plen(mid); keep = [];
          for (const m of g.pend) {
            const nl = plen(m.pts) - _spanLen(m) + dl;
            if (nl <= MULT * _base(m.key, m.pts)) { const mm = [g.a].concat(mid.slice(1, mid.length - 1), [g.b]); ok(m, t.s, yield* _pullWinG(_spliced(m, mm), m.i0 - 3, m.i0 + mm.length - 1 + 3, blk, e4, Y, cm), M); }
            else keep.push(m);
          }
        }
        if (job.fast) _fastQ(job, keep, t.s);   // ★[T1466] 켬 = 쌍 전체는 떠나는 마을마다 한 번 훑기
        else for (let i = keep.length - 1; i >= 0; i--) if (!job.res.has(keep[i].key)) job.q.unshift({ k: 'full', m: keep[i], s: t.s });
      } else if (t.k === 'full') {   // 걸음 1 · 2 — 쌍 전체 다시 구하기(3배 안)
        const m = t.m; if (job.res.has(m.key)) return;
        const M = MS[t.s], blk = blkOf(M), e4 = e4Of(M);
        job.n.full++; st.full++;
        const base = _base(m.key, m.pts);
        const e = J.ends(m.key);
        if (t.s === 2 && m._f1 === null && e && !uIn(..._ellBox(e[0], e[1], e[2], e[3], MULT * base))) { job.n.same = (job.n.same | 0) + 1; if (m._f1raw) m._p2 = m._f1raw; st.fullFail++; next(m, t.s); return; }   // 걸음 1 쌍 전체가 못 찾았고 그 타원에 U 없음 = 같은 답(걸음 5 는 그 길을 다시 쓴다)
        let p2 = e ? J.routeTemp(piece, e[0], e[1], e[2], e[3], M, MULT * base) : null;
        if (t.s === 1) { m._f1 = p2 && plen(p2) <= MULT * base ? p2 : null; m._f1raw = p2 || null; }
        if (p2 && plen(p2) > MULT * base) { const pp = yield* _pullWinG(p2, 0, p2.length - 1, blk, e4, Y, cm); if (plen(pp) < plen(p2)) p2 = pp; }   // 문턱 위면 코스 격자 길을 당겨 본다(고쳐 잇기와 같은 자로)
        if (t.s === 2 && p2) m._p2 = p2;   // 걸음 5 가 다시 쓴다(같은 막힘 · 그 길이 3배 상자 안에서 찾은 가장 짧은 길 — 없으면 걸음 5 가 상자 없이 다시 판다)
        if (p2 && plen(p2) <= MULT * base) ok(m, t.s, p2, M);
        else { st.fullFail++; next(m, t.s); }
      } else if (t.k === 'mfull') {   // ★[T1466] 걸음 1 · 2 — 쌍 전체(떠나는 마을마다 한 번 훑기 · 재개형 — 몫이 다하면 이 일을 줄 머리에 되돌려 두고 나간다)
        const m = t.m; if (job.res.has(m.key)) return;
        const M = MS[t.s], blk = blkOf(M), e4 = e4Of(M);
        const SS = _fastSearch(job, m, t.s, M);
        if (!SS) { job.n.full++; st.full++; st.fullFail++; next(m, t.s); return; }
        if (SS.ph !== 3) {
          while (!J.multiStep(SS, left(), job.head)) yield 0;   // ★[T1492] 위와 같다
          job.fs.runs++; job.fs.pops += SS.pops; job.fs.cpu += SS.cpu;
        }
        job.n.full++; st.full++;
        const base = _base(m.key, m.pts), other = SS.vid === m.a ? m.b : m.a;
        let p2 = SS.out.has(other) ? SS.out.get(other) : null;
        if (t.s === 1) { m._f1 = p2 && plen(p2) <= MULT * base ? p2 : null; m._f1raw = p2 || null; }
        if (p2 && plen(p2) > MULT * base) { const pp = yield* _pullWinG(p2, 0, p2.length - 1, blk, e4, Y, cm); if (plen(pp) < plen(p2)) p2 = pp; }   // = T1440 'full' 그 줄(문턱 위면 당겨 본다)
        if (t.s === 2 && p2) m._p2 = p2;
        if (p2 && plen(p2) <= MULT * base) { ok(m, t.s, p2, M); job.fs.keys.add(m.key); }
        else { st.fullFail++; next(m, t.s); }
      } else if (t.k === 'pin') {   // ★[T1470] 못 쌍 — 지금 길을 못에서 마디로 나누고, 조각에 닿는 마디만 그 걸음으로 다시 구한다(마디 두 끝 = 못 · 쌍 끝 · 3배 문턱 = 처음 길 × 3 − 나머지 마디)
        const m = t.m; if (job.res.has(m.key)) return;
        const M = MS[t.s]; let r;
        while ((r = _pinRoute(job, m, M, t, left())) === 'wait') yield 0;   // ★[T1492] 위와 같다(못 마디의 한 번 훑기)
        job.n.pin = (job.n.pin | 0) + 1; st.pin = (st.pin | 0) + 1;
        if (r && plen(r) <= MULT * _base(m.key, m.ref)) { ok(m, t.s, r, M); job.pinOk = (job.pinOk | 0) + 1; }
        else next(m, t.s);
      } else if (t.k === 's3' || t.k === 's4') {   // 걸음 3 · 4 — 그 급 사유지를 나중 선포부터 내주게 한다(문턱을 좁혀 가장 적게)
        const m = t.m; if (job.res.has(m.key)) return;
        const lvl = t.k === 's3' ? 2 : 3; job.n[t.k]++;
        const cand = _claimCand(m, lvl), base = _base(m.key, m.pts), e = J.ends(m.key);
        const a = m.pts[m.i0], b = m.pts[m.i1], ax = Math.floor(a.x / SZ), ay = Math.floor(a.y / SZ), bx = Math.floor(b.x / SZ), by = Math.floor(b.y / SZ);
        let done = false;
        for (const n of NEWEST) {
          if (!cand.length || !e) break;
          const k = Math.min(n, cand.length), ids = cand.slice(0, k).map((o) => o.id), mk = lvl + '|' + ids.slice().sort().join(',');
          let M = job.Ms.get(mk);
          if (!M) { const allow = new Set(ids); M = lvl === 2 ? { U: false, P2: allow, P3: null } : { U: false, P2: 'all', P3: allow }; job.Ms.set(mk, M); }   // 같은 허락 = 같은 물건(쌍끼리 판정 격자를 다시 안 비운다)
          //   줄기 고쳐 잇기 먼저(그 걸음의 막힘 — 코스 격자가 못 보는 한 칸 틈도 · 같은 두 끝 · 같은 문턱 = 판정 안 메모)
          const blk = blkOf(M), e4 = e4Of(M), ck = t.k + '|' + k + '|' + ax + ',' + ay + ',' + bx + ',' + by;
          let cells = job.cache.get(ck);
          if (cells === undefined) { cells = yield* _fineAnyG(ax, ay, bx, by, blk, e8Of(e4), REPAIR_PAD, Y); job.cache.set(ck, cells); } else job.n.hit++;
          if (cells) { const mid = yield* _pullG(cells, a, b, blk, e4, Y, cm); if (plen(m.pts) - _spanLen(m) + plen(mid) <= MULT * base) { ok(m, t.s, yield* _pullWinG(_spliced(m, mid), m.i0 - 3, m.i0 + mid.length - 1 + 3, blk, e4, Y, cm), M); done = true; break; } }
          const p3 = J.routeTemp(piece, e[0], e[1], e[2], e[3], M, MULT * base);
          if (p3 && plen(p3) <= MULT * base) { ok(m, t.s, p3, M); done = true; break; }
          if (n >= cand.length) break;
        }
        if (!done) next(m, t.s);
      } else if (t.k === 's5') {   // 걸음 5 — 포기하고 다시 찾는다: 3배 없이 가장 짧은 길(걸음 2 의 막힘 — 사유지 · 마을 것은 비킨다) · 없으면 그 쌍은 교역 0
        const m = t.m; if (job.res.has(m.key)) return;
        job.n.s5++;
        let p5 = m._p2;
        if (p5 === undefined) { const e = J.ends(m.key); p5 = e ? J.routeTemp(piece, e[0], e[1], e[2], e[3], M2) : null; }
        if (!p5) {   // 코스 격자가 못 보는 한 칸 틈 — 줄기 고쳐 잇기(걸음 2 막힘 · 상자 안)
          const a = m.pts[m.i0], b = m.pts[m.i1], blk = blkOf(M2), e4 = e4Of(M2);
          const cells = yield* _fineAnyG(Math.floor(a.x / SZ), Math.floor(a.y / SZ), Math.floor(b.x / SZ), Math.floor(b.y / SZ), blk, e8Of(e4), REPAIR_PAD, Y);
          if (cells) { const mid = yield* _pullG(cells, a, b, blk, e4, Y, cm); p5 = yield* _pullWinG(_spliced(m, mid), m.i0 - 3, m.i0 + mid.length - 1 + 3, blk, e4, Y, cm); }
        }
        ok(m, 5, p5 || null, M2);
      }
  }
  try {
    let pairsNow = false;
    if (job.phase === 'pairs') {
      pairsNow = true;
      job.touch = rTouching(piece);
      if (!job.touch.length) { job.verdict = 'free'; job.phase = 'done'; return true; }
      const G = new Map();
      const onP = (q) => Pc.has(K(Math.floor(q.x / SZ), Math.floor(q.y / SZ)));
      const bx0 = pieceBox(piece), pc = { x: (bx0[0] + bx0[2] + 1) / 2 * SZ, y: (bx0[1] + bx0[3] + 1) / 2 * SZ };
      const pinned = [];
      if (S.pinN) for (const m of job.touch) { const pins = _pinsOn(m.pts, Pc, meta.cls); if (pins.length) { m.pins = pins; job.pins = (job.pins | 0) + pins.length; } }   // ★[T1470] 그 쌍의 지금 길이 지나는 못(급이 이 판정 이상 · 지나는 차례)
      for (const m of job.touch) {
        m.ref = m.pts;                                                     // 저장된 길 물건(낡음 판정 · 창을 낸 사본과 따로)
        if (m.pins) { pinned.push(m); continue; }   // ★[T1470] 못 쌍은 무리 밖(못에서 나눈 마디로 따로)
        while (m.i0 > 0 && onP(m.pts[m.i0])) m.i0--;                       // 조각이 꼭짓점 칸을 덮으면 마디를 한 칸씩 넓힌다(잇는 두 끝은 열린 칸)
        while (m.i1 < m.pts.length - 1 && onP(m.pts[m.i1])) m.i1++;
        _window(m, pc);
        const a = m.pts[m.i0], b = m.pts[m.i1], gk = `${a.x},${a.y},${b.x},${b.y}`;
        const g = G.get(gk); if (g) g.members.push(m); else G.set(gk, { a, b, members: [m], pend: [] });
      }
      job.groups = [...G.values()]; job.q = job.groups.map((g) => ({ k: 'rep', g, s: 1 })); job.phase = 'run';
      for (const m of pinned) job.q.push({ k: 'pin', m, s: 1 });   // ★[T1470]
      if (job.fast) { _fastPairs(job); const at = new Map(job.groups.map((g, i) => [g, i])); job.q.sort((x, y) => at.get(x.g) - at.get(y.g)); }   // ★[T1466] 떠나는 마을 차수 · (한 칸 조각이면) 차수 큰 무리부터 — 줄을 그 차례로(일은 그대로)
    }
    if (pairsNow && job.slice && job.phase === 'run' && over()) return false;   // ★[T1914] 켬 — 닿는 쌍 모으기(한 덩어리)로 몫을 다 썼으면 일은 다음 몫부터(첫 칸 틱이 몫을 넘던 자리)
    //   일 줄(깊이 먼저) — 걸음 1: 줄기 고쳐 잇기 → 마디 다시 구하기 → 쌍 전체 · 못 하면 그 쌍은 걸음 2(쌍 전체) → 3 → 4 → 5 를 그 자리에서 내려간다
    let did = 0;
    while (job.phase === 'run') {
      if (!job.tg) {
        if (!job.q.length) { job.verdict = job.fail.length ? 'yield' : 'protected'; job.phase = 'done'; break; }
        if (did && over()) return false;
        job.tt = job.q.shift(); job.tg = task(job.tt);
      }
      did++;
      const t = job.tt, tc0 = cpu(); let r;
      try { r = job.tg.next(); } finally { job.tm[t.k] = (job.tm[t.k] || 0) + (cpu() - tc0); }   // 일 갈래마다 CPU(계측)
      if (!r.done) return false;   // 몫이 다했다 — 그 일은 다음 몫에 그 자리부터
      job.tg = null; job.tt = null;
    }
    return job.phase === 'done';
  } finally {
    job.cpu += cpu() - c0;
    if (job.phase === 'done' && !job._counted) {
      job._counted = true; st.judge++; st[job.verdict] = (st[job.verdict] | 0) + 1;
      if (st.cpu.length < 20000) st.cpu.push(+job.cpu.toFixed(3));
      if (job.touch && st.pairs.length < 20000) st.pairs.push(job.touch.length);
    }
  }
}
//   한 번에(예산 0) — 마을 시뮬의 터 고르기 · 하네스
function judgeNow(piece, meta) { const j = judgeBegin(piece, meta); judgeStep(j, 0); return j; }
//   ★[T1492] 낡은 판정을 다시 세운다 — 켬이면 바뀐 곳에 안 닿는 셈을 넘긴다(구조물 표가 바뀐 상자 · 사유지 표를 통째로 다시 세웠으면 아무것도 안 넘긴다):
//     줄기 고쳐 잇기 칸 A* 답(그 상자 + 가장 큰 둘레) · 끊김 보기 답(걸음 1 · 2 물건만 — 그 두 끝 둘레 가장 큰 고치기 상자). 훑기 · 쌍 답은 다시(닿는 쌍이 바뀌었을 수 있다).
//     닿은 쌍의 길만 바뀌었으면(표 판 그대로) 칸 A* · 끊김 보기 답은 다 넘긴다.
function judgeRebegin(job) {
  const j2 = judgeBegin(job.piece, job.meta);
  if (!job.slice) return j2;
  const B = job.sVer === j2.sVer ? [] : _chgSince(job.sVer);
  if (!B) { st.rebeginAll = (st.rebeginAll | 0) + 1; return j2; }
  const P0 = REPAIR_PAD[REPAIR_PAD.length - 1], F0 = FIX_PAD[FIX_PAD.length - 1];
  let kept = 0;
  for (const [k, v] of job.cache) {
    const m = /^r([12])\|(-?\d+),(-?\d+),(-?\d+),(-?\d+)$/.exec(k); if (!m) continue;
    const ax = +m[2], ay = +m[3], bx = +m[4], by = +m[5];
    if (!_boxHit(B, Math.min(ax, bx) - P0, Math.min(ay, by) - P0, Math.max(ax, bx) + P0, Math.max(ay, by) + P0)) { j2.cache.set(k, v); kept++; }
  }
  if (job.fm) for (const [M, mm] of job.fm) {
    if (M !== M1 && M !== M2) continue;
    const n2 = new Map();
    for (const [k, v] of mm) { const [ax, ay, bx, by] = k.split(',').map(Number); if (!_boxHit(B, Math.min(ax, bx) - F0, Math.min(ay, by) - F0, Math.max(ax, bx) + F0, Math.max(ay, by) + F0)) { n2.set(k, v); kept++; } }
    if (n2.size) (j2.fm || (j2.fm = new Map())).set(M, n2);
  }
  st.rebegin = (st.rebegin | 0) + 1; st.rebeginKept = (st.rebeginKept | 0) + kept;
  return j2;
}
//   낡았나 — 구조물 표가 바뀌었거나(판 번호) · 닿은 쌍의 길이 갈렸다(다른 쌍의 길이 새로 서는 것은 이 판정과 무관)
function stale(job) {
  if (job.sVer !== S.ver) return true;
  if (job.touch && R.routeOf) for (const m of job.touch) if (_rv(m.key) !== (m.ref || m.pts)) return true;   // ★[T1914] 줄에 선 쌍은 줄의 새 길로 본다(끌어오지 않는다)
  return false;
}
//   ★[T1466] 기억한 답을 다시 써도 되나(존 판정 메모) — T1440 낡음(표 판 · 닿은 쌍의 길 물건) 더하기: 그 조각에 새로 닿은 쌍(쌍 열쇠 모음) · 세계 판(칸 값 판 · 지형 판 — 마을 시뮬이 준다)
function staleMemo(job) {
  if (stale(job)) return true;
  if (!job.fast) return false;
  if (J && J.wver && job.wv !== undefined && job.wv !== J.wver()) return true;
  const now = rTouching(job.piece), had = job.touch || [];
  if (now.length !== had.length) return true;
  const ks = new Set(had.map((m) => m.key)); for (const m of now) if (!ks.has(m.key)) return true;
  return false;
}
function stats() {
  if (S.claimsDirty) _claimsBuild();
  let pass = 0; for (const o of S.claimIds.values()) if (o.pass) pass++;
  return Object.assign({}, st, { cpu: undefined, pairs: undefined, idxN: S.byId.size, U: S.cell.U.size + S.edge.U.size, V: S.cell.V.size + S.edge.V.size, P: S.cell.P.size + S.edge.P.size, claims: S.claimIds.size, passClaims: pass, marked: S.marked.size, first: F.size, r: rStats() });
}
function cpuList() { return { cpu: st.cpu.slice(), pairs: st.pairs.slice() }; }

module.exports = {
  ON, MULT, K, EK, KX, KY, plen, M1, M2,
  init, sAdd, sDel, sGet, claimsUse, claimsDirty, claimAt, cellBlkM, edgeStepM, cellBlk, edgeStep, stepBlk, stepBlk8, stepPhys8, uAtCell, uAtEdge, hasAny,
  pieceCell, pieceEdge, pieceRect, pieceCells, pieceBox, edgeCells, mark, unmark, isMarked,
  bindRoutes, setPlenMemo, plenWarm, rIndex, rUnindex, rClear, rDump, rLoad, rAny, pIndex, pUnindex, pLazy, pClear, pSize, rTouching, rNear, rStats, clearLine, clearRoute, claimsOn, fixRoute, fixDoomed, setFastFix, sig,
  firstUse, firstGet, firstSet, firstCount,
  bindJudge, judgeBegin, judgeStep, judgeNow, stale, staleMemo, stats, cpuList, fastFree, pinOf,
  fixDoomedG, fixRouteG, judgeRebegin, drive: _drive, yo: _yo,   // ★[T1492] 끊어 도는 덩어리(마을 시뮬 한 번 훑기의 과녁마다 몸 칸 길) · 낡은 판정 다시 세우기
  _S: S, _R: R, _F: F, _st: st, _segsNear,   // ★[T1914] 하네스(마디 상자 색인 = 종전 거르기)
};
