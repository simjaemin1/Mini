# T1578 — 도적 `routePts` · `pairSync` 한 틱에 길을 몰아 파나 (계측 · 제품 무변)

판: 새 세계 · 시드 1020 · 7 · 42 · 200날 · 가상 시계(`T745_VCLOCK=1 VILLAGE_DAY_MS=60000`) · 도적 켬(기본 `ENABLE_BANDITS`≠0 · `T1551_PAIR_SLICE` 켬 기본) · 귀 `scripts/t1578-probe.js`(가상 시계가 `process.hrtime` · `performance.now` 를 V 에 묶어 늘 0 이라 실제 시계 `process.uptime()` 으로 일마다 직접 잼). **세 판을 한꺼번에 돌려 CPU 를 나눠 썼다(4코어) — ms 절대값은 병렬 영향 있음.**


## 시드 1020

- 게임 틱 359685개(귀가 센 날 201줄 · 마지막 날 200) · 33ms 넘음 2090 · 100ms 넘음 305 · 가장 긴 게임 틱 6539.9ms
- `routePts` 부름 12801 · **전체 재조립(서명 바뀜/표본 null) 1회**(귀가 한 줄씩 남긴 것 0)
- 한 틱 가장 많이 판 길(A* 캐시 미스) **0** · 한 틱 routePts 가장 긴 **0 ms**
- 대조 `pairSync`: 부름 201 · 한 번 최대 41 ms · 한 번 최대 캐시 미스 0
- **틱 밖(프로세스를 띄운 직후 · 10날 마디 첫 부름) routePts 재조립** 1회: [day 0 · 93123.4ms · getRoute 1275 · 미스 1275 · first]

틱 안 재조립 줄(day · routePts ms · getRoute 수 · 미스 수 · 왜 · 부른 자리):

| day | ms | getRoute | 미스(A*) | 왜 | 늘어난 마을 | 사라진 마을 | 부른 자리 |
|---|---|---|---|---|---|---|---|

### 100 ms 넘는 일 전부

