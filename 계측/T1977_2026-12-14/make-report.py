import json,datetime
from pathlib import Path

out=Path(__file__).resolve().parent
root=out.parent.parent
read=lambda n:json.loads((out/n).read_text())
off=read('off-main-summary.json');base=read('400-summary.json')
r0=read('off-resume-summary.json');r1=read('on-resume-summary.json')
long=read('long-summary.json') if (out/'long-summary.json').exists() else None
partial=read('long-partial.json') if (out/'long-partial.json').exists() else None
pending=not (out/'long120-supervisor.exit').exists()
longstate='진행 중' if pending else ('완료' if long else '미완료 — 제한/종료 기록 참조')
fmt=lambda v: f'{v:.3f}' if isinstance(v,float) else str(v)
tail='—'
if long:
 a=long['arms']['off']['snapshots']['120'];b=long['arms']['on']['snapshots']['120']
 tail=f"사람 {a['population']} ↔ {b['population']} · 밭 칸 {a['farmCells']} ↔ {b['farmCells']} · 헛 완료 {a['duplicateCompletions']} ↔ {b['duplicateCompletions']}"
elif partial:
 a=partial['arms']['off']['snapshots']['120']
 tail=f"사람 {a['population']} ↔ — · 밭 칸 {a['farmCells']} ↔ — · 헛 완료 {a['duplicateCompletions']} ↔ —(켬 미완결)"
labels=['main60','merged60','sbc400','off60-cold','on60-warm','on60-cold','off120','on120']
rows=[];wall=0;started=0;completedDays=0
for label in labels:
 if not (out/(label+'.started')).exists():continue
 started+=1
 if (out/(label+'.done')).exists():
  d=read(label+'.done');wall+=d['elapsedSec']
  target=400 if label=='sbc400' else (120 if label.endswith('120') else 60)
  complete=(d['rc'] in [0,1]) if label=='sbc400' else d['rc']==0
  if complete:completedDays+=target
  rows.append(f"| {label} | {d['elapsedSec']:.3f} | {d['rc']} | {'같음' if d['sourcesUnchanged'] else '다름'} | {len(d['childrenAfterCleanup'])} |")
 else:rows.append(f'| {label} | 진행 중 | — | 실행 전 고정 | — |')
