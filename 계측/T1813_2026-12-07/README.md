# T1813 판틀
- ㉠ ㉡: `bash 계측/T1797_2026-12-07/fork.sh FA|FB /mnt/project-files/worlds/T1787/FR-d1130-ck.tgz 1130 1191 "1160,1190" "250,500,730,852,926,963,1000,1045,1090,1130" "[T1805_MUSTER_REACH=1]" scripts/t1813-war.cjs`
- ㉢: `... C3 /mnt/project-files/worlds/T1772/OFF-d926-ck.tgz 926 987 "956,986" "250,500,730,852,926" "T1805_MUSTER_REACH=1" scripts/t1813-war.cjs` — 날 948 에서 끊음
- 표: `python3 scripts/t1813-table.py FA FB C3`(폴더 /tmp/t1797/<팔> · 30초 표본 /tmp/t1813-samples-<팔>.txt)
- W49 못 모인 몸 표: 도는 존에 `node scripts/t1813-cdp-eval.js <pid> /home/user/s5wt <out>`(kill -USR1 · CDP · `t1813-probe.cjs`)
- 판 코드 = S5 worktree 02a78103b + T1805 22줄
