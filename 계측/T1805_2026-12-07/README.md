# T1805 판틀
- 표 1 판: `bash 계측/T1797_2026-12-07/fork.sh T5A /mnt/project-files/worlds/T1772/OFF-d926-ck.tgz 926 929 "" "250,500,730,852,926" "" scripts/t1805-obs.cjs`
  → `off-d927-928.t1805.json`(tables[0] = 날 927 · tables[1] = 날 928 · rows 몸마다 · hist = 걸음 기억 내력)
- 끔 ↔ 켬 판: 같은 fork.sh · 끝 933 · env 끔 `T1805_TABLE_DAYS=932` / 켬 `T1805_MUSTER_REACH=1 T1805_TABLE_DAYS=932`
- 코드: 판은 S5 worktree(02a78103b) + 이 가지와 같은 villages.js 22줄(`git diff` 그대로 apply)