elapsed=(datetime.datetime.now(datetime.timezone.utc)-datetime.datetime(2026,12,14,4,0,tzinfo=datetime.timezone.utc)).total_seconds()/60
token=(out/'token-line.txt').read_text().strip() if (out/'token-line.txt').exists() else '토큰: 최종 보고 직전에 카드 연 시각부터 한 번 실행 예정'
tokenShort='실행 원문은 끝에' if (out/'token-line.txt').exists() else '측정 전(진행보고)'
state='진행보고 — 덧붙임 실행 중' if pending else '검증 보고 — CI 미통과로 착지 보류'
report=f'''합침 충돌 5파일·14구간(뜻 갈림 0) · 끔 60날 = main ○(다른 잎 pop {off['popChangedDays']} · dry {off['dryChangedDays']} · 그 밖 0) · 1020 400날 ↔ 지금 정본 바뀐 잎 pop {base['changedPopLeaves']} · dry {base['changedDryLeaves']} · 그 밖 {base['changedOtherLeaves']} · 연속 = 다시 시작 끔 ○ · 켬 ○ · CI 10/15(실패4·취소1) · 덧 200날 미측정(120날 대체 {longstate}) · {tail} · 회부 1(CI 저장계약·검사 호환) · 쓴 양 장기판 {started}회 시작/완료 {completedDays}날 · 토큰 {tokenShort}

**{state}.** 현재 main 기준 끔 값과 끔·켬 두 팔의 60날 재시작 비교는 통과했다. CI를 통과했다고 쓰거나, 실패 검사를 느슨하게 고치지는 않았다. T1704_CLEAR_ONCE는 기본 끔 그대로다.

재민에게 보일 세 줄:

1. 이 가지는 서버를 다시 켰을 때 마을사람과 하던 일·전쟁을 저장한 상태로 이어받도록 하는 고침이다. 이미 끝난 밭일을 거두는 선택 기능은 기본으로 꺼져 있다.
2. 사람 수 칸은 실제 명부 수로, 마른 밭 칸은 같은 땅의 겹친 기록을 한 번만 세어 채운다. 사람이나 밭을 새로 만드는 변경이 아니다.
3. 현재 비교표의 400일 값과 끔·켬 재시작의 60일 측정값은 같았다. 다만 CI가 10/15여서 착지는 아직 막혀 있다.

GPT2 · 가지 `batch/resume-nocap-1204` · 카드 열기 2026-12-14 13:00 KST(04:00 UTC). 먼저 pull, 짧은 공통, .session의 GPT2를 확인했다. 긴 공통 전체 대신 카드가 지정한 현재 정본 한 줄만 읽었다. 맥 도구·맥 임시 클론은 없으며 컨테이너에서 직접 푸시했다.

| 고정 기준 | 값 |
|---|---|
| 합친 main | d6cf0c9ea4fe1c24a920485ed0921c876bf81e91 |
| 제품 합침 커밋 | 701c127cf44d9d1529236d5d91ec0f41684ac66b |
| 실제 CI 검사 커밋 | 위와 같음 |
| 현재 정본 | 계측/서버기준선_2026-12-13_form.json |
| 정본 SHA256 | {base['canonicalSHA256']} |

main의 생성 블록 밖 워크플로를 보존하고 공식 생성기로 core6·srv3을 다시 썼다. 분류표는 조상577·우리582·main676에서 양쪽 고유 행을 보존해681행으로 합쳤으며 같은 이름의 양쪽 상반 수정은0이다. CI목록16/16, Node22 서버133파일 문법 검사, 관련 기존 하네스5종(clear-once·dry-cells·nocap-resume·snap-ss-install·econ-fieldyield)이 통과했다. 새 하네스·미끼 추가0. touched-harness는 목록을 저장했고 금지된 slicer는 실행하지 않았다.

| 충돌 파일 | 구간 | 보존한 내용 |
|---|---:|---|
| server/villages.js | 3 | main의 T2200 pack/load/rebuild와 이 가지 bodyExit·별칭 복원·onGameTick finally를 함께 보존 |
| server/zone.js | 1 | NPC 행 ID를 남기는 rebuild와 main의 floor memo 무효화 callback을 함께 보존 |
| server/zone-local-db.js | 1 | main의 거래 행·빚 트랜잭션을 그대로 두고 별도 밭 조회·중복 방지 함수를 보존 |
| scripts/ci-class.json | 8 | 이름 기준 3방향 합집합 |
| regress-unit.yml | 1 | 공식 생성기로 core6·srv3 재생성 |

정적 합침에서 둘 중 하나를 버린 뜻 충돌은0이다. CI가 드러낸 저장 조건의 동작 차이는 아래 회부로 분리했다. S4 prepareBodies 함수 전체와 OreOff·t1962Vein 등록 구간은 main과 바이트 같으며, :145 길을 직접 고치지 않았다(`protected-main-regions.json`). 제품·sim·scripts·workflow·public 트리는 실제 CI 머리와 같다(`final-protected-sha.json`).

| 비교 | 경제 지문 | pop·dry 밖 곁 칸 | 끝 지표 | runHash |
|---|---:|---:|---|---|
| main ↔ 합친 끝, 끔60날 | 60/60 같음 | 0 | 같음 | 같음 |
| 합친 끝 1020:400 ↔ 현재 form 정본 | 400/400 같음 | 0 | 같음 | 같음 |
| 끔 연속60 ↔ 날32 재시작 | 60/60 같음 | 전체 곁 칸 차이0 | 같음 | 같음 |
| 켬 연속60 ↔ 날32 재시작 | 60/60 같음 | 전체 곁 칸 차이0 | 같음 | 같음 |

끝 지표는 파일에서 이름이 eight인 묶음 전체(현재9칸)를 비교했다. 60날은 시드1020·가상250ms/날·집 행위 끔·교역 몸0·몸 무제한의 기존 판틀이다. 실제 아이의 상한 env는 unset이며 끔·켬 값도 각 마디에서0·1로 확인했다. 끔 연속은 merged60을 재사용했다. 각 재시작은 날32에서 한 번만 끊었다. 두 팔 모두 같으므로 저장 옵션 분리용 추가 두 판은 실행하지 않았다.

400날은 공식 `server-baseline-check --vclock --plan 1020:400 --par 1`을 현재 form 정본으로 단독 딱1회 실행했다. 실제 아이는 몸1·날250ms·T1704_CLEAR_ONCE=0이다. 51마을×400날=20400칸에서 인구/명부/행 인구, 마른 밭 Set/물리 좌표의 수량 오류0이다. 정본의 pop400·dry368잎과 그에 따른 곁 칸 합지문400만 바뀌었다. 경제·나머지 곁 칸·끝 지표·runHash 변경0. 비교 rc1은 이 허용된 수량 표기 차이이며 판 실패가 아니다. 정본 원본 SHA는 전후 그대로다. 새 정본·후보는 만들지 않았다.

**덧붙임 — 200날 대신 120날: {longstate}.** 실제 외부 60날 시간371.345초, 끝 인구2287, 현재 정본400날 인구7568을 여유 있게 대입한 200날 추정은68.27분이다. 이는 다른 몸 조건의 끝 인구를 쓴 거친 실행 시간 추정이며 미래 인구 실측이 아니다. 카드의120날 대체를 택했다(`addendum-choice.json`). 두 팔은 순서대로, 팔마다 한 아이 프로세스를120날 연속 실행한다. 60날 체크포인트는 없고 각 팔 제한은1790초다. 해1만 잰다. 200날 수는 채우지 않는다.
'''
if long:
 report+='\n| 날 | 팔 | 사람 | 굶어 죽음 | 빈 마을 | 고유 밭 칸 | 일구기 몸·분 | 헛 완료 |\n|---|---|---:|---:|---:|---:|---:|---:|\n'
 for day in ['60','120']:
  for kind,title in [('off','끔'),('on','켬')]:
   m=long['arms'][kind]['snapshots'][day]
   report+='| '+day+' | '+title+' | '+' | '.join(fmt(m[k]) for k in ['population','starved','empty','farmCells','clearBodyMinutes','duplicateCompletions'])+' |\n'
 report+='\n| 날 | 켬/끔 사람 비 |\n|---|---:|\n'
 for day in ['60','120']:report+=f"| {day} | {long['ratios'][day]['populationOnOverOff']:.6f} |\n"
 report+='\n굶어 죽음은 공식 `_fdDeadTot`, 밭 칸은 논·마른 밭을 합친 고유 좌표, 몸·분은 일구기 작업의 이동+현장 작업을 native 게임 시간으로 센 누계다. 수의 풀이는 하지 않는다.\n'
