# T1840 계측 — 선포가 읽은 승산 ↔ 실제

- 판 FE = FR-d1130 체크포인트 → 1,190(`fork40.sh` = T1797 `fork.sh` + NODE_OPTIONS 맨 앞 `scripts/t1840-war-hook.cjs`) · env `T1805_MUSTER_REACH=1` · XREQ `t1813-war.cjs` + `t1830-rel.cjs`. 둘 마디 41분.
- 원자료: `FE-seg-*.t1840.json.gz`(선포 평가 줄) · `*.t1813.json.gz`(교전) · `*.t1830rel.json.gz`(풀림 · 둘째 마디부터 `pre` = 풀리기 앞 HP) · `FE-war-days.txt.gz`(날 줄) · `pop-1130.json` · `FE-pop-1190.json`(체크포인트 `villages.population`).
- `FR-d1130-warStats.json.gz` = 체크포인트 `world_meta.t742['world.warStats']`(키가 점 붙은 한 글자 — `o.t742.world` 아님).
- 표 다시 만들기: 원자료를 한 폴더에 풀고(`FE-` 머리 떼기) `node scripts/t1840-table.js <폴더> pop-1130.json FE-pop-1190.json` · `node scripts/t1840-hist.js FR-d1130-warStats.json`.
