#!/usr/bin/env python3
"""Render the partially reviewed T1450 inventory. Never launches a world."""
import csv, gzip, hashlib, json, subprocess
from pathlib import Path

OUT = Path(__file__).resolve().parent
ROOT = OUT.parent.parent
BASE = '0e2ae3916acdb7380b7eb615a0f3c85d2b41f61d'
assert subprocess.run(['git', 'diff', '--quiet', BASE, '--', 'sim/economy-sim.js', 'sim/economy-sim-v2.js', 'sim/war-core.js', 'server/villages.js'], cwd=ROOT).returncode == 0
SCAN = json.loads(gzip.decompress((OUT/'decision-candidates.json.gz').read_bytes()))
CANDIDATES = SCAN['rows']
PROV = json.loads(gzip.decompress((OUT/'line-provenance.json.gz').read_bytes()))
assert PROV['base'] == BASE
origins=json.loads((OUT/'name-origin-candidates.json').read_text()) if (OUT/'name-origin-candidates.json').exists() else None
if origins:
    assert origins['base']==BASE and not origins['shallow'] and not origins['missing']
ROWS = []
with (OUT/'named-policy-queue.tsv').open('w') as f:
    w=csv.writer(f,delimiter='\t'); w.writerow(['file','line','scope','kind','name','source'])
    for x in CANDIDATES:
        if x['namedPolicy'] and x['kind'] in ('constant','policy-map-entry','derived-bound-return'):
            w.writerow([x[k] for k in ('file','line','scope','kind','name')]+[x['source'].replace('\n',' ')])
E, V, W, S = 'sim/economy-sim.js', 'sim/economy-sim-v2.js', 'sim/war-core.js', 'server/villages.js'

def add(name, file, category, meaning, removal, state='기본 경로', note='', owner='GPT 1'):
    if file==E and state=='기본 경로':
        if name in ('IRON_WEAPON_MIN_PC','IRON_WEAPON_MIN_ABS'):
            state='현행 네 조사 파일에서 선언만 남음. 철검 자격은 시대+철0.4 재료 문'
            note+=' _ironWeaponCapable:4850–4857이 max(20,N×1.5) 폐지를 명시. 남은 선언 이름만 보고 활성 문턱으로 세지 않음.'
        elif name in ('HOUSE_WOOD','HOUSE_STONE'):
            state='T400_BUILD_ACT=0인 옛 경로. 켬은 hut-stages 단가 정본'
        elif name=='ORE_STOCK_PC':
            state='옛 피커 경로. rational 피커에서 이 우선 충원 문은 미호출'
        elif name in ('EXPAND_CELLS_PER_DAY','EXPAND_PAYBACK_DAYS'):
            state='econ 금고 구매. v._t1238Land가 있으면 이 경로는 우회'
    hits = [x for x in CANDIDATES if x['file'] == file and x['name'] == name and x['kind'] in ('constant', 'policy-map-entry', 'numeric-variable')]
    assert len(hits) == 1, (file, name, len(hits))
    x = hits[0]
    lines = (ROOT/file).read_text().splitlines()
    line = x['line']
    blame = PROV['files'][file][line-1]
    assert blame[0] == line
    ROWS.append(dict(id=('E' if file==E else 'V' if file==V else 'W' if file==W else 'S')+'.'+name,
        file=file, line=line, endLine=x['endLine'], name=name, expression=x['source'],
        sourceSha256=x['sourceSha256'], classification=category, meaning=meaning,
        proposedLift=removal, state=state, owner=owner, note=note,
        declarationLine=lines[line-1],
        lineAttribution=dict(commit=blame[1], dateUTC=blame[2], meaning='현행 줄의 귀속. 숫자 최초 도입 증거가 아님'),
        review='선언과 아래 의미를 읽음. 전 사용처·하네스·최초 도입 추적은 미완',
        measuredCurrentWorld=False, liftImplemented=False, experiment=None))
    if origins and file+'#'+name.split('.')[0] in origins['found']:
        ROWS[-1]['namedDeclarationFirstSeen']=origins['found'][file+'#'+name.split('.')[0]]
        ROWS[-1]['numberOriginStatus']='이 파일·이 이름의 첫 추가 줄. 이전 익명 숫자·다른 파일·비축 지도 개별 품목의 최초 수치는 별도 추적 필요.'

add('SHIELD_DAYS',E,'ⓑ (기본 비활성)','NPC 보호막을 되돌린 경로에서 보호 나이를365날로 둔다',
    '빈env기본에서 이미 보호막 해제. 추가 해제 실험 제외하며 보호막을 일부러 다시 세우지 않음',
    state='T1127 뒤 T858_NO_SHIELD는 빈env기본 켬(보호막 해제). 명시적0만 보호막 복구',
    note='선언이 남아도 활성 보호기간으로 세지 않음. _shieldT에SHIELD_DAYS를 넣어 압력·몸HP·식량 빚 보호 세 조건을 모두 거짓으로 만든다. 라이브 env는 미확인')
add('SHIELD_SOFT_K',E,'ⓑ (보호막 복구 때만)','보호막 경로의 음수 인구 압력을 기본0.25배로 감쇠한다',
    '기본은 상류 T858에서 이미 비활성. 새 해제 실험 제외. 물리 소모율로 분류하지 않음',
    state='T858_NO_SHIELD=0 등으로 보호막이 복구된 경로에서만 의미 있음',
    note='SHIELD_SOFT=0인 옛 클램프와도 다른 옵션이다. 기본 미통과를 구조적으로 죽은 수라고 판정하지 않음')
add('CLOTH_MAT_WARMTH_PER',E,'ⓓ','옷 한 벌에 드는 보온 환산 재료량3을 정한다',
    '실제 옷 재료량 유지. 채용 준비량1·생산 최소 절반 문과 분리',
    note='JOBS.tailor.base0.5와 숙련배수1에서 하루 계획 재료1.5·절반 문턱0.75가 유도된다. 유도 예시는 새 모델 상수나 실제 판 측정값이 아님')

for name, meaning in [('TRAVEL_DAY_MIN','옛 이동 최소3날'),('TRAVEL_DAY_MAX','옛 이동 최대7날')]:
    add(name,V,'ⓑ (선언만 남음)',meaning+' 이름이 남아 있다',
        '현행 네 조사 파일의 선언 외 참조가 없어 활성 이동 문 해제 실험에서 제외',
        state='조사한 네 파일에서 선언만 확인. 현재 이동 일수는 거리/속도 반올림과 최소1',
        note='이름의3·7을 현행 이동 상하한으로 세지 않음. travelDaysForDistance의 최소1·속도·시계는 별도이며 이 행에서 바꾸지 않음')
add('ARRIVE_BAIL_FRAC',V,'ⓑ (값을 읽는 수기 비율)','도착 매출이 출발 가치의 절반 미만일 때 손절 분기를 연다',
    '바구니와 옛 단품 도착 사용처를 별도 팔로 나누어 비율만0. 실제 짐·약탈·세금·가격·시장 수용 유지',
    note='바구니는 짐째 귀환하고 단품은 대체 목적지 탐색/귀환한다. 단품의 재경로2회와 대체 매출1.3배 문은 별도 정책이며 바구니는 T1136 또는 world 주입 조건부')

add('LUX_V1_ADJ_MAX',E,'ⓑ','v1 초기 집합 금·은·옥 가격의 웃돈 배수를3에서 자른다',
    'v1 가격 함수와 옛 교역의 같은 전용 상한만 우회. 일반 가격 곡선·재료·위신 효능은 유지',
    note='tickTrade는 LUXV1_ADJ_MAX라는 지역 별명으로 읽는다. v2는 품목 집합과 기본 가격식이 달라 별도 행이며, 위신 효용 천장이라는 주석만으로3을 현행 비용/쓰임에서 유도한 값으로 세지 않음')
add('LUX_ADJ_MAX',V,'ⓑ','v2 초기 집합 장식재 아홉 품목 가격의 웃돈 배수를3에서 자른다',
    '장식재 전용3배 상한만 우회. PRICE_ADJ_MAX와 효용 가중 상한은 별도로 유지',
    note='초기 ORNAMENTAL은 v1 금·은·옥보다 넓고 T635 조건부 초기화는 양쪽 집합에 조개 팔찌감을 추가한다. 수출 가격의 비용·가치 비교와 이 가격 천장의 출처를 구분')

add('SMELT_MIN_ORE',E,'ⓑ','원석 재고0.5 미만이면 제련 생산·채용을 막고 숯 파생수요의 원석 조건에도 쓴다',
    '생산·채용·숯 수요를 별도 행으로 분리.0.5 문턱만 걷되 원석>0의 실제 가용 조건은 유지',
    note='상수 전체0 치환은 옛 섞인 원석 갈래에서 원석0에도 최소 한 명을 채용할 수 있고, 쪼갠 갈래는 평균값의0/0을 만들 수 있어 같은 뜻이 아님. 실제 처리량은 노동·재료·연료로0.5보다 작게 끝날 수 있어 이 수를 실제 최소 배치 소비량으로 세지 않음')
add('SMELT_YIELD',E,'ⓓ','처리한 원석 한 단위에서 금속0.33을 회수하는 수율',
    '물리 회수율 유지. 생산을 여는 재고 문턱과 분리',note='옛 부산물 총합과 총량 중립을 맞췄다는 주석이며 현행 실측 재채택은 아님')
add('SMELT_PER_LABOR',E,'ⓓ','제련의 laborBase를 원석 처리량으로 바꾸는 배수10.4',
    '기존 노동당 처리율 유지. 채용 인구 상한·재고 문턱 해제와 분리',note='호출자의 laborBase와 숙련/노동 몫을 함께 봐야 실제 처리량이 됨. 선언 주석의 약2.7과 달리 현행 채용은0.45×10.4=4.68로 읽는다. 이 숫자만 실측 하루 완성량으로 읽지 않음')

add('SELF_TOOL_COV',E,'ⓑ','도구 의존자당 도구0.5 미만일 때 자급하고 같은0.5로 자급 재료 수요를 잡는다',
    '직접 자급 허용 문과 재료 수요 목표를 별도 행으로 걷는다. 전역 상수를 ∞로 치환하지 않음',
    note='직접 제조는 기본 경로, 자급 재료 파생수요는 T419 켬에서만. 물리 수율·품질·재료를 유지하며 두 사용처를 같은 실험으로 섞지 않음')
add('SELF_TOOL_RATE',E,'ⓓ','도구 쓰는 한 사람이 하루 자급하는 막석기 수율0.02',
    '물리 산출률 유지. 커버리지 문턱 해제와 분리',note='수기 주석의 저율 설명을 현행 실측으로 채택하지 않으며 이번 카드에서 수율을 바꾸지 않음')
