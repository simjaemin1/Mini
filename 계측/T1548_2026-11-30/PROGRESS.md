# T1548 진행(상자 다시 뜨면: `bash /home/user/Mini/계측/T1548_2026-11-30/launch.sh && bash /home/user/Mini/계측/T1548_2026-11-30/launch2.sh` — 멱등 · 끝난 판은 건너뜀)
- 판 폴더 /home/user/t1548-out/runs/<id> · 끝 표시 /home/user/t1548-out/done/<id> (커밋 0 — 덤프 · DB 는 상자에만)
- 긴 판(launch.sh): u400nb · c100nb400 · c200nb400 · c300nb400 (모두 ENABLE_BANDITS=0 · 400날)
- 조건 판(launch2.sh · 센서스 관찰기 t1548-observe2.js): uK/cK70 · uW/cW50~80(1차 · 픽스처 다시 선포로 무효) · uW2/cW40/cW41 · uWS/cWS40/cWS41(T1517_WAR_SNAP=1) · uSG/cSG44 · uSGS/cSGS44 · uB2/cB2(다리 손질)
- 표 `node t1548-table.js <판 폴더> <안끊음:켠:저장날:이름>…` · 칸별 견줌 `t1548-cells.js` · 건물 번호 `t1548-ids.js` · 조건 세기 `t1548-cond.js`(덤프) · `census-summary.js`(센서스) · 칸 이름 합집합 `t1548-union.js`
