# T1756 ① 정적 가르기 — T1753 그림자 판(ⓡ 바탕 = T1745 바탕) 원자료 + T1748 늦음 1 원자료(날값 세 칸)
#   다시 셈한 K 세 줄(날값 · 관성 없음): 식량만 = min(자리, 생산 지금, 땔감 만충) · 땔감만 = min(자리, 생산 만충, 땔감 지금) · 둘 다 = min(자리, 생산 지금, 땔감 지금)
#   막았을 몫 = 그날 다시 셈한 K < 그날 앞 사람인 날의 출생
#   (가) 굶은 마을: 흐름 1 밑 뒤 출생(T1748 자) (나) 안 굶은 마을: 해 1(날 1 ~ 365) 출생 = 자람을 세우는 몫
import json, sys, collections as C
SH, LG = sys.argv[1], sys.argv[2]
J = json.load(open(SH)); c = {x: i for i, x in enumerate(J['cols'])}
Lg = json.load(open(LG)); lc = {x: i for i, x in enumerate(Lg['cols'])}
RAW = {(r[lc['d']], r[lc['vi']]): (r[lc['slotRaw']], r[lc['prodRaw']], r[lc['fuelRaw']]) for r in Lg['rows']}
g = lambda r, k: r[c[k]] if c[k] < len(r) else None
byV = C.defaultdict(list)
for r in J['rows']: byV[r[c['vi']]].append(r)
dead = C.Counter(x[1] for x in J.get('deaths', []))
def Ks(r):
    sl, pr, fu = RAW[(r[c['d']], r[c['vi']])]; pn, fn = g(r, 'prodNow'), g(r, 'fuelNow')
    return dict(food=min(sl, pn, fu), fuel=min(sl, pr, fn), both=min(sl, pn, fn))
A = {k: [0, 0] for k in ('food', 'fuel', 'both')}; B = {k: [0, 0] for k in ('food', 'fuel', 'both')}
perV = []
for vi, L in byV.items():
    L.sort(key=lambda r: r[c['d']])
    if dead[vi]:
        S = next((r[c['d']] for r in L if (r[c['starveN']] or 0) > 0), None)
        if S is None: continue
        W = [r for r in L if r[c['d']] <= S]
        pf = [((g(r, 'prodFE') or 0) + (g(r, 'impFE') or 0) - (g(r, 'expFE') or 0)) / max(1, r[c['N0']]) for r in W]
        m7 = [sum(pf[max(0, i - 6):i + 1]) / len(pf[max(0, i - 6):i + 1]) for i in range(len(pf))]
        i1 = next(i for i in range(len(W)) if all(x < 1 for x in m7[i:]))
        rows, T = W[i1:], A
    else:
        rows, T = [r for r in L if r[c['d']] <= 365], B
    row = {'vi': vi, 'name': J['vill'][vi], 'starved': bool(dead[vi]), 'born': sum(r[c['born']] for r in rows)}
    for k in T:
        bk = sum(r[c['born']] for r in rows if Ks(r)[k] < r[c['N0']])
        T[k][0] += bk
        row[k] = bk
    perV.append(row)
tot = lambda T: sum(p['born'] for p in perV if p['starved'] == (T is A))
res = {k: dict(starved=(A[k][0], tot(A)), alive=(B[k][0], tot(B))) for k in A}
json.dump(dict(res=res, perV=perV), open(SH.replace('.obs.json', '.split.json'), 'w'), ensure_ascii=False)
for k, n in (('food', '식량 칸만 지금'), ('fuel', '땔감 칸만 지금'), ('both', '둘 다 지금')):
    a, b = res[k]['starved'], res[k]['alive']
    print(f"| {n} | {a[0]} / {a[1]} ({100 * a[0] / max(1, a[1]):.1f} %) | {b[0]} / {b[1]} ({100 * b[0] / max(1, b[1]):.1f} %) |")
