# T1450 준비 조사 — 진행 중

바탕은 `origin/main@0e2ae3916acdb7380b7eb615a0f3c85d2b41f61d`다. T1411의 고정 제품과는 다른 작업 트리다. 카드 순서대로 T1411의 실제 장기 판을 먼저 끝내며, 여기서는 소스·문서·Git 기록만 읽었다. 제품 모듈 실행·제품 변경·`T1450_LIFT` 구현·실험 세계 시작은 모두 0이다.

`설계/조사_손으로적은목표_T1450.md`와 `reviewed-policy-rows.json`은 **부분표**다. 선언 117개는 의사결정 문 117개라는 뜻이 아니다. 하나가 여러 문에 쓰이기도 하고, 지도 수용·마모처럼 물리인 것도 들어 있다. 전수 수·등급·실험 결과로 보고하지 않는다.

파일의 의미:

- `snapshot-fixed-inputs.py`, `fixed-input-hashes.json`, `fixed-base.cjs`: 지정 커밋의 Git blob517개(하네스507·정본/랩/석기/러너/빌더 입력10)의 SHA256을 기록한다. 기준값·수동 레시피·부분 레시피·번들·하네스 읽기 도구는 이 해시와 다른 입력을 거절한다. Node 안에서 Git 자식을 실행하지 않고 파일만 읽는다. `fixed-base-controls.json`은 복사본 바이트 변경을 거절하고 실제 제품 파일은 그대로임을 확인한 도구 점검이며 카드의 제품 하네스/4미끼 결과가 아니다.
- `scan-decisions.cjs`: Acorn으로 네 파일의 분기·클램프·루프·수기 선언·목표 반환을 수집한다. 외부 상수만 읽는 `_terrCap` 반환, 숫자 없는 영토 구매 반복 조건, 전직 호출과 cost/value 계열 숫자 반환도 포착한다. 비교 결과를 몸/마을 필드에 미리 써 두는 대입 후보도 수집한다(요리35/8날의 하루 캐시 확인). 기술 식·비트 연산·문자열 거짓 양성도 섞이므로 후보 수를 문 수로 쓰지 않는다. 사용처에는 둘러싼 함수 전체 해시도 붙여 호출만 같고 제어 흐름이 달라지는 경우를 구분한다. 제품을 require하지 않는다.
- `decision-candidates.json.gz`: 모두 `unreviewed`인 검색 후보. 기술적 경계·캐시·검증도 섞였고, 이 수집기가 모든 의미상의 문을 증명하지는 않는다. 전체 원문 해시는 유지하고 긴 표현은 표시한 뒤 잘랐다.
- `scan-summary.json`, `named-policy-queue.tsv`: 후보 종류·파일별 크기와 우선 읽을 목록. 정책 총계가 아니다.
- `line-provenance.py`, `line-provenance.json.gz`: 고정 바탕의 줄별 `git blame` 귀속. **숫자 최초 도입·측정 근거의 증명은 아니다.**
- `find-name-origins.py`, `name-origin-candidates.json`: 선택한 선언 이름 91개가 같은 파일의 바탕 역사에서 처음 추가된 줄을 찾았다(얕은 저장소 아님·누락 0). 비축 지도 27품목은 지도 이름 하나를 공유한다. 이전 익명 숫자·다른 파일에서의 도입과 지도 개별 품목의 첫 수치는 별도이므로 숫자 최초 도입으로 쓰지 않는다.
- `find-expression-origins.py`, `production-expression-origins.json`, `production-expression-history.txt.gz`: 생산 감산6행의 같은 선언명·현재와 같은 수식이 추가된 줄과 당시 주석을 찾았다. 6월30일 가격 띠/식량 여유, 7월10일 도구·구리·흑요석·옥 감산이다. 다른 서식·이름·파일의 최초 의미나 현행 측정 증명이 아니다. 현재 수식 해시가 맞는 행에만 붙인다.
- `prepare-reviewed.py`, `reviewed-policy-rows.json`: 읽은 선언 117개와 익명·공유 사용처 81개의 분류·의미·걷을 자리·주의·줄 귀속을 기록하고 부분표를 만든다. 선언과 사용처가 중복되므로 더해서 문 총계로 쓰지 않는다. 모든 사용처·첫 도입·핀 하네스 추적은 아직 남았다.
- `recipe-crosswalk.py`, `recipe-crosswalk-draft.json`: T718 원래 레시피 E28/S54/L1, 합 83줄의 정체성을 보존한 초안. 뒤의 비용 표에 반복된 ID는 중복 세지 않는다. 플레이어 직접 진입51줄·신규 제조 폐지1줄을 구분했고, 나머지31줄은 판정 중이다.
- `manual-recipes.cjs`, `manual-recipes-evidence.json`: 직접 플레이어 제작 함수·줄·전체 함수 해시와 읽기 판정을 고정한다. 재료 개수 검사와 경제적 비용·쓰임 판단을 구분한다. 사람이 레시피를 고르는 51줄을 NPC 생산 알고리즘 누락으로 세지 않는다. 혼합 행과 NPC 경로는 미검토다.
- `recipe-reading-evidence.cjs`, `recipe-reading-evidence.json`: 경제층27줄·서버 혼합3줄·목책 L01의 부분 읽기31줄, 신규 제조 폐지 E28의 확인1줄을 함수·범위 해시와 함께 보존한다. 제련·갈무리·숯가마·대체 연료·막석기 자급·옵션 조개 팔찌감·목책의 전이 호출과 상류 직업 선택은 미확정이다. 교차표의 `pathReading`에 붙이며 폐지 행을 활성 C/V 미구현으로 세지 않는다. E26의 `directDecisionReview`는 직접 자급 분기의 C/V 부재와 표준 T1196 밖임을 경계 줄·정본 재료 해시로 확인한 한정 판정이며, 전체 사슬 완료 수로 올리지 않는다. E15~E18도 직접 변환 선택만 C/V 부재를 기록하며 T1192 생선의 exactPreserve 출력과 일반 과실/고기/남새 콜백을 구분한다.
- `economic-reading-notes.md`: 제련·주조·갈무리·숯가마의 직접 문과 T718 ⓪~⑤의 부분 대조 메모. 배합 순위에 비용을 쓴다는 것과 손해 생산을 막는다는 것을 구분한다. 최종 완료 수는 미확정이다.
- `read-stage-paths.cjs`, `stage-paths.json/md`: T718 §8-3의⓪~⑤와 현행20개 함수·선택 손잡이9개 선언을 정적으로 대조한다. T726 기본끔, 원석 상한/배합 비용식, 공정별 파생수요와 T1152/T1407/T1419/T1333의 다른 범위를 나눴다. 전체 단계 완료 수는 null이며 기본 채택/전이 호출/실험을 증명하지 않는다.
- `read-runner-paths.cjs`, `runner-paths.json`: 고정 t176 일일 루프와 v2 하루 래퍼의 문법상 직접 호출, 빌더의 전쟁 공유값2개, 브라우저 랩의 warDaily 정의/호출 줄을 읽는다. 전이 호출 그래프·실제 분기 방문 수·실험 통과를 증명하지 않는다. t176을 실행하지 않고 제품 모듈도 불러오지 않는다. 서버/브라우저/헤드리스의 다른 진입을 확인한 뒤 실제 문을 지나는 팔을 선택해야 한다.
- `read-functions.cjs`: 함수 선언을 AST로 찾아 원래 줄 번호를 유지하고 주석을 뺀 읽기 보조 도구. 제품 함수는 실행하지 않는다.
- `harness-files.txt`, `index-harness-references.cjs`, `harness-reference-index.json.gz`: 고정 바탕의 scripts 직하 JS 계열 하네스 507개에 대해 이름·관련 함수 언급과 단언 후보를 모았다. `harness-pin-notes.md`는 그중 읽은 숫자·소스 꼴·파생 경계 핀의 부분 대조다. 실제 테스트는 실행하지 않았으며 후보 수를 통과 수나 숫자 핀 수로 세지 않는다.
- `index-policy-uses.cjs`, `policy-use-index.json.gz`, `policy-use-summary.json`: 알려진 선언 이름91개를 네 제품 파일의 AST에서 교차 검색했다. 선언91·일반 식별자224·속성 이름12, 합327개 원문 토큰이며 객체 축약 키는 중복 세지 않는다. 미지의 상수·별명·문자열 반사·실행 경로까지 해결한 전수나 참조327곳 검토 완료가 아니다. 두 옛 철검 문턱의 선언만 남음도 이 범위에서 재확인했다.
- `compare-bundle-declarations.cjs`, `bundle-declarations.json`: 부분표 중 v1/v2 선언 초기식 96개의 원문 해시가 번들 해당 모듈과 같다. 번들을 실행하지 않고 AST로 비교했다. 초기화 사본·함수 전체·서버/전쟁 상수·랩 자체 정책의 동등성 증명은 아니다.
- `compare-base-initializers.cjs`, `base-value-initializers.json`, `base-value-initializers.md`: v1 29·v2 24 기준값 초기 리터럴을 전부 대조했다. 공통21품목 중17같음·4다름, v1에만8·v2에만3이다. 후속 직접 대입6곳도 연결했다. 초기식 부재를 실제 세계의 품목 값 부재로 해석하지 않으며 제품 모듈을 실행하지 않는다.
- `inline-check.txt`, `replica-evidence.json`: 기존 `inline-engine --check`로 번들과 두 HTML 엔진 블록의 동일성을 읽기 검사했다. 이것과 위 96개 초기식 대조를 합쳐 선택한 선언의 엔진 사본을 확인했다. 전체 번들 동작 회귀나 실험 결과로 세지 않는다.

