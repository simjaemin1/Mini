# pop 소비자 전수

`rg -n -a '\.pop\b' server sim public/client --glob '*.js'` 145줄. `-a`로 NUL이 있는 sim/economy-sim-v2.js도 끝까지 읽었다. 원문은 pop-consumers-raw.txt, 제품 scalar 분리는 pop-product-scalar-reads.txt. 아래에는 배열 `.pop()`과 진단합계의 이름 겹침을 제외한 의미별 모든 제품 경로를 묶었다. browser 경제 번들의 같은 복제도 원문에 포함했다.

|소비자/원천|현재 뜻과 결과|옛 전투 캐시 의존|
|---|---|---|
|`sim/war-core.js:1256` 공격/방어 pop writer|전투 직후 A.npcs.length/D.npcs.length. econ명부와 같은 원천. 읽는 전쟁 판단은 명부를 직접 사용|writer만 남아 있으며 새 sync/매틱/부팅이 이후 변경도 현재값으로 다시 셈|
|출생 `sim/economy-sim.js:6380,6465`|homePopulation에서 유도한 실제명부/집밖원정수로 계산하고 npcs.push|없음; pop 캐시 읽기0|
|이주/강제소개|폐지된 이주 켜기0. 실제 도보귀향은 war-core `_capComplete`가 양쪽 npcs에서 이동; 후보도착 `_t765Join`이 같은 사람 몸 연결|없음|
|직업 `syncVillageJobs`, body target `syncVillagePop`|econ.counts와실제명부, 몸상한으로 가시몸을 제한. 이번에 target과vil.pop이같은 `_t1608Recount` 반환 n 공유|sync 직전pop 한틱늦음해결; bodycap/maxDelta무변경|
|경제 시장 총인구 cache (`sim/economy-sim*.js`)|world 각 npcs.length를 합한 cache. 거래/직업 분모는그합계|전투pop캐시와별개|
|welcome + `sim_village_day`방송 (`server/villages.js:11967,14721,14980`)|최초와일별모두econ.npcs.length가원천, client network에그대로전달|없음|
|화면 `server/village-view.js:226`→`public/client/52-v-village-view.js:316`|실제명부길이→사는사람○명|없음|
|shop_info `villageQualityAt`→`public/client/50-i-panel.js:233`|**수정:** 과거econ.pop우선을없애고econ.npcs.length직접읽음|**활성1곳**; 전투뒤출생/사망누락표시가현재수로맞음|
|장비제작 `server/zone.js:11959+`|vq는품질키(clothQ/weapQ등)만가격/제작에사용하고pop은안읽음|이번UIpop수정의경제효과0|
|onboarding/newcomers와시장 UI|welcome의pop/명부에서만든DTO를읽음. 추천정렬/주민수/세금표시|없음|
|`server/zone.js:8066`|welcome clientPayload의pop>0인마을수(계측)|현재일별방송값|
|`server/zone.js:22858,23079` Canadia|central `/economy/canadia` 별도DTO. 현재 서버 state.villages가아님|이카드의전투캐시와무관|
|wildlife `server/wildlife.js:75`|econ명부길이를 s.pop에매번재계산|없음|
|`sim/economy-sim-v2.js:3617` `computeVillageStats` export, browser복제:25349|v.pop/population을받는순수DTOAPI. server/sim에서호출0, 운영경제는v1 `_computeVillageStats(v,_homeN)` 사용|잠재읽기; 실행경로0을보고하고제품수정0|
|DB행/직렬화/곁칸|DB population은econ.npcs.length, sideSnapshot pop은서버파생수. 이번하루경계수정으로같아짐|더이상스냅샷시점에한명늦지않음|
|body 진단(`lifeDebug`등)|npcPids.length를pop이라고부르는별도body 통계|서버실제인구와구별;상한1판에서1↔econ9는정상|

## 명부와 몸
카드의 인구 정본은 `econ.npcs` 명부다. `npcPids`는 그 명부 중 현재 가시 몸의 연결이며, 기준선 판은 기존 `VILLAGE_NPC_CAP=1`이라 인구와 같을 필요가 없다. `pop-hook`의 `roster`는 실제 `econ.npcs` 신원 배열의 길이를 뜻한다. 이것과 hook의 `econ`은 같은 배열을 읽으므로 독립 검증이라고 세지 않는다. 별도로 공식 t577 서버 경제 출력 `rows[day][1]`과 day+마을순서/name으로 조인한 3way검사를 최종표에 쓴다.

## 만진 길의 기존 경계
`syncVillagePop`의 Math.min bodycap, maxDelta와 stale-body filter는 기존것이다. 출생/직업/포로/도적의식·문턱은변경0. 새문턱0. `_t1608Recount`를동기시점에공유하므로pop뿐아니라기존 `_dryN` 재계산도앞당겨진다. 공식400날모든비pop칸의엄격비교로이관측시점변경의영향을판정한다.
