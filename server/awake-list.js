// === server/awake-list.js — 깬 몸 줄 (T1498 · 2026-12-01 · S4) =====================================================================
//
// ★손잡이 `T1498_AWAKE` — **끔 기본**(빈 글자 · '0') · 값 = 옮긴 바퀴 수(카드 덧붙임 둘 "바퀴 차례"):
//     '1' = 바퀴 ① 방송 · 저장이 사람 줄만 돈다(몸 전부를 베끼고 · 훑고 · `isNpc` 로 거르던 것을 안 한다)
//     뒤 바퀴(② 색인 · 밀기의 활성 밖 거름 · ③ 커널 준비 · 이동 · 계단 · HP · ④ 결정)는 이 값을 올려 얹는다 — 지금은 ① 까지(보고 T1498 12-01).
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
const LEVEL = /^[1-4]v?$/.test(RAW) ? +RAW[0] : 0;
const ON = LEVEL > 0, VERIFY = ON && /v$/.test(RAW);
const H = new Map();          // pid → 사람일 수 있는 몸(players 차례)
let src = null, bad = true;   // bad = 줄 차례를 모른다(다시 지음)
let hv = 1, pv = 1;           // 줄 판(사람 줄이 바뀜) · 번호 판(어느 몸이든 빠짐 · 사람 듦)
let Lv = 0, IPv = 0;
const L = [], IP = [], IE = [], II = [];
const st = { set: 0, del: 0, clr: 0, rebuild: 0, list: 0, at: 0, vchk: 0, vbad: 0, vwhy: {}, vex: [] };
function attach(m) { src = m; bad = true; hv++; pv++; }
// PMap 쓰기 문(쓰기 **뒤** — had = 쓰기 앞에 그 열쇠가 있었나)
function onSet(k, v, had) {
  st.set++;
  const may = !(v && v.isNpc === true);
  if (!had) { if (may) { H.set(k, v); hv++; pv++; } return; }   // ⓐ 새 열쇠 = 끝에 붙음(players 와 같은 차례) · 마을 몸이 끝에 붙으면 앞 번호는 그대로
  if (H.has(k)) { if (may) H.set(k, v); else H.delete(k); hv++; pv++; return; }   // ⓒ 있던 열쇠 · 자리 그대로
  if (may) { bad = true; hv++; pv++; }   // 있던 열쇠(마을 몸 자리)에 사람이 섬 — 그 자리 차례를 줄이 모른다 → 다시 지음
}
function onDel(k, r) { if (!r) return; st.del++; pv++; if (H.delete(k)) hv++; }   // ⓑ 어느 몸이든 빠지면 뒤 번호가 밀린다
function onClear() { st.clr++; H.clear(); bad = false; hv++; pv++; }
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
module.exports = { RAW, LEVEL, ON, VERIFY, attach, onSet, onDel, onClear, list, at, verify, st, H };
