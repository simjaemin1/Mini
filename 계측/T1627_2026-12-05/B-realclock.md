# T1627 실제 시계 표 — 시드 1020 · 45날(날 0 뺌)

- 33 ms 넘는 게임 틱 230 · 100 ms 넘는 57 · 가장 긴 309.1 ms(날 41) · events 가 큰 조각인 100 ms 넘는 틱 45
- 게임 틱 시간 합 235872 ms(하루 5242 ms · 귀 포함 벽시계) · 판 전체 자식 CPU(user+sys) 460.4 초(하루 10.2 초 · 존 + 봇 + 귀 + 판 자)

## 100 ms 넘는 틱의 큰 조각

| 조각 | 틱 수 | 그 틱 최대 ms |
|---|---|---|
| events | 45 | 309.1 |
| wx | 7 | 158.5 |
| econ:caravan | 3 | 124.2 |
| (조각 밖) | 2 | 115.7 |

## 가장 긴 틱 25

| 날 | 틱 ms | 큰 조각 | 조각 ms | 조각 안 가장 큰 함수 |
|---|---|---|---|---|
| 41 | 309.1 | events | 298.2 | L.scanDay (events.js:735) 247.6 ms · 조각 events |
| 36 | 284.1 | events | 269.1 | L.scanDay (events.js:735) 218.1 ms · 조각 events |
| 38 | 283.7 | events | 271.5 | L.scanDay (events.js:735) 226.5 ms · 조각 events |
| 35 | 271.2 | events | 263.4 | L.scanDay (events.js:735) 216.4 ms · 조각 events |
| 39 | 263.8 | events | 250.6 | L.scanDay (events.js:735) 206.6 ms · 조각 events |
| 27 | 246.8 | events | 240.3 | L.scanDay (events.js:735) 193.8 ms · 조각 events |
| 24 | 241.9 | events | 231.2 | L.scanDay (events.js:735) 194.9 ms · 조각 events |
| 22 | 239.4 | events | 233.6 | L.scanDay (events.js:735) 191.9 ms · 조각 events |
| 19 | 237.3 | events | 235.6 | L.scanDay (events.js:735) 194.4 ms · 조각 events |
| 25 | 235 | events | 222.2 | L.scanDay (events.js:735) 193.5 ms · 조각 events |
| 17 | 233.1 | events | 220.6 | L.scanDay (events.js:735) 184.4 ms · 조각 events |
| 6 | 222.6 | events | 211.5 | L.scanDay (events.js:735) 179.8 ms · 조각 events |
| 33 | 220.9 | events | 212.4 | L.scanDay (events.js:735) 174.6 ms · 조각 events |
| 12 | 219.6 | events | 204.4 | L.scanDay (events.js:735) 168 ms · 조각 events |
| 21 | 217 | events | 209.7 | L.scanDay (events.js:735) 168 ms · 조각 events |
| 42 | 215.3 | events | 203.7 | L.scanDay (events.js:735) 167 ms · 조각 events |
| 14 | 213.1 | events | 208.6 | L.scanDay (events.js:735) 171 ms · 조각 events |
| 43 | 204.5 | events | 189.9 | L.scanDay (events.js:735) 162 ms · 조각 events |
| 32 | 203.4 | events | 194.1 | L.scanDay (events.js:735) 167 ms · 조각 events |
| 18 | 200.1 | events | 194.5 | L.scanDay (events.js:735) 168.5 ms · 조각 events |
| 13 | 199.9 | events | 199.1 | L.scanDay (events.js:735) 171.3 ms · 조각 events |
| 3 | 196 | events | 189.2 | L.scanDay (events.js:735) 163.6 ms · 조각 events |
| 40 | 194 | events | 181 | L.scanDay (events.js:735) 153.5 ms · 조각 events |
| 44 | 190 | events | 180.8 | L.scanDay (events.js:735) 152.9 ms · 조각 events |
| 34 | 188.8 | events | 185.8 | L.scanDay (events.js:735) 155.4 ms · 조각 events |
