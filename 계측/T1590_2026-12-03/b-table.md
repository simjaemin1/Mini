# T1590b — 마을 하루 마감 조각 안 한 단계 아래 (계측 · 제품 무변)

판: 새 세계 · 시드 1020 · 100날 · 가상 시계 · 귀 `scripts/t1590b-probe.js`(t1578-probe 사본 + 조각 안 함수 감싸개). ms = process.uptime 축. **날 0(부팅 틱 · `T640_BOOT_SLICE=0` 동기 부팅)은 표에서 뺐다.** 다른 판이 같은 상자에서 나란히 돌았다(CPU 공유 — ms 절대값에 영향).

게임 틱(날 ≥ 1) 178395개 · 33 ms 넘는 것 767 · 100 ms 넘는 것 **113**

## (a) 가장 긴 틱 20 (날 ≥ 1)

| # | 날 | 틱 ms | 조각(ms) | 속 함수 · 파일:줄 | 그 ms(self/통) | 일 양 | 조각 안 둘째 |
|---|---|---|---|---|---|---|---|
| 1 | 41 | 2165.1 | caravan_sync 1604.1 | V._caravanSyncOne · villages.js:7416 | 1027.6/1027.6 (30회 · max 618.9) | car=30 · 마을 51 | - |
| 2 | 5 | 2113.9 | caravan_sync 1896.2 | V._caravanSyncOne · villages.js:7416 | 1857/1857 (36회 · max 522.8) | car=36 · 마을 51 | - |
| 3 | 20 | 2023.4 | caravan_sync 1363.4 | V._caravanSyncOne · villages.js:7416 | 236.1/236.1 (13회 · max 50) | car=13 · 마을 51 | - |
| 4 | 21 | 1987.1 | caravan_sync 1189.9 | V._caravanSyncOne · villages.js:7416 | 725.7/725.7 (31회 · max 117.6) | car=31 · 마을 51 | - |
| 5 | 30 | 1956.2 | caravan_sync 1394.3 | V._caravanSyncOne · villages.js:7416 | 315.5/315.5 (16회 · max 87.5) | car=16 · 마을 51 | - |
| 6 | 7 | 1920.9 | caravan_sync 1657.7 | V._caravanSyncOne · villages.js:7416 | 1503.3/1503.3 (35회 · max 991.5) | car=35 · 마을 51 | - |
| 7 | 24 | 1777.6 | caravan_sync 985.1 | V._caravanSyncOne · villages.js:7416 | 197.3/197.3 (14회 · max 41.2) | car=14 · 마을 51 | - |
| 8 | 22 | 1734.5 | caravan_sync 970.4 | V._caravanSyncOne · villages.js:7416 | 101/101 (13회 · max 51.3) | car=13 · 마을 51 | - |
| 9 | 25 | 1722.5 | caravan_sync 831.6 | V._caravanSyncOne · villages.js:7416 | 543.7/543.7 (31회 · max 115.7) | car=31 · 마을 51 | - |
| 10 | 31 | 1698.6 | caravan_sync 1177.5 | V._caravanSyncOne · villages.js:7416 | 556.8/556.8 (34회 · max 98.7) | car=34 · 마을 51 | - |
| 11 | 13 | 1661.7 | caravan_sync 1415.5 | V._caravanSyncOne · villages.js:7416 | 922.5/922.5 (36회 · max 90.4) | car=36 · 마을 51 | - |
| 12 | 27 | 1593.8 | caravan_sync 921.4 | V._caravanSyncOne · villages.js:7416 | 606.2/606.2 (33회 · max 80.6) | car=33 · 마을 51 | - |
| 13 | 66 | 1578.7 | caravan_sync 914.8 | V._caravanSyncOne · villages.js:7416 | 207.5/207.5 (20회 · max 77.3) | car=20 · 마을 51 | - |
| 14 | 9 | 1575.6 | caravan_sync 1339.2 | V._caravanSyncOne · villages.js:7416 | 937.2/937.2 (36회 · max 91.6) | car=36 · 마을 51 | - |
| 15 | 15 | 1575.4 | caravan_sync 1317 | V._caravanSyncOne · villages.js:7416 | 908.5/908.5 (34회 · max 109.5) | car=34 · 마을 51 | - |
| 16 | 28 | 1572.9 | caravan_sync 1101.6 | V._caravanSyncOne · villages.js:7416 | 298.8/298.8 (15회 · max 74.6) | car=15 · 마을 51 | - |
| 17 | 16 | 1565.4 | caravan_sync 1290.7 | V._caravanSyncOne · villages.js:7416 | 175.8/175.8 (9회 · max 48.1) | car=9 · 마을 51 | - |
| 18 | 32 | 1562.2 | caravan_sync 928.6 | V._caravanSyncOne · villages.js:7416 | 266.6/266.6 (16회 · max 77.8) | car=16 · 마을 51 | - |
| 19 | 23 | 1559.6 | caravan_sync 810 | V._caravanSyncOne · villages.js:7416 | 474.3/474.3 (34회 · max 89.4) | car=34 · 마을 51 | - |
| 20 | 18 | 1544.3 | caravan_sync 1107.1 | V._caravanSyncOne · villages.js:7416 | 291.7/291.7 (12회 · max 79.3) | car=12 · 마을 51 | - |

## (b) 100 ms 넘는 틱 — 딸린 조각별(그 틱에서 ms 가장 큰 조각)

