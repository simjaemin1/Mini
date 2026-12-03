# T1572 할 일 1 — 도적 약탈 싸움 한가운데(틱 단위) 종료 저장 → 껐다 켬 → 안 끈 세계와 20날 견줌
제품 코드 무변 · 커밋 0. 판 자 = `tick-cut.js`(T1552 `raid-pair.js` 틀 · 날 훅 대신 하네스 틱 훅 `H.tickBodyExits` 첫 줄).
## 재현 (레포 루트에서 · 판 하나 ~0.5초 · 부모 한 번 = 안 끈 판 1 + 끊은 판 8)
    node 계측/T1572_2026-12-03/raid/tick-cut.js --battle --ticks 1100,1199,1200,1201,1202,1210,1350,1500   # T1431_RAID_BATTLE=1 T1459_LOOT_GROUND=1
    node 계측/T1572_2026-12-03/raid/tick-cut.js           --ticks 1100,1199,1200,1201,1202,1210,1350,1500   # 그냥(econ _raidScrum)
산출: `result-{battle,plain}-….json`(칸별 atCut · firstTickDiff · firstDayDiff · diffKeysByDay) · `trace-*.json`(안 끈 판 변화 틱 표) · `run-*.txt`.
틱 번호 = 하네스 100ms 틱(1부터). 하루 = 300틱, 하네스 첫 날 400 → 틱 300k 끝에 날이 k+400 로 넘는다(만남 = 틱 1200 끝 = econStep(403) → 곧바로 dayClose(404)).
"끊김 N" = N 번째 틱이 돌기 직전(앞 틱이 다 끝난 상태)에 저장 → 몸 지움 → `_t1544Probe.reboot`(= 도적 층 비영속 칸 비움 + `restore` + `_bindRest`).
## 한계 · 판 자가 흉내 낸 것
- 저장 호출: `t1544Save`(bandits.js:2379) 몸통 = `save(S.host.world.day)` 를 `B._t765Probe.save(world.day)` 로 직접 부른다 — 하네스에선 `S.ready=false`(init 안 돎)라 `t1544Save` 가드가 막아 줄이 안 써진다(실측: rows 불변). 라이브 존은 ready=true.
- 비운 것: 도적 몸(players·npcs·bodyExits 지움) + reboot 가 비우는 `S.pairs · t1079P · t1104T · t1404ByE · t1459 · bodies`(bandits.js:2556). `S.t1459`(더미) 비움이 이 결과의 원인.
- 못 비운 것(같은 프로세스): villages/econ 층 — `W.caravans`(c._raidLoss 포함), 호위·행상 몸, villages state. 진짜 재시작은 이쪽을 `villages.t728Shutdown` 저장(`serializeEcon` · `_t728Meta`)에서 되살린다 — 이 판은 그 왕복을 안 쟀다(= 이쪽이 맞게 되살아난다고 가정한 판).
- 싸움 객체: 없다 — 싸움은 `_t1431Fight`(bandits.js:2131) → `caravan-battle.raidBattle`(sim/caravan-battle.js:85) **동기 한 호출**(씨 고정 · 헤드리스 battle-core)로 만남 틱(1200) 안에서 끝난다. 틱을 가로지르는 전투 객체가 없어 흉내 낼 것도 없다. 몸 hp 는 안 깎인다(battle: 도적 사망 0 · 몸 hp 100 그대로). 그냥 판은 같은 틱에 몸 하나가 hp 0 · isDown.
