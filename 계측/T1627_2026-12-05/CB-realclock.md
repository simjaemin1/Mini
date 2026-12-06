# T1627 실제 시계 표 — 시드 1020 · 45날(날 0 뺌)

- 33 ms 넘는 게임 틱 1868 · 100 ms 넘는 103 · 가장 긴 436.2 ms(날 1) · events 가 큰 조각인 100 ms 넘는 틱 45
- 게임 틱 시간 합 1031879 ms(하루 22931 ms · 귀 포함 벽시계) · 판 전체 자식 CPU(user+sys) 1561.6 초(하루 34.7 초 · 존 + 봇 + 귀 + 판 자)

## 100 ms 넘는 틱의 큰 조각

| 조각 | 틱 수 | 그 틱 최대 ms |
|---|---|---|
| events | 45 | 283.9 |
| (조각 밖) | 43 | 436.2 |
| caravan_sync | 14 | 277 |
| econ:caravan | 1 | 108.2 |

## 가장 긴 틱 25

| 날 | 틱 ms | 큰 조각 | 조각 ms | 조각 안 가장 큰 함수 |
|---|---|---|---|---|
| 1 | 436.2 | (조각 밖) | 0 |  |
| 34 | 283.9 | events | 265.8 | L.scanDay (events.js:735) 224.7 ms · 조각 events |
| 3 | 283.2 | events | 267.1 | L.scanDay (events.js:735) 236.7 ms · 조각 events |
| 27 | 281 | events | 265.1 | L.scanDay (events.js:735) 227.4 ms · 조각 events |
| 36 | 277 | caravan_sync | 263.7 | V._t661Stamp (villages.js:7082) 247.9 ms · 조각 caravan_sync |
| 6 | 273.7 | events | 259.8 | L.scanDay (events.js:735) 227.6 ms · 조각 events |
| 30 | 271 | events | 261 | L.scanDay (events.js:735) 223.3 ms · 조각 events |
| 25 | 268.8 | events | 259.1 | L.scanDay (events.js:735) 220.6 ms · 조각 events |
| 4 | 266 | events | 247.2 | L.scanDay (events.js:735) 210.7 ms · 조각 events |
| 5 | 260.8 | events | 238.9 | L.scanDay (events.js:735) 201.8 ms · 조각 events |
| 24 | 259.7 | events | 243.2 | L.scanDay (events.js:735) 205.7 ms · 조각 events |
| 20 | 259 | events | 242.7 | L.scanDay (events.js:735) 201.2 ms · 조각 events |
| 44 | 258.2 | events | 237.4 | L.scanDay (events.js:735) 203.2 ms · 조각 events |
| 23 | 254 | events | 241.6 | L.scanDay (events.js:735) 201.9 ms · 조각 events |
| 11 | 251.3 | events | 217.7 | L.scanDay (events.js:735) 182.3 ms · 조각 events |
| 16 | 245.3 | events | 235.9 | L.scanDay (events.js:735) 204.1 ms · 조각 events |
| 40 | 244.4 | events | 225.3 | L.scanDay (events.js:735) 191.9 ms · 조각 events |
| 13 | 239.5 | events | 218.8 | L.scanDay (events.js:735) 180 ms · 조각 events |
| 1 | 234.7 | events | 219.6 | Z.dayShelter(_shelterBackfill) (zone.js:7401) 213.6 ms · 조각 events |
| 19 | 232.3 | events | 214.9 | L.scanDay (events.js:735) 184.9 ms · 조각 events |
| 37 | 231.6 | events | 219.4 | L.scanDay (events.js:735) 185 ms · 조각 events |
| 33 | 231.1 | (조각 밖) | 0 |  |
| 14 | 221.1 | caravan_sync | 212.4 | V._t661Stamp (villages.js:7082) 202.6 ms · 조각 caravan_sync |
| 33 | 219.6 | events | 205.2 | L.scanDay (events.js:735) 173.8 ms · 조각 events |
| 28 | 218.8 | events | 203.5 | L.scanDay (events.js:735) 171.4 ms · 조각 events |
