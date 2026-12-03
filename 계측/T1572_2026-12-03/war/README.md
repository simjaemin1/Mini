# T1572 할 일 1 — 전쟁 교전(맞붙음) 한가운데 종료 저장 → 되살림 (측정만 · 제품 무변)

재현(저장소 루트에서 · 판 하나 ≈ 5~7분 · 힙 3GB · 결과는 `/tmp/t1572-out/runs/<이름>/`):
1. `W="ENABLE_BANDITS=0 WAR_FIXTURE=assault WAR_FIXTURE_DAY=40 T1548_FIX_ONCE=1"; bash 계측/T1572_2026-12-03/war/job.sh uW 70 - - $W`   (안 끈 판 + 교전 틱 읽기 `midcut.jsonl`)
2. `bash 계측/T1572_2026-12-03/war/job.sh cF0 70 60 fight $W T1572_SKIP=0`   (교전 첫 틱 — body.fight 가 처음 non-null 인 프레임 끝에서 SIGTERM → T728 종료 저장 → 새 프로세스 → 70날) · `cF8` = `T1572_SKIP=8` (교전 한가운데 틱 308)
3. 대조: `job.sh cM45 70 60 phase:45:2 $W` (교전 없는 날 45 · 그 날 안 프레임 2) · `job.sh cD40 70 40 - $W` (T1308 날 경계 끊기 그대로)
4. 견줌: `node 계측/T1548_2026-11-30/t1548-table.js /tmp/t1572-out/runs uW:cF0:40:교전첫틱` (T1548/T1552 표 · 인구 + 마을별 인구 지문) · `node 계측/T1572_2026-12-03/war/cmp.js /tmp/t1572-out/runs uW:cF0:40:교전첫틱` (칸 단위 · 날마다 · `_t719N` 제외)
5. 칸 → 마을·필드: 같은 판에 `T1548_DUMP=46,59,60` 을 더 주고 `node 계측/T1572_2026-12-03/war/vdiff.js <안끊음 dump> <껐다켠 dump>` (`queue4.sh` 참고) · 갈린 `_shelter` 원값 = `T1572_SHEL=1`(읽기만 · `queue7.sh`)

파일: `midcut-hook.js`(틱 끊기 훅 — `SimVillages.onGameTick` 을 감싸 프레임 끝에서 전쟁 몸 `body.fight` 읽기 · 규칙에 닿으면 멈춤 덤프 쓰고 자기에게 SIGTERM · 가상 시계 위상/체크포인트/이어 받기는 t1308 러너 그대로) · `job.sh` · `queue1~7.sh`(실제 돌린 순서) · `cmp.js` · `vdiff.js` · `table-*.md` · `logs/`.
