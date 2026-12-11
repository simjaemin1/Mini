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
[chainA] harness 끝 02:57 === T2044: 12건 중 PASS 11 · FAIL 1 ===
- [03:03] chainH(하네스 2차: 미끼 ② 고침) 돌고 있음 → chainB(ci 표 · probe 15+15 · core · srv · lack-order x10 · long)이 harness2.done 뒤에 이어 돈다(단계별 .done · 죽으면 `setsid nohup bash 계측/T2044_2026-12-11/chainB.sh &` 로 다시)
- baseline: chainA(base_on.txt · done_base_on) 따로 돈다
- 덧붙임 첫 의뢰: first-request.js 끝(임업3 wood×2 nearest 0.4s · 농촌17 wood×3 5s · 농촌5 광석 2개 새 사람 못 냄 → 새 사람이 낼 수 있는 의뢰 2개)
[chainH] harness 끝 03:06 === T2044: 12건 중 PASS 12 · FAIL 0 ===
[chainB] ci 끝 03:08
- [03:12] 하네스 2차 12/0 · ci 표/yml/test-ci-list 16/0(1차 cap 120 에 빨 → chainD 가 cap 1200 으로 다시) · 돌아가는 사슬: chainB(probe1→probe2→core→srv→lack-order10→long) · chainD(옛 코드 빨강 e66e30f65 → ci2) · chainE(touched-harness --run, chainD 뒤) · chainA(baseline 1020:400 → base_on.txt)
- 사슬이 죽으면: `setsid nohup bash 계측/T2044_2026-12-11/chain{B,D,E}.sh &` (단계마다 .done 으로 건너뜀) · baseline 은 chainA.sh 안 baseline 줄만 다시
- 남은 것: 결과 읽기 → 보고 · 토큰 줄(session-tokens --since 2026-12-11T02:42) · 첫 의뢰 표 (first-request.js 결과) → /mnt/project-files/T2044/ 에는 보일 것 없음(그림 0)
[chainB] probe1 끝 03:22
[chainB] probe2 끝 03:36
[chainD] ocr 끝 03:40
[chainC] core2 끝 14:19
[chainC] srv 끝 14:28
[chainC] lack-order 1 14:33 === T1582: 22건 중 PASS 22 · FAIL 0 ===
[chainC] lack-order 2 14:39 === T1582: 22건 중 PASS 22 · FAIL 0 ===
[chainC] lack-order 3 14:45 === T1582: 22건 중 PASS 22 · FAIL 0 ===
[chainC] lack-order 4 14:51 === T1582: 22건 중 PASS 22 · FAIL 0 ===
[chainC] lack-order 5 14:56 === T1582: 22건 중 PASS 22 · FAIL 0 ===
[chainC] lack-order 6 15:02 === T1582: 22건 중 PASS 22 · FAIL 0 ===
[chainC] lack-order 7 15:08 === T1582: 22건 중 PASS 22 · FAIL 0 ===
[chainC] lack-order 8 15:13 === T1582: 22건 중 PASS 22 · FAIL 0 ===
[chainC] lack-order 9 15:19 === T1582: 22건 중 PASS 22 · FAIL 0 ===
[chainC] lack-order 10 15:25 === T1582: 22건 중 PASS 22 · FAIL 0 ===
[chainC] 10 끝 15:25
[chainC] ci2 끝 15:29
[chainC] long 끝 16:54