| seed | day | ms | 일 주인 | 원인(큰 몫 순) | 도적 몫 / 나머지 ms |
|---|---|---|---|---|---|
| 1020 | 0 | 957.5 | zone.js:5144 | GC 9.9ms | 0 / 957.5 |
| 1020 | 0 | 467.8 | zone.js:2567 | (귀가 못 가른 몫) | 0 / 467.8 |
| 1020 | 0 | 6539.9 | 게임 틱 | 문 villages.deferLate 6406.3ms · GC 49ms · 문 villages.t719ReachPre 25.5ms · 문 villages.t750CastPre 11.7ms | 0.1 / 6539.8 |
| 1020 | 1 | 145.8 | 게임 틱 | 문 villages.onGameTick 145.2ms · 마감 조각 life:쉼표 133.3ms · 마감 조각 econ:vil 7.1ms · GC 5.7ms | 0 / 145.8 |
| 1020 | 1 | 1447.1 | 게임 틱 | 문 villages.onGameTick 1404ms · 마감 조각 caravan_sync 694ms · 마감 조각 events 548.7ms · 길 찾기(path-core 2605건) 201.6ms | 0 / 1447.1 |
| 1020 | 2 | 463.6 | 게임 틱 | 문 villages.onGameTick 395.1ms · 마감 조각 events 204.6ms · 마감 조각 caravan_sync 103.4ms · 문 villages.t1005Flush 67.6ms | 0 / 463.6 |
| 1020 | 3 | 1250.4 | 게임 틱 | 문 villages.onGameTick 1249.2ms · 마감 조각 caravan_sync 957.2ms · 길 찾기(path-core 5042건) 336.2ms · 마감 조각 events 221.5ms | 0 / 1250.4 |
| 1020 | 4 | 109.3 | 게임 틱 | 문 villages.onGameTick 101.9ms · 마감 조각 life:쉼표 90.7ms · 마감 조각 econ:vil 7ms · 문 villages.t1005Flush 6.1ms | 0 / 109.3 |
| 1020 | 4 | 1219.6 | 게임 틱 | 문 villages.onGameTick 1109.8ms · 마감 조각 caravan_sync 881.4ms · 길 찾기(path-core 4380건) 301.1ms · 마감 조각 events 162ms | 0 / 1219.6 |
| 1020 | 5 | 2221.1 | 게임 틱 | 문 villages.onGameTick 2220.3ms · 마감 조각 caravan_sync 1993.8ms · 길 찾기(path-core 9380건) 1317.8ms · 마감 조각 events 164.5ms | 0 / 2221.1 |
| 1020 | 6 | 1665.7 | 게임 틱 | 문 villages.onGameTick 1664.6ms · 마감 조각 caravan_sync 1424.3ms · 길 찾기(path-core 6583건) 776.2ms · 마감 조각 events 180ms | 0 / 1665.7 |
| 1020 | 7 | 1881.2 | 게임 틱 | 문 villages.onGameTick 1880.4ms · 마감 조각 caravan_sync 1595ms · 길 찾기(path-core 8155건) 1060.3ms · 마감 조각 events 220.2ms | 0 / 1881.2 |
| 1020 | 8 | 1300 | 게임 틱 | 문 villages.onGameTick 1299.2ms · 마감 조각 caravan_sync 1070.7ms · 길 찾기(path-core 5480건) 365.8ms · 마감 조각 events 168.9ms | 0 / 1300 |
| 1020 | 9 | 1792.3 | 게임 틱 | 문 villages.onGameTick 1791.5ms · 마감 조각 caravan_sync 1489.5ms · 길 찾기(path-core 7068건) 521.5ms · 마감 조각 events 246.2ms | 0 / 1792.3 |
| 1020 | 10 | 1590.3 | 게임 틱 | 문 villages.onGameTick 1589.7ms · 마감 조각 caravan_sync 1377.1ms · 길 찾기(path-core 7977건) 641.2ms · 마감 조각 events 137.2ms | 0 / 1590.3 |
| 1020 | 11 | 1201.3 | 게임 틱 | 문 villages.onGameTick 1200.6ms · 마감 조각 caravan_sync 942.9ms · 길 찾기(path-core 6276건) 395ms · 마감 조각 events 177.6ms | 0 / 1201.3 |
| 1020 | 12 | 1298.3 | 게임 틱 | 문 villages.onGameTick 1297.7ms · 마감 조각 caravan_sync 1029ms · 길 찾기(path-core 7014건) 420.6ms · 마감 조각 events 189.9ms | 0 / 1298.3 |
| 1020 | 13 | 1832.9 | 게임 틱 | 문 villages.onGameTick 1830.2ms · 마감 조각 caravan_sync 1566.5ms · 길 찾기(path-core 9527건) 704.9ms · 마감 조각 events 204.3ms | 0 / 1832.9 |
| 1020 | 13 | 114.6 | 게임 틱 | 문 villages.deferLate 113.7ms · 길 찾기(path-core 4130건) 111.3ms | 0 / 114.6 |
| 1020 | 13 | 114.6 | 게임 틱 | 문 villages.deferLate 111.5ms · 길 찾기(path-core 2241건) 110.3ms | 0 / 114.6 |
| 1020 | 14 | 1726.9 | 게임 틱 | 문 villages.onGameTick 1726.1ms · 마감 조각 caravan_sync 1383.5ms · 길 찾기(path-core 8663건) 581.2ms · 마감 조각 events 247.6ms | 0 / 1726.9 |
| 1020 | 15 | 1678.7 | 게임 틱 | 문 villages.onGameTick 1677.6ms · 마감 조각 caravan_sync 1344.1ms · 길 찾기(path-core 7868건) 535.2ms · 마감 조각 events 234.9ms | 0 / 1678.7 |
| 1020 | 15 | 104.3 | 게임 틱 | 문 villages.deferLate 103.4ms · 길 찾기(path-core 5159건) 101.6ms | 0 / 104.3 |
| 1020 | 15 | 104 | 게임 틱 | 문 villages.deferLate 103.2ms · 길 찾기(path-core 4993건) 101.5ms | 0 / 104 |
| 1020 | 16 | 1933.4 | 게임 틱 | 문 villages.onGameTick 1932.1ms · 마감 조각 caravan_sync 1642.5ms · 길 찾기(path-core 8897건) 679.8ms · 마감 조각 events 198.8ms | 0 / 1933.4 |
| 1020 | 17 | 1516.5 | 게임 틱 | 문 villages.onGameTick 1515.4ms · 마감 조각 caravan_sync 1033.3ms · 길 찾기(path-core 6076건) 427.6ms · 마감 조각 events 341.8ms | 0 / 1516.5 |
| 1020 | 18 | 1684.4 | 게임 틱 | 문 villages.onGameTick 1683.2ms · 마감 조각 caravan_sync 1214.3ms · 길 찾기(path-core 7327건) 537.4ms · 마감 조각 events 173.8ms | 0 / 1684.4 |
| 1020 | 19 | 1993.6 | 게임 틱 | 문 villages.onGameTick 1992.8ms · 마감 조각 caravan_sync 1214.1ms · 길 찾기(path-core 6927건) 557.2ms · 마감 조각 events 385ms | 0 / 1993.6 |
| 1020 | 20 | 2290.6 | 게임 틱 | 문 villages.onGameTick 2289.9ms · 마감 조각 caravan_sync 1567.9ms · 길 찾기(path-core 9995건) 717ms · 마감 조각 terr 347.7ms | 0 / 2290.6 |
| 1020 | 21 | 1957.9 | 게임 틱 | 문 villages.onGameTick 1957.2ms · 마감 조각 caravan_sync 1127.4ms · 길 찾기(path-core 7105건) 455.3ms · 마감 조각 terr 414ms | 0 / 1957.9 |
| 1020 | 22 | 1884.5 | 게임 틱 | 문 villages.onGameTick 1883.7ms · 마감 조각 caravan_sync 1094ms · 길 찾기(path-core 6616건) 514ms · 마감 조각 terr 400.7ms | 0 / 1884.5 |
| 1020 | 23 | 101.7 | 게임 틱 | 문 villages.onGameTick 101.2ms · 마감 조각 life:쉼표 76.7ms · 마감 조각 econ:vil 18.2ms · GC 6.1ms | 0 / 101.7 |
| 1020 | 23 | 1822.9 | 게임 틱 | 문 villages.onGameTick 1821.9ms · 마감 조각 caravan_sync 855.3ms · 마감 조각 terr 490.4ms · 길 찾기(path-core 5694건) 392.1ms | 0 / 1822.9 |
| 1020 | 24 | 2034.2 | 게임 틱 | 문 villages.onGameTick 2009.1ms · 마감 조각 caravan_sync 1088.1ms · 마감 조각 terr 548.9ms · 길 찾기(path-core 7378건) 526ms | 0 / 2034.2 |
| 1020 | 25 | 103.3 | 게임 틱 | 문 villages.onGameTick 100.3ms · 마감 조각 roads 44.4ms · 마감 조각 econ:head 39.8ms · 마감 조각 life:쉼표 6.2ms | 5.3 / 98.1 |
| 1020 | 25 | 1950.2 | 게임 틱 | 문 villages.onGameTick 1938.1ms · 마감 조각 caravan_sync 1086ms · 길 찾기(path-core 6320건) 525.5ms · 마감 조각 terr 447.6ms | 0 / 1950.2 |
| 1020 | 26 | 1830.2 | 게임 틱 | 문 villages.onGameTick 1829.4ms · 마감 조각 caravan_sync 1079ms · 길 찾기(path-core 7568건) 604.2ms · 마감 조각 terr 378.5ms | 0 / 1830.2 |
| 1020 | 27 | 1790.9 | 게임 틱 | 문 villages.onGameTick 1774.6ms · 마감 조각 caravan_sync 1004.6ms · 길 찾기(path-core 6673건) 476.6ms · 마감 조각 terr 283.4ms | 0 / 1790.9 |
| 1020 | 28 | 1640.7 | 게임 틱 | 문 villages.onGameTick 1631.4ms · 마감 조각 caravan_sync 1131.4ms · 길 찾기(path-core 7579건) 589.5ms · 마감 조각 events 202.1ms | 0 / 1640.7 |
| 1020 | 28 | 105.7 | 게임 틱 | 문 villages.deferLate 104.9ms · 길 찾기(path-core 4886건) 102.9ms | 0 / 105.7 |
| 1020 | 28 | 104.3 | 게임 틱 | 문 villages.deferLate 102.8ms · 길 찾기(path-core 2398건) 101.6ms | 0 / 104.3 |
| 1020 | 29 | 1538.8 | 게임 틱 | 문 villages.onGameTick 1535.7ms · 마감 조각 caravan_sync 961ms · 길 찾기(path-core 6290건) 474.7ms · 마감 조각 events 205.4ms | 0 / 1538.8 |
| 1020 | 30 | 2007.4 | 게임 틱 | 문 villages.onGameTick 2002.2ms · 마감 조각 caravan_sync 1355.6ms · 길 찾기(path-core 9218건) 704.1ms · 마감 조각 terr 249.8ms | 0 / 2007.4 |
| 1020 | 30 | 212.5 | 게임 틱 | 문 villages.deferLate 211.6ms · 길 찾기(path-core 7522건) 202.9ms | 0 / 212.5 |
| 1020 | 30 | 129.5 | 게임 틱 | 문 villages.deferLate 128.7ms · 길 찾기(path-core 4236건) 122.6ms | 0 / 129.5 |
| 1020 | 30 | 104.6 | 게임 틱 | 문 villages.deferLate 103.8ms · 길 찾기(path-core 4928건) 101.8ms | 0 / 104.6 |
| 1020 | 31 | 2111.8 | 게임 틱 | 문 villages.onGameTick 2109.4ms · 마감 조각 caravan_sync 1419.7ms · 길 찾기(path-core 8606건) 682.4ms · 마감 조각 events 353.5ms | 0 / 2111.8 |
| 1020 | 32 | 2229.7 | 게임 틱 | 문 villages.onGameTick 2223.5ms · 마감 조각 caravan_sync 1509.1ms · 길 찾기(path-core 6983건) 800.7ms · 마감 조각 terr 262.5ms | 0 / 2229.7 |
| 1020 | 33 | 1809.1 | 게임 틱 | 문 villages.onGameTick 1799.9ms · 마감 조각 caravan_sync 1012.1ms · 길 찾기(path-core 5703건) 515.7ms · 마감 조각 terr 400.1ms | 0 / 1809.1 |
| 1020 | 33 | 111.7 | 게임 틱 | 문 villages.onGameTick 108.6ms | 0 / 111.7 |
| 1020 | 34 | 2664.9 | 게임 틱 | 문 villages.onGameTick 2663.6ms · 마감 조각 events 1333ms · 마감 조각 caravan_sync 894.2ms · 길 찾기(path-core 6566건) 440.2ms | 0 / 2664.9 |
| 1020 | 35 | 1813.9 | 게임 틱 | 문 villages.onGameTick 1808.5ms · 마감 조각 caravan_sync 1076.2ms · 길 찾기(path-core 6780건) 572.5ms · 마감 조각 terr 304ms | 0 / 1813.9 |
| 1020 | 36 | 108.8 | 게임 틱 | 문 villages.onGameTick 101.4ms · 마감 조각 life:쉼표 90.9ms · 마감 조각 econ:vil 7.8ms · GC 6.5ms | 0 / 108.8 |
| 1020 | 36 | 1844.4 | 게임 틱 | 문 villages.onGameTick 1833.9ms · 마감 조각 caravan_sync 1008.6ms · 길 찾기(path-core 5696건) 560.8ms · 마감 조각 events 299.6ms | 0 / 1844.4 |
| 1020 | 37 | 1701.3 | 게임 틱 | 문 villages.onGameTick 1695.9ms · 마감 조각 caravan_sync 1117.2ms · 길 찾기(path-core 7326건) 564.1ms · 마감 조각 events 210.3ms | 0 / 1701.3 |
| 1020 | 38 | 1559.8 | 게임 틱 | 문 villages.onGameTick 1552.3ms · 마감 조각 caravan_sync 957.7ms · 길 찾기(path-core 6806건) 533.6ms · 마감 조각 events 216.7ms | 0 / 1559.8 |
| 1020 | 39 | 1346 | 게임 틱 | 문 villages.onGameTick 1337.1ms · 마감 조각 caravan_sync 770.3ms · 길 찾기(path-core 4935건) 365.9ms · 마감 조각 terr 233.1ms | 0 / 1346 |
| 1020 | 40 | 1464 | 게임 틱 | 문 villages.onGameTick 1457.4ms · 마감 조각 caravan_sync 757.8ms · 길 찾기(path-core 4796건) 368.6ms · 마감 조각 events 318.9ms | 0 / 1464 |
| 1020 | 41 | 2346.6 | 게임 틱 | 문 villages.onGameTick 2340.9ms · 마감 조각 caravan_sync 1697.6ms · 길 찾기(path-core 8966건) 1166.7ms · 마감 조각 terr 236.2ms | 0 / 2346.6 |
| 1020 | 41 | 108.4 | 게임 틱 | 문 villages.deferLate 107.6ms · 길 찾기(path-core 5197건) 105.6ms | 0 / 108.4 |
| 1020 | 42 | 1655.3 | 게임 틱 | 문 villages.onGameTick 1646.4ms · 마감 조각 caravan_sync 1043.4ms · 길 찾기(path-core 5661건) 500.9ms · 마감 조각 terr 238.6ms | 0 / 1655.3 |
| 1020 | 43 | 1662.7 | 게임 틱 | 문 villages.onGameTick 1659.7ms · 마감 조각 caravan_sync 969.2ms · 길 찾기(path-core 5370건) 456.2ms · 마감 조각 events 326.3ms | 0 / 1662.7 |
| 1020 | 44 | 1204 | 게임 틱 | 문 villages.onGameTick 1194.2ms · 마감 조각 caravan_sync 592.3ms · 길 찾기(path-core 4987건) 334.3ms · 마감 조각 terr 249.6ms | 0 / 1204 |
| 1020 | 45 | 1715.6 | 게임 틱 | 문 villages.onGameTick 1710.9ms · 마감 조각 caravan_sync 1002.7ms · 길 찾기(path-core 4803건) 483ms · 마감 조각 terr 251.6ms | 0 / 1715.6 |
| 1020 | 46 | 1760.3 | 게임 틱 | 문 villages.onGameTick 1755.7ms · 마감 조각 caravan_sync 1086.1ms · 길 찾기(path-core 5881건) 443.2ms · 마감 조각 terr 259.1ms | 0 / 1760.3 |
| 1020 | 47 | 1344.9 | 게임 틱 | 문 villages.onGameTick 1337.5ms · 마감 조각 caravan_sync 694.8ms · 길 찾기(path-core 4149건) 288.4ms · 마감 조각 terr 251.4ms | 0 / 1344.9 |
| 1020 | 48 | 1391.5 | 게임 틱 | 문 villages.onGameTick 1388.2ms · 마감 조각 caravan_sync 813.7ms · 길 찾기(path-core 4539건) 451.1ms · 마감 조각 terr 220.5ms | 0 / 1391.5 |
| 1020 | 49 | 105.6 | 게임 틱 | 문 villages.onGameTick 104.7ms · 마감 조각 roads 62.1ms · 마감 조각 econ:head 25.8ms · 마감 조각 bandit 6ms | 6 / 99.6 |
| 1020 | 49 | 1339.4 | 게임 틱 | 문 villages.onGameTick 1332.7ms · 마감 조각 caravan_sync 686.7ms · 마감 조각 events 299ms · 길 찾기(path-core 3082건) 278.5ms | 0 / 1339.4 |
| 1020 | 50 | 1697.8 | 게임 틱 | 문 villages.onGameTick 1692.7ms · 마감 조각 caravan_sync 940.5ms · 길 찾기(path-core 4783건) 420.6ms · 마감 조각 terr 295ms | 0 / 1697.8 |
| 1020 | 50 | 143.4 | 게임 틱 | 문 villages.onGameTick 141.2ms · GC 3.8ms | 0 / 143.4 |
| 1020 | 51 | 2227.9 | 게임 틱 | 문 villages.onGameTick 2218.2ms · 마감 조각 caravan_sync 1343.6ms · 길 찾기(path-core 6128건) 728.8ms · 마감 조각 events 550.9ms | 0 / 2227.9 |
| 1020 | 51 | 155.4 | 게임 틱 | 문 villages.deferLate 153.4ms · 길 찾기(path-core 4433건) 150.6ms | 0 / 155.4 |
| 1020 | 52 | 1834.1 | 게임 틱 | 문 villages.onGameTick 1787.6ms · 마감 조각 caravan_sync 846.7ms · 마감 조각 events 443.3ms · 길 찾기(path-core 4981건) 356.6ms | 0 / 1834 |
| 1020 | 52 | 183.3 | 게임 틱 | 문 villages.deferLate 182.1ms · 길 찾기(path-core 7037건) 177.8ms | 0 / 183.3 |
| 1020 | 53 | 1127.4 | 게임 틱 | 문 villages.onGameTick 1123.8ms · 마감 조각 caravan_sync 538.5ms · 길 찾기(path-core 3343건) 301.2ms · 마감 조각 events 217ms | 0 / 1127.4 |
| 1020 | 54 | 105.2 | 게임 틱 | 문 villages.onGameTick 100.1ms · 마감 조각 roads 47.5ms · 마감 조각 econ:head 21.1ms · 마감 조각 bandit 15.8ms | 15.8 / 89.4 |
| 1020 | 54 | 1701.4 | 게임 틱 | 문 villages.onGameTick 1688.1ms · 마감 조각 caravan_sync 948.1ms · 길 찾기(path-core 4270건) 549.2ms · 마감 조각 events 363.4ms | 0 / 1701.4 |
| 1020 | 55 | 1514 | 게임 틱 | 문 villages.onGameTick 1491ms · 마감 조각 caravan_sync 765.8ms · 길 찾기(path-core 4568건) 400.5ms · 마감 조각 terr 299.6ms | 0 / 1514 |
| 1020 | 55 | 108.9 | 게임 틱 | 문 villages.onGameTick 104.5ms · GC 8.5ms · 문 roads.onGameTick 3.7ms | 0 / 108.9 |
| 1020 | 55 | 126.8 | 게임 틱 | 문 villages.deferLate 125.9ms · 길 찾기(path-core 6184건) 121.9ms | 0 / 126.8 |
| 1020 | 56 | 1396.4 | 게임 틱 | 문 villages.onGameTick 1382.8ms · 마감 조각 caravan_sync 658.9ms · 마감 조각 terr 262.8ms · 마감 조각 events 228.8ms | 0 / 1396.4 |
| 1020 | 57 | 103.7 | 게임 틱 | 문 villages.onGameTick 102.4ms · 마감 조각 roads 40.8ms · 마감 조각 econ:head 29.4ms · 마감 조각 bandit 19.4ms | 19.4 / 84.3 |
| 1020 | 57 | 1777 | 게임 틱 | 문 villages.onGameTick 1767.1ms · 마감 조각 caravan_sync 993.4ms · 길 찾기(path-core 5848건) 570.9ms · 마감 조각 events 346.2ms | 0 / 1776.9 |
| 1020 | 58 | 109.3 | 게임 틱 | 문 villages.onGameTick 108.3ms · 마감 조각 econ:head 60.9ms · 마감 조각 roads 18.1ms · 마감 조각 bandit 17.3ms | 17.3 / 92 |
| 1020 | 58 | 1373.5 | 게임 틱 | 문 villages.onGameTick 1370ms · 마감 조각 caravan_sync 638.8ms · 길 찾기(path-core 3200건) 303.1ms · 마감 조각 terr 267.8ms | 0 / 1373.5 |
| 1020 | 59 | 1618.8 | 게임 틱 | 문 villages.onGameTick 1617.7ms · 마감 조각 caravan_sync 832.1ms · 길 찾기(path-core 4040건) 461.8ms · 마감 조각 terr 363.9ms | 0 / 1618.8 |
| 1020 | 60 | 1653.1 | 게임 틱 | 문 villages.onGameTick 1647ms · 마감 조각 caravan_sync 1036.9ms · 길 찾기(path-core 5626건) 597.9ms · 마감 조각 terr 216.8ms | 0 / 1653.1 |
| 1020 | 61 | 1473.5 | 게임 틱 | 문 villages.onGameTick 1470.1ms · 마감 조각 caravan_sync 783.1ms · 길 찾기(path-core 4627건) 330.5ms · 마감 조각 terr 278ms | 0 / 1473.5 |
| 1020 | 62 | 1825.6 | 게임 틱 | 문 villages.onGameTick 1812.5ms · 마감 조각 caravan_sync 1102.2ms · 길 찾기(path-core 5344건) 570.2ms · 마감 조각 events 335.1ms | 0 / 1825.6 |
| 1020 | 63 | 1263 | 게임 틱 | 문 villages.onGameTick 1252.1ms · 마감 조각 caravan_sync 547ms · 마감 조각 terr 275.6ms · 길 찾기(path-core 1777건) 260.6ms | 0 / 1263 |
| 1020 | 64 | 1165.3 | 게임 틱 | 문 villages.onGameTick 1163.7ms · 마감 조각 caravan_sync 526.8ms · 길 찾기(path-core 3168건) 261.8ms · 마감 조각 events 247.6ms | 0 / 1165.3 |
| 1020 | 65 | 1282.3 | 게임 틱 | 문 villages.onGameTick 1278.5ms · 마감 조각 caravan_sync 599.8ms · 길 찾기(path-core 3332건) 309.1ms · 마감 조각 events 253.2ms | 0 / 1282.3 |
| 1020 | 66 | 1954.5 | 게임 틱 | 문 villages.onGameTick 1950.6ms · 마감 조각 caravan_sync 1254ms · 길 찾기(path-core 5345건) 635.1ms · 마감 조각 terr 239.8ms | 0 / 1954.5 |
| 1020 | 67 | 100.7 | 게임 틱 | 문 villages.onGameTick 95.9ms · 마감 조각 econ:head 41.8ms · 마감 조각 roads 32.6ms · 마감 조각 bandit 12.6ms | 12.6 / 88.1 |
| 1020 | 67 | 1418.5 | 게임 틱 | 문 villages.onGameTick 1405.4ms · 마감 조각 caravan_sync 739.2ms · 길 찾기(path-core 3599건) 427.6ms · 마감 조각 events 269.4ms | 0 / 1418.5 |
| 1020 | 67 | 2858.6 | 게임 틱 | 문 roads.onGameTick 2857.9ms | 0 / 2858.6 |
| 1020 | 68 | 1622.9 | 게임 틱 | 문 villages.onGameTick 1607.2ms · 마감 조각 caravan_sync 855.7ms · 길 찾기(path-core 3241건) 365.8ms · 마감 조각 terr 312.6ms | 0 / 1622.9 |
| 1020 | 68 | 115.1 | 게임 틱 | 문 villages.deferLate 114.1ms · 길 찾기(path-core 2700건) 111.8ms | 0 / 115.1 |
| 1020 | 69 | 1214.1 | 게임 틱 | 문 villages.onGameTick 1213.3ms · 마감 조각 caravan_sync 637ms · 길 찾기(path-core 3509건) 332.6ms · 마감 조각 terr 228.7ms | 0 / 1214.1 |
| 1020 | 70 | 1191.6 | 게임 틱 | 문 villages.onGameTick 1185.2ms · 마감 조각 caravan_sync 554.6ms · 길 찾기(path-core 3316건) 284.5ms · 마감 조각 terr 274.1ms | 0 / 1191.6 |
| 1020 | 71 | 1543.2 | 게임 틱 | 문 villages.onGameTick 1536.6ms · 마감 조각 caravan_sync 794ms · 길 찾기(path-core 3654건) 436.2ms · 마감 조각 events 375.6ms | 0 / 1543.2 |
| 1020 | 71 | 116.6 | 게임 틱 | 문 villages.deferLate 115.6ms · 길 찾기(path-core 3029건) 113.1ms | 0 / 116.6 |
| 1020 | 72 | 1599.6 | 게임 틱 | 문 villages.onGameTick 1598.8ms · 마감 조각 caravan_sync 873.7ms · 길 찾기(path-core 5075건) 402.4ms · 마감 조각 terr 327ms | 0 / 1599.6 |
| 1020 | 73 | 1813.7 | 게임 틱 | 문 villages.onGameTick 1805.6ms · 마감 조각 caravan_sync 895.5ms · 길 찾기(path-core 3724건) 447.4ms · 마감 조각 terr 358.1ms | 0 / 1813.7 |
| 1020 | 74 | 1163.4 | 게임 틱 | 문 villages.onGameTick 1162.6ms · 마감 조각 caravan_sync 606.1ms · 길 찾기(path-core 3205건) 323.4ms · 마감 조각 events 242ms | 0 / 1163.4 |
| 1020 | 75 | 105.1 | 게임 틱 | 문 villages.onGameTick 103.6ms · 마감 조각 roads 43.8ms · 마감 조각 bandit 27ms · 도적 X.dayTick 27ms | 27 / 78.1 |
| 1020 | 75 | 886.1 | 게임 틱 | 문 villages.onGameTick 861.4ms · 마감 조각 caravan_sync 281.4ms · 마감 조각 events 238ms · 마감 조각 terr 213.4ms | 0 / 886.1 |
| 1020 | 76 | 1627.7 | 게임 틱 | 문 villages.onGameTick 1623.4ms · 마감 조각 caravan_sync 953.3ms · 길 찾기(path-core 3432건) 554.5ms · 마감 조각 events 262.9ms | 0 / 1627.7 |
| 1020 | 77 | 1301.8 | 게임 틱 | 문 villages.onGameTick 1297.1ms · 마감 조각 caravan_sync 765.9ms · 길 찾기(path-core 4574건) 438ms · 마감 조각 events 220.2ms | 0 / 1301.7 |
| 1020 | 78 | 1271.9 | 게임 틱 | 문 villages.onGameTick 1260.8ms · 마감 조각 caravan_sync 604.9ms · 마감 조각 terr 300.4ms · 길 찾기(path-core 3786건) 294.6ms | 0 / 1271.9 |
| 1020 | 79 | 1352.1 | 게임 틱 | 문 villages.onGameTick 1351.4ms · 마감 조각 caravan_sync 807.4ms · 길 찾기(path-core 3547건) 486ms · 마감 조각 events 240ms | 0 / 1352.1 |
| 1020 | 80 | 959.4 | 게임 틱 | 문 villages.onGameTick 955ms · 마감 조각 terr 311.4ms · 마감 조각 events 246.6ms · 마감 조각 caravan_sync 181.3ms | 0 / 959.4 |
| 1020 | 81 | 1283.9 | 게임 틱 | 문 villages.onGameTick 1283.2ms · 마감 조각 caravan_sync 664.3ms · 길 찾기(path-core 4277건) 320.9ms · 마감 조각 events 228ms | 0 / 1283.9 |
| 1020 | 82 | 1661.5 | 게임 틱 | 문 villages.onGameTick 1644.5ms · 마감 조각 caravan_sync 1107.9ms · 길 찾기(path-core 5106건) 634.1ms · 마감 조각 events 238.9ms | 0 / 1661.5 |
| 1020 | 82 | 100.5 | 게임 틱 | 문 villages.deferLate 99.3ms · 길 찾기(path-core 2540건) 97.7ms | 0 / 100.5 |
| 1020 | 82 | 102.2 | 게임 틱 | 문 villages.deferLate 101ms · 길 찾기(path-core 2680건) 97.7ms | 0 / 102.2 |
| 1020 | 83 | 1778.1 | 게임 틱 | 문 villages.onGameTick 1769.7ms · 마감 조각 caravan_sync 1209.9ms · 길 찾기(path-core 5631건) 647.7ms · 마감 조각 events 232.5ms | 0 / 1778.1 |
| 1020 | 84 | 1634.1 | 게임 틱 | 문 villages.onGameTick 1633.3ms · 마감 조각 caravan_sync 943ms · 길 찾기(path-core 4568건) 534.4ms · 마감 조각 events 236.4ms | 0 / 1634.1 |
| 1020 | 85 | 1178.2 | 게임 틱 | 문 villages.onGameTick 1172.1ms · 마감 조각 caravan_sync 646.4ms · 길 찾기(path-core 4064건) 280.9ms · 마감 조각 events 247.8ms | 0 / 1178.1 |
| 1020 | 86 | 1407 | 게임 틱 | 문 villages.onGameTick 1396.7ms · 마감 조각 caravan_sync 766.8ms · 길 찾기(path-core 3861건) 363.2ms · 마감 조각 terr 243.8ms | 0 / 1406.9 |
| 1020 | 87 | 1612.3 | 게임 틱 | 문 villages.onGameTick 1611ms · 마감 조각 caravan_sync 1053.8ms · 길 찾기(path-core 4930건) 560.3ms · 마감 조각 events 259.6ms | 0 / 1612.3 |
| 1020 | 88 | 1410.8 | 게임 틱 | 문 villages.onGameTick 1406.9ms · 마감 조각 caravan_sync 727.1ms · 길 찾기(path-core 3314건) 355.4ms · 마감 조각 events 251.3ms | 0 / 1410.8 |
| 1020 | 89 | 1407.1 | 게임 틱 | 문 villages.onGameTick 1398.1ms · 마감 조각 caravan_sync 865.3ms · 길 찾기(path-core 4663건) 489.2ms · 마감 조각 events 233.2ms | 0 / 1407.1 |
| 1020 | 89 | 121 | 게임 틱 | 문 villages.onGameTick 120.2ms · GC 3ms | 0 / 121 |
| 1020 | 90 | 765.5 | 게임 틱 | 문 villages.onGameTick 741.1ms · 마감 조각 events 209.6ms · 마감 조각 caravan_sync 181.1ms · 마감 조각 terr 162.2ms | 0 / 765.5 |
| 1020 | 91 | 1097.1 | 게임 틱 | 문 villages.onGameTick 1096.3ms · 마감 조각 caravan_sync 408.3ms · 마감 조각 events 368.5ms · 길 찾기(path-core 2005건) 265.3ms | 0 / 1097.1 |
| 1020 | 91 | 1231.4 | 게임 틱 | 문 roads.onGameTick 1230.9ms | 0 / 1231.4 |
| 1020 | 92 | 1203.9 | 게임 틱 | 문 villages.onGameTick 1197.6ms · 마감 조각 caravan_sync 537.7ms · 마감 조각 events 257.1ms · 길 찾기(path-core 1880건) 246.4ms | 0 / 1203.9 |
| 1020 | 92 | 174.9 | 게임 틱 | 문 villages.deferLate 173.6ms · 길 찾기(path-core 8200건) 170.7ms | 0 / 174.9 |
| 1020 | 93 | 1481.7 | 게임 틱 | 문 villages.onGameTick 1470.2ms · 마감 조각 caravan_sync 849ms · 길 찾기(path-core 5183건) 455.2ms · 마감 조각 events 280.2ms | 0 / 1481.7 |
| 1020 | 93 | 273.2 | 게임 틱 | 문 villages.deferLate 265.3ms · 길 찾기(path-core 6661건) 261ms · 문 villages.onGameTick 7.2ms | 0 / 273.2 |
| 1020 | 93 | 121.7 | 게임 틱 | 문 villages.deferLate 118.8ms · 길 찾기(path-core 2571건) 96.5ms | 0 / 121.7 |
| 1020 | 93 | 103.9 | 게임 틱 | 문 villages.deferLate 103.1ms · 길 찾기(path-core 1469건) 100.9ms | 0 / 103.9 |
| 1020 | 94 | 1417.5 | 게임 틱 | 문 villages.onGameTick 1410.1ms · 마감 조각 caravan_sync 863.7ms · 길 찾기(path-core 3412건) 430.5ms · 마감 조각 events 222.4ms | 0 / 1417.5 |
| 1020 | 95 | 1157.4 | 게임 틱 | 문 villages.onGameTick 1154.1ms · 마감 조각 caravan_sync 572.8ms · 마감 조각 events 293.4ms · 길 찾기(path-core 4518건) 277.3ms | 0 / 1157.4 |
| 1020 | 95 | 107.1 | 게임 틱 | 문 villages.onGameTick 105.8ms | 0 / 107.1 |
| 1020 | 95 | 104 | 게임 틱 | 문 villages.deferLate 103ms · 길 찾기(path-core 2647건) 100.7ms | 0 / 104 |
| 1020 | 96 | 1079.7 | 게임 틱 | 문 villages.onGameTick 1078.8ms · 마감 조각 caravan_sync 556.1ms · 길 찾기(path-core 2494건) 264.6ms · 마감 조각 events 227.2ms | 0 / 1079.7 |
| 1020 | 96 | 118.4 | 게임 틱 | 문 villages.onGameTick 117.8ms · GC 24.8ms | 0 / 118.4 |
| 1020 | 97 | 1503 | 게임 틱 | 문 villages.onGameTick 1472.5ms · 마감 조각 caravan_sync 786.4ms · 길 찾기(path-core 2875건) 376.6ms · 마감 조각 events 363ms | 0 / 1503 |
| 1020 | 97 | 159.4 | 게임 틱 | 문 villages.onGameTick 156.2ms · GC 6.9ms | 0 / 159.4 |
| 1020 | 98 | 1609 | 게임 틱 | 문 villages.onGameTick 1596.7ms · 마감 조각 caravan_sync 626.7ms · 마감 조각 terr 375.3ms · 길 찾기(path-core 2125건) 273.4ms | 0 / 1609 |
| 1020 | 99 | 1227.1 | 게임 틱 | 문 villages.onGameTick 1218.2ms · 마감 조각 caravan_sync 605.8ms · 길 찾기(path-core 3925건) 351.3ms · 마감 조각 events 236.9ms | 0 / 1227.1 |
| 1020 | 100 | 1423.8 | 게임 틱 | 문 villages.onGameTick 1417.9ms · 마감 조각 caravan_sync 695.1ms · 마감 조각 events 378ms · 길 찾기(path-core 2821건) 318.2ms | 0 / 1423.8 |
| 1020 | 101 | 1652 | 게임 틱 | 문 villages.onGameTick 1629.4ms · 마감 조각 caravan_sync 687.1ms · 마감 조각 events 416.6ms · 마감 조각 terr 297.2ms | 0 / 1652 |
| 1020 | 102 | 1417.5 | 게임 틱 | 문 villages.onGameTick 1405.7ms · 마감 조각 caravan_sync 751.1ms · 길 찾기(path-core 3702건) 318.7ms · 마감 조각 events 316ms | 0 / 1417.5 |
| 1020 | 103 | 1085.7 | 게임 틱 | 문 villages.onGameTick 1081.8ms · 마감 조각 caravan_sync 439.9ms · 길 찾기(path-core 2844건) 286.9ms · 마감 조각 terr 240.2ms | 0 / 1085.7 |
| 1020 | 104 | 1664.5 | 게임 틱 | 문 villages.onGameTick 1661.6ms · 마감 조각 caravan_sync 952.1ms · 길 찾기(path-core 4402건) 507.9ms · 마감 조각 events 281.3ms | 0 / 1664.5 |
| 1020 | 105 | 1232.5 | 게임 틱 | 문 villages.onGameTick 1228.4ms · 마감 조각 caravan_sync 633ms · 길 찾기(path-core 3064건) 304.7ms · 마감 조각 events 238.8ms | 0 / 1232.5 |
| 1020 | 106 | 1439.4 | 게임 틱 | 문 villages.onGameTick 1421.1ms · 마감 조각 caravan_sync 796.5ms · 길 찾기(path-core 3395건) 384.6ms · 마감 조각 events 246.9ms | 0 / 1439.3 |
| 1020 | 107 | 108.2 | 게임 틱 | 문 villages.onGameTick 106.5ms · 마감 조각 roads 52ms · 마감 조각 econ:head 32.1ms · 마감 조각 bandit 13.3ms | 13.3 / 94.8 |
| 1020 | 107 | 1059.4 | 게임 틱 | 문 villages.onGameTick 1055.5ms · 마감 조각 caravan_sync 435.9ms · 마감 조각 events 253.3ms · 마감 조각 terr 179ms | 0 / 1059.4 |
| 1020 | 108 | 1697.4 | 게임 틱 | 문 villages.onGameTick 1693.9ms · 마감 조각 caravan_sync 978.7ms · 길 찾기(path-core 3825건) 529.5ms · 마감 조각 events 301.1ms | 0 / 1697.4 |
| 1020 | 109 | 1266.9 | 게임 틱 | 문 villages.onGameTick 1257.2ms · 마감 조각 caravan_sync 546.7ms · 마감 조각 terr 265.3ms · 마감 조각 events 231.3ms | 0 / 1266.9 |
| 1020 | 109 | 1125.1 | 게임 틱 | 문 villages.onGameTick 1124ms | 0 / 1125 |
| 1020 | 110 | 2036.7 | 게임 틱 | 문 villages.onGameTick 2029.8ms · 마감 조각 caravan_sync 1385.9ms · 길 찾기(path-core 7868건) 706.4ms · 마감 조각 events 267.5ms | 0 / 2036.7 |
| 1020 | 110 | 140.4 | 게임 틱 | 문 villages.deferLate 139.4ms · 길 찾기(path-core 6641건) 136.7ms | 0 / 140.4 |
| 1020 | 110 | 115.2 | 게임 틱 | 문 villages.deferLate 113.9ms · 길 찾기(path-core 5220건) 111.9ms | 0 / 115.2 |
| 1020 | 111 | 1906.6 | 게임 틱 | 문 villages.onGameTick 1902.4ms · 마감 조각 caravan_sync 1064ms · 길 찾기(path-core 5690건) 633.1ms · 마감 조각 terr 323.8ms | 0 / 1906.6 |
| 1020 | 111 | 115.6 | 게임 틱 | 문 villages.onGameTick 114.4ms · GC 6.5ms | 0 / 115.6 |
| 1020 | 112 | 130.4 | 게임 틱 | 문 villages.onGameTick 129ms · 마감 조각 roads 75.8ms · 마감 조각 econ:head 30.5ms · 마감 조각 bandit 15.9ms | 15.9 / 114.5 |
| 1020 | 112 | 2375.5 | 게임 틱 | 문 villages.onGameTick 2349.9ms · 마감 조각 caravan_sync 1135.4ms · 길 찾기(path-core 4243건) 577.5ms · 마감 조각 terr 494.5ms | 0 / 2375.5 |
| 1020 | 112 | 172.8 | 게임 틱 | 문 villages.onGameTick 146.7ms · GC 43.3ms | 0 / 172.8 |
| 1020 | 113 | 108.9 | 게임 틱 | 문 villages.onGameTick 107.4ms · 마감 조각 roads 55.3ms · 마감 조각 econ:head 29ms · 마감 조각 bandit 14.4ms | 14.4 / 94.4 |
| 1020 | 113 | 1606.9 | 게임 틱 | 문 villages.onGameTick 1600.3ms · 마감 조각 caravan_sync 818.3ms · 길 찾기(path-core 3964건) 416.9ms · 마감 조각 events 365.2ms | 0 / 1606.9 |
| 1020 | 114 | 119 | 게임 틱 | 문 villages.onGameTick 115.8ms · 마감 조각 roads 51.7ms · 마감 조각 bandit 28.9ms · 도적 X.dayTick 28.9ms | 28.9 / 90.2 |
| 1020 | 114 | 1956.2 | 게임 틱 | 문 villages.onGameTick 1951.9ms · 마감 조각 caravan_sync 1018.3ms · 길 찾기(path-core 5065건) 487.8ms · 마감 조각 events 413.4ms | 0 / 1956.2 |
| 1020 | 115 | 1743.5 | 게임 틱 | 문 villages.onGameTick 1742.8ms · 마감 조각 caravan_sync 580.4ms · 마감 조각 events 491.1ms · 마감 조각 terr 351.6ms | 0 / 1743.5 |
| 1020 | 116 | 2104.7 | 게임 틱 | 문 villages.onGameTick 2088.4ms · 마감 조각 caravan_sync 1249.7ms · 길 찾기(path-core 7305건) 718.8ms · 마감 조각 terr 370ms | 0 / 2104.7 |
| 1020 | 116 | 101.6 | 게임 틱 | 문 villages.onGameTick 100.4ms · GC 5.2ms | 0 / 101.6 |
| 1020 | 116 | 145.2 | 게임 틱 | 문 villages.deferLate 143.9ms · 길 찾기(path-core 6473건) 141.2ms | 0 / 145.2 |
| 1020 | 116 | 122.4 | 게임 틱 | 문 villages.deferLate 121.3ms · 길 찾기(path-core 6008건) 119.3ms | 0 / 122.4 |
| 1020 | 117 | 1306.6 | 게임 틱 | 문 villages.onGameTick 1297.8ms · 마감 조각 caravan_sync 500.2ms · 마감 조각 events 306.6ms · 마감 조각 terr 303.4ms | 0 / 1306.6 |
| 1020 | 117 | 163.9 | 게임 틱 | 문 villages.t1034Flush 163.1ms · GC 30.2ms | 0 / 163.9 |
| 1020 | 118 | 1160.5 | 게임 틱 | 문 villages.onGameTick 1151.3ms · 마감 조각 caravan_sync 493.4ms · 마감 조각 terr 256ms · 마감 조각 events 230.1ms | 0 / 1160.5 |
| 1020 | 119 | 510.5 | 게임 틱 | 문 villages.onGameTick 506.1ms · 마감 조각 bandit 438.5ms · 도적 X.dayTick 438.5ms · 도적 daily 412.8ms | 438.5 / 72 |
| 1020 | 119 | 1643.8 | 게임 틱 | 문 villages.onGameTick 1635.3ms · 마감 조각 caravan_sync 873.7ms · 길 찾기(path-core 4680건) 391.7ms · 마감 조각 terr 312.9ms | 0 / 1643.8 |
| 1020 | 119 | 107.1 | 게임 틱 | 문 villages.onGameTick 105.8ms · GC 10.1ms | 0 / 107.1 |
| 1020 | 120 | 1191 | 게임 틱 | 문 villages.onGameTick 1181.7ms · 마감 조각 caravan_sync 383.2ms · 마감 조각 events 318.2ms · 마감 조각 terr 301ms | 0 / 1191 |
| 1020 | 120 | 109.4 | 게임 틱 | 문 villages.onGameTick 108.1ms · GC 8.5ms | 0 / 109.3 |
| 1020 | 121 | 1353.2 | 게임 틱 | 문 villages.onGameTick 1327ms · 마감 조각 caravan_sync 544.8ms · 마감 조각 terr 382.5ms · 길 찾기(path-core 2661건) 291.1ms | 0 / 1353.1 |
| 1020 | 121 | 132.7 | 게임 틱 | 문 villages.deferLate 131.6ms · 길 찾기(path-core 4375건) 129.2ms | 0 / 132.7 |
| 1020 | 122 | 1105.7 | 게임 틱 | 문 villages.onGameTick 1105ms · 마감 조각 caravan_sync 321.2ms · 마감 조각 terr 299.9ms · 마감 조각 events 230.3ms | 0 / 1105.7 |
| 1020 | 123 | 1919.1 | 게임 틱 | 문 villages.onGameTick 1899.9ms · 마감 조각 caravan_sync 1153.6ms · 길 찾기(path-core 3682건) 586.1ms · 마감 조각 terr 291.2ms | 0 / 1919.1 |
| 1020 | 123 | 155.5 | 게임 틱 | 문 villages.deferLate 153.5ms · 길 찾기(path-core 3688건) 151ms | 0 / 155.5 |
| 1020 | 124 | 196.5 | 게임 틱 | 문 villages.onGameTick 194.1ms · 마감 조각 bandit 126.1ms · 도적 X.dayTick 126.1ms · 도적 daily 113.5ms | 126.1 / 70.4 |
| 1020 | 124 | 1711 | 게임 틱 | 문 villages.onGameTick 1699.1ms · 마감 조각 caravan_sync 502.5ms · 마감 조각 events 475.5ms · 마감 조각 terr 362.5ms | 0 / 1711 |
| 1020 | 124 | 101.8 | 게임 틱 | 문 villages.onGameTick 98.9ms · GC 12.4ms | 0 / 101.8 |
| 1020 | 125 | 3117.3 | 게임 틱 | 문 villages.onGameTick 3111.9ms · 마감 조각 caravan_sync 2104.4ms · 길 찾기(path-core 9656건) 1703.3ms · 마감 조각 terr 312.6ms | 0 / 3117.3 |
| 1020 | 125 | 101 | 게임 틱 | 문 villages.deferLate 100ms · 길 찾기(path-core 1832건) 98.6ms | 0 / 101 |
| 1020 | 126 | 1713.7 | 게임 틱 | 문 villages.onGameTick 1704.5ms · 마감 조각 caravan_sync 923.1ms · 길 찾기(path-core 3680건) 451.3ms · 마감 조각 terr 267.5ms | 0 / 1713.7 |
| 1020 | 126 | 145.8 | 게임 틱 | 문 villages.onGameTick 144.4ms · GC 37.3ms | 0 / 145.8 |
| 1020 | 127 | 2902 | 게임 틱 | 문 villages.onGameTick 2899ms · 마감 조각 caravan_sync 2110.9ms · 길 찾기(path-core 10253건) 1376.3ms · 마감 조각 terr 287.6ms | 0 / 2901.9 |
| 1020 | 127 | 118.6 | 게임 틱 | 문 villages.onGameTick 117.3ms | 0 / 118.6 |
| 1020 | 127 | 742.1 | 게임 틱 | 문 villages.deferLate 741ms · 길 찾기(path-core 38624건) 725.6ms | 0 / 742.1 |
| 1020 | 127 | 242.1 | 게임 틱 | 문 villages.deferLate 241.2ms · 길 찾기(path-core 9057건) 233.8ms | 0 / 242.1 |
| 1020 | 127 | 115 | 게임 틱 | 문 villages.deferLate 114.2ms · 길 찾기(path-core 5439건) 110.6ms | 0 / 115 |
| 1020 | 127 | 352.2 | 게임 틱 | 문 villages.deferLate 351.2ms · 길 찾기(path-core 12292건) 344.8ms | 0 / 352.2 |
| 1020 | 127 | 285.4 | 게임 틱 | 문 villages.deferLate 284.3ms · 길 찾기(path-core 8710건) 276.9ms | 0 / 285.4 |
| 1020 | 127 | 191.7 | 게임 틱 | 문 villages.deferLate 190.4ms · 길 찾기(path-core 7120건) 187.5ms · GC 3.1ms | 0 / 191.7 |
| 1020 | 127 | 107.5 | 게임 틱 | 문 villages.deferLate 106.4ms · 길 찾기(path-core 2335건) 104.7ms | 0 / 107.5 |
| 1020 | 128 | 101.8 | 게임 틱 | 문 villages.onGameTick 100.4ms · 마감 조각 roads 48.3ms · 마감 조각 econ:head 23.6ms · 마감 조각 bandit 19.7ms | 19.7 / 82.1 |
| 1020 | 128 | 1161.1 | 게임 틱 | 문 villages.onGameTick 1156.7ms · 마감 조각 caravan_sync 487.7ms · 마감 조각 terr 270.8ms · 길 찾기(path-core 2659건) 245.3ms | 0 / 1161.1 |
| 1020 | 128 | 182.9 | 게임 틱 | 문 villages.onGameTick 181.3ms · GC 48.2ms | 0 / 182.8 |
| 1020 | 129 | 102 | 게임 틱 | 문 villages.onGameTick 100.7ms · 마감 조각 roads 53.6ms · 마감 조각 econ:head 30.9ms · 마감 조각 bandit 8.3ms | 8.3 / 93.7 |
| 1020 | 129 | 1389.2 | 게임 틱 | 문 villages.onGameTick 1376ms · 마감 조각 caravan_sync 519.5ms · 마감 조각 terr 322.4ms · 길 찾기(path-core 2357건) 252ms | 0 / 1389.2 |
| 1020 | 129 | 128.6 | 게임 틱 | 문 villages.onGameTick 127.2ms · GC 21.3ms | 0 / 128.6 |
| 1020 | 130 | 2375.8 | 게임 틱 | 문 villages.onGameTick 2367.2ms · 마감 조각 caravan_sync 1273.1ms · 길 찾기(path-core 6189건) 643.6ms · 마감 조각 terr 587.9ms | 0 / 2375.8 |
| 1020 | 130 | 101.5 | 게임 틱 | 문 villages.deferLate 100.4ms · 길 찾기(path-core 3362건) 98.3ms | 0 / 101.5 |
| 1020 | 131 | 102.5 | 게임 틱 | 문 villages.onGameTick 101.3ms · 마감 조각 roads 48.9ms · 마감 조각 econ:head 35.7ms · 마감 조각 bandit 11ms | 11 / 91.6 |
| 1020 | 131 | 1556.1 | 게임 틱 | 문 villages.onGameTick 1555ms · 마감 조각 caravan_sync 632.5ms · 마감 조각 terr 363.9ms · 길 찾기(path-core 2775건) 321.5ms | 0 / 1556.1 |
| 1020 | 131 | 117.5 | 게임 틱 | 문 villages.onGameTick 116.3ms · GC 8ms | 0 / 117.5 |
| 1020 | 132 | 1681.2 | 게임 틱 | 문 villages.onGameTick 1679.3ms · 마감 조각 caravan_sync 753.1ms · 마감 조각 events 376.9ms · 길 찾기(path-core 2778건) 313.9ms | 0 / 1681.1 |
| 1020 | 133 | 1063.1 | 게임 틱 | 문 villages.onGameTick 1054.9ms · 마감 조각 terr 337.8ms · 마감 조각 caravan_sync 304.1ms · 마감 조각 events 217.5ms | 0 / 1063.1 |
| 1020 | 134 | 1812.8 | 게임 틱 | 문 villages.onGameTick 1807ms · 마감 조각 caravan_sync 594ms · 마감 조각 terr 500.1ms · 길 찾기(path-core 1736건) 284.7ms | 0 / 1812.8 |
| 1020 | 134 | 108.4 | 게임 틱 | 문 villages.deferLate 106.4ms · 길 찾기(path-core 2330건) 105.1ms | 0 / 108.4 |
| 1020 | 135 | 1730.3 | 게임 틱 | 문 villages.onGameTick 1713.8ms · 마감 조각 caravan_sync 781.7ms · 마감 조각 events 339ms · 마감 조각 terr 332.1ms | 0 / 1730.2 |
| 1020 | 136 | 1998.9 | 게임 틱 | 문 villages.onGameTick 1988.6ms · 마감 조각 caravan_sync 877.1ms · 마감 조각 terr 496.5ms · 길 찾기(path-core 4611건) 443.4ms | 0 / 1998.9 |
| 1020 | 136 | 124.9 | 게임 틱 | 문 villages.onGameTick 124.1ms · GC 8.9ms | 0 / 124.8 |
| 1020 | 137 | 1265.4 | 게임 틱 | 문 villages.onGameTick 1252.5ms · 마감 조각 events 368.3ms · 마감 조각 caravan_sync 333.2ms · 마감 조각 terr 293.2ms | 0 / 1265.4 |
| 1020 | 137 | 635.3 | 게임 틱 | 문 villages.onGameTick 633.6ms · GC 4.5ms | 0 / 635.2 |
| 1020 | 138 | 109.3 | 게임 틱 | 문 villages.onGameTick 108ms · 마감 조각 roads 55.1ms · 마감 조각 econ:head 29ms · 마감 조각 bandit 15.3ms | 15.3 / 94 |
| 1020 | 138 | 1703.1 | 게임 틱 | 문 villages.onGameTick 1702ms · 마감 조각 caravan_sync 678.3ms · 마감 조각 terr 474.2ms · 마감 조각 events 341.6ms | 0 / 1703.1 |
| 1020 | 138 | 136.4 | 게임 틱 | 문 villages.onGameTick 135.1ms · GC 10.3ms | 0 / 136.4 |
| 1020 | 139 | 1534 | 게임 틱 | 문 villages.onGameTick 1533ms · 마감 조각 terr 526.9ms · 마감 조각 caravan_sync 453.2ms · 마감 조각 events 321.5ms | 0 / 1534 |
| 1020 | 139 | 185.1 | 게임 틱 | 문 villages.onGameTick 184ms · GC 22.2ms | 0 / 185.1 |
| 1020 | 140 | 1969.3 | 게임 틱 | 문 villages.onGameTick 1955.9ms · 마감 조각 caravan_sync 836.7ms · 마감 조각 terr 470.4ms · 마감 조각 events 377.6ms | 0 / 1969.3 |
| 1020 | 140 | 104.3 | 게임 틱 | 문 villages.deferLate 102.7ms · 길 찾기(path-core 2405건) 100.6ms | 0 / 104.3 |
| 1020 | 141 | 1306.5 | 게임 틱 | 문 villages.onGameTick 1300.8ms · 마감 조각 terr 485.2ms · 마감 조각 events 330.4ms · 마감 조각 caravan_sync 319ms | 0 / 1306.5 |
| 1020 | 141 | 102 | 게임 틱 | 문 villages.onGameTick 100.7ms · GC 10.1ms | 0 / 101.9 |
| 1020 | 142 | 1697.5 | 게임 틱 | 문 villages.onGameTick 1667.2ms · 마감 조각 caravan_sync 668.2ms · 마감 조각 terr 406.9ms · 마감 조각 events 347.1ms | 0 / 1697.5 |
| 1020 | 142 | 103.4 | 게임 틱 | 문 villages.onGameTick 99.1ms · GC 14.6ms · 문 roads.onGameTick 3.8ms | 0 / 103.3 |
| 1020 | 143 | 119 | 게임 틱 | 문 villages.onGameTick 117.9ms · 마감 조각 bandit 47.7ms · 도적 X.dayTick 47.7ms · 마감 조각 econ:head 44.3ms | 47.7 / 71.3 |
| 1020 | 143 | 1275.1 | 게임 틱 | 문 villages.onGameTick 1262.1ms · 마감 조각 caravan_sync 413.5ms · 마감 조각 terr 372.2ms · 마감 조각 events 300.1ms | 0 / 1275.1 |
| 1020 | 143 | 101.3 | 게임 틱 | 문 villages.onGameTick 100.3ms · GC 6.5ms | 0 / 101.3 |
| 1020 | 144 | 1476.7 | 게임 틱 | 문 villages.onGameTick 1473.6ms · 마감 조각 caravan_sync 682.5ms · 마감 조각 terr 379.8ms · 길 찾기(path-core 3737건) 338ms | 0 / 1476.7 |
| 1020 | 145 | 1010.9 | 게임 틱 | 문 villages.onGameTick 1006.8ms · 마감 조각 terr 467.4ms · 마감 조각 events 239ms · 마감 조각 caravan_sync 137.9ms | 0 / 1010.9 |
| 1020 | 145 | 137.6 | 게임 틱 | 문 villages.deferLate 136.7ms · 길 찾기(path-core 3694건) 134.8ms | 0 / 137.6 |
| 1020 | 146 | 1522.3 | 게임 틱 | 문 villages.onGameTick 1515.8ms · 마감 조각 caravan_sync 502.4ms · 마감 조각 terr 466.4ms · 마감 조각 events 358.8ms | 0 / 1522.3 |
| 1020 | 146 | 116.2 | 게임 틱 | 문 villages.onGameTick 114.7ms · GC 11.5ms | 0 / 116.2 |
| 1020 | 147 | 1007 | 게임 틱 | 문 villages.onGameTick 1004.7ms · 마감 조각 terr 357.4ms · 마감 조각 events 222.1ms · 마감 조각 caravan_sync 174.4ms | 0 / 1007 |
| 1020 | 148 | 1695.9 | 게임 틱 | 문 villages.onGameTick 1694.8ms · 마감 조각 caravan_sync 617.9ms · 마감 조각 events 479.2ms · 마감 조각 terr 382.9ms | 0 / 1695.9 |
| 1020 | 149 | 894.5 | 게임 틱 | 문 villages.onGameTick 890ms · 마감 조각 terr 351.8ms · 마감 조각 events 243ms · 마감 조각 wx 116.6ms | 0 / 894.5 |
| 1020 | 150 | 1500.2 | 게임 틱 | 문 villages.onGameTick 1452.4ms · 마감 조각 events 553.5ms · 마감 조각 terr 446.9ms · 마감 조각 caravan_sync 276.2ms | 0 / 1500.1 |
| 1020 | 151 | 948.8 | 게임 틱 | 문 villages.onGameTick 933.9ms · 마감 조각 terr 339ms · 마감 조각 events 270.2ms · 마감 조각 wx 103.6ms | 0 / 948.8 |
| 1020 | 152 | 1253.3 | 게임 틱 | 문 villages.onGameTick 1251.6ms · 마감 조각 terr 414.5ms · 마감 조각 caravan_sync 359.2ms · 마감 조각 events 256.5ms | 0 / 1253.3 |
| 1020 | 152 | 157.8 | 게임 틱 | 문 villages.deferLate 156.8ms · 길 찾기(path-core 4514건) 154.7ms | 0 / 157.8 |
| 1020 | 153 | 2006 | 게임 틱 | 문 villages.onGameTick 2005.3ms · 마감 조각 caravan_sync 940ms · 마감 조각 terr 577.2ms · 길 찾기(path-core 4012건) 539.3ms | 0 / 2006 |
| 1020 | 153 | 151 | 게임 틱 | 문 villages.deferLate 149.6ms · 길 찾기(path-core 3646건) 146ms | 0 / 151 |
| 1020 | 153 | 153.8 | 게임 틱 | 문 villages.deferLate 152.6ms · 길 찾기(path-core 4451건) 150.4ms | 0 / 153.8 |
| 1020 | 154 | 1324.1 | 게임 틱 | 문 villages.onGameTick 1323.1ms · 마감 조각 events 458.2ms · 마감 조각 terr 389.5ms · 마감 조각 caravan_sync 321.9ms | 0 / 1324.1 |
| 1020 | 155 | 1386.5 | 게임 틱 | 문 villages.onGameTick 1382.1ms · 마감 조각 caravan_sync 514.2ms · 마감 조각 terr 359.1ms · 마감 조각 events 264.9ms | 0 / 1386.5 |
| 1020 | 156 | 3144.8 | 게임 틱 | 문 villages.onGameTick 3137.5ms · 마감 조각 events 1853.9ms · 마감 조각 caravan_sync 598.5ms · 마감 조각 terr 414.7ms | 0 / 3144.8 |
| 1020 | 156 | 173.1 | 게임 틱 | 문 villages.deferLate 172.3ms · 길 찾기(path-core 3699건) 170.9ms | 0 / 173.1 |
| 1020 | 157 | 1493.6 | 게임 틱 | 문 villages.onGameTick 1490.2ms · 마감 조각 caravan_sync 502.7ms · 마감 조각 terr 359.2ms · 마감 조각 events 352.8ms | 0 / 1493.6 |
| 1020 | 158 | 1280 | 게임 틱 | 문 villages.onGameTick 1265.5ms · 마감 조각 caravan_sync 491.7ms · 마감 조각 terr 326.8ms · 마감 조각 events 287.7ms | 0 / 1280 |
| 1020 | 158 | 114.6 | 게임 틱 | 문 villages.deferLate 113.5ms · 길 찾기(path-core 4536건) 111.8ms | 0 / 114.6 |
| 1020 | 159 | 1624.1 | 게임 틱 | 문 villages.onGameTick 1615.3ms · 마감 조각 terr 590.3ms · 마감 조각 caravan_sync 496.7ms · 마감 조각 events 294.3ms | 0 / 1624.1 |
| 1020 | 159 | 121.4 | 게임 틱 | 문 villages.onGameTick 113.7ms · GC 14.3ms · 문 roads.onGameTick 6.9ms | 0 / 121.4 |
| 1020 | 159 | 106.4 | 게임 틱 | 문 villages.deferLate 105.4ms · 길 찾기(path-core 1882건) 104.1ms · GC 10.1ms | 0 / 106.4 |
| 1020 | 160 | 1541.8 | 게임 틱 | 문 villages.onGameTick 1537.7ms · 마감 조각 caravan_sync 508.8ms · 마감 조각 terr 477.8ms · 마감 조각 events 383.4ms | 0 / 1541.8 |
| 1020 | 161 | 1448.7 | 게임 틱 | 문 villages.onGameTick 1435.7ms · 마감 조각 terr 533.8ms · 마감 조각 caravan_sync 372.4ms · 마감 조각 events 295.1ms | 0 / 1448.7 |
| 1020 | 162 | 2092.5 | 게임 틱 | 문 villages.onGameTick 2086.5ms · 마감 조각 caravan_sync 1012.2ms · 길 찾기(path-core 4159건) 627ms · 마감 조각 terr 539.5ms | 0 / 2092.5 |
| 1020 | 162 | 105.9 | 게임 틱 | 문 villages.deferLate 103.7ms · 길 찾기(path-core 2645건) 99.9ms | 0 / 105.9 |
| 1020 | 163 | 1041.2 | 게임 틱 | 문 villages.onGameTick 1014.4ms · 마감 조각 terr 370.7ms · 마감 조각 caravan_sync 238.6ms · 마감 조각 events 238.2ms | 0 / 1041.2 |
| 1020 | 164 | 1513 | 게임 틱 | 문 villages.onGameTick 1507.7ms · 마감 조각 caravan_sync 675.6ms · 마감 조각 terr 361ms · 길 찾기(path-core 2927건) 309.7ms | 0 / 1513 |
| 1020 | 165 | 1544.6 | 게임 틱 | 문 villages.onGameTick 1533ms · 마감 조각 caravan_sync 598.7ms · 마감 조각 terr 439.2ms · 마감 조각 events 305.6ms | 0 / 1544.6 |
| 1020 | 166 | 1420.4 | 게임 틱 | 문 villages.onGameTick 1419.8ms · 마감 조각 caravan_sync 677.2ms · 길 찾기(path-core 3174건) 358.4ms · 마감 조각 terr 350.1ms | 0 / 1420.4 |
| 1020 | 167 | 1509.9 | 게임 틱 | 문 villages.onGameTick 1500.2ms · 마감 조각 caravan_sync 567ms · 마감 조각 terr 522.9ms · 길 찾기(path-core 2124건) 266.3ms | 0 / 1509.9 |
| 1020 | 168 | 963.7 | 게임 틱 | 문 villages.onGameTick 950.5ms · 마감 조각 terr 405.3ms · 마감 조각 events 221.7ms · 마감 조각 caravan_sync 172ms | 0 / 963.7 |
| 1020 | 169 | 1346.4 | 게임 틱 | 문 villages.onGameTick 1342.7ms · 마감 조각 caravan_sync 586.4ms · 마감 조각 terr 354.5ms · 길 찾기(path-core 1496건) 259.5ms | 0 / 1346.4 |
| 1020 | 169 | 100.2 | 게임 틱 | 문 villages.deferLate 99.3ms · 길 찾기(path-core 4300건) 97.2ms | 0 / 100.2 |
| 1020 | 170 | 1199.6 | 게임 틱 | 문 villages.onGameTick 1186.4ms · 마감 조각 caravan_sync 371.7ms · 마감 조각 terr 319.7ms · 마감 조각 events 317.5ms | 0 / 1199.6 |
| 1020 | 171 | 1102.3 | 게임 틱 | 문 villages.onGameTick 1092.8ms · 마감 조각 terr 383.7ms · 마감 조각 caravan_sync 273.9ms · 마감 조각 events 241.3ms | 0 / 1102.2 |
| 1020 | 172 | 849.8 | 게임 틱 | 문 villages.onGameTick 835.1ms · 마감 조각 terr 355ms · 마감 조각 events 252.2ms · 마감 조각 wx 88ms | 0 / 849.8 |
| 1020 | 173 | 1147 | 게임 틱 | 문 villages.onGameTick 1141.3ms · 마감 조각 terr 496.9ms · 마감 조각 events 278.6ms · 마감 조각 caravan_sync 157.8ms | 0 / 1147 |
| 1020 | 173 | 115.8 | 게임 틱 | 문 villages.deferLate 114.4ms · 길 찾기(path-core 1865건) 107.3ms | 0 / 115.8 |
| 1020 | 174 | 1535.3 | 게임 틱 | 문 villages.onGameTick 1533.7ms · 마감 조각 terr 522.4ms · 마감 조각 caravan_sync 458.6ms · 길 찾기(path-core 1297건) 277.4ms | 0 / 1535.3 |
| 1020 | 174 | 162.8 | 게임 틱 | 문 villages.deferLate 161.9ms · 길 찾기(path-core 4530건) 159ms | 0 / 162.8 |
| 1020 | 175 | 1478.4 | 게임 틱 | 문 villages.onGameTick 1473.4ms · 마감 조각 caravan_sync 502.7ms · 마감 조각 events 493.9ms · 마감 조각 terr 319.4ms | 0 / 1478.3 |
| 1020 | 176 | 927.1 | 게임 틱 | 문 villages.onGameTick 917.4ms · 마감 조각 terr 303.4ms · 마감 조각 events 225.1ms · 마감 조각 caravan_sync 217.9ms | 0 / 927 |
| 1020 | 177 | 934.3 | 게임 틱 | 문 villages.onGameTick 928ms · 마감 조각 terr 324.1ms · 마감 조각 events 238.5ms · 마감 조각 caravan_sync 210.9ms | 0 / 934.3 |
| 1020 | 178 | 1388.4 | 게임 틱 | 문 villages.onGameTick 1358.2ms · 마감 조각 caravan_sync 465.6ms · 마감 조각 terr 424.9ms · 길 찾기(path-core 918건) 274.4ms | 0 / 1388.4 |
| 1020 | 178 | 119.3 | 게임 틱 | 문 villages.deferLate 118.1ms · 길 찾기(path-core 3084건) 115.5ms | 0 / 119.3 |
| 1020 | 179 | 1176.4 | 게임 틱 | 문 villages.onGameTick 1175.1ms · 마감 조각 terr 426ms · 마감 조각 caravan_sync 280.3ms · 마감 조각 events 261.1ms | 0 / 1176.4 |
| 1020 | 180 | 1250.4 | 게임 틱 | 문 villages.onGameTick 1239.9ms · 마감 조각 caravan_sync 504.7ms · 마감 조각 terr 349.4ms · 길 찾기(path-core 2039건) 224.4ms | 0 / 1250.4 |
| 1020 | 181 | 1056.5 | 게임 틱 | 문 villages.onGameTick 1048.9ms · 마감 조각 terr 409.1ms · 마감 조각 caravan_sync 261.8ms · 마감 조각 events 214.4ms | 0 / 1056.5 |
| 1020 | 181 | 122.2 | 게임 틱 | 문 villages.deferLate 121.3ms · 길 찾기(path-core 3404건) 119.2ms | 0 / 122.2 |
| 1020 | 182 | 1295.3 | 게임 틱 | 문 villages.onGameTick 1290ms · 마감 조각 terr 394.6ms · 마감 조각 caravan_sync 393.6ms · 마감 조각 events 261.5ms | 0 / 1295.3 |
| 1020 | 183 | 1359.8 | 게임 틱 | 문 villages.onGameTick 1350.8ms · 마감 조각 caravan_sync 512ms · 마감 조각 terr 380.3ms · 마감 조각 events 313.5ms | 0 / 1359.8 |
| 1020 | 184 | 1317.8 | 게임 틱 | 문 villages.onGameTick 1305.2ms · 마감 조각 terr 555.1ms · 마감 조각 caravan_sync 329.8ms · 마감 조각 events 249.9ms | 0 / 1317.8 |
| 1020 | 185 | 1445.5 | 게임 틱 | 문 villages.onGameTick 1437.4ms · 마감 조각 terr 544.6ms · 마감 조각 caravan_sync 405.4ms · 길 찾기(path-core 1877건) 256.1ms | 0 / 1445.5 |
| 1020 | 186 | 1516.4 | 게임 틱 | 문 villages.onGameTick 1510.1ms · 마감 조각 caravan_sync 553.7ms · 마감 조각 terr 436.9ms · 마감 조각 events 339.5ms | 0 / 1516.4 |
| 1020 | 187 | 1111.3 | 게임 틱 | 문 villages.onGameTick 1097.7ms · 마감 조각 terr 467.6ms · 마감 조각 events 252.6ms · 마감 조각 caravan_sync 168.2ms | 0 / 1111.3 |
| 1020 | 188 | 1583.6 | 게임 틱 | 문 villages.onGameTick 1572.6ms · 마감 조각 terr 578.3ms · 마감 조각 caravan_sync 401.6ms · 마감 조각 events 386.6ms | 0 / 1583.6 |
| 1020 | 189 | 1326.3 | 게임 틱 | 문 villages.onGameTick 1319.5ms · 마감 조각 terr 620.8ms · 마감 조각 events 297.6ms · 마감 조각 caravan_sync 163ms | 0 / 1326.3 |
| 1020 | 190 | 998.1 | 게임 틱 | 문 villages.onGameTick 994.5ms · 마감 조각 terr 428.4ms · 마감 조각 events 229ms · 마감 조각 caravan_sync 151.8ms | 0.1 / 998 |
| 1020 | 191 | 1103 | 게임 틱 | 문 villages.onGameTick 1096.3ms · 마감 조각 terr 516.1ms · 마감 조각 events 268.9ms · 마감 조각 wx 129ms | 0.1 / 1102.9 |
| 1020 | 192 | 1357.4 | 게임 틱 | 문 villages.onGameTick 1356.2ms · 마감 조각 caravan_sync 480ms · 마감 조각 terr 431.1ms · 마감 조각 events 287.5ms | 0 / 1357.4 |
| 1020 | 193 | 1106.1 | 게임 틱 | 문 villages.onGameTick 1090.7ms · 마감 조각 terr 436.3ms · 마감 조각 events 249.7ms · 마감 조각 caravan_sync 194.7ms | 0 / 1106.1 |
| 1020 | 194 | 1222.1 | 게임 틱 | 문 villages.onGameTick 1212.3ms · 마감 조각 terr 419.9ms · 마감 조각 caravan_sync 338.7ms · 마감 조각 events 245ms | 0 / 1222.1 |
| 1020 | 195 | 967.7 | 게임 틱 | 문 villages.onGameTick 966.5ms · 마감 조각 terr 347.8ms · 마감 조각 events 295.6ms · 마감 조각 caravan_sync 121.2ms | 0 / 967.7 |
| 1020 | 196 | 970.5 | 게임 틱 | 문 villages.onGameTick 964.4ms · 마감 조각 terr 458.4ms · 마감 조각 events 262.4ms · 마감 조각 wx 99.9ms | 0 / 970.5 |
| 1020 | 197 | 1444.8 | 게임 틱 | 문 villages.onGameTick 1436.7ms · 마감 조각 caravan_sync 429.1ms · 마감 조각 terr 417ms · 마감 조각 events 366.5ms | 0 / 1444.8 |
| 1020 | 198 | 1565.1 | 게임 틱 | 문 villages.onGameTick 1517.4ms · 마감 조각 terr 561.4ms · 마감 조각 caravan_sync 475.2ms · 마감 조각 events 280.9ms | 0 / 1565.1 |
| 1020 | 199 | 1706.7 | 게임 틱 | 문 villages.onGameTick 1692ms · 마감 조각 terr 617.6ms · 마감 조각 caravan_sync 408.4ms · 마감 조각 events 362.9ms | 0 / 1706.7 |

