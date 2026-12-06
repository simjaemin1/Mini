# T1740 셈 다시 하기(새 판 0)
- 기본 율 읽기: `K=$(zcat ../T1697_2026-12-06/r490/t1655-h-1020.json.gz | node -e ...keyF 열쇠...)` 뒤 `T1243_FARM_ON=1 node probe2.js "$K" > decay.json`(economy-sim-v2 의 DECAY_V2 · DECAY_EXCESS_MULT · POTTERY_FOODS 를 읽기만)
- 표: `node tab40.js ../T1697_2026-12-06/r490 decay.json > tab40.md`
