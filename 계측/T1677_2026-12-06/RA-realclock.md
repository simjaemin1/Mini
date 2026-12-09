# T1627 실제 시계 표 — 시드 1020 · 45날(날 0 뺌)

- 33 ms 넘는 게임 틱 249 · 100 ms 넘는 11 · 가장 긴 184.9 ms(날 23) · events 가 큰 조각인 100 ms 넘는 틱 4
- 게임 틱 시간 합 226962 ms(하루 5044 ms · 귀 포함 벽시계) · 판 전체 자식 CPU(user+sys) 445.2 초(하루 9.9 초 · 존 + 봇 + 귀 + 판 자)

## 100 ms 넘는 틱의 큰 조각

| 조각 | 틱 수 | 그 틱 최대 ms |
|---|---|---|
| wx | 6 | 184.9 |
| events | 4 | 147.5 |
| econ:trade | 1 | 157.7 |

## 가장 긴 틱 25

| 날 | 틱 ms | 큰 조각 | 조각 ms | 조각 안 가장 큰 함수 |
|---|---|---|---|---|
| 23 | 184.9 | wx | 173.6 | V._t1063DayBnd (villages.js:3785) 173.4 ms · 조각 wx |
| 1 | 157.7 | econ:trade | 151.2 |  |
| 1 | 147.5 | events | 146.6 | Z.dayShelter(_shelterBackfill) (zone.js:7401) 142.2 ms · 조각 events |
| 25 | 126.5 | wx | 122.8 | V._t1063DayBnd (villages.js:3785) 122.5 ms · 조각 wx |
| 38 | 125.5 | events | 113.5 | V._t1189PxRecord (villages.js:24978) 77.3 ms · 조각 events |
| 24 | 117.3 | wx | 115 | V._t1063DayBnd (villages.js:3785) 114.8 ms · 조각 wx |
| 22 | 116.4 | wx | 108.5 | V._t1063DayBnd (villages.js:3785) 108.3 ms · 조각 wx |
| 24 | 112.6 | events | 105 | L.scanDay (events.js:735) 78.4 ms · 조각 events |
| 26 | 111.1 | wx | 104.1 | V._t1063DayBnd (villages.js:3785) 103.9 ms · 조각 wx |
| 32 | 110.8 | events | 96.7 | L.scanDay (events.js:735) 58.9 ms · 조각 events |
| 21 | 107.9 | wx | 95.4 | V._t1063DayBnd (villages.js:3785) 95.2 ms · 조각 wx |
