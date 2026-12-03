# T1578 ③ — 661 ms 틱 = 어느 조각인가 (측정만 · 제품 코드 0줄)

**답: 661 ms 틱 = `Roads._rebuildCoarseInc`(roads.js:283 · 불리는 자리 `_t688Rebuild` roads.js:341 ← `_dayRoll` roads.js:716 ← `dayTick` roads.js:729 ← 마감 조각 `roads` villages.js:14828/14561 `state.deps.dayRoads`) 안의 "풀린 길 칸 풀기" 반복(roads.js:305, `for (const k of rel) S.onUnpaved(…)` → zone.js:594 `_t566OnUnpaved`) — 서버를 1,562날 내려 둔 뒤 첫 길 하루 경계에서 다져진 길 칸 14,679개가 한꺼번에 풀리며 칸마다 `_t566Release`(나무 리젠 막음 풀기)를 부른다. 틱 몫을 안 본다(재개 불가 한 덩이 · `TB` 확인 0).**

재현: 659.9 ms(r2) · 1,183 ms(r1 · 귀 하나 적게 · 같은 상자 다른 일과 CPU 를 나눔) · 원 보고 661.3 ms. 같은 조각이 맞다(아래 쪼갠 값).

## 그 틱 안 쪼갬 (r2 · 날 1593 · 게임 틱 659.89 ms · 주인 `zone.js:20792` = 보고의 `zone.js:20730` 이 지금 main 에서 옮겨진 줄)
| 조각 | 파일:줄 | ms | 센 것 |
|---|---|---|---|
| 마감 조각 `roads` (`deps.dayRoads` → `Roads.dayTick`) | villages.js:14828(끝 갈래) · 14561(`addH`) · roads.js:729 | 656.6 | 한 조각 · 틱 몫 안 봄 |
| ㄴ `_dayRoll` | roads.js:716 | 656.35 | 하루 몸통 |
| ㄴ ㄴ `_t688Rebuild` → `_rebuildCoarseInc` | roads.js:341 → 283 | 655.77 | 아래 |
| ㄴ ㄴ ㄴ 등급 날 통(`_i688Day`) | roads.js:285 | 41.75 | 기한 셀 `dueN` 39,160 · 날 통 12일치(`dueDays`) |
| ㄴ ㄴ ㄴ 코스 지도 고치기 | roads.js:288-296 | 2.31 | 바뀐 코스 칸 `tgN` 12,945 |
| ㄴ ㄴ ㄴ 다져진 길 풀림 목록(`rel`) 짓기·`S.paved` 지움 | roads.js:297-304 | 9.75 | `I.low` 14,679 → `rel` 14,679(`relN`) |
| ㄴ ㄴ ㄴ **풀림 콜백 반복** `S.onUnpaved(x,y)` | **roads.js:305** → zone.js:594 `_t566OnUnpaved` → `_t566Release` | **601.68** | **14,679 칸 · 칸당 약 41 µs** |
| `flushDaily` · `_t1529DecayOut` | roads.js:456 · 601 | < 0.5 (적힘 없음) | 얼린 행만(쓰기는 다음 틱들 `_flushStep` 이 틱 몫으로) |
| GC (perf_hooks `gc` 사건, 틱과 겹친 것) | — | 27.2 (10건) | 틱의 4% — 주범 아님 |
| 같은 틱 나머지 | villages.onGameTick 등 | ≈ 3 | |

날 1594 의 같은 조각은 3.2 ms(풀림 3칸 · 기한 1,645) — 한 번뿐인 점프 날 덩이다.

