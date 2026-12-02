# T1558 진행 (상자 다시 뜨면: `bash /home/user/Mini/계측/T1558_2026-12-02/launch.sh` — 멱등 · 끝난 판은 건너뜀)
- head a23a76c57(T1544 `T1544_BANDIT_SAVE` · `T1517_WAR_SNAP` 둘 다 들어 있음 · 둘 다 기본 끔 · 도적 `ENABLE_BANDITS` 기본 켬) · 시드 1020 · `T400_BUILD_ACT=0 VILLAGE_CARAVAN_MAX=0 T745_VCLOCK=1`
- 켠 팔 K = `ENABLE_BANDITS=1 T1544_BANDIT_SAVE=1 T1517_WAR_SNAP=1` · 기본 팔 D = 손잡이 안 줌
- 판 폴더 /home/user/t1558-out/runs/<id> · 끝 표시 /home/user/t1558-out/done/<id> · 덤프 · DB 는 상자에만(커밋 0)
- 레인 4: A = u500k → c100d · B = u500d → c100k · C = c300k → c200d · D = c300d → c200k (레인당 800 ~ 900날)
- 걸린 시간 어림: 처음 54날이 11분(≈ 12초/날 · 세계가 커지면 더 느림 · T1548 도적 끔은 평균 7.8초/날) → 레인당 약 3.0 ~ 3.5시간 · **띄움 2026-12-02T23:35Z · 예상 끝 2026-12-03T03:00Z ~ 03:30Z**
- 점검: 예상 끝 시각에 한 번(그 전엔 30분마다 done 파일 수만)
