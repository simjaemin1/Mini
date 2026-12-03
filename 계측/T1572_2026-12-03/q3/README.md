# T1572 할 일 3 — 껐다 켠 뒤 도적 길목 표(S.pairs)
1. 세계(시드 1020 · 날 31 · 하루 60초): `bash q3-mkworld.sh` (≈5분 · `/var/tmp/t1551/save/d31/ck`).
2. 안 끈 판 C · 끄기 전 A(날 1598 에서 SIGTERM = t728Shutdown→t1544Save, 저장본 `q3cut`): `RAW=/var/tmp/t1551 bash q3-run.sh q3-A on src=31 day=60000 jump=1562 ndays=5 keep=q3cut` · `… q3-C on src=31 day=60000 jump=1562 ndays=24 T1551_DONE_PLUS=1000`.
3. 새 프로세스로 되살린 판 B: `RAW=/var/tmp/t1551 bash q3-run.sh q3-B2 on src=q3cut day=60000 jump=0 ndays=10 T1551_DONE_PLUS=1000` (부팅 귀 `pairs-boot.jsonl` 2초마다).
4. 표: `node q3-table.js $RAW/raw/q3-C $RAW/raw/q3-A $RAW/raw/q3-B2 q3-table.md` · 원자료 `q3-*-pairs.jsonl` · `q3-B2-boot.jsonl`.
5. 한계: 울타리(fence=1)·길 무효화 없는 판. 길 캐시가 비는 경우(T1551 의 11날)는 이 판이 아니다. 판 도구는 scripts/t1551-* 사본(제품 코드 무변).
