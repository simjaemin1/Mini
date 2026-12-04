// === server/awake-list.js — 깬 몸 줄 (T1498 · 2026-12-01 · S4) =====================================================================
//
// ★손잡이 `T1498_AWAKE` — **끔 기본**(빈 글자 · '0') · 값 = 옮긴 바퀴 수(카드 덧붙임 둘 "바퀴 차례"):
//     '1' = 바퀴 ① 방송 · 저장이 사람 줄만 돈다(몸 전부를 베끼고 · 훑고 · `isNpc` 로 거르던 것을 안 한다)
//     뒤 바퀴(② 색인 · 밀기의 활성 밖 거름 · ③ 커널 준비 · 이동 · 계단 · HP · ④ 결정)는 이 값을 올려 얹는다 — 지금은 ① 까지(보고 T1498 12-01).
//     '3' = ① + 잠든 몸 거름(공간 색인 · 밀기 — T1554) · '4' = ③ + 건물 색인 훑기 건넘(청크 건물 지도 쓰기 판 — T1584 · `chunk.js` 머리)
//     '5' = ④ + 밀기 고요 건넘(지난 판에 아무도 안 밀었고 9칸 버킷이 그대로인 몸 — T1599 · `zone.js sepNpcs` 머리)
//   끝에 'v' 를 붙이면(예 '1v') verify — 줄을 쓰되 틱마다 종전 길(players 전부를 훑어 거름)로 다시 셈해 견주고 어긋남을 센다(행동 = 줄 길).
//   끔이면 이 모듈은 아무것도 안 만든다 — `stand-skip` PMap 의 쓰기 문이 `ON` 거짓에서 한 글자도 안 돈다(= 종전 바이트).
//
// ★정해진 것(카드 2) — 몸은 깨울 까닭이 생길 때만 줄에 든다. 바퀴 ① 의 까닭 목록(정본):
//     ⓐ players 에 든다(접속 · 존 넘어옴 · 다시 붙음 · 되살림 — `players.set` 새 열쇠) · ⓑ 빠진다(끊김 · 넘겨줌 · 거둠 — `players.delete` / `clear`)
//     ⓒ 같은 열쇠에 다른 몸이 선다(`players.set` 있던 열쇠 — 밀려난 세션) · ⓓ 차례가 바뀐다(delete → set · T1382 차례 되돌림).
//   이 넷이 아니면 사람 줄은 안 바뀐다 — 방송 · 저장은 사람(`!isNpc`)만 읽는다(마을 몸 · 캐러밴 · 도적 · 병사 · 짐승은 그 두 바퀴에서 읽혀도 아무것도 안 했다).
// ★줄 둘:
//   `list()` — 사람 줄(players 차례 그대로 · 넣을 때 `isNpc` 가 아직 없던 몸(전쟁 판 되살림 `war-snapshot-host` — 빈 몸을 먼저 넣고 칸을 뒤에 붓는다)은
//              읽을 때 거른다 — 그래서 줄은 "사람일 수 있는 몸"이고 배열은 지을 때 `!isNpc` 로 거른다).
//   `at()`   — 사람 · [열쇠, 사람] · 그 players 차례 번호(저장 커서는 players 차례 번호로 센다 — 앞에서 아무 몸이나 빠지면 번호가 밀린다 = 종전 커서 뜻 그대로).
//              번호는 몸이 빠지거나(어느 몸이든) 사람이 들 때만 다시 센다(한 바퀴 — 그 틱만 종전 값).
// ★새 수 0 · 시간으로 건너뛰기 0 · 몸 칸 0(몸 모양 그대로 — T1467 ㉲ 나).
'use strict';
const RAW = (typeof process !== 'undefined' && process.env && process.env.T1498_AWAKE || '').trim();
const LEVEL = /^[1-5]v?$/.test(RAW) ? +RAW[0] : 0;
const ON = LEVEL > 0, VERIFY = ON && /v$/.test(RAW);
const H = new Map();          // pid → 사람일 수 있는 몸(players 차례)
let src = null, bad = true;   // bad = 줄 차례를 모른다(다시 지음)
let hv = 1, pv = 1;           // 줄 판(사람 줄이 바뀜) · 번호 판(어느 몸이든 빠짐 · 사람 듦)
let Lv = 0, IPv = 0;
let wv = 1;                   // ★[T1554] players 쓰기 판(어느 쓰기든 — 차례 · 몸이 바뀌었을 수 있다 → 잠든 몸 거름은 다시 다 본다)
const L = [], IP = [], IE = [], II = [];
const st = { set: 0, del: 0, clr: 0, rebuild: 0, list: 0, at: 0, vchk: 0, vbad: 0, vwhy: {}, vex: [] };
function attach(m) { src = m; bad = true; hv++; pv++; }
// PMap 쓰기 문(쓰기 **뒤** — had = 쓰기 앞에 그 열쇠가 있었나)
function onSet(k, v, had) {
  st.set++; wv++;
  const may = !(v && v.isNpc === true);
  if (!had) { if (may) { H.set(k, v); hv++; pv++; } return; }   // ⓐ 새 열쇠 = 끝에 붙음(players 와 같은 차례) · 마을 몸이 끝에 붙으면 앞 번호는 그대로
  if (H.has(k)) { if (may) H.set(k, v); else H.delete(k); hv++; pv++; return; }   // ⓒ 있던 열쇠 · 자리 그대로
  if (may) { bad = true; hv++; pv++; }   // 있던 열쇠(마을 몸 자리)에 사람이 섬 — 그 자리 차례를 줄이 모른다 → 다시 지음
}
function onDel(k, r) { if (!r) return; st.del++; pv++; wv++; if (H.delete(k)) hv++; }   // ⓑ 어느 몸이든 빠지면 뒤 번호가 밀린다
function onClear() { st.clr++; wv++; H.clear(); bad = false; hv++; pv++; }
function _rebuild() { H.clear(); for (const [k, v] of src) if (!(v && v.isNpc === true)) H.set(k, v); bad = false; st.rebuild++; }
function list() {
  if (bad) { _rebuild(); hv++; }
  if (Lv !== hv) { L.length = 0; for (const v of H.values()) if (!v.isNpc) L.push(v); Lv = hv; st.list++; }
  return L;
}
function at() {
  if (IPv !== pv) { IP.length = 0; IE.length = 0; II.length = 0; let i = 0; for (const e of src) { const v = e[1]; if (!v.isNpc) { IP.push(v); IE.push(e); II.push(i); } i++; } IPv = pv; st.at++; }
  return { P: IP, E: IE, I: II };   // 몸 · [열쇠, 몸](종전 고리 꼴 — `T689_GC` 끔이면 고리가 이것을 돈다) · players 차례 번호
}
// verify — 종전 길(players 전부를 훑어 사람만)과 줄이 같은가
function _vbad(w, ex) { st.vbad++; st.vwhy[w] = (st.vwhy[w] || 0) + 1; if (st.vex.length < 8) st.vex.push(w + ' ' + ex); }
function verify() {
  st.vchk++;
  const l = list(), a = at(); let j = 0, i = 0;
  for (const v of src.values()) {
    if (!v.isNpc) {
      if (l[j] !== v) _vbad('list', (v && v.pid) + ' @' + j);
      if (a.P[j] !== v || a.I[j] !== i) _vbad('at', (v && v.pid) + ' @' + j + '/' + i);
      j++;
    }
    i++;
  }
  if (l.length !== j) _vbad('listN', l.length + '/' + j);
  if (a.P.length !== j) _vbad('atN', a.P.length + '/' + j);
}
// ★★[T1554 2026-12-03 · S4] 바퀴 ② 본체 — 잠든 몸(활성 밖 주민)을 공간 색인 · 서로 비키기(밀기)에서 건넌다(`LEVEL` ≥ 3).
//   잠 = 그 몸이 지난 공간 색인에서 "주민 · 마을 몸 아님 · 활성 밖"이었다(색인이 `Z[칸]` 에 적는다 · 칸 = `stand-skip` 몸 칸 — 다시 안 쓰는 번호).
//   그 답이 바뀔 수 있는 까닭과 깨움(정본 목록 — 보고 T1554 §2):
//     ⓐ 몸 자리가 바뀜(x · y 쓰기) → 쓰기 문(`body-cols` `w` · `wx` · `wy`)이 `wake(몸)` 를 부른다 → 다음 거름 머리(`drain`)에서 그 칸을 깨운다
//     ⓑ 활성 청크 집합이 바뀜 → 색인은 집합 글자가 다르면 몸 전부를 본다(종전 `keysSame`) · 밀기는 색인 때의 집합 객체가 아니면 다 본다
//     ⓒ players 차례 · 몸이 바뀜(어느 쓰기든 `wv` 가 오른다) → 색인은 몸 전부를 본다
//     ⓓ 몸이 칸을 새로 받음(`install` — 새 번호) → 새 칸은 0(깬 몸)
//   그 밖(체력 · 넘겨줌 · 결정 칸)은 두 거름의 답을 안 바꾼다 — 활성 밖 주민은 체력 · 넘겨줌과 상관없이 두 문에서 건넌다(종전 글자 `continue` 셋이 같은 갈래).
//   ⚠`isNpc` · `canadiaVillage` 는 몸을 낳을 때 서고 안 바뀐다고 본다 — verify(`3v`)가 틱마다 그것까지 견준다.
const Z = { a: new Uint8Array(1024), W: [], src: null, slot: null, own: null };
function _zg(s) { let c = Z.a.length; while (c <= s) c *= 2; const B = new Uint8Array(c); B.set(Z.a); Z.a = B; }
function bindSleep(slotFn, own) { Z.slot = slotFn; Z.own = own; }
function sleep(s, v) { if (s >= Z.a.length) _zg(s); Z.a[s] = v; }
function wake(p) { Z.W.push(p); }   // 쓰기 문(쓰기 뒤) — 칸 찾기는 거름 머리에서(쓰는 길에 Map 0)
let _drN = 0;
function drain(BC) {
  const W = Z.W; if (!W.length) return;
  for (let i = 0; i < W.length; i++) { const p = W[i]; if (!p || !p.isNpc) continue; const s = Z.slot(p.pid); if (s >= 0 && s < Z.a.length && Z.own[s] === p) { if (Z.a[s]) st.zwake++; Z.a[s] = 0; } }
  st.zdrain += W.length; W.length = 0; if (BC) BC.wakeReset();
}
Object.assign(st, { zfast: 0, zfull: 0, zskip: 0, zwake: 0, zdrain: 0, sfast: 0, sskip: 0, zv: 0, zvbad: 0, bskip: 0, bfull: 0, bv: 0, qskip: 0, qeval: 0, qmv: 0, qv: 0 });   // ★[T1599] 밀기 고요 건넘 · 셈 · 옮김(버킷 바뀜) · 견줌   // ★[T1584] 건물 훑기 건넘 · 훑음 · 견줌
function wver() { return wv; }
module.exports = { RAW, LEVEL, ON, VERIFY, attach, onSet, onDel, onClear, list, at, verify, st, H, Z, bindSleep, sleep, wake, drain, wver, _vbad };