add('SELF_TOOL_Q',E,'ⓓ','자급 막석기의 품질 계수1.1',
    '물리 품질 계수 유지. 생산 허용 목표가 아님',note='품질의 수치 타당성을 재검증/채택한 행이 아님')

# Card seeds: weapons are listed but their lift experiments belong to S3.
add('SELF_BOW_COV',E,'ⓑ','사냥꾼당 활1.2 미만일 때만 자급을 시작한다',
    'S3 소관. 자급 커버리지 비교만 별도 우회하며 실제 투입·산출·품질은 유지',owner='S3 T1449',
    note='활 재고는 weapon×(1-swordFrac)로 추산한다. 직접 재고를 늘리며 일반 addProduce를 거치지 않음')
add('SELF_BOW_RATE',E,'ⓓ','사냥꾼 한 사람의 하루 활 자급률0.04',
    '물리 일일 산출률 유지. 커버리지 문 해제와 분리',owner='S3 T1449',
    note='무기 노동3배를 이미 저율에 반영했다는 현행 주석이며 이번 카드가 수율을 다시 채택한 것은 아님')
add('SELF_BOW_WOOD',E,'ⓓ (별도 준비 문에도 공유)','활 한 자루의 실제 목재 투입0.6',
    '자루당 물리 투입 유지. 시작할 때 한 자루분을 요구하는 사용처는 별도 정책 후보로 기록',owner='S3 T1449',
    note='사냥꾼1명의 일일 계획 목재0.04×0.6=0.024보다 시작 준비량0.6이 크다. 수식 예시이며 실측이 아니다. 상수 전체0 치환은 투입/나눗셈을 바꾸므로 금지')
for name, meaning in [
    ('MELEE_ARMORY_PC','식량이 넉넉한 마을의 근접 무기 비축을 인구×0.72로 정한다'),
    ('MELEE_ARMORY_SECF','식량 안전 계수가 0.45를 넘는 마을만 큰 병기고 목표를 쓴다'),
    ('MELEE_COV_BUFFER','전사 근접 무기 필요량에 1.2배 여유를 둔다'),
    ('MELEE_ARMORY_HYST','병기고 재제작을 목표의85% 미만에서 다시 시작한다'),
    ('BRONZE_ARMORY_FRAC','병기고 중 청동으로 채울 수 있는 몫을 0.45로 정한다'),
    ('BRONZE_TIN_MIN_PC','청동 생산 자격을 가르는 인당 주석 재고 문턱'),
    ('BRONZE_TIN_MIN_ABS','청동 생산 자격을 가르는 주석 재고 절대 하한'),
    ('IRON_WEAPON_MIN_PC','철 무기 생산 자격을 가르는 인당 철 재고 문턱'),
    ('IRON_WEAPON_MIN_ABS','철 무기 생산 자격을 가르는 철 재고 절대 하한'),
    ('WEAPON_RITE_KEEP','봉헌 전에 전사 수에 더해 남기는 무기 수'),
]:
    add(name,E,'ⓑ',meaning,'S3 T1449 소관이므로 이 카드 걷기 실험에서 제외',note='옛 생존 실측이라는 주석이 현재 세계에서의 재검증을 뜻하지 않음',owner='S3 T1449')

for name, meaning, removal, note in [
    ('LEATHER_GOODS_TARGET','가죽 생활품 생산을 사람당 0.8개에서 멈춘다','생산 _lgGap의 목표만 ∞. _lgCov의 정규화 분모 0.8은 유지','같은 상수를 생산 상한과 충족률 분모가 함께 읽음. 상수 전체 치환 금지'),
    ('RAMIE_BOOT_PC','소비 기록이 없는 모시도 사람당 0.1개까지 비축한다','부트스트랩 바닥만 0. 소비 EMA×30 흐름 목표는 유지','초기 재봉 수요가 영원히 생기지 않는지 관찰'),
    ('TAN_TRADE_PC','교역용 무두질 전환을 하루 사람당 0.06으로 제한한다','전환량의 인구 비례 상한만 ∞. 재료 여분·식량 문 유지','물리 일손 한계인지 정책 배분 한계인지 현재 일손 모델과 추가 대조 필요'),
    ('TAN_HIDE_MIN','가죽 제품·무두질에 쓰기 전에 생가죽 사람당 3장을 남긴다','두 변환의 여분 계산에서 보존 바닥만 0','갑옷 투입·수출 자본을 대신 지킨다는 주석. 물리로 분류하지 않음'),
    ('RAMIE_MIN_POP','모시·가죽 제품·의복 품질 효과의 성숙 문턱을 인구40명으로 둔다','모시 생산·가죽 블록·품질 효과 사용처별 분리. 상수 전체0 치환 금지','가죽 블록 안에는 생산·판매 전환뿐 아니라 물리 마모·충족률 갱신도 있다. 생산만 걷는 팔의 경계를 먼저 확정'),
    ('CLOTH_TARGET_PC','재봉 노동을 사람당 옷 1.2벌 목표로 배치한다','목표의 여벌 부분을 걷을지 생산 중단 상한을 걷을지 사용처별 정의 미결','v2 CAP_TARGET의 N×1.2와 연결됨. 일괄 ∞는 노동 목표도 ∞로 만듦'),
    ('RITE_KEEP_PC','봉헌 전에 귀한 재료를 사람당 0.15개 남긴다','_avail 보존 바닥만 0. 봉헌 소모율·식량 여유 문 유지','물리 소모율 RITE_PC와 분리'),
    ('ORE_STOCK_PC','원석이 사람당 0.5보다 적으면 옛 피커가 광부를 고른다','이 광부 우선 충원 문만 제거','합리적 피커와 옛 피커의 실제 호출 범위를 구분. 미호출을 실험 없이 죽은 수로 확정하지 않음'),
    ('SMELT_LABOR_CAP_PC','제련 노동 목표를 인구 5% 안에 묶는다','smelterTarget 반환의 인구 비례 상한만 제거. 필요량·재료·가치 판정 유지','SMELT_CAP 환경값도 기록. 필요량 자체에 수기 30날·최소 1명이 남음'),
    ('EXPAND_PAYBACK_DAYS','확장 편익이 365날 안에 비용을 회수해야 한다','편익·비용 비교 ⓐ와 수기 회수기한 ⓑ를 분리. 양의 편익 전제에서 기한 조건을 우회','0×∞ NaN 방지. 가치 비교가 있다는 이유로 365를 물리로 분류하지 않음'),
    ('PRESTIGE_MOD_CAP','위신이 인구 증가에 더하는 몫을 0.25에서 자른다','위신 항의 Math.min 상한만 제거','위신 자체·기본 출생률은 유지'),
    ('PROD_STAT_CAP','지난 생산 성과의 생산 보너스를 15%에서 자른다','생산 성과 항의 Math.min 상한만 제거','생산 수율 원표와 분리'),
    ('POP_MAX_DELTA_PCT','출생·사망 및 이주 속도에 하루 인구 6% 한계를 둔다','출생 변화·이주·T1205 파생 계수 사용처를 별도 행으로 나눈 뒤 각각 해제','상수 전체 치환 금지. T1205 K2도 이 수에서 파생됨'),
    ('POP_MAX','마을 인구를 1000명에서 막고 이주 목적지도 거른다','출생 상한과 목적지 상한을 별도 행으로 나눈 뒤 각각 제거','계산량 방어 주석은 물리 근거가 아님. 시간 초과는 안 끝남으로 기록'),
    ('HOUSE_BUFFER','집 수용 목표를 인구의 1.15배로 둔다','목표 사용처를 나눈 뒤 상한만 제거. 목재·석재·시공 노동은 유지','houseDayBuild·실제 집 증축·v2 목표의 별도 사용처 확인 필요'),
    ('HOUSE_BUILD_MAX','하루 집 증축을 인구의 6% 노동량으로 제한한다','하루 인구 비례 건축 한도만 제거. 결손·재료 한도는 유지','실제 크루 행위가 켜진 경로는 별도 실제 세계 확인 필요'),
    ('EXPAND_CELLS_PER_DAY','금고로 영토를 하루 네 칸까지만 산다','루프 횟수 상한 제거. 매 칸 편익·비용·재료 검사는 유지','자연 종료를 검증. 루프 운영 감시 시간을 세계 규칙 상수로 넣지 않음'),
    ('TOOL_GLUT_X','도구가 사용자 대비 2.5배 쌓이면 생산을 줄인다','도구 과잉 감산 항만 우회. 도구 마모·원재료는 유지','이와 별개인 masonTarget·craftLaborTarget 목표가 남음'),
    ('TOOL_GLUT_RAMP','도구 과잉 감산을 한 배 폭에 걸쳐 올린다','TOOL_GLUT_X 행과 동일한 항. 독립 해제의 의미를 먼저 분리','같은 식을 두 번 걷었다고 중복 실험 수를 세지 않음'),
    ('JOB_SWITCH_COOLDOWN','한 사람의 자율 전직·촌장 지정을 30날 간격으로 막는다','자율 전환의 개인 간격만 제거. 수동 지정 정책은 별도 검토','하루 전직 인원 제한과 다른 문. 징발·포로·자리 제약 유지'),
    ('STONE_NET_STOCK','도구가 무너지지 않도록 돌 0.2를 남기는 안전망을 둔다','돌 바닥 보호 사용처별 해제. 원재료 존재·지질 조건은 유지','STONE_NET 기본 켬. 수출도 정본을 읽음. 이 절대량과 인당 목표를 혼동하지 않음'),
]: add(name,E,'ⓑ',meaning,removal,note=note)

add('TRADE_SPARE_UTIL',V,'ⓑ','동시 교역에 유휴 일손의 11%만 쓴다','동시 교역 사용처의 수기 예산을 걷고 실제 사람이 있는지·원정 손익은 유지',note='spareCap의 최소 한 명·위기 추가 동원도 같은 상한 계산에 얽힘. 사용처 행과 중복 계수하지 않음')
add('EFFDEM_SHARE',V,'ⓑ','세계 재고의 인구 비례 몫 1.5배까지만 비생존재 목표를 허용한다','유효 수요 목표의 세계 재고 몫 상한만 제거. 실제 살 수 있는 재고는 유지',note='희망 목표와 실제 거래 가능한 물량을 분리')
add('FORWARD_PRICE_MARGIN',V,'ⓐ','출발 판단에서 도착지 값에 0.95를 곱해 보수적으로 견준다','값 견줌의 예측 계수. 독립 걷기 행인지 최종 문 분류에서 대조',note='고정 재고 목표와 다른 가격 가정이다. 이 값의 현재 세계 실측 근거는 추적 중')

