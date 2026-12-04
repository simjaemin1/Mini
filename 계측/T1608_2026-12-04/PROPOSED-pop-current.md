# 미승인 제안 — `pop`을 현재 정본 경제 인구로 정의할 경우의 기준선

**canonical `계측/서버기준선_2026-11-18.json`은 전혀 바꾸지 않았다. 이 후보로 서버판/400일을 실행하지 않았다.**

카드의 부팅/운영 재계산 의미와 옛 골든이 충돌한다. 옛 seed1020 골든은 D1~366에 `pop` 자체가 없고, D367~400에는 전투 종료 때 쓴 값이 남는다. 예를 들어 어촌3은 D367의135가 남지만 경제 명부는 D368136, D400155다. 새 구현은 모든 마을에 현재 인구를 정의하므로 공식60판은 경제60/60·다른곁칸60/60이 같고 `pop`만 다르다. 비교 제외/허용차/골든 수정으로 감추지 않았다.

`PROPOSED-pop-current.json`은 승인 요청을 구체화하는 후보이며, **seed1020만** 다룬다. 원래 골든과 경제/마을곁칸400/400이 모두 같았던 이전1754초 판 `/tmp/sbc-mXctiF`의 일별·마을별 경제 인구 vector를 독립 입력으로 쓴다. 현재 실패판의 pop 출력은 기대값 생성에 쓰지 않는다. seed7/42와 경제FP·8지표·runHash 등은 모두 원본 그대로다.

`propose-pop-current.js`는 공식 `t740-side-hook.js`의 `H6/mkCanon/sideSnap`, `server-baseline-check.js`의 `H/sideCondense/sideCompare/coverage`를 원문 추출해 그대로 실행한다. 이전 원자료를 공식 condense한 값이 골든과 정확히 같음을 먼저 단언한다. 이후 독립 경제 인구를 공식 sideSnap에 넣고, pop 해시와 종속 집계만 다시 구한다. 기계 leaf diff는 정확히800개(400날 pop열 index83 + 400날 종속 전체해시)이며 그 밖의 값 변경은0이다. 입력/함수/후보 SHA와 전수 차이는 `PROPOSED-pop-summary.json`, `PROPOSED-pop-diff.json`에 있다.

현재60판을 후보와 offline 엄격 비교한 결과도 숨기지 않는다: 경제60/60·비pop곁칸은 같지만 **D3 pop부터 실패**한다. D3에는25마을이 경제9/실제pop8이다. 현재 `onGameTick` finally 재계산보다 같은 틱 안의 `ledger.scanDay` 관측이 먼저여서 생기는 갱신 경계다(`PROPOSED-pop-phase-gap.json`). 이 때문에 후보60/60 통과를 주장하지 않는다. 현재 의미를 택한다면 관찰기에서 값을 바꾸는 대신 운영의 공통 `syncVillagePop`에서 즉시 파생값을 맞추는 보완이 필요하다. 사용자 의미 결정 전 그 제품 수정도 하지 않았다.

원본 canonical SHA256: `ef5b86261fd895981ec23579745d856fb06ebfd4fcaf6174cbb8e6b16a8a1dd3`.
후보 SHA256: `1fc0981e6cba7745f5251bdd2f518cd393ff54bac83a87a321f88250e37f9314`.
