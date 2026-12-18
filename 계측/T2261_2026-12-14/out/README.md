# T2261 판틀
- 손님 판: `계측/T2234_2026-12-13/guest34.js` · 줄 러너 `out/run.sh`(jobs.txt = 이름 env db 날 · jobs.pos) · 표 `tab61.py 이름=폴더 …`
- 세계: 겨울 = T2242 의 sbc-1020.db(날 319) · 가을 = T2242 d240.db(날 240) · 봄 = 날 44 — 다시 뜨기(135초):
  `T577_PORT_BASE=45000 node scripts/server-baseline-check.js --make <json> --days 44 --seeds 1020 --vclock --side off` → `/tmp/sbc-*/sbc-1020.db` 를 wal_checkpoint(TRUNCATE) · 만든 판 json = `봄세계_d44.json`
- 판 DB 는 상자에만(프로젝트 파일 밖).