add('COPPER_DERIV_DAYS',E,'ⓑ','구리 파생수요를 대장장이 30날 조업 재고로 환산한다',
    '이미 꺼진 COPPER_DERIV 경로는 해제 실험 제외',state='COPPER_DERIV=1 또는 T1333_ALLOY_ORDER=1; 둘 다 기본 끔',note='_alloyDeriv의 30날을 공유함. 사용처의 catchup 분모까지 0·∞로 바꾸지 않음')

for name, meaning, removal, note in [
    ('WAR_FOOD_CRISIS','식량 18날 미만인 마을에 교역 약탈 명분을 허용한다','공격 명분의 식량 부족 경계만 제거하는 실험 뜻을 분리','상대 45날 부유 경계와 결합. 식량 소모율 아님'),
    ('WAR_FOOD_RICH','식량 45날로 약탈 상대·위신전·조공 거절의 여유를 가른다','세 사용처를 나눠 각각 해제','1354·1356·1289줄을 같은 수 전체 치환으로 섞지 않음'),
    ('WAR_RANGE','개전 상대 후보를 중심 거리 520 안에서만 고른다','상대 선택 거리 문만 ∞. 실제 행군 거리·군량·길은 유지','행군 속도 WAR_MARCH와 다름. 실제 서버 길 범위도 대조 필요'),
    ('WAR_LEVY','기본 원정 전력 계산에서 비전사 인원의 35%를 민병으로 본다','원정 계획 주입 여부와 기본 계산 사용처를 가른 뒤 정의','NPC의 새 _warNpcMobPlan과 옛 기본 전력 추정이 다름'),
    ('WAR_MAX_ARMY','옛 군대 최대 60이라는 선언·수출을 남긴다','실사용 참조를 전수 확인한 뒤 해제','현행 war-core 내부는 선언·export만 검색됨. 외부 참조·랩 사본 대조 전 가) 죽은 수 확정 금지'),
    ('WAR_ENGAGE_MAX','원정 동원·교전 편성을 최대 44명으로 자른다','동원 한도와 전투 편성 한도를 나눈 뒤 해제','battle-core 편성 규격의 물리·계산량 제약 여부는 추가 대조. 실제 인구·군량 존재 문과 분리'),
    ('WAR_HOME_KEEP_FRAC','원정 뒤 자유 성인의 25%를 집에 남긴다','maxByHome에서 성인 잔류 몫만 0. 다른 잔류·군량 조건 유지','전사 절반 잔류와 max로 결합'),
    ('WAR_HOME_KEEP_WAR','원정 뒤 전사 절반을 집에 남긴다','maxByHome에서 전사 잔류 몫만 0. 다른 조건 유지','성인 25% 잔류와 별도 해제'),
    ('WAR_SUPPLY_DIST_K','행군 날마다 0.06을 더한 분모로 동원 인원을 줄인다','거리당 추가 동원 감산만 0. 실제 왕복 군량은 유지','maxByFood의 실제 식량 제약과 별도'),
    ('WAR_MOB_ODDS_MIN','승산 0.42 기준으로 원정·축소 습격을 가른다','기본·0.9배·0.8배 문을 나눠 해제 정의','실제 전투 승리율 계산과 출정 판단 문턱은 다름'),
    ('WAR_UTIL_TH','최선 원정 기대효용이 1.5를 넘어야 출정한다','기대효용 비교의 수기 양의 문턱만 0. 기대효용 계산 유지','원정 이익·사상 위험을 계산한다는 것과 문턱 1.5의 출처를 구분'),
]: add(name,W,'ⓑ',meaning,removal,note=note)
add('WAR_RATION',W,'ⓓ','군대 한 사람이 하루 식량 환산 한 단위를 먹는다','물리 소모율. 해제 실험 없음',note='실제 왕복 군량 cap과 장부 적재가 읽는다')
add('WAR_PAL_WOOD',W,'ⓓ','목책 방어 투자 한 번에 목재 40을 낸다','물리 재료량은 유지. 위협 판단·방어 상한과 분리',note='목재 개수 확인과 시장값/노동 대비 방어 편익 비교는 다름. 랩에도 사본이 있다')
add('WAR_PAL_MAX',W,'ⓑ 후보 (방어 물리 해석 미확정)','목책 방어 투자 누적을 0.35에서 멈춘다','방어 한계가 물리인지 투자 정책인지 출처를 확인한 뒤 해제 뜻 확정',state='현행 war-core.daily. 준비 분류·걷기 미구현',note='상한 걷기와 물리 재료40·회당 방어0.12를 함께 바꾸지 않음. 최종 물리/정책 분류와 실험은 남음')
for name in ('_warBRONZE_TIN_MIN_PC','_warBRONZE_TIN_MIN_ABS'):
    add(name,W,'ⓑ','전쟁 편성의 청동 자격에 econ과 같은 주석 재고 문턱을 따로 둔다',
        'S3 T1449 소관. 중복 선언 표에 두고 걷기 실험 제외',owner='S3 T1449',
        note='econ BRONZE_TIN_MIN_PC=0.95·ABS=13과 별도 이름의 사본. 한쪽만 걷고 전부 걷었다고 할 수 없음')

for x in [x for x in CANDIDATES if x['file']==E and x['kind']=='policy-map-entry' and x['name'].startswith('RESERVE_PC.')]:
    resource=x['name'].split('.',1)[1]
    state='초기 비축 지도'
    extra=''
    if resource=='ore':
        state='T1188 기본 켬에서 광종별 목표로 복사한 뒤 ore 키 삭제'
        extra='414–415줄 초기화 변환·oreReserveTotal을 함께 추적. 삭제된 키만 0으로 써도 기존 광종별 목표는 남음. '
    elif resource=='jade':
        extra='T635를 켜면 shell_bangle에 이 목표를 복사한다(1341줄). 별도 품목 사본을 기록. '
    add(x['name'],E,'ⓑ',f'{resource} 기본 비축량을 인구에 곱한다',
        '비축 목표의 이 품목 바닥만 0. 소비 흐름·재료·값 비교 유지',
        state=state,note=extra+'사용처의 || 대체값도 고려: 금속 0.1·갈무리 food 30 등. 식량 30날은 T1419 46줄 표를 인용하고 재계수하지 않음',
        owner='S3 T1449' if resource in ('weapon','armor') else 'GPT 1')

for name, meaning, removal, owner in [
    ('TIN_EXPORT_KEEP_PC','주석을 사람당 1.2개 남긴 뒤 수출한다','수출 후보의 보존 바닥만 0','S3 T1449'),
    ('TIN_EXPORT_SURPLUS_PC','주석 수출 후보에 사람당 0.3 여분을 요구한다','수출 여분 문턱만 0','S3 T1449'),
    ('WEAPON_RETURN_GLUT_MULT','귀환 재고가 목표 1.3배를 넘으면 물건을 안 싣는다','무기 사용처는 S3 제외. 일반재 사용처의 상한만 우회','공동: 무기 S3 / 일반재 GPT 1'),
    ('VARIETY_TARGET_PC','스스로 생산 못 하는 식품군을 사람당 0.6개 수입한다','수입 바닥만 0. 실제 소비 흐름은 유지','GPT 1'),
    ('LUX_TARGET_PC','사치재에 사람당 0.08개 보유 수요를 부여한다','인구 비례 사치 비축 항만 0. 실제 소비 흐름·상대값 유지','GPT 1'),
    ('CRISIS_TRADE_PC','적자 마을의 동원 허용량을 최소 ceil(인구×0.015)까지 늘린다','위기 가산 몫만 0. 기존 여유 노동 기반 허용량·기회비용 문은 유지','GPT 1'),
    ('PRICE_ADJ_MIN','그림자가격의 조정배수 하한을 0.01로 자른다','수치 안정성·실제 값 문 영향 대조 후 정의','GPT 1'),
    ('PRICE_ADJ_MAX','그림자가격의 조정배수 상한을 1000으로 자른다','상한 제거 때 0재고·비유한 값 처리부터 정의','GPT 1'),
]: add(name,V,'ⓑ',meaning,removal,owner=owner,note='v1과 v2가 같은 품목에 같은 목표를 쓰는지 별도 교차표 필요')

for name, meaning, removal in [
    ('TERR_GROW_MAX_PER_DAY','몸 세계의 영토 획득을 하루 60칸으로 막는다','실제 서버 확장 문에서 일일 상한만 제거'),
    ('G_MAX','곳간 수를 8로 제한한다','건설 후보의 개수 제한만 제거. 자리·재료·일손 유지'),
]: add(name,S,'ⓑ',meaning,removal,state='서버 생활층; 랩 800날에서 호출되지 않는 경로',note='랩 무변화를 가) 죽은 수로 판정하지 않는다. 서버에서 실제 문을 지난 검증 필요')

add('G_STOCK_CAP',S,'ⓓ','곳간 한 동의 물리 저장 수용 칸을 60으로 둔다','물리 공간 수용. 해제 실험 제외',state='서버 생활층',note='18952줄에서 저장 가능한 곳간을 고름. 곳간 최대 개수 G_MAX와 분리')
add('G_CAP',S,'ⓓ 수용 / ⓑ 동수 목표 (사용처 분리)','곳간 한 동의 수용2500과 식량에서 건설 목표 동수를 구하는 분모를 공유한다',
    '수용2500은 물리로 유지. ceil(food/G_CAP)의 건설 목표 항만 별도 정책 행으로 걷는다. 전역0/∞ 치환 금지',
    state='PM 11-30 답 반영: 수용은 물리, 건설 동수 환산은 걷어 볼 목표',
    note='origin/main d56370224의 T1450 덧붙임을 인용. 랩 전쟁27152줄 실제 수용과 서버20156줄 동수 목표를 분리. 서버 수확칸 수용 G_STOCK_CAP60도 유지하며 재질문/대기 없음')
add('PV_MAX',S,'ⓑ','플레이어가 세운 마을 수를 기본 VILLAGE_MAX=20에서 막는다','창설 개수 거절 문만 우회. NPC 초기 시딩·부지·재료·마을 간 이격은 유지',state='플레이어 창설 API. 랩 자동 판에서 미통과 가능',note='기본 VILLAGE_MAX와 시딩의 opts.max/seedAll은 별개. PVILLAGE_MAX에 Infinity 문자열을 주면 parseInt가 NaN이므로 그런 팔을 만들지 않음. 실제 라이브 env는 미확인')

