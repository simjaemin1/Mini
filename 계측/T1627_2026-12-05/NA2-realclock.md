# T1627 실제 시계 표 — 시드 1020 · 45날(날 0 뺌)

- 33 ms 넘는 게임 틱 275 · 100 ms 넘는 23 · 가장 긴 173.4 ms(날 33) · events 가 큰 조각인 100 ms 넘는 틱 6
- 게임 틱 시간 합 237071 ms(하루 5268 ms · 귀 포함 벽시계) · 판 전체 자식 CPU(user+sys) 450.7 초(하루 10 초 · 존 + 봇 + 귀 + 판 자)

## 100 ms 넘는 틱의 큰 조각

| 조각 | 틱 수 | 그 틱 최대 ms |
|---|---|---|
| wx | 10 | 156.5 |
| events | 6 | 160.7 |
| econ:caravan | 5 | 173.4 |
| econ:trade | 2 | 139.2 |

## 가장 긴 틱 25

| 날 | 틱 ms | 큰 조각 | 조각 ms | 조각 안 가장 큰 함수 |
|---|---|---|---|---|
| 33 | 173.4 | econ:caravan | 172.3 |  |
| 1 | 160.7 | events | 159.3 | Z.dayShelter(_shelterBackfill) (zone.js:7401) 154.4 ms · 조각 events |
| 25 | 156.5 | wx | 153 | V._t1063DayBnd (villages.js:3785) 152.7 ms · 조각 wx |
| 22 | 153.5 | wx | 149.1 | V._t1063DayBnd (villages.js:3785) 148.8 ms · 조각 wx |
| 1 | 139.2 | econ:trade | 133.3 |  |
| 36 | 127.4 | econ:caravan | 126.3 |  |
| 33 | 124.9 | wx | 111.6 | V._t1063DayBnd (villages.js:3785) 111.3 ms · 조각 wx |
| 24 | 122.9 | wx | 119.9 | V._t1063DayBnd (villages.js:3785) 119.7 ms · 조각 wx |
| 21 | 119.4 | wx | 113.9 | V._t1063DayBnd (villages.js:3785) 113.7 ms · 조각 wx |
| 23 | 112.9 | wx | 105.4 | V._t1063DayBnd (villages.js:3785) 105.2 ms · 조각 wx |
| 26 | 112.6 | wx | 109.3 | V._t1063DayBnd (villages.js:3785) 109.1 ms · 조각 wx |
| 27 | 112.6 | wx | 105.6 | V._t1063DayBnd (villages.js:3785) 105.3 ms · 조각 wx |
| 33 | 112.6 | econ:trade | 105.5 |  |
| 30 | 110.2 | econ:caravan | 108.9 |  |
| 35 | 110.1 | events | 108.6 | L.scanDay (events.js:735) 60.4 ms · 조각 events |
| 31 | 107.4 | events | 102.6 | L.scanDay (events.js:735) 58.2 ms · 조각 events |
| 19 | 105.3 | events | 91.7 | L.scanDay (events.js:735) 63.5 ms · 조각 events |
| 44 | 102.7 | events | 101.4 | L.scanDay (events.js:735) 61.8 ms · 조각 events |
| 35 | 102.4 | wx | 94.4 | V._t1063DayBnd (villages.js:3785) 94.2 ms · 조각 wx |
| 31 | 102.2 | econ:caravan | 101 |  |
| 34 | 102.2 | wx | 91.9 | V._t1063DayBnd (villages.js:3785) 91.6 ms · 조각 wx |
| 44 | 102.1 | econ:caravan | 99.3 |  |
| 41 | 101.4 | events | 86.3 | V._t1189PxRecord (villages.js:24938) 48.3 ms · 조각 events |
