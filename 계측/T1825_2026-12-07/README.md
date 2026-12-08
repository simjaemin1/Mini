# T1825 판틀
- C4: `bash 계측/T1797_2026-12-07/fork.sh C4 /mnt/project-files/worlds/T1772/OFF-d926-ck.tgz 926 987 "956,986" "250,500,730,852,926" "T1805_MUSTER_REACH=1" /home/user/s5wt/scripts/t1813-war.cjs`
- FC: `... FC /mnt/project-files/worlds/T1787/FR-d1130-ck.tgz 1130 1191 "1160,1190" "250,500,730,852,926,963,1000,1045,1090,1130" "T1805_MUSTER_REACH=1" /home/user/s5wt/scripts/t1813-war.cjs`(관찰기는 절대 길로 — 상대 길은 존이 못 찾음)
- 판 코드 = S5 worktree 02a78103b + T1805 22줄 + T1825 diff(이 가지 2f868ab64 와 같은 villages.js 줄)
- 표: `python3 scripts/t1813-table.py FA FB FC C4`(T1813 FA · FB 폴더는 /tmp/t1797) · 덧붙임 `python3 scripts/t1825-w84.py FC-seg-1130.json.t1813.json 84`
