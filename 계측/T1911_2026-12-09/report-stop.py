from pathlib import Path
import json,hashlib,subprocess
root=Path(__file__).resolve().parents[2];p=Path(__file__).resolve().parent
read=lambda n:json.loads((p/n).read_text())
a=read('60-summary.json');counts=read('60-count-summary.json');b=read('400-summary.json');c=read('400-current-summary.json');ci=read('ci-result.json');done=read('completion.json')
assert b['changedOtherLeaves']>0 and b['stopRequired']
assert len(ci['jobs'])==15 and all(j['status']=='completed' and j['conclusion']=='success' for j in ci['jobs'])
tokens=(p/'tokens.txt').read_text().strip();assert tokens.startswith('토큰:')
source='26d1103584b8faa65985eba110b256df316985e5'
files=['server/villages.js','server/war-snapshot-host.js','server/zone.js','server/zone-local-db.js','server/bandits.js','server/village-site-rows.js','sim/economy-sim.js','sim/economy-sim-v2.js','sim/war-core.js','scripts/ci-class.json','.github/workflows/regress-unit.yml']
proof={}
for f in files:
 old=subprocess.check_output(['git','show',source+':'+f],cwd=root);now=(root/f).read_bytes();assert old==now,f;proof[f]=hashlib.sha256(now).hexdigest()
