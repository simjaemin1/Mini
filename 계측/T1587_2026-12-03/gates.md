# T1587 게이트 (HEAD 5e2fcff6 · base origin/main 98379771)
기준선 같음 · 만진 하네스 10/10 초록 · 옛 코드 빨강 ○(✓ 0 · ✗ 7) · lint ○ 102/102 · ci-list ○ 16/16

| 게이트 | 결과 |
|---|---|
| 서버 기준선 | `=== 같음 1/1 · 경제 400/400 · 생활층 400/400 · 판 844초 ===` (인구 3345 · 앞 카드 764초 · 하네스와 동시에 돌려 느림) |
| 만진 하네스 10개 | 전부 RC=0 (body-fields 14 · coll-grid 20 · downed · harness-lint · hp-src 54 · lon-day · newcomers · shelter · t1093-shelter-roof · t1587-midday-resume) · 러너 619초 |
| 옛 코드 빨강 | 빨강 ○ (✓ 0 · ✗ 7) — 첫 ✗ `ⓐ 판이 죽었다 — TypeError: Onb.__probe.arrStat is not a function` (짐작: 옛 제품엔 arrStat 이 없어 ⓐ 에서 판이 죽고 7줄이 한꺼번에 빨강) |
| test-harness-lint | 102건 중 PASS 102 · FAIL 0 |
| test-ci-list | 16 통과 / 0 실패 |

메모: pm-old-code-red.sh 는 하네스 이름을 `scripts/` 없이(`test-t1587-midday-resume.js`) 줘야 한다 — `scripts/…` 로 주면 경로가 겹쳐 크래시 △.
