# T1627 실제 시계 표 — 시드 1020 · 45날(날 0 뺌)

- 33 ms 넘는 게임 틱 204 · 100 ms 넘는 52 · 가장 긴 2691.9 ms(날 1) · events 가 큰 조각인 100 ms 넘는 틱 45
- 게임 틱 시간 합 247722 ms(하루 5505 ms · 귀 포함 벽시계) · 판 전체 자식 CPU(user+sys) 468.2 초(하루 10.4 초 · 존 + 봇 + 귀 + 판 자)

## 100 ms 넘는 틱의 큰 조각

| 조각 | 틱 수 | 그 틱 최대 ms |
|---|---|---|
| events | 45 | 303.1 |
| econ:caravan | 6 | 148.1 |
| (조각 밖) | 1 | 2691.9 |

## 가장 긴 틱 25

| 날 | 틱 ms | 큰 조각 | 조각 ms | 조각 안 가장 큰 함수 |
|---|---|---|---|---|
| 1 | 2691.9 | (조각 밖) | 0 |  |
| 39 | 303.1 | events | 288.8 | L.scanDay (events.js:735) 244.8 ms · 조각 events |
| 34 | 296.6 | events | 287.6 | L.scanDay (events.js:735) 233.7 ms · 조각 events |
| 27 | 275.9 | events | 264.1 | L.scanDay (events.js:735) 218.9 ms · 조각 events |
| 29 | 267.7 | events | 255.6 | L.scanDay (events.js:735) 215.7 ms · 조각 events |
| 31 | 267.3 | events | 260.2 | L.scanDay (events.js:735) 219.5 ms · 조각 events |
| 38 | 263.3 | events | 256.2 | L.scanDay (events.js:735) 229.5 ms · 조각 events |
| 42 | 255.8 | events | 249.6 | L.scanDay (events.js:735) 215.3 ms · 조각 events |
| 43 | 253.7 | events | 251.7 | L.scanDay (events.js:735) 212.3 ms · 조각 events |
| 26 | 252.2 | events | 239.9 | L.scanDay (events.js:735) 200.1 ms · 조각 events |
| 14 | 234 | events | 227.7 | L.scanDay (events.js:735) 189.2 ms · 조각 events |
| 44 | 230.1 | events | 228.5 | L.scanDay (events.js:735) 190 ms · 조각 events |
| 25 | 223 | events | 211.6 | L.scanDay (events.js:735) 178.5 ms · 조각 events |
| 8 | 222 | events | 218.6 | L.scanDay (events.js:735) 183.1 ms · 조각 events |
| 5 | 221.7 | events | 207.7 | L.scanDay (events.js:735) 175.9 ms · 조각 events |
| 6 | 221.6 | events | 216.7 | L.scanDay (events.js:735) 186.1 ms · 조각 events |
| 40 | 217.9 | events | 216.3 | L.scanDay (events.js:735) 188.5 ms · 조각 events |
| 24 | 214.8 | events | 203.2 | L.scanDay (events.js:735) 165.6 ms · 조각 events |
| 4 | 211.6 | events | 196.9 | L.scanDay (events.js:735) 166.3 ms · 조각 events |
| 36 | 209.7 | events | 207.5 | L.scanDay (events.js:735) 175.7 ms · 조각 events |
| 35 | 205.2 | events | 196.2 | L.scanDay (events.js:735) 165.4 ms · 조각 events |
| 15 | 195.3 | events | 188.4 | L.scanDay (events.js:735) 153.3 ms · 조각 events |
| 37 | 194.8 | events | 187.8 | L.scanDay (events.js:735) 160.7 ms · 조각 events |
| 33 | 193.9 | events | 192.9 | L.scanDay (events.js:735) 164.1 ms · 조각 events |
| 41 | 192.3 | events | 191 | L.scanDay (events.js:735) 159.6 ms · 조각 events |
