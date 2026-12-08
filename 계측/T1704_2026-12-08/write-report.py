# Run after the real CI result and all board audits are saved. Never invent token usage.
from pathlib import Path
import json,hashlib,subprocess
root=Path(__file__).resolve().parents[2];p=Path(__file__).resolve().parent
read=lambda n:json.loads((p/n).read_text())
c=read('candidate-summary.json');s=read('60-summary.json');b=read('before60-summary.json');ci=read('ci-result.json')
assert ci['head']==(p/'source-ci-head.txt').read_text().strip() and len(ci['jobs'])==15 and all(j['conclusion']=='success' for j in ci['jobs'])
for k in ('offVersusOriginal','onRestartD32'):
 x=s[k];assert not x['allRawSideDifferences'] and not x['economicDifferentDays'] and x['endRunHashSame'] and x['eightSame']
for arm in ('warm','cold'):assert s['arms'][arm]['totals']['duplicateCompletionCalls']==0 and s['arms'][arm]['maxDuplicateCoordinates']==0
labels=('before60','baseline7','baseline42','off60','on60-warm','on60-cold');done={k:read(k+'.done') for k in labels}
assert all(x['rc']==0 and x['sourcesUnchanged'] and not x['childrenAfterCleanup'] for x in done.values())
# All code tested in CI still matches the final product and harness, regardless of evidence-only commits.
protected=['server/villages.js','server/zone-local-db.js','scripts/test-t1704-clear-once.js','scripts/test-econ-fieldyield.js','scripts/ci-class.json','.github/workflows/regress-unit.yml']
proof={}
for n in protected:
 expected=subprocess.check_output(['git','show',ci['head']+':'+n],cwd=root);actual=(root/n).read_bytes();assert actual==expected,n;proof[n]=hashlib.sha256(actual).hexdigest()
(p/'final-protected-sha.json').write_text(json.dumps(proof,indent=2)+'\n')
tokens=(p/'tokens.txt').read_text().strip();assert tokens.startswith('토큰:')
token_short='못 잼(원문은 마지막 줄)' if '못 잼' in tokens else '기록 원문 마지막 줄'
wall=sum(d['elapsedSec'] for d in done.values())
lines=[]
for seed in ('7','42','1020'):
 x=c['seeds'][seed];lines.append(f"| {seed} | {'이번 카드 400날 1회' if seed!='1020' else 'T1639 완료 후보 재사용'} | {x['popLeaves']} | {x['dryLeaves']} | {x['aggregateLeaves']} | {x['changedLeaves']} | 0 |")