### 가장 긴 일 열 개

| seed | day | ms | 일 주인 | 원인(큰 몫 순) | 도적 몫 / 나머지 ms |
|---|---|---|---|---|---|
| 1020 | 0 | 6539.9 | 게임 틱 | 문 villages.deferLate 6406.3ms · GC 49ms · 문 villages.t719ReachPre 25.5ms · 문 villages.t750CastPre 11.7ms | 0.1 / 6539.8 |
| 1020 | 156 | 3144.8 | 게임 틱 | 문 villages.onGameTick 3137.5ms · 마감 조각 events 1853.9ms · 마감 조각 caravan_sync 598.5ms · 마감 조각 terr 414.7ms | 0 / 3144.8 |
| 1020 | 125 | 3117.3 | 게임 틱 | 문 villages.onGameTick 3111.9ms · 마감 조각 caravan_sync 2104.4ms · 길 찾기(path-core 9656건) 1703.3ms · 마감 조각 terr 312.6ms | 0 / 3117.3 |
| 1020 | 127 | 2902 | 게임 틱 | 문 villages.onGameTick 2899ms · 마감 조각 caravan_sync 2110.9ms · 길 찾기(path-core 10253건) 1376.3ms · 마감 조각 terr 287.6ms | 0 / 2901.9 |
| 1020 | 67 | 2858.6 | 게임 틱 | 문 roads.onGameTick 2857.9ms | 0 / 2858.6 |
| 1020 | 34 | 2664.9 | 게임 틱 | 문 villages.onGameTick 2663.6ms · 마감 조각 events 1333ms · 마감 조각 caravan_sync 894.2ms · 길 찾기(path-core 6566건) 440.2ms | 0 / 2664.9 |
| 1020 | 130 | 2375.8 | 게임 틱 | 문 villages.onGameTick 2367.2ms · 마감 조각 caravan_sync 1273.1ms · 길 찾기(path-core 6189건) 643.6ms · 마감 조각 terr 587.9ms | 0 / 2375.8 |
| 1020 | 112 | 2375.5 | 게임 틱 | 문 villages.onGameTick 2349.9ms · 마감 조각 caravan_sync 1135.4ms · 길 찾기(path-core 4243건) 577.5ms · 마감 조각 terr 494.5ms | 0 / 2375.5 |
| 1020 | 41 | 2346.6 | 게임 틱 | 문 villages.onGameTick 2340.9ms · 마감 조각 caravan_sync 1697.6ms · 길 찾기(path-core 8966건) 1166.7ms · 마감 조각 terr 236.2ms | 0 / 2346.6 |
| 1020 | 20 | 2290.6 | 게임 틱 | 문 villages.onGameTick 2289.9ms · 마감 조각 caravan_sync 1567.9ms · 길 찾기(path-core 9995건) 717ms · 마감 조각 terr 347.7ms | 0 / 2290.6 |

## 시드 7

- 게임 틱 359685개(귀가 센 날 201줄 · 마지막 날 200) · 33ms 넘음 2013 · 100ms 넘음 337 · 가장 긴 게임 틱 7067.9ms
- `routePts` 부름 12801 · **전체 재조립(서명 바뀜/표본 null) 1회**(귀가 한 줄씩 남긴 것 0)
- 한 틱 가장 많이 판 길(A* 캐시 미스) **0** · 한 틱 routePts 가장 긴 **0 ms**
- 대조 `pairSync`: 부름 201 · 한 번 최대 49.1 ms · 한 번 최대 캐시 미스 0
- **틱 밖(프로세스를 띄운 직후 · 10날 마디 첫 부름) routePts 재조립** 1회: [day 0 · 97607.4ms · getRoute 1275 · 미스 1275 · first]

틱 안 재조립 줄(day · routePts ms · getRoute 수 · 미스 수 · 왜 · 부른 자리):

| day | ms | getRoute | 미스(A*) | 왜 | 늘어난 마을 | 사라진 마을 | 부른 자리 |
|---|---|---|---|---|---|---|---|

### 100 ms 넘는 일 전부