재현(소스 네 파일이 위 바탕과 같을 때):

```sh
source /tmp/t1358/node-env.sh
python3 계측/T1450_2026-11-28/snapshot-fixed-inputs.py
node 계측/T1450_2026-11-28/read-runner-paths.cjs
node 계측/T1450_2026-11-28/scan-decisions.cjs > 계측/T1450_2026-11-28/scan-summary.json
python3 계측/T1450_2026-11-28/line-provenance.py > 계측/T1450_2026-11-28/provenance-summary.json
node 계측/T1450_2026-11-28/manual-recipes.cjs
node 계측/T1450_2026-11-28/recipe-reading-evidence.cjs
python3 계측/T1450_2026-11-28/recipe-crosswalk.py
python3 계측/T1450_2026-11-28/prepare-reviewed.py
node 계측/T1450_2026-11-28/index-policy-uses.cjs
git ls-tree -r --name-only 0e2ae3916acdb7380b7eb615a0f3c85d2b41f61d -- scripts | rg '^scripts/test-[^/]+\.(js|cjs|mjs)$' > 계측/T1450_2026-11-28/harness-files.txt
node 계측/T1450_2026-11-28/index-harness-references.cjs > 계측/T1450_2026-11-28/harness-reference-summary.json
node 계측/T1450_2026-11-28/compare-bundle-declarations.cjs
node 계측/T1450_2026-11-28/compare-base-initializers.cjs
node sim/inline-engine.js --check > 계측/T1450_2026-11-28/inline-check.txt
python3 계측/T1450_2026-11-28/find-name-origins.py > 계측/T1450_2026-11-28/name-origin-summary.json
python3 계측/T1450_2026-11-28/prepare-reviewed.py
python3 계측/T1450_2026-11-28/find-expression-origins.py
python3 계측/T1450_2026-11-28/prepare-reviewed.py
```

걷기 전 필수로 남은 것: 사용처별 행 분할, 이름 없는 문 전수, 최초 숫자 출처·현행 측정 여부, 하네스 핀·인라인·v1/v2 사본, T718 현재 83줄 대조와 ⓪~⑤, 실험 손잡이·4미끼, 실제 문을 지나는 실험과 OFF 검증. 서버 전용 문이 랩에서 안 돈 경우는 미검증이며 ‘가) 죽은 수’가 아니다. 실제 라이브 손잡이는 읽지 않았다.