(p/'final-protected-sha.json').write_text(json.dumps(proof,indent=2)+'\n')
for f,h in read('canonical-input-sha.json').items():assert hashlib.sha256((root/f).read_bytes()).hexdigest()==h
resources={k:read(k+'.done') for k in ('main60','merged60','sbc400')}
assert all(d['sourcesUnchanged'] and not d['childrenAfterCleanup'] for d in resources.values())
for n in ('main60','merged60','sbc400'):assert read(n+'-archive.json')['filesVerified']
wall=sum(d['elapsedSec'] for d in resources.values());current_ok=c['changedOtherLeaves']==0
assert current_ok,'revise the plain-language conclusion if current baseline also differs'
short_token='못 잼(끝에 실제 원문)' if '못 잼' in tokens else '끝에 실제 원문'
resource_rows='\n'.join(f"| {k} | {v['elapsedSec']:.3f} | {v['rc']} | 같음 | 0 |" for k,v in resources.items())
comparison_rows='\n'.join(f"| {name} | {x['changedPopLeaves']} | {x['changedDryLeaves']} | {x['changedOtherLeaves']} | {x['sideAggregateLeaves']} | {len(x['economicDifferentDays'])} | {len(x['endEightDifferences'])} | {'같음' if x['runHashSame'] else '다름'} |" for name,x in [('카드 land1117',b),('현재 famine',c)])
text=f"""합침 충돌 6곳(Git5 · 자동합침 문법1 · 뜻 갈림0) · 끔60날 = main ×(경제9/60 같음 · pop60날 · dry51날 · 그밖1447날×필드) · 1020 400날 ↔ 카드 정본 바뀐 잎 pop {b['changedPopLeaves']} · dry {b['changedDryLeaves']} · 그밖 {b['changedOtherLeaves']} · 켬 연속 = 다시 시작 미실행 · 미실행(중단 조건) · CI 15/15 · :145 길 덮음 ○(작은 원자저장18/18) · 덧200날 사람 끔 — ↔ 켬 — · 밭 칸 — ↔ — · 헛 완료 — ↔ —(중단으로 미실행) · 회부1 · 쓴 양 서버3판/520날/{wall:.3f}벽초 · 토큰 {short_token}

**카드에 적힌 기준으로는 중단 조건에 걸렸다.** 요청된 land1117 대조에서 pop·dry 밖 변경이0이 아니므로, 이후 끔·켬 재시작 대조와200날(또는120날) 쌍은 실행하지 않았다. 같은400날 결과를 현재 famine 정본과 대조하면 pop·dry 밖은0이다. 합침 코드의 회귀라고 단정하지 않고, 카드의 기준 갱신을 회부한다.

재민에게 보일 세 줄:

1. 이 가지는 서버를 다시 켰을 때 마을사람과 하던 일·전쟁을 저장한 상태로 이어받도록 하는 고침이다. 이미 끝난 밭일을 거두는 선택 기능은 기본으로 꺼져 있다.
2. 사람 수 칸은 그날 실제 명부 수로 채우고, 마른 밭 칸은 같은 땅의 겹친 기록을 한 번만 센다. 사람이나 밭을 새로 만드는 변경이 아니다.
3. 빠르게 돌린400일에서는 현재 비교표의 실제 인구·곡식 등 세계 값이 같았다. 다만 카드가 지목한 예전 비교표와는 달라, 이번 착지 검증은 정해진 지점에서 멈췄다.

GPT2 · 가지 `batch/resume-nocap-1204` · 카드 열기2026-12-09T01:25 UTC. 먼저 pull, 최신 짧은 공통, .session의GPT2를 확인했다. 긴 공통 전체는 읽지 않았다.

| 구분 | 커밋/정본 |
|---|---|
| 카드가 지목한 비교 main | cbf1359e0 |
| 실제 합친 origin/main | 6f8562151 |
| merge commit | {source} |
| 합침 부모 | ca2f8bba7 · 6f8562151 |
| CI가 실제 검사한 머리 | {ci['head']} |
| 카드의 정본 | 서버기준선_2026-12-08_land1117.json |
| 현재 main의 정본 | 서버기준선_2026-12-09_famine.json |

현재 main은 카드 뒤에 식량 수요의 기본을seen으로 바꾸고, 기근 배분 고침도 켬 기본으로 바꿨다. 정본도land1117→seen→famine으로 넘어갔다. 따라서 지정 main과 합친 끝의 비교에는 이 후속 변경이 함께 들어간다. 이를 이 가지 고침만의 영향으로 단정하지 않았다(`baseline-drift.txt`). 정본 원본을 고치거나 새 후보를 만들지 않았고, 값을 맞추려고 새 기본값을 끄지도 않았다.

| 합침 자리 | 맞춘 방법 |
|---|---|
| war-snapshot-host.js,1구간 | 같은ensureBodySlot 함수 한 벌과main의T1908 주석을 보존. prepareBodies 함수 전체는main과 바이트 같고 :145 경로 직접 고침0 |
| ci-class.json,1구간 | 조상536·우리541·main577→582행을3방향 합침. 우리에만5행·main에만41행을 모두 살림. 같은 이름을 양쪽이 다르게 고친 행0 |
| regress-unit.yml,3구간 | main의 생성 블록 밖 설정을 보존하고 공식 생성기로core6·srv3 재생성 |
| villages.js,자동합침1곳 | onGameTick의try와 갈라져_dayEdge 끝에 붙은finally 한 줄을onGameTick의_dayEdge 호출 뒤로 옮김 |

`resolutions.md`, `class-merge-proof.json`에 위치별 증거가 있다. Node22로 서버127파일 문법 검사 통과, CI목록16/16 통과. 전체 합침의 공백 검사는 희소 체크아웃 밖main의 큰 계측blob을 가져오다가 디스크 부족으로 실패했으며, 이를 통과로 세지 않았다. main 대비 바뀐 코드 경로만 좁혀 검사한 결과는0줄이다(`changed-code-whitespace.txt`). 원본은Git/원격에 보존하고 예전 tracked 계측·보고 일부만 작업 폴더에서 희소 제외해 공간을 확보했다.

끔60날은 T1704와 같은 시드1020·가상250ms/날·집 행위 끔·교역 몸0 조건이다. 러너에Infinity를 주었고 실제 아이의 상한env는unset이었다. 카드의main과 합친 끝을 각각1회, 동시 최대2판으로 돌렸다. 경제 지문은9/60날 같고 나머지51날이 달랐다. 곁 칸은pop60날·dry51날·그밖1447날×필드, 끝8지표와runHash도 달랐다.

각3060마을·날의 수량 대조에서 합친 끝은 사람 수/명부/공식 인구 벡터와 마른 밭 수/고유Set/DB좌표가 모두 맞았다. 지정main의 이60날 자료에는pop곁칸이 없고, 마른 밭 캐시가 고유 좌표 수보다 컸던 칸은137개다. 합친 끝은 두 수량 오류0, 공식H6 검증 오류0이다(`60-summary.json`, `60-count-summary.json`).

merged60 시작 시 merge commit이 마무리 중이라 .started의HEAD는 이전ca2다. 실제 실행한workingtree 제품9파일의SHA는 최종merge commit과 전부 같으며, 판 끝에도 불변이다(`merged-start-source-proof.json`). 소스를 고치며 돌린 판은 아니다. control은 정확히cbf의 별도worktree였다.

시드1020의400날은 카드의land1117파일을 인자로 공식server-baseline-check에 딱1회 넣어, 혼자 실행했다. 실제 아이는 몸 상한1·날250ms다. 경제/곁칸/수량검사 모두400날이며51마을×400=20400칸, 수량 오류0이다. 비교rc1은 정본과 값이 다르다는 결과이고 판의 중도 실패가 아니다.

| 같은400날 결과를 읽은 기준 | pop잎 | dry잎 | 그밖잎 | 곁칸 합지문(파생) | 경제 다른 날 | 끝8 다른 잎 | runHash |
|---|---:|---:|---:|---:|---:|---:|---|
{comparison_rows}

그밖은 경제 지문 잎·pop/dry밖 곁 칸 잎·끝8잎·runHash의 합이다. 전체 곁 칸 합지문은pop/dry만 바뀌어도 달라지므로 따로 셌다. 카드 정본의 그밖33,397은 경제19,778 + 나머지 곁 칸13,611 + 끝8의7 + runHash1이다. 현재 famine 정본과는 경제400/400, pop/dry밖 곁 칸, 끝8과runHash가 모두 같다. 추가 판을 돌린 것이 아니라 같은 원자료를 두 정본으로 읽었다.

두 정본 모두 원본SHA불변을 확인했다(`canonical-input-sha.json`). `400-summary.json`과`400-current-summary.json`에 전수 결과, 각changed-leaves파일에 경로와 이전/이후 값이 있다. 이전T1704 후보를 새 정본으로 승격하지 않았다. 이 결과가 켬 기본 판정이나 새 합침의 재시작/장기 검증을 대신하지 않는다. 미실행한 칸을 이전T1704 결과나 이번60날 숫자로 채우지 않았다.

:145 질문의 한 줄 답은 **최종 부팅/복원 끝에서는 덮음○**다. S4 기존 하네스에서T1608 restore고리만 남겨도 몸 칸18/18·되살림18/18이고, 양쪽 등록이 있는 판과 세계 값이 같다. prepareBodies 직후, restore가 오기 전에도 등록된다는 뜻은 아니다. main의S4 앞단 등록은 그대로 보존했다. 이 수는6마을·상한3의 작은 원자 저장 대조이며, 라이브1563명 전수라고 쓰지 않았다(`slot145-proof.json`).

관련 기존 하네스5종(clear-once, dry-cells, nocap-resume, snap-ss-install, econ-fieldyield)이 통과했다. 새 하네스나 미끼를 추가하지 않았고 기존 엄격한 단언과 미끼를 유지했다. 만진 함수에 닿는 하네스 목록은`touched-harness.txt`에 기계 출력으로 보관했다. 카드가 금한slicer는 실행하지 않았다.

CI [48207112133](https://github.com/simjaemin1/Mini/actions/runs/48207112133)는 **실제15잡 모두 성공**이다(`ci-result.json`). 최초26d실행은 진행 자료push로 취소돼 성공으로 세지 않았다. 중간 감시CLI의HTTP502는 통신 오류이며 테스트 빨강이 아니다. 최종 제품·분류·워크플로는 검사 머리와 같고 이후에는 보고·계측자만 더했다(`final-protected-sha.json`). 카드의 알려진main빨강을 핑계로 건너뛴 필수CI잡은 없다.

| 서버판 | 실제 벽초 | 자의rc | 제품9SHA 전후 | 종료 뒤 자식 |
|---|---:|---:|---|---:|
{resource_rows}

합3판·520날·{wall:.3f}벽초다. 60날 둘만 나란히 돌렸고400날은 단독1회다. 400날도25.62분에 끝나30분 초과 예외를 실제로 쓰지는 않았다. 60날은 몸 무제한,400날은 몸1인 빠른 기준선 판틀이므로 서로 같은 몸 세계라고 쓰지 않았다. 광부의 생산성이나 운영 정지시간을 재는 자로 쓰지 않았다.

완료된 자체 원자료는DB quick_check와 모든 파일SHA/크기의 압축 해제 스트림 전수 일치를 확인해 압축 보관했다(main60·merged60·sbc400의tar.zst, 큰 파일은part; 각archive.json). 다른 카드의 불변scratch는 건드리지 않았다. 배포/SSH/main푸시/force/웹·문헌/하위에이전트0. 맥 도구와 맥 임시 클론은 없었고 컨테이너에서 직접 가지에 밀었다.

회부1: 카드의cbf/land1117과 현재main/famine 중 어느 기준으로 남은 검증을 이을지 카드 갱신이 필요하다. 요청 기준의 그밖0 조건을 넘었으므로, 이 카드에서는 켬 재시작과 장기 켬 팔을 보류한다.

쓴 양: 카드 연 시각부터 보고 준비까지 약{done['elapsedSinceCardOpenSecAtReport']/60:.1f}분(환경 시작 대기 제외), 서버3판/520날/{wall:.3f}벽초 합, 도구 호출 약110회(대기 포함·어림), 하위 에이전트0. 토큰 명령은 카드 연 시각부터 한 번 실행했으며 아래는 실제 원문이다.

{tokens}
"""
(root/'보고/T1911_2026-12-09.md').write_text(text);print('stop report written; code matches tested merge; all originals preserved')