| seed | day | ms | 일 주인 | 원인(큰 몫 순) | 도적 몫 / 나머지 ms |
|---|---|---|---|---|---|
| 7 | 0 | 1059.8 | zone.js:5144 | GC 18.2ms | 0 / 1059.8 |
| 7 | 0 | 500.7 | zone.js:2567 | (귀가 못 가른 몫) | 0 / 500.7 |
| 7 | 0 | 7067.9 | 게임 틱 | 문 villages.deferLate 6951.8ms · GC 117.5ms · 문 villages.t719ReachPre 15ms · 문 villages.t750CastPre 9.1ms | 0.1 / 7067.9 |
| 7 | 1 | 106.6 | 게임 틱 | 문 villages.onGameTick 106.1ms · 마감 조각 life:쉼표 101.3ms · GC 8.2ms · 마감 조각 econ:vil 3.1ms | 0 / 106.6 |
| 7 | 1 | 134.1 | 게임 틱 | 문 villages.onGameTick 133.6ms · 마감 조각 life:쉼표 119.9ms · 마감 조각 econ:vil 11.2ms · GC 3.2ms | 0 / 134.1 |
| 7 | 1 | 1339.6 | 게임 틱 | 문 villages.onGameTick 1298.2ms · 마감 조각 caravan_sync 654.4ms · 마감 조각 events 468.5ms · 길 찾기(path-core 2605건) 162.7ms | 0 / 1339.6 |
| 7 | 2 | 523.5 | 게임 틱 | 문 villages.onGameTick 458.2ms · 마감 조각 events 288.6ms · 마감 조각 caravan_sync 100.5ms · 문 villages.t1005Flush 64.6ms | 0 / 523.4 |
| 7 | 3 | 1082.2 | 게임 틱 | 문 villages.onGameTick 1081.3ms · 마감 조각 caravan_sync 813.2ms · 길 찾기(path-core 5042건) 250.2ms · 마감 조각 events 200.9ms | 0 / 1082.1 |
| 7 | 4 | 148.5 | 게임 틱 | 문 villages.onGameTick 97.3ms · 마감 조각 life:쉼표 84.4ms · 문 villages.t719ReachPre 23.3ms · 문 villages.t1005Flush 17ms | 0 / 148.5 |
| 7 | 4 | 1285.6 | 게임 틱 | 문 villages.onGameTick 1216ms · 마감 조각 caravan_sync 904.6ms · 길 찾기(path-core 4380건) 275.7ms · 마감 조각 events 185.5ms | 0 / 1285.6 |
| 7 | 5 | 2161.3 | 게임 틱 | 문 villages.onGameTick 2156.4ms · 마감 조각 caravan_sync 1897.6ms · 길 찾기(path-core 9109건) 1219.4ms · 마감 조각 events 188.3ms | 0 / 2161.3 |
| 7 | 6 | 1763.7 | 게임 틱 | 문 villages.onGameTick 1762.8ms · 마감 조각 caravan_sync 1514.5ms · 길 찾기(path-core 7232건) 826.4ms · 마감 조각 events 195.1ms | 0 / 1763.7 |
| 7 | 7 | 2111.7 | 게임 틱 | 문 villages.onGameTick 2111ms · 마감 조각 caravan_sync 1770.9ms · 길 찾기(path-core 8419건) 1215.5ms · 마감 조각 events 242.3ms | 0 / 2111.7 |
| 7 | 8 | 1428.1 | 게임 틱 | 문 villages.onGameTick 1427.5ms · 마감 조각 caravan_sync 1093.5ms · 길 찾기(path-core 5304건) 392.1ms · 마감 조각 events 254.2ms | 0 / 1428.1 |
| 7 | 9 | 1582.2 | 게임 틱 | 문 villages.onGameTick 1581.5ms · 마감 조각 caravan_sync 1310.8ms · 길 찾기(path-core 6833건) 499.3ms · 마감 조각 events 214ms | 0 / 1582.2 |
| 7 | 10 | 1367.4 | 게임 틱 | 문 villages.onGameTick 1366.9ms · 마감 조각 caravan_sync 1144.7ms · 길 찾기(path-core 7482건) 466.5ms · 마감 조각 events 167.3ms | 0 / 1367.4 |
| 7 | 11 | 1350.5 | 게임 틱 | 문 villages.onGameTick 1349.8ms · 마감 조각 caravan_sync 1077.2ms · 길 찾기(path-core 6648건) 402.4ms · 마감 조각 events 175.6ms | 0 / 1350.5 |
| 7 | 12 | 1508.5 | 게임 틱 | 문 villages.onGameTick 1507.8ms · 마감 조각 caravan_sync 1215.3ms · 길 찾기(path-core 6784건) 522.4ms · 마감 조각 events 159.9ms | 0 / 1508.5 |
| 7 | 13 | 2163.4 | 게임 틱 | 문 villages.onGameTick 2162.3ms · 마감 조각 caravan_sync 1856.2ms · 길 찾기(path-core 9795건) 854ms · 마감 조각 events 220.4ms | 0 / 2163.4 |
| 7 | 14 | 1704.1 | 게임 틱 | 문 villages.onGameTick 1702.8ms · 마감 조각 caravan_sync 1444.2ms · 길 찾기(path-core 9567건) 676ms · 마감 조각 events 182.7ms | 0 / 1704.1 |
| 7 | 15 | 1338.2 | 게임 틱 | 문 villages.onGameTick 1337.4ms · 마감 조각 caravan_sync 1045.1ms · 길 찾기(path-core 5248건) 399.9ms · 마감 조각 events 194.9ms | 0 / 1338.2 |
| 7 | 16 | 1620.8 | 게임 틱 | 문 villages.onGameTick 1620.1ms · 마감 조각 caravan_sync 1313.1ms · 길 찾기(path-core 7497건) 526ms · 마감 조각 events 203ms | 0 / 1620.8 |
| 7 | 17 | 1378 | 게임 틱 | 문 villages.onGameTick 1377.2ms · 마감 조각 caravan_sync 1013.3ms · 길 찾기(path-core 5317건) 421.4ms · 마감 조각 events 189.3ms | 0 / 1377.9 |
| 7 | 18 | 1811.2 | 게임 틱 | 문 villages.onGameTick 1810.6ms · 마감 조각 caravan_sync 1345.1ms · 길 찾기(path-core 6901건) 580.9ms · 마감 조각 events 231.9ms | 0 / 1811.2 |
| 7 | 19 | 1816.4 | 게임 틱 | 문 villages.onGameTick 1815.8ms · 마감 조각 caravan_sync 1243.9ms · 길 찾기(path-core 7127건) 509.4ms · 마감 조각 terr 232.6ms | 0 / 1816.4 |
| 7 | 20 | 1814.2 | 게임 틱 | 문 villages.onGameTick 1813.3ms · 마감 조각 caravan_sync 1089.2ms · 길 찾기(path-core 7172건) 475.3ms · 마감 조각 terr 325.1ms | 0 / 1814.2 |
| 7 | 21 | 1744.7 | 게임 틱 | 문 villages.onGameTick 1744.1ms · 마감 조각 caravan_sync 952.3ms · 길 찾기(path-core 5450건) 444ms · 마감 조각 terr 392.4ms | 0 / 1744.7 |
| 7 | 22 | 2232.3 | 게임 틱 | 문 villages.onGameTick 2231.6ms · 마감 조각 caravan_sync 1330ms · 길 찾기(path-core 6882건) 633ms · 마감 조각 terr 410.1ms | 0 / 2232.3 |
| 7 | 23 | 2175.6 | 게임 틱 | 문 villages.onGameTick 2175ms · 마감 조각 caravan_sync 1174.3ms · 길 찾기(path-core 6796건) 505.5ms · 마감 조각 terr 501.2ms | 0 / 2175.6 |
| 7 | 24 | 2101.7 | 게임 틱 | 문 villages.onGameTick 2094.6ms · 마감 조각 caravan_sync 1306.5ms · 길 찾기(path-core 8121건) 675.5ms · 마감 조각 terr 393.4ms | 0 / 2101.7 |
| 7 | 24 | 152.9 | 게임 틱 | 문 villages.onGameTick 151.9ms | 0 / 152.9 |
| 7 | 25 | 1662.7 | 게임 틱 | 문 villages.onGameTick 1656.8ms · 마감 조각 caravan_sync 875.5ms · 마감 조각 terr 364.8ms · 길 찾기(path-core 5344건) 333.2ms | 0 / 1662.7 |
| 7 | 26 | 2052.3 | 게임 틱 | 문 villages.onGameTick 2043.9ms · 마감 조각 caravan_sync 1186.5ms · 길 찾기(path-core 7264건) 577.4ms · 마감 조각 events 368ms | 0 / 2052.3 |
| 7 | 27 | 1594.5 | 게임 틱 | 문 villages.onGameTick 1583.2ms · 마감 조각 caravan_sync 1006.7ms · 길 찾기(path-core 6239건) 476.3ms · 마감 조각 terr 233.6ms | 0 / 1594.5 |
| 7 | 27 | 111.8 | 게임 틱 | 문 villages.deferLate 109.4ms · 길 찾기(path-core 2567건) 107.7ms | 0 / 111.8 |
| 7 | 28 | 1684.4 | 게임 틱 | 문 villages.onGameTick 1660.6ms · 마감 조각 caravan_sync 1113.8ms · 길 찾기(path-core 7228건) 573.4ms · 마감 조각 events 217.5ms | 0 / 1684.4 |
| 7 | 29 | 110.7 | 게임 틱 | 문 villages.onGameTick 86.7ms · 마감 조각 life:쉼표 70ms · 문 villages.t719ReachPre 21.5ms | 0 / 110.7 |
| 7 | 29 | 1477.9 | 게임 틱 | 문 villages.onGameTick 1474.8ms · 마감 조각 caravan_sync 916ms · 길 찾기(path-core 5989건) 388.3ms · 마감 조각 events 300.8ms | 0 / 1477.9 |
| 7 | 29 | 114.4 | 게임 틱 | 문 villages.onGameTick 109.4ms · 문 roads.onGameTick 4.2ms | 0 / 114.4 |
| 7 | 30 | 1488.2 | 게임 틱 | 문 villages.onGameTick 1473.4ms · 마감 조각 caravan_sync 1002.8ms · 길 찾기(path-core 7228건) 508.2ms · 마감 조각 events 197.1ms | 0 / 1488.2 |
| 7 | 31 | 1669.9 | 게임 틱 | 문 villages.onGameTick 1666.8ms · 마감 조각 caravan_sync 1158ms · 길 찾기(path-core 6843건) 530.5ms · 마감 조각 events 214.4ms | 0 / 1669.9 |
| 7 | 32 | 2169.2 | 게임 틱 | 문 villages.onGameTick 2162.2ms · 마감 조각 caravan_sync 1522.1ms · 길 찾기(path-core 8000건) 813.5ms · 마감 조각 terr 266.2ms | 0 / 2169.2 |
| 7 | 33 | 112.9 | 게임 틱 | 문 villages.onGameTick 111.4ms · 마감 조각 roads 70.6ms · 마감 조각 econ:head 30.6ms · 마감 조각 life:쉼표 3.6ms | 1.6 / 111.3 |
| 7 | 33 | 1957.2 | 게임 틱 | 문 villages.onGameTick 1950.8ms · 마감 조각 caravan_sync 1252.9ms · 길 찾기(path-core 8005건) 714ms · 마감 조각 terr 295.4ms | 0 / 1957.2 |
| 7 | 34 | 1747.8 | 게임 틱 | 문 villages.onGameTick 1747.2ms · 마감 조각 life:쉼표 1742.8ms | 0 / 1747.8 |
| 7 | 34 | 2097 | 게임 틱 | 문 villages.onGameTick 2096.3ms · 마감 조각 caravan_sync 1310.5ms · 길 찾기(path-core 8096건) 693ms · 마감 조각 events 347.8ms | 0 / 2097 |
| 7 | 35 | 1557.4 | 게임 틱 | 문 villages.onGameTick 1547.4ms · 마감 조각 caravan_sync 841.1ms · 길 찾기(path-core 5886건) 469.7ms · 마감 조각 events 337.9ms | 0 / 1557.3 |
| 7 | 36 | 1847.7 | 게임 틱 | 문 villages.onGameTick 1839.7ms · 마감 조각 caravan_sync 1259.1ms · 길 찾기(path-core 7521건) 675.4ms · 마감 조각 events 245.2ms | 0 / 1847.7 |
| 7 | 37 | 1354.5 | 게임 틱 | 문 villages.onGameTick 1328.6ms · 마감 조각 caravan_sync 744.6ms · 길 찾기(path-core 5509건) 411ms · 마감 조각 terr 208.1ms | 0 / 1354.5 |
| 7 | 38 | 1935.7 | 게임 틱 | 문 villages.onGameTick 1930.5ms · 마감 조각 caravan_sync 1306.3ms · 길 찾기(path-core 8806건) 826ms · 마감 조각 events 231.4ms | 0 / 1935.7 |
| 7 | 39 | 103.6 | 게임 틱 | 문 villages.onGameTick 102.1ms · 마감 조각 roads 67.7ms · 마감 조각 econ:head 23.5ms · 마감 조각 life:쉼표 3.8ms | 0.9 / 102.6 |
| 7 | 39 | 1887.5 | 게임 틱 | 문 villages.onGameTick 1879.7ms · 마감 조각 caravan_sync 1233.5ms · 길 찾기(path-core 7326건) 605.3ms · 마감 조각 terr 243.9ms | 0 / 1887.5 |
| 7 | 40 | 1855.2 | 게임 틱 | 문 villages.onGameTick 1838.1ms · 마감 조각 caravan_sync 1215ms · 길 찾기(path-core 8528건) 737.6ms · 마감 조각 terr 301.1ms | 0 / 1855.2 |
| 7 | 41 | 102.8 | 게임 틱 | 문 villages.onGameTick 101.7ms · 마감 조각 roads 63.5ms · 마감 조각 econ:head 21.5ms · 마감 조각 life:쉼표 7.4ms | 3.4 / 99.5 |
| 7 | 41 | 1502.2 | 게임 틱 | 문 villages.onGameTick 1493.7ms · 마감 조각 caravan_sync 866.8ms · 길 찾기(path-core 5729건) 506.7ms · 마감 조각 events 250.8ms | 0 / 1502.2 |
| 7 | 41 | 103.3 | 게임 틱 | 문 villages.onGameTick 102ms · GC 9.8ms | 0 / 103.3 |
| 7 | 42 | 1607.6 | 게임 틱 | 문 villages.onGameTick 1607ms · 마감 조각 caravan_sync 1045.4ms · 길 찾기(path-core 6830건) 578.4ms · 마감 조각 events 217.6ms | 0 / 1607.6 |
| 7 | 43 | 1298 | 게임 틱 | 문 villages.onGameTick 1285.8ms · 마감 조각 caravan_sync 651.2ms · 길 찾기(path-core 4476건) 326.8ms · 마감 조각 terr 229.3ms | 0 / 1298 |
| 7 | 44 | 1543.4 | 게임 틱 | 문 villages.onGameTick 1535.2ms · 마감 조각 caravan_sync 980.8ms · 길 찾기(path-core 6778건) 527.6ms · 마감 조각 terr 223.6ms | 0 / 1543.4 |
| 7 | 45 | 1338.2 | 게임 틱 | 문 villages.onGameTick 1325.4ms · 마감 조각 caravan_sync 752.2ms · 길 찾기(path-core 5084건) 227.3ms · 마감 조각 terr 225.5ms | 0 / 1338.2 |
| 7 | 46 | 1765.1 | 게임 틱 | 문 villages.onGameTick 1753.2ms · 마감 조각 caravan_sync 958.7ms · 길 찾기(path-core 5980건) 518.3ms · 마감 조각 events 292.9ms | 0 / 1765.1 |
| 7 | 47 | 107.8 | 게임 틱 | 문 villages.onGameTick 102.6ms · 마감 조각 roads 43.4ms · 마감 조각 econ:head 22.7ms · 도적 X.dayTick 20.8ms | 20.8 / 87 |
| 7 | 47 | 1515.9 | 게임 틱 | 문 villages.onGameTick 1497.6ms · 마감 조각 caravan_sync 858.7ms · 길 찾기(path-core 4815건) 582ms · 마감 조각 terr 244.9ms | 0 / 1515.9 |
| 7 | 48 | 1452.9 | 게임 틱 | 문 villages.onGameTick 1425.6ms · 마감 조각 caravan_sync 682.2ms · 마감 조각 terr 317.9ms · 길 찾기(path-core 3736건) 302.5ms | 0 / 1452.9 |
| 7 | 49 | 1364.4 | 게임 틱 | 문 villages.onGameTick 1360.8ms · 마감 조각 caravan_sync 568.1ms · 마감 조각 terr 351.2ms · 마감 조각 events 268.9ms | 0 / 1364.4 |
| 7 | 50 | 1696.1 | 게임 틱 | 문 villages.onGameTick 1687.3ms · 마감 조각 caravan_sync 771.1ms · 길 찾기(path-core 4110건) 354.3ms · 마감 조각 terr 344ms | 0 / 1696.1 |
| 7 | 51 | 107.9 | 게임 틱 | 문 villages.onGameTick 106.2ms · 마감 조각 roads 51.1ms · 마감 조각 econ:head 29.4ms · 마감 조각 bandit 13.4ms | 13.4 / 94.4 |
| 7 | 51 | 1881.8 | 게임 틱 | 문 villages.onGameTick 1874.7ms · 마감 조각 caravan_sync 1018.9ms · 길 찾기(path-core 4800건) 560.7ms · 마감 조각 terr 377.4ms | 0 / 1881.8 |
| 7 | 52 | 2141.8 | 게임 틱 | 문 villages.onGameTick 2136.8ms · 마감 조각 caravan_sync 1364.4ms · 길 찾기(path-core 7107건) 731.6ms · 마감 조각 terr 301.8ms | 0 / 2141.7 |
| 7 | 53 | 1783.5 | 게임 틱 | 문 villages.onGameTick 1775.6ms · 마감 조각 caravan_sync 1129.1ms · 길 찾기(path-core 5493건) 465.7ms · 마감 조각 terr 299.3ms | 0 / 1783.5 |
| 7 | 53 | 232.7 | 게임 틱 | 문 villages.deferLate 231ms · 길 찾기(path-core 7269건) 226.4ms | 0 / 232.7 |
| 7 | 53 | 155.8 | 게임 틱 | 문 villages.deferLate 154.7ms · 길 찾기(path-core 3242건) 151ms | 0 / 155.8 |
| 7 | 54 | 1393.4 | 게임 틱 | 문 villages.onGameTick 1392.5ms · 마감 조각 caravan_sync 567.6ms · 마감 조각 terr 351.9ms · 길 찾기(path-core 3904건) 318.2ms | 0 / 1393.4 |
| 7 | 55 | 115.5 | 게임 틱 | 문 villages.onGameTick 114.1ms · 마감 조각 roads 65ms · 마감 조각 econ:head 27.5ms · 마감 조각 bandit 15.1ms | 15.1 / 100.5 |
| 7 | 55 | 1689.7 | 게임 틱 | 문 villages.onGameTick 1676.9ms · 마감 조각 caravan_sync 678.7ms · 마감 조각 terr 431.5ms · 마감 조각 events 398.6ms | 0 / 1689.7 |
| 7 | 55 | 109.5 | 게임 틱 | 문 villages.deferLate 108.7ms · 길 찾기(path-core 4842건) 106.9ms | 0 / 109.5 |
| 7 | 56 | 1497.2 | 게임 틱 | 문 villages.onGameTick 1485.4ms · 마감 조각 caravan_sync 519.9ms · 마감 조각 events 410.2ms · 마감 조각 terr 367.1ms | 0 / 1497.1 |
| 7 | 56 | 129 | 게임 틱 | 문 villages.onGameTick 127.4ms · GC 15.5ms | 0 / 129 |
| 7 | 57 | 102 | 게임 틱 | 문 villages.onGameTick 100.5ms · 마감 조각 roads 43.9ms · 마감 조각 econ:head 34.8ms · 마감 조각 bandit 15.6ms | 15.6 / 86.4 |
| 7 | 57 | 1436.1 | 게임 틱 | 문 villages.onGameTick 1417ms · 마감 조각 caravan_sync 687ms · 마감 조각 events 308.2ms · 길 찾기(path-core 3670건) 274ms | 0 / 1436.1 |
| 7 | 58 | 1999.6 | 게임 틱 | 문 villages.onGameTick 1990.2ms · 마감 조각 caravan_sync 1099.3ms · 길 찾기(path-core 5111건) 523.5ms · 마감 조각 events 355.3ms | 0 / 1999.6 |
| 7 | 59 | 1487.9 | 게임 틱 | 문 villages.onGameTick 1483.4ms · 마감 조각 caravan_sync 854ms · 길 찾기(path-core 4191건) 460.7ms · 마감 조각 terr 243.5ms | 0 / 1487.9 |
| 7 | 59 | 121.8 | 게임 틱 | 문 villages.onGameTick 120.6ms · GC 6.7ms | 0 / 121.8 |
| 7 | 60 | 1336 | 게임 틱 | 문 villages.onGameTick 1332.4ms · 마감 조각 caravan_sync 672.6ms · 길 찾기(path-core 4772건) 355.4ms · 마감 조각 events 256.4ms | 0 / 1336 |
| 7 | 61 | 1415.5 | 게임 틱 | 문 villages.onGameTick 1408.7ms · 마감 조각 caravan_sync 823.9ms · 길 찾기(path-core 4231건) 478.7ms · 마감 조각 events 285.8ms | 0 / 1415.5 |
| 7 | 62 | 1411.1 | 게임 틱 | 문 villages.onGameTick 1410.4ms · 마감 조각 caravan_sync 692.8ms · 길 찾기(path-core 4064건) 349.2ms · 마감 조각 events 266.6ms | 0 / 1411.1 |
| 7 | 63 | 117 | 게임 틱 | 문 villages.onGameTick 115.7ms · 마감 조각 roads 71ms · 마감 조각 econ:head 19.5ms · 마감 조각 bandit 18.9ms | 18.9 / 98.1 |
| 7 | 63 | 1752.5 | 게임 틱 | 문 villages.onGameTick 1746.2ms · 마감 조각 caravan_sync 823.5ms · 길 찾기(path-core 4493건) 418.8ms · 마감 조각 events 330.1ms | 0 / 1752.5 |
| 7 | 64 | 1322.1 | 게임 틱 | 문 villages.onGameTick 1321.3ms · 마감 조각 caravan_sync 714.5ms · 길 찾기(path-core 4612건) 322.3ms · 마감 조각 events 251.5ms | 0 / 1322.1 |
| 7 | 65 | 1054 | 게임 틱 | 문 villages.onGameTick 1048.7ms · 마감 조각 caravan_sync 450.5ms · 마감 조각 events 241.3ms · 마감 조각 terr 211.1ms | 0 / 1054 |
| 7 | 66 | 1475.6 | 게임 틱 | 문 villages.onGameTick 1474.9ms · 마감 조각 caravan_sync 753.2ms · 길 찾기(path-core 3317건) 401.3ms · 마감 조각 terr 279.6ms | 0 / 1475.6 |
| 7 | 67 | 1309.4 | 게임 틱 | 문 villages.onGameTick 1287.8ms · 마감 조각 caravan_sync 518.9ms · 마감 조각 events 275.1ms · 마감 조각 terr 253.4ms | 0 / 1309.4 |
| 7 | 67 | 2248.3 | 게임 틱 | 문 roads.onGameTick 2247.7ms | 0 / 2248.3 |
| 7 | 68 | 1563.4 | 게임 틱 | 문 villages.onGameTick 1559ms · 마감 조각 caravan_sync 788.4ms · 길 찾기(path-core 4294건) 357.5ms · 마감 조각 events 337.4ms | 0 / 1563.4 |
| 7 | 68 | 103.4 | 게임 틱 | 문 villages.onGameTick 102.2ms | 0 / 103.4 |
| 7 | 68 | 137.6 | 게임 틱 | 문 villages.deferLate 136.8ms · 길 찾기(path-core 3772건) 134.3ms | 0 / 137.6 |
| 7 | 69 | 1152.6 | 게임 틱 | 문 villages.onGameTick 1151.8ms · 마감 조각 caravan_sync 524ms · 길 찾기(path-core 2361건) 296.1ms · 마감 조각 terr 258.9ms | 0 / 1152.6 |
| 7 | 70 | 1172.4 | 게임 틱 | 문 villages.onGameTick 1151.5ms · 마감 조각 caravan_sync 647.4ms · 길 찾기(path-core 3304건) 291.3ms · 마감 조각 events 244ms | 0 / 1172.4 |
| 7 | 71 | 1049.2 | 게임 틱 | 문 villages.onGameTick 1040.6ms · 마감 조각 caravan_sync 496ms · 길 찾기(path-core 2237건) 289ms · 마감 조각 events 241.6ms | 0 / 1049.2 |
| 7 | 72 | 1310.1 | 게임 틱 | 문 villages.onGameTick 1309.5ms · 마감 조각 caravan_sync 616.6ms · 길 찾기(path-core 2728건) 340.8ms · 마감 조각 terr 303.5ms | 0 / 1310.1 |
| 7 | 72 | 116.7 | 게임 틱 | 문 villages.deferLate 115.9ms · 길 찾기(path-core 1930건) 114.6ms | 0 / 116.7 |
| 7 | 73 | 1015.1 | 게임 틱 | 문 villages.onGameTick 1014.3ms · 마감 조각 caravan_sync 416.4ms · 마감 조각 events 315.7ms · 길 찾기(path-core 2099건) 155.7ms | 0 / 1015.1 |
| 7 | 73 | 118.2 | 게임 틱 | 문 villages.onGameTick 117.4ms | 0 / 118.2 |
| 7 | 74 | 1316.2 | 게임 틱 | 문 villages.onGameTick 1294.9ms · 마감 조각 caravan_sync 642.2ms · 길 찾기(path-core 3532건) 300.3ms · 마감 조각 events 268.3ms | 0 / 1316.2 |
| 7 | 75 | 814.4 | 게임 틱 | 문 villages.onGameTick 813.7ms · 마감 조각 events 237.3ms · 마감 조각 caravan_sync 221ms · 마감 조각 terr 154.3ms | 0 / 814.4 |
| 7 | 76 | 1228.7 | 게임 틱 | 문 villages.onGameTick 1219.9ms · 마감 조각 caravan_sync 619.1ms · 길 찾기(path-core 3000건) 297ms · 마감 조각 events 249.5ms | 0 / 1228.6 |
| 7 | 77 | 1729.2 | 게임 틱 | 문 villages.onGameTick 1724.5ms · 마감 조각 caravan_sync 1024.1ms · 길 찾기(path-core 4538건) 498.2ms · 마감 조각 terr 271.1ms | 0 / 1729.1 |
| 7 | 77 | 100.8 | 게임 틱 | 문 villages.onGameTick 100ms · GC 9ms | 0 / 100.8 |
| 7 | 78 | 1961.8 | 게임 틱 | 문 villages.onGameTick 1961ms · 마감 조각 caravan_sync 1222.1ms · 길 찾기(path-core 5595건) 616.1ms · 마감 조각 events 239.5ms | 0 / 1961.8 |
| 7 | 79 | 1397.4 | 게임 틱 | 문 villages.onGameTick 1390.4ms · 마감 조각 caravan_sync 753.1ms · 길 찾기(path-core 4599건) 347.1ms · 마감 조각 terr 232.3ms | 0 / 1397.4 |
| 7 | 80 | 1505.1 | 게임 틱 | 문 villages.onGameTick 1498ms · 마감 조각 caravan_sync 767.3ms · 마감 조각 events 477.4ms · 길 찾기(path-core 3931건) 381.3ms | 0 / 1505.1 |
| 7 | 80 | 100.3 | 게임 틱 | 문 villages.onGameTick 97.5ms · GC 3.3ms | 0 / 100.3 |
| 7 | 81 | 100.6 | 게임 틱 | 문 villages.onGameTick 98ms · 마감 조각 roads 56.4ms · 마감 조각 econ:head 23.1ms · 마감 조각 bandit 8.7ms | 8.7 / 92 |
| 7 | 81 | 1176.7 | 게임 틱 | 문 villages.onGameTick 1173ms · 마감 조각 caravan_sync 631.4ms · 길 찾기(path-core 3806건) 333.8ms · 마감 조각 events 302.3ms | 0 / 1176.7 |
| 7 | 82 | 1303.4 | 게임 틱 | 문 villages.onGameTick 1300ms · 마감 조각 caravan_sync 647.9ms · 마감 조각 events 328.4ms · 길 찾기(path-core 3566건) 323.6ms | 0 / 1303.4 |
| 7 | 82 | 121.9 | 게임 틱 | 문 villages.onGameTick 120.6ms · GC 10.7ms | 0 / 121.9 |
| 7 | 83 | 1053.3 | 게임 틱 | 문 villages.onGameTick 1047.6ms · 마감 조각 caravan_sync 559ms · 마감 조각 events 229.2ms · 길 찾기(path-core 2473건) 182.5ms | 0.1 / 1053.2 |
| 7 | 84 | 1023.8 | 게임 틱 | 문 villages.onGameTick 1021.1ms · 마감 조각 caravan_sync 499.7ms · 길 찾기(path-core 3024건) 257.3ms · 마감 조각 events 242.5ms | 0 / 1023.7 |
| 7 | 84 | 115.9 | 게임 틱 | 문 villages.onGameTick 114.4ms · GC 3.6ms | 0 / 115.9 |
| 7 | 85 | 108.6 | 게임 틱 | 문 villages.onGameTick 101.2ms · 마감 조각 roads 52.3ms · 마감 조각 econ:head 21.8ms · 마감 조각 bandit 19.7ms | 19.7 / 88.9 |
| 7 | 85 | 1247.3 | 게임 틱 | 문 villages.onGameTick 1234.6ms · 마감 조각 caravan_sync 447.2ms · 마감 조각 events 350.7ms · 길 찾기(path-core 2245건) 246.4ms | 0 / 1247.3 |
| 7 | 86 | 1567 | 게임 틱 | 문 villages.onGameTick 1562ms · 마감 조각 caravan_sync 840.3ms · 길 찾기(path-core 3858건) 399.5ms · 마감 조각 events 345.4ms | 0 / 1567 |
| 7 | 86 | 105.4 | 게임 틱 | 문 villages.deferLate 104.2ms · 길 찾기(path-core 1983건) 102.8ms | 0 / 105.4 |
| 7 | 87 | 1211.6 | 게임 틱 | 문 villages.onGameTick 1204.6ms · 마감 조각 caravan_sync 652.2ms · 길 찾기(path-core 4366건) 358.7ms · 마감 조각 events 210.2ms | 0 / 1211.6 |
| 7 | 88 | 1384.8 | 게임 틱 | 문 villages.onGameTick 1383.7ms · 마감 조각 caravan_sync 517.9ms · 마감 조각 events 429.8ms · 마감 조각 terr 286.8ms | 0 / 1384.8 |
| 7 | 88 | 106.8 | 게임 틱 | 문 villages.onGameTick 99.8ms · 문 roads.onGameTick 6.2ms | 0 / 106.8 |
| 7 | 89 | 1111.7 | 게임 틱 | 문 villages.onGameTick 1098.1ms · 마감 조각 caravan_sync 392.3ms · 마감 조각 events 304.8ms · 마감 조각 terr 200.5ms | 0 / 1111.7 |
| 7 | 89 | 160.4 | 게임 틱 | 문 villages.deferLate 158.9ms · 길 찾기(path-core 4820건) 156.2ms | 0 / 160.4 |
| 7 | 90 | 1542.2 | 게임 틱 | 문 villages.onGameTick 1535.7ms · 마감 조각 caravan_sync 850.2ms · 길 찾기(path-core 3510건) 455.7ms · 마감 조각 events 235.4ms | 0 / 1542.2 |
| 7 | 91 | 1215.6 | 게임 틱 | 문 villages.onGameTick 1211.1ms · 마감 조각 caravan_sync 557.6ms · 마감 조각 events 271.8ms · 길 찾기(path-core 3009건) 229.6ms | 0 / 1215.6 |
| 7 | 92 | 108.8 | 게임 틱 | GC 108.2ms | 0 / 108.8 |
| 7 | 92 | 1539.7 | 게임 틱 | 문 villages.onGameTick 1538.9ms · 마감 조각 caravan_sync 801.1ms · 길 찾기(path-core 4632건) 435.1ms · 마감 조각 events 265.4ms | 0 / 1539.7 |
| 7 | 92 | 1343.4 | 게임 틱 | 문 villages.onGameTick 1341.2ms | 0 / 1343.4 |
| 7 | 92 | 107.4 | 게임 틱 | 문 villages.onGameTick 106ms · GC 10.7ms | 0 / 107.4 |
| 7 | 93 | 1581.7 | 게임 틱 | 문 villages.onGameTick 1574.1ms · 마감 조각 caravan_sync 906.7ms · 길 찾기(path-core 4366건) 495.2ms · 마감 조각 events 279.3ms | 0 / 1581.6 |
| 7 | 94 | 1364.9 | 게임 틱 | 문 villages.onGameTick 1364.3ms · 마감 조각 caravan_sync 471.2ms · 마감 조각 events 447.5ms · 마감 조각 terr 288.8ms | 0 / 1364.8 |
| 7 | 95 | 1017.3 | 게임 틱 | 문 villages.onGameTick 1011.3ms · 마감 조각 terr 303.1ms · 마감 조각 events 252.5ms · 마감 조각 caravan_sync 247.9ms | 0 / 1017.3 |
| 7 | 96 | 1260.5 | 게임 틱 | 문 villages.onGameTick 1255.1ms · 마감 조각 caravan_sync 613.5ms · 길 찾기(path-core 3512건) 320.8ms · 마감 조각 events 294.4ms | 0 / 1260.5 |
| 7 | 96 | 100.9 | 게임 틱 | 문 villages.onGameTick 99.8ms · GC 6.6ms | 0 / 100.9 |
| 7 | 96 | 117.2 | 게임 틱 | 문 villages.deferLate 116.5ms · 길 찾기(path-core 2200건) 115.4ms | 0 / 117.2 |
| 7 | 97 | 127.8 | 게임 틱 | 문 villages.onGameTick 126.7ms · 마감 조각 econ:head 73.4ms · 마감 조각 roads 24.7ms · 마감 조각 bandit 16.7ms | 16.7 / 111.1 |
| 7 | 97 | 1210.9 | 게임 틱 | 문 villages.onGameTick 1202.8ms · 마감 조각 caravan_sync 638.8ms · 길 찾기(path-core 3072건) 330ms · 마감 조각 events 233.2ms | 0 / 1210.9 |
| 7 | 97 | 107.3 | 게임 틱 | 문 villages.onGameTick 106.3ms · GC 19.6ms | 0 / 107.3 |
| 7 | 98 | 2478.2 | 게임 틱 | 문 villages.onGameTick 2469.1ms · 마감 조각 caravan_sync 1363ms · 길 찾기(path-core 5326건) 725.1ms · 마감 조각 terr 458.7ms | 0 / 2478.2 |
| 7 | 98 | 120.8 | 게임 틱 | 문 villages.onGameTick 119.2ms · GC 8.7ms | 0 / 120.7 |
| 7 | 98 | 130.7 | 게임 틱 | 문 villages.deferLate 129.8ms · 길 찾기(path-core 4492건) 124.7ms | 0 / 130.7 |
| 7 | 98 | 115.1 | 게임 틱 | 문 villages.deferLate 114.1ms · 길 찾기(path-core 2365건) 111.9ms | 0 / 115.1 |
| 7 | 99 | 143.5 | 게임 틱 | 문 villages.onGameTick 141.9ms · 마감 조각 econ:head 66.4ms · 마감 조각 roads 54.9ms · 마감 조각 bandit 11.5ms | 11.5 / 132 |
| 7 | 99 | 1179.5 | 게임 틱 | 문 villages.onGameTick 1173.1ms · 마감 조각 caravan_sync 614.6ms · 길 찾기(path-core 3458건) 342.9ms · 마감 조각 events 249.7ms | 0 / 1179.4 |
| 7 | 99 | 105.2 | 게임 틱 | 문 villages.onGameTick 104.1ms · GC 25.8ms | 0 / 105.2 |
| 7 | 100 | 1049.7 | 게임 틱 | 문 villages.onGameTick 1039.4ms · 마감 조각 caravan_sync 362.8ms · 마감 조각 events 269.6ms · 길 찾기(path-core 2225건) 255.8ms | 0 / 1049.7 |
| 7 | 101 | 108 | 게임 틱 | 문 villages.onGameTick 107ms · 마감 조각 roads 59.2ms · 마감 조각 econ:head 29.9ms · 마감 조각 bandit 12ms | 12 / 96 |
| 7 | 101 | 1500.6 | 게임 틱 | 문 villages.onGameTick 1491.2ms · 마감 조각 caravan_sync 844.8ms · 길 찾기(path-core 5299건) 547.9ms · 마감 조각 events 299.8ms | 0 / 1500.5 |
| 7 | 101 | 123.2 | 게임 틱 | 문 villages.deferLate 122.2ms · 길 찾기(path-core 4552건) 119.9ms | 0 / 123.2 |
| 7 | 101 | 110.9 | 게임 틱 | 문 villages.deferLate 110.2ms · 길 찾기(path-core 3629건) 108.8ms | 0 / 110.9 |
| 7 | 102 | 1720.2 | 게임 틱 | 문 villages.onGameTick 1719ms · 마감 조각 caravan_sync 850.4ms · 길 찾기(path-core 5148건) 439.9ms · 마감 조각 events 281.5ms | 0 / 1720.2 |
| 7 | 102 | 233.5 | 게임 틱 | 문 villages.deferLate 232.3ms · 길 찾기(path-core 6008건) 228.8ms | 0 / 233.5 |
| 7 | 103 | 1932.6 | 게임 틱 | 문 villages.onGameTick 1912.7ms · 마감 조각 caravan_sync 1356.7ms · 길 찾기(path-core 6456건) 745.2ms · 마감 조각 events 272.1ms | 0 / 1932.6 |
| 7 | 103 | 165.3 | 게임 틱 | 문 villages.onGameTick 163.9ms · GC 23.2ms | 0 / 165.3 |
| 7 | 103 | 177.3 | 게임 틱 | 문 villages.deferLate 176.3ms · 길 찾기(path-core 4149건) 168ms · GC 10.3ms | 0 / 177.3 |
| 7 | 103 | 371.2 | 게임 틱 | 문 villages.deferLate 370.1ms · 길 찾기(path-core 11219건) 365.4ms · GC 6.7ms | 0 / 371.2 |
| 7 | 103 | 356.4 | 게임 틱 | 문 villages.deferLate 355.2ms · 길 찾기(path-core 11409건) 350.9ms · GC 3.8ms | 0 / 356.4 |
| 7 | 103 | 143.2 | 게임 틱 | 문 villages.deferLate 142.4ms · 길 찾기(path-core 7181건) 140.1ms | 0 / 143.2 |
| 7 | 104 | 633.2 | 게임 틱 | 문 villages.onGameTick 625.9ms · 마감 조각 events 221.1ms · 마감 조각 terr 191ms · 마감 조각 econ:caravan 74.8ms | 0 / 633.2 |
| 7 | 104 | 112.3 | 게임 틱 | 문 villages.onGameTick 110.8ms · GC 9.3ms | 0 / 112.3 |
| 7 | 105 | 109.6 | 게임 틱 | 문 villages.onGameTick 107.4ms · 마감 조각 roads 60.7ms · 마감 조각 econ:head 21.2ms · 마감 조각 bandit 17ms | 17 / 92.6 |
| 7 | 105 | 1083 | 게임 틱 | 문 villages.onGameTick 1076.5ms · 마감 조각 caravan_sync 449.6ms · 마감 조각 events 236.4ms · 길 찾기(path-core 2296건) 229.2ms | 0 / 1083 |
| 7 | 106 | 1165.9 | 게임 틱 | 문 villages.onGameTick 1161.1ms · 마감 조각 caravan_sync 533.3ms · 길 찾기(path-core 3019건) 248.6ms · 마감 조각 events 226.1ms | 0 / 1165.9 |
| 7 | 107 | 1271.7 | 게임 틱 | 문 villages.onGameTick 1265.2ms · 마감 조각 caravan_sync 617.3ms · 길 찾기(path-core 2903건) 393.9ms · 마감 조각 events 275.3ms | 0 / 1271.7 |
| 7 | 107 | 107.3 | 게임 틱 | 문 villages.onGameTick 106.1ms · GC 9.4ms | 0 / 107.3 |
| 7 | 108 | 1292.6 | 게임 틱 | 문 villages.onGameTick 1284.7ms · 마감 조각 caravan_sync 607ms · 길 찾기(path-core 3793건) 356.9ms · 마감 조각 events 240.6ms | 0 / 1292.6 |
| 7 | 109 | 1245 | 게임 틱 | 문 villages.onGameTick 1241.3ms · 마감 조각 caravan_sync 576.4ms · 마감 조각 events 302.3ms · 길 찾기(path-core 3080건) 298.5ms | 0 / 1245 |
| 7 | 109 | 170.7 | 게임 틱 | 문 villages.onGameTick 169.5ms · GC 37.9ms | 0 / 170.7 |
| 7 | 110 | 2138.7 | 게임 틱 | 문 villages.onGameTick 2137.9ms · 마감 조각 caravan_sync 1426.8ms · 길 찾기(path-core 7146건) 1160.9ms · 마감 조각 terr 269ms | 0 / 2138.7 |
| 7 | 110 | 1042.3 | 게임 틱 | 문 villages.onGameTick 1041.2ms | 0 / 1042.3 |
| 7 | 111 | 1198.9 | 게임 틱 | 문 villages.onGameTick 1191.5ms · 마감 조각 caravan_sync 508.3ms · 마감 조각 events 378.8ms · 길 찾기(path-core 2608건) 277.1ms | 0 / 1198.9 |
| 7 | 111 | 113.9 | 게임 틱 | 문 villages.onGameTick 113.2ms · GC 25.1ms | 0 / 113.9 |
| 7 | 112 | 1216.1 | 게임 틱 | 문 villages.onGameTick 1200.8ms · 마감 조각 events 445.8ms · 마감 조각 caravan_sync 344.4ms · 길 찾기(path-core 2351건) 176.2ms | 0 / 1216.1 |
| 7 | 113 | 1427.6 | 게임 틱 | 문 villages.onGameTick 1426.8ms · 마감 조각 caravan_sync 854.9ms · 길 찾기(path-core 5145건) 393.3ms · 마감 조각 events 242.5ms | 0 / 1427.6 |
| 7 | 113 | 115.3 | 게임 틱 | 문 villages.deferLate 114.5ms · 길 찾기(path-core 4408건) 112.3ms | 0 / 115.3 |
| 7 | 114 | 1222.3 | 게임 틱 | 문 villages.onGameTick 1216.8ms · 마감 조각 caravan_sync 493ms · 마감 조각 events 277.1ms · 길 찾기(path-core 1769건) 236.5ms | 0 / 1222.2 |
| 7 | 114 | 111.5 | 게임 틱 | 문 villages.onGameTick 110.3ms · GC 12.3ms | 0 / 111.5 |
| 7 | 114 | 133.3 | 게임 틱 | 문 villages.deferLate 131.8ms · 길 찾기(path-core 3520건) 129.6ms | 0 / 133.3 |
| 7 | 115 | 1237.6 | 게임 틱 | 문 villages.onGameTick 1237ms · 마감 조각 caravan_sync 523.7ms · 마감 조각 events 301.4ms · 길 찾기(path-core 2442건) 273.5ms | 0 / 1237.6 |
| 7 | 115 | 140.8 | 게임 틱 | 문 villages.onGameTick 139.4ms · GC 27.5ms | 0 / 140.8 |
| 7 | 116 | 1285.4 | 게임 틱 | 문 villages.onGameTick 1275.9ms · 마감 조각 caravan_sync 390.8ms · 마감 조각 events 301.5ms · 마감 조각 terr 298.9ms | 0 / 1285.4 |
| 7 | 116 | 101.5 | 게임 틱 | 문 villages.deferLate 100.7ms · 길 찾기(path-core 4698건) 98.8ms | 0 / 101.5 |
| 7 | 117 | 109.3 | 게임 틱 | 문 villages.onGameTick 108ms · 마감 조각 roads 48.1ms · 마감 조각 econ:head 36.6ms · 마감 조각 bandit 14.2ms | 14.2 / 95.1 |
| 7 | 117 | 2014.5 | 게임 틱 | 문 villages.onGameTick 2009.2ms · 마감 조각 caravan_sync 1193.8ms · 길 찾기(path-core 6205건) 644.3ms · 마감 조각 events 443.1ms | 0 / 2014.4 |
| 7 | 117 | 110.6 | 게임 틱 | 문 villages.onGameTick 109.4ms · GC 25.8ms | 0 / 110.6 |
| 7 | 118 | 1083.7 | 게임 틱 | 문 villages.onGameTick 1079.8ms · 마감 조각 events 373.4ms · 마감 조각 terr 233.7ms · 마감 조각 econ:caravan 213.1ms | 0 / 1083.7 |
| 7 | 119 | 496.2 | 게임 틱 | 문 villages.onGameTick 494.8ms · 마감 조각 bandit 449.7ms · 도적 X.dayTick 449.7ms · 도적 daily 438.8ms | 449.7 / 46.4 |
| 7 | 119 | 1549.7 | 게임 틱 | 문 villages.onGameTick 1539.1ms · 마감 조각 caravan_sync 792ms · 길 찾기(path-core 4901건) 557.1ms · 마감 조각 events 325.5ms | 0 / 1549.7 |
| 7 | 119 | 102.2 | 게임 틱 | 문 villages.onGameTick 100.7ms · GC 17.8ms | 0 / 102.2 |
| 7 | 119 | 130 | 게임 틱 | 문 villages.deferLate 129.3ms · 길 찾기(path-core 3258건) 127.2ms | 0 / 130 |
| 7 | 119 | 215.5 | 게임 틱 | 문 villages.deferLate 214.9ms · 길 찾기(path-core 4689건) 209.1ms · GC 7.8ms | 0 / 215.5 |
| 7 | 120 | 877.6 | 게임 틱 | 문 villages.onGameTick 872.9ms · 마감 조각 terr 231.1ms · 마감 조각 events 223.2ms · 마감 조각 econ:caravan 184ms | 0 / 877.6 |
| 7 | 121 | 1515 | 게임 틱 | 문 villages.onGameTick 1508.5ms · 마감 조각 caravan_sync 786ms · 길 찾기(path-core 4675건) 514.8ms · 마감 조각 events 323.1ms | 0 / 1514.9 |
| 7 | 121 | 138.6 | 게임 틱 | 문 villages.onGameTick 137.1ms · GC 29.1ms | 0 / 138.6 |
| 7 | 121 | 119 | 게임 틱 | 문 villages.deferLate 117.8ms · 길 찾기(path-core 3206건) 115.2ms | 0 / 119 |
| 7 | 121 | 121.6 | 게임 틱 | 문 villages.deferLate 120.4ms · 길 찾기(path-core 4103건) 118.5ms | 0 / 121.6 |
| 7 | 122 | 1045.8 | 게임 틱 | 문 villages.onGameTick 1042.1ms · 마감 조각 terr 333.8ms · 마감 조각 caravan_sync 241.6ms · 마감 조각 events 236.4ms | 0 / 1045.8 |
| 7 | 122 | 106.9 | 게임 틱 | 문 villages.onGameTick 105.6ms · GC 23.3ms | 0 / 106.9 |
| 7 | 123 | 1566.7 | 게임 틱 | 문 villages.onGameTick 1553.4ms · 마감 조각 caravan_sync 760.3ms · 길 찾기(path-core 2163건) 323.8ms · 마감 조각 terr 316ms | 0 / 1566.7 |
| 7 | 123 | 122.3 | 게임 틱 | 문 villages.onGameTick 120.8ms · GC 25.9ms | 0 / 122.3 |
| 7 | 123 | 116 | 게임 틱 | 문 villages.deferLate 115.1ms · 길 찾기(path-core 3686건) 113.6ms · GC 3.8ms | 0 / 116 |
| 7 | 124 | 156.3 | 게임 틱 | 문 villages.onGameTick 154.5ms · 마감 조각 bandit 113.4ms · 도적 X.dayTick 113.4ms · 도적 daily 105.9ms | 113.4 / 42.8 |
| 7 | 124 | 1443.3 | 게임 틱 | 문 villages.onGameTick 1438.9ms · 마감 조각 caravan_sync 724.7ms · 길 찾기(path-core 3307건) 276.7ms · 마감 조각 terr 265.7ms | 0 / 1443.3 |
| 7 | 124 | 147.9 | 게임 틱 | 문 villages.deferLate 146.9ms · 길 찾기(path-core 5566건) 144.6ms | 0 / 147.9 |
| 7 | 125 | 808.5 | 게임 틱 | 문 villages.onGameTick 800ms · 마감 조각 events 261.2ms · 마감 조각 terr 252.4ms · 마감 조각 caravan_sync 139.9ms | 0 / 808.4 |
| 7 | 125 | 140.6 | 게임 틱 | 문 villages.deferLate 139.7ms · 길 찾기(path-core 7171건) 137.6ms | 0 / 140.6 |
| 7 | 126 | 1169.2 | 게임 틱 | 문 villages.onGameTick 1150.5ms · 마감 조각 terr 331.4ms · 마감 조각 econ:caravan 255ms · 마감 조각 events 253.2ms | 0 / 1169.2 |
| 7 | 127 | 1278.6 | 게임 틱 | 문 villages.onGameTick 1273.1ms · 마감 조각 caravan_sync 531.6ms · 마감 조각 events 343.1ms · 길 찾기(path-core 3812건) 313.6ms | 0.1 / 1278.5 |
| 7 | 127 | 208 | 게임 틱 | 문 villages.deferLate 206.1ms · 길 찾기(path-core 5391건) 203.2ms | 0 / 208 |
| 7 | 128 | 1444.1 | 게임 틱 | 문 villages.onGameTick 1419.7ms · 마감 조각 caravan_sync 448.9ms · 마감 조각 events 366.5ms · 마감 조각 terr 321.5ms | 0 / 1444.1 |
| 7 | 128 | 101.2 | 게임 틱 | 문 villages.onGameTick 99.7ms · GC 7.7ms | 0 / 101.2 |
| 7 | 129 | 1354.8 | 게임 틱 | 문 villages.onGameTick 1347.6ms · 마감 조각 caravan_sync 648.5ms · 길 찾기(path-core 4318건) 378.4ms · 마감 조각 events 315ms | 0 / 1354.8 |
| 7 | 129 | 136.6 | 게임 틱 | 문 villages.onGameTick 135.4ms · GC 33.7ms | 0 / 136.6 |
| 7 | 130 | 1315.8 | 게임 틱 | 문 villages.onGameTick 1309ms · 마감 조각 caravan_sync 636.6ms · 길 찾기(path-core 3780건) 303.7ms · 마감 조각 events 241.6ms | 0 / 1315.7 |
| 7 | 131 | 1506.8 | 게임 틱 | 문 villages.onGameTick 1496.2ms · 마감 조각 caravan_sync 755.5ms · 길 찾기(path-core 3203건) 441.1ms · 마감 조각 events 299.7ms | 0 / 1506.7 |
| 7 | 131 | 114.9 | 게임 틱 | 문 villages.onGameTick 113.4ms · GC 28.4ms | 0 / 114.9 |
| 7 | 132 | 1622 | 게임 틱 | 문 villages.onGameTick 1614.9ms · 마감 조각 caravan_sync 686ms · 길 찾기(path-core 2934건) 360.4ms · 마감 조각 events 350.3ms | 0 / 1622 |
| 7 | 132 | 269.8 | 게임 틱 | 문 villages.deferLate 268.6ms · 길 찾기(path-core 6896건) 264.1ms | 0 / 269.8 |
| 7 | 133 | 108.7 | 게임 틱 | 문 villages.onGameTick 105.4ms · 마감 조각 roads 59.1ms · 마감 조각 econ:head 32.4ms · 마감 조각 bandit 7.8ms | 7.8 / 100.9 |
| 7 | 133 | 1792.2 | 게임 틱 | 문 villages.onGameTick 1788.3ms · 마감 조각 caravan_sync 1003.5ms · 길 찾기(path-core 5148건) 585.9ms · 마감 조각 terr 322.6ms | 0 / 1792.2 |
| 7 | 133 | 108 | 게임 틱 | 문 villages.onGameTick 106.8ms · GC 21.3ms | 0 / 108 |
| 7 | 133 | 106.8 | 게임 틱 | 문 villages.deferLate 105.8ms · 길 찾기(path-core 5568건) 101.4ms | 0 / 106.8 |
| 7 | 133 | 211.3 | 게임 틱 | 문 villages.deferLate 210.2ms · 길 찾기(path-core 7214건) 207ms | 0 / 211.3 |
| 7 | 134 | 1522.3 | 게임 틱 | 문 villages.onGameTick 1502.3ms · 마감 조각 caravan_sync 750.8ms · 길 찾기(path-core 3322건) 377.3ms · 마감 조각 events 338.4ms | 0 / 1522.3 |
| 7 | 134 | 171.2 | 게임 틱 | 문 villages.onGameTick 169.9ms · GC 45.9ms | 0 / 171.2 |
| 7 | 135 | 1150.9 | 게임 틱 | 문 villages.onGameTick 1141.7ms · 마감 조각 caravan_sync 410.1ms · 마감 조각 terr 302.7ms · 마감 조각 events 288.5ms | 0 / 1150.9 |
| 7 | 135 | 123.1 | 게임 틱 | 문 villages.onGameTick 121.6ms · GC 28.1ms | 0 / 123.1 |
| 7 | 136 | 1190.2 | 게임 틱 | 문 villages.onGameTick 1189.3ms · 마감 조각 caravan_sync 506.9ms · 길 찾기(path-core 3529건) 328.9ms · 마감 조각 events 259.8ms | 0 / 1190.2 |
| 7 | 137 | 1576 | 게임 틱 | 문 villages.onGameTick 1575ms · 마감 조각 caravan_sync 715.6ms · 길 찾기(path-core 3263건) 385.8ms · 마감 조각 events 363.6ms | 0 / 1576 |
| 7 | 137 | 105.2 | 게임 틱 | 문 villages.onGameTick 103.6ms · GC 7.1ms | 0 / 105.2 |
| 7 | 137 | 167 | 게임 틱 | 문 villages.deferLate 165.7ms · 길 찾기(path-core 4079건) 162.9ms | 0 / 167 |
| 7 | 137 | 129.9 | 게임 틱 | 문 villages.deferLate 128.8ms · 길 찾기(path-core 3178건) 126.9ms | 0 / 129.9 |
| 7 | 138 | 1689.9 | 게임 틱 | 문 villages.onGameTick 1677.3ms · 마감 조각 caravan_sync 810.5ms · 길 찾기(path-core 4694건) 405.3ms · 마감 조각 events 333.5ms | 0 / 1689.9 |
| 7 | 139 | 106.8 | 게임 틱 | 문 villages.onGameTick 86.4ms · 마감 조각 roads 45.2ms · 마감 조각 econ:head 20.4ms · 문 roads.onGameTick 19.7ms | 8.4 / 98.5 |
| 7 | 139 | 1523.1 | 게임 틱 | 문 villages.onGameTick 1513.9ms · 마감 조각 caravan_sync 616.9ms · 마감 조각 terr 400.5ms · 길 찾기(path-core 3478건) 373.3ms | 0 / 1523.1 |
| 7 | 139 | 215.5 | 게임 틱 | 문 villages.deferLate 214.2ms · 길 찾기(path-core 6729건) 211ms | 0 / 215.5 |
| 7 | 140 | 1336.6 | 게임 틱 | 문 villages.onGameTick 1327.4ms · 마감 조각 caravan_sync 587.8ms · 길 찾기(path-core 4713건) 326.5ms · 마감 조각 terr 309.1ms | 0 / 1336.6 |
| 7 | 140 | 177 | 게임 틱 | 문 villages.onGameTick 174.6ms · GC 3.9ms | 0 / 177 |
| 7 | 140 | 185.1 | 게임 틱 | 문 villages.deferLate 183.5ms · 길 찾기(path-core 5135건) 180.3ms | 0 / 185.1 |
| 7 | 140 | 107.1 | 게임 틱 | 문 villages.deferLate 106.1ms · 길 찾기(path-core 2808건) 103.5ms | 0 / 107.1 |
| 7 | 141 | 101.3 | 게임 틱 | 문 villages.onGameTick 99ms · 마감 조각 roads 53.6ms · 마감 조각 econ:head 34.3ms · 마감 조각 bandit 4.9ms | 4.9 / 96.4 |
| 7 | 141 | 1792.8 | 게임 틱 | 문 villages.onGameTick 1723.7ms · 마감 조각 caravan_sync 783.6ms · 길 찾기(path-core 4022건) 454.8ms · 마감 조각 events 445.1ms | 0 / 1792.8 |
| 7 | 141 | 526.8 | 게임 틱 | 문 villages.onGameTick 522.4ms · 문 roads.onGameTick 3.9ms | 0 / 526.8 |
| 7 | 141 | 154.7 | 게임 틱 | 문 villages.onGameTick 153.4ms · GC 32.9ms | 0 / 154.7 |
| 7 | 142 | 2002.9 | 게임 틱 | 문 villages.onGameTick 1986.8ms · 마감 조각 caravan_sync 750.7ms · 마감 조각 terr 711.8ms · 길 찾기(path-core 3719건) 392.8ms | 0 / 2002.9 |
| 7 | 142 | 118.1 | 게임 틱 | 문 villages.onGameTick 116.6ms · GC 6.5ms | 0 / 118.1 |
| 7 | 142 | 112 | 게임 틱 | 문 villages.deferLate 111ms · 길 찾기(path-core 3706건) 109.3ms | 0 / 112 |
| 7 | 143 | 185.2 | 게임 틱 | 문 villages.onGameTick 183.9ms · 마감 조각 roads 83.4ms · 마감 조각 bandit 70.4ms · 도적 X.dayTick 70.4ms | 70.4 / 114.8 |
| 7 | 143 | 1798.8 | 게임 틱 | 문 villages.onGameTick 1680.2ms · 마감 조각 caravan_sync 734.2ms · 마감 조각 terr 390.2ms · 길 찾기(path-core 3323건) 382.6ms | 0 / 1798.8 |
| 7 | 143 | 108.5 | 게임 틱 | 문 villages.onGameTick 107.2ms · GC 34ms | 0 / 108.5 |
| 7 | 144 | 1350.4 | 게임 틱 | 문 villages.onGameTick 1349.6ms · 마감 조각 caravan_sync 579.2ms · 마감 조각 terr 320.2ms · 길 찾기(path-core 3160건) 309.8ms | 0 / 1350.4 |
| 7 | 144 | 115.7 | 게임 틱 | 문 villages.onGameTick 113.7ms · GC 9.6ms | 0 / 115.7 |
| 7 | 145 | 1151.7 | 게임 틱 | 문 villages.onGameTick 1146.6ms · 마감 조각 events 571.2ms · 마감 조각 terr 281.3ms · 마감 조각 caravan_sync 135.3ms | 0 / 1151.7 |
| 7 | 145 | 119.7 | 게임 틱 | 문 villages.onGameTick 118.3ms · GC 19.3ms | 0 / 119.7 |
| 7 | 145 | 125.2 | 게임 틱 | 문 villages.deferLate 124ms · 길 찾기(path-core 3188건) 121.9ms | 0 / 125.2 |
| 7 | 146 | 1512.1 | 게임 틱 | 문 villages.onGameTick 1488.7ms · 마감 조각 events 452.2ms · 마감 조각 terr 423.1ms · 마감 조각 caravan_sync 394.7ms | 0 / 1512.1 |
| 7 | 146 | 109.3 | 게임 틱 | 문 villages.deferLate 108.3ms · 길 찾기(path-core 2988건) 106.5ms | 0 / 109.3 |
| 7 | 147 | 1343.9 | 게임 틱 | 문 villages.onGameTick 1339.6ms · 마감 조각 caravan_sync 544.8ms · 마감 조각 terr 314.6ms · 길 찾기(path-core 3305건) 295.8ms | 0 / 1343.9 |
| 7 | 147 | 150.7 | 게임 틱 | 문 villages.deferLate 149.1ms · 길 찾기(path-core 4338건) 146.7ms | 0 / 150.7 |
| 7 | 148 | 1070.2 | 게임 틱 | 문 villages.onGameTick 1065.8ms · 마감 조각 terr 419.8ms · 마감 조각 events 302ms · 마감 조각 wx 122.8ms | 0 / 1070.2 |
| 7 | 149 | 1448.1 | 게임 틱 | 문 villages.onGameTick 1431ms · 마감 조각 terr 554.5ms · 마감 조각 caravan_sync 346.8ms · 길 찾기(path-core 1857건) 229.8ms | 0 / 1448.1 |
| 7 | 150 | 1723.1 | 게임 틱 | 문 villages.onGameTick 1664.7ms · 마감 조각 caravan_sync 581.3ms · 마감 조각 terr 513.1ms · 길 찾기(path-core 2937건) 330.5ms | 0 / 1723.1 |
| 7 | 151 | 1285.6 | 게임 틱 | 문 villages.onGameTick 1276ms · 마감 조각 terr 419.7ms · 마감 조각 caravan_sync 401.4ms · 마감 조각 events 261.2ms | 0 / 1285.6 |
| 7 | 151 | 117.7 | 게임 틱 | 문 villages.deferLate 116.4ms · 길 찾기(path-core 3855건) 114.4ms | 0 / 117.7 |
| 7 | 152 | 1046.9 | 게임 틱 | 문 villages.onGameTick 1045.6ms · 마감 조각 terr 399.8ms · 마감 조각 events 265.6ms · 마감 조각 econ:caravan 121.3ms | 0 / 1046.9 |
| 7 | 152 | 115.8 | 게임 틱 | 문 villages.onGameTick 114.6ms · GC 15.6ms | 0 / 115.8 |
| 7 | 153 | 1780.2 | 게임 틱 | 문 villages.onGameTick 1756.4ms · 마감 조각 caravan_sync 873ms · 길 찾기(path-core 5742건) 596.4ms · 마감 조각 terr 448.7ms | 0 / 1780.2 |
| 7 | 153 | 131.4 | 게임 틱 | 문 villages.deferLate 130.2ms · 길 찾기(path-core 4453건) 127.6ms | 0 / 131.4 |
| 7 | 154 | 1794.5 | 게임 틱 | 문 villages.onGameTick 1788.4ms · 마감 조각 caravan_sync 640.1ms · 마감 조각 terr 591.4ms · 길 찾기(path-core 2479건) 367.8ms | 0 / 1794.5 |
| 7 | 155 | 1754.6 | 게임 틱 | 문 villages.onGameTick 1749.1ms · 마감 조각 caravan_sync 712.1ms · 마감 조각 terr 500.5ms · 길 찾기(path-core 3453건) 350.7ms | 0 / 1754.6 |
| 7 | 156 | 2098.8 | 게임 틱 | 문 villages.onGameTick 2066.7ms · 마감 조각 caravan_sync 1205.4ms · 길 찾기(path-core 5835건) 685.8ms · 마감 조각 terr 395.1ms | 0 / 2098.8 |
| 7 | 157 | 1274.6 | 게임 틱 | 문 villages.onGameTick 1239.8ms · 마감 조각 caravan_sync 418.1ms · 마감 조각 terr 377.5ms · 마감 조각 events 275.7ms | 0 / 1274.5 |
| 7 | 157 | 134.3 | 게임 틱 | 문 villages.onGameTick 132.7ms · GC 19.2ms | 0 / 134.3 |
| 7 | 158 | 1815.2 | 게임 틱 | 문 villages.onGameTick 1813.1ms · 마감 조각 caravan_sync 632.4ms · 마감 조각 terr 512.2ms · 마감 조각 events 367.2ms | 0 / 1815.2 |
| 7 | 159 | 2686.9 | 게임 틱 | 문 villages.onGameTick 2657.5ms · 마감 조각 events 1766.8ms · 마감 조각 terr 460.9ms · 마감 조각 caravan_sync 195.2ms | 0 / 2686.9 |
| 7 | 160 | 1568.2 | 게임 틱 | 문 villages.onGameTick 1562.9ms · 마감 조각 caravan_sync 550.8ms · 마감 조각 terr 444.7ms · 마감 조각 events 353.6ms | 0 / 1568.2 |
| 7 | 161 | 1147.1 | 게임 틱 | 문 villages.onGameTick 1146.3ms · 마감 조각 terr 360.5ms · 마감 조각 events 327.5ms · 마감 조각 caravan_sync 218ms | 0 / 1147.1 |
| 7 | 162 | 1369.8 | 게임 틱 | 문 villages.onGameTick 1360.9ms · 마감 조각 caravan_sync 498.1ms · 마감 조각 terr 352ms · 마감 조각 events 313ms | 0 / 1369.8 |
| 7 | 163 | 1707.7 | 게임 틱 | 문 villages.onGameTick 1702ms · 마감 조각 caravan_sync 621.8ms · 마감 조각 events 501ms · 마감 조각 terr 391.9ms | 0 / 1707.7 |
| 7 | 163 | 177.1 | 게임 틱 | 문 villages.deferLate 173.9ms · 길 찾기(path-core 3924건) 171ms | 0 / 177.1 |
| 7 | 164 | 885.3 | 게임 틱 | 문 villages.onGameTick 859.4ms · 마감 조각 terr 340.8ms · 마감 조각 events 216.9ms · 마감 조각 caravan_sync 117.8ms | 0 / 885.3 |
| 7 | 165 | 1275.6 | 게임 틱 | 문 villages.onGameTick 1242.1ms · 마감 조각 caravan_sync 440.9ms · 마감 조각 terr 360.2ms · 길 찾기(path-core 2803건) 297.9ms | 0 / 1275.6 |
| 7 | 165 | 149 | 게임 틱 | 문 villages.onGameTick 147.6ms · GC 13.9ms | 0 / 149 |
| 7 | 165 | 117.5 | 게임 틱 | 문 villages.deferLate 116.7ms · 길 찾기(path-core 4955건) 114.7ms | 0 / 117.5 |
| 7 | 166 | 1429.3 | 게임 틱 | 문 villages.onGameTick 1424.4ms · 마감 조각 events 456.5ms · 마감 조각 terr 443.8ms · 마감 조각 caravan_sync 314.3ms | 0 / 1429.3 |
| 7 | 167 | 1719.5 | 게임 틱 | 문 villages.onGameTick 1718.8ms · 마감 조각 terr 663.5ms · 마감 조각 caravan_sync 448.3ms · 마감 조각 events 309.8ms | 0 / 1719.5 |
| 7 | 167 | 107.9 | 게임 틱 | 문 villages.onGameTick 107.2ms · GC 19.7ms | 0 / 107.8 |
| 7 | 167 | 103.9 | 게임 틱 | 문 villages.deferLate 98.6ms · 길 찾기(path-core 2593건) 96.9ms · GC 4.4ms | 0 / 103.9 |
| 7 | 168 | 1328.9 | 게임 틱 | 문 villages.onGameTick 1321.5ms · 마감 조각 caravan_sync 495.5ms · 마감 조각 terr 345.1ms · 길 찾기(path-core 1976건) 287.7ms | 0 / 1328.9 |
| 7 | 169 | 1404 | 게임 틱 | 문 villages.onGameTick 1397.1ms · 마감 조각 caravan_sync 565.8ms · 마감 조각 terr 348.2ms · 마감 조각 events 303.5ms | 0 / 1404 |
| 7 | 169 | 103.3 | 게임 틱 | 문 villages.deferLate 96.8ms · 길 찾기(path-core 2879건) 95.4ms · 문 villages.onGameTick 5.9ms · GC 5.8ms | 0 / 103.3 |
| 7 | 170 | 1264.7 | 게임 틱 | 문 villages.onGameTick 1247.3ms · 마감 조각 caravan_sync 488.7ms · 마감 조각 terr 310.2ms · 마감 조각 events 268.9ms | 0 / 1264.6 |
| 7 | 171 | 1629.1 | 게임 틱 | 문 villages.onGameTick 1615.6ms · 마감 조각 caravan_sync 723.2ms · 마감 조각 terr 467.9ms · 길 찾기(path-core 3219건) 272.5ms | 0 / 1629.1 |
| 7 | 171 | 143.4 | 게임 틱 | 문 villages.deferLate 142.2ms · 길 찾기(path-core 4350건) 139.8ms | 0 / 143.4 |
| 7 | 172 | 1568.9 | 게임 틱 | 문 villages.onGameTick 1567ms · 마감 조각 caravan_sync 549.2ms · 마감 조각 events 429.8ms · 마감 조각 terr 378.8ms | 0 / 1568.9 |
| 7 | 173 | 1217.2 | 게임 틱 | 문 villages.onGameTick 1216.5ms · 마감 조각 terr 406.3ms · 마감 조각 caravan_sync 401.6ms · 마감 조각 events 221.7ms | 0 / 1217.2 |
| 7 | 174 | 1517 | 게임 틱 | 문 villages.onGameTick 1510.7ms · 마감 조각 caravan_sync 558.8ms · 마감 조각 terr 404.3ms · 마감 조각 events 363.7ms | 0 / 1517 |
| 7 | 175 | 1208.7 | 게임 틱 | 문 villages.onGameTick 1197.1ms · 마감 조각 terr 404.3ms · 마감 조각 events 287ms · 마감 조각 caravan_sync 267.5ms | 0 / 1208.7 |
| 7 | 176 | 1640.5 | 게임 틱 | 문 villages.onGameTick 1634.2ms · 마감 조각 caravan_sync 600.3ms · 마감 조각 terr 487.5ms · 길 찾기(path-core 2543건) 330.2ms | 0 / 1640.5 |
| 7 | 176 | 114.2 | 게임 틱 | 문 villages.deferLate 113.1ms · 길 찾기(path-core 3393건) 110.9ms | 0 / 114.2 |
| 7 | 177 | 1315.3 | 게임 틱 | 문 villages.onGameTick 1301.1ms · 마감 조각 terr 406.8ms · 마감 조각 caravan_sync 351.3ms · 마감 조각 events 343.2ms | 0 / 1315.3 |
| 7 | 178 | 1201 | 게임 틱 | 문 villages.onGameTick 1195.1ms · 마감 조각 terr 416.8ms · 마감 조각 events 337.3ms · 마감 조각 caravan_sync 223.9ms | 0 / 1201 |
| 7 | 179 | 1366.8 | 게임 틱 | 문 villages.onGameTick 1358.7ms · 마감 조각 events 536.6ms · 마감 조각 terr 396.8ms · 마감 조각 caravan_sync 129.4ms | 0 / 1366.8 |
| 7 | 180 | 1275 | 게임 틱 | 문 villages.onGameTick 1269.3ms · 마감 조각 terr 498.9ms · 마감 조각 events 290.3ms · 마감 조각 caravan_sync 278.8ms | 0 / 1275 |
| 7 | 181 | 957 | 게임 틱 | 문 villages.onGameTick 946.1ms · 마감 조각 terr 375.5ms · 마감 조각 events 264.2ms · 마감 조각 caravan_sync 134.9ms | 0 / 957 |
| 7 | 182 | 1372.4 | 게임 틱 | 문 villages.onGameTick 1364.6ms · 마감 조각 caravan_sync 499.5ms · 마감 조각 terr 436.1ms · 마감 조각 events 242.6ms | 0 / 1372.4 |
| 7 | 182 | 106.5 | 게임 틱 | 문 villages.deferLate 105.7ms · 길 찾기(path-core 3704건) 104.4ms | 0 / 106.5 |
| 7 | 183 | 1414.6 | 게임 틱 | 문 villages.onGameTick 1409.6ms · 마감 조각 caravan_sync 555.7ms · 마감 조각 terr 394ms · 마감 조각 events 289.8ms | 0 / 1414.6 |
| 7 | 184 | 1165 | 게임 틱 | 문 villages.onGameTick 1150.9ms · 마감 조각 terr 395.4ms · 마감 조각 caravan_sync 283ms · 마감 조각 events 241.8ms | 0 / 1165 |
| 7 | 185 | 122.2 | 게임 틱 | 문 villages.onGameTick 120.9ms · 마감 조각 econ:head 68.8ms · 마감 조각 roads 25.9ms · 마감 조각 bandit 15.8ms | 15.8 / 106.5 |
| 7 | 185 | 1108.2 | 게임 틱 | 문 villages.onGameTick 1095.6ms · 마감 조각 caravan_sync 343.7ms · 마감 조각 terr 341.6ms · 마감 조각 events 243.7ms | 0 / 1108.2 |
| 7 | 186 | 1488.9 | 게임 틱 | 문 villages.onGameTick 1484.3ms · 마감 조각 caravan_sync 477.4ms · 마감 조각 terr 433ms · 마감 조각 events 382.7ms | 0 / 1488.9 |
| 7 | 187 | 969.2 | 게임 틱 | 문 villages.onGameTick 960.1ms · 마감 조각 terr 376.9ms · 마감 조각 events 246.2ms · 마감 조각 caravan_sync 175.3ms | 0.1 / 969.1 |
| 7 | 188 | 1408.3 | 게임 틱 | 문 villages.onGameTick 1395.9ms · 마감 조각 terr 505.3ms · 마감 조각 caravan_sync 362.6ms · 마감 조각 events 341.9ms | 0 / 1408.3 |
| 7 | 189 | 1045.5 | 게임 틱 | 문 villages.onGameTick 1039.6ms · 마감 조각 terr 443.4ms · 마감 조각 events 270.6ms · 마감 조각 wx 127.9ms | 0 / 1045.5 |
| 7 | 189 | 108.7 | 게임 틱 | 문 villages.onGameTick 107.5ms · GC 10.8ms | 0 / 108.6 |
| 7 | 190 | 989.2 | 게임 틱 | 문 villages.onGameTick 979.1ms · 마감 조각 terr 440ms · 마감 조각 events 258.3ms · 마감 조각 wx 101.6ms | 0 / 989.1 |
| 7 | 191 | 109.9 | 게임 틱 | 문 villages.onGameTick 105.6ms · pairSync(bandits.js:811) 98.1ms · 마감 조각 bandit 64.1ms · 도적 X.dayTick 64ms | 64.1 / 45.9 |
| 7 | 191 | 1219.8 | 게임 틱 | 문 villages.onGameTick 1212.7ms · 마감 조각 caravan_sync 457.5ms · 마감 조각 terr 350.9ms · 길 찾기(path-core 2461건) 326.8ms | 0 / 1219.7 |
| 7 | 192 | 1135.9 | 게임 틱 | 문 villages.onGameTick 1111.7ms · 마감 조각 events 404.7ms · 마감 조각 terr 363.6ms · 마감 조각 caravan_sync 168.5ms | 0 / 1135.9 |
| 7 | 193 | 772.4 | 게임 틱 | 문 villages.onGameTick 764.5ms · 마감 조각 terr 328.3ms · 마감 조각 events 229.5ms · 마감 조각 wx 93.4ms | 0 / 772.4 |
| 7 | 193 | 110.8 | 게임 틱 | 문 villages.onGameTick 109.5ms · GC 23ms | 0 / 110.8 |
| 7 | 194 | 990.4 | 게임 틱 | 문 villages.onGameTick 972.4ms · 마감 조각 terr 405.4ms · 마감 조각 events 253.8ms · 마감 조각 caravan_sync 142.9ms | 0 / 990.3 |
| 7 | 195 | 113.8 | 게임 틱 | 문 villages.onGameTick 112.5ms · 마감 조각 roads 50.6ms · 마감 조각 econ:head 31.1ms · 마감 조각 bandit 23.8ms | 23.8 / 90 |
| 7 | 195 | 1121.2 | 게임 틱 | 문 villages.onGameTick 1109.4ms · 마감 조각 terr 500.7ms · 마감 조각 events 222.1ms · 마감 조각 wx 128.5ms | 0 / 1121.2 |
| 7 | 195 | 102.7 | 게임 틱 | 문 villages.onGameTick 94.5ms · GC 17.3ms · 문 roads.onGameTick 7.2ms | 0 / 102.7 |
| 7 | 196 | 1132.6 | 게임 틱 | 문 villages.onGameTick 1127.9ms · 마감 조각 terr 485.9ms · 마감 조각 events 229.8ms · 마감 조각 caravan_sync 204.7ms | 0 / 1132.6 |
| 7 | 196 | 101.2 | 게임 틱 | 문 villages.deferLate 100.2ms · 길 찾기(path-core 3350건) 98.2ms | 0 / 101.2 |
| 7 | 196 | 143.1 | 게임 틱 | 문 villages.deferLate 142.2ms · 길 찾기(path-core 4708건) 139.2ms | 0 / 143.1 |
| 7 | 197 | 1169.8 | 게임 틱 | 문 villages.onGameTick 1155.3ms · 마감 조각 terr 401.8ms · 마감 조각 caravan_sync 272.8ms · 마감 조각 events 252.6ms | 0 / 1169.8 |
| 7 | 198 | 1021.3 | 게임 틱 | 문 villages.onGameTick 1012ms · 마감 조각 terr 400.8ms · 마감 조각 events 252.2ms · 마감 조각 caravan_sync 138.1ms | 0 / 1021.3 |
| 7 | 198 | 100.7 | 게임 틱 | 문 villages.onGameTick 99.2ms · GC 5.3ms | 0 / 100.7 |
| 7 | 199 | 1070.5 | 게임 틱 | 문 villages.onGameTick 1031ms · 마감 조각 terr 394.9ms · 마감 조각 events 315.8ms · 마감 조각 wx 160ms | 0 / 1070.5 |
| 7 | 199 | 173.1 | 게임 틱 | 문 villages.onGameTick 171.5ms · GC 8.7ms | 0 / 173.1 |

