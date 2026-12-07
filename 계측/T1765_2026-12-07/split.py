# T1765 ①② 가르기 표 — 그림자 판(T1765_PARTS) 원자료 → 마을 종류 × 30날 덩이 × 해: 식량 일꾼 한 명당 ⓐ 식량 칸 자 · ⓑ 실제 거둠(원천별) · ⓒ 한 사람 먹은 양
#   python3 split.py <이름>=<obs.json> … > 가르기.md
#   ⓐ = 그날 `_capOf(지금 배정)` 의 항 합(밭 + 물고기(지속 상한 뒤) + 사냥 + 채집(상한 뒤) × 먹을 몫) ÷ 식량 일꾼(농 · 어 · 렵 + 채집 ½ — 관측 칸 cntF)
#   ⓑ = 그날 하루 생산 버퍼의 먹을 것 환산(`totalFoodProductionEquivalent` 품목마다) ÷ 같은 일꾼 · 원천: 곡식(food) · 곡식 부산물(밀 · 쌀 · 보리) · 물고기(fish) · 해산 부산물(연어 · 새우 · 게 · 굴 · 김) · 고기(meat) · 채집(과실 · 채소 · 버섯 · 밤 · 호두 · 포도 · 오디) · 도토리 · 가공(조리 · 훈제 · 건어 — 버퍼는 순증분)
#   ⓒ = 그날 먹은 양(`_foodEaten` 합) ÷ 사람 · 덩이 값은 합 ÷ 합(일꾼-날 · 사람-날 가중)
import json, sys, collections as C
KIND = lambda n: next((k for k in ('농촌', '어촌', '임업', '광산') if n.startswith(k)), '그 밖')
SRC = ['aGrain', 'aGrainBy', 'aFish', 'aSea', 'aMeat', 'aForage', 'aAcorn', 'aOther']; SN = ['곡식', '곡식 부산물', '물고기', '해산 부산물', '고기', '채집', '도토리', '가공']
SEA = lambda d: ['봄', '여름', '가을', '겨울'][min(3, (d % 365) // 91.25.__floor__()) if False else min(3, int((d % 365) / 91.25))]
out = []
for a in sys.argv[1:]:
    name, f = a.split('=', 1); J = json.load(open(f)); c = {x: i for i, x in enumerate(J['cols'])}
    g = lambda r, k: (r[c[k]] if c[k] < len(r) and r[c[k]] is not None else 0)
    A = C.defaultdict(lambda: C.Counter())   # (kind, key) → sums
    for r in J['rows']:
        N = r[c['N0']]; w = g(r, 'cntF')
        if N <= 0 or w <= 0 or r[c[ 'pShare']] is None if c['pShare'] < len(r) else True: continue
        cell = g(r, 'pFarm') + g(r, 'pFish') + g(r, 'pHunt') + g(r, 'pFor') * g(r, 'pShare')
        kd = KIND(J['vill'][r[c['vi']]]); d = r[c['d']]
        for key in [(kd, 'y%d' % (1 + (d - 1) // 365)), (kd, 'b%03d' % ((d - 1) // 30)), (kd, 's' + SEA(d)), ('전체', 'y%d' % (1 + (d - 1) // 365)), ('전체', 'all'), (kd, 'all')]:
            S = A[key]; S['w'] += w; S['N'] += N; S['cell'] += cell; S['act'] += g(r, 'prodFE'); S['eat'] += g(r, 'eaten')
            S['cFarm'] += g(r, 'pFarm'); S['cFish'] += g(r, 'pFish'); S['cHunt'] += g(r, 'pHunt'); S['cFor'] += g(r, 'pFor') * g(r, 'pShare')
            S['fishBound'] += g(r, 'pFishRaw') > g(r, 'pFish') + 1e-9; S['forBound'] += g(r, 'pForRaw') > g(r, 'pFor') + 1e-9; S['n'] += 1
            for k in SRC: S[k] += g(r, k)
    pr = lambda x, y, n=2: f'{x / y:.{n}f}' if y else '—'
    out += [f'\n## {name}\n', '### 해 · 철 평균(일꾼-날 가중) — ⓐ 식량 칸 · ⓑ 실제 거둠 · ⓑ ÷ ⓐ · ⓒ 먹은 양 / 사람', '',
            '| 종류 | 줄 | ⓐ 칸 / 일꾼 | ⓑ 거둠 / 일꾼 | ⓑ ÷ ⓐ | ⓒ 먹음 / 사람 | ⓑ 원천 몫 %(' + ' · '.join(SN) + ') | 지속 상한이 묶은 마을-날 % 물고기 · 채집 |', '|---|---|---|---|---|---|---|---|']
    for kd in ('전체', '농촌', '어촌', '임업', '광산'):
        keys = sorted(k for (x, k) in A if x == kd and (k.startswith('y') or k.startswith('s') or k == 'all'))
        for k in keys:
            S = A[(kd, k)]
            out.append(f"| {kd} | {k.replace('y', '해 ').replace('s', '') if k != 'all' else '판 전체'} | {pr(S['cell'], S['w'])} | {pr(S['act'], S['w'])} | {pr(S['act'], S['cell'])} | {pr(S['eat'], S['N'])} | {' · '.join(pr(100 * S[x], S['act'], 1) for x in SRC)} | {pr(100 * S['fishBound'], S['n'], 1)} · {pr(100 * S['forBound'], S['n'], 1)} |")
    out += ['', '### 어긋남(ⓑ − ⓐ)의 주인 — 판 전체 · 사람-몫 합(일꾼 하나당)', '', '| 종류 | ⓑ − ⓐ | 작게 셈: 곡식 − 밭 칸 · 물고기 − 물고기 칸 · 고기 − 사냥 칸 · 채집 − 채집 칸 | 아예 안 셈: 곡식 부산물 · 해산 부산물 · 도토리 · 가공 | 작게 셈 몫 % · 안 셈 몫 % |', '|---|---|---|---|---|']
    for kd in ('전체', '농촌', '어촌', '임업', '광산'):
        S = A[(kd, 'all')]; w = S['w']
        if not w: continue
        sm = [S['aGrain'] - S['cFarm'], S['aFish'] - S['cFish'], S['aMeat'] - S['cHunt'], S['aForage'] - S['cFor']]; ns = [S['aGrainBy'], S['aSea'], S['aAcorn'], S['aOther']]
        gap = S['act'] - S['cell']
        out.append(f"| {kd} | {gap / w:.2f} | {' · '.join(f'{x / w:.2f}' for x in sm)} | {' · '.join(f'{x / w:.2f}' for x in ns)} | {pr(100 * sum(sm), gap, 1)} · {pr(100 * sum(ns), gap, 1)} |")
    out += ['', '### 30날 덩이(전체 · 판 앞 13 덩이 + 끝) — ⓐ · ⓑ · ⓑ ÷ ⓐ', '', '| 덩이(날) | ⓐ | ⓑ | ⓑ ÷ ⓐ | ⓒ |', '|---|---|---|---|---|']
    bl = sorted(k for (x, k) in A if x == '전체' and k.startswith('b'))
    AB = C.defaultdict(C.Counter)
    for (kd, k), S in A.items():
        if k.startswith('b'):
            for x in ('w', 'cell', 'act', 'eat', 'N'): AB[k][x] += S[x]
    for k in sorted(AB):
        S = AB[k]; b = int(k[1:]); out.append(f"| {b * 30 + 1}–{b * 30 + 30} | {pr(S['cell'], S['w'])} | {pr(S['act'], S['w'])} | {pr(S['act'], S['cell'])} | {pr(S['eat'], S['N'])} |")
print('\n'.join(out))
