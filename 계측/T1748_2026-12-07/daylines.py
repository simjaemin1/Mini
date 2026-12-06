# T1748 ② 굶은 마을의 날 줄 — 관측기 원자료(K 날값 칸 단 판) → 마을마다 굶기 시작 120날 앞부터 날 줄 + 한 줄 요약
#   python3 daylines.py <obs.json> <이름> > 날줄.md
#   흐름 1 밑 날 = 1인 순 흐름(거둠 + 들여옴 − 내보낸 먹을 것) ÷ 그날 앞 사람의 7날 평균이 1 밑으로 내려가 굶기 시작까지 다시 안 올라온 첫 날
#   출생 멎은 날 = 그 뒤 7날 출생 합이 0 이 된 첫 날 · 굶기 시작 = 굶는 사람(`foodDebtOf().starving`) > 0 인 첫 날
#   K 늦음(날) = 쓴 K 가 그날 날값 K(min(날값 셋))를 따라잡지 못한 몫 — 쓴 K > 날값 K 인 날 수(창 안)
import json, sys, statistics as st, collections as C
WIN = 400   # 날 1 부터(굶기 시작이 날 365 안이라 창 = 판 처음부터) · 날 줄은 끝 120날만 찍는다
J = json.load(open(sys.argv[1])); name = sys.argv[2]
c = {x: i for i, x in enumerate(J['cols'])}
byV = C.defaultdict(list)
for r in J['rows']: byV[r[c['vi']]].append(r)
dead = C.Counter(x[1] for x in J.get('deaths', []))
g = lambda r, k: r[c[k]] if c[k] < len(r) else None
out = [f'# {name} — 굶어 죽은 마을 {len(dead)}곳 · 날 줄(굶기 시작 120날 앞부터)\n']
summ = []
for vi in sorted(dead):
    L = sorted(byV[vi], key=lambda r: r[c['d']])
    S = next((r[c['d']] for r in L if (r[c['starveN']] or 0) > 0), None)
    if S is None: continue
    W = [r for r in L if max(1, S - WIN) <= r[c["d"]] <= S]
    pf = [((g(r, 'prodFE') or 0) + (g(r, 'impFE') or 0) - (g(r, 'expFE') or 0)) / max(1, r[c['N0']]) for r in W]
    m7 = [sum(pf[max(0, i - 6):i + 1]) / len(pf[max(0, i - 6):i + 1]) for i in range(len(pf))]
    i1 = None
    for i in range(len(W)):
        if all(x < 1 for x in m7[i:]): i1 = i; break
    d1 = W[i1][c['d']] if i1 is not None else None
    b = [r[c['born']] for r in W]
    i2 = next((i for i in range(len(W)) if (i1 is None or i >= i1) and sum(b[i:i + 7]) == 0), None)
    d2 = W[i2][c['d']] if i2 is not None else None
    Kraw = [min(x for x in (g(r, 'slotRaw'), g(r, 'prodRaw'), g(r, 'fuelRaw')) if x is not None) if g(r, 'prodRaw') is not None else None for r in W]
    over = sum(1 for r, kr in zip(W[i1:] if i1 is not None else W, Kraw[i1:] if i1 is not None else Kraw) if kr is not None and r[c['K']] > kr)
    bornAfter1 = sum(b[i1:]) if i1 is not None else None
    summ.append(dict(vi=vi, name=J['vill'][vi], S=S, d1=d1, d2=d2, n12=(d2 - d1) if d1 and d2 else None, n2S=(S - d2) if d2 else None, n1S=(S - d1) if d1 else None, born1=bornAfter1, over=over, dead=dead[vi], N=W[-1][c['N0']]))
    out.append(f"\n## {J['vill'][vi]} (마을 {vi}) — 굶기 시작 날 {S} · 굶어 죽음 {dead[vi]}\n")
    out.append('| 날 | 사람 | 출생 | 쓴 K | 자리 쓴 · 날값 | 생산 쓴 · 날값 | 땔감 쓴 · 날값 | 1인 순 흐름 · 7날 | 곳간 날치 | 굶는 사람 |')
    out.append('|---|---|---|---|---|---|---|---|---|---|')
    for i, r in enumerate(W):
        if (S - r[c['d']] > 120 or i % 5) and r[c['d']] not in (d1, d2, S): continue
        f = lambda x: '—' if x is None else f'{x:.1f}'
        out.append(f"| {r[c['d']]}{' ◀흐름' if r[c['d']] == d1 else ''}{' ◀멎음' if r[c['d']] == d2 else ''} | {r[c['N0']]} | {r[c['born']]} | {f(r[c['K']])} | {f(r[c['slot']])} · {f(g(r, 'slotRaw'))} | {f(r[c['prod']])} · {f(g(r, 'prodRaw'))} | {f(r[c['fuel']])} · {f(g(r, 'fuelRaw'))} | {pf[i]:.2f} · {m7[i]:.2f} | {(r[c['FE']] or 0) / max(1, r[c['N0']]):.1f} | {r[c['starveN']]} |")
H = '| 마을 | 굶기 시작 | 흐름 1 밑 날 | 출생 멎은 날 | 흐름 → 멎음 | 멎음 → 굶기 | 흐름 → 굶기 | 흐름 1 밑 뒤 출생 | 흐름 1 밑 뒤 쓴 K > 날값 K 날 | 굶기 시작 날 사람 | 굶어 죽음 |'
top = [f'# {name} 요약', '', H, '|' + '---|' * 11]
for s in summ: top.append(f"| {s['name']} | {s['S']} | {s['d1']} | {s['d2']} | {s['n12']} | {s['n2S']} | {s['n1S']} | {s['born1']} | {s['over']} | {s['N']} | {s['dead']} |")
def med(k): a = [s[k] for s in summ if s[k] is not None]; return st.median(a) if a else None
top.append(f"\n가운데: 흐름 → 멎음 {med('n12')} · 멎음 → 굶기 {med('n2S')} · 흐름 → 굶기 {med('n1S')} · 흐름 1 밑 뒤 출생 {med('born1')} · (흐름 1 밑 날을 못 찾은 마을 {sum(1 for s in summ if s['d1'] is None)} · 출생이 안 멎은 마을 {sum(1 for s in summ if s['d2'] is None)})")
json.dump(summ, open(sys.argv[1].replace('.obs.json', '.daylines.json'), 'w'), ensure_ascii=False)
print('\n'.join(top + [''] + out))
