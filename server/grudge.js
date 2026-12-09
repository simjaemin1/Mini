'use strict';
// ═══ ★★[T1447 2026-11-23 · ★재민 11-22 판정 55 · 56 · 57 · 58 · 59 · 61] 마을이 사람에게 품는 원한 ═══
//   손잡이 `T1447_PERSON_GRUDGE`('1' 만 켬 · ★끔 기본 — 끔이면 villages.js · zone.js 가 이 모듈의 셈을 부르지 않는다 = 종전 바이트).
//   카드 `지시/지시_T1447.md`(덧붙임 여섯까지). 피해자가 마을이면 그 마을의 원한 · 피해자가 사람이면 벌점(판정 55).
//   원한은 두 칸(판정 56):
//     ㉮ 해코지 원한 — 길 막기 · 마을 땅에서 훔치기 · 마을 것 부수기. 장부 = 있는 마을끼리 원한 `econ._grudge` 에 사람 열쇠(`PK + playerId`)로.
//        값으로 쌓고 값으로 갚는다(판정 58 — 그 마을이 그 자원에 매기는 값 · 환산은 `VALUE_PER_GRUDGE` 한 줄).
//        감쇠 · 교역 기피(`grudgeBlockSweep` 의 문턱 `WAR_GRUDGE_BLOCK_TH`)는 마을끼리 고리 그대로 탄다(war-core 손 0).
//        하는 일 = 그 마을 캐러밴 · 주민과 거래 안 함 · 가입 거절 · 제 마을 사람이면 추방(판정 46 술어 자리를 갈음) · 짐을 값만큼 가져감(토벌 때).
//     ㉯ 땅 원한 — 그 사람 사유지가 그 마을의 넓힘을 막은 칸 수(판정 58 "막힌 칸" — 시간으로 쌓이는 수가 아니다 · 감쇠 0).
//        장부 = `econ._grudgeLand[playerId]` = { c: [센 칸 'x,y' — 한 번만], d0(처음 막힌 날), off(가입을 권한 날) }.
//        가입을 막지 않는다 · 그 마을에 들면 그 자리에서 지운다(덮이니 원인이 사라진다) · 문턱을 넘으면 토벌 명분(판정 59 — 지금 명분은 땅 하나).
//   이 파일은 표 · 셈만 갖는다(순수 — 존 · 마을 시뮬이 같이 쓴다 · 한 프로세스에 하나). 몸 · 걸음 · 부수기는 villages.js · zone.js 의 있는 문을 탄다.
const ON = process.env.T1447_PERSON_GRUDGE !== '0';   // ★[T1974] 켬 기본(되돌림 `=0`)
//   ★★[T1520] 손잡이 `T1520_PUNISH_FLOW`('1' 만 켬 · ★끔 기본 · T1447 켬 위에서만 뜻 — 끔 = 아래 T1520 셈을 아무도 안 부른다 = 종전 바이트). 정본 `설계/설계_T1520_토벌흐름.md`.
const FLOW = ON && process.env.T1520_PUNISH_FLOW !== '0';   // ★[T1974] 켬 기본(되돌림 `=0`)

// ── 사람 열쇠 ───────────────────────────────────────────────────────────────
//   마을끼리 원한의 열쇠는 마을 이름(플레이어 마을은 사람이 적은 글자 — `foundPlayerVillage` 가 거르지 않는다)이라
//   사람이 적을 수 없는 글자(U+0001)를 머리에 둔다 — 마을 이름과 안 부딪히고 · JSON 저장(econ 직렬화 `serializeEcon` 그대로)에 그대로 든다.
const PK = '\u0001';
const pkey = (pid) => PK + String(pid);
const isPKey = (k) => typeof k === 'string' && k.length > 1 && k.charCodeAt(0) === 1;
const pidOf = (k) => (isPKey(k) ? k.slice(1) : null);

// ── 사유지 칸 표(존이 채운다) ────────────────────────────────────────────────
//   칸 'x,y' → { pid, name, cid, kind, vid } — 개인 · 임시 사유지 중 아직 주인이 있는 것(`free` = 풀린 땅 · 막지 않는다).
//   vid = 주인이 든 마을(이 존 · 없으면 null) — "그 마을 사람이면 덮고 아니면 못 덮는다"(T1441 덧붙임 넷 · 판정 54).
const CI = { at: new Map(), byPid: new Map(), stamp: null, builds: 0 };
function ciBuild(rows, stamp) {   // rows: [{ cid, pid, name, kind, state, cells: [[x,y]…], vid }]
  CI.at.clear(); CI.byPid.clear(); CI.stamp = stamp; CI.builds++;
  for (const r of rows) {
    if (!r || !r.pid || (r.kind !== 'personal' && r.kind !== 'temporary') || r.state === 'free') continue;
    const o = { pid: String(r.pid), name: r.name || '', cid: r.cid, kind: r.kind, vid: r.vid == null ? null : (r.vid | 0) };
    let S = CI.byPid.get(o.pid); if (!S) CI.byPid.set(o.pid, (S = new Set()));
    for (const [x, y] of r.cells) { const k = x + ',' + y; CI.at.set(k, o); S.add(k); }
  }
  return CI;
}
function ciAt(x, y) { return CI.at.get(x + ',' + y) || null; }
function ciCellsOf(pid) { return CI.byPid.get(String(pid)) || null; }

