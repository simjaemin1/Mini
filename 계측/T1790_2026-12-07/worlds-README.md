# 서버 뜬 세계 날 1,000 체크포인트 — +ⓕ+ⓡ (T1772 · S9 · 2026-12-07)

- `FR-d1000-ck.tgz`(105 MB) — 날 730 까지 T1738 끔 세계(서버 기준선 11-18 판틀 · 시드 1020 · 광부 없는 판틀) → 날 731 ~ 1,000 **S5 가지 코드**(`origin/batch/birth-scale-1203` 02a78103b worktree) + env
  `T1297_BIRTH_FOOD=1 T1306_BIRTH_GRADE=1 T1452_SHADOW=1 T1152_MARKET=1 T1152_ONLY=cal T1152_POOL=1 T1545_JOB_SCALE=1 T1725_WOOD_NEED=1`(progress.json env 에 있음).
- 끔 팔(T1738 `arm-off-d852-ck.tgz` 를 S5 가지 코드로 이음 — 날 731 ~ 760 경제 지문이 청동 가지 끔과 30/30 같던 코드)은 날 926 부터 하루가 약 3분이라 벽시계 안에 날 1,000 에 못 닿았다 — 체크포인트는 날 926 뿐이고 `/tmp` 에 있어 두지 않았다(필요하면 다음 카드에서).
- 쓰는 법: `../T1738/README.md` 와 같다 — 풀기 → progress.json 의 dir · NODE_OPTIONS 경로 · days(지금 1,001 · done true) · cuts(1,000 을 넣고 다음 끊는 날) 고치기 → S5 가지 트리에서 `node scripts/t1308-long-run.js --resume <폴더>`.
- 주의: 몸 층 칸 `_bxQ` 는 재기동에 빈다 · 손잡이는 모듈 적재 상수라 env 를 progress.json 에 · `SBC_HOOK` 은 부를 때 · 서버 하루가 25 ~ 180초로 들쭉날쭉(마디 40날 밑을 권함).
- (덧) `OFF-d926-ck.tgz` — 끔 팔 날 926 체크포인트(S5 가지 코드로 852 → 926). progress.json 은 cuts 에 963 · 1,000 이 있고 ck 926 — 그대로 `--resume` 하면 926 → 963 부터. 이 팔은 날 916 뒤 하루 약 3분이다(T1772 회부 1).
