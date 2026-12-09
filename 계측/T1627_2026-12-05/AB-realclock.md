# T1627 실제 시계 표 — 시드 1020 · 45날(날 0 뺌)

- 33 ms 넘는 게임 틱 1657 · 100 ms 넘는 130 · 가장 긴 561.2 ms(날 1) · events 가 큰 조각인 100 ms 넘는 틱 45
- 게임 틱 시간 합 966978 ms(하루 21488 ms · 귀 포함 벽시계) · 판 전체 자식 CPU(user+sys) 1500.2 초(하루 33.3 초 · 존 + 봇 + 귀 + 판 자)

## 100 ms 넘는 틱의 큰 조각

| 조각 | 틱 수 | 그 틱 최대 ms |
|---|---|---|
| (조각 밖) | 50 | 561.2 |
| events | 45 | 342.3 |
| caravan_sync | 16 | 223.2 |
| wx | 13 | 158.7 |
| econ:caravan | 5 | 196.3 |
| econ:trade | 1 | 157.4 |

## 가장 긴 틱 25

| 날 | 틱 ms | 큰 조각 | 조각 ms | 조각 안 가장 큰 함수 |
|---|---|---|---|---|
| 1 | 561.2 | (조각 밖) | 0 |  |
| 28 | 394.9 | (조각 밖) | 0 |  |
| 41 | 342.3 | events | 321.4 | L.scanDay (events.js:735) 288.2 ms · 조각 events |
| 33 | 340.7 | events | 323.8 | L.scanDay (events.js:735) 288.4 ms · 조각 events |
| 28 | 320.4 | events | 308.9 | L.scanDay (events.js:735) 274.3 ms · 조각 events |
| 27 | 310.6 | events | 288.9 | L.scanDay (events.js:735) 255.6 ms · 조각 events |
| 42 | 309.9 | events | 296.4 | L.scanDay (events.js:735) 262.1 ms · 조각 events |
| 23 | 295.1 | events | 280 | L.scanDay (events.js:735) 246.1 ms · 조각 events |
| 31 | 292.8 | events | 271.8 | L.scanDay (events.js:735) 241.6 ms · 조각 events |
| 44 | 287.7 | events | 273.7 | L.scanDay (events.js:735) 251.5 ms · 조각 events |
| 17 | 285.5 | events | 265.9 | L.scanDay (events.js:735) 236.4 ms · 조각 events |
| 16 | 280.7 | events | 264.6 | L.scanDay (events.js:735) 232.5 ms · 조각 events |
| 37 | 280.3 | events | 256.5 | L.scanDay (events.js:735) 224.1 ms · 조각 events |
| 43 | 273.3 | events | 252.6 | L.scanDay (events.js:735) 222.1 ms · 조각 events |
| 34 | 262.1 | events | 251 | L.scanDay (events.js:735) 230.7 ms · 조각 events |
| 6 | 259.3 | events | 238.1 | L.scanDay (events.js:735) 208.7 ms · 조각 events |
| 10 | 253.5 | events | 229.8 | L.scanDay (events.js:735) 228.8 ms · 조각 events |
| 36 | 252.3 | events | 234.2 | L.scanDay (events.js:735) 210.6 ms · 조각 events |
| 41 | 245 | (조각 밖) | 0 |  |
| 1 | 242.7 | events | 208 | L.scanDay (events.js:735) 177.5 ms · 조각 events |
| 21 | 241.2 | events | 226.6 | L.scanDay (events.js:735) 196.2 ms · 조각 events |
| 35 | 240.4 | events | 220 | L.scanDay (events.js:735) 193.1 ms · 조각 events |
| 30 | 238.5 | events | 224.7 | L.scanDay (events.js:735) 203.1 ms · 조각 events |
| 22 | 236.1 | events | 216.6 | L.scanDay (events.js:735) 197.2 ms · 조각 events |
| 32 | 235.5 | events | 215.5 | L.scanDay (events.js:735) 195.7 ms · 조각 events |
