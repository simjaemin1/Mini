# T1627 실제 시계 표 — 시드 1020 · 45날(날 0 뺌)

- 33 ms 넘는 게임 틱 160 · 100 ms 넘는 3 · 가장 긴 138.3 ms(날 1) · events 가 큰 조각인 100 ms 넘는 틱 1
- 게임 틱 시간 합 226247 ms(하루 5028 ms · 귀 포함 벽시계) · 판 전체 자식 CPU(user+sys) 446.4 초(하루 9.9 초 · 존 + 봇 + 귀 + 판 자)

## 100 ms 넘는 틱의 큰 조각

| 조각 | 틱 수 | 그 틱 최대 ms |
|---|---|---|
| events | 1 | 138.3 |
| caravan_sync | 1 | 106.4 |
| (조각 밖) | 1 | 109.1 |

## 가장 긴 틱 25

| 날 | 틱 ms | 큰 조각 | 조각 ms | 조각 안 가장 큰 함수 |
|---|---|---|---|---|
| 1 | 138.3 | events | 137.6 | Z.dayShelter(_shelterBackfill) (zone.js:7401) 133.4 ms · 조각 events |
| 36 | 109.1 | (조각 밖) | 0 |  |
| 22 | 106.4 | caravan_sync | 105.5 | V._walkResume (villages.js:6246) 104.5 ms · 조각 caravan_sync:resume |
