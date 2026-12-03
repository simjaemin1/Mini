# 계측 T1541 — 길은 날마다 조금씩 낡는다 (2026-11-30 · S1)

판은 `scripts/t1541-run.sh`(T1527 판 꼴 + 길 낡음 귀 `scripts/t1541-probe.js`) · 실시계 판은 `scripts/t1503-run.sh rig`(+ `T1541_RIG=1` = 존에 같은 귀).
판 자료는 레포 밖(`/var/tmp/t1541w/raw/<판>/`)에서 돌고, 표에 쓴 줄만 `판/<판>/` 로 옮겼다(날 줄 · 다리 줄 · 진단 줄 · 판 JSON · 끝 표시 `done.txt` = "종료코드 초" — 로그 · DB · 걸음 줄 · 핑 줄은 뺐다 · 100 KB 넘는 줄은 `.gz` — 표 도구 앞에 `gunzip -k`).

| 판 | 무엇 | 꼴 | 줄 |
|---|---|---|---|
| `DIAG_OFF` | 진단 — 끔 · 한반도 울타리 판 22날(봇 8 · 시드 1020) · 날 2 ~ 12 첫 빈 틱마다 캐시 쌍 전부를 지금 값표로(캐시 길 품 ↔ 새 A* 품 · 칸 · 노드 · 막힘) · 다리마다 새 A* 품 | 끔 | `bash scripts/t1541-run.sh DIAG_OFF fence off days=22 diag=1 T1541_DIAG_DAYS=2-12` |
| `DIAG_ON` | 같은 진단 — 켬 둘째 꼴(v2 — 떠나는 다리 없음 · 버린 꼴 · 손해가 끔보다 커서 ⑤ 를 더한 까닭) | v2 | `… DIAG_ON fence on days=22 diag=1 T1541_DIAG_DAYS=2-12` |
| `DIAG_ON2` | 같은 진단 — 켬 셋째 꼴(떠나는 다리 · "그날 셈 전" 갈래 없음 — 손해 0.048 %) | v3 | `… DIAG_ON2 fence on days=22 diag=1 T1541_DIAG_DAYS=2-8` |
| `DIAG_ON3` | 같은 진단 — 켬 지금 꼴(진단 날 2 ~ 8) | 지금 | `… DIAG_ON3 fence on days=22 diag=1 T1541_DIAG_DAYS=2-8` |
| `F_OFF3` · `F_ON3` | 시간 판 — 한반도 울타리 22날(진단 없음 · 둘을 같이 돌림) | 지금 | `… F_OFF3 fence off days=22` |
| `N_OFF2` · `N_ON2` | 시간 판 — 닛폰(종료코드 1 = 닛폰 `t577` "시딩이 섰다" 빨강 — 끔 · 켬 같음 · 이 카드 밖) | 지금 | `… N_OFF2 fence off days=22 T577_ZONE=nippon` |
| `P_<팔>_<시드>` | 사람 판 400날(판 자 기본 시계 · 봇 0) — 인구 · 교역 · 품 · CPU · 힙 | 지금 | `… P_ON_1020 pop on seed=1020` |
| `P_OFFE3_<시드>` | 흔들림 자 — 끔 + 날 1 첫 마을 곳간 첫 품목 한 단위(`T1541_EPS=1`) | 끔 | `… P_OFFE3_7 pop off seed=7 T1541_EPS=1` |
| `SBC_OFF` · `SBC_OFF3` | 끈 판 같음 — 서버 기준선 자 400날(손잡이 끔 · 첫 꼴 · 마지막 꼴) | 끔 | `… SBC_OFF3 sbc off` |
| `RIG_OFF` · `RIG_ON2` | 실시계 — 하루 60초 · 51마을 · 봇 8 · 1,200초(T1527 d60 판 꼴) · 홀로 | 지금 | `RAW=… bash scripts/t1503-run.sh RIG_ON2 rig off T1503_MODE=boot T1503_NOALIGN=1 VILLAGE_DAY_MS=60000 T1503_SECS=1200 T1503_AFTER=1150 T1503_BOTS=8 T1541_RIG=1 T1541_ROUTE_AGE=1`(끔은 마지막 `T1541_ROUTE_AGE=1` 없이) |
| `RIG_ON` | 같은 실시계 — 켬 v2(떠나는 다리 전 · 다시 파기 0) | v2 | 위와 같은 줄 |

* 사슬: `도구/chain.sh`(첫 사슬 — v1 · v2 판) · `chain4.sh`(지금 꼴 판) · `chain5.sh`(흔들림 자) · `chain6.sh`(조용한 틀 — test-route-persist 가지 · 실시계 켬 지금 꼴). 버린 판(레포에 안 옮김): `F_OFF` · `F_ON_v1` · `F_OFF2` · `F_ON2` · `N_OFF` · `N_ON` · `P_OFFE_*`(쌍 사이 쉼 280 ms — 판 자 빠른 시계에선 다시 파기가 안 돌아 흔들림 0) · `SBC_OFF2`(내가 넓은 이름으로 죽인 판 → `SBC_OFF3`). `chain4.sh` 끝의 `RF_*`(실시계 울타리) · `chain.sh` 끝의 `F_*_K`(T1503_DIST_KEEP 곁판)는 사슬을 그 앞에서 끊어 안 돌았다(실시계는 `RIG_*` 로 쟀다).
* 날 줄(`ap.days.jsonl`): 날 · 벽시계 초(`wall` — 가상 시계 판이면 그날 CPU 와 같다) · CPU · RSS · 힙 · 캐시 쌍 · 인구 · 다리 수 · 걸은 품 합(`effort` — 다리마다 그 순간 캐시 길을 지금 값표로) · (진단) 새 길 품 합 · 낡은 다리 · 손해 합 · 새 econ 캐러밴 · 짐(kg) · 무효화 · 다시 파기 · 길 끝 줄(`fin`) · A* 알갱이(`step`) · 한 번에 끝까지 판 A*(`step0`) · 캐러밴 동기 조각 최대와 그 속(`sync.maxWhy`) · 걸음 길 조각(`wp`) · 켬 셈(`age`)
* 다리 줄(`ap.legs.jsonl`): `[날, 쌍, 갈래, 판 날, 캐시 길 품, (진단) 새 길 품, 캐러밴]`
* 표: `node 계측/T1541_2026-11-30/도구/diag-table.js <판>` · `fence-table.js <끔> <켬>` · `effort-table.js <끔> <켬>` · `rig-table.js <판>` · `pop-table.js`(`P_*` · `P_OFFE3_*` 를 `$RAW/raw` 에서)