### 가장 긴 일 열 개

| seed | day | ms | 일 주인 | 원인(큰 몫 순) | 도적 몫 / 나머지 ms |
|---|---|---|---|---|---|
| 7 | 0 | 7067.9 | 게임 틱 | 문 villages.deferLate 6951.8ms · GC 117.5ms · 문 villages.t719ReachPre 15ms · 문 villages.t750CastPre 9.1ms | 0.1 / 7067.9 |
| 7 | 159 | 2686.9 | 게임 틱 | 문 villages.onGameTick 2657.5ms · 마감 조각 events 1766.8ms · 마감 조각 terr 460.9ms · 마감 조각 caravan_sync 195.2ms | 0 / 2686.9 |
| 7 | 98 | 2478.2 | 게임 틱 | 문 villages.onGameTick 2469.1ms · 마감 조각 caravan_sync 1363ms · 길 찾기(path-core 5326건) 725.1ms · 마감 조각 terr 458.7ms | 0 / 2478.2 |
| 7 | 67 | 2248.3 | 게임 틱 | 문 roads.onGameTick 2247.7ms | 0 / 2248.3 |
| 7 | 22 | 2232.3 | 게임 틱 | 문 villages.onGameTick 2231.6ms · 마감 조각 caravan_sync 1330ms · 길 찾기(path-core 6882건) 633ms · 마감 조각 terr 410.1ms | 0 / 2232.3 |
| 7 | 23 | 2175.6 | 게임 틱 | 문 villages.onGameTick 2175ms · 마감 조각 caravan_sync 1174.3ms · 길 찾기(path-core 6796건) 505.5ms · 마감 조각 terr 501.2ms | 0 / 2175.6 |
| 7 | 32 | 2169.2 | 게임 틱 | 문 villages.onGameTick 2162.2ms · 마감 조각 caravan_sync 1522.1ms · 길 찾기(path-core 8000건) 813.5ms · 마감 조각 terr 266.2ms | 0 / 2169.2 |
| 7 | 13 | 2163.4 | 게임 틱 | 문 villages.onGameTick 2162.3ms · 마감 조각 caravan_sync 1856.2ms · 길 찾기(path-core 9795건) 854ms · 마감 조각 events 220.4ms | 0 / 2163.4 |
| 7 | 5 | 2161.3 | 게임 틱 | 문 villages.onGameTick 2156.4ms · 마감 조각 caravan_sync 1897.6ms · 길 찾기(path-core 9109건) 1219.4ms · 마감 조각 events 188.3ms | 0 / 2161.3 |
| 7 | 52 | 2141.8 | 게임 틱 | 문 villages.onGameTick 2136.8ms · 마감 조각 caravan_sync 1364.4ms · 길 찾기(path-core 7107건) 731.6ms · 마감 조각 terr 301.8ms | 0 / 2141.7 |

