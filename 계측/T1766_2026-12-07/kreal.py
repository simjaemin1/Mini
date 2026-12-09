# T1765 ③ 실제 거둠 자의 그림자 K(표 기계에서 셈 · 세계 무변 · 그림자 판의 같은 칸에서)
#   python3 kreal.py <이름>=<obs.json> … > K실.md
#   K_실(창) = 들여옴 EMA + a × W(n) ≥ n 인 가장 큰 n ≥ N · 없으면 n = N 의 값(들여옴 EMA + a × 지금 식량 일꾼)
#     a = 지나온 창(365날 ↔ 날 1 부터 전부)의 그 마을 식량 일꾼 한 명당 실제 거둠(Σ prodFE ÷ Σ cntF · 오늘 빼고 어제까지 — 첫날은 오늘 값)
#     W(n) = 지금 식량 일꾼 + min(n − N, 빈 식량 자리 capF − cntF)(T1763 · T1652 나 와 같은 메움) · 들여옴 EMA = 0.99 EMA(그날 들여옴 impFE) — sim `_importEMA` 와 같은 줄
#   다시 셈한 K = min(쓴 자리 K, K_실, 쓴 땔감 K) · 막았을 출생 · 굶은 마을 · 흐름 1 밑 = T1763 shadow.py 와 같은 자
#   어긋난 마을-날: ㉠ 그 마을이 판 끝까지 아무도 안 굶었는데(굶는 사람 0 마을) 사람 > K_실 ㉡ 그날 굶는 사람 > 0 인데 사람 < K_실
import json, sys, statistics as st, collections as C
def kreal(imp, a, cnt, free, N):
    f0 = imp + a * cnt
    if f0 < N or free <= 0: return f0
    fF = imp + a * (cnt + free)
    if fF >= N + free: return fF
    return (imp + a * (cnt - N)) / (1 - a) if a < 1 else fF
if __name__ == '__main__':
    H = '| 판 | 창 | K_실 ÷ K_marg 가운데 | K_실 ÷ 사람 가운데 | 굶은 마을 흐름 1 밑 뒤 출생 · 막았을 % (marg) | 안 굶은 마을 해 1 출생 · 막았을 % (marg) | 어긋남 ㉠ 안 굶는 마을인데 사람 > K_실(마을-날) | ㉡ 굶는데 사람 < K_실 |'
    out = [H, '|' + '---|' * 8]
    for arg in sys.argv[1:]:
        name, f = arg.split('=', 1); J = json.load(open(f)); c = {x: i for i, x in enumerate(J['cols'])}
        g = lambda r, k: (r[c[k]] if k in c and c[k] < len(r) and r[c[k]] is not None else None)
        dead = {x[1] for x in J.get('deaths', [])}
        byV = C.defaultdict(list)
        for r in J['rows']: byV[r[c['vi']]].append(r)
        for WN, WD in (('365날', 365), ('전부', 10 ** 9)):
            sb = sbk = sbm = nb = nbk = nbm = m1 = m2 = 0; rat = []; ratN = []
            for vi, L in byV.items():
                L.sort(key=lambda r: r[c['d']]); ema = 0.0; hist = []
                starvedV = any((g(r, 'starveN') or 0) > 0 for r in L)
                K = {}
                for r in L:
                    ema = 0.99 * ema + 0.01 * (g(r, 'impFE') or 0)
                    N = r[c['N0']]; cnt = g(r, 'cntF') or 0; cap = g(r, 'capF') or 0
                    win = [h for h in hist if h[0] > r[c['d']] - WD]
                    sw = sum(h[2] for h in win)
                    a = (sum(h[1] for h in win) / sw) if sw > 0 else ((g(r, 'prodFE') or 0) / cnt if cnt > 0 else 0)
                    hist.append((r[c['d']], g(r, 'prodFE') or 0, cnt))
                    if N <= 0: continue
                    kr = kreal(ema, a, cnt, max(0, cap - cnt), N); K[r[c['d']]] = kr
                    if g(r, 'prodMarg'): rat.append(kr / g(r, 'prodMarg'))
                    ratN.append(kr / N)
                    sv = (g(r, 'starveN') or 0) > 0
                    if not starvedV and N > kr: m1 += 1
                    if sv and N < kr: m2 += 1
                Kr = lambda r, k: min(x for x in (r[c['slot']], k, r[c['fuel']]) if x is not None)
                if vi in dead:
                    S = next((r[c['d']] for r in L if (g(r, 'starveN') or 0) > 0), None)
                    if S is None: continue
                    W = [r for r in L if r[c['d']] <= S]
                    pf = [((g(r, 'prodFE') or 0) + (g(r, 'impFE') or 0) - (g(r, 'expFE') or 0)) / max(1, r[c['N0']]) for r in W]
                    m7 = [sum(pf[max(0, i - 6):i + 1]) / len(pf[max(0, i - 6):i + 1]) for i in range(len(pf))]
                    i1 = next((i for i in range(len(W)) if all(x < 1 for x in m7[i:])), len(W))
                    for r in W[i1:]:
                        b = r[c['born']] or 0
                        if r[c['N0']] <= 0: continue
                        sb += b; sbk += b * (Kr(r, K[r[c['d']]]) < r[c['N0']])
                        if g(r, 'prodMarg') is not None: sbm += b * (Kr(r, g(r, 'prodMarg')) < r[c['N0']])
                else:
                    for r in L:
                        if r[c['d']] > 365 or r[c['N0']] <= 0: continue
                        b = r[c['born']] or 0; nb += b; nbk += b * (Kr(r, K[r[c['d']]]) < r[c['N0']])
                        if g(r, 'prodMarg') is not None: nbm += b * (Kr(r, g(r, 'prodMarg')) < r[c['N0']])
            pc = lambda x, y: f'{100 * x / y:.1f}' if y else '—'
            md = lambda a: f'{st.median(a):.2f}' if a else '—'
            out.append(f"| {name} | {WN} | {md(rat)} | {md(ratN)} | {sb:,} · {pc(sbk, sb)} ({pc(sbm, sb)}) | {nb:,} · {pc(nbk, nb)} ({pc(nbm, nb)}) | {m1:,} | {m2:,} |")
    print('\n'.join(out))
