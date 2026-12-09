# T1911 합침 기록

합친 main:6f8562151(카드에 적힌 cbf1359e0 뒤). 공통 조상5de9535f1. Git 충돌은3파일5구간, 별도 자동합침 문법 오류1곳 =6곳, 뜻 갈림0.

- server/war-snapshot-host.js 1구간: 같은 ensureBodySlot 함수 앞 주석의 유무 충돌. main의 T1908 주석과 동일한 함수 한 벌을 살림. prepareBodies 함수 전체는 origin/main과 바이트 그대로이며 :145 경로는 수정하지 않음.
- scripts/ci-class.json 1구간: 조상536행, 우리541행, main577행을 3방향 합침. 양쪽에서 뜻이 다르게 바꾼 같은 이름 행0. 합친582행, 우리에만 있던5행 및 main에만 있던41행을 모두 보존(class-merge-proof.json).
- .github/workflows/regress-unit.yml 3구간(core본문·srv본문·srv표머리): main의 생성 블록 밖 설정을 보존하고, 합친 분류표에서 공식 자로 core6/srv3을 다시 생성. CI 목록16/16.
- server/villages.js 자동합침1곳: onGameTick의 try와 분리된 finally가 새 _dayEdge 끝으로 붙어 node --check 실패. 기존 finally 한 줄을 onGameTick의 _dayEdge 호출 바로 뒤로 옮김. _dayEdge 함수의 기존 흐름과 반환은 그대로. Node22 서버127파일 문법 통과.

현재 main은 T1929_FAMINE_MF 켬 기본(land1121)과 famine 정본까지 진행됐다. 카드는 cbf1359e0/land1117을 지목한다. 값을 임의로 되돌리는 env는 추가하지 않고 지시된 비교에서 변경 갈래를 보고한다.