## 시드 42

- 게임 틱 359685개(귀가 센 날 201줄 · 마지막 날 200) · 33ms 넘음 1898 · 100ms 넘음 287 · 가장 긴 게임 틱 6679.7ms
- `routePts` 부름 12801 · **전체 재조립(서명 바뀜/표본 null) 1회**(귀가 한 줄씩 남긴 것 0)
- 한 틱 가장 많이 판 길(A* 캐시 미스) **0** · 한 틱 routePts 가장 긴 **0 ms**
- 대조 `pairSync`: 부름 201 · 한 번 최대 38.2 ms · 한 번 최대 캐시 미스 0
- **틱 밖(프로세스를 띄운 직후 · 10날 마디 첫 부름) routePts 재조립** 1회: [day 0 · 94256.4ms · getRoute 1275 · 미스 1275 · first]

틱 안 재조립 줄(day · routePts ms · getRoute 수 · 미스 수 · 왜 · 부른 자리):

| day | ms | getRoute | 미스(A*) | 왜 | 늘어난 마을 | 사라진 마을 | 부른 자리 |
|---|---|---|---|---|---|---|---|

### 100 ms 넘는 일 전부

| seed | day | ms | 일 주인 | 원인(큰 몫 순) | 도적 몫 / 나머지 ms |
|---|---|---|---|---|---|
| 42 | 0 | 1031.3 | zone.js:5144 | GC 21.6ms | 0 / 1031.3 |
| 42 | 0 | 507.4 | zone.js:2567 | (귀가 못 가른 몫) | 0 / 507.4 |
| 42 | 0 | 6679.7 | 게임 틱 | 문 villages.deferLate 6560.3ms · 문 villages.t719ReachPre 31.2ms · GC 18ms · 문 villages.t750CastPre 11.6ms | 0.1 / 6679.6 |
| 42 | 1 | 130.1 | 게임 틱 | 문 villages.onGameTick 129.7ms · 마감 조각 life:쉼표 117.8ms · 마감 조각 econ:vil 9.5ms | 0 / 130.1 |
| 42 | 1 | 102.9 | 게임 틱 | 문 villages.onGameTick 102.1ms · 마감 조각 life:쉼표 91.7ms · 마감 조각 econ:vil 8ms | 0 / 102.9 |
| 42 | 1 | 1217.4 | 게임 틱 | 문 villages.onGameTick 1172.1ms · 마감 조각 caravan_sync 600.1ms · 마감 조각 events 413.8ms · 길 찾기(path-core 2605건) 158.9ms | 0 / 1217.4 |
| 42 | 2 | 539.1 | 게임 틱 | 문 villages.onGameTick 453.2ms · 마감 조각 events 275ms · 마감 조각 caravan_sync 94.3ms · 문 villages.t1005Flush 85.1ms | 0 / 539.1 |
| 42 | 3 | 1069.4 | 게임 틱 | 문 villages.onGameTick 1068.3ms · 마감 조각 caravan_sync 839.1ms · 길 찾기(path-core 5042건) 257.1ms · 마감 조각 events 156.7ms | 0 / 1069.4 |
| 42 | 4 | 114.2 | 게임 틱 | 문 villages.onGameTick 97.9ms · 마감 조각 life:쉼표 88.6ms · 문 villages.t1005Flush 9.6ms · 마감 조각 econ:vil 6.8ms | 0 / 114.2 |
| 42 | 4 | 1389.1 | 게임 틱 | 문 villages.onGameTick 1325.8ms · 마감 조각 caravan_sync 1101.2ms · 길 찾기(path-core 4713건) 413.9ms · 마감 조각 events 158.7ms | 0 / 1389.1 |
| 42 | 5 | 2173.6 | 게임 틱 | 문 villages.onGameTick 2172.9ms · 마감 조각 caravan_sync 1913.5ms · 길 찾기(path-core 9381건) 1247.2ms · 마감 조각 events 193.4ms | 0 / 2173.6 |
| 42 | 6 | 1841.2 | 게임 틱 | 문 villages.onGameTick 1840.5ms · 마감 조각 caravan_sync 1596.5ms · 길 찾기(path-core 7047건) 739.7ms · 마감 조각 events 188.8ms | 0 / 1841.2 |
| 42 | 7 | 2030.5 | 게임 틱 | 문 villages.onGameTick 2029.7ms · 마감 조각 caravan_sync 1715.1ms · 길 찾기(path-core 8171건) 1138.2ms · 마감 조각 events 221.4ms | 0 / 2030.5 |
| 42 | 8 | 1567 | 게임 틱 | 문 villages.onGameTick 1566.3ms · 마감 조각 caravan_sync 1319.7ms · 길 찾기(path-core 5688건) 421.3ms · 마감 조각 events 185.1ms | 0 / 1567 |
| 42 | 9 | 1749.9 | 게임 틱 | 문 villages.onGameTick 1749ms · 마감 조각 caravan_sync 1422.4ms · 길 찾기(path-core 7295건) 474.9ms · 마감 조각 events 228.4ms | 0 / 1749.9 |
| 42 | 10 | 1611.1 | 게임 틱 | 문 villages.onGameTick 1610.4ms · 마감 조각 caravan_sync 1336.8ms · 길 찾기(path-core 8438건) 546.2ms · 마감 조각 events 209ms | 0 / 1611.1 |
| 42 | 11 | 1263.3 | 게임 틱 | 문 villages.onGameTick 1262.2ms · 마감 조각 caravan_sync 1019.3ms · 길 찾기(path-core 5933건) 395.9ms · 마감 조각 events 158.8ms | 0 / 1263.3 |
| 42 | 12 | 1657.3 | 게임 틱 | 문 villages.onGameTick 1655.5ms · 마감 조각 caravan_sync 1340.2ms · 길 찾기(path-core 7056건) 525.4ms · 마감 조각 events 200.3ms | 0 / 1657.3 |
| 42 | 13 | 1645.3 | 게임 틱 | 문 villages.onGameTick 1644.4ms · 마감 조각 caravan_sync 1408.3ms · 길 찾기(path-core 8370건) 584.7ms · 마감 조각 events 167.7ms | 0 / 1645.2 |
| 42 | 14 | 1895.7 | 게임 틱 | 문 villages.onGameTick 1894.4ms · 마감 조각 caravan_sync 1525.2ms · 길 찾기(path-core 8871건) 647ms · 마감 조각 events 190.3ms | 0 / 1895.7 |
| 42 | 15 | 1662.4 | 게임 틱 | 문 villages.onGameTick 1661ms · 마감 조각 caravan_sync 1376.3ms · 길 찾기(path-core 6799건) 431.6ms · 마감 조각 events 190.6ms | 0 / 1662.4 |
| 42 | 15 | 103.6 | 게임 틱 | 문 villages.onGameTick 102.2ms · GC 12.1ms | 0 / 103.6 |
| 42 | 16 | 1945.1 | 게임 틱 | 문 villages.onGameTick 1943.7ms · 마감 조각 caravan_sync 1656ms · 길 찾기(path-core 9739건) 719.1ms · 마감 조각 events 217.5ms | 0 / 1945.1 |
| 42 | 17 | 2584.7 | 게임 틱 | 문 villages.onGameTick 2583.9ms · 마감 조각 caravan_sync 2225.2ms · 길 찾기(path-core 11967건) 1593.9ms · 마감 조각 events 177.4ms | 0 / 2584.7 |
| 42 | 18 | 1593.3 | 게임 틱 | 문 villages.onGameTick 1592.5ms · 마감 조각 caravan_sync 1112.5ms · 길 찾기(path-core 6589건) 435.9ms · 마감 조각 events 175.5ms | 0 / 1593.3 |
| 42 | 19 | 2044.2 | 게임 틱 | 문 villages.onGameTick 2043.5ms · 마감 조각 caravan_sync 1416.2ms · 길 찾기(path-core 7251건) 896.7ms · 마감 조각 events 186.8ms | 0 / 2044.2 |
| 42 | 20 | 2560.4 | 게임 틱 | 문 villages.onGameTick 2559.6ms · 마감 조각 caravan_sync 1806.9ms · 길 찾기(path-core 12069건) 850.4ms · 마감 조각 terr 309.4ms | 0 / 2560.4 |
| 42 | 20 | 156.9 | 게임 틱 | 문 villages.deferLate 156.2ms · 길 찾기(path-core 7531건) 153.4ms | 0 / 156.9 |
| 42 | 20 | 112.5 | 게임 틱 | 문 villages.deferLate 111.2ms · 길 찾기(path-core 5855건) 109.1ms | 0 / 112.5 |
| 42 | 20 | 115.3 | 게임 틱 | 문 villages.deferLate 114.7ms · 길 찾기(path-core 4958건) 112.6ms | 0 / 115.3 |
| 42 | 21 | 1898.2 | 게임 틱 | 문 villages.onGameTick 1897.4ms · 마감 조각 caravan_sync 1099ms · 길 찾기(path-core 6149건) 477.4ms · 마감 조각 terr 354.8ms | 0 / 1898.2 |
| 42 | 22 | 2286.3 | 게임 틱 | 문 villages.onGameTick 2285.6ms · 마감 조각 caravan_sync 1503.5ms · 길 찾기(path-core 8297건) 690.1ms · 마감 조각 terr 399.3ms | 0 / 2286.2 |
| 42 | 23 | 2253.5 | 게임 틱 | 문 villages.onGameTick 2252.8ms · 마감 조각 caravan_sync 1254.6ms · 길 찾기(path-core 6857건) 559.3ms · 마감 조각 terr 523.9ms | 0 / 2253.5 |
| 42 | 24 | 2222.4 | 게임 틱 | 문 villages.onGameTick 2209.7ms · 마감 조각 caravan_sync 1234.3ms · 길 찾기(path-core 7481건) 684.4ms · 마감 조각 terr 450.9ms | 0 / 2222.4 |
| 42 | 25 | 1856.4 | 게임 틱 | 문 villages.onGameTick 1855.7ms · 마감 조각 caravan_sync 1054.8ms · 길 찾기(path-core 6299건) 487.4ms · 마감 조각 terr 372.7ms | 0 / 1856.4 |
| 42 | 26 | 2007.4 | 게임 틱 | 문 villages.onGameTick 2000.4ms · 마감 조각 caravan_sync 1081.7ms · 길 찾기(path-core 6011건) 514.6ms · 마감 조각 terr 438.3ms | 0 / 2007.4 |
| 42 | 26 | 104.2 | 게임 틱 | 문 villages.deferLate 103.6ms · 길 찾기(path-core 4698건) 101.5ms | 0 / 104.2 |
| 42 | 27 | 1639 | 게임 틱 | 문 villages.onGameTick 1627.5ms · 마감 조각 caravan_sync 940.5ms · 길 찾기(path-core 7095건) 465.8ms · 마감 조각 terr 298.7ms | 0 / 1639 |
| 42 | 28 | 1819.8 | 게임 틱 | 문 villages.onGameTick 1815.8ms · 마감 조각 caravan_sync 1099.8ms · 길 찾기(path-core 7126건) 541ms · 마감 조각 events 325.3ms | 0 / 1819.8 |
| 42 | 29 | 1613.3 | 게임 틱 | 문 villages.onGameTick 1608.8ms · 마감 조각 caravan_sync 1144.4ms · 길 찾기(path-core 7482건) 530.2ms · 마감 조각 events 209ms | 0 / 1613.3 |
| 42 | 30 | 1620.9 | 게임 틱 | 문 villages.onGameTick 1617.5ms · 마감 조각 caravan_sync 1107ms · 길 찾기(path-core 7617건) 598ms · 마감 조각 events 219.9ms | 0 / 1620.9 |
| 42 | 30 | 105.6 | 게임 틱 | 문 villages.deferLate 104.9ms · 길 찾기(path-core 3602건) 103.7ms · GC 5.1ms | 0 / 105.6 |
| 42 | 31 | 132.1 | 게임 틱 | 문 villages.onGameTick 131ms · 마감 조각 roads 101.2ms · GC 18.9ms · 마감 조각 econ:head 17.7ms | 1.5 / 130.6 |
| 42 | 31 | 1120.6 | 게임 틱 | 문 villages.onGameTick 1113.8ms · 마감 조각 caravan_sync 636.3ms · 길 찾기(path-core 4312건) 279.9ms · 마감 조각 events 204.9ms | 0 / 1120.6 |
| 42 | 32 | 1543 | 게임 틱 | 문 villages.onGameTick 1539.5ms · 마감 조각 caravan_sync 1033.7ms · 길 찾기(path-core 5098건) 502.7ms · 마감 조각 events 216.9ms | 0 / 1543 |
| 42 | 33 | 1573.6 | 게임 틱 | 문 villages.onGameTick 1569.5ms · 마감 조각 caravan_sync 1015.6ms · 길 찾기(path-core 5731건) 555.1ms · 마감 조각 terr 217.6ms | 0 / 1573.6 |
| 42 | 34 | 1597.1 | 게임 틱 | 문 villages.onGameTick 1584.7ms · 마감 조각 caravan_sync 1044.4ms · 길 찾기(path-core 5836건) 537.4ms · 마감 조각 events 229.4ms | 0 / 1597.1 |
| 42 | 34 | 1780.7 | 게임 틱 | 문 villages.onGameTick 1778ms | 0 / 1780.7 |
| 42 | 35 | 1603.7 | 게임 틱 | 문 villages.onGameTick 1592.6ms · 마감 조각 caravan_sync 972.7ms · 길 찾기(path-core 5427건) 507.6ms · 마감 조각 events 288.6ms | 0 / 1603.7 |
| 42 | 36 | 1710.8 | 게임 틱 | 문 villages.onGameTick 1667.8ms · 마감 조각 caravan_sync 1017.1ms · 길 찾기(path-core 7761건) 595.8ms · 마감 조각 events 259.5ms | 0 / 1710.8 |
| 42 | 37 | 1498.5 | 게임 틱 | 문 villages.onGameTick 1490ms · 마감 조각 caravan_sync 910.2ms · 길 찾기(path-core 5727건) 516.2ms · 마감 조각 terr 209.1ms | 0 / 1498.5 |
| 42 | 38 | 1592 | 게임 틱 | 문 villages.onGameTick 1574.1ms · 마감 조각 caravan_sync 890.1ms · 길 찾기(path-core 6040건) 438.8ms · 마감 조각 terr 304.8ms | 0 / 1592 |
| 42 | 39 | 1257.4 | 게임 틱 | 문 villages.onGameTick 1256ms · 마감 조각 caravan_sync 563.8ms · 마감 조각 events 291.7ms · 마감 조각 terr 262.2ms | 0 / 1257.4 |
| 42 | 40 | 1609.1 | 게임 틱 | 문 villages.onGameTick 1592.2ms · 마감 조각 caravan_sync 876.8ms · 길 찾기(path-core 5612건) 506ms · 마감 조각 events 335.9ms | 0 / 1609.1 |
| 42 | 41 | 1596.3 | 게임 틱 | 문 villages.onGameTick 1591.1ms · 마감 조각 caravan_sync 975.4ms · 길 찾기(path-core 6367건) 456.8ms · 마감 조각 events 277.5ms | 0 / 1596.3 |
| 42 | 42 | 1198.2 | 게임 틱 | 문 villages.onGameTick 1196.9ms · 마감 조각 caravan_sync 561.6ms · 길 찾기(path-core 3796건) 255.8ms · 마감 조각 terr 234.4ms | 0 / 1198.2 |
| 42 | 43 | 1752.3 | 게임 틱 | 문 villages.onGameTick 1744.5ms · 마감 조각 caravan_sync 1159.6ms · 길 찾기(path-core 6717건) 512.6ms · 마감 조각 terr 237.4ms | 0 / 1752.3 |
| 42 | 44 | 1650.8 | 게임 틱 | 문 villages.onGameTick 1644.5ms · 마감 조각 caravan_sync 971.7ms · 길 찾기(path-core 5789건) 467.8ms · 마감 조각 events 272.9ms | 0 / 1650.8 |
| 42 | 45 | 1154 | 게임 틱 | 문 villages.onGameTick 1141.1ms · 마감 조각 caravan_sync 540.5ms · 길 찾기(path-core 3515건) 278.3ms · 마감 조각 terr 251.5ms | 0 / 1154 |
| 42 | 46 | 1267.6 | 게임 틱 | 문 villages.onGameTick 1267ms · 마감 조각 caravan_sync 625.8ms · 길 찾기(path-core 4479건) 341.4ms · 마감 조각 terr 264.2ms | 0 / 1267.6 |
| 42 | 47 | 1333.3 | 게임 틱 | 문 villages.onGameTick 1332.6ms · 마감 조각 caravan_sync 742.5ms · 길 찾기(path-core 4157건) 394.4ms · 마감 조각 events 228ms | 0 / 1333.3 |
| 42 | 48 | 1546.3 | 게임 틱 | 문 villages.onGameTick 1527.5ms · 마감 조각 caravan_sync 993ms · 길 찾기(path-core 6288건) 487.5ms · 마감 조각 events 197ms | 0 / 1546.3 |
| 42 | 49 | 1274.3 | 게임 틱 | 문 villages.onGameTick 1273.3ms · 마감 조각 caravan_sync 632.5ms · 길 찾기(path-core 4562건) 297.3ms · 마감 조각 events 253ms | 0 / 1274.3 |
| 42 | 50 | 1613.7 | 게임 틱 | 문 villages.onGameTick 1610.4ms · 마감 조각 caravan_sync 998.7ms · 길 찾기(path-core 5012건) 465.5ms · 마감 조각 events 263.1ms | 0 / 1613.7 |
| 42 | 51 | 2009.1 | 게임 틱 | 문 villages.onGameTick 1966.8ms · 마감 조각 caravan_sync 1018.6ms · 길 찾기(path-core 4857건) 419.6ms · 마감 조각 events 413.1ms | 0 / 2009.1 |
| 42 | 51 | 193.6 | 게임 틱 | 문 villages.deferLate 192.1ms · 길 찾기(path-core 5612건) 189ms | 0 / 193.6 |
| 42 | 52 | 1959 | 게임 틱 | 문 villages.onGameTick 1924ms · 마감 조각 caravan_sync 1159.1ms · 길 찾기(path-core 5785건) 561.6ms · 마감 조각 events 327.5ms | 0 / 1959 |
| 42 | 53 | 1506.7 | 게임 틱 | 문 villages.onGameTick 1501.6ms · 마감 조각 caravan_sync 733.4ms · 길 찾기(path-core 3574건) 330.5ms · 마감 조각 terr 305.1ms | 0 / 1506.7 |
| 42 | 54 | 1305.4 | 게임 틱 | 문 villages.onGameTick 1304.6ms · 마감 조각 caravan_sync 680.8ms · 길 찾기(path-core 3614건) 343.8ms · 마감 조각 events 281.1ms | 0 / 1305.4 |
| 42 | 54 | 105.6 | 게임 틱 | 문 villages.t1034Flush 104.6ms · GC 10.7ms | 0 / 105.6 |
| 42 | 55 | 1588 | 게임 틱 | 문 villages.onGameTick 1583.7ms · 마감 조각 caravan_sync 764ms · 길 찾기(path-core 2408건) 361.5ms · 마감 조각 terr 335.4ms | 0 / 1588 |
| 42 | 56 | 1344.9 | 게임 틱 | 문 villages.onGameTick 1343.8ms · 마감 조각 caravan_sync 580.6ms · 길 찾기(path-core 4036건) 341.8ms · 마감 조각 events 333.6ms | 0 / 1344.9 |
| 42 | 57 | 995.9 | 게임 틱 | 문 villages.onGameTick 990.3ms · 마감 조각 caravan_sync 360ms · 마감 조각 events 233.5ms · 길 찾기(path-core 2617건) 232.1ms | 0 / 995.9 |
| 42 | 57 | 125.3 | 게임 틱 | 문 villages.onGameTick 124.2ms · GC 10.5ms | 0 / 125.3 |
| 42 | 58 | 1708.3 | 게임 틱 | 문 villages.onGameTick 1693.5ms · 마감 조각 caravan_sync 1116.5ms · 길 찾기(path-core 6889건) 655.6ms · 마감 조각 events 301.5ms | 0 / 1708.3 |
| 42 | 58 | 118.3 | 게임 틱 | 문 villages.onGameTick 116.3ms · GC 18.6ms | 0 / 118.3 |
| 42 | 59 | 1311.4 | 게임 틱 | 문 villages.onGameTick 1307.9ms · 마감 조각 caravan_sync 557.7ms · 길 찾기(path-core 2932건) 249ms · 마감 조각 events 230.7ms | 0 / 1311.4 |
| 42 | 60 | 2187.9 | 게임 틱 | 문 villages.onGameTick 2187.1ms · 마감 조각 caravan_sync 1440.8ms · 길 찾기(path-core 5246건) 676.7ms · 마감 조각 terr 301.5ms | 0 / 2187.9 |
| 42 | 61 | 1203.3 | 게임 틱 | 문 villages.onGameTick 1196ms · 마감 조각 caravan_sync 461.5ms · 마감 조각 events 281.7ms · 길 찾기(path-core 3333건) 280.6ms | 0 / 1203.3 |
| 42 | 62 | 1162.8 | 게임 틱 | 문 villages.onGameTick 1154.1ms · 마감 조각 caravan_sync 522.7ms · 마감 조각 events 248.8ms · 길 찾기(path-core 3554건) 226.2ms | 0 / 1162.8 |
| 42 | 63 | 1414.4 | 게임 틱 | 문 villages.onGameTick 1413.6ms · 마감 조각 caravan_sync 833ms · 길 찾기(path-core 3962건) 470.9ms · 마감 조각 events 220.8ms | 0 / 1414.4 |
| 42 | 64 | 1475.9 | 게임 틱 | 문 villages.onGameTick 1468.9ms · 마감 조각 caravan_sync 751.6ms · 길 찾기(path-core 4396건) 343.5ms · 마감 조각 terr 286.9ms | 0 / 1475.9 |
| 42 | 65 | 2024.4 | 게임 틱 | 문 villages.onGameTick 2000.4ms · 마감 조각 caravan_sync 1174ms · 길 찾기(path-core 5041건) 606.4ms · 마감 조각 events 437.8ms | 0 / 2024.4 |
| 42 | 65 | 101 | 게임 틱 | 문 villages.onGameTick 99.7ms | 0 / 101 |
| 42 | 65 | 184.4 | 게임 틱 | 문 villages.deferLate 182.8ms · 길 찾기(path-core 4551건) 179ms | 0 / 184.4 |
| 42 | 66 | 759 | 게임 틱 | 문 villages.onGameTick 758.3ms · 마감 조각 caravan_sync 217.6ms · 마감 조각 terr 210.3ms · 마감 조각 events 200.8ms | 0 / 759 |
| 42 | 67 | 982.1 | 게임 틱 | 문 villages.onGameTick 981.4ms · 마감 조각 caravan_sync 293.6ms · 마감 조각 events 279.3ms · 길 찾기(path-core 1335건) 186.2ms | 0 / 982.1 |
| 42 | 68 | 1469.6 | 게임 틱 | 문 villages.onGameTick 1468.6ms · 마감 조각 caravan_sync 802.4ms · 길 찾기(path-core 4526건) 344.8ms · 마감 조각 events 340.4ms | 0 / 1469.6 |
| 42 | 69 | 1295.9 | 게임 틱 | 문 villages.onGameTick 1290.9ms · 마감 조각 caravan_sync 684.7ms · 마감 조각 events 260.3ms · 길 찾기(path-core 2890건) 210.5ms | 0 / 1295.9 |
| 42 | 69 | 117.2 | 게임 틱 | 문 villages.onGameTick 115.4ms · GC 5.7ms | 0 / 117.2 |
| 42 | 70 | 3561.6 | 게임 틱 | 문 villages.onGameTick 3560.5ms · 마감 조각 terr 2518.3ms · 마감 조각 caravan_sync 664.5ms · 길 찾기(path-core 3541건) 329.3ms | 0 / 3561.6 |
| 42 | 70 | 116.8 | 게임 틱 | 문 villages.deferLate 97.3ms · 길 찾기(path-core 3662건) 91ms · 문 roads.onGameTick 18.7ms | 0 / 116.8 |
| 42 | 71 | 1078.1 | 게임 틱 | 문 villages.onGameTick 1068.8ms · 마감 조각 caravan_sync 566.3ms · 마감 조각 events 247.2ms · 길 찾기(path-core 2798건) 239.3ms | 0 / 1078.1 |
| 42 | 71 | 101.7 | 게임 틱 | 문 villages.onGameTick 100.6ms · GC 7.8ms | 0 / 101.6 |
| 42 | 72 | 1374.8 | 게임 틱 | 문 villages.onGameTick 1374.1ms · 마감 조각 caravan_sync 697.5ms · 길 찾기(path-core 2410건) 287ms · 마감 조각 events 249.3ms | 0 / 1374.8 |
| 42 | 73 | 1496.6 | 게임 틱 | 문 villages.onGameTick 1495.9ms · 마감 조각 caravan_sync 660.1ms · 마감 조각 events 318.5ms · 길 찾기(path-core 3251건) 248.8ms | 0 / 1496.6 |
| 42 | 73 | 146.7 | 게임 틱 | 문 villages.t1034Flush 145.3ms · GC 20.8ms | 0 / 146.7 |
| 42 | 74 | 1752.7 | 게임 틱 | 문 villages.onGameTick 1746.8ms · 마감 조각 caravan_sync 1285.4ms · 길 찾기(path-core 6657건) 697.7ms · 마감 조각 events 267.9ms | 0 / 1752.7 |
| 42 | 74 | 111.4 | 게임 틱 | 문 villages.onGameTick 110.2ms · GC 8.7ms | 0 / 111.4 |
| 42 | 75 | 871.4 | 게임 틱 | 문 villages.onGameTick 863.1ms · 마감 조각 events 363.6ms · 마감 조각 caravan_sync 242.5ms · 마감 조각 terr 137.1ms | 0 / 871.4 |
| 42 | 75 | 100.6 | 게임 틱 | 문 villages.deferLate 99.2ms · 길 찾기(path-core 1686건) 96.5ms | 0 / 100.6 |
| 42 | 76 | 102.5 | 게임 틱 | 문 villages.onGameTick 101.6ms · GC 96.5ms | 0 / 102.5 |
| 42 | 76 | 861.3 | 게임 틱 | 문 villages.onGameTick 856.8ms · 마감 조각 caravan_sync 270.4ms · 마감 조각 events 209.4ms · 마감 조각 terr 176.6ms | 0 / 861.3 |
| 42 | 77 | 1485.5 | 게임 틱 | 문 villages.onGameTick 1481.1ms · 마감 조각 caravan_sync 892.3ms · 길 찾기(path-core 6183건) 578.5ms · 마감 조각 events 247.2ms | 0 / 1485.5 |
| 42 | 77 | 145.7 | 게임 틱 | 문 villages.deferLate 144.8ms · 길 찾기(path-core 6238건) 142.4ms | 0 / 145.7 |
| 42 | 77 | 215.1 | 게임 틱 | 문 villages.deferLate 214.2ms · 길 찾기(path-core 6629건) 210.8ms | 0 / 215.1 |
| 42 | 77 | 127.1 | 게임 틱 | 문 villages.deferLate 125.7ms · 길 찾기(path-core 5883건) 123.5ms | 0 / 127.1 |
| 42 | 78 | 1751.2 | 게임 틱 | 문 villages.onGameTick 1750ms · 마감 조각 caravan_sync 1204.6ms · 길 찾기(path-core 5221건) 611.8ms · 마감 조각 events 225.7ms | 0 / 1751.2 |
| 42 | 78 | 105.6 | 게임 틱 | 문 villages.deferLate 104.7ms · 길 찾기(path-core 4501건) 103.1ms | 0 / 105.6 |
| 42 | 79 | 961.8 | 게임 틱 | 문 villages.onGameTick 957.4ms · 마감 조각 caravan_sync 392.5ms · 마감 조각 events 289.6ms · 길 찾기(path-core 2093건) 124.1ms | 0 / 961.8 |
| 42 | 79 | 133.4 | 게임 틱 | 문 villages.deferLate 128.3ms · 길 찾기(path-core 3403건) 126.8ms · GC 7ms | 0 / 133.4 |
| 42 | 80 | 1303.1 | 게임 틱 | 문 villages.onGameTick 1300.7ms · 마감 조각 caravan_sync 813ms · 길 찾기(path-core 4521건) 436.6ms · 마감 조각 events 212.2ms | 0 / 1303.1 |
| 42 | 81 | 1559.4 | 게임 틱 | 문 villages.onGameTick 1553.4ms · 마감 조각 caravan_sync 785.4ms · 길 찾기(path-core 3259건) 320.6ms · 마감 조각 events 311.5ms | 0 / 1559.4 |
| 42 | 82 | 1613 | 게임 틱 | 문 villages.onGameTick 1607.9ms · 마감 조각 caravan_sync 1043.4ms · 길 찾기(path-core 5868건) 485.2ms · 마감 조각 events 282.1ms | 0 / 1613 |
| 42 | 82 | 101.7 | 게임 틱 | 문 villages.deferLate 100.7ms · 길 찾기(path-core 4447건) 99ms | 0 / 101.7 |
| 42 | 82 | 112.8 | 게임 틱 | 문 villages.deferLate 112ms · 길 찾기(path-core 4606건) 110.1ms | 0 / 112.8 |
| 42 | 83 | 1077.2 | 게임 틱 | 문 villages.onGameTick 1072.6ms · 마감 조각 caravan_sync 583.7ms · 길 찾기(path-core 2802건) 309.8ms · 마감 조각 events 229.9ms | 0 / 1077.2 |
| 42 | 83 | 133.2 | 게임 틱 | 문 villages.deferLate 131.9ms · 길 찾기(path-core 3412건) 129.4ms | 0 / 133.2 |
| 42 | 84 | 1676 | 게임 틱 | 문 villages.onGameTick 1672.2ms · 마감 조각 caravan_sync 1119ms · 길 찾기(path-core 6015건) 603.3ms · 마감 조각 events 290.3ms | 0 / 1676 |
| 42 | 85 | 1241.1 | 게임 틱 | 문 villages.onGameTick 1235.9ms · 마감 조각 caravan_sync 559.3ms · 마감 조각 events 343.9ms · 길 찾기(path-core 2883건) 286.7ms | 0 / 1241.1 |
| 42 | 86 | 1615 | 게임 틱 | 문 villages.onGameTick 1613.2ms · 마감 조각 caravan_sync 1112.2ms · 길 찾기(path-core 6912건) 633.7ms · 마감 조각 events 233.5ms | 0 / 1615 |
| 42 | 86 | 112.9 | 게임 틱 | 문 villages.onGameTick 111.6ms · GC 6.1ms | 0 / 112.9 |
| 42 | 87 | 1263.8 | 게임 틱 | 문 villages.onGameTick 1252.8ms · 마감 조각 caravan_sync 653ms · 길 찾기(path-core 3486건) 322.4ms · 마감 조각 events 233ms | 0 / 1263.8 |
| 42 | 87 | 102.7 | 게임 틱 | 문 villages.onGameTick 100.8ms | 0 / 102.7 |
| 42 | 88 | 1274.7 | 게임 틱 | 문 villages.onGameTick 1271ms · 마감 조각 caravan_sync 572.6ms · 마감 조각 events 302.8ms · 길 찾기(path-core 2612건) 255.4ms | 0 / 1274.7 |
| 42 | 89 | 1019.3 | 게임 틱 | 문 villages.onGameTick 1013.5ms · 마감 조각 caravan_sync 526.3ms · 길 찾기(path-core 2432건) 269ms · 마감 조각 events 224ms | 0 / 1019.3 |
| 42 | 90 | 1264.4 | 게임 틱 | 문 villages.onGameTick 1263.6ms · 마감 조각 caravan_sync 721.7ms · 길 찾기(path-core 3846건) 398.7ms · 마감 조각 events 267.6ms | 0 / 1264.4 |
| 42 | 91 | 1356.6 | 게임 틱 | 문 villages.onGameTick 1350.9ms · 마감 조각 caravan_sync 760.7ms · 길 찾기(path-core 4147건) 489.6ms · 마감 조각 events 299.4ms | 0 / 1356.6 |
| 42 | 92 | 1289.6 | 게임 틱 | 문 villages.onGameTick 1289ms · 마감 조각 caravan_sync 578.6ms · 마감 조각 events 440ms · 길 찾기(path-core 2731건) 193.8ms | 0 / 1289.6 |
| 42 | 93 | 735.8 | 게임 틱 | 문 villages.onGameTick 724.1ms · 마감 조각 events 227.8ms · 마감 조각 caravan_sync 220.5ms · 마감 조각 terr 136.9ms | 0 / 735.8 |
| 42 | 94 | 1527.3 | 게임 틱 | 문 villages.onGameTick 1526.6ms · 마감 조각 caravan_sync 990.4ms · 길 찾기(path-core 3591건) 388ms · 마감 조각 events 235.6ms | 0 / 1527.3 |
| 42 | 94 | 148.3 | 게임 틱 | 문 villages.onGameTick 147.7ms · GC 16.6ms | 0 / 148.3 |
| 42 | 94 | 1665.6 | 게임 틱 | 문 roads.onGameTick 1664.8ms | 0 / 1665.6 |
| 42 | 94 | 174.2 | 게임 틱 | 문 villages.deferLate 173.2ms · 길 찾기(path-core 5412건) 170.2ms | 0 / 174.2 |
| 42 | 94 | 123.9 | 게임 틱 | 문 villages.deferLate 121.9ms · 길 찾기(path-core 5075건) 119.6ms · GC 4.1ms | 0 / 123.9 |
| 42 | 95 | 1664.3 | 게임 틱 | 문 villages.onGameTick 1635ms · 마감 조각 caravan_sync 1107.4ms · 길 찾기(path-core 4756건) 586.3ms · 마감 조각 events 248.5ms | 0 / 1664.3 |
| 42 | 96 | 1880.3 | 게임 틱 | 문 villages.onGameTick 1879.6ms · 마감 조각 caravan_sync 1189.4ms · 길 찾기(path-core 5655건) 614.5ms · 마감 조각 events 327.7ms | 0 / 1880.3 |
| 42 | 97 | 1283.4 | 게임 틱 | 문 villages.onGameTick 1271.7ms · 마감 조각 caravan_sync 666.7ms · 길 찾기(path-core 3376건) 274.9ms · 마감 조각 events 239.7ms | 0 / 1283.4 |
| 42 | 98 | 1255.8 | 게임 틱 | 문 villages.onGameTick 1250.6ms · 마감 조각 caravan_sync 683.4ms · 길 찾기(path-core 4299건) 333.2ms · 마감 조각 events 227.7ms | 0 / 1255.8 |
| 42 | 99 | 967.2 | 게임 틱 | 문 villages.onGameTick 957.5ms · 마감 조각 caravan_sync 366.4ms · 길 찾기(path-core 1821건) 228.2ms · 마감 조각 events 222.9ms | 0 / 967.2 |
| 42 | 99 | 107.5 | 게임 틱 | 문 villages.deferLate 98.4ms · 길 찾기(path-core 1875건) 94.6ms · 문 villages.onGameTick 8.2ms | 0 / 107.5 |
| 42 | 100 | 2288.9 | 게임 틱 | 문 villages.onGameTick 2288ms · 마감 조각 caravan_sync 1309.3ms · 길 찾기(path-core 3784건) 547.1ms · 마감 조각 events 320.4ms | 0 / 2288.9 |
| 42 | 100 | 106.2 | 게임 틱 | 문 villages.onGameTick 103.6ms · GC 11.5ms | 0 / 106.2 |
| 42 | 100 | 108.7 | 게임 틱 | 문 villages.deferLate 102.9ms · 길 찾기(path-core 1906건) 100.6ms · 문 villages.onGameTick 4.8ms | 0 / 108.7 |
| 42 | 100 | 159.8 | 게임 틱 | 문 villages.deferLate 158.8ms · 길 찾기(path-core 5007건) 154.6ms | 0 / 159.8 |
| 42 | 101 | 1010.4 | 게임 틱 | 문 villages.onGameTick 1007.2ms · 마감 조각 caravan_sync 373.4ms · 마감 조각 events 254.2ms · 길 찾기(path-core 2347건) 224.6ms | 0 / 1010.4 |
| 42 | 101 | 103 | 게임 틱 | 문 villages.onGameTick 101.8ms · GC 7.8ms | 0 / 103 |
| 42 | 101 | 135.1 | 게임 틱 | 문 villages.deferLate 134.2ms · 길 찾기(path-core 5582건) 132ms | 0 / 135.1 |
| 42 | 102 | 1169.7 | 게임 틱 | 문 villages.onGameTick 1161.2ms · 마감 조각 caravan_sync 491.7ms · 마감 조각 events 310ms · 길 찾기(path-core 2297건) 224.1ms | 0 / 1169.7 |
| 42 | 103 | 1531.8 | 게임 틱 | 문 villages.onGameTick 1523.4ms · 마감 조각 caravan_sync 931.9ms · 길 찾기(path-core 4472건) 341.5ms · 마감 조각 events 234.1ms | 0 / 1531.8 |
| 42 | 103 | 125.2 | 게임 틱 | 문 villages.onGameTick 124ms · GC 5.6ms | 0 / 125.2 |
| 42 | 104 | 1359.8 | 게임 틱 | 문 villages.onGameTick 1355.9ms · 마감 조각 caravan_sync 621.1ms · 마감 조각 terr 261.4ms · 길 찾기(path-core 2962건) 243.8ms | 0 / 1359.8 |
| 42 | 104 | 105 | 게임 틱 | 문 villages.onGameTick 103.6ms · GC 9.9ms | 0 / 105 |
| 42 | 104 | 109.5 | 게임 틱 | 문 villages.deferLate 108.5ms · 길 찾기(path-core 4463건) 106.7ms | 0 / 109.5 |
| 42 | 105 | 1639 | 게임 틱 | 문 villages.onGameTick 1631.3ms · 마감 조각 caravan_sync 984ms · 길 찾기(path-core 3976건) 533.5ms · 마감 조각 terr 234.9ms | 0 / 1639 |
| 42 | 105 | 104.9 | 게임 틱 | 문 villages.onGameTick 103.7ms · GC 3ms | 0 / 104.9 |
| 42 | 106 | 917.2 | 게임 틱 | 문 villages.onGameTick 916.4ms · 마감 조각 caravan_sync 256.9ms · 마감 조각 events 239.9ms · 마감 조각 terr 200.6ms | 0 / 917.2 |
| 42 | 107 | 1263.1 | 게임 틱 | 문 villages.onGameTick 1250.8ms · 마감 조각 caravan_sync 588.4ms · 길 찾기(path-core 2244건) 278.9ms · 마감 조각 events 249.2ms | 0 / 1263.1 |
| 42 | 108 | 1606.9 | 게임 틱 | 문 villages.onGameTick 1579.7ms · 마감 조각 caravan_sync 752.3ms · 길 찾기(path-core 2862건) 355.7ms · 마감 조각 events 352.9ms | 0 / 1606.9 |
| 42 | 109 | 1255.9 | 게임 틱 | 문 villages.onGameTick 1254.5ms · 마감 조각 caravan_sync 660.5ms · 길 찾기(path-core 3005건) 325.6ms · 마감 조각 terr 238.2ms | 0 / 1255.9 |
| 42 | 110 | 1071.8 | 게임 틱 | 문 villages.onGameTick 1059.5ms · 마감 조각 caravan_sync 473.1ms · 마감 조각 events 250.6ms · 길 찾기(path-core 1734건) 222.2ms | 0 / 1071.8 |
| 42 | 111 | 1433.6 | 게임 틱 | 문 villages.onGameTick 1432.9ms · 마감 조각 caravan_sync 839.3ms · 길 찾기(path-core 4281건) 393.3ms · 마감 조각 events 224.7ms | 0 / 1433.6 |
| 42 | 112 | 1195.3 | 게임 틱 | 문 villages.onGameTick 1194.5ms · 마감 조각 caravan_sync 571.9ms · 길 찾기(path-core 2903건) 264ms · 마감 조각 terr 253.1ms | 0 / 1195.3 |
| 42 | 112 | 822.1 | 게임 틱 | 문 roads.onGameTick 821.5ms | 0 / 822.1 |
| 42 | 113 | 1277.8 | 게임 틱 | 문 villages.onGameTick 1270.4ms · 마감 조각 caravan_sync 648.2ms · 길 찾기(path-core 3792건) 334.7ms · 마감 조각 events 226.9ms | 0 / 1277.8 |
| 42 | 113 | 344.9 | 게임 틱 | 문 villages.deferLate 343.7ms · 길 찾기(path-core 7176건) 339.7ms | 0 / 344.9 |
| 42 | 113 | 102.5 | 게임 틱 | 문 villages.deferLate 101.6ms · 길 찾기(path-core 4849건) 98.2ms | 0 / 102.5 |
| 42 | 113 | 163.8 | 게임 틱 | 문 villages.deferLate 162.9ms · 길 찾기(path-core 6628건) 160.4ms | 0 / 163.8 |
| 42 | 114 | 1048.3 | 게임 틱 | 문 villages.onGameTick 1042.1ms · 마감 조각 caravan_sync 355.1ms · 마감 조각 events 297.1ms · 길 찾기(path-core 1491건) 223.7ms | 0 / 1048.3 |
| 42 | 115 | 1431.3 | 게임 틱 | 문 villages.onGameTick 1419.7ms · 마감 조각 caravan_sync 741.5ms · 길 찾기(path-core 3746건) 338.3ms · 마감 조각 events 326.6ms | 0 / 1431.3 |
| 42 | 116 | 1697.1 | 게임 틱 | 문 villages.onGameTick 1691.3ms · 마감 조각 caravan_sync 890.4ms · 마감 조각 events 368ms · 길 찾기(path-core 3765건) 364.6ms | 0 / 1697.1 |
| 42 | 116 | 185.4 | 게임 틱 | 문 villages.onGameTick 184.3ms · GC 16.8ms | 0 / 185.4 |
| 42 | 117 | 1271.1 | 게임 틱 | 문 villages.onGameTick 1261.9ms · 마감 조각 caravan_sync 582.4ms · 길 찾기(path-core 2581건) 248.8ms · 마감 조각 events 245.4ms | 0 / 1271.1 |
| 42 | 118 | 1560 | 게임 틱 | 문 villages.onGameTick 1559ms · 마감 조각 caravan_sync 862.5ms · 길 찾기(path-core 4165건) 530ms · 마감 조각 events 259.7ms | 0 / 1560 |
| 42 | 119 | 588.8 | 게임 틱 | 문 villages.onGameTick 587.4ms · 마감 조각 bandit 542.3ms · 도적 X.dayTick 542.3ms · 도적 daily 530.8ms | 542.3 / 46.5 |
| 42 | 119 | 1406.9 | 게임 틱 | 문 villages.onGameTick 1379.5ms · 마감 조각 caravan_sync 695.9ms · 길 찾기(path-core 4031건) 351.8ms · 마감 조각 events 340.1ms | 0 / 1406.9 |
| 42 | 119 | 105.5 | 게임 틱 | 문 villages.onGameTick 104.3ms · GC 7.8ms | 0 / 105.5 |
| 42 | 120 | 1291.9 | 게임 틱 | 문 villages.onGameTick 1284.5ms · 마감 조각 caravan_sync 545.2ms · 길 찾기(path-core 2390건) 314.7ms · 마감 조각 terr 246.7ms | 0 / 1291.9 |
| 42 | 121 | 100.8 | 게임 틱 | 문 villages.onGameTick 98.1ms · 마감 조각 roads 49ms · 마감 조각 bandit 22.9ms · 도적 X.dayTick 22.9ms | 22.9 / 77.9 |
| 42 | 121 | 1642 | 게임 틱 | 문 villages.onGameTick 1640.6ms · 마감 조각 caravan_sync 742.5ms · 마감 조각 events 358ms · 마감 조각 terr 307.7ms | 0 / 1642 |
| 42 | 122 | 1815.3 | 게임 틱 | 문 villages.onGameTick 1802.6ms · 마감 조각 caravan_sync 1186.6ms · 길 찾기(path-core 5058건) 573.1ms · 마감 조각 events 247.6ms | 0 / 1815.3 |
| 42 | 123 | 975.3 | 게임 틱 | 문 villages.onGameTick 969.5ms · 마감 조각 terr 308.8ms · 마감 조각 events 200.4ms · 마감 조각 caravan_sync 200.4ms | 0 / 975.3 |
| 42 | 124 | 178 | 게임 틱 | 문 villages.onGameTick 176.3ms · 마감 조각 bandit 99.4ms · 도적 X.dayTick 99.4ms · 도적 daily 90.5ms | 99.4 / 78.6 |
| 42 | 124 | 1424.8 | 게임 틱 | 문 villages.onGameTick 1409.6ms · 마감 조각 caravan_sync 595.3ms · 길 찾기(path-core 2750건) 300.6ms · 마감 조각 terr 276.3ms | 0 / 1424.8 |
| 42 | 125 | 1611.3 | 게임 틱 | 문 villages.onGameTick 1595.2ms · 마감 조각 caravan_sync 622.9ms · 마감 조각 events 507.3ms · 길 찾기(path-core 3714건) 355.2ms | 0 / 1611.3 |
| 42 | 125 | 110.8 | 게임 틱 | 문 villages.onGameTick 109.2ms · GC 8.5ms | 0 / 110.8 |
| 42 | 125 | 172.2 | 게임 틱 | 문 villages.deferLate 171.1ms · 길 찾기(path-core 6826건) 168.3ms | 0 / 172.2 |
| 42 | 126 | 1478.8 | 게임 틱 | 문 villages.onGameTick 1474.5ms · 마감 조각 caravan_sync 483.7ms · 마감 조각 terr 393.5ms · 마감 조각 events 366.4ms | 0 / 1478.8 |
| 42 | 127 | 1323.2 | 게임 틱 | 문 villages.onGameTick 1308.1ms · 마감 조각 caravan_sync 605.9ms · 길 찾기(path-core 3994건) 282.7ms · 마감 조각 terr 262.4ms | 0 / 1323.2 |
| 42 | 128 | 1347.6 | 게임 틱 | 문 villages.onGameTick 1342.3ms · 마감 조각 caravan_sync 673.1ms · 길 찾기(path-core 2132건) 365.7ms · 마감 조각 terr 255.3ms | 0 / 1347.6 |
| 42 | 129 | 1265.7 | 게임 틱 | 문 villages.onGameTick 1256.9ms · 마감 조각 caravan_sync 581.8ms · 길 찾기(path-core 4045건) 320.3ms · 마감 조각 terr 287.3ms | 0 / 1265.7 |
| 42 | 130 | 1572.7 | 게임 틱 | 문 villages.onGameTick 1565.5ms · 마감 조각 caravan_sync 683.1ms · 마감 조각 terr 388.5ms · 길 찾기(path-core 2235건) 358.8ms | 0 / 1572.7 |
| 42 | 131 | 1605.1 | 게임 틱 | 문 villages.onGameTick 1590.1ms · 마감 조각 caravan_sync 537.9ms · 마감 조각 terr 461.5ms · 길 찾기(path-core 2571건) 314.6ms | 0 / 1605.1 |
| 42 | 132 | 1864.8 | 게임 틱 | 문 villages.onGameTick 1853.8ms · 마감 조각 caravan_sync 616.8ms · 마감 조각 terr 472.1ms · 길 찾기(path-core 2992건) 348.1ms | 0 / 1864.8 |
| 42 | 133 | 1316 | 게임 틱 | 문 villages.onGameTick 1315.1ms · 마감 조각 terr 352.7ms · 마감 조각 caravan_sync 343.7ms · 마감 조각 events 312.1ms | 0 / 1316 |
| 42 | 133 | 125.1 | 게임 틱 | 문 villages.deferLate 124ms · 길 찾기(path-core 2223건) 122.6ms | 0 / 125.1 |
| 42 | 134 | 1572.1 | 게임 틱 | 문 villages.onGameTick 1571.2ms · 마감 조각 caravan_sync 676.4ms · 마감 조각 events 392.9ms · 마감 조각 terr 325ms | 0 / 1572.1 |
| 42 | 134 | 116.6 | 게임 틱 | 문 villages.deferLate 115.6ms · 길 찾기(path-core 2865건) 113.5ms | 0 / 116.6 |
| 42 | 134 | 144.2 | 게임 틱 | 문 villages.deferLate 142.9ms · 길 찾기(path-core 3444건) 140.6ms | 0 / 144.2 |
| 42 | 135 | 1188.5 | 게임 틱 | 문 villages.onGameTick 1157.1ms · 마감 조각 terr 329.1ms · 마감 조각 events 309.1ms · 마감 조각 caravan_sync 217.9ms | 0 / 1188.5 |
| 42 | 136 | 1456.5 | 게임 틱 | 문 villages.onGameTick 1438.3ms · 마감 조각 caravan_sync 505.9ms · 마감 조각 terr 478.4ms · 길 찾기(path-core 3105건) 313.1ms | 0 / 1456.5 |
| 42 | 136 | 133.1 | 게임 틱 | 문 villages.onGameTick 125.9ms · GC 15.9ms · 문 roads.onGameTick 6.6ms | 0 / 133 |
| 42 | 136 | 120.1 | 게임 틱 | 문 villages.deferLate 119.4ms · 길 찾기(path-core 4571건) 116.2ms | 0 / 120.1 |
| 42 | 137 | 1310.1 | 게임 틱 | 문 villages.onGameTick 1308ms · 마감 조각 terr 367.3ms · 마감 조각 caravan_sync 345.4ms · 마감 조각 events 267.9ms | 0 / 1310.1 |
| 42 | 138 | 1079.3 | 게임 틱 | 문 villages.onGameTick 1078.5ms · 마감 조각 terr 343.3ms · 마감 조각 caravan_sync 301ms · 마감 조각 events 242.1ms | 0 / 1079.3 |
| 42 | 138 | 145 | 게임 틱 | 문 villages.deferLate 143.9ms · 길 찾기(path-core 2161건) 142.8ms | 0 / 145 |
| 42 | 138 | 130.4 | 게임 틱 | 문 villages.deferLate 129.7ms · 길 찾기(path-core 4599건) 127.6ms | 0 / 130.4 |
| 42 | 139 | 1326.9 | 게임 틱 | 문 villages.onGameTick 1314.4ms · 마감 조각 terr 397.9ms · 마감 조각 caravan_sync 349.5ms · 마감 조각 events 261.5ms | 0 / 1326.9 |
| 42 | 140 | 1841.7 | 게임 틱 | 문 villages.onGameTick 1829.4ms · 마감 조각 caravan_sync 917.6ms · 길 찾기(path-core 4499건) 451.9ms · 마감 조각 terr 364.5ms | 0 / 1841.7 |
| 42 | 140 | 229.9 | 게임 틱 | 문 villages.deferLate 228.9ms · 길 찾기(path-core 6466건) 225.4ms | 0 / 229.9 |
| 42 | 141 | 1144.4 | 게임 틱 | 문 villages.onGameTick 1123.9ms · 마감 조각 caravan_sync 489.5ms · 길 찾기(path-core 2814건) 291.5ms · 마감 조각 terr 255.6ms | 0 / 1144.4 |
| 42 | 141 | 129.6 | 게임 틱 | 문 villages.onGameTick 128.3ms · GC 23.8ms | 0 / 129.6 |
| 42 | 141 | 249.8 | 게임 틱 | 문 villages.deferLate 248.2ms · 길 찾기(path-core 6446건) 242.9ms | 0 / 249.8 |
| 42 | 141 | 103.6 | 게임 틱 | 문 villages.deferLate 98.4ms · 길 찾기(path-core 1294건) 96.9ms · 문 villages.onGameTick 4.6ms | 0 / 103.6 |
| 42 | 142 | 1611 | 게임 틱 | 문 villages.onGameTick 1596.6ms · 마감 조각 caravan_sync 716.2ms · 마감 조각 events 366.8ms · 길 찾기(path-core 2885건) 330.3ms | 0 / 1611 |
| 42 | 143 | 119.2 | 게임 틱 | 문 villages.onGameTick 117.9ms · 마감 조각 roads 60.5ms · 마감 조각 econ:head 24.8ms · 마감 조각 bandit 24.1ms | 24.1 / 95.1 |
| 42 | 143 | 1700 | 게임 틱 | 문 villages.onGameTick 1668.1ms · 마감 조각 caravan_sync 817.7ms · 길 찾기(path-core 3696건) 489.4ms · 마감 조각 events 372.2ms | 0 / 1700 |
| 42 | 143 | 104.4 | 게임 틱 | 문 villages.onGameTick 103.1ms · GC 4.8ms | 0 / 104.4 |
| 42 | 143 | 104.6 | 게임 틱 | 문 villages.deferLate 103.7ms · 길 찾기(path-core 4993건) 102ms | 0 / 104.6 |
| 42 | 143 | 139.2 | 게임 틱 | 문 roads.onGameTick 138.4ms | 0 / 139.2 |
| 42 | 144 | 1407.7 | 게임 틱 | 문 villages.onGameTick 1398.4ms · 마감 조각 caravan_sync 481.8ms · 마감 조각 terr 426.3ms · 길 찾기(path-core 1940건) 265.7ms | 0 / 1407.7 |
| 42 | 145 | 1839.5 | 게임 틱 | 문 villages.onGameTick 1819.3ms · 마감 조각 terr 930.9ms · 마감 조각 caravan_sync 377.7ms · 마감 조각 events 289.7ms | 0 / 1839.5 |
| 42 | 145 | 123.6 | 게임 틱 | 문 villages.deferLate 121.9ms · 길 찾기(path-core 2393건) 119.7ms | 0 / 123.6 |
| 42 | 146 | 2147.9 | 게임 틱 | 문 villages.onGameTick 2147ms · 마감 조각 caravan_sync 983ms · 마감 조각 terr 509ms · 길 찾기(path-core 3487건) 394.8ms | 0 / 2147.9 |
| 42 | 146 | 195.9 | 게임 틱 | 문 villages.onGameTick 194.3ms · GC 4.6ms | 0 / 195.9 |
| 42 | 147 | 1806.1 | 게임 틱 | 문 villages.onGameTick 1800ms · 마감 조각 caravan_sync 751.7ms · 마감 조각 terr 461ms · 길 찾기(path-core 3202건) 381.8ms | 0 / 1806.1 |
| 42 | 147 | 102.6 | 게임 틱 | 문 villages.onGameTick 95.9ms · 문 roads.onGameTick 6ms | 0 / 102.6 |
| 42 | 147 | 112.8 | 게임 틱 | 문 villages.onGameTick 111.4ms · GC 16.2ms | 0 / 112.8 |
| 42 | 148 | 1635.2 | 게임 틱 | 문 villages.onGameTick 1628.2ms · 마감 조각 caravan_sync 769.5ms · 길 찾기(path-core 3175건) 393.3ms · 마감 조각 terr 365.3ms | 0 / 1635.2 |
| 42 | 148 | 123.9 | 게임 틱 | 문 villages.onGameTick 122.3ms · GC 10ms | 0 / 123.9 |
| 42 | 148 | 266.3 | 게임 틱 | 문 villages.deferLate 265.2ms · 길 찾기(path-core 6380건) 261.1ms | 0 / 266.3 |
| 42 | 149 | 1568.1 | 게임 틱 | 문 villages.onGameTick 1530.9ms · 마감 조각 caravan_sync 708.2ms · 마감 조각 terr 351.1ms · 길 찾기(path-core 2402건) 277.6ms | 0 / 1568.1 |
| 42 | 149 | 114.3 | 게임 틱 | 문 villages.onGameTick 107.1ms · GC 9.2ms · 문 roads.onGameTick 6.3ms | 0 / 114.3 |
| 42 | 150 | 1561.9 | 게임 틱 | 문 villages.onGameTick 1534.2ms · 마감 조각 caravan_sync 507.3ms · 마감 조각 terr 430ms · 마감 조각 events 423.6ms | 0 / 1561.9 |
| 42 | 151 | 990 | 게임 틱 | 문 villages.onGameTick 974.4ms · 마감 조각 terr 299.4ms · 마감 조각 caravan_sync 248.2ms · 마감 조각 events 243.1ms | 0 / 990 |
| 42 | 152 | 1332.1 | 게임 틱 | 문 villages.onGameTick 1323.4ms · 마감 조각 caravan_sync 520.9ms · 마감 조각 terr 383.7ms · 마감 조각 events 236.9ms | 0 / 1332.1 |
| 42 | 153 | 1251.8 | 게임 틱 | 문 villages.onGameTick 1242.5ms · 마감 조각 terr 439.1ms · 마감 조각 events 375.3ms · 마감 조각 caravan_sync 258.8ms | 0 / 1251.8 |
| 42 | 154 | 1057.7 | 게임 틱 | 문 villages.onGameTick 1047.9ms · 마감 조각 terr 429.9ms · 마감 조각 events 238.9ms · 마감 조각 caravan_sync 185.8ms | 0 / 1057.7 |
| 42 | 155 | 1424.6 | 게임 틱 | 문 villages.onGameTick 1417ms · 마감 조각 caravan_sync 591.4ms · 마감 조각 terr 340.7ms · 길 찾기(path-core 2419건) 319.5ms | 0 / 1424.6 |
| 42 | 155 | 100.5 | 게임 틱 | 문 villages.deferLate 99.5ms · 길 찾기(path-core 3194건) 98ms | 0 / 100.5 |
| 42 | 156 | 1207.8 | 게임 틱 | 문 villages.onGameTick 1203.5ms · 마감 조각 caravan_sync 374.3ms · 마감 조각 terr 374.3ms · 길 찾기(path-core 2304건) 258.7ms | 0 / 1207.7 |
| 42 | 157 | 1047.2 | 게임 틱 | 문 villages.onGameTick 1036.4ms · 마감 조각 terr 332.6ms · 마감 조각 caravan_sync 269.9ms · 마감 조각 events 236.2ms | 0 / 1047.1 |
| 42 | 158 | 1622.1 | 게임 틱 | 문 villages.onGameTick 1609.9ms · 마감 조각 caravan_sync 535.1ms · 마감 조각 terr 339.5ms · 마감 조각 events 338ms | 0 / 1622.1 |
| 42 | 159 | 1195.5 | 게임 틱 | 문 villages.onGameTick 1190.1ms · 마감 조각 terr 516.8ms · 마감 조각 events 247.2ms · 마감 조각 caravan_sync 189.7ms | 0 / 1195.5 |
| 42 | 160 | 1461.6 | 게임 틱 | 문 villages.onGameTick 1454.5ms · 마감 조각 caravan_sync 459.7ms · 마감 조각 terr 414ms · 마감 조각 events 382.7ms | 0 / 1461.6 |
| 42 | 161 | 1241.5 | 게임 틱 | 문 villages.onGameTick 1222.3ms · 마감 조각 terr 426.8ms · 마감 조각 events 331.4ms · 마감 조각 caravan_sync 310.8ms | 0 / 1241.5 |
| 42 | 162 | 1360.8 | 게임 틱 | 문 villages.onGameTick 1347ms · 마감 조각 caravan_sync 516.8ms · 마감 조각 terr 362ms · 길 찾기(path-core 2294건) 293.9ms | 0 / 1360.8 |
| 42 | 163 | 3585.7 | 게임 틱 | 문 villages.onGameTick 3581.7ms · 마감 조각 events 2486.7ms · 마감 조각 terr 488.7ms · 마감 조각 caravan_sync 397.4ms | 0 / 3585.7 |
| 42 | 163 | 102.7 | 게임 틱 | 문 villages.onGameTick 93ms · 문 roads.onGameTick 9.2ms · GC 6.2ms | 0 / 102.7 |
| 42 | 164 | 976.8 | 게임 틱 | 문 villages.onGameTick 971.9ms · 마감 조각 terr 371.6ms · 마감 조각 events 318.5ms · 마감 조각 caravan_sync 99.2ms | 0 / 976.8 |
| 42 | 165 | 1024.9 | 게임 틱 | 문 villages.onGameTick 1016.6ms · 마감 조각 terr 457.3ms · 마감 조각 events 235.1ms · 마감 조각 caravan_sync 115.9ms | 0 / 1024.9 |
| 42 | 166 | 1095.1 | 게임 틱 | 문 villages.onGameTick 1090ms · 마감 조각 events 412ms · 마감 조각 terr 338.9ms · 마감 조각 caravan_sync 176ms | 0 / 1095.1 |
| 42 | 167 | 1138.5 | 게임 틱 | 문 villages.onGameTick 1128.1ms · 마감 조각 terr 421.5ms · 마감 조각 caravan_sync 311.8ms · 마감 조각 events 227.8ms | 0 / 1138.5 |
| 42 | 168 | 1427.7 | 게임 틱 | 문 villages.onGameTick 1420ms · 마감 조각 caravan_sync 588.1ms · 마감 조각 terr 339.8ms · 마감 조각 events 313.1ms | 0 / 1427.7 |
| 42 | 168 | 121 | 게임 틱 | 문 villages.deferLate 120.1ms · 길 찾기(path-core 3679건) 118ms | 0 / 121 |
| 42 | 169 | 766.6 | 게임 틱 | 문 villages.onGameTick 765.9ms · 마감 조각 terr 309.7ms · 마감 조각 events 227.8ms · 마감 조각 caravan_sync 85.6ms | 0 / 766.6 |
| 42 | 170 | 1375.9 | 게임 틱 | 문 villages.onGameTick 1367.5ms · 마감 조각 caravan_sync 493.2ms · 마감 조각 terr 401.2ms · 마감 조각 events 254.4ms | 0 / 1375.9 |
| 42 | 170 | 101.7 | 게임 틱 | 문 villages.deferLate 100.7ms · 길 찾기(path-core 3379건) 99.2ms | 0 / 101.7 |
| 42 | 171 | 1032 | 게임 틱 | 문 villages.onGameTick 1030.8ms · 마감 조각 terr 390.5ms · 마감 조각 events 248.7ms · 마감 조각 caravan_sync 207.9ms | 0 / 1032 |
| 42 | 172 | 1133.2 | 게임 틱 | 문 villages.onGameTick 1128.7ms · 마감 조각 caravan_sync 402.1ms · 마감 조각 terr 328.1ms · 길 찾기(path-core 1758건) 271.5ms | 0 / 1133.2 |
| 42 | 173 | 865.7 | 게임 틱 | 문 villages.onGameTick 853.5ms · 마감 조각 terr 343.3ms · 마감 조각 events 238.8ms · 마감 조각 wx 122.2ms | 0 / 865.7 |
| 42 | 174 | 1409.7 | 게임 틱 | 문 villages.onGameTick 1404.8ms · 마감 조각 caravan_sync 586.6ms · 마감 조각 terr 336.5ms · 길 찾기(path-core 2133건) 330.3ms | 0 / 1409.7 |
| 42 | 175 | 908.2 | 게임 틱 | 문 villages.onGameTick 900.3ms · 마감 조각 terr 332.2ms · 마감 조각 events 256.7ms · 마감 조각 caravan_sync 168.1ms | 0 / 908.2 |
| 42 | 176 | 1211.1 | 게임 틱 | 문 villages.onGameTick 1207.3ms · 마감 조각 terr 424.8ms · 마감 조각 caravan_sync 355.8ms · 마감 조각 events 250.9ms | 0 / 1211.1 |
| 42 | 177 | 934.4 | 게임 틱 | 문 villages.onGameTick 933.4ms · 마감 조각 terr 394.6ms · 마감 조각 events 262ms · 마감 조각 wx 101.5ms | 0 / 934.4 |
| 42 | 178 | 808.6 | 게임 틱 | 문 villages.onGameTick 797.5ms · 마감 조각 terr 314.5ms · 마감 조각 events 241.6ms · 마감 조각 wx 80.3ms | 0 / 808.6 |
| 42 | 178 | 107.1 | 게임 틱 | 문 villages.deferLate 106ms · 길 찾기(path-core 3377건) 104.5ms | 0 / 107.1 |
| 42 | 179 | 859.4 | 게임 틱 | 문 villages.onGameTick 850.2ms · 마감 조각 terr 339ms · 마감 조각 events 223.5ms · 마감 조각 caravan_sync 93.8ms | 0 / 859.4 |
| 42 | 180 | 1163.5 | 게임 틱 | 문 villages.onGameTick 1154.9ms · 마감 조각 caravan_sync 348.9ms · 마감 조각 terr 339.1ms · 마감 조각 events 309ms | 0 / 1163.5 |
| 42 | 181 | 970.7 | 게임 틱 | 문 villages.onGameTick 940.4ms · 마감 조각 terr 418ms · 마감 조각 events 227.6ms · 마감 조각 wx 132.4ms | 0 / 970.7 |
| 42 | 181 | 105.2 | 게임 틱 | 문 villages.onGameTick 103.5ms · GC 4.1ms | 0 / 105.2 |
| 42 | 182 | 1099.3 | 게임 틱 | 문 villages.onGameTick 1098.6ms · 마감 조각 terr 366.2ms · 마감 조각 caravan_sync 300.6ms · 마감 조각 events 276.1ms | 0 / 1099.3 |
| 42 | 183 | 1314.4 | 게임 틱 | 문 villages.onGameTick 1312.3ms · 마감 조각 terr 597.1ms · 마감 조각 events 399.5ms · 마감 조각 wx 154.1ms | 0 / 1314.4 |
| 42 | 184 | 1236.8 | 게임 틱 | 문 villages.onGameTick 1232.9ms · 마감 조각 terr 516.4ms · 마감 조각 events 319.5ms · 마감 조각 caravan_sync 196.8ms | 0 / 1236.8 |
| 42 | 185 | 1124 | 게임 틱 | 문 villages.onGameTick 1119.2ms · 마감 조각 events 449.5ms · 마감 조각 terr 351.7ms · 마감 조각 caravan_sync 140.5ms | 0 / 1124 |
| 42 | 186 | 954.1 | 게임 틱 | 문 villages.onGameTick 913.1ms · 마감 조각 terr 399.4ms · 마감 조각 events 229.8ms · 마감 조각 caravan_sync 126.7ms | 0 / 954.1 |
| 42 | 187 | 941.9 | 게임 틱 | 문 villages.onGameTick 941.1ms · 마감 조각 terr 411.3ms · 마감 조각 events 290.9ms · 마감 조각 wx 102.7ms | 0 / 941.9 |
| 42 | 188 | 950.1 | 게임 틱 | 문 villages.onGameTick 943.3ms · 마감 조각 terr 470.4ms · 마감 조각 events 283.8ms · 마감 조각 wx 100.9ms | 0 / 950.1 |
| 42 | 189 | 1387.6 | 게임 틱 | 문 villages.onGameTick 1375.2ms · 마감 조각 terr 484.2ms · 마감 조각 events 425.1ms · 마감 조각 caravan_sync 263.4ms | 0 / 1387.6 |
| 42 | 190 | 817.5 | 게임 틱 | 문 villages.onGameTick 816.9ms · 마감 조각 terr 354.6ms · 마감 조각 events 234.5ms · 마감 조각 wx 83.7ms | 0 / 817.5 |
| 42 | 191 | 1188.4 | 게임 틱 | 문 villages.onGameTick 1176.6ms · 마감 조각 terr 443.1ms · 마감 조각 events 339.2ms · 마감 조각 caravan_sync 184.6ms | 0.1 / 1188.2 |
| 42 | 192 | 938.5 | 게임 틱 | 문 villages.onGameTick 930.6ms · 마감 조각 terr 490.3ms · 마감 조각 events 219.8ms · 마감 조각 wx 90.9ms | 0 / 938.5 |
| 42 | 193 | 1350.2 | 게임 틱 | 문 villages.onGameTick 1343.1ms · 마감 조각 terr 418ms · 마감 조각 events 366ms · 마감 조각 caravan_sync 328.8ms | 0 / 1350.2 |
| 42 | 194 | 1162 | 게임 틱 | 문 villages.onGameTick 1159.2ms · 마감 조각 terr 387.8ms · 마감 조각 events 349.5ms · 마감 조각 caravan_sync 241.9ms | 0 / 1162 |
| 42 | 195 | 938.6 | 게임 틱 | 문 villages.onGameTick 923.9ms · 마감 조각 terr 385.4ms · 마감 조각 events 241.6ms · 마감 조각 wx 122.9ms | 0 / 938.6 |
| 42 | 196 | 1293.9 | 게임 틱 | 문 villages.onGameTick 1266.9ms · 마감 조각 caravan_sync 436.3ms · 마감 조각 terr 402.4ms · 길 찾기(path-core 2237건) 312.6ms | 0 / 1293.9 |
| 42 | 197 | 857.2 | 게임 틱 | 문 villages.onGameTick 850.7ms · 마감 조각 terr 393.7ms · 마감 조각 events 249.7ms · 마감 조각 wx 107.6ms | 0 / 857.2 |
| 42 | 198 | 1306.7 | 게임 틱 | 문 villages.onGameTick 1296.9ms · 마감 조각 terr 565.9ms · 마감 조각 events 409.9ms · 마감 조각 caravan_sync 135.6ms | 0 / 1306.7 |
| 42 | 199 | 1202.5 | 게임 틱 | 문 villages.onGameTick 1188.4ms · 마감 조각 terr 430.6ms · 마감 조각 events 308.8ms · 마감 조각 caravan_sync 248.9ms | 0 / 1202.5 |