elif partial:
 report+='\n| 날 | 팔 | 사람 | 굶어 죽음 | 빈 마을 | 고유 밭 칸 | 일구기 몸·분 | 헛 완료 |\n|---|---|---:|---:|---:|---:|---:|---:|\n'
 for day in ['60','120']:
  m=partial['arms']['off']['snapshots'][day]
  report+='| '+day+' | 끔 | '+' | '.join(fmt(m[k]) for k in ['population','starved','empty','farmCells','clearBodyMinutes','duplicateCompletions'])+' |\n'
  report+='| '+day+' | 켬 | — | — | — | — | — | — |\n'
 report+='\n켬의 완결 원자료가 아직 없어 그 칸만 비웠다. 미완료를0이나 이전60날 수로 대신 쓰지 않는다.\n'
else:report+='\n120날 양팔의 완결 원자료가 아직 없어 표를 채우지 않았다. 미완료를0이나 이전60날 수로 대신 쓰지 않는다.\n'
report+='''
관찰기의 timing.elapsedRealSec/dayRealSec는 T745가 hrtime도 바꾸므로 **가상 시간**이다. 실제 성능 수로 쓰지 않았다. 외부 감독/러너의 시작·종료 시간과 process.cpuUsage만 시간 추정에 사용했다(`timing-correction.json`). 관찰기와 제품은 판 도중 바꾸지 않았다.

CI [49210710668](https://github.com/simjaemin1/Mini/actions/runs/49210710668)는 실제15잡 중 성공10·실패4·취소1이다. 전체 초록으로 세지 않았다. 긴 잡은60분 한도에서 취소됐고 필수 집계 문도 실패했다. 진행 자료만 담은 `[skip ci]` 커밋은 이 실행을 취소하지 않기 위한 것이며 성공 검사로 세지 않았다. 최초 data 실행의 취소 역시 성공으로 세지 않았다.

| CI 갈래 | 확인한 실패 |
|---|---|
| core3 | T1978: 과거 제품 글자 대조 불일치. 같은 main에서는 통과 |
| server1 | T2200: 다 넓힌 집합3개 이상을 요구하나1개. T2249: SQL/drop 자리 수7을 요구하나6. T2249는 main7/0·이 가지6/1 |
| server2 | T2186: 비원자 상황을 기대한 팔이 이 가지에서 일지 길로 들어가 행/일지 단언 실패. main 대조는 준비 조건에서 진행하지 못해 약3분 뒤 중단, 판정 불가 |
| long | T1996·T2001·T2042·T2063 실패 후 T2077 실행 중 잡 한도60분으로 취소. 100일 검증 완료로 세지 않음 |

빈 소굴도 다음 날·재결성 위상을 잃지 않으려는 이 가지의 체크포인트 조건과, main의 비원자 행·거래 일지 검사가 기대하는 상황이 겹친다. 이를 검사 탓 또는 실제 세계 손실이라고 일괄 단정하지 않았다. 일부 글자 검사 두 개만 main 통과가 확인됐으며 나머지를 “main도 빨강”으로 처리하지 않았다. 상세 수와 실패 원문은 ci-result.json·ci-failures.json·ci-*.log에 있다. 값을 맞추려고 native 저장 조건이나 엄격한 검사를 바꾸지 않았다.

회부1: 위 저장 조건·옛 행 경로·검사 상황의 호환을 정리한 뒤 CI 전체를 다시 확인해야 한다. 현재 60일 동등성 통과가 이 실패들을 면제하지 않는다. 이번 가지는 착지 승인 상태가 아니다.

| 판 | 실제 벽초 | rc | 제품9 SHA 전후 | 종료 뒤 살아 있는 자식 |
|---|---:|---:|---|---:|
'''+ '\n'.join(rows)+f'''

첫 main60·merged60은 도구 연결 교체 때 감독만 사라져 완료 표지가 없었다. 판은 실제 끝났으며 재실행하지 않았다. 남은 timeout의 OS 종료값0, progress.done·실제 러너 종료 시각, 원자료, 실행 전후 소스 SHA로 완료 기록을 복구했다. 이 두 시간은 감독 오버헤드를 뺀 러너 시간이다. timeout 좀비2개는 원래 .done에 별도 명시했고 살아 있는 자식0과 구분했다. 이후 판은 분리된 감독 아래 정상 완료/종료 기록을 쓴다.

완료된 자체 원자료는 SQLite quick_check와 모든 파일 SHA/크기의 압축 해제 스트림 일치를 확인해 압축 보관했다. 큰 묶음은45MiB 조각이다. 검증 뒤 이번 카드가 만든 원본 폴더만 지웠다. 다른 카드의 scratch는 지우지 않았다. `.session`은 GPT2다. 배포·SSH·main/force 푸시·웹/문헌·하위 에이전트0.

쓴 양: 카드 연 시각부터 약{elapsed:.1f}분(환경 시작 대기 제외), 장기판 {started}회 시작·완결 확인 {completedDays}날·완료/종료 판 벽초 합{wall:.3f}; 기존 관련 하네스5종과 별도 main 대조3종(한 종 준비 중단). 도구 호출 약250회(대기 포함·어림), 새 하위 에이전트0.

{token}
'''
dest=root/'보고'/'T1977_2026-12-14.md';dest.write_text(report)
print(dest, 'pending='+str(pending), 'long='+longstate)
