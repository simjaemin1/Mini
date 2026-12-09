// === server/body-cols.js — 자리 쓰기 문 하나(몸 x · y 쓰기 길 · 깨움) [T1554] ==========================================
//
// ★내력 — 이 파일은 T1145(2026-11-04) 몸 x · y 열 정본(`T1145_XY_COLS` · Float64Array 열 둘 · `alloc` · `release` · `bindMap` · `verify`)으로 났다.
//   그 손잡이는 쓸모가 µs 뿐인데 값이 0 · 손해(T1712 — 밤 8.041 vs 끔 5.111)라 T1922(2026-12-09)에서 걷었다. 남은 것은 T1554 쓰기 문뿐이다.
//   몸에 남는 `_t1145S` 칸(전쟁 판 저장의 몸 밖 칸 · 되살림의 `-1`)은 저장 꼴 몫이라 그대로 둔다 — 여기서는 안 읽는다.
// ★사본 0 — 존 · 생활층 · 전쟁 판 · 전쟁 되살림 · 하네스가 이 한 글자를 `require` 한다(존 의존 0 · 몸 객체와 수만 안다).
'use strict';
// ★★[T1554 2026-12-03 · S4] **자리 쓰기 문 하나** — 몸 x · y 를 쓰는 자리(존 · 생활층 · 전쟁 판 · 전쟁 되살림 — 보고 T1554 §1 전수 표)는 `DOOR` 면 이 파일의 `w` · `wx` · `wy` 를 지난다.
//   `DOOR` = 깬 몸 줄 ③(`T1498_AWAKE` ≥ 3 — 잠든 몸 거름의 깨움 문 · 값 5 포함). 끔이면 쓰기 자리는 종전 글자(`p.x = …`) 그대로 돈다.
//   깨움 — `onWrite(fn)` 로 존이 건 함수를 쓰기 **뒤**에 부른다(몸 하나 · 같은 몸이 잇달아 쓰이면 한 번 — `wx` 뒤 `wy`). 건 함수가 없으면 종전 쓰기 길 그대로.
const _AWR = require('./awake-raw');
const DOOR = /^[3-9]v?$/.test(_AWR);   // ★[T1599] 값 5 도(옛 `[3-4]` 는 5 를 빼서 깨움 문이 꺼졌다 — 5v 가 zcol 어긋남 5천만) · [T1922] T1145 `ON ||` 걷음
let _wk = null, _wl = null;   // 깨움 함수 · 마지막으로 깨운 몸(잇단 쓰기 한 번)
function onWrite(fn) { _wk = fn || null; _wl = null; }
function wakeReset() { _wl = null; }   // 깨움을 받은 쪽이 줄을 비운 뒤(다음 쓰기는 다시 깨운다)
// 쓰기 길 하나 — 몸 칸에 쓰고 깨운다
function w(p, x, y) { p.x = x; p.y = y; if (_wk !== null && p !== _wl) { _wl = p; _wk(p); } }   // ★[T1554] 쓰기 뒤 깨움(건 함수가 있을 때만)
function wx(p, x) { p.x = x; if (_wk !== null && p !== _wl) { _wl = p; _wk(p); } }
function wy(p, y) { p.y = y; if (_wk !== null && p !== _wl) { _wl = p; _wk(p); } }
module.exports = { DOOR, w, wx, wy, onWrite, wakeReset };
