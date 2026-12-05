| 저장 포장 길의 쓰기 묶음 | 병합 전 줄 | 수정 후 함수 시작 줄 | 처리 |
| --- | --- | --- | --- |
| server/villages.js `_t732Lots` | 87 | 87 | 게임 지연 참조 필드 쓰기 없음(Node 로더 제외) |
| server/villages.js `_t732GranMod` | 90 | 90 | 게임 지연 참조 필드 쓰기 없음(Node 로더 제외) |
| server/villages.js `_t740Pack` | 1598 | 1592 | checkpoint context 명시 전달; 계측/skip scratch; 종료 종전 |
| server/villages.js `_t1340PackObj` | 1674 | 1669 | checkpoint context 명시 전달; 계측/skip scratch; 종료 종전 |
| server/villages.js `_t1340EconPack` | 1712 | 1710 | checkpoint context 명시 전달; 계측/skip scratch; 종료 종전 |
| server/villages.js `_t747Pack` | 1824, 1825, 1827 | 1818 | checkpoint context 명시 전달; 계측/skip scratch; 종료 종전 |
| server/villages.js `serializeEcon` | 1988, 1989 | 1952 | checkpoint context 명시 전달; 계측/skip scratch; 종료 종전 |
| server/villages.js `_t910PureTerrain` | 5409 | 5413 | 게임 지연 참조 필드 쓰기 없음(Node 로더 제외) |
| server/villages.js `_t1034Pack` | 6470, 6472 | 6459 | checkpoint context 명시 전달; 계측/skip scratch; 종료 종전 |
| server/villages.js `_t1372PackObj` | 6643 | 6647 | checkpoint context 명시 전달; 계측/skip scratch; 종료 종전 |
| server/villages.js `_t1372CarPack` | 6648, 6650, 6652, 6657, 6660 | 6654 | checkpoint context 명시 전달; 계측/skip scratch; 종료 종전 |
| server/villages.js `_t1382RtTake` | 6676, 6677, 6680 | 6683 | checkpoint context 명시 전달; 계측/skip scratch; 종료 종전 |
| server/villages.js `_t719Take` | 19018, 19020, 19023 | 19045 | runtime은 _t719Snapshot: serializer twin만 소비; 종료는 종전 소비/캐시 |
| server/villages.js `_t1025Pack` | 24793 | 24816 | checkpoint context 명시 전달; 계측/skip scratch; 종료 종전 |
| server/villages.js `_t1494JobsOut` | 25501 | 25529 | checkpoint context 명시 전달; 계측/skip scratch; 종료 종전 |
| server/villages.js `_warSnapAtomicSave` | 25596, 25604, 25605 | 25624 | runtime shut/context 쓰기 제거; 실제 종료 context 복원 보존 |
| server/villages.js `_t1167Pack` | 25617, 25622, 25627, 25639, 25641 | 25647 | runtime pref.clear/delete 금지 + 계측 scratch |
| server/villages.js `_t742MetaOut` | 25701 | 25731 | checkpoint context 명시 전달; 계측/skip scratch; 종료 종전 |
| server/villages.js `_t728Meta` | 25718 | 25743 | checkpoint context 명시 전달; 계측/skip scratch; 종료 종전 |
| server/bandits.js `_gl` | 564 | 564 | 게임 지연 참조 필드 쓰기 없음(Node 로더 제외) |
| server/war-snapshot-host.js `pack` | 84 | 40 | pending checkpoint 객체 얕은 사본에 bodies 변환 |
| server/granary-lots.js `bagDump` | 782 | 778 | 호출부에서 기존 look=true 사용; 외부 함수 원문 그대로 |
| server/lots.js `npcDump` | 555 | 546 | 호출부에서 기존 look=true 사용; 외부 함수 원문 그대로 |

총 23개 함수 묶음 · 원본 쓰기 줄 41개(한 줄에 여러 쓰기 포함). 원본은 main병합6b441f743.