### 가장 긴 일 열 개

| seed | day | ms | 일 주인 | 원인(큰 몫 순) | 도적 몫 / 나머지 ms |
|---|---|---|---|---|---|
| 42 | 0 | 6679.7 | 게임 틱 | 문 villages.deferLate 6560.3ms · 문 villages.t719ReachPre 31.2ms · GC 18ms · 문 villages.t750CastPre 11.6ms | 0.1 / 6679.6 |
| 42 | 163 | 3585.7 | 게임 틱 | 문 villages.onGameTick 3581.7ms · 마감 조각 events 2486.7ms · 마감 조각 terr 488.7ms · 마감 조각 caravan_sync 397.4ms | 0 / 3585.7 |
| 42 | 70 | 3561.6 | 게임 틱 | 문 villages.onGameTick 3560.5ms · 마감 조각 terr 2518.3ms · 마감 조각 caravan_sync 664.5ms · 길 찾기(path-core 3541건) 329.3ms | 0 / 3561.6 |
| 42 | 17 | 2584.7 | 게임 틱 | 문 villages.onGameTick 2583.9ms · 마감 조각 caravan_sync 2225.2ms · 길 찾기(path-core 11967건) 1593.9ms · 마감 조각 events 177.4ms | 0 / 2584.7 |
| 42 | 20 | 2560.4 | 게임 틱 | 문 villages.onGameTick 2559.6ms · 마감 조각 caravan_sync 1806.9ms · 길 찾기(path-core 12069건) 850.4ms · 마감 조각 terr 309.4ms | 0 / 2560.4 |
| 42 | 100 | 2288.9 | 게임 틱 | 문 villages.onGameTick 2288ms · 마감 조각 caravan_sync 1309.3ms · 길 찾기(path-core 3784건) 547.1ms · 마감 조각 events 320.4ms | 0 / 2288.9 |
| 42 | 22 | 2286.3 | 게임 틱 | 문 villages.onGameTick 2285.6ms · 마감 조각 caravan_sync 1503.5ms · 길 찾기(path-core 8297건) 690.1ms · 마감 조각 terr 399.3ms | 0 / 2286.2 |
| 42 | 23 | 2253.5 | 게임 틱 | 문 villages.onGameTick 2252.8ms · 마감 조각 caravan_sync 1254.6ms · 길 찾기(path-core 6857건) 559.3ms · 마감 조각 terr 523.9ms | 0 / 2253.5 |
| 42 | 24 | 2222.4 | 게임 틱 | 문 villages.onGameTick 2209.7ms · 마감 조각 caravan_sync 1234.3ms · 길 찾기(path-core 7481건) 684.4ms · 마감 조각 terr 450.9ms | 0 / 2222.4 |
| 42 | 60 | 2187.9 | 게임 틱 | 문 villages.onGameTick 2187.1ms · 마감 조각 caravan_sync 1440.8ms · 길 찾기(path-core 5246건) 676.7ms · 마감 조각 terr 301.5ms | 0 / 2187.9 |

