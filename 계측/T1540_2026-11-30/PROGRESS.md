# T1540 진행(상자 다시 뜨면 `bash /home/user/t1540-out/launch.sh` — 멱등 · 끝난 판은 건너뜀)
- 판 폴더 /home/user/t1540-out/runs/<id> · 끝 표시 /home/user/t1540-out/done/<id> · 관찰기·표·견줌 계측/T1540_2026-11-30/
- 판: u230(안 끊은 230날) · c50/c100/c150/c200(그 날 껐다 켜 30날) · c100k0(훅 끔) · c100k0b0(훅 끔 + BOOT_BOUND=0) · u125nb/c100nb(도적 끔 쌍) · n12c/d(잡음 견줌)
- 12:5x 현재: u230 · c50 · c100 · c150 · c100k0 · u125nb 끝. 남은 것 c200 · c100nb · c100k0b0. 표 `node 계측/T1540_2026-11-30/t1540-table.js`. 덤프 견줌 `t1540-diff.js A.json B.json`
- 다음: 남은 판 끝 → 표 → 보고/T1540_2026-11-30.md 쓰고 push