for name, meaning in [
    ('LEATHER_GOODS_WEAR','가죽 생활품이 하루 사람당0.005만큼 닳는다'),
    ('TAN_YIELD','생가죽에서 생활품으로 바꿀 때 수율0.85를 쓴다'),
    ('CLOTH_WEAR_PC','하루 사람당 옷 0.004벌이 닳는다'),
    ('HERB_DAILY_PC','하루 사람당 약재 0.01을 소비한다'),
    ('SALT_DAILY_PC','하루 사람당 소금 0.01을 소비한다'),
    ('FIREWOOD_PC','하루 사람당 땔감 0.085를 소비한다'),
    ('HOUSE_WOOD','집 수용 한 사람분에 목재 1.5를 쓴다'),
    ('HOUSE_STONE','집 수용 한 사람분에 석재 2.5를 쓴다'),
    ('HOUSE_DECAY','집이 하루 0.0015 비율로 낡는다'),
]: add(name,E,'ⓓ',meaning,'물리로 분류. 해제 실험 없음',note='물리량의 수치 타당성을 이 카드가 새로 채택하는 것은 아님')

GATES = []
def gate(id, file, scope, line, kind, category, meaning, removal, note='',prefix=None,related=()):
    hits=[x for x in CANDIDATES if (x['file'],x['scope'].split('/')[0],x['line'],x['kind'])==(file,scope,line,kind) and (prefix is None or x['source'].startswith(prefix))]
    assert len(hits)==1, (id,len(hits))
    x=hits[0]; p=PROV['files'][file][line-1]
    context=[f for f in SCAN['functions'] if f['file']==file and f['name']==scope]
    assert len(context)==1, (id,context)
    GATES.append(dict(id=id,file=file,line=line,scope=scope,sourceScope=x['scope'],expression=x['source'],
        sourceSha256=x['sourceSha256'],classification=category,meaning=meaning,proposedLift=removal,note=note,
        sourceLine=(ROOT/file).read_text().splitlines()[line-1],relatedUseSites=[],
        contextFunction=context[0],lineAttribution=dict(commit=p[1],dateUTC=p[2]),liftImplemented=False,experiment=None))
    for other in related:
        if isinstance(other,dict):
            other_scope=other['scope'];other_line=other['line'];other_kind=other['kind'];other_prefix=other.get('prefix')
        else:
            other_scope=scope;other_line,other_kind,other_prefix=other
        candidates=[v for v in CANDIDATES if (v['file'],v['scope'].split('/')[0],v['line'],v['kind'])==(file,other_scope,other_line,other_kind) and (other_prefix is None or v['source'].startswith(other_prefix))]
        assert len(candidates)==1,(id,other_line,len(candidates))
        v=candidates[0]
        other_context=[f for f in SCAN['functions'] if f['file']==file and f['name']==other_scope]
        assert len(other_context)==1,(id,other_scope)
        GATES[-1]['relatedUseSites'].append(dict(file=file,line=other_line,kind=other_kind,sourceScope=v['scope'],expression=v['source'],sourceSha256=v['sourceSha256'],contextFunction=other_context[0]))

gate('shield.disabled-by-default',E,'tickVillage',6420,'numeric-variable','ⓑ (기본 이미 해제)',
    'T858 기본 켬은 보호 나이를365로 놓아 NPC 압력·몸HP·식량 빚 보호를 모두 끈다',
    '이미 해제된 기본 경로는 추가 팔에서 제외.365를 다시 바꾸거나 보호막을 켠 뒤 죽은 수로 재지 않음',
    'T1127의 현행 선언을 읽는다. 플레이어 founder 예외와 세 보호 조건은 그대로이며 test-no-shield가 정확한 선언/한 줄/조건 꼴도 핀한다. 라이브설정 미확인',
    related=[(6428,'if',None),(6464,'if',None),(6471,'if',None)])

gate('luxury.price-cap-v1',E,'computeVillagePrices',8513,'clamp','ⓑ',
    'v1 금·은·옥의 가격 배수를3까지만 허용한다',
    '이3배 자르기만 우회하고 일반 가격식의 비율/배수 한계는 유지. 옛 교역의 지역 별명 사본도 함께 처리',
    'v1 일반식의 ratio 상한2는 남아 실제 adj는5에서 여전히 멈춘다. 별명 참조를 이름 색인만으로 전수 확인했다고 하지 않음',
    related=[dict(scope='tickTrade',line=7882,kind='clamp')])
gate('luxury.price-cap-v2',V,'_targetV2',960,'clamp','ⓑ',
    'v2 장식재의 가격 배수를3으로 한 번 더 자른다',
    '장식재 전용3배 자르기만 우회. 일반 PRICE_ADJ_MAX와 효용 가중 maxAdj는 유지',
    'v1 초기 세 품목과 v2 초기 아홉 품목은 범위가 다르며 T635 조건부 추가도 있어 초기 목록을 최종 런타임 집합으로 세지 않음')
gate('price.utility-weighted-ceiling',V,'_targetV2',959,'numeric-variable','ⓑ (효용 읽는 수기 상한식)',
    '효용 util을10×10^(2×util)로 바꿔 품목 가격 배수의 천장을 정한다',
    '효용 가중 천장만 제거해 maxAdj의 이 항을 PRICE_ADJ_MAX로 둔다. 전역 가격 상한·장식재3배·기존 곡선은 유지',
    '효용을 입력으로 읽는다는 것과 제조 비용·시장 쓰임의 직접 비교는 다른 범위다. 전역 상한만 걷어도 이 더 낮은 천장이 남을 수 있음')

gate('smelt.production-minimum-stock',E,'_tryTypedSmelt',4704,'if','ⓑ',
    '쪼갠 원석과 옛 섞인 원석의 생산을 재고0.5 미만에서 막는다',
    '0.5 미만 거절을 원석이 양수가 아닐 때 거절로 바꾼다. 실제 원석·연료·노동·시대·산출 비축 문은 유지',
    '상수 전체0 치환이나 실제 재료0 허용이 아니다. 처리율·수율은 물리로 별도 유지',
    related=[dict(scope='_trySmelt',line=4719,kind='if')])
gate('smelt.hiring-minimum-stock',E,'smeltTarget',6977,'if','ⓑ',
    '제련 채용 목표도 원석 재고0.5 미만이면0명으로 돌린다',
    '채용의0.5 문턱만 걷되 원석>0을 요구한다. 양의 기준가 차익·노동 상한·최소 인원 식은 유지',
    '생산 문과 별도 팔이다. 옛 섞인 갈래에서0 치환은 원석 없는 마을에도 Math.max(1,…)가 인원을 만들 수 있으며 쪼갠 갈래는 평균의0/0을 만들 수 있음',
    related=[(6969,'if','have<')])
gate('smelt.fuel-demand-minimum-stock',E,'derivedInputTarget',6916,'if','ⓑ',
    '광부가 없을 때 원석0.5 이상 있어야 숯 재료 목표를 세운다',
    '원석0.5 조건만 원석>0으로 바꾸며 광부가 있다는 대안·실제 원석량에서 나온 숯 목표는 유지',
    '같은 선언의 세 번째 의미다. 제련 생산·채용이나 실제 연료 소모까지 동시에 걷지 않음')

gate('selftool.production-coverage',E,'tickVillage',5846,'if','ⓑ',
    '도구 의존자당 재고0.5 미만일 때만 막석기를 자급한다',
    '두 제조 갈래의 커버리지 비교만 우회. 도구 의존자 존재·T419 선택·실제 재료·수율·품질은 유지',
    '같은0.5의 재료 수요 사용처는 별도 행이다. 직접 tool 재고에 더하며 addProduce의 가격 감산을 거치지 않음',
    related=[(5857,'if',None)])
gate('selfbow.production-coverage',E,'tickVillage',5877,'if','ⓑ',
    '사냥꾼당 활 재고1.2 미만일 때만 직접 활을 자급한다',
    'S3 소관. 커버리지 비교만 우회하고 실제 사냥꾼·목재·저율·품질·보조 투입 유지',
    '이 행은 표만 기록. T1450에서 무기 걷기 실험을 중복하지 않으며 addProduce 밖 직접 재고 증가다')
GATES[-1]['owner']='S3 T1449'
gate('selfbow.full-unit-preparation',E,'tickVillage',5877,'if','ⓑ (물리 상수와 공유한 준비량)',
    '활 자급 시작 때 한 자루분 목재0.6이 있어야 한다',
    'S3 소관. 시작 문턱만 양수 재료 조건으로 분리하는 후보. 실제 산출은 기존 목재/자루당0.6 한도를 지키며 상수 전체를0으로 바꾸지 않음',
    '한 명의 하루 계획 목재0.024와 구분한다. 실제 준비 문 해제·미끼·실험은 미실행')
GATES[-1]['owner']='S3 T1449'
gate('selftool.material-demand',E,'derivedInputTarget',6899,'numeric-return','ⓑ',
    'T419 켬에서 도구0.5개/의존자까지 모자란 양을 자급 재료 수요로 환산한다',
    '이 자급용 추가 재료 목표만0. 직접 자급 허용 문·정품 석기 수요·실제 투입은 유지',
    'T419_STONE_REAL 기본 끔이므로 이 기본 미통과를 죽은 수로 판정하지 않음. 상수를∞로 바꿔 가격 목표에 비유한 수를 흘리지 않음')
gate('armor.production-stock-cap',E,'tickVillage',5662,'if','ⓑ',
    '갑옷 재고가 max(2,전사×1.3)+인구×0.1 이상이면 그날 갑옷 투입과 산출을 건너뛴다',
    'S3 소관. 갑옷에만 적용된 재고 상한 검사만 우회하고 실제 필수/보조 재료·수율·몸 작업표는 유지',
    '현행 jdef.stockCap 정의는 JOBS.armorsmith 한 곳(:301). 채용의 전사×1.0 목표와 생산 상한은 별도며 이 카드에서는 무기 걷기를 중복하지 않음')
GATES[-1]['owner']='S3 T1449'

gate('house.food-slack',E,'houseDayBuild',2258,'numeric-variable','ⓑ',
    '집 증축 노동을 식량 40/25날 경계로 1/0.5/0.15배로 나눈다',
    '식량 여유 배수만 1. 결손·재료·크루 제약은 유지',
    '40/25의 두 경계를 한 여유 노동 함수로 분류. T1437·T1452 대체 경로는 기본 끔이며 별도 행으로 대조 중')
gate('house.daily-bound',E,'houseDayBuild',2261,'clamp','ⓑ',
    '집 결손과 인구 비례 일일 증축 한도 중 작은 쪽만 짓는다',
    '일일 한도만 ∞. 유한 집 결손은 유지','HOUSE_BUILD_MAX의 사용처. 선언 행과 문 수를 중복하지 않음')
gate('craft.buffer',E,'craftLaborTarget',6670,'numeric-variable','ⓑ',
    '별도 버퍼를 안 주면 사용자 수의 1.15배를 장인 비축 목표로 둔다',
    '각 호출 품목에서 재고 목표와 보충 흐름을 분리한 후 정의','옷은 1.2처럼 호출자가 덮어쓴다. 기본값만 바꾸고 모두 걷었다고 할 수 없음')
