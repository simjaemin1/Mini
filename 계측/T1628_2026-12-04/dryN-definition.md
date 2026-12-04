# `_dryN` 정의와 종전 시각

제품 `server/villages.js`에서 dry는 **dryfield(논이 아닌 밭)** 이다. `_dryN`은 그 타일의 파생 개수이며, 사람/갈증/굶주림 수가 아니다. `_farmSet`은 논과 밭 전체, `_drySet`은 그중 밭 셀이다. `_fieldBridge`(15505~)와 실제 작물 물 공급은 Set을 직접 읽는다. `_dryN`을 경제 가격·출생·직업 선택 입력으로 읽는 활성 줄은 0이다.

제품 읽기/쓰기 전수는 `dryN-inventory.txt`에 있다(수정 전 원문 줄번호). 초기 빈 마을4143, DB materialization11801, 잠든마을 fixture26378/26437은 초깃값 쓰기다. 건물 제거8848은 감소, 실제 개간19430은 증가, `_t1608Recount`14445는 Set.size로 정규화한다. 읽기는 부팅 실물화 집계11956과 개간/제거의 자기증감이다. `scripts/` 자의 farmN/dryN 열은 부팅/진단 관측이며 경제 입력이 아니다. `test-t1587-nocap-resume.js`는 틱 끝 dry 정규화를 검사한다.

T1621 이전 `_t1608Recount` 호출은 메모리 복원 `_t740Restore` 꼬리1938과 `onGameTick` finally14537이다. 즉 하루 마감만 한 번이 아니라 **매 onGameTick 종료**, 마감 여러 조각을 실행한 뒤에도 실행된다. 장부 `scanDay`는 그 틱 내부이므로 finally보다 앞일 수 있다. T1621은 `syncVillagePop`3436에서 이 함수가 반환한 현재 인구를 공유하면서, 종전보다 앞선 pop 조각에도 밭 개수를 다시 셌다. 인구를 현재로 만드는 의도에 밭 관측시각 변경은 포함되지 않는다. 밭 정규화는 복원/매틱 finally의 기존 시각에만 보존해야 한다.

수정 범위의 기존 문턱: sync 가시몸 cap/maxDelta, recovery의 50날/100날/N<5/foodThreshold, bandit 이동·몸 cap. 이번 카드는 그 문턱·RNG·게임행동 입력을 바꾸지 않고 파생 인구 관측만 갱신한다. 새 욕구/계수/연속식 없음.
