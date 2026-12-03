# T1578 — 도적 `routePts` · `pairSync` 한 틱에 길을 몰아 파나 (계측 · 제품 무변)

판: 새 세계 · 시드 1020 · 200날 · 가상 시계(`T745_VCLOCK=1 VILLAGE_DAY_MS=60000`) · 도적 켬(기본 `ENABLE_BANDITS`≠0 · `T1551_PAIR_SLICE` 켬 기본) · 귀 `scripts/t1578-probe.js`(hrtime 로 게임 틱 한 일마다 직접 잼). **세 판을 한꺼번에 돌려 CPU 를 나눠 썼다(4코어) — ms 절대값은 병렬 영향 있음.**


## 시드 1020

- 게임 틱 5084개(귀가 센 날 4줄 · 마지막 날 3) · 33ms 넘음 20 · 100ms 넘음 4 · 가장 긴 게임 틱 6755.6ms
- `routePts` 부름 12801 · **전체 재조립(서명 바뀜/표본 null) 1회**(귀가 한 줄씩 남긴 것 0)
- 한 틱 가장 많이 판 길(A* 캐시 미스) **0** · 한 틱 routePts 가장 긴 **0 ms**
- 대조 `pairSync`: 부름 4 · 한 번 최대 0 ms · 한 번 최대 캐시 미스 0
- **틱 밖(프로세스를 띄운 직후 · 10날 마디 첫 부름) routePts 재조립** 1회: [day 0 · 97156.5ms · getRoute 1275 · 미스 1275 · first]

틱 안 재조립 줄(day · routePts ms · getRoute 수 · 미스 수 · 왜 · 부른 자리):

| day | ms | getRoute | 미스(A*) | 왜 | 늘어난 마을 | 사라진 마을 | 부른 자리 |
|---|---|---|---|---|---|---|---|

### 100 ms 넘는 일 전부

| seed | day | ms | 일 주인 | 원인(큰 몫 순) | 도적 몫 / 나머지 ms |
|---|---|---|---|---|---|
| 1020 | 0 | 1087.4 | zone.js:5144 | GC 15.1ms | 0 / 1087.4 |
| 1020 | 0 | 535.5 | zone.js:2567 | GC 5.1ms | 0 / 535.5 |
| 1020 | 0 | 6755.6 | 게임 틱 | 문 villages.deferLate 6646.7ms · 문 villages.t719ReachPre 20.2ms · GC 14.8ms · 문 villages.onGameTick 11.3ms | 0.1 / 6755.5 |
| 1020 | 1 | 129.1 | 게임 틱 | 문 villages.onGameTick 128.6ms · 마감 조각 life:쉼표 118.8ms · 마감 조각 econ:vil 7.5ms | 0 / 129.1 |
| 1020 | 1 | 1096.5 | 게임 틱 | 문 villages.onGameTick 1040.6ms · 마감 조각 caravan_sync 557.7ms · 마감 조각 events 339.8ms · 길 찾기(path-core 2605건) 163.2ms | 0 / 1096.5 |
| 1020 | 2 | 451 | 게임 틱 | 문 villages.onGameTick 377.5ms · 마감 조각 events 208.4ms · 마감 조각 caravan_sync 95.5ms · 문 villages.t1005Flush 72.5ms | 0 / 451 |

### 가장 긴 일 열 개

| seed | day | ms | 일 주인 | 원인(큰 몫 순) | 도적 몫 / 나머지 ms |
|---|---|---|---|---|---|
| 1020 | 0 | 6755.6 | 게임 틱 | 문 villages.deferLate 6646.7ms · 문 villages.t719ReachPre 20.2ms · GC 14.8ms · 문 villages.onGameTick 11.3ms | 0.1 / 6755.5 |
| 1020 | 1 | 1096.5 | 게임 틱 | 문 villages.onGameTick 1040.6ms · 마감 조각 caravan_sync 557.7ms · 마감 조각 events 339.8ms · 길 찾기(path-core 2605건) 163.2ms | 0 / 1096.5 |
| 1020 | 0 | 1087.4 | zone.js:5144 | GC 15.1ms | 0 / 1087.4 |
| 1020 | 0 | 535.5 | zone.js:2567 | GC 5.1ms | 0 / 535.5 |
| 1020 | 2 | 451 | 게임 틱 | 문 villages.onGameTick 377.5ms · 마감 조각 events 208.4ms · 마감 조각 caravan_sync 95.5ms · 문 villages.t1005Flush 72.5ms | 0 / 451 |
| 1020 | 1 | 129.1 | 게임 틱 | 문 villages.onGameTick 128.6ms · 마감 조각 life:쉼표 118.8ms · 마감 조각 econ:vil 7.5ms | 0 / 129.1 |
| 1020 | 1 | 76.5 | 게임 틱 | 문 villages.onGameTick 76ms · 마감 조각 life:쉼표 69.2ms · 마감 조각 econ:vil 4.5ms | 0 / 76.5 |
| 1020 | 1 | 75 | 게임 틱 | 문 villages.onGameTick 74.2ms · 마감 조각 life:쉼표 68.2ms · 마감 조각 econ:vil 3.2ms | 0 / 75 |
| 1020 | 1 | 68.1 | 게임 틱 | 문 villages.onGameTick 66.3ms · 마감 조각 life:쉼표 27ms · 마감 조각 econ:head 21.5ms · 마감 조각 econ:vil 9ms | 2.5 / 65.6 |
| 1020 | 2 | 67.1 | 게임 틱 | 문 villages.onGameTick 61.6ms · 마감 조각 life:쉼표 51.6ms · 마감 조각 econ:vil 6.7ms · 문 villages.t1005Flush 4.9ms | 0 / 67.1 |

## 읽는 법 · 한계
- "일 주인"이 `게임 틱`이면 존 게임 틱 setInterval 한 번(그 안에서 마을 하루 마감 조각 · 도적 하루도 돈다). 그 밖은 타이머를 건 자리(파일:줄).
- 도적 몫 = bandits.js 안 맨 바깥 부름의 합(함수 14개를 메모리 안 사본으로 감쌈 + 내보낸 문 전부). 안에서 부른 villages 일(getRoute A* 포함)도 도적 몫에 든다.
- "원인"의 `마감 조각` · `문`은 t1526-probe 와 같은 귀. GC 는 perf_hooks 가 늦게 주는 줄을 시각으로 겹쳐 셈(3ms 이상 것만). 서로 겹쳐 셀 수 있어 합이 총 ms 와 같지 않다.
- 판 병렬 3개 = CPU 공유. 새 세계 부팅(첫 날들)의 교역로 표본(`_bootSliceStep`)은 별개 조각 경로다.