gate('craft.catchup',E,'craftLaborTarget',6671,'numeric-variable','ⓑ',
    '부족 재고를 기본 50날에 채울 장인 수로 환산한다',
    '재고 따라잡기 항을 0으로 걷고 마모 보충 흐름만 남기는 후보',
    '목표를 무한대로 올리는 실험과 뜻이 다름. 실제 호출자의 60날 등도 별도 기록')
gate('craft.output-floor',E,'craftLaborTarget',6676,'clamp','ⓑ',
    '노동 필요량의 산출 분모를 최소 0.05로 간주한다',
    '0 산출에서 나눗셈을 정의한 뒤 실험 의미 확정','계산 안정화 의도라도 실제 충원량을 바꾸므로 물리 수율로 숨기지 않음')
gate('craft.one-worker',E,'craftLaborTarget',6678,'numeric-return','ⓑ',
    '목표 재고가 모자라면 계산 필요량이 작아도 장인을 최소 한 명 둔다',
    '최소 한 명만 제거. Math.round(need)·마모 보충은 유지')
gate('mason.village-floor',E,'masonTarget',6718,'numeric-return','ⓑ',
    '도구 사용자 네 명 이상인 마을에 석공 한 명을 보장한다',
    '도구 사용자 수에 따른 한 명 바닥만 제거. 기존 base 계산 유지')
gate('expand.entry',E,'tryExpandTerritory',4263,'if','ⓑ',
    '인구가 식량 자리의 85%에 차기 전에는 금고 영토 확장을 안 한다',
    '85% 진입 문만 우회. 매 칸 비용·편익·재료 검사는 유지')
gate('expand.frequency',E,'tryExpandTerritory',4268,'symbolic-loop','ⓑ',
    '금고 영토 구매를 하루 EXPAND_CELLS_PER_DAY번만 검사한다',
    '반복 횟수만 해제. 유한 재료·불리한 수익에서 종료 검증','숫자 리터럴이 없는 반복 조건도 수집해야 포착됨')
gate('expand.payback',E,'tryExpandTerritory',4285,'if','ⓐ+ⓑ',
    '일일 한계 편익×365날이 확장 비용을 넘는지 견준다',
    'ⓐ 값 견줌과 ⓑ 회수기한을 분리해 실험','고정 정적 환산값과 T1426의 동적 값 경로도 구분')
gate('expand.materials',E,'tryExpandTerritory',4289,'if','ⓒ',
    '그 칸의 식량·목재·석재가 금고에 있는지 확인한다',
    '재료 존재 문은 유지. 걷기 대상 아님','부족하면 _treasuryTopUp의 별도 구매 문으로 간다')
gate('mine.famine-six',E,'pickDeficitJob_rational',7470,'if','ⓑ',
    '농사가 안 되는 마을도 먹을 것이 6날 넘을 때만 기근 블록에서 광부를 고른다',
    '기본 경로의 6날 문만 우회. 광맥·자리·농사 불가 조건 유지',
    'T1437·T1452를 켠 대체 경로는 별도 기록. 식량 30날 T1419 전수와 구분')
gate('mine.famine-eighteen',E,'pickDeficitJob_rational',7477,'if','ⓑ',
    '풍부한 광맥도 먹을 것 18날 초과·광부 4% 미만일 때만 기근 중 광부를 고른다',
    '18날 경계와 4% 노동 몫을 별도 해제 행으로 분할 예정',
    '둘을 동시에 걷은 결과를 각 수의 단독 효과로 보고하지 않음')
gate('territory.population-cap',S,'_terrCap',7733,'derived-bound-return','ⓑ',
    '인구가 요구하는 집 수×600+1500칸을 NPC 영토 천장으로 둔다',
    '천장 비교만 우회. 땅 소유·물리 자리·구매 비용·노동은 유지',
    '6명 집 정원과 단층은 물리 정본. 토지 할당 600/1500과 분리. 랩 미호출을 죽은 문으로 판정하지 않음')
gate('territory.player-exception',S,'_terrCapBound',7740,'if','ⓒ',
    '촌장이 세운 마을은 NPC 인구 기반 영토 천장 대상에서 뺀다',
    '촌장 예외 유지. 걷기 대상 아님','유효 객체 검사도 같은 조기 반환문에 있으므로 정책 예외와 기술 검사를 최종 표에서 구분')
gate('price.holding-buffer',V,'_targetV2',914,'numeric-variable','ⓑ',
    '결정 가격의 사치재 보유 목표만 인구×0.08로 더하고 일반재 기본 버퍼는 0으로 둔다',
    '사치재 보유 항만 0. 실제 소비·파생수요·재료 사용은 유지',
    'LUX_TARGET_PC의 사용처. 정산 경로의 일반재 버퍼와 같다고 가정하지 않음')
gate('settlement.holding-buffer',V,'_priceParamsV2',1170,'numeric-variable','ⓑ',
    'T726 끔 정산은 사치재 외 일반재에도 인구×효용가중치×1.2 보유 목표를 둔다',
    '정산의 일반재 보유 항만 0. 사치재·소비·파생수요는 유지',
    '결정 경로에서 이미 0인 버퍼와 다름. T726 켬은 다른 함수로 우회. 출발 직후·부패 사본도 추가 대조')
gate('decay.holding-buffer',V,'tickDecay',3094,'numeric-variable','ⓑ',
    'T726 끔 부패 경로에도 인구×효용가중치×1.2 재고 목표가 남는다',
    '수기 보유 버퍼만 0. 기본 부패율·도기 효과·실소모/파생수요는 유지',
    '목표가 낮아지면 초과 재고 부패가 커진다. 이것을 물리 기본 부패율 변화와 섞지 않음')
gate('granary.minimum-buildings',S,'_lifeGranAdd',20156,'clamp','ⓑ',
    '식량 재고가 0이어도 목표 곳간 수를 최소 한 동으로 둔다',
    '최소 한 동 바닥만 0. 실제 수용 2500·최대 8·자재·자리는 유지',
    '이미 곳간이 있거나 이 계획 문이 안 돈 판의 무변화를 구조적으로 죽은 수라고 단정하지 않음. 이 함수·생활 하루·일 목록에는 founder 배제 없음. 플레이어 마을 검증 대상',prefix='Math.max(1,')
gate('granary.maximum-buildings',S,'_lifeGranAdd',20156,'clamp','ⓑ',
    '식량에서 도출한 곳간 목표도 최대 G_MAX=8동으로 자른다',
    '8동 상한만 ∞. 식량/2500의 별도 건설 목표 항과 최소 한 동은 유지',
    'G_MAX의 사용처. 상수 선언 행과 중복 계수하지 않음',prefix='Math.min(G_MAX,')
gate('granary.food-to-building-target',S,'_lifeGranAdd',20156,'numeric-variable','ⓑ (수용과 공유한 동수 목표)',
    '식량 재고를2500으로 나누어 올림한 수까지만 곳간을 지으려 한다',
    'ceil(food/G_CAP) 항만∞. 최소1·최대G_MAX8의 별도 문과 실제 한 채 수용2500·재료·공간·일손·공사 대기는 유지',
    'PM 11-30 답에 따라 물리 수용과 분리. 단독 해제는 남은 최대8동 문에 가릴 수 있다. 같은 선언 전체를 바꾸거나 무방문/다른 문에 가린 무변화를 죽은 수로 세지 않음')
gate('switch.small-village',E,'autoSwitchJob',7763,'if','ⓑ',
    '인구 2명(SWITCH2 끔은 3명) 미만에서는 구조 식량직 외 일반 전환을 막는다',
    '한 명인 마을도 일반 피커를 쓰게 한다. 빈 마을은 그대로 조기 반환',
    '숫자를 지우면서 실제 사람이 없는 마을에 역할을 만들지 않는다')
gate('switch.price-floor',E,'autoSwitchJob',7804,'clamp','ⓑ',
    '전직 기회비용에 넣는 자원 값은 최소 0.05로 올린다',
    '가격의 0.05 하한만 제거. 기존 없는 값 대체·원석별 0 처리 유지',
    prefix='Math.max(0.05,')
gate('switch.price-ceiling',E,'autoSwitchJob',7804,'clamp','ⓑ',
    '전직 기회비용에 넣는 자원 값을 최대 200으로 자른다',
    '200 상한만 ∞. 최소값·단위 환산·가격 대체는 유지',
    prefix='Math.min(200,')
gate('switch.cost-exemption',E,'autoSwitchJob',7830,'if','ⓑ',
    '먹을 것이 넉넉해도 포기할 손 값이 0.15 이하면 추가 이익 비교를 안 한다',
    '0.15 예외 경계를 0으로. 식량 여유 문과 기존 이익 비교는 유지')
gate('switch.hysteresis',E,'autoSwitchJob',7832,'if','ⓑ',
    '식량 여유가 있을 때 새 일 값이 옛 일 값의 1.3배를 넘어야 옮긴다',
    '1.3배 추가 마진만 1로. 이득 없는 전환 거절·기존 쿨다운은 유지')
gate('switch.one-worker',E,'autoSwitchJob',7834,'action-call','ⓑ',
    '정상 전직 함수 한 번에 가장 싼 일꾼 한 명만 옮긴다',
    '기존 피커·기회비용으로 반복하고 바뀐 사람은 그날 쿨다운으로 제외. 유한 실제 인원까지만',
    '한 번만 부르는 구조의 한도. 가격·역할 선택식을 새로 만들지 않음')
gate('switch.one-unarmed',E,'autoSwitchJob',7791,'action-call','ⓑ',
    '무기 없는 전사가 많아도 첫 한 명만 식량직으로 바꾸고 반환한다',
    '동일 조건을 통과하는 무장 불가 전사의 한 명 반환 제한만 제거',
    '이 무기 연결 행은 S3 T1449 소관 걷기에서 제외. 실제 무기·개인 쿨다운은 유지')

gate('export.population-buffer',V,'_exportCandidatesV2',1353,'numeric-variable','ⓑ',
    '수출 후보의 기본 목표를 인구×0.8×원석 몫 이상으로 둔다',
    '인구 비례 바닥만 0. 실제 소비 몫·종자·식량 보호·물량 제약 유지',
    '자본재·무기·주석 등은 아래 별도 keep/thresh가 덮어쓰므로 모든 재화의 비축이 사라지는 팔이 아님')
gate('export.food-margin-band',V,'_exportCandidatesV2',1356,'numeric-assignment','ⓑ',
    '식량은 목표의 1.2배를 남기고 1.4배가 넘어야 수출 후보로 둔다',
    '추가 여유 두 배수만 1로. 기존 생존 목표는 T1419 참조로 남긴다',
    '식량 30날 전수와 중복 계수하지 않음. 겨울·빚·T1384 보호는 별도',prefix='target * 1.2',
    related=[(1356,'numeric-assignment','target * 1.4')])
