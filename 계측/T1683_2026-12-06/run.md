# T1683 판 다시 돌리기
- 켬 400날: `bash 계측/T1682_2026-12-06/run82.sh 계측/T1683_2026-12-06/r400 h 400 obs /home/user/Mini T1683_HAND_HOURS=1` (T1682 ㉠ 판틀 + 손잡이 · 시드 1020 · 벽시계 3,928초)
- 끔 = 종전: ㉠ 판틀 60날 · 옛 코드(`4c885d1aa` 작업 트리) `off/old` ↔ 이 커밋 `off/new`(손잡이 안 줌) — 판 JSON · 죽음 · 탐침(`strip.js` 로 시계 칸 뺌) `cmp` 같음
- 표: `node tabA.js <판> <팔>` · `node tabB.js <판> <팔>` · `node tabC.js <판> <팔> [D1=399]` · T1682 의 `t79tab.js r400 tab79-h.md h` · `t1682tab.js r400 h`
