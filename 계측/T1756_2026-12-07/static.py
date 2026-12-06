# T1753 ① 정적 표 — 그림자 판(ⓡ 바탕 + T1753_K_NOW=shadow) 관측기 원자료 → 굶은 마을마다 날 1 ~ 굶기 시작
#   python3 static.py <obs.json> <이름>
#   흐름 1 밑 날 = T1748 daylines 자 그대로(1인 순 흐름 7날 평균이 1 밑으로 내려가 굶기 시작까지 안 오른 첫 날)
#   다시 셈한 K = min(자리 날값, 지금 사람 prodK 날값, 지금 나무꾼 fuelK 날값) — 관성(EMA) 없이 날값. 막았을 출생 = 흐름 1 밑 뒤 출생 가운데 그날 다시 셈한 K < 그날 앞 사람인 날의 출생
import json, sys, statistics as st, collections as C
J = json.load(open(sys.argv[1])); name = sys.argv[2]
c = {x: i for i, x in enumerate(J['cols'])}
# 날값 세 칸(slotRaw · prodRaw · fuelRaw)은 같은 세계의 T1748 늦음 1 판 원자료에서 붙인다(그림자 판 · 늦음 1 판 · T1745 바탕의 관측 줄은 모두 같음 — 보고)
if len(sys.argv) > 3:
    Lg = json.load(open(sys.argv[3])); lc = {x: i for i, x in enumerate(Lg['cols'])}
    RAW = {(r[lc['d']], r[lc['vi']]): (r[lc['slotRaw']], r[lc['prodRaw']], r[lc['fuelRaw']]) for r in Lg['rows']}
    for r in J['rows']:
        x = RAW.get((r[c['d']], r[c['vi']]))
        if x: r[c['slotRaw']], r[c['prodRaw']], r[c['fuelRaw']] = x
byV = C.defaultdict(list)
for r in J['rows']: byV[r[c['vi']]].append(r)
dead = C.Counter(x[1] for x in J.get('deaths', []))
g = lambda r, k: r[c[k]] if c[k] < len(r) else None
f1 = lambda x: '—' if x is None else f'{x:.1f}'
top, body, S_all = [], [], []
tb = tbk = tbAll = tbkAll = 0
for vi in sorted(dead):
    L = sorted(byV[vi], key=lambda r: r[c['d']])
    S = next((r[c['d']] for r in L if (r[c['starveN']] or 0) > 0), None)
    if S is None: continue
    W = [r for r in L if r[c['d']] <= S]
    pf = [((g(r, 'prodFE') or 0) + (g(r, 'impFE') or 0) - (g(r, 'expFE') or 0)) / max(1, r[c['N0']]) for r in W]
    m7 = [sum(pf[max(0, i - 6):i + 1]) / len(pf[max(0, i - 6):i + 1]) for i in range(len(pf))]
    i1 = next(i for i in range(len(W)) if all(x < 1 for x in m7[i:]))
    Kn = [min(x for x in (g(r, 'slotRaw'), g(r, 'prodNow'), g(r, 'fuelNow')) if x is not None) for r in W]
    b1 = sum(r[c['born']] for r in W[i1:]); bk = sum(r[c['born']] for r, k in zip(W[i1:], Kn[i1:]) if k < r[c['N0']])
    ba = sum(r[c['born']] for r in W); bka = sum(r[c['born']] for r, k in zip(W, Kn) if k < r[c['N0']])
    daysBelow = sum(1 for r, k in zip(W[i1:], Kn[i1:]) if k < r[c['N0']])
    tb += b1; tbk += bk; tbAll += ba; tbkAll += bka
    fl = [((g(r, 'prodFE') or 0) + (g(r, 'impFE') or 0) - (g(r, 'expFE') or 0)) for r in W[i1:]]
    m = lambda a: st.median(a) if a else None
    S_all.append(dict(vi=vi, name=J['vill'][vi], S=S, d1=W[i1][c['d']], b1=b1, bk=bk, ba=ba, bka=bka, below=daysBelow, n=len(W) - i1,
        N=m([r[c['N0']] for r in W[i1:]]), K=m([r[c['K']] for r in W[i1:]]), flow=m(fl), prodRaw=m([g(r, 'prodRaw') for r in W[i1:]]), prodNow=m([g(r, 'prodNow') for r in W[i1:]]), fuelNow=m([g(r, 'fuelNow') for r in W[i1:]]), slot=m([g(r, 'slotRaw') for r in W[i1:]]),
        empty=m([(g(r, 'capF') or 0) - (g(r, 'cntF') or 0) for r in W[i1:]]), perW=m([(g(r, 'prodFE') or 0) / max(1e-9, g(r, 'cntF') or 0) for r in W[i1:] if (g(r, 'cntF') or 0) > 0])))
    body.append(f"\n### {J['vill'][vi]} — 굶기 시작 {S} · 흐름 1 밑 {W[i1][c['d']]}\n")
    body.append('| 날 | 사람 | 출생(10날) | 쓴 K | 실제 흐름이 먹이는 사람 | 생산 K 만충 날값 · 지금 사람 | 땔감 K 날값 · 지금 나무꾼 | 자리 K | 빈 식량 자리 | 식량 일꾼 한 사람 거둠 |')
    body.append('|---|---|---|---|---|---|---|---|---|---|')
    for i in range(0, len(W), 10):
        r = W[i]; bb = sum(x[c['born']] for x in W[i:i + 10])
        body.append(f"| {r[c['d']]} | {r[c['N0']]} | {bb} | {f1(r[c['K']])} | {pf[i] * r[c['N0']]:.1f} | {f1(g(r, 'prodRaw'))} · {f1(g(r, 'prodNow'))} | {f1(g(r, 'fuelRaw'))} · {f1(g(r, 'fuelNow'))} | {f1(g(r, 'slotRaw'))} | {f1((g(r, 'capF') or 0) - (g(r, 'cntF') or 0))} | {f1((g(r, 'prodFE') or 0) / max(1e-9, g(r, 'cntF') or 1e-9))} |")