gate('export.capital-band',V,'_exportCandidatesV2',1357,'numeric-assignment','ⓑ',
    '도구·옷은 사용자 수 대신 인구×1.2를 남기고 인구×1.5부터 수출한다',
    '이 자본재 보유·출발 목표만 0. 실제 가용 재고를 넘겨 싣지 않는 물리 제약 유지',
    'v1 도구 목표 사용자×1.15·v2 값 목표 사용자×1 또는 옷 N×1.2와 다른 사용처',prefix='N * 1.2',
    related=[(1357,'numeric-assignment','N * 1.5')])
gate('export.other-band',V,'_exportCandidatesV2',1362,'numeric-assignment','ⓑ',
    '그 밖 재화는 목표의 0.5배를 남기고 0.8배부터 수출한다',
    '이 일반재 보유·출발 목표만 0. 종자·식량·돌·실재고 제약은 유지',
    '후보의 최소 수량 1과 실제 적재 수량을 함께 추적해야 가용 재고 보존을 유지함',prefix='target * 0.5',
    related=[(1362,'numeric-assignment','target * 0.8')])
gate('trade.basket-arrival-bail',V,'_t1136Arrive',1862,'if','ⓑ (값을 읽는 수기 비율)',
    '바구니 전량의 세후 매출이 출발 가치의0.5배 미만이면 남은 짐을 들고 귀환한다',
    '이 비교의0.5만0으로 내려 양의 매출에 대한 절반 문을 걷는다. 실제 잔량·세금·시장의 매입 곡선·귀로 시계 유지',
    'T1136 바구니 선택 조건부. 현행은 다른 마을로 재경로하지 않는다. 로그의 빈손이라는 글자를 물량 소멸로 읽지 않음')
gate('trade.single-arrival-bail',V,'_caravanArrive',2529,'if','ⓑ (값을 읽는 수기 비율)',
    '단품 세후 매출이 출발 가치의0.5배 미만이고 재경로2회 미만이면 대안을 찾거나 짐째 귀환한다',
    '이 사용처의0.5만0. 재경로 횟수·대안의1.3배 이익 문·실제 재고·세금·운반비는 유지',
    '조건의 재경로2회는 횟수만 자르는 대신 손절 분기 전체를 막는다. 두 문을 동시에 걷거나 항상 무매출 귀환한다고 가정하지 않음')
gate('trade.nearest-candidates',V,'tickTradeV2Steps',2051,'selection-limit','ⓑ',
    '정상 교역 상대를 가까운 20곳까지만 후보로 둔다',
    '목록 20곳 절단만 해제. 실제 정보 거리·길·도착지 조건 유지',
    '타 존 목록의 같은 20곳 절단도 함께. 숫자가 같다는 이유로 다른 거리 문과 합치지 않음',
    related=[(2063,'selection-limit',None)])
gate('trade.distance-prefilter',V,'tickTradeV2Steps',2048,'numeric-variable','ⓑ',
    '교역 후보 목록을 만들 때 거리 행렬 최대 범위의 절반으로 미리 거른다',
    '절반 사전 거름만 ∞. 뒤의 world.infoRange와 실제 경로 제약 유지')
gate('trade.available-traders',V,'tickTradeV2Steps',2025,'numeric-variable','ⓑ',
    '동시 교역 인원을 유휴 인구×0.11로 묶되 최소 한 명과 위기 추가 동원을 허용한다',
    '수기 동시 상한만 해제. 실제 원정 가능한 사람·물량·손익 문이 종료를 정하게 한다',
    'TRADE_SPARE_UTIL 선언과 같은 정책. world.spareCapFn 주입과 바구니 갈래도 함께 대조 필요')
gate('trade.minimum-population',V,'tickTradeV2Steps',2017,'if','ⓑ',
    '인구 두 명 미만인 마을은 교역 출발 판단을 하지 않는다',
    '한 명도 판단하게 하되 사람이 없는 마을은 유지. 실제 원정 인원 존재·손익 조건 유지')
gate('trade.one-item-destination',V,'tickTradeV2Steps',2100,'if','ⓑ',
    '같은 날 같은 품목을 같은 마을로 두 번 보내지 않는다',
    '이미 보냈다는 배제만 걷고 갱신된 재고·값·사람·손익을 다시 견준다',
    '시장 예약을 대신하는 제한인지 T1384·T1136 갈래와 대조. 한 번 보낸 금액을 지우지 않음')
gate('trade.positive-profit',V,'tickTradeV2Steps',2119,'if','ⓐ',
    '양의 단위 교역 이익×물량인 후보만 남긴다',
    '이미 값 견줌. 목표 해제 뒤에도 운반비·기대 손실 비교 유지')
gate('trade.opportunity-cost',V,'tickTradeV2Steps',2154,'if','ⓐ',
    '왕복 기간 동안 포기할 일 값보다 교역 이익이 커야 떠난다',
    '이미 값 견줌. 손 값의 수기 대리값·여유 할인 0.5의 근거는 별도 추적',
    '재료비·시간·위험을 읽는다는 것과 입력 함수가 완전한 값이라는 주장을 구분')
gate('price.after-departure-buffer',V,'tickTradeV2Steps',2169,'numeric-variable','ⓑ',
    'T726 끔 출발 직후 가격은 인구×max(0.5×원석몫, 효용×1.2)를 보유 목표로 재사용한다',
    '이 보유 버퍼만 0. 기존 소비 목표·가격 하한·실제 재고는 유지',
    '둘째 화물 출발 직후 사본도 같은 팔에서 처리. 결정·정산·부패 목표와 별도',
    prefix='N * Math.max',related=[(2229,'numeric-variable','N * Math.max')])

gate('smelt.metal-stock-multiple',E,'_typedSmeltCandidates',4698,'if','ⓑ',
    '산출 금속이 비축 목표 네 배를 넘으면 그 원석 제련·채용을 멈춘다',
    '산출 비축 배수로 멈추는 문만 걷고 원석·시대·연료·노동 한도는 유지',
    '쪼갠 원석은 금속별, 옛 섞인 원석은 합산이다. 제련 본체와 채용 양쪽을 함께 걷어야 같은 행의 팔이다.',
    related=[dict(scope='_trySmelt',line=4728,kind='if'),dict(scope='smeltTarget',line=6999,kind='if')])
gate('smelt.hiring-horizon',E,'smeltTarget',6971,'numeric-variable','ⓑ',
    '쌓인 원석을 30날 안에 처리할 만큼의 대장장이를 목표로 삼는다',
    '고정 30날 소진 목표를 걷는 의미는 흐름 기반과 구분해 확정해야 한다. 아직 구현하지 않음',
    '분모를 0으로 바꿔 무한 목표를 만드는 것과 사람 비율 상한을 걷는 것은 별개 행이다. 최소 한 명·반올림도 남는다.',
    prefix='Math.max',related=[(7002,'numeric-variable',None)])
gate('smelt.long-term-gain',E,'smeltTarget',6970,'if','ⓐ (기준가 차익만)',
    '기준가로 계산한 금속 수율 값이 기준 원석 값보다 커야 제련 노동을 붙인다',
    '양의 부가가치 비교는 유지. 현행 식에 없는 연료·노동·시장 쓰임을 이미 뺐다고 간주하지 않음',
    '순간 시장가 대신 기준가를 쓰는 기존 설계다. 제련 본체가 매 배치 이 문을 다시 묻는 것은 아니다.',
    related=[(6993,'if',None)])
gate('production.tool-glut',E,'tickVillage',5167,'clamp','ⓑ',
    '도구가 사용자당 2.5개를 넘으면 한 배 폭에서 석공 도구 산출·재료 사용을 0까지 줄인다',
    '이 과잉 감산을 0으로 둬 도구 제작 배율은 1. 실제 재료·숙련·마모·별도 노동 목표는 유지',
    'TOOL_GLUT_X/RAMP 선언의 공통 사용처. 두 선언을 별개 팔로 두 번 세지 않음',prefix='Math.max')
gate('production.copper-glut',E,'tickVillage',5172,'clamp','ⓑ',
    '사람당 구리가 4를 넘으면 광석 산출을 줄여 최대 90% 감산한다',
    '이 구리 비축 감산만 0. 원석·맥·도구·시간의 물리 제약은 유지',
    'v._metalGlut가 광부 기회비용·피커 값에도 쓰인다. 산출만 바꾸고 저장된 감산을 남기면 같은 행의 해제가 아님',prefix='Math.max')
gate('production.obsidian-glut',E,'tickVillage',5176,'clamp','ⓑ',
    '사람당 흑요석이 3을 넘으면 네 개 폭에서 최대 90% 감산한다',
    '이 재고 과잉 감산만 0. 실제 맥·시간·손 제약 유지',
    '현행 이 흑요석 직접 산출은 T1188 원석 쪼개기 켬에서 우회된다(:5654). 기본 팔에서 미통과와 코드 삭제를 구분',prefix='Math.max')
gate('production.jade-glut',E,'tickVillage',5178,'clamp','ⓑ',
    '사람당 옥이 2를 넘으면 세 개 폭에서 최대 90% 감산한다',
    '이 재고 과잉 감산만 0. 실제 맥·시간·손 제약 유지',
    '현행 이 옥 직접 산출은 T1188 원석 쪼개기 켬에서 우회된다(:5656). 기본 팔 미통과는 죽은 수 최종 판정이 아님',prefix='Math.max')
gate('production.price-saturation-band',E,'tickVillage',5183,'clamp','ⓑ (가격을 읽는 수기 구간)',
    '산출 그림자가격/기준가가 0.04~0.25이면 생산을 직선으로 0~1배로 만든다',
    '이 가격 구간 감산만 1배로 우회. 재료·노동·마모·수율 유지',
    '값을 읽지만 공정 투입비와 비교하는 문은 아님. baseAmt 원재료 소비와 addProduce 감산 순서를 함께 확인해야 함',prefix='Math.max')
gate('production.saturation-food-guard',E,'tickVillage',5184,'numeric-variable','ⓑ',
    'SAT_ALWAYS 품목 밖의 가격 감산은 식량 40~80날 여유가 있을 때만 서서히 적용한다',
    'satMul 안의 식량 여유 조건만 항상 1로 두고 가격 raw는 유지. 병기고가 공유하는 _secF는 바꾸지 않음',
    '식량 30날 T1419 표와 다른 40/40 식이다. _secF 전체를 바꾸면 S3 무기 실험 범위를 침범한다')
gate('player-village.count-limit',S,'foundPlayerVillage',3876,'if','ⓑ',
    '플레이어 마을이 PV_MAX개면 새 마을 창설을 거절한다',
    '이 개수 거절만 우회하고 신원·실제 부지·이격·재료·도구 검사는 유지',
    '플레이어 수동 선택(S53) 경로다. 자동 랩에서 이 문을 안 지나는 것을 죽은 수로 판정하지 않음')
