# T1627 실제 시계 표 — 시드 1020 · 45날(날 0 뺌)

- 33 ms 넘는 게임 틱 285 · 100 ms 넘는 63 · 가장 긴 331.5 ms(날 36) · events 가 큰 조각인 100 ms 넘는 틱 45
- 게임 틱 시간 합 235504 ms(하루 5233 ms · 귀 포함 벽시계) · 판 전체 자식 CPU(user+sys) 461.7 초(하루 10.3 초 · 존 + 봇 + 귀 + 판 자)

## 100 ms 넘는 틱의 큰 조각

| 조각 | 틱 수 | 그 틱 최대 ms |
|---|---|---|
| events | 45 | 331.5 |
| wx | 10 | 149.7 |
| econ:caravan | 7 | 142 |
| (조각 밖) | 1 | 121.8 |

## 가장 긴 틱 25

| 날 | 틱 ms | 큰 조각 | 조각 ms | 조각 안 가장 큰 함수 |
|---|---|---|---|---|
| 36 | 331.5 | events | 317.1 | L.scanDay (events.js:735) 282.7 ms · 조각 events |
| 35 | 316 | events | 300.3 | L.scanDay (events.js:735) 265.4 ms · 조각 events |
| 42 | 307 | events | 291.7 | L.scanDay (events.js:735) 259 ms · 조각 events |
| 43 | 306.2 | events | 297.6 | L.scanDay (events.js:735) 268 ms · 조각 events |
| 38 | 300.8 | events | 293.6 | L.scanDay (events.js:735) 260.6 ms · 조각 events |
| 29 | 294.7 | events | 291.2 | L.scanDay (events.js:735) 259.9 ms · 조각 events |
| 15 | 285.7 | events | 270.9 | L.scanDay (events.js:735) 236 ms · 조각 events |
| 39 | 281.7 | events | 280.8 | L.scanDay (events.js:735) 246.8 ms · 조각 events |
| 41 | 280.3 | events | 279.4 | L.scanDay (events.js:735) 258.2 ms · 조각 events |
| 40 | 261 | events | 252.9 | L.scanDay (events.js:735) 233.9 ms · 조각 events |
| 24 | 258.3 | events | 256 | L.scanDay (events.js:735) 226.4 ms · 조각 events |
| 12 | 257.7 | events | 257 | L.scanDay (events.js:735) 223.9 ms · 조각 events |
| 1 | 251.3 | events | 245.7 | L.scanDay (events.js:735) 217 ms · 조각 events |
| 27 | 248.9 | events | 235.8 | L.scanDay (events.js:735) 214.3 ms · 조각 events |
| 22 | 247.7 | events | 243.3 | L.scanDay (events.js:735) 218.8 ms · 조각 events |
| 33 | 242.8 | events | 235.2 | L.scanDay (events.js:735) 213.9 ms · 조각 events |
| 25 | 242.4 | events | 236.6 | L.scanDay (events.js:735) 207.2 ms · 조각 events |
| 32 | 241.2 | events | 225.1 | L.scanDay (events.js:735) 193.7 ms · 조각 events |
| 20 | 238.9 | events | 226.4 | L.scanDay (events.js:735) 193.7 ms · 조각 events |
| 26 | 236.4 | events | 232.4 | L.scanDay (events.js:735) 201.7 ms · 조각 events |
| 44 | 235.1 | events | 225.1 | L.scanDay (events.js:735) 203.9 ms · 조각 events |
| 13 | 232 | events | 219.5 | L.scanDay (events.js:735) 199 ms · 조각 events |
| 18 | 230.3 | events | 225.2 | L.scanDay (events.js:735) 196.8 ms · 조각 events |
| 31 | 227.5 | events | 219.1 | L.scanDay (events.js:735) 199.8 ms · 조각 events |
| 2 | 213.8 | events | 202.5 | L.scanDay (events.js:735) 187.3 ms · 조각 events |
