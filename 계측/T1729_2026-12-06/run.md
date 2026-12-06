# T1729 판 다시 돌리기
- `bash 계측/T1682_2026-12-06/run82.sh 계측/T1729_2026-12-06/r460 k 460 obs /home/user/Mini T1683_HAND_HOURS=1 T1690_OBS=1 T1374_BIRTH_HARV=1 T1408_HARV_AXIS=1` (T1697 판틀 + 두 손잡이 · 시드 1020 · 벽시계 6,044초 · Bash 뒤 실행이면 timeout 2시간)
- ⚠ `T1408_HARV_AXIS=1` 없이 `T1374_BIRTH_HARV=1` 만 켜면 문턱 날 수가 7,068,902,703(생활층 날 축 ↔ 밭 날 축 — server/villages.js:17311 머리말)이라 출생 문이 늘 닫힌다 — 첫 판을 날 4 에서 보고 멈췄다.
- 표: `node tab29.js ../T1697_2026-12-06/r490 r460 460 > tab29.md` · 썩음 `node rot29.js ../T1697_2026-12-06/r490 > rot29.md`(판 0)
