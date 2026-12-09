# T1601 part 4 — T1250–T1349 (손잡이 62)

참고: `sim/economy-engine.browser.js` 는 `sim/economy-sim.js` · `economy-sim-v2.js` 를 묶은 사본이다. 기본값은 원본 줄로 적었다.
`T1334_BUNDLE`(server/t1334-bundle.js, 끔 기본)이 켜지면 T325_WOOD_ACT · T1207_TERR_REAL · T1238_TERR_V2 · T1283_WOOD_DEMAND · T1297_BIRTH_FOOD · T1306_MIGRATE_FOOD · T1312_HERD · T1319_RECV_K · T1319_AUTUMN_LOOK · T1342_GATE_HOME 이 같이 켜진다. T1302_TERR_BODY 는 묶음에 없다.
보고/T1370_2026-11-18.md: 끔 기본 63개를 하나씩 켠 1020 · 400날 판. 인구 +5% 넘은 것은 T1309_HEALTH_EATEN 하나(+7.7%), −5% 밑은 22개, 이 세계에선 효과 없음 24개.

## 표
| 묶음 | 손잡이 | 기본(파일:줄) | 켜면 겪는 일 | 들어온 날 | 마지막 보고 · 답 | 막힘 | 열린 카드 · 세션 | 무리 | 다음 한 걸음 |
|---|---|---|---|---|---|---|---|---|---|
| 나무꾼 나무 | T1259_WOOD_CAP · T1283_WOOD_DEMAND · T1283_CLEAR_HAUL | 끔 · sim/economy-engine.browser.js:16932 · :14940 · server/villages.js:8894 | 나무 쓰는 양에 한도가 생기고, 땅 닦을 때 나온 나무를 나른다. | 2026-11-13 | 보고/T1373_2026-11-19.md · 한도 둘은 읽는 곳이 이미 있어 켤 후보. 나무 수요는 묶음 쪽 · 판에서 인구 −5% 밑 | 재민 판정 · 한도 둘을 켤 후보로 할지 | 없음 | ㉯ | 재민에게: 나무 한도 · 광석 한도를 켠 채로 두는 후보로 올릴까 (T1373 회부 ㉠) |
| 영토 몸 | T1302_TERR_BODY · T1329_TERR_CREW | 끔 · server/villages.js:9447 · :9457 | 마을 땅을 사람 몸으로 잡고, 일꾼이 땅 일을 맡는다. | 2026-11-16 | 보고/T1329_2026-11-16.md · 비율 1.058 → 1.048 · 시드 7 은 0.904. T1370 판에선 둘 다 인구 −5% 밑 | 다른 손잡이(T1238_TERR_V2) · 고침 | 없음 (T1380 이 가깝지만 판정 카드는 아님) | ㉯ | 보고에 없음 |
| 광부 몸 | T1266_ORE_BODY · T1271_ORE_CAP · T1293_ORE_SAT · T1313_SURPLUS_EXPORT · T1313_LAMBDA_ZERO | 끔 · sim/economy-engine.browser.js:16234 · :16939 · :16238 · :16244 · :16245 | 광맥이 캐면 줄고, 남는 광석을 내다 판다. | 2026-11-11 | 보고/T1313_2026-11-14.md · 넷 다 끔 그대로를 권한다 (T1293: 한 묶음이라 끔 유지) | 다른 손잡이(T1266_ORE_BODY) | T1465 · GPT 2 (T1413 다음) | ㉮ | — |
| 먹은 것 · 건강 | T1260_FOOD_READS · T1298_LEDGER · T1298_HEALTH · T1309_HEALTH_EATEN · T1309_MOVE_CONS · T1309_DIVERSITY_EATEN | 끔 · sim/war-core.js:695 · economy-engine.browser.js:14210 · :14211 · :14219 · :14224 · :14225 | 사람이 먹은 것이 장부에 남고, 골고루 먹으면 건강해져 인구가 는다. | 2026-11-10 | 보고/T1360_2026-11-17.md · 셋 켜면 인구 +50.3% · 행복 −15.8% / 둘만 켜면 +42.8% · −9.1% · 점검표 4/6 | 재민 판정 · 셋이냐 둘이냐 | 없음 | ㉯ | 재민에게: 셋 다 켤까, MOVE_CONS 뺀 둘만 켤까. PM 에게: 점검 카드와 기준 공격을 세워 달라(T1355 회부 2) |
| 요리 | T1279_COOK · T1286_COOK_SPARE · T1286_PRODK | 끔 · sim/economy-engine.browser.js:14190 · :14199 · :14200 | 남는 일손이 있는 마을에서 음식을 익혀 먹는다. | 2026-11-12 | 보고/T1355_2026-11-18.md · 곳간이 비어 일손이 남지 않아 안 돈다 (결함 아님) | 다른 손잡이(T1260_FOOD_READS) | 없음 | ㉯ | 보고에 없음 |
| 밭 세계 | T1276_FARM_K · T1284_FARM_YIELD · T1295_GOURD · T1336_CROP_EQ | 끔 · economy-engine.browser.js:15869 · server/crops.js:104 · villages.js:17369 · :16960 | 밭이 마을 수용 인구와 수확을 정하고, 박이 자란다. | 2026-11-12 | 보고/T1468_2026-11-24.md · 밭 세계 과녁 ✗ (T1408). 박은 인구 같고 굶음 −11%, 켤지 미정 | 다른 손잡이(T1243_FARM_ON) | 없음 (T1607 은 사냥 · 밭 세계 쪽 — 판정 카드인지 확인 못 함) | ㉯ | 보고에 없음 |
| 출생 곳간 문 | T1297_BIRTH_FOOD · T1306_BIRTH_GRADE · T1346_BIRTH_FLOW · T1319_AUTUMN_LOOK | 끔 · economy-engine.browser.js:15396 · :15461 · :15483 · :15442 | 아이를 낳을 때 곳간을 보고, 가을에 앞날을 내다본다. | 2026-11-13 | 보고/T1571_2026-12-03.md · 곳간을 안 읽으면 깨진다. T1297+T1306 을 같이 켜면 빈 마을 0 → 86 | 다른 손잡이(T1297_BIRTH_FOOD) | T1585 · S8 (맥 — T1571 다음) · T1586 · S3 (맥 — T1574 다음) | ㉮ | — |
| 이주 · 문 앞 | T1306_MIGRATE_FOOD · T1312_HERD · T1319_RECV_K · T1342_GATE_HOME | 끔 · server/villages.js:3061 · :3109 · :3146 · :3283 | 굶는 사람이 나가는 길과 받는 마을 문 앞 돌려보내기가 바뀐다. | 2026-11-14 | 보고/T1373_2026-11-19.md · T1370 판에선 효과 없음 (같은 판). 묶음 쪽에서만 의미 | 긴 판 · 묶음 세계에서만 보인다 | 없음 | ㉯ | 이웃 존 이주는 문 앞 고침 밖이라 PM 이 정한다 (T1352 회부 4) |
| 존 넘기 | T1324_XZ_MIGRATE · T1324_BAND_TERRAIN | 끔 · server/villages.js:416 · server/zone.js:2781 | 불행한 사람이 이웃 존으로 건너가 살고, 띠 땅이 이어진다. | 2026-11-15 | 보고/T1352_2026-11-18.md · 자연 판 넘은 사람 0/7/4/4. 준비 끝, 켬은 판정 뒤 | 재민 판정 · PM 판정 | 없음 | ㉯ | 재민에게: 소식 길 ⓐ ⓑ 를 켤까. PM 에게: 사람 띠 땅 켬 기본 (T1352 회부 1 · 9) |
| 청동 · 주조 | T1333_ALLOY_ORDER · T1333_EXPORT_CAST · T1333_WS_INPUT · T1344_BRONZE_STOCK · T1344_MIX_LOAD · T1347_FETCH · T1347_MIX_DEST | 끔 · economy-engine.browser.js:19691 · :19692 · :19693 · :13974 · economy-sim-v2.js:1450 · :1481 · :1482 | 청동 칼이 값이 있을 때만 만들어져 이웃에 실려 간다. | 2026-11-15 | 보고/T1398_2026-11-20.md · 청동 생산은 끔 대비 1.2 쯤 · T1385 상한 걷음. 팔릴 것만 붓는 안은 아직 카드 | 다른 손잡이(T1532_CAST_SOLD) | T1532 · S3 (맥 — T1427 · T1449 한 세션) · T1449 · S3 | ㉮ | — |
| 몸 시계 · 사냥 | T1316_BODY_CLOCK · T1316_SUBSTEP · T1326_HUNT_CLOCK | 끔 · server/villages.js:17329 · :17345 · :17333 | 사람과 짐승 몸이 더 잘게 나뉜 시계로 움직인다. | 2026-11-14 | 보고/야간러너_2026-11-16.md · 이 세계에서 효과 없음 (T1370) | 긴 판 · 짐승 줄 아홉 | T1588 · S13 (클라우드) | ㉮ | — |
| 짐승 몸 | T1331_BEAST_BODY · T1331_BEAST_SCALE | 끔 · server/villages.js:22573 · :22685 | 짐승이 몸을 갖고 크기를 가진다. | 2026-11-16 | 보고/T1597_2026-12-04.md · 고기 양 미확인, 회부 4(문헌표 · kg 장부 없음) | 긴 판 · 근거표 대기 | T1588 · S13 (클라우드) | ㉮ | — |
| 전쟁 길 · 시체 | T1315_WAR_CORPSE · T1338_PATH_BUDGET · T1338_WALK_BUDGET · T1349_WAR_PATH_SHARE | 끔 · server/villages.js:13218 · :12233 · :12240 · :12467 | 전쟁에서 쓰러진 병사가 남고, 행군 길찾기가 한도 안에서 돈다. | 2026-11-14 | 보고/T1445_2026-11-24.md · 힙 부풂 범인은 행군 걸음 탐색, 별도 켬 손잡이(T1445_BOOT_BOUND)로 고침. T1338 은 틱 시간이 안 줄었다 | 고침 · 같은 일을 T1445 가 맡음 | 없음 | ㉯ | 보고에 없음 |
| CPU 줄이기 | T1294_ARRIVED_PATH · T1294_LIFE_MEMO · T1314_HOT_COLS | 끔 · server/zone.js:5918 · server/villages.js:19230 · server/hot-cols.js:16 | 서버가 일을 덜 한다 (사람이 보는 차이는 없다). | 2026-11-13 | 보고/T1365_2026-11-18.md · 켬 기본 권하지 않음 (이득 0 · 손해). T1314 는 느려서 배선을 뺐다 | 없음 | 없음 | ㉰ | — |
| 집 짓기 | T1341_OWN_HOUSE | 끔 · server/events.js:399 | 내 땅에 간이 움집을 직접 지을 수 있다. | 2026-11-16 | 보고/T1392_2026-11-19.md · 봇 20판 중 11 판 35분 안 완공 | 재민 판정 · 재료표 · 불 · 잠자리 | 없음 | ㉯ | 재민에게: 간이 움집 재료 표 후보(기둥 4 · 서까래 5 · 풀 3 · 이엉 3)를 고를까 (T1392 회부 1) |

