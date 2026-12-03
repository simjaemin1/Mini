# v1/v2 기준값 초기식 대조 — T1450 준비

초기 숫자 리터럴과 직접 대입 자리만. 이후 실행·품목표 확장·별명 쓰기·실제 세계의 최종 값·C/V 완성 여부를 증명하지 않는다.

| 품목 | v1 초기값 | v2 초기값 | v2/v1 | 정적 상태 |
|---|---|---|---|---|
| armor | 12 | 7.5 | 0.625 | different-literal |
| bone | 1.5 | 1.5 | 1 | same-literal |
| bronze | 12 | 초기식에 없음 | — | only-v1-initializer |
| bronze_tool | 초기식에 없음 | 3 | — | only-v2-initializer |
| cooked_food | 2 | 2 | 1 | same-literal |
| copper | 4 | 초기식에 없음 | — | only-v1-initializer |
| fish | 1.25 | 1.25 | 1 | same-literal |
| food | 1 | 1 | 1 | same-literal |
| fruit | 1.5 | 1.5 | 1 | same-literal |
| gem | 60 | 초기식에 없음 | — | only-v1-initializer |
| gold | 100 | 초기식에 없음 | — | only-v1-initializer |
| herb | 4 | 4 | 1 | same-literal |
| hide | 2.5 | 2 | 0.8 | different-literal |
| iron | 4 | 초기식에 없음 | — | only-v1-initializer |
| iron_tool | 초기식에 없음 | 3 | — | only-v2-initializer |
| jade | 80 | 80 | 1 | same-literal |
| lead | 4 | 초기식에 없음 | — | only-v1-initializer |
| meat | 2.14 | 2.14 | 1 | same-literal |
| mushroom | 1.5 | 1.5 | 1 | same-literal |
| obsidian | 15 | 15 | 1 | same-literal |
| ore | 1 | 1 | 1 | same-literal |
| pebble | 1 | 1 | 1 | same-literal |
| ramie | 초기식에 없음 | 6 | — | only-v2-initializer |
| silver | 30 | 초기식에 없음 | — | only-v1-initializer |
| stone | 1.67 | 1.67 | 1 | same-literal |
| tigerhide | 40 | 40 | 1 | same-literal |
| tin | 4 | 초기식에 없음 | — | only-v1-initializer |
| tool | 5 | 3 | 0.6 | different-literal |
| twig | 1 | 1 | 1 | same-literal |
| vegetable | 1.5 | 1.5 | 1 | same-literal |
| weapon | 12 | 7.5 | 0.625 | different-literal |
| wood | 1.67 | 1.67 | 1 | same-literal |

후속 직접 대입(조건·해시는 JSON 원본):

- `sim/economy-sim.js:414`: `BASE_VALUE[id]=BASE_VALUE.ore`
- `sim/economy-sim.js:568`: `BASE_VALUE[id]=require('../server/specialty').RESOURCES[it.kind==='dry'?'dried_fish':'pickled_veg'].baseValue*f/PRESERVE_FOOD_FACTOR`
- `sim/economy-sim.js:1342`: `BASE_VALUE.shell_bangle = SP.shell_bangle.baseValue`
- `sim/economy-sim-v2.js:241`: `BASE_VALUE_V2[id] = r.baseValue || 1`
- `sim/economy-sim-v2.js:267`: `BASE_VALUE_V2[id]=BASE_VALUE_V2.ore`
- `sim/economy-sim-v2.js:3643`: `BASE_VALUE_V2[id]=v1.BASE_VALUE[id]`
