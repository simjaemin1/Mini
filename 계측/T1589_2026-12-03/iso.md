# 격리 25일 (시드 1020 · 탐침 T1589 끔 · t1393-probe 만) · 날 25 값
기본 설정 + 한 가지씩 추가. 기본 = T1195_HUNT_REAL,T1331_BEAST_BODY(SCALE 5000),T1393_HUNT_CHASE,T1316_BODY_CLOCK,T1316_SUBSTEP,T1326_HUNT_CLOCK,VILLAGE_NPC_CAP=Infinity

| 추가 | chase.hunt | body.died.hunt | t1195.seenN | meat | body.alive | pop | 벽시계 |
|---|---|---|---|---|---|---|---|
| (i) T1243_FARM_ON=1 | 1956 | 1956 | 1956 | 566.694 | 1046 | 1237 | 284초 |
| (ii) T1351_MINE_CLOCK=1 | 0 | 0 | 0 | 0 | 2981 | 1093 | 159초 |

결론: 잡음을 켜는 것은 T1243_FARM_ON 하나다. T1351_MINE_CLOCK 은 단독으로 효과 없음(ii 는 사냥 판 4곳 · 깨움 163).
(i)의 1956 은 합본(r200b) 날 25 값과 같다 -> MINE_CLOCK 은 25일 안에 영향 없음.