gate('palisade.threat-floor',W,'daily',1284,'if','ⓑ',
    '약탈 위험·최대 원한 중 큰 값이 0.35를 넘어야 목책에 투자한다',
    '복합 조건 중 위협 문턱만 우회. 실제 목재와 별도 방어 상한 유지',
    '같은 복합 if의 조건별 부분 검토다. 목재 수량·방어 편익 비교를 한 식으로 간주하지 않음')
gate('palisade.defense-limit',W,'daily',1284,'if','ⓑ 후보 (물리 해석 미확정)',
    '누적 목책 방어가 0.35 아래일 때만 더 투자하고 결과도 0.35로 자른다',
    '물리/투자 정책 출처 확인 뒤 정함. 상한 검사와 갱신 clamp 양쪽을 함께 다뤄야 함',
    'WAR_PAL_MAX 선언의 사용처. 현재는 분류 후보이며 걷기 팔·결과 없음')
gate('palisade.material-availability',W,'daily',1284,'if','ⓒ',
    '목재가 40보다 많아야 40을 빼고 목책 방어를 0.12 늘린다',
    '물리 재료 가용·소비는 유지. 값 문으로 이미 선 행으로 세지 않음',
    '투자 if의 재료 조건과 차감문을 읽음. 엄격한 >와 실제 필요 >=의 차이는 현행 동작 기록이며 이번에 고치지 않음')
gate('cook.forced-target-hiring',E,'pickDeficitJob_rational',7533,'if','ⓑ',
    '전문 요리사가 수기 노동 목표보다 적으면 일반 가치 후보 비교 전에 원하는 전직으로 요리사를 고른다',
    '이 목표 우선 반환만 우회. cookTarget 자체·실제 재료·다른 배분 경로는 유지하며 새 가치 후보를 만들지 않음',
    '_ratCandsOf의 기본 목록에는 cook이 없다. 후속 allocReal/allocFn 경로를 별도 확인해야 하며 우선권만 걷으면 자동으로 시장이 요리사를 배치한다고 전제하지 않음')
gate('tailor.forced-target-hiring',E,'pickDeficitJob_rational',7543,'if','ⓑ',
    '재봉사가 수기 노동 목표보다 적으면 일반 가치 후보 비교 전에 원하는 전직으로 재봉사를 고른다',
    '이 목표 우선 반환만 우회. 재봉 목표·옷감 재료·마모·다른 배분은 유지하며 새 후보나 이익식을 추가하지 않음',
    '_ratCandsOf의 기본 목록에는 tailor도 없다. 노동 목표 해제와 없는 시장 후보의 새 구현을 같은 팔로 섞지 않음')

gate('cook.food-security',E,'cookTarget',7084,'if','ⓑ',
    '요리는 전문 노동 목표와 남는 시간 경로 모두 식량 환산35날·곡물8날 문을 읽는다',
    '두 여유 재고 문만 우회하고 매 작업의 실제 본재료·도구·몸 조건은 유지',
    'T1419 식량30날과 다른35/8 문이다. T1279는 전문 목표를0으로 돌리지만 옵션 T1286은 같은 문을 v._t1286G에 하루 캐시한다. 두 사본을 구분',
    related=[dict(scope='_t1286Cook',line=618,kind='comparison-assignment')])
gate('cook.side-stock',E,'cookTarget',7088,'if','ⓑ',
    '곁재료 재고가 사람당1.5개보다 적으면 전문 요리사를0명으로 둔다',
    '인구 비례 재고 문만 우회. 실제 요리의 곁재료 선택·0.5개 소비는 그대로',
    '작업 본체는 있는 곁재료를 최대 다섯 종류 고르며 곁재료가 없어도 본재료가 있으면 조리한다(:5413–5423). 양 문을 재료 필수 조건으로 혼동하지 않음')
gate('cook.labor-percent',E,'cookTarget',7089,'clamp','ⓑ',
    '전문 요리사를 인구의6%를 내림한 수 이하로 제한한다',
    'N×0.06 한도만∞. 곁재료 흐름 상한·실제 본재료·노동은 유지',
    '주석은6% 안전 클램프(최후 보루)라고 설명한다. 근거 있는 물리 수율이라는 뜻이 아님')
gate('cook.side-flow-budget',E,'cookTarget',7089,'clamp','ⓑ (재료 흐름을 노동으로 환산)',
    '곁재료 하루 흐름을 한 요리사당3개로 나누고 내림해 노동 목표를 막는다',
    '이 계획 흐름 한도만∞. N×6%·실제 작업의 본재료/곁재료 소비·실제 사람은 유지',
    '주석은 하루 약2.5개 소비라고 쓰지만 환산 분모는3이다. 작업 본체의 최대다섯×0.5와 고정 계획 비율을 구분. T1279 켬이면 이 경로 미통과')
gate('tailor.catchup-horizon',E,'tailorTarget',7075,'numeric-return','ⓑ',
    '옷 결손을60날에 걸쳐 따라잡도록 노동을 배치한다',
    '고정60날 보충 목표를 걷는 의미는 마모 흐름·재고 목표와 나눠 확정. 아직 구현하지 않음',
    'craftLaborTarget 기본50을 덮어쓴 호출자 값이다. 버퍼CLOTH_TARGET_PC·한랭 마모 배수는 별도 사용처')
gate('tailor.material-availability',E,'tailorTarget',7074,'if','ⓑ (고정 채용 준비량)',
    '보온 환산 옷감1 미만이면 재봉 노동 목표를0으로 둔다',
    '고정1 문턱만 걷되 양수 옷감은 요구한다. 실제 부분 제작의 재료 소비·작업 예산은 유지',
    '단순 재료 존재와 고정 준비량을 구분. 무숙련 생산의 절반 문턱0.75와 달라 실제 한 배치 최소 소비량으로 세지 않음. 생산 문은 별도 팔')
gate('tailor.production-minimum-fraction',E,'tickVillage',5590,'if','ⓑ (최소 작업분)',
    '하루 계획 재료의 절반 이상 있어야 옷을 부분 제작한다',
    '절반 문턱만 걷되 haveW>0·needW>0을 요구한다. frac=min(1,haveW/needW)와 재고 비례 실제 소비는 유지',
    '채용 준비량1은 다른 문이다. 주석의 절벽 없음과 달리0.5에서 분기가 갈린다. 두 문 중 다른 문에 막힌 판을 구조적으로 죽은 수로 세지 않음')
gate('house.external-day-cap',E,'tickVillage',6256,'if','ⓑ (별도 상한 손잡이·기본 끔)',
    'T300_BUILD_CAP이 준 절대/마을별 하루 건축 상한으로 실제 증축량을 다시 자른다',
    '기본 미설정은 이미끔. 값을 주는 경로를 확인한 뒤 상한 적용만 우회하고 자재·노동·물리 수율 유지',
    '숫자가 소스 밖에서 와도 문은 있다. _t300Parse:7147과 buildCapOf:7167을 읽음. 스칼라0은끔이지만 마을별 표0은 실제0상한이다. 라이브 입력은 미확인')
gate('house.single-server-site',S,'_lifeDailySteps',21802,'if','ⓑ (컨테이너 꼴의 한도)',
    '서버 마을은 vil._site 하나가 비어야 다음 집터를 만든다',
    '다중 터의 진척·놓인 재료를 보존할 표현을 먼저 정해야 한다. if만 지워 기존 터를 덮는 팔은 만들지 않음',
    '_lifeAddHouseSite:18508도 같은 한 터를 막는다. 랩 정본의 max(2,round(pop/25)) 동시 터 문과 서버 한 필드는 다르다. 해제 미구현·실험 미검증')
gate('ramie.maturity-production',E,'tickVillage',5720,'if','ⓑ',
    '인구40명 미만이면 모시 부산물을 만들지 않는다',
    '모시 생산의 인구 문만 우회. 원재료·산출 수율·별도 비축 목표·의복 품질 효과는 유지',
    '같은 RAMIE_MIN_POP를 읽는 가죽 블록/품질 효과와 다른 팔이다')
gate('leather.maturity-block',E,'tickVillage',6001,'if','ⓑ (마모·충족률과 결합)',
    '인구40명부터 가죽 제품 생산·판매용 무두질·마모·충족률 갱신 블록을 실행한다',
    '생산/판매 성숙 문과 물리 마모·충족률을 먼저 분리해 해제 뜻 확정. 블록 전체 무조건 실행으로 정의하지 않음',
    'LEATHER_GOODS_WEAR와 TAN_YIELD는 물리로 유지. 인구가40밑으로 내려간 옛 재고/충족률도 따로 확인해야 함. 아직 팔 미정·미구현')
gate('cloth-quality.maturity-effect',E,'_computeVillageStats',141,'if','ⓑ (효과의 인구 자격)',
    '인구40명부터 옷 품질의 추가 한랭 건강·행복 효과를 받는다',
    '생산 인구 문과 섞지 않고 이 효과 자격만 별도 정의. 보온·한랭·품질·마모 계수는 바꾸지 않음',
    '물리 계수를 걷는 행이 아니다. 선언 이름만 보고 모시 생산과 함께 풀지 않음. 카드 최종 범위·실험은 계속 검토')

expression_origins=OUT/'production-expression-origins.json'
if expression_origins.exists():
    ex=json.loads(expression_origins.read_text())
    assert ex['base']==BASE
    for g in GATES:
        if g['id'] in ex['found']:
            evidence=ex['found'][g['id']]
            assert evidence['currentExpressionSha256']==g['sourceSha256']
            g['exactDeclarationFormulaFirstSeen']=evidence

# Render only evidence already read. No completion totals or grades are invented.
for row in ROWS:
    if row['name'] in ('SHIELD_DAYS','SHIELD_SOFT_K'):
        row['sourceDefaultLiftEligibility']=dict(excludeAlreadyLifted=True,
            appliesIf="T858_NO_SHIELD is absent or not the string '0'",actualRuntimeObserved=False,
            reason='T1127 default makes all three protection conditions false; do not label dormant rollback code dead.')
result=dict(status='진행 중: 씨앗 선언 부분 검토. 전수·사용처 분할·초기 출처·실험 미완',
    base=BASE, worldsLaunched=0, productFilesChanged=0,
    provenanceCaution='커밋·날은 현행 줄 귀속. 숫자 최초 도입·현재 세계에서의 측정 근거는 별도 추적 중.', rows=ROWS, gates=GATES)