resource='\n'.join(f"| {k} | {v['elapsedSec']:.3f} | {v['rc']} | 같음 | 0 |" for k,v in done.items())
changes=s['onVersusOff'];a=s['arms'];rates=b['completedDuplicateTasksPercent']
text=f'''기준선 후보 7 · 42: 어긋남 0/20400 ○ · ○ · 바뀐 잎 {c['seeds']['7']['changedLeaves']} · {c['seeds']['42']['changedLeaves']}(pop · dry 밖 0 ○ · ○) · 몸 상한 없음 60날 헛 완료 {b['duplicateCompletionCalls']}번 · 겹친 밭 행 {b['duplicateCellsAtEnd']}칸(3행 이상 {b['moreThanTwoCellsAtEnd']}) · 헛일 몸 시간 {b['completedDuplicateTasksTotalMinutes']:.3f}분(일구기의 {rates:.6f} %) · 갈래 전날 일감/장부 선완료 14 · 두 몸 0 · 그 밖 0 · 고침 ○(손잡이 T1704_CLEAR_ONCE, 끔 기본) · 켬 연속 ↔ 다시 시작 같음 ○ · 하네스 ○ · 미끼 2/2 · 옛 코드 빨강 ○ · CI 15/15 · 회부 0 · 쓴 양 서버판 6개/1040날/{wall:.3f}초 · 토큰 {token_short}

GPT2 · `batch/resume-nocap-1204` · 카드 열기 2026-12-08T07:14 UTC. `origin/main`의 짧은 공통과 T1704를 읽었다. 제품 바탕은 T1639 완료 `aa329657bbbb023e537d87c9cde3fdc81d5942dd`, 고침/CI 머리는 `{ci['head']}`. 서브에이전트 0 · 웹/문헌 0 · slicer 0 · 추가400날 0 · 배포 0 · main/force push 0. 컨테이너에서 직접 가지를 밀었으며 맥 임시 클론은 만들지 않았다.

시드7·42의 각400날은 고치기 전 제품9파일을 동결한 채 단독·순차로 한 번씩 돌렸다. 각각400날×51마을=20,400칸에서 pop/econ 명부/공식 인구 벡터 및 dryN/고유 dry Set/DB 고유 좌표를 맞췄고, 공식 H6도 전수 확인했다. 경제 지문400일, pop/dry 밖 곁 칸, 끝8지표와 runHash 모두 같다. 최종 고침의 끔60날은 고치기 전60날과 경제 지문·모든 곁 칸·끝8지표/runHash가 같다. 최종 코드로400날을 추가 실행했다는 뜻은 아니다.

| 시드 | 근거 | pop 잎 | dry 잎 | 일별 합 지문 | 바뀐 잎 합 | 그 밖 |
|---|---|---:|---:|---:|---:|---:|
{chr(10).join(lines)}

원본 `계측/서버기준선_2026-11-18.json`은 그대로다(SHA256 `{c['originalSHA256']}`). 후보는 `계측/T1704_2026-12-08/PROPOSED-all-three.json` 하나이며 SHA256 `{c['candidateSHA256']}`. 세 시드 합 바뀐 잎 {c['totalChangedLeaves']}개이고 pop/dry 잎과 그 일별 합 지문만 달라졌다. 시드1020은 T1639 후보를 재사용했다. `candidate-summary.json`, `baseline7-summary.json`, `baseline42-summary.json`, 두 `candidate-diff.json`에 전수 결과와 바뀐 경로를 적었다. 원본 후보 승격은 PM의 착지 차례다.

고치기 전 몸 상한 없는60날: 완료 부름 {b['completionCalls']}번 가운데 이미 농지인 칸의 몸 완료 {b['duplicateCompletionCalls']}번, 최종 같은 좌표2행 {b['duplicateCellsAtEnd']}곳, 3행 이상0, 마을 간 겹친 좌표0. 전부 장부가 먼저 개간을 마쳤는데 전날 맡은 몸 일감이 남아 있던 경우다. 배정 때 이미 농지였던 일감0, 같은 칸 두 몸 동시 배정0. `_lifeClearDay`의 `_lifeLiveFarmTile(...)`이 먼저 끝내도 기존 `_lifeTask`를 거두지 않았고, `npcLifeTick`의 clear 완료가 다시 같은 함수를 불렀다. 원래 `_claim`은 몸끼리의 배정 중복만 막고 있었다.

| 실제 사례 | 몸 배정 날 | 장부 완료 날 | 헛 완료 날 |
|---|---:|---:|---:|
| 광산1 (2126,2102) | 10 | 11 | 24 |
| 어촌11 (1712,2751) | 13 | 15 | 27 |
| 광산1 (2134,2126) | 10 | 15 | 29 |

시간의 단위는 **빠른 판틀에서 native capped task clock을 센 게임 몸·분**이다. T1639와 같은 시드1020, 가상250ms/날, 집 행위 끔·교역 몸0, 실제 아이 `VILLAGE_NPC_CAP` 미설정(무제한), Node v22.23.4다. 활동 clear 분기에서 `min(3000, now-(_workT||now))*1440/dayMs`를 걷기/현장으로 나눠 셌다. 잠·다른 분기는 빼며 실제 라이브 하루24분의 생산성으로 외삽하지 않는다.

전체 일구기 몸 시간 {b['allClearBodyMinutes']:.3f}분 중 **중복 완료한14과업 전체**의 시간은 {b['completedDuplicateTasksTotalMinutes']:.3f}분({rates:.6f} %). 이와 별개로 **이미 농지가 된 뒤**에 쓴 시간은 끝나지 않은 과업까지 포함해 {b['avoidableAfterAlreadyFarmBodyMinutes']:.3f}분({b['avoidablePercent']:.6f} %)이다. 현장 시간만 보면 {b['siteOnlyAllMinutes']:.3f}분 중 {b['siteOnlyAvoidableMinutes']:.3f}분({b['siteOnlyAvoidablePercent']:.6f} %). 서로 범위가 다른 수를 같은 헛 완료14건의 시간으로 합치지 않았다. `before60-summary.json`과14건의 `before60-duplicate-events.json`, 전체 원자료에 부름 자리/배정·완료 날/과업별 시간이 있다. 관찰 값은 제품 객체 바깥 Map에 뒀다.

`T1704_CLEAR_ONCE=1`이면 장부/몸이 농지를 만드는 즉시 같은 칸을 향하던 다른 몸 일감을 회수한다. 기존 `_t1323Touch`로 미뤄진 몸 상태를 먼저 깨운 다음 `_lifeDropTask`로 claim/crew를 한 번 반납하고 작업 시계를 비운다. 그 일감의 목표가 아직 남아 있을 때만 제자리로 바꾼다. 완료한 몸의 원래 cleanup은 그 몸이 계속 맡으므로 crew를 두 번 빼지 않는다. 이미 농지인 일감의 결정 문과 옛 저장의 복원 문에서도 남은 일감을 거둔다. 개간 값 식·계수·문턱은 바꾸지 않았다.

같은 마을·좌표의 논/밭 쓰기는 멱등이다. 옛 DB의 중복은 첫 id행의 종류/행을 `getVillageBuildings`, `eachVillageCell(farm/other)`, `getVillageFarmInCellRect`에서 하나로 읽는다. 삭제 이주/새 표/새 열은 없다. 다른 마을, 마당/정원 등 농지 밖 행은 그대로 읽는다. 복원은 이미 정해진 농지 소유 Set의 멤버·순서·참조를 보존하고 첫 행의 종류와 논/밭 캐시만 맞춘다. 실제 SQLite 하네스가 섞인 옛 종류, 원시 행의 불변, 다른 마을·농지 밖 보존을 확인했다.

끔은 기존 행 중복 동작까지 보존한다. unset과`=0`의 하네스 상태가 같고, 고치기 전60날 ↔ 최종 끔60날의 경제 지문60개/모든 곁 칸/끝8지표/runHash 차이0이다. 켬은 끔과 비교해 경제 지문이 달라진 날 {len(changes['economicDifferentDays'])}개, 곁 칸의 날×필드 차이 {len(changes['allRawSideDifferences'])}개다. 몸 시간이 풀려 값이 바뀌므로 끔 기본 손잡이를 뒀다.

| 60날 팔 | 확인 칸 | pop/dry 오류 | 헛 완료 | 최종 중복 좌표 | 회수된 일감 |
|---|---:|---:|---:|---:|---:|
{chr(10).join(f"| {k} | {v['cells']} | {len(v['countErrors'])} | {v['totals']['duplicateCompletionCalls']} | {v['duplicateCoordinatesAtEnd']} | {v['cancelled']} |" for k,v in a.items())}

켬 연속60날 ↔ 32날 종료·저장·다시 시작·60날: **경제 지문 전60날 차이0, 모든 곁 칸 차이0, 끝8지표와 runHash 같음**. 각 팔3060칸의 pop/dry/H6 전수 오류0. D33 이후만 고르거나 S6 칸을 빼지 않았다. 켬 두 팔 모두 중복 완료0·중복 농지 좌표0. 아이의 실제 손잡이/상한/날길이도 확인했다. `60-summary.json`, `audit60.js`, `finish60.sh`, 각 팔 시작/종료 기록에 있다.

`node scripts/test-t1704-clear-once.js`: 실제 native 완료/목표 회수/잠깨움 순서/crew 소유/옛 복원/실제 SQLite projection, 기본끔 동일성, 단일 자리 미끼2개를 통과했다. 미끼는 각1곳만 바꾸고 의도한 단언의 AssertionError를 확인한다. 공식 `pm-old-code-red.sh aa329657b test-t1704-clear-once.js`는 빨강1·크래시0·초록0·모름0(장부 완료 시 일감 회수 단언)이다. `old-code-red.txt`. 디스크 때문에 공식 자의 임시 worktree에서 계측/보고만 sparse로 제외했으며 제품4폴더와 하네스/도구는 온전히 유지했다.

하네스 lint·CI 목록 확인을 통과했다. 새 하네스는5판 모두 초록, 기존 분류539행 값은 그대로이며, 새 하네스와 추출 앵커를 고친 기존 fieldyield 하네스만5판씩 다시 쟀다. 공식 생성기로 core6·srv3을 유지했다. 첫 CI에서는 `test-econ-fieldyield.js`의 변조 앵커가 개간 브리지 다음 줄의 시각 타일 선언을 가정한 점과 브리지 호출 수6 고정 때문에3개 단언이 실패했다(나머지 core/서버 잡은 성공). native 개간 함수 안의 정확히 한 브리지 자리만 변조하고, 옛 중복 종류 복원에서의 호출을 포함해7곳을 확인하도록 고쳤다. 깨끗한 대조와 변조 감지는 모두 유지했다. 수정 후206/206 통과 및5판 분류 확인을 했으며 초기 실패 원문은 `ci-initial-failure.log`에 보존했다. 최종 CI [{ci['runId']}](https://github.com/simjaemin1/Mini/actions/runs/{ci['runId']})는 **15/15 성공**이며 `ci-result.json`에 잡별 결과가 있다. 이후 변경은 증거/보고뿐이고 `final-protected-sha.json`이 제품2파일·새/기존 하네스·분류표·워크플로가 CI 머리와 바이트 같음을 확인한다.

| 실행 | 실제 벽초 | rc | 제품9파일 전후 SHA | 남은 자식 |
|---|---:|---:|---|---:|
{resource}

서버판은 합6개·1040날·{wall:.3f}벽초. 400날 둘만30분 예외이며 모두 단독·순차·각1회다. 나머지는 각30분 이내다. 각`*.started`/`*.done`에 명령·Node·상한·9파일 SHA·종료/자식 결과가 있다. 400날 원자료와60날 DB/로그/덤프/전수 지문은 `baseline7.tar.zst`, `baseline42.tar.zst`, `before60.tar.zst`, `off60.tar.zst`, `on60-warm.tar.zst`, `on60-cold.tar.zst`로 보관했다(큰 것은45MiB part). 각`*-archive.json`은 압축 전 모든 파일의 크기/SHA와 압축 해제 스트림 전수일치를 확인한 명세다. 검증 뒤 이번 카드의 완료 임시 폴더만 치웠다. 회부0. 토큰 명령은 카드 연 시각을 넣어 한 번 실행했으며 실제 원문은 아래 한 줄이다.

{tokens}
'''
(root/'보고/T1704_2026-12-08.md').write_text(text)
print('report written, protected files match CI head; board wall seconds',wall)
