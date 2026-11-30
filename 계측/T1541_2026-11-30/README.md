# 계측 T1541 — 길은 날마다 조금씩 낡는다 (2026-11-30 · S1)

판은 `scripts/t1541-run.sh`(T1527 판 꼴 + 길 낡음 귀 `scripts/t1541-probe.js`) · 실시계 판은 `scripts/t1503-run.sh rig`(+ `T1541_RIG=1` = 존에 같은 귀).
판 자료는 레포 밖(`/var/tmp/t1541w/raw/<판>/`)에서 돌고, 표에 쓴 줄만 `판/<판>/` 로 옮겼다(날 줄 · 다리 줄 · 진단 표 · 판 JSON — 로그 · DB 는 뺐다).

| 판 | 무엇 | 줄 |
|---|---|---|
| `DIAG_OFF` | 진단 — 끔 · 한반도 울타리 판 22날(봇 8 · 시드 1020) · 날 2 ~ 12 첫 빈 틱마다 캐시 쌍 전부를 지금 값표로(캐시 길 품 ↔ 새 A* 품 · 칸 · 노드 · 막힘) · 다리마다 새 A* 품 | `bash scripts/t1541-run.sh DIAG_OFF fence off days=22 diag=1 T1541_DIAG_DAYS=2-12` |
| `DIAG_ON` | 같은 진단 — 켬 | `… DIAG_ON fence on days=22 diag=1 T1541_DIAG_DAYS=2-12` |
| `F_OFF` · `F_ON` | 시간 판 — 한반도 울타리 22날(진단 없음 · 둘을 같이 돌림) | `… F_OFF fence off days=22` |
| `N_OFF` · `N_ON` | 시간 판 — 닛폰 | `… N_OFF fence off days=22 T577_ZONE=nippon` |
| `P_<팔>_<시드>` | 사람 판 400날(봇 0) — 인구 · 교역 · 품 · 끔E = 끔 + 쌍 사이 쉼 280 ms(흔들림 자) | `… P_OFF_1020 pop off seed=1020` |
| `SBC_OFF` | 끈 판 같음 — 서버 기준선 자 400날(손잡이 끔) | `… SBC_OFF sbc off` |
| `RIG_OFF` · `RIG_ON` | 실시계 — 하루 60초 · 51마을 · 봇 8 · 1,200초(T1527 d60 판 꼴) | `RAW=… bash scripts/t1503-run.sh RIG_OFF rig off T1503_MODE=boot T1503_NOALIGN=1 VILLAGE_DAY_MS=60000 T1503_SECS=1200 T1503_AFTER=1150 T1503_BOTS=8 T1541_RIG=1` |

* 날 줄(`ap.days.jsonl`): 날 · 벽시계 초(`wall` — 가상 시계 판이면 그날 CPU 와 같다) · CPU · RSS · 캐시 쌍 · 인구 · 다리 수 · 걸은 품 합(`effort` — 다리마다 그 순간 캐시 길을 지금 값표로) · (진단) 새 길 품 합 · 낡은 다리 · 손해 합 · 새 econ 캐러밴 · 짐(kg) · 무효화 · 다시 파기 · 길 끝 줄(`fin`) · A* 알갱이(`step`) · 한 번에 끝까지 판 A*(`step0`) · 캐러밴 동기 조각 최대와 그 속(`sync.maxWhy`) · 걸음 길 조각(`wp`) · 켬 셈(`age`)
* 진단 표: `node 계측/T1541_2026-11-30/도구/diag-table.js <판 폴더>`
