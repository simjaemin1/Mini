# T1830 판틀
- C5 / FD = T1825 판틀(`계측/T1825_2026-12-07/README.md`) + 덧붙일 require 둘: `"/home/user/s5wt/scripts/t1813-war.cjs --require /home/user/s5wt/scripts/t1830-rel.cjs"`(fork.sh 8번째 인자에 통째로)
- R3 = FR 1130 → 1142(끊는 날 1141) · R4 = OFF 926 → 938(937) — 표 가 실측
- 표: `python3 scripts/t1813-table.py C5 FD` · `python3 scripts/t1830-rel-table.py *.t1830rel.json` · `python3 scripts/t1830-rets.py FA=…,… FB=… C3=… C4=… FC=…`(계측/T1813 · T1825 json)
- ★상자 디스크: 판 폴더 /tmp/t1797/<팔> 하나가 1.5 ~ 1.9 GB(체크포인트 DB) — 다 끝난 판은 ck · w.db 를 지울 것
