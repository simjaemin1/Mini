# 5일 CPU 샘플링 — 종료·추가 판 중단

정본 Node22.23.4·게임 입력 그대로의1020:5 단독진단1회다. 전체 wall54.417882318초, 게임 프로세스0/공식 비교1(pop만), 런타임 오류0. profiler 출력 성공(48,553샘플),6제품SHA같음·소유 자식 정리뒤0이다. 원문 `profile5/zone.cpuprofile`, 분석 `profile5-analysis.json`.

공식 sideCondense/sideCompare/coverage로 기존 새60일 판의 첫5일과 offline 비교하면 경제5/5·**모든곁칸5/5가엄격히같다**. 원canonical과는 알려진pop만다르며 다른칸은같다. CPU sampling이 이번5일에서 관측한 게임 결과를 바꾸지는 않았다.

| 시간가중 샘플 | 비중 / 시간 |
|---|---|
| `_distMatrixGen` self |15.09% /8.162s|
| `_isPointInRiver` self |11.08% /5.994s|
| `isWaterCellLocal` self |10.43% /5.642s|
| `_t598EdgeOk` self |8.45% /4.571s|
| GC self |5.13% /2.773s|
| `_warSnapAtomicSave` inclusive |6.32% /3.419s|
| `serializeEcon` inclusive |1.04% /0.563s|
| `war-snapshot-host.pack` inclusive |0.27% /0.148s|

프로필은 **부팅 포함**이며 module load 계열 inclusive가31.3s/약58%다. 옛 같은5일 대조 프로필이 없어60일의+53초를 특정 변경·GC·IO 탓으로 확정할 수 없다. GC64 실험은 실행0이며 추가 튜닝/시뮬레이션을 멈췄다.

계측 wrapper 첫 준비는 `60` 무제한 문자열 치환이T1608 경로를 잘못 바꿔rc127이었다. supervisor/게임/프로파일은 전혀 시작되지 않았으므로 실행팔로 세지 않는다. 경계 치환·출력dir/supervisor 존재 단언으로 고친 실제 게임 진단은 위1회뿐이다(`profile5-launcher-correction.json`).