// ── ㉯ 땅 원한 — 막힌 칸 ─────────────────────────────────────────────────────
//   넓힘이 고른 칸(그날 가장 값진 `want` 칸 — 사유지가 없었다면 가졌을 칸) 가운데 그 사람 사유지 칸 = 막힌 칸.
//   한 번 센 칸은 다시 안 센다 · 읽을 때는 지금도 그 사람 사유지 칸인 것만 센다(사유지를 줄이거나 옮기면 다시 센다 — 덧붙임 넷 2).
function landOf(econ, pid) { const L = econ && econ._grudgeLand; return (L && L[String(pid)]) || null; }
function landAdd(econ, pid, k, day) {
  if (!econ) return false;
  const L = econ._grudgeLand || (econ._grudgeLand = {}), id = String(pid);
  let g = L[id]; if (!g) g = L[id] = { c: [], d0: day | 0 };
  if (g.c.includes(k)) return false;
  g.c.push(k); g.dl = day | 0;
  return true;
}
function landCount(econ, pid) {   // 지금도 그 사람 사유지 칸인 센 칸 수
  const g = landOf(econ, pid); if (!g) return 0;
  const S = ciCellsOf(pid); if (!S) return 0;
  let n = 0; for (const k of g.c) if (S.has(k)) n++;
  return n;
}
function landClear(econ, pid) { const L = econ && econ._grudgeLand; if (!L || !L[String(pid)]) return false; delete L[String(pid)]; if (!Object.keys(L).length) delete econ._grudgeLand; return true; }

//   넓힘 하루의 막힌 칸 가르기(순수) — all = [[칸, 값, 주인|null]…](넓힘 후보 + 못 가진 사유지 칸 · 만난 차례) · want = 그날 넓힐 칸 수
//   → 사유지가 없었다면 고른 위 `want` 칸 가운데 사유지 칸 [[칸, 주인]…]. 정렬은 넓힘과 같은 값 · 같은 차례(안정 정렬 — 같은 값이면 만난 차례).
function pickBlocked(all, want) {
  const s = all.slice().sort((a, b) => b[1] - a[1]), out = [];
  for (let i = 0; i < s.length && i < want; i++) if (s[i][2]) out.push([s[i][0], s[i][2]]);
  return out;
}

// ── ㉮ 해코지 원한 — 마을끼리 원한 장부 그대로(`warGrudge` · `warAddGrudge` — 0 ~ 1 · 감쇠 · 교역 기피 문턱은 war-core 고리) ─────────────
const W = require('../sim/war-core');
const TH = W.WAR_GRUDGE_BLOCK_TH;            // 문 셋(거래 · 가입 · 추방)의 문턱 = 마을끼리 교역 기피 문턱 그대로(0.45 · 새 수 0)
//   값 없는 해코지(길 막기 한 번)의 원한 = 종전 벌점(`VP_BREAK_FENCE` 8)이 벌점 문턱(`VP_THRESHOLD` 50)에서 차지하던 몫을 원한 문턱에 옮긴 것
//   = 8 ÷ 50 × 0.45 = 0.072(새 수 0 — 세 수의 비). 종전 "벌점 50 = 길 막기 일곱 번"과 같은 걸음으로 문턱에 닿는다(일곱 번째에 0.504).
const VP_BLOCK = 8, VP_TH = 50;
const BLOCK_G = (VP_BLOCK / VP_TH) * TH;
//   판정 61 — 주인 없는 땅에 세운 것이 막았을 때는 "조금만": PM 시작값 ½(표 — ½ · ¼ · 가장 작은 단위 · 재민 판정 감)
const FREE_MUL = 0.5;
//   판정 58 — 값으로 쌓고 값으로 갚는다: 원한 = 값 ÷ (그 마을 원한 1 의 값). 원한 1 의 값 = 그 마을 한 사람의 `VALUE_DAYS` 날 식량(그 마을 시세 · PM 시작값 100 — 보고 §2 표:
//     100 이면 나무 한 그루 ≈ 0.18 · 밀 한 칸 ≈ 0.05 · 길 막기 0.072 — 문턱까지 나무 셋 · 밀 아홉 칸 · 길 막기 일곱 번(종전 벌점 걸음과 같은 결) · 30 이면 나무 한 그루가 바로 문턱)
//   ★[T1520 덧붙임 하나 · ★재민 판정 90 "나" — 선을 세 배쯤 너그럽게] 켬이면 300(원한 1 = 한 사람 식량 300날 값) · 끔 = 종전 100. 선(0.45) · 감쇠는 그대로.
const VALUE_DAYS = FLOW ? 300 : 100;
function harmOf(econ, pid) { return W.warGrudge(econ, pkey(pid)); }
function harmAdd(econ, pid, g) {
  if (!econ || !(g > 0)) return 0;
  const b = harmOf(econ, pid);
  W.warAddGrudge(econ, pkey(pid), g);
  return harmOf(econ, pid) - b;
}
function harmPay(econ, pid, g) {   // 갚음 — 값만큼 내린다(0.01 밑이면 지운다 — 감쇠 고리와 같은 바닥)
  if (!econ || !econ._grudge || !(g > 0)) return 0;
  const k = pkey(pid), b = econ._grudge[k] || 0; if (!(b > 0)) return 0;
  const nv = b - g;
  if (nv < 0.01) delete econ._grudge[k]; else econ._grudge[k] = nv;
  return b - Math.max(0, nv < 0.01 ? 0 : nv);
}
function harmShut(econ, pid) { return harmOf(econ, pid) >= TH; }   // 거래 끊김 · 가입 거절 · 추방의 술어(마을끼리 `grudgeBlockSweep` 의 그 문턱 — 하루를 안 기다린다)
function gOfValue(value, unit) { return (value > 0 && unit > 0) ? value / unit : 0; }