## 100 ms 넘은 틱 전부 (두 번 돌림 · 같은 저장 d31 · 점프 1562 · 울타리 1 · 팔 on)
| 판 | 날 | ms | 주인 | 마감 조각 · ms | GC ms(건) | 길 하루 쪼갬 |
|---|---|---|---|---|---|---|
| r1 | 1592 | 515.2 | zone.js:20792 | (조각 없음 · villages.onGameTick 87.5 + t1034Flush 88.6) | 52(9) | 귀 없음 |
| r1 | 1592 | 119.3 | http:/startinfo | — | 1.2(1) | |
| r1 | **1593** | **1183.3** | zone.js:20792 | **roads 1156.2** | 19.9(11) | 귀 없음(r1) |
| r1 | 1595 | 105.0 | zone.js:20792 | econ:trade 99.6 | 4.3(1) | |
| r1 | 1595 | 155.9 | zone.js:20792 | econ:caravan 152.4 | 3.0(1) | |
| r1 | 1595 | 1670.3 | villages.js:25793 | (맨 끝 — 끝낼 때 도는 일) | 123(44) | |
| r2 | 1592 | 529.4 | zone.js:20792 | (조각 없음) | 77.1(8) | |
| r2 | 1592 | 154.3 | http:/startinfo | — | 1.3(1) | |
| r2 | 1592 | 161.3 | zone.js:20792 | (조각 없음) | 0 | |
| r2 | **1593** | **659.9** | zone.js:20792 | **roads 656.6** | 27.2(10) | `_t688Rebuild` 655.8 · `_dayRoll` 656.4 |
| r2 | 1593 | 142.8 | zone.js:20792 | econ:trade 127.6 · life:쉼표 11.6 | 2.2(1) | |
| r2 | 1594 | 104.8 | zone.js:20792 | events 97.1 | 5.2(2) | |
| r2 | 1595 | 105.1 | zone.js:20792 | econ:trade 96.6 | 3.1(1) | |
| r2 | 1595 | 164.5 | zone.js:20792 | econ:caravan 147.9 | 3.8(2) | |
| r2 | 1595 | 1739.4 | villages.js:25793 | (맨 끝 — 끝낼 때) | 175.6(33) | |

주의: 1592 의 515~529 ms 틱은 존이 뜬 뒤 점프 직전 틱(부팅 쪽 · 마감 조각 아님 · 이 카드 물음 밖). 날 1595 끝의 1.7 초는 판을 끝내는 SIGTERM 쪽 일. 원 보고의 "점프 날 마을 마감 조각"은 마을(villages) 조각이 아니라 villages 마감 줄에 낀 **길(roads) 하루 조각**이다.
CPU: 이 판들은 다른 세션의 긴 세계 돌리기(`/var/tmp/t1578a`)와 4 CPU 를 나눠 썼다 — r1(1,183 ms)이 r2(660 ms)보다 느린 것은 그 때문으로 본다(조각이 같다).

## 계단 · 문턱 (이 길에서 값이 뛰는 곳)
- roads.js:297 `if (S.paved.size && I.low.size)` — 풀릴 칸(`I.low`) 수가 그대로 반복 수. 서버를 오래 내려 두면 기한이 다 지난 다져진 길이 첫 경계에 한꺼번에 풀린다(날 1593 14,679칸 → 1594 3칸).
- roads.js:305 반복은 **예산 확인 없음**(`TB.out`/`TB.slice` 안 부름) — villages.js `_drainTickJobs`(15146 `_B = TB.left(TICK_SLICE_MS)`)는 조각 **사이**에서만 끊는다 — 한 조각이 큰 것은 못 쪼갠다. 같은 모양: villages.js:15175 `while (… Date.now() - f0 < _B …)`.
- zone.js:594 `_t566OnUnpaved`: `gameDayNow()` 가 유한이 아니면 `_t566RelPend` 줄로 미룸(그 갈래는 이 판에서 안 탐), 아니면 즉시 `_t566Release`.

## 돌린 법
`RAW=/var/tmp/t1578b bash scripts/t1578b-mk.sh 31`(날 31 저장 · 약 1분) → `RAW=/var/tmp/t1578b bash scripts/t1578b-run.sh r2 on src=31 day=60000 jump=1562 fence=1 ndays=3 cap=900`(약 3분) → `node scripts/t1578b-table.js /var/tmp/t1578b/raw/r1 /var/tmp/t1578b/raw/r2`. 귀: `t1578b-gc.js`(GC) · `t1578b-roads.js`(roads.js 글자 끝 감싸개 · 디스크 무변) · 기존 `t1526-probe.js`.
