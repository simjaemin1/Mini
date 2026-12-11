# T2044 진행 (카드 열림 2026-12-11T02:42Z · S15)
- [x] main 합침(ci-class.json 충돌 → main 쪽 + lack-order 줄)
- [x] 뿌리: 픽스처(관측 소켓 P0 이 광장 청크를 켜고 큐 틱당 8채 → P1 접속) — 되돌림 팔 welcome 724 + 뒤 방송 668 (겹침 668) · 끔(T1529_WELCOME_BOX=0) 팔도 652 겹침
  뿌리 줄: welcome 건물 = server/zone.js `_t1453WelBlds`/`activeChunkBuildings`(큐에 남은 것까지 싣는다) ↔ 큐 드레인 `updateActiveChunks` 끝 `broadcast(buildings_spawn)`(players 전부)
- [x] 고침 `_t2044Mark`/`_t2044Cast` (T2044_WELCOME_ONCE 기본 켬 · =0 되돌림) — 스크래치 팔 4개 확인(고침 겹침 0 · P0 방송 724 같음 · 쥔 집합 724 같음)
- [ ] 하네스 test-t2044-welcome-once.js 전체(chainA)
- [ ] 분류표 줄 + --write-yml + test-ci-list
- [ ] pm-old-code-red.sh
- [ ] probe 30판 / 정본 1020:400 / core / 서버 / lack-order 열 판
- [ ] 덧붙임 첫 의뢰(T1879 live-d100b)
- [ ] 보고