// ── 명분(판정 59 — 지금 명분은 땅 하나) ─────────────────────────────────────
//   막힌 칸(지금도 그 사유지 칸인 것)이 그 사유지의 절반(`LAND_HALF`)쯤 또는 N칸(`LAND_N`)쯤 — 먼저 닿는 쪽(판정 58 재민 기준).
//   "그 사유지" = 막힌 칸이 든 그 사람 사유지 덩이(4방 이음)들의 칸 수. N 은 그림 실험을 보고 재민이 정한다 — PM 시작값 30.
//   ★둘레 상한(그림 실험 — 보고 T1447 §4): 막힌 칸은 마을 영토에 닿은 칸이라 늘 그 덩이의 **둘레**(4방 이웃 하나라도 그 사람 사유지 밖이고 물 · 산이 아닌 칸)
//     에서만 나온다(네모 한 변 s 면 4s − 4 — 3×3 = 8 · 6×6 = 20 · 12×12 = 44). 절반도 N 도 둘레보다 크면 마을이 사유지를 다 에워싸도 명분이 영영 안 선다
//     (N 30 이면 7×7 · 8×8 · N 100 이면 7×7 ~ 25×25 네모) — 문턱은 둘레를 넘지 않는다(둘레를 다 막으면 명분). 그 밖의 크기는 종전 값 그대로.
//     `free(x, y)`(마을 층이 준다 — 물 · 산이 아닌가) 가 없으면 사유지 밖이면 다 둘레로 센다.
const LAND_HALF = 0.5, LAND_N = 30;
function _rim(S, comp, free) {   // 덩이의 둘레 칸 수 — 4방 이웃 하나라도 그 사람 사유지 밖(이고 free 면 가질 수 있는 땅)
  let n = 0;
  for (const k of comp) {
    const i = k.indexOf(','), x = +k.slice(0, i), y = +k.slice(i + 1);
    for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) if (!S.has(nx + ',' + ny) && (!free || free(nx, ny))) { n++; break; }
  }
  return n;
}
function _comps(S) {   // 칸 집합 → 덩이들(4방)
  const seen = new Set(), out = [];
  for (const k of S) {
    if (seen.has(k)) continue;
    const comp = [], st = [k]; seen.add(k);
    while (st.length) { const c = st.pop(); comp.push(c); const i = c.indexOf(','), x = +c.slice(0, i), y = +c.slice(i + 1);
      for (const nk of [(x + 1) + ',' + y, (x - 1) + ',' + y, x + ',' + (y + 1), x + ',' + (y - 1)]) if (S.has(nk) && !seen.has(nk)) { seen.add(nk); st.push(nk); } }
    out.push(comp);
  }
  return out;
}
function casus(econ, pid, free) {
  const g = landOf(econ, pid), S = ciCellsOf(pid);
  if (!g || !S) return { ok: false, n: 0, size: 0, need: Infinity, rim: 0 };
  const blk = g.c.filter((k) => S.has(k)), bs = new Set(blk);
  let size = 0, rim = 0; const cells = [];
  for (const comp of _comps(S)) if (comp.some((k) => bs.has(k))) { size += comp.length; rim += _rim(S, comp, free); for (const k of comp) cells.push(k); }
  const need = Math.min(Math.ceil(size * LAND_HALF), LAND_N, Math.max(1, rim));
  return { ok: blk.length > 0 && blk.length >= need, n: blk.length, size, need, rim, cells };
}
//   토벌 뒤 푸는 칸(판정 57) — 그 마을 영토에 가까운 칸부터 `UNCLAIM_FRAC`(30 % · 올림 · 적어도 한 칸) · 같으면 마을 중심에 가까운 칸 · 같으면 칸 번호(y, x) — 결정론
const UNCLAIM_FRAC = 0.3;
function unclaimPick(cells, terr, ccx, ccy) {
  const n = Math.max(1, Math.ceil(cells.length * UNCLAIM_FRAC));
  return unclaimOrder(cells, terr, ccx, ccy).slice(0, n);
}
//   ★[T1520] 푸는 차례 전부(위 30 % 는 그 앞 몫 — 차례 글자 그대로 · 사본 0) · 켬 토벌은 한 일만큼 이 차례로 푼다
function unclaimOrder(cells, terr, ccx, ccy) {
  const d2t = (x, y) => {   // 영토 칸까지 체비쇼프 거리(가까운 링부터 · 64 칸까지)
    for (let r = 1; r <= 64; r++) {
      for (let i = -r; i <= r; i++) { if (terr.has((x + i) + ',' + (y - r)) || terr.has((x + i) + ',' + (y + r)) || terr.has((x - r) + ',' + (y + i)) || terr.has((x + r) + ',' + (y + i))) return r; }
    }
    return 65;
  };
  const rows = cells.map((k) => { const i = k.indexOf(','), x = +k.slice(0, i), y = +k.slice(i + 1); return { k, x, y, d: d2t(x, y), c: Math.hypot(x - ccx, y - ccy) }; });
  rows.sort((a, b) => (a.d - b.d) || (a.c - b.c) || (a.y - b.y) || (a.x - b.x));
  return rows.map((r) => r.k);
}
const DK = W.WAR_GRUDGE_DK, RATION = W.WAR_RATION;   // ★[T1520] 잊는 빠르기(판정 91 — 해코지 장부의 그 수) · 원정 몸 하루 먹을 것(전쟁 동원의 그 수)
const CARRY_KG = 25;   // 한 몸이 질 수 있는 kg(`carry.js CAP_KG` 기본 — 존이 몸마다 `capKg` 로 다시 잰다)

