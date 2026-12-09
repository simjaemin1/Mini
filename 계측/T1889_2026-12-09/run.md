# T1889 판 돌린 줄 (S12 · 2026-12-09)

워크트리: `git worktree add --detach /home/user/fdr origin/batch/farm-day-real-1206` (1d92da18d) · `node_modules` 는 Mini 것을 심볼릭 링크(가지 간 package.json 차이 없음).
판틀 = T1682 `run82.sh` 그대로. 다른 것은 ① CAP 인자(빈 값 = `VILLAGE_NPC_CAP` 을 env 에서 지우고 안 줌), ② 시드 인자, 이 둘뿐이다 → `run89.sh`.

```bash
# 일 1 — 몸 1 (T1683 켬 판틀 · VILLAGE_NPC_CAP 안 줌 → 러너 KID_CAP '1') · 1020 × 400날 · 관찰기 lib-t1539-yield + T1690
bash 계측/T1889_2026-12-09/run89.sh /home/user/Mini/계측/T1889_2026-12-09/r400 c1 400 1020 "" /home/user/fdr T1683_HAND_HOURS=1 T1690_OBS=1
```

```bash
# 덧붙임 — 무제한 T1683 켬 판틀 · 시드 7 × 400날 (60분에서 끊음: 존 자식에 SIGTERM → 'exit' 저장)
bash 계측/T1889_2026-12-09/run89.sh /home/user/Mini/계측/T1889_2026-12-09/s7 h7 400 7 Infinity /home/user/fdr T1683_HAND_HOURS=1
```

```bash
# 재현 확인 — 무제한 T1683 켬 판틀 · 1020 × 15날, T1683 h 의 t1655 days 앞 14날과 줄 칸 0 ~ 9 를 맞춤(cmp10.js)
bash 계측/T1889_2026-12-09/run89.sh <scratch>/chk h 15 1020 Infinity /home/user/fdr T1683_HAND_HOURS=1
```

```bash
# 표
cd 계측/T1889_2026-12-09 && node 셈89.js > 표89.txt 2> 셈89.err
```

```bash
# T1690 tab90 (c1 · 날 1 ~ 159 와 판 전체)
node /home/user/fdr/계측/T1690_2026-12-06/tab90.js <c1 days jsonl> > 계측/T1889_2026-12-09/tab90-c1-399.md
```