## 뺌
| 손잡이 | 까닭 |
|---|---|
| T1325_ONE_ROT | 이미 켜짐 (끄려면 0) |
| T1322_PREFILTER | 이미 켜짐 (끄려면 0) |
| T1337_WAKE | 이미 켜짐 |
| T1348_LOOP | 이미 켜짐 |
| T1348_WALK | 이미 켜짐 |
| T1348_WORK | 이미 켜짐 |
| T1322_STAT | 측정용 덤프 |
| T1321_XZ_DRAIN | 존 내리는 절차용 (켤 때만) |
| T1343_SCORE | 살아 있는 돌봄 묶음의 값 고르개 (기본 b) |

## 사슬
- T1276_FARM_K · T1284_FARM_YIELD ← T1243_FARM_ON (sim/economy-sim.js:3083 · server/crops.js:104)
- T1279_COOK ← T1260_FOOD_READS (sim/war-core.js:695 근처)
- T1286_COOK_SPARE · T1286_PRODK ← T1279_COOK
- T1298_LEDGER · T1298_HEALTH · T1309_MOVE_CONS · T1309_HEALTH_EATEN ← T1260_FOOD_READS
- T1309_DIVERSITY_EATEN ← T1309_HEALTH_EATEN
- T1306_BIRTH_GRADE · T1346_BIRTH_FLOW · T1319_AUTUMN_LOOK ← T1297_BIRTH_FOOD (economy-sim 코드 · 보고/T1571)
- T1306_MIGRATE_FOOD · T1312_HERD · T1319_RECV_K 는 묶음에서 T1297 뒤에 붙는다 (server/t1334-bundle.js)
- T1342_GATE_HOME ← T1319_RECV_K (t1334-bundle.js 주석)
- T1329_TERR_CREW ← T1302_TERR_BODY ← T1238_TERR_V2 ← T1207_TERR_REAL
- T1293_ORE_SAT ← T1266_ORE_BODY ; T1313_SURPLUS_EXPORT ← T1293_ORE_SAT
- T1324_XZ_MIGRATE ← T525_CROSS_ZONE (server/villages.js)
- T1283_CLEAR_HAUL ← T325_WOOD_ACT
- T1333_EXPORT_CAST ← T1398_BRONZE_BAND 이 강제로 켬 · T1333_WS_INPUT ← T1385_WS 이 켬 · T1344_BRONZE_STOCK ← T1385_ARMORY 이 켬

## 셈
㉮ 5 · ㉯ 9 · ㉰ 1 · 뺌 9 · 손잡이 62(list total) · 재민 판정 기다림 4 · 긴 판 기다림 3
(㉮ ㉯ ㉰ 는 표 묶음 수. 표 손잡이 53 + 뺌 9 = 62)
