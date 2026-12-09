# T1630 touched-harness · 끔 바이트 같음 (2026-12-04 · 머리 814cd173a · 앞 ref 593cc3772)

## touched-harness (`node scripts/touched-harness.js 593cc3772 --run` · nice 10 · 러너 전체 1040초)
돌릴 하네스 12: 통과 10 · 실패 2.

| 하네스 | 결과 | 초 |
|---|---|---|
| e2e-snow-layers.js | 첫 판 ✗ 73/7(★③ 불 끔 · ★④ 이음매 · 입장 둘) → **혼자 다시 ○ 80/0**(상자 빈 뒤 · 이 카드 새 하네스라 593cc3772 에는 없다) | 618 (다시 ~540) |
| test-body-fields.js | ○ 14/0 | 1 |
| test-coll-grid.js | ○ 20/0 | 10 |
| test-crops-world.js | ○ | 0 |
| test-crops.js | ○ 170/0 | 2 |
| test-handoff-body.js | ○ 94/0 | 319 |
| test-harness-lint.js | ○ 102/0 | 68 |
| test-hp-src.js | ○ 54/0 | 2 |
| test-lon-day.js | ○ 22/0 | 0 |
| test-props.js | ○ | 1 |
| test-snow.js | ○ 45/0 | 0 |
| test-winter-fx.js | ✗ 60/1 — ⑤c **이 카드 탓**(아래) | 2 |

### 빨강 뿌리
- **test-winter-fx.js ⑤c**: `593cc3772` 에서는 61/0(`적설 101,140 · 서리 102,141`). 하네스가 지면 굽기 소스에서 정규식 `_gtSnowAlpha\(_st\)` 로 적설 호출 줄을 센다(scripts/test-winter-fx.js:195). 이 카드가 호출을 `_gtSnowAlpha(_st, wx, wy)` 로 넓혀(층마다 같은 자리 값) 줄을 못 찾는다 → `적설 (빈 줄)`. 동작이 아니라 **하네스의 글자 맞추기가 낡은 것** — 고칠 자리는 정규식을 `_gtSnowAlpha\(_st\b` 꼴로 넓히는 것(이 카드는 하네스를 안 고친다 · 회부).
- **e2e-snow-layers.js 첫 판**: 같은 상자에서 다른 에이전트가 브라우저 그림을 찍는 중 돌려 존 둘 입장 단계가 흔들렸다(★③ 불 끔 고리 |차| 41 · ★④ 이웃 존 값 undefined 모두 입장 실패의 줄줄이). 부하가 빠진 뒤(load 0.2) 혼자 다시 돌리니 80/0(끔 판 ★③ 고리 |차| 0.000).

## 끔 바이트 같음 (welcome · 스냅)
짧은 자(`/tmp` 임시 · 파일 무접촉): 앞 ref(`593cc3772` 작업나무)와 지금 머리의 서버(`central` + 한반도 존 · 마을·야생·도적·길 끔 · `T487_SNOW`·`T1565_FIRE_FUEL` 안 줌)를 각각 띄워 관측 소켓으로 8초 받은 메시지를 종류별로 견줬다.

| 종류 | 앞 ref ↔ 지금 | 글자 그대로 | 시간 칸 뺀 뒤 |
|---|---|---|---|
| conn_hello | 1 ↔ 1 | 다름(`serverNow`) | 1/1 같음 |
| welcome | 1 ↔ 1 · 길이 1115 = 1115 · 칸 차례 같음 | 다름(`weather.cold` · `weather.tempC` · `worldClock.serverNow` — 벽시계) | 1/1 같음 |
| tick | 231 ↔ 229(8초 창 몫) | 다름(`t`) | 229/229 같음 |
| resources_spawn | 25 ↔ 25 | 25/25 같음 | 같음 |
| building_added | 592 ↔ 592 | 592/592 같음 | 같음 |
| claim_added | 10619 ↔ 10619 | 다름(`claim.createdAt`) | 10619/10619 같음 |

판단: 끔 = 종전. 새 방송 두 줄(`fireCast` · `obsSnow`)은 끔에서 한 줄도 안 나왔다(종류 6개 그대로). 켠 판은 위 서버 판(표-서버판.md)이 같음 1/1.
