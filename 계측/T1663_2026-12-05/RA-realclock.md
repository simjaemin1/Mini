# T1627 실제 시계 표 — 시드 1020 · 45날(날 0 뺌)

- 33 ms 넘는 게임 틱 219 · 100 ms 넘는 5 · 가장 긴 147.5 ms(날 1) · events 가 큰 조각인 100 ms 넘는 틱 1
- 게임 틱 시간 합 211347 ms(하루 4697 ms · 귀 포함 벽시계) · 판 전체 자식 CPU(user+sys) 410.7 초(하루 9.1 초 · 존 + 봇 + 귀 + 판 자)

## 100 ms 넘는 틱의 큰 조각

| 조각 | 틱 수 | 그 틱 최대 ms |
|---|---|---|
| wx | 4 | 143.6 |
| events | 1 | 147.5 |

## 가장 긴 틱 25

| 날 | 틱 ms | 큰 조각 | 조각 ms | 조각 안 가장 큰 함수 |
|---|---|---|---|---|
| 1 | 147.5 | events | 146.3 | Z.dayShelter(_shelterBackfill) (zone.js:7401) 140.8 ms · 조각 events |
| 22 | 143.6 | wx | 140.7 | V._t1063DayBnd (villages.js:3785) 140.4 ms · 조각 wx |
| 24 | 122.6 | wx | 111.5 | V._t1063DayBnd (villages.js:3785) 111.3 ms · 조각 wx |
| 21 | 119.9 | wx | 104.7 | V._t1063DayBnd (villages.js:3785) 104.5 ms · 조각 wx |
| 23 | 108.6 | wx | 106 | V._t1063DayBnd (villages.js:3785) 105.7 ms · 조각 wx |