L 줄에서 센 수 = 113 (날 모음 `dayagg.o100` = 113)

| 조각 | 틱 수 | 합 ms | 최대 ms | 날 |
|---|---|---|---|---|
| caravan_sync | 96 | 126924.5 | 2165.1 | 1,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26… |
| other:zone.js:20889 | 11 | 1403.3 | 174.5 | 13,15,30,41,43,52,55,92,93 |
| events | 3 | 1833.3 | 702.7 | 2,80,91 |
| life:쉼표 | 2 | 238.7 | 120 | 1,47 |
| roads | 1 | 130.3 | 130.3 | 15 |

조각 하나(한 번 불림)가 100 ms 넘은 수: caravan_sync 147회(최대 1857.4) · events 100회(최대 360.9) · wx 2회(최대 111.8) · life:쉼표 1회(최대 112.1) · econ:caravan 6회(최대 155)


## (c) 속 함수 — 조각 한 번이 30 ms 넘은 기록(`job` 줄)에서 모은 합 · 단위당 ms

(합은 30 ms 넘은 조각 기록만 — 작은 조각은 안 센다. 단위 = 그 함수가 낸 일 양 가운데 가장 큰 쪽. 상관 = 조각 기록마다 (self ms, 일 양) 피어슨)

| 함수 · 파일:줄 | 조각 | 기록 수 | 부름 | self 합 ms | 통 합 ms | 최대 한 부름 ms | 일 양(합) | ms/단위 | 상관 r |
|---|---|---|---|---|---|---|---|---|---|
| V._caravanSyncOne · villages.js:7416 | caravan_sync | 605 | 2846 | 63542.7 | 63542.7 | 991.5 | car=2846 | 22.327 /car | 0.73 |
| L.scanDay · events.js:735 | events | 99 | 99 | 19567.4 | 19567.4 | 337.4 | vil=5049 evs=4284 | 3.876 /vil | - |
| V._terrAdd · villages.js:10706 | terr | 144 | 144 | 4966.1 | 4966.1 | 76.1 | keys=8580 | 0.579 /keys | 0.02 |
| V._t1063DayBnd · villages.js:3751 | wx | 80 | 80 | 4030.1 | 4030.1 | 111.5 | vil=4080 | 0.988 /vil | - |
| V._t1189PxRecord · villages.js:24811 | events | 98 | 98 | 1931.6 | 1931.6 | 38 | vil=4998 | 0.386 /vil | - |
| V._terrPick · villages.js:10661 | terr | 144 | 144 | 573.6 | 608.1 | 14.5 | vil=144 cells=825210 picked=8580 | 0.001 /cells | 0.59 |
| Z.dayShelter(_shelterBackfill) · zone.js:7401 | events | 1 | 1 | 176.2 | 180.5 | 180.5 |  | 176.240 /calls | - |
| V._t569Near · villages.js:8525 | terr | 145 | 195 | 38.7 | 38.7 | 2.6 | vil=195 | 0.199 /vil | 0.86 |
| V._scanEventsSteps.next · villages.js:24839 | events | 99 | 99 | 15.3 | 21522.1 | 360.8 | steps=99 y_done=98 y_?=1 | 0.154 /calls | - |
| V._t851Sync · villages.js:7500 | caravan_sync | 507 | 507 | 5.9 | 31837.1 | 538.3 | car=507 | 0.012 /car | - |
| V._noteTradeDays · villages.js:1936 | events | 99 | 99 | 4.5 | 4.5 | 0.2 | vil=5049 | 0.001 /vil | - |
| V._terrGrowCore · villages.js:10625 | terr | 144 | 144 | 4.1 | 5579.6 | 82.3 | vil=144 | 0.029 /vil | - |
| V._scanExtra · villages.js:24832 | events | 99 | 99 | 3.3 | 3.3 | 0.2 |  | 0.034 /calls | - |
| V._terrGrow · villages.js:10603 | terr | 144 | 144 | 1.4 | 5580.6 | 82.3 | vil=144 cells=825210 added=8580 | 0.000 /cells | 0.09 |

## (d) 마을 수 · 인구(날 줄)

날 0: 마을 51 · 인구 408 · 날 10: 마을 51 · 인구 590 · 날 20: 마을 51 · 인구 943 · 날 30: 마을 51 · 인구 1176 · 날 40: 마을 51 · 인구 1328 · 날 50: 마을 51 · 인구 1446 · 날 60: 마을 51 · 인구 1567 · 날 70: 마을 51 · 인구 1665 · 날 80: 마을 51 · 인구 1745 · 날 90: 마을 51 · 인구 1814 · 날 100: 마을 51 · 인구 1898


## (e) 프로파일 실행(둘째 판 · 날 ≤ 40 · 1 ms 표본 · ms 부풀림) — 조각 안 아래 단계
상세: b-prof.json. caravan_sync 안 self 상위(inspector 부담 제외): warTreeCellBlocked zone.js:6827 · _mkHeap path-core.js:59 · _walkLineClear villages.js:6198 · _isPointInRiver terrain.js:305 · region-profiles.js:149 — 즉 `_caravanSyncOne` 안의 길찾기(getRouteResumable/_walkFor → A*)가 주 비용. events 안은 scanDay → 마을 루프(economy-sim-v2 _targetV2 · computeShadowPrices)가 주.