top.append(f'# {name} — 굶은 마을 {len(S_all)}곳\n')
top.append('| 마을 | 굶기 시작 | 흐름 1 밑 | 흐름 1 밑 뒤 출생 | 그 가운데 다시 셈한 K < 사람인 날의 출생(막았을 몫) | 다시 셈한 K < 사람인 날 / 날 | 날 1 ~ 굶기 시작 출생 · 막았을 몫 | 사람 · 쓴 K · 실제 흐름 사람 · 생산 K 만충 · 지금 · 땔감 K 지금 · 자리 K(흐름 1 밑 뒤 가운데) | 빈 식량 자리 · 식량 일꾼 한 사람 거둠 |')
top.append('|---|---|---|---|---|---|---|---|---|')
for s in S_all:
    top.append(f"| {s['name']} | {s['S']} | {s['d1']} | {s['b1']} | {s['bk']} ({100 * s['bk'] / max(1, s['b1']):.0f} %) | {s['below']} / {s['n']} | {s['ba']} · {s['bka']} ({100 * s['bka'] / max(1, s['ba']):.0f} %) | {f1(s['N'])} · {f1(s['K'])} · {f1(s['flow'])} · {f1(s['prodRaw'])} · {f1(s['prodNow'])} · {f1(s['fuelNow'])} · {f1(s['slot'])} | {f1(s['empty'])} · {f1(s['perW'])} |")
top.append(f"\n합: 흐름 1 밑 뒤 출생 {tb} · 막았을 몫 {tbk} ({100 * tbk / max(1, tb):.1f} %) · 날 1 ~ 굶기 시작 출생 {tbAll} · 막았을 몫 {tbkAll} ({100 * tbkAll / max(1, tbAll):.1f} %)")
json.dump(dict(S=S_all, tb=tb, tbk=tbk, tbAll=tbAll, tbkAll=tbkAll), open(sys.argv[1].replace('.obs.json', '.static.json'), 'w'), ensure_ascii=False)
print('\n'.join(top + body))
