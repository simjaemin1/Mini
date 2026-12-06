# T1627 실제 시계 표 — 시드 1020 · 45날(날 0 뺌)

- 33 ms 넘는 게임 틱 261 · 100 ms 넘는 11 · 가장 긴 205.5 ms(날 1) · events 가 큰 조각인 100 ms 넘는 틱 2
- 게임 틱 시간 합 224695 ms(하루 4993 ms · 귀 포함 벽시계) · 판 전체 자식 CPU(user+sys) 440.3 초(하루 9.8 초 · 존 + 봇 + 귀 + 판 자)

## 100 ms 넘는 틱의 큰 조각

| 조각 | 틱 수 | 그 틱 최대 ms |
|---|---|---|
| wx | 6 | 175.7 |
| events | 2 | 205.5 |
| econ:caravan | 2 | 166.6 |
| econ:trade | 1 | 124.8 |

## 가장 긴 틱 25

| 날 | 틱 ms | 큰 조각 | 조각 ms | 조각 안 가장 큰 함수 |
|---|---|---|---|---|
| 1 | 205.5 | events | 204.1 | Z.dayShelter(_shelterBackfill) (zone.js:7401) 197.8 ms · 조각 events |
| 24 | 175.7 | wx | 166.7 | V._t1063DayBnd (villages.js:3785) 166.5 ms · 조각 wx |
| 30 | 166.6 | econ:caravan | 165.6 |  |
| 23 | 143.1 | wx | 133.5 | V._t1063DayBnd (villages.js:3785) 133.3 ms · 조각 wx |
| 25 | 140.1 | wx | 128.5 | V._t1063DayBnd (villages.js:3785) 128.3 ms · 조각 wx |
| 44 | 134.7 | econ:caravan | 133.8 |  |
| 26 | 131.6 | wx | 129 | V._t1063DayBnd (villages.js:3785) 128.8 ms · 조각 wx |
| 1 | 124.8 | econ:trade | 118.7 |  |
| 22 | 122.1 | wx | 115.1 | V._t1063DayBnd (villages.js:3785) 114.9 ms · 조각 wx |
| 20 | 112.9 | events | 109.7 | V._t1189PxRecord (villages.js:24938) 74.8 ms · 조각 events |
| 20 | 108.3 | wx | 104.2 | V._t1063DayBnd (villages.js:3785) 104 ms · 조각 wx |