// ═══ ★★[T1494 2026-11-27 · T1447 회부 7 · 9 · 11 · 13] 원한을 보이게 — 단계(말 넷) · 마을이 아는 까닭 · 소문 ═══
//   수는 안 건드린다(문턱 · 감쇠 · N 그대로) — 이 칸들은 **읽는 쪽**이다. 손잡이 `T1447_PERSON_GRUDGE` 안(끔이면 아무도 안 부른다).
//   ① 단계 — 문턱까지의 몫 f = max(해코지 ÷ 문턱 `TH`, 막힌 칸 ÷ 명분 문턱 `need`). 문턱 밑을 셋으로 나누고(⅓ · ⅔) 문턱 넘음이 넷째.
//      말은 PM 시작값(보고 T1494 — 후보 셋 · 재민 판정). 정확한 수는 촌장 화면만 싣는다(존 `_t1494Slot`).
const STAGE_KO = ['', '눈총', '미움', '앙심', '원수'];
function stageOf(f) { return !(f > 0) ? 0 : (f >= 1 ? 4 : (f >= 2 / 3 ? 3 : (f >= 1 / 3 ? 2 : 1))); }
function fracOf(harm, n, need) {
  const fh = harm > 0 ? harm / TH : 0, fl = (n > 0 && need > 0 && Number.isFinite(need)) ? n / need : 0;
  return Math.max(fh, fl);
}
//   ② 마을이 아는 까닭 — 마을 장부 곁 칸 `econ._grudgeNote[pid]` = { w(마지막 까닭) · d(마지막 날) · k({까닭: 번}) · it(마지막에 거둔 · 친 것) · s(지난 단계) · e([[날, 단계, 까닭, 일감]…] 소문) }.
//      쌓는 자리는 원한이 실제로 오른 자리뿐(해코지 `t1447Harm` · 막힌 칸 `_t1447Blocked` · 토벌) — 마을이 본 것 · 들은 것만 이 칸에 선다.
//      소문(`e`)은 단계가 **오른** 날 · 토벌대가 떠난 날 · 친 날만 — 내리는 것(감쇠)은 소문이 아니다(가 보면 안다 — 존 `_t1494Learn` 'here').
const NEWS_MAX = 8;
function noteOf(econ, pid) { const N = econ && econ._grudgeNote; return (N && N[String(pid)]) || null; }
function noteTouch(econ, pid, why, day, stage, it) {
  if (!econ) return null;
  const N = econ._grudgeNote || (econ._grudgeNote = {}), id = String(pid);
  const n = N[id] || (N[id] = { w: why, d: day | 0, k: {}, s: 0, e: [] });
  n.w = why; n.d = day | 0; n.k[why] = (n.k[why] || 0) + 1; if (it) n.it = it; else delete n.it;
  if (stage > (n.s | 0)) { n.e.push([day | 0, stage, why, null]); if (n.e.length > NEWS_MAX) n.e.splice(0, n.e.length - NEWS_MAX); }
  n.s = stage | 0;
  return n;
}
function newsAdd(econ, pid, day, stage, why, job) {   // 토벌 소문(떠남 'raid' · 친 날 'done') — 단계와 무관하게 선다
  if (!econ) return null;
  const N = econ._grudgeNote || (econ._grudgeNote = {}), id = String(pid);
  const n = N[id] || (N[id] = { w: why, d: day | 0, k: {}, s: stage | 0, e: [] });
  n.w = why; n.d = day | 0; delete n.it;   // 마지막 일 = 토벌(까닭 셈 `k` 은 안 건드린다 — 토벌은 까닭이 아니다)
  n.e.push([day | 0, stage | 0, why, job || null]); if (n.e.length > NEWS_MAX) n.e.splice(0, n.e.length - NEWS_MAX);
  return n;
}
function noteSet(econ, pid, stage) { const n = noteOf(econ, pid); if (n) n.s = stage | 0; return n; }   // 감쇠 · 풂 — 소문 없이 단계만 내린다
function noteDrop(econ, pid) { const N = econ && econ._grudgeNote; if (!N || !N[String(pid)]) return false; delete N[String(pid)]; if (!Object.keys(N).length) delete econ._grudgeNote; return true; }
//   ③ 까닭 한 줄 — 까닭 낱말 → 화면 글(하십시오체 · 명사 끝) · 마지막 일(그 마을이 본 · 들은 마지막 것)
const WHY_KO = { block: '길을 막은 것', blockFree: '길 위에 세운 것', gather: '마을 땅에서 거둔 것', crop: '마을 밭을 거둔 것', bld: '마을 건물을 친 것', land: '땅이 마을이 넓어지는 길을 막는 것', raid: '토벌대를 보낸 것', done: '토벌한 것' };
const LAST_KO = { block: '길을 막은 것을 들었습니다', blockFree: '길 위에 세운 것을 들었습니다', gather: '마을 땅에서 거두는 것을 보았습니다', crop: '마을 밭을 거두는 것을 보았습니다', bld: '마을 건물을 치는 것을 보았습니다', land: '넓히려다 그 땅에 막혔습니다', raid: '토벌대가 떠났습니다', done: '토벌대가 그 땅을 쳤습니다' };
function whyLine(note) {
  if (!note || !note.k) return '';
  const order = ['land', 'block', 'blockFree', 'gather', 'crop', 'bld'];
  const L = order.filter((w) => note.k[w] > 0).map((w) => (w === 'land' ? WHY_KO[w] : `${WHY_KO[w]} ${note.k[w]}번`));
  return L.join(' · ');
}
function lastLine(note) { if (!note) return ''; const t = LAST_KO[note.w] || ''; return note.it && (note.w === 'gather' || note.w === 'crop' || note.w === 'bld') ? `${t}(${note.it})` : t; }

