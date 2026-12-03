# T718 ⓪~⑤ 현재 경로 부분 대조

바탕 `0e2ae3916acdb7380b7eb615a0f3c85d2b41f61d`. 여섯 단계의 읽기 메모이며 완료 수는 미확정이다. 제품 실행/변경/실험0. 기본 선언·옵션 경로·실제 라이브를 구분한다.

| 단계 | 원래 제안 | 현재 읽은 범위 | 남은 범위 | 함수 근거 |
|---|---|---|---|---|
| ⓪ | 목표 식 넷 맞춤 | T726_ONE_TARGET 구현은 있으나 현행 선언 기본은 문자열1만 켬이다. T1152의 자체 품목 정산/출발 연결과 T1419 식량 날 수 변경은 다른 범위다. | 빈 env 기본·선택 손잡이·실제 라이브 채택을 구분. T726 존재를 기본 네 식 통일 완료로 세지 않음. | `sim/economy-sim-v2.js:879` `_targetV2` · `sim/economy-sim-v2.js:1149` `_priceParamsV2` · `sim/economy-sim-v2.js:1186` `_settleParamsV2` · `sim/economy-sim-v2.js:3062` `tickDecay` · `sim/economy-sim-v2.js:1989` `tickTradeV2Steps` |
| ① | 일반 쓰임 상한 Y | 읽은 결정값 본체의 명시 상한은 원석/쪼갠 원석의 제련수율×알려진 금속값이다. 이는 모든 중간재·가능 레시피의 max Y 순회와 다르다. | 입력/외부 정본/정산 등 전체 사본의 일반화 완료와 실제 팔은 미확정. 원석 한 레시피의 기존 구현을 전품목 Y 완료로 올리지 않음. | `sim/economy-sim-v2.js:995` `computeShadowPrices` · `sim/economy-sim-v2.js:973` `_oreCapV2` · `sim/economy-sim-v2.js:879` `_targetV2` |
| ② | Y에서 다른 투입/연료를 뺀 R | 원석 상한 본체는 다른 연료/노동 비용을 빼지 않는다. 배합 score의 재료 기회비용 차감은 생산 배합 선택으로, 모든 중간재 가격에 R 상한을 거는 것과 다르다. | 전체 전이 경로/가격 주입의 판정은 미완. 국소 비용식 존재와 T718 R 일반화를 같은 완료로 세지 않음. | `sim/economy-sim-v2.js:973` `_oreCapV2` · `sim/economy-sim.js:4774` `_meltSearch` · `sim/economy-sim.js:6770` `_oppPrice` |
| ③ | 산출 부족에서 파생수요 일반화 | 현재 돌 도구 부족·자급 도구 재료·말뚝·숯·선택 합금 발주가 파생수요로 들어간다. 특히 T1333은 구리/주석 선택 갈래이며 기본 모든 옷감/보존 원물을 같은 레시피 부족식으로 도는 것은 이 함수 본체에 없다. | 호출자/외부 재료표와 시장/몸 전체 사슬은 미확정. T1419의 식량 기준/정책 문 변경을 중간재 파생수요 전수 구현으로 세지 않음. | `sim/economy-sim.js:6886` `derivedInputTarget` · `sim/economy-sim-v2.js:879` `_targetV2` · `sim/economy-sim.js:2859` `t1419Days` |
| ④ | 구리 식을 모든 중간재로 넓힘 | 옛 구리와 선택 청동 구리/주석 발주·수출 제조가 있고, 선택 T1407은 식량 쪽 손 값을 수출 주조의 기회비용과 견준다. 공정별 발주/수출 문이며 모든 중간재의 같은 구리 식 일반화와 구분한다. | 새 카드의 다른 꼴로 한 부분과 전체 완료를 구분. 기본/선택/실측 판정·전이 호출 전수는 계속 미확정. | `sim/economy-sim.js:6886` `derivedInputTarget` · `sim/economy-sim.js:6932` `_alloyDeriv` · `sim/economy-sim.js:6845` `_t1333ExportCast` · `sim/economy-sim.js:6872` `_t1407FoodHand` |
| ⑤ | 레시피에서 기준값 유도 | 기존 별도 비교에서 v1/v2 초기 기준값29/24, 공통21 중17같음/4다름을 확인했다. T1152 선택 칼로리 가격은 food/선택 식량 풀의 범위로, 모든 가공품의 연료/노동 비용에서 v1/v2 초기표를 유도하는 것과 다르다. | 조건부 후속 대입·모든 원물/부산물 배분·호스트까지의 최종 유도 상태는 미확정. 초기식/부분 가격 보정만으로 전품목 비용 유도나 6단계 완료 수를 쓰지 않음. | `sim/economy-sim.js:6967` `smeltTarget` · `sim/economy-sim.js:6770` `_oppPrice` · `sim/economy-sim-v2.js:879` `_targetV2` · `sim/economy-sim-v2.js:824` `_t1152Own` · `sim/economy-sim-v2.js:828` `_t1152CalParams` |

`stage-paths.json`은20개 함수 전체 해시/줄과9개 선택 손잡이 초기식을 보존한다. `read-stage-paths.cjs`는 고정 입력 해시와 T718 원문 해시를 검사한 뒤 AST만 읽으며 제품을 import/평가하지 않는다. 모든 fullStageVerdict=null·completedStageCount=null을 유지했다. 직접 함수 본체의 부재를 모든 전이 모듈의 부재로 확대하지 않는다.
