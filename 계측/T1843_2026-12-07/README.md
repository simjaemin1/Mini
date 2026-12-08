# T1843 계측 — 다친 채 풀린 병사(켬 판)

- 판 FG = FR-d1130 체크포인트(`/mnt/project-files/worlds/T1787/FR-d1130-ck.tgz`) → 1,190 · `계측/T1840_2026-12-07/fork40.sh FG <tgz> 1130 1191 "1160,1190" "250,…,1130" "T1805_MUSTER_REACH=1 T1843_RELEASE_HP=1" "<s5wt>/scripts/t1813-war.cjs --require <s5wt>/scripts/t1830-rel.cjs"` · 마디 1,136 · 1,307 · 84초.
- 끔 짝 = T1840 FE 판(같은 판틀 · `T1843_RELEASE_HP` 없음) — 날 줄은 `계측/T1840_2026-12-07/원자료/FE-war-days.txt.gz`.
- `t1830-rel` `fol` = 풀린 몸마다 날별 [날 · hp · 요양 · 일 몫] — 다친 몸은 가득 + 7날까지 · 안 다친 몸은 7날(마디 경계에서 끊김).
- 표 다시 만들기: 원자료를 풀어 `node scripts/t1843-table.js <켬 폴더> <끔 폴더> vnames.json`.
