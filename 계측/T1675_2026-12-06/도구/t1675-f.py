# T1675 할 일 3 ① — 첫 해 바닥 1인 순 흐름 셋: 날 비율의 평균(새 식 꼴) ↔ Σ 흐름 ÷ Σ 사람-날(㉮) ↔ 가운데 (기준 판 · 철 모양은 안 걷음 · 하루치 단위)
#   python3 -I t1675-f.py <기준 확장 probe.json> <표 파일>   — 흐름 = 그날 곳간 늘음 − 밭 거둠 + 먹은 것 + 썩음(장부 칸 L) · 사람 = 그날 연 사람 N0
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from t1675_lib import *
P, OUT = sys.argv[1:3]
rec, V = load(P)
o = ['# T1675 할 일 3 ① — 첫 해(날 0 ~ 364) 1인 순 흐름 바닥 셋(하루치 · 기준 판 T1619 켬 · 철 모양 안 걷음)\n',
     '흐름 = 곳간 늘음 − 밭 거둠 + 먹은 것 + 썩음(장부가 닫은 날 칸) · 1인 = ÷ 그날 사람 N0. **날 비율 평균** = 새 식(`_t1671Base` 첫 해) 꼴 · **Σ ÷ Σ** = ㉮ · 가운데. 사람 1 ~ 8 명 날 · 9 명 이상 날을 따로.\n',
     '| 범위 | 마을 | 날 | 날 비율 평균 | Σ 흐름 ÷ Σ 사람-날 | 가운데 | 평균 ÷ ΣΣ | 1~8명 날 수 · 평균 | 9명 이상 날 평균 |', '|---|---|---|---|---|---|---|---|---|']
allr = []; per = []
for nm, D in V.items():
    rs = []
    for d in sorted(D):
        if d >= 365: break
        L = D[d].get('L')
        if not L or not L['N0']: continue
        nf = L['dS'] - L['farm'] + L['eat'] + L['rot']; rs.append((nf / L['N0'], nf, L['N0']))
    if len(rs) < 30: continue
    m = mean([r[0] for r in rs]); ss = sum(r[1] for r in rs) / sum(r[2] for r in rs); md = med([r[0] for r in rs])
    sm = [r[0] for r in rs if r[2] <= 8]; bg = [r[0] for r in rs if r[2] > 8]
    per.append((nm, len(rs), m, ss, md, sm, bg)); allr += rs
for nm, n, m, ss, md, sm, bg in per:
    if nm in NAMES: o.append('| 고비 일곱 | %s | %d | %s | %s | %s | %s | %d · %s | %s |' % (nm, n, f(m), f(ss), f(md), f(m / ss) if ss else '–', len(sm), f(mean(sm)), f(mean(bg))))
o.append('| 전 마을(마을마다 값의 가운데) | %d 마을 | – | %s | %s | %s | %s | – | – |' % (len(per), f(med([p[2] for p in per])), f(med([p[3] for p in per])), f(med([p[4] for p in per])), f(med([p[2] / p[3] for p in per if p[3]]))))
o.append('| 전 마을(날 모두 모음) | – | %d | %s | %s | %s | – | %d · %s | %s |' % (len(allr), f(mean([r[0] for r in allr])), f(sum(r[1] for r in allr) / sum(r[2] for r in allr)), f(med([r[0] for r in allr])), sum(1 for r in allr if r[2] <= 8), f(mean([r[0] for r in allr if r[2] <= 8])), f(mean([r[0] for r in allr if r[2] > 8]))))
open(OUT, 'w').write('\n'.join(o) + '\n'); print('\n'.join(o))