// ═══ ★★[T1520 2026-11-30 · ★재민 판정 89 · 90 · 98 · 99 · PM 결정 넷] 선은 "적으로 본다" 하나 · 넘은 뒤는 연속 — 셈(순수 · 정본 `설계/설계_T1520_토벌흐름.md`) ═══
//   값의 자: 사람-날 = 그 마을 식량 1 의 값(원한 1 의 값 `VALUE_DAYS × p_f` 의 하루 몫) — 품 ℓ 사람-날의 원한 = ℓ ÷ VALUE_DAYS(식량 값이 지워져 값 단위를 바꿔도 같다).
//   여기 수는 하나도 새로 안 박는다 — 부르는 쪽이 있는 수(TH · 감쇠 DK · 앞날 H · 하루 먹을 것 r · 걸음 · 몸의 낮)를 넘긴다.
// ── ㉯' 땅 원한 = 잃은 값(덧붙임 넷 · 판정 99) — 장부 `_grudgeLand[pid].v`(0 ~ 1) · 그날 들어온 것 `vin` ─────────────
function landV(econ, pid) { const g = landOf(econ, pid); return (g && g.v > 0) ? g.v : 0; }
function landIn(econ, pid, add, day) {   // 그날 막힌 칸 하나의 값(원한 단위)을 그날 몫에 보탠다(하루 끝 `landDayV` 가 장부에 넣는다)
  if (!econ || !(add > 0)) return 0;
  const L = econ._grudgeLand || (econ._grudgeLand = {}), id = String(pid);
  const g = L[id] || (L[id] = { c: [], d0: day | 0 });
  g.vin = (g.vin || 0) + add;
  return g.vin;
}
//   ⚠바닥(0.01 밑 지움 — 감쇠 고리의 그 바닥)은 **그날 들어온 것이 없을 때만**: 날마다 막는 사람의 원한은 하루 몫이 0.01 보다 작아도 쌓여야 한다
//     (바닥을 날마다 걸면 하루 몫 < 0.01 인 땅은 영영 0 — 판 실측). 막기를 그친 사람만 잊어 지운다(해코지 장부의 뜻 그대로).
//   ★[판 대조 전용 · 끔 기본] `T1520_LAND_NODECAY=1` — 땅 원한을 잊지 않는 팔(재민 판정 감 — 보고 §판 · 제품 기본 아님).
const LAND_NODECAY = FLOW && process.env.T1520_LAND_NODECAY === '1';
function landDayV(econ, dk) {   // 하루 — 잊고(× DK · 판정 91 해코지 장부와 같은 빠르기) 그날 들어온 몫을 더한다 · 0 ~ 1
  const L = econ && econ._grudgeLand; if (!L) return 0;
  let n = 0;
  const k = LAND_NODECAY ? 1 : dk;
  for (const id of Object.keys(L)) {
    const g = L[id], vin = g.vin > 0 ? g.vin : 0, nv = (g.v > 0 ? g.v : 0) * k + vin;
    g.vin = 0; g.v = (nv >= 0.01 || vin > 0) ? (nv < 1 ? nv : 1) : 0; n++;
  }
  return n;
}
function landPayV(econ, pid, gv) {   // 토벌로 푼 칸의 값만큼 내린다(판정 58)
  const g = landOf(econ, pid); if (!g || !(gv > 0)) return 0;
  const b = g.v > 0 ? g.v : 0, nv = b - gv;
  g.v = nv >= 0.01 ? nv : 0;
  return b - g.v;
}
//   땅 명분 = 잃은 값 g_L ≥ TH(해코지와 같은 선) · 그 사유지 = 막힌 칸이 든 덩이(종전 그 칸들 — 토벌이 갈 자리 · 막힌 칸 수 n 은 화면 줄)
function casusV(econ, pid) {
  const g = landOf(econ, pid), S = ciCellsOf(pid), v = (g && g.v > 0) ? g.v : 0;
  if (!g || !S) return { ok: v >= TH, n: 0, v, size: 0, need: Infinity, line: TH, rim: 0, cells: [] };   // need = 칸 수 선은 없다(걷음) · line = 값의 선
  const blk = g.c.filter((k) => S.has(k)), bs = new Set(blk);
  let size = 0; const cells = [];
  for (const comp of _comps(S)) if (comp.some((k) => bs.has(k))) { size += comp.length; for (const k of comp) cells.push(k); }
  return { ok: v >= TH, n: blk.length, v, size, need: Infinity, line: TH, rim: 0, cells };
}
// ── 해코지의 값(덧붙임 둘 · 셋 · 다섯) ─────────────────────────────────────────────
//   거둔 것 하나 = 그 마을이 제 손으로 얻을 때의 남는 값 = max(0, 값 − 오가는 품 ÷ 한 번에 지는 수) · tau = 한쪽 걸음 사람-날 · pf = 사람-날 값
function gatherUnit(p, pf, k, tau) { const c = (k > 0 && tau > 0) ? 2 * tau * pf / k : 0; return p > c ? p - c : 0; }
//   값이 0 이 되는 걸음(한쪽 · 사람-날) — 박는 수가 아니라 위 식에서: p · k ÷ (2 pf)
function gatherZeroTau(p, pf, k) { return (pf > 0 && k > 0) ? p * k / (2 * pf) : Infinity; }
//   친 건물 = (재료 값 + 다시 짓는 품 × 사람-날 값) × 깎은 몫(낡음 켬 = 지금 낡은 몫에서)
function bldValue(M, B, pf, cut) { return ((M > 0 ? M : 0) + (B > 0 ? B : 0) * (pf > 0 ? pf : 0)) * (cut > 0 ? cut : 0); }
// ── 토벌 흐름(본문 · 판정 89) ─────────────────────────────────────────────────────
//   넘은 몫 ε = (g_L − TH)⁺ ÷ g_L — 선 바로 위에서 0 · 넘을수록 1 쪽으로(선 아래 손해는 이웃 사이에 넘기는 몫 · 넘은 몫만 되찾는다)
function excessOf(gL) { return gL > TH ? (gL - TH) / gL : 0; }
//   되찾는 흐름 F(사람-날/날) = ε · δ · VD · (g_L + g_H) — 원한 = 끼친 손해의 기록(하루 δ 로 잊는 장부 ⇒ 받는 손해의 빠르기 δ · g · VD) · 그 빠르기가 이어진다고 본다
function flowOf(gL, gH, vd, dk) { const e = excessOf(gL); return e > 0 ? e * (1 - dk) * vd * (gL + (gH > 0 ? gH : 0)) : 0; }
//   ★[T1520 덧붙임 여섯 · PM 결정(회부 1) — 토벌에는 누구나 나선다 · 드는 값이 가장 작은 몸부터] 몸 하나의 하루 값(사람-날/날)
//     c = 그 사람이 하루 일해 버는 값 e + 다칠 위험의 값 ÷ 싸움 힘 — 위험의 값 = π · H(주인이 곁이면 간 몸을 잃는다 · 몸 하나 = 앞날 H 사람-날 — 종전 그 값)를
//     한 몸이 다 할 때 밖에 있는 날 t1 = 2w + W 로 나눈 하루 몫 · s = 그 몸의 싸움 힘 ÷ 그 마을 사람 싸움 힘의 가운데(힘의 단위가 지워진다).
//     위험이 0 이면 힘은 순서에 안 든다(0 · 힘 0 이어도) · 위험이 있는데 힘이 0 이면 그 몸은 끝없이 비싸다. "전사 먼저" 같은 직업 차례는 없다 — 값만 세운다.
function bodyCost(e, s, pi, H, t1) {
  const ee = e > 0 ? e : 0;
  if (!(pi > 0) || !(H > 0) || !(t1 > 0)) return ee;
  return s > 0 ? ee + (pi < 1 ? pi : 1) * H / (s * t1) : Infinity;
}
//   한 번 치 — F(흐름) · W(할 일 몸-날) · w(한쪽 걸음 사람-날) · r(몸 하루 먹을 것) · pi(주인이 곁에 있나 0 ~ 1) · H(앞날) · nMax(나설 수 있는 몸)
//     bodies = [{ e(하루 버는 값 · 사람-날/날), s(싸움 힘 · 그 마을 가운데 = 1) }…](나설 수 있는 몸 · 명부 차례) — 없으면 다 같은 몸(e 1 = 사람-날 하나 · s 1 — 종전 셈)
//     kap = 앞날의 값(되찾는 흐름 · 잃을 몸의 앞날)을 오늘 값으로 옮기는 비 = 보통 때 먹을 것 값 ÷ 오늘 먹을 것 값(굶는 마을은 오늘 먹을 것이 귀해 앞날이 싸진다 · 없으면 1)
//   몸 값 c 를 작은 것부터 세운다(값이 같으면 명부 차례 — 안정 정렬). 쪼갤 수 없는 몸은 셈에서만 이어서(칸 사이는 곧게: A(n) = 앞 ⌊n⌋ 몸의 합 + 나머지 몫 × 다음 몸).
//   몸 수 n* = L(n) = n² · 2w · (c(n) + r) + n · W · (c(n) − A(n) ÷ n) − κ · F · W 가 0 이 되는 n(1 ~ nMax) —
//     몸을 늘리면 머무는 날 W/n 이 줄어 흐름이 빨리 돌아오고(F · W/n) · 몸마다 걸음 · 먹을 것 · 그 몸의 값이 들고 · 비싼 몸이 할 일을 나눠 맡는다(둘째 항).
//     L 은 n 에 따라 늘기만 한다(뿌리 하나 · 입력에 이어서 움직인다) · 몸이 다 같고(c = 1) 위험 0 이면 n* = √(F·W ÷ 2w(1 + r)) — 종전 그대로.
//   T = 2 n* w + W(몸-날) · MB(몸-날 하나의 한계편익 · 사람-날) = κ · (F · H − π · n* · H − F · W ÷ n*) ÷ T —
//     ⚠주인이 곁이면 간 몸은 다 잃는다고 본다(종전 그대로 · 회부 5 — 맞서는 힘의 견줌은 싸움 카드): "갈까"(MB)의 위험은 힘과 무관하다.
//     힘으로 나눈 위험(PM 결정)은 몸값 c 에 들어 "누가 · 몇이 나서나"와 일손 몫(MC 의 c̄)을 정한다 — π 는 셈 밖에서 0(주인 없음) · 1(곁) 뿐이라
//     1 이면 MB 가 크게 음이라 안 가고(종전) · 0 이면 위험이 둘 다 0 이다. 셈 안에서 둘 사이도 이어지게 둔다(하네스 튀는 자리 0 — 그때 위험은 두 자리에 든다 · 보수).
//   c̄ = 간 몸들의 하루 값 가운데(MC 의 일손 몫 — 차례가 바뀌는 자리에서도 이어진다) · ē = 간 몸들의 하루 버는 값 가운데(보는 줄)
const ROOT_IT = 80;   // 이분 찾기 걸음 상한(실수 정밀도 끝 — 새 수 아님 · 아래 `solveX` 와 같은 수)
function raidPlan(o) {
  const F = o.F > 0 ? o.F : 0, Wk = o.W > 0 ? o.W : 0, w = o.w > 0 ? o.w : 0, r = o.r > 0 ? o.r : 0, pi = o.pi > 0 ? (o.pi < 1 ? o.pi : 1) : 0, H = o.H > 0 ? o.H : 0;
  const kap = o.kap >= 0 ? o.kap : 1, t1 = 2 * w + Wk;
  const B = Array.isArray(o.bodies) ? o.bodies : null;
  const nIn = B ? B.length : (o.nMax > 1 ? Math.floor(o.nMax) : 1);
  const rows = [];
  for (let i = 0; i < nIn; i++) { const b = B ? B[i] : null, e = b ? (b.e > 0 ? b.e : 0) : 1; rows.push({ i, e, c: bodyCost(e, b ? b.s : 1, pi, H, t1) }); }
  rows.sort((a, b) => (a.c - b.c) || (a.i - b.i));
  const cs = rows.map((q) => q.c), es = rows.map((q) => q.e), order = rows.map((q) => q.i);
  const nMax = cs.length > 1 ? cs.length : 1;
  const pref = (v) => { const p = [0]; for (let k = 0; k < v.length; k++) p.push(p[k] + (Number.isFinite(v[k]) ? v[k] : Infinity)); return p; };
  const pc = pref(cs), pe = pref(es);
  const kOf = (n) => Math.min(cs.length, Math.max(1, Math.ceil(n - 1e-12)));   // 그 n 의 끝 몸(1 부터 · (k−1, k] 의 몸 k)
  const sumOf = (v, p, n) => { if (!v.length) return n; const k = kOf(n), f = n - (k - 1); return p[k - 1] + (f > 0 ? f * v[k - 1] : 0); };
  const L = (n) => { const c = cs.length ? cs[kOf(n) - 1] : 1; if (!Number.isFinite(c)) return Infinity; return n * n * 2 * w * (c + r) + Wk * (n * c - sumOf(cs, pc, n)) - kap * F * Wk; };
  let n;
  if (L(1) >= 0) n = 1;
  else if (L(nMax) < 0) n = nMax;
  else { let a = 1, b = nMax; for (let i = 0; i < ROOT_IT; i++) { const m = (a + b) / 2; if (L(m) >= 0) b = m; else a = m; } n = b; }
  const T = 2 * n * w + Wk;
  const cbar = n > 0 ? sumOf(cs, pc, n) / n : 0, ebar = n > 0 ? sumOf(es, pe, n) / n : 0;
  const MB = T > 0 ? kap * (F * H - pi * n * H - F * Wk / n) / T : 0;
  return { n, T, MB, food: r * T, cbar, ebar, kap, order, cs, nMax: B ? cs.length : nIn };
}
//   한계비용(사람-날) MC(x) = r · pRel(r x) + c̄ · N ÷ (N − x) — 먹을 것(곳간에서 덜수록 그 마을 식량 값이 오른다 · pRel(Δ) = 값(S − Δ) ÷ 값(S))
//     + 일손(간 몸들의 하루 값 c̄ — 남는 사람이 마을 일을 다 하니 N ÷ (N − x) 배) · 없으면 1(사람-날 하나 — 종전)
function mcOf(x, o) {
  const N = o.N > 0 ? o.N : 0; if (!(x < N)) return Infinity;
  const pr = o.pRel ? o.pRel(o.r * x) : 1, lab = o.lab != null ? o.lab : 1;
  return o.r * (pr > 0 ? pr : 0) + (lab > 0 ? lab : 0) * N / (N - x);
}
//   그날 떼어 둘 몸-날 x — MC(x) = MB 인 x(단조 · 이어짐 → 이분 찾기) · [lo, hi] 로 자른다(lo = −더미 · hi = 한 번 치 − 더미)
function solveX(MB, o, lo, hi) {
  if (!(hi >= lo)) return lo;
  const f = (x) => mcOf(x, o) - MB;
  if (f(hi) <= 0) return hi;
  if (f(lo) >= 0) return lo;
  let a = lo, b = hi;
  for (let i = 0; i < ROOT_IT; i++) { const m = (a + b) / 2; if (f(m) > 0) b = m; else a = m; }   // 80 번 = 실수 정밀도 끝까지(새 수 아님 — 찾기 상한)
  return (a + b) / 2;
}
//   하루 한 줄 — 넣는 것: gL · gH · vd · dk · H · W · w · r · pi · nMax · N · pRel · fund(더미 몸-날)
//     ★[덧붙임 여섯] bodies(나설 수 있는 몸 하나하나의 e · s — 있으면 nMax 는 그 수) · kap(앞날 → 오늘 값 · 없으면 1)
//     돌려주는 order = 값이 작은 차례의 몸 번호(bodies 의 자리) — 부르는 쪽이 앞에서 round(n) 몸을 보낸다
function t1520X(o) {
  const F = flowOf(o.gL, o.gH, o.vd, o.dk);
  const P = raidPlan({ F, W: o.W, w: o.w, r: o.r, pi: o.pi, H: o.H, nMax: o.nMax, bodies: o.bodies, kap: o.kap });
  const fund = o.fund > 0 ? o.fund : 0, nM = Array.isArray(o.bodies) ? o.bodies.length : o.nMax;
  const x = (nM >= 1 && o.W > 0) ? solveX(P.MB, { r: o.r, N: o.N, pRel: o.pRel, lab: P.cbar }, -fund, P.T - fund) : -fund;
  return { eps: excessOf(o.gL), F, n: P.n, T: P.T, MB: P.MB, food: P.food, x, go: fund + x >= P.T - 1e-12 && nM >= 1 && o.W > 0, cbar: P.cbar, ebar: P.ebar, kap: P.kap, order: P.order, cs: P.cs };
}
module.exports = { ON, PK, pkey, isPKey, pidOf, CI, ciBuild, ciAt, ciCellsOf, landOf, landAdd, landCount, landClear, pickBlocked,
  FLOW, LAND_NODECAY, DK, RATION, unclaimOrder, landV, landIn, landDayV, landPayV, casusV, gatherUnit, gatherZeroTau, bldValue, excessOf, flowOf, bodyCost, raidPlan, mcOf, solveX, t1520X,
  TH, BLOCK_G, FREE_MUL, VALUE_DAYS, harmOf, harmAdd, harmPay, harmShut, gOfValue, LAND_HALF, LAND_N, casus, UNCLAIM_FRAC, unclaimPick, CARRY_KG,
  STAGE_KO, stageOf, fracOf, NEWS_MAX, noteOf, noteTouch, newsAdd, noteSet, noteDrop, WHY_KO, LAST_KO, whyLine, lastLine };