## 답 한 줄 · 판 조건 메모
- 200날 동안 마을 51곳이 늘거나 줄지 않아(서명 `_routeSig` 불변) `routePts` 전체 재조립은 **틱 안에서 0회**. 재조립은 프로세스 띄운 직후 첫 부름 1회뿐(틱 밖 · 길 1,275쌍 A* · 약 93~98 s) — 이는 판 자(`t577-server-run.js:163`)가 `T640_BOOT_SLICE=0` 을 박아서 부팅 안에서 한 번에 도는 것이라 제품 기본(조각 켬)과 다르다.
- 판 자의 10날 체크포인트(`T722_STOP_DAY`)가 안 걸려(코드 0 · 체크포인트 없음 · 종료 코드 3) 프로세스 하나가 가상 시계 끝(200날)까지 한 번에 돌았다 — 자료는 날 0~200 전부 있다.
- 도적 몫이 가장 큰 틱은 단 해산 날(day 119 · 124 등 세 시드 같은 날)의 `dayTick` → `daily` 400~540 ms 이다(`routePts` 아님). `pairSync`(T1551 뒤 `_t1551PairSync`)는 길을 안 파지만(미스 0) 해산 날 CPU 15~50 ms 를 쓴다.

## 읽는 법 · 한계
- "일 주인"이 `게임 틱`이면 존 게임 틱 setInterval 한 번(그 안에서 마을 하루 마감 조각 · 도적 하루도 돈다). 그 밖은 타이머를 건 자리(파일:줄).
- 도적 몫 = bandits.js 안 맨 바깥 부름의 합(함수 14개를 메모리 안 사본으로 감쌈 + 내보낸 문 전부). 안에서 부른 villages 일(getRoute A* 포함)도 도적 몫에 든다.
- "원인"의 `마감 조각` · `문`은 t1526-probe 와 같은 귀. GC 는 perf_hooks 가 늦게 주는 줄을 시각으로 겹쳐 셈(3ms 이상 것만). 서로 겹쳐 셀 수 있어 합이 총 ms 와 같지 않다.
- 판 병렬 3개 = CPU 공유. 새 세계 부팅(첫 날들)의 교역로 표본(`_bootSliceStep`)은 별개 조각 경로다.
