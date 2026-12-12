# T2091 ② `T1518_FUEL_COLD` 가 켜는 econ 줄 넷 (코드 읽음 · `sim/economy-sim.js` · 브라우저 번들 같은 글자)

econ 상수 `const T1518_FUEL_COLD` = :5564 하나. 넷 다 **나무꾼 값**만 바꾼다 — 통나무 값 `t1518WoodW(v, w) = w('wood') + w('food') × DAILY_FOOD_CONSUMPTION × t1518WarmFood(v)`(:5575 · 땔감 몫을 먹인 사람-날로 친 값을 나무 값에 얹음).

| 줄 | 함수 | 끔(종전) | 켬 |
|---|---|---|---|
| :5585 | `opportunityCost` — 지금 일의 값(바꿀 때 잃는 것) | 나무꾼 = 숲 × 0.3 × w(wood) × 숙련 | × `t1518WoodW` (나무꾼을 덜 떠나게) |
| :8769 | 직업 고르기 후보(`candidates`) | 나무꾼 이득 = 숲 × 0.3 × 기간 × w(wood) | × `t1518WoodW` (나무꾼으로 더 옮겨 가게) |
| :9108 | 기근 블록 먹을 것 후보(`foodOpts`) | 나무꾼 없음(농부 · 어부 · 사냥 · 채집만) | **나무꾼을 먹을 것 후보에 넣음** — 값 = 기본 × 숲 × `t1518WarmFood` × 하루 식량 · 문 = 자리 있음 · 숲 칸(`_t325Cells`) ≠ 0 |
| :9367 | `needValue` — 모자란 일 값 표 | OUT1.lumberjack × w(wood) | × `t1518WoodW` |

- **건강 항은 이 손잡이 밖이다**: :133 `stats.health += (fuelCov − 1) × FUEL_HEALTH_W(0.4)` 는 끔에서도 늘 선다(땔감 모자람 → 건강 ↓ → 인구 단계 식 죽음). T2085 카드의 "econ 줄 넷 · 건강 항"은 둘이 아니라, 넷(나무꾼 값) + 늘 있는 건강 항이다.
- 손잡이 하나로 가르려면: :5564 econ 상수만 새 이름(예: 나무꾼 저울 손잡이)으로 읽게 하면 된다 — 존(`server/zone.js:12174`) · 몸(`server/body.js:756` `_T1958_ON`) · 추위 죽음 칸(`server/villages.js:2513`)은 그대로 `T1518_FUEL_COLD` 를 읽는다. 이 판의 "몸 추위만" 훅이 바로 그 꼴(:5564 를 `false` 로).
