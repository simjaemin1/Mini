# T1967 진행 (카드 연 시각 2026-12-09T02:04 UTC)
잡 목록: 느린 망(42.5) f=LEAF_FIRST t=LEAF_TODAY — a_1031_f1t0_r1 · b_1031_f1t1_r1 · c_0115_f1t0_r1 · d_0115_f1t1_r1 · (r2 넷) · 날 넘김 판 · 게이트 J1(기준선) J2(core) J3(srv) J4(long) J5(표준 출력) J6(맨 끝 화면)
결과: runs/*.jsonl (한 줄 = 한 판) · gates/ · 시작 02:20
a_1031_f1t0_r1 exit 0 02:30:32 631s
b_1031_f1t1_r1 exit 0 02:43:12 760s
b_1031_f1t1_r1 무효(calOk false · 달력 3/2) → 다시 돌림
J1 끝: 같음 1/1 · 경제 400/400 · 생활층 400/400 · 1678초 (02:43) · J2 core 돎 · gates.sh(J3 J4 J5) 시작 02:45 — 느린 망 줄(drive2)은 게이트 뒤 다시
c_0115_f1t0_r1 무효(calOk false) → 나중에 다시
J3 끝 03:09
J4 끝 03:59
J5 끝 04:01
J6 off1 exit 0 04:06
J6 off2 exit 0 04:10
J6 on1 exit 0 04:13
J6 on1t exit 0 04:17
04:18 J6 를 t1629-pics 로 잘못 돌렸다(잎-날 그림은 t1939-pics still) → 지우고 다시 · b 는 끊김(다시)
J6 off1 exit 0 04:20
J6 off2 exit 0 04:22
J6 on1 exit 0 04:24
J6 on1t exit 0 04:26
J6 끝(04:26): 끔2·켬1·켬+today1 · 소음 칸 밖 0 (네 날) · 켬+today 도 0
b_1031_f1t1_r1 exit 0 try1 04:37:21 632s
d_0115_f1t1_r1 exit 0 try1 04:49:20 719s
d_0115_f1t1_r1 무효(calOk) try1
04:49 1/15 무효 원인 = 1년 1월은 게임 0일(3/1) 앞(음수 날) → 1/15 는 2년으로(--date 의 해). c·d 무효 둘 + 둘째 시도 끊음. 다시 줄 세움
d_0115_f1t1_r1 exit 0 try1 04:58:40 540s
c_0115_f1t0_r1 exit 0 try1 05:07:41 541s
c_0115_f1t0_r1 무효(calOk) try1
c_0115_f1t0_r1 exit 0 try2 05:16:58 557s
x1_cross_1031to1120_f1t0 exit 0 try1 05:23:18 380s
x2_cross_1031to1120_f1t1 exit 0 try1 05:35:24 726s
05:36 b 의 철 판 · x2 의 cross 앞 상태에 그림 못 받은 나무 7(560초) → 진단판 x3(어느 판이 비는지) 을 e 뒤에 돌림; 나머지 줄은 진단 뒤
x3_cross_diag_f1t1 exit 0 try1 05:52:41 428s
drive2 끝 05:52:41
05:58 x3 는 cross 앞 ok(181초) · 안 비는 판 재현 못 함 · x4(x2 와 같은 꼴 · 진단 켬) 한 번 더
x4_cross_diag_f1t1 exit 0 try1 06:19:12 156s
11/20 exit 1 try1 06:19:12 0s
11/20 exit 1 try2 06:19:12 0s
11/20 exit 1 try3 06:19:12 0s
drive2 끝 06:19:12
06:20 x4 는 인자 빠져(--cross 값 없음) 무효 → 다시
x4_cross_diag_f1t1 exit 0 try1 06:33:14 436s
drive2 끝 06:33:14
06:34 x4 도 cross 앞 ok(189초) · 재현 못 함 · 날 넘김 4판 빈 프레임 0