(OUT/'reviewed-policy-rows.json').write_text(json.dumps(result,ensure_ascii=False,indent=1)+'\n')
lines=['# 손으로 적은 목표·상한 조사 — T1450 (진행 중)', '',
    '> 전수 완료 보고가 아니다. T1411 장기 판이 먼저이며, 현재는 읽기만 하는 준비 조사다. 제품 변경·걷기 손잡이·실험 세계는 0.', '',
    f'조사 바탕: `origin/main@{BASE[:9]}`. T1411의 고정 베이스와 분리했다. 숫자의 현행 줄 귀속은 아래에 적었지만, 최초 도입과 지금 세계의 생존 측정 증명은 아직 추적 중이다.', '',
    '## 읽은 선언의 부분 목록', '',
    'ⓐ 값 견줌 · ⓑ 손 수 · ⓒ 재료·손만 · ⓓ 물리. 같은 상수라도 사용처의 역할이 다르면 최종 표에서 별도 행으로 나눈다. 아래 선언 행 수를 문 수로 보고하지 않는다.', '',
    '| 행 | 줄 | 분류 | 무엇을 정하나 | 현행 식 | 현행 줄 귀속(UTC) | 현재 경로 | 걷을 자리·주의 |',
    '|---|---|---|---|---|---|---|---|']
for r in ROWS:
    p=r['lineAttribution']; expr=r['expression'].replace('\n',' ')
    if len(expr)>130: expr=expr[:127]+'…'
    cells=[r['id'],f"`{r['file']}:{r['line']}`",r['classification'],r['meaning'],f'`{expr}`',f"`{p['commit'][:9]}` {p['dateUTC']}",r['state'],f"{r['proposedLift']} / {r['owner']}. {r['note']}"]
    lines.append('| '+' | '.join(c.replace('|','\\|') for c in cells)+' |')
lines+=['','## 이름 없는 사용처의 부분 검토','','선언과 중복되는 사용처가 있다. 아래 역시 최종 문 총계가 아니다. 일부 행의 동일 선언·수식 첫 추가는 같은 파일 역사에서 확인한 범위이며, 다른 이름·서식·파일의 더 이른 정책이나 현재 세계의 실측 확정과는 다르다.','',
    '| 행 | 사용처 | 분류 | 무엇을 정하나 | 걷는 뜻·범위 |','|---|---|---|---|---|']
for r in GATES:
    p=r['lineAttribution']
    origin=r.get('exactDeclarationFormulaFirstSeen')
    origin_note=f" 동일 선언·수식 첫 추가 `{origin['commit'][:9]}` {origin['authorDateUTC']}." if origin else ''
    cells=[r['id'],f"`{r['file']}:{r['line']}` `{r['scope']}` / `{p['commit'][:9]}` {p['dateUTC']}",r['classification'],r['meaning'],r['proposedLift']+' / '+r['note']+origin_note]
    lines.append('| '+' | '.join(c.replace('|','\\|') for c in cells)+' |')
cross=json.loads((OUT/'recipe-crosswalk-draft.json').read_text())
assert len(cross['rows'])==83
manual_count=sum(r['currentStatus']=='manual-entry-reviewed' for r in cross['rows'])
pending_count=sum(r['currentStatus']=='unreviewed' for r in cross['rows'])
pending_server=sum(r['currentStatus']=='unreviewed' and r['layer']=='S' for r in cross['rows'])
pending_econ=sum(r['currentStatus']=='unreviewed' and r['layer']=='E' for r in cross['rows'])
retired_count=sum(r['currentStatus']=='retired-path-reviewed' for r in cross['rows'])
lines+=['','## T718 원래 83줄의 현재 대조 — 부분 검토','',
    f'플레이어 직접 제작 진입 {manual_count}줄은 읽었고, 비용 C·쓰임 V의 직접 생산 손익 문이 없다. 사람이 고른 레시피의 재료 개수·도구·시설·수율·대기열 검사다. 이를 NPC 값 문 누락 {manual_count}건으로 해석하지 않는다. 신규 제조 폐지 {retired_count}줄도 별도로 둔다. 전이 호출 전수와 NPC 자동 경로를 대신 검증한 것도 아니다. 경제층 {pending_econ}줄·혼합/미검토 서버 {pending_server}줄·랩 1줄은 아직 판정 중이다. 부분 읽기 메모는 최종 C/V 판정과 구분한다.','',
    '| T718 ID | 레시피 | 현재 읽은 경로 | 비용 C / 쓰임 V 직접 문 | 판정 범위 |','|---|---|---|---|---|']
for r in cross['rows']:
    checked=r['currentStatus']=='manual-entry-reviewed'
    retired=r['currentStatus']=='retired-path-reviewed'
    partial=r.get('pathReading')
    refs=r['currentSource'] or (partial['functions'] if partial else [])
    source=' · '.join(f"`{s['file']}:{s['line']}` `{s['name']}`" for s in refs) or '미검토'
    if partial and partial['sourceRange']:
        source+=f" `범위:{partial['sourceRange']['line']}–{partial['sourceRange']['endLine']}`"
    note=r.get('reviewNote',partial['directGateObservation']+' 남은 범위: '+partial['remaining'] if partial else '현재 경로·손잡이·비용과 쓰임을 대조 중')
    direct=partial and partial.get('directDecisionReview')
    inactive=partial and partial.get('sourceDefaultLiftEligibility',{}).get('excludeAlreadyInactive')
    cells=[r['id'],r['recipe'],source,'없음 / 없음(플레이어 수동 선택)' if checked else '신규 제조 폐지·C/V 해당 없음' if retired else '직접 분기 C없음/V없음·사슬 미확정' if direct else '기본끔·조건부 C/V 미확정' if inactive else '부분 읽음·최종 미확정' if partial else '미검토',note]
    lines.append('| '+' | '.join(c.replace('|','\\|') for c in cells)+' |')
lines+=['', '## 이름 없는 문·공유 사용처: 확인한 범위', '',
    '- `houseDayBuild`(econ:2254–2261): 집 결손과 인구×증축률의 최소값. 식량 40/25날로 여유 노동을 1/0.5/0.15배 한다. T1437·T1452는 대체 읽기 손잡이이며 원래 40/25 경로를 별도로 기록한다.',
    '- `craftLaborTarget`(econ:6668–6680): 버퍼 1.15, 따라잡기 50날, 산출 분모 최소 0.05, 목표 미달 최소 한 명. 물리 마모와 수기 충원 기간을 같은 행으로 묶지 않는다.',
    '- `toolDesiredStock`·`masonTarget`(econ:6688–6726): 도구 의존 인원×1.15, 결손 50날 보충, 도구 사용자 4명 이상이면 석공 한 명. 병기고 관련 사용처는 S3로 남긴다.',
    '- `tryExpandTerritory`(econ:4259–4295): 식량 자리 85% 진입 문, 하루 네 번, 365날 편익/비용, 실제 금고 재료 문을 각각 구분한다. 비용을 읽는다는 이유로 365날을 ⓐ로 숨기지 않는다.',
    '- `_terrCap`(villages:7731–7737): 기본 `T579_CAP_HOUSE=2`에서 `ceil(pop/(HOUSE_CAP_PER_FLOOR*HOUSE_MAX_FLOORS))*TERR_PER_LOT+TERR_CORE`. 수 6·1·600·1500은 네 조사 파일 밖 `server/village-layout.js:25,36,46` 정본을 읽는다. 숫자 리터럴만 찾으면 이 문을 놓친다. 플레이어 촌장 마을은 `_terrCapBound`가 예외로 둔다.',
    '- `_lgGap`와 `_lgCov`(econ:6003,6027)는 같은 0.8을 각각 생산 목표와 충족률 분모로 읽는다. 전체 상수의 ∞ 치환은 허용하지 않는다.',
    '- `POP_MAX_DELTA_PCT`는 변화 제한·이탈 제한·T1205 K2 세 고리를 공유한다. 최종 해제 행은 사용처별로 쪼갠다.',
    '- v2 `_targetCtxV2`(861–866)는 도구 최소 1·사용자 수, 무기 최소 2·전사×1.2, 옷 최소 2·인구×1.2를 따로 갖는다. v1 옷 목표와 같은 수라도 현재는 자동 공유되지 않는다.', '',
    '## 실험 전에 남은 검토', '',
    '- AST 후보는 전부 `unreviewed`이며 기술적 경계·캐시·초기값도 섞였다. `decision-candidates.json.gz`의 수를 정책 전수 수로 내지 않는다.',
    '- 이름 없는 분기·루프·함수 반환, 새 인당 상수, 수동 촌장 입력 경로, 네 파일 바깥 정본·랩 인라인 세 사본·하네스 핀을 대조한다.',
    '- T1419의 식량 30날 46줄은 그 보고의 표를 인용한다. 이 조사에서 다시 세지 않는다.',
    f'- T718 원본 레시피 83줄 가운데 플레이어 직접 진입 {manual_count}줄을 읽었다. 남은 {pending_count}줄의 비용 C·쓰임 V를 판정하기 전에는 전체 완료 수를 쓰지 않는다. 수동 제작과 직업 간접 가치 비교를 분리한다.',
    '- 사용처 해제 정의·초기 출처·현재 손잡이 경로를 확정한 후에 `T1450_LIFT`를 구현한다. 이미 끔·물리·S3 무기는 해제에서 제외한다.',
    '- 서버 전용 문을 랩이 부르지 않았다는 이유로 가) 죽은 수로 판정하지 않는다. 실제 문을 지난 증거 없이는 미검증이다.',
    '- 실제 라이브 환경변수는 이 조사에서 읽지 않았다. 기본값이나 배포 문서를 라이브 실측으로 쓰지 않는다.', '',
    '이름 첫 선언도 Git에서 추적했다(`name-origin-candidates.json`). 0.72는 `120158ca3`(UTC 2026-07-10)의 시드19 교역 생존 하한이라는 주석을 찾았지만, 현행 밭·몸·달력에서의 생존 하한으로 재검증한 것은 아니다. 돌 0.2는 T180의 2026-09-12 이름 붙이기보다 먼저 존재했다는 소스 설명이 있어, 이름 첫 추가를 숫자 최초 도입으로 보고하지 않는다. 비축 지도 개별 품목도 지도 이름의 최초 선언과 구분한다.', '',
    '경제층 직접 문과 ⓪~⑤의 부분 대조 메모는 `계측/T1450_2026-11-28/economic-reading-notes.md`다. 배합 score의 순위와 손해 생산 차단을 구분한다.', '',
    '재현 자료: `계측/T1450_2026-11-28/README.md`. 모든 초안은 조사 시점 소스에만 대응하며 착수 때 main 변화를 다시 대조한다.', '']
(ROOT/'설계/조사_손으로적은목표_T1450.md').write_text('\n'.join(lines))
print(json.dumps(dict(status='partial-review-only',declarations=len(ROWS),useSites=len(GATES),worldsLaunched=0,productFilesChanged=0)))
