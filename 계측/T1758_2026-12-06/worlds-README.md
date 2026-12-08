# 서버 뜬 세계 날 852 체크포인트 — 끔 · +ⓕ · +ⓕ+ⓡ (T1758 · S9 · 2026-12-07)

**★S5 가지 코드 세계다:** 날 730 까지는 T1738 세계(`../T1738/sbc-1020-d730-ck.tgz` · 서버 기준선 11-18 판틀 · 시드 1020 · 광부 없는 판틀), 날 731 ~ 852 는
`origin/batch/birth-scale-1203`(02a78103b · main 에 없는 직업 저울 코드 T1545 · T1602 · T1624 · T1637 · T1725 가 있음) worktree 로 돌았다.
main 코드로 이으면 같은 손잡이도 다른 세계다(공통_짧은 "같은 손잡이 ≠ 같은 세계").

끔 팔은 체크포인트가 없다(끝 마디) — 끔은 `../T1738/arm-off-d852-ck.tgz`(청동 가지 코드 끔 · S5 가지 끔과 날 731 ~ 760 경제 지문 30/30 같음)를 쓴다.

| 파일 | 팔 | 날 731 ~ 852 env(progress.json) |
|---|---|---|
| `F-d852-ck.tgz` | +ⓕ | `T1297_BIRTH_FOOD=1 T1306_BIRTH_GRADE=1 T1452_SHADOW=1` |
| `FR-d852-ck.tgz` | +ⓕ+ⓡ | ⓕ + `T1152_MARKET=1 T1152_ONLY=cal T1152_POOL=1 T1545_JOB_SCALE=1 T1725_WOOD_NEED=1` |

쓰는 법은 `../T1738/README.md` 와 같다(풀기 → progress.json 의 dir · NODE_OPTIONS 경로 · days · cuts 고치기 → S5 가지 트리에서 `node scripts/t1308-long-run.js --resume <폴더>`).
progress.json 은 날 852 를 끝 날로 적고 있다(`done: true`) — 더 이으려면 `done=false` · `days` 늘림 · `cuts` 에 852 를 넣는다(ck 는 날 852).
주의: 몸 층 칸 `_bxQ` 는 재기동에 빈다 · 손잡이는 모듈 적재 상수라 env 를 progress.json 에 · `SBC_HOOK` 은 부를 때.
