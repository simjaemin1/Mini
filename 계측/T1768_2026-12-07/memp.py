# T1768 ③ 갈음 — 실제 줄을 부르지 않고, 판 원자료에서 "일꾼이 는 앞뒤 30날"의 한 명당 실제 거둠과 어림 한계 m_emp
#   python3 memp.py <이름>=<obs.json> …
#   m_emp(마을 · 잇단 30날 덩이 둘) = (뒤 덩이 평균 실제 거둠 − 앞 덩이) ÷ (뒤 덩이 평균 식량 일꾼 − 앞 덩이) · |Δ일꾼| ≥ 2 인 쌍만
#   a = 앞 덩이 끝까지 지나온 365날 Σ거둠 ÷ Σ일꾼(T1766 real 과 같은 자) · 칸 몫 = 앞 덩이 d1 평균(T1763 식량 칸의 한 사람 더 몫) · 먹는 양 1.0
#   ⚠ 철 · 곳간 · 도구가 같이 움직인다(어림 · 회귀 아님) — 같은 철 안 쌍만 따로 셈
import json, sys, statistics as st, collections as C
def q(L, p):
    L = sorted(L); return L[min(len(L) - 1, int(p * len(L)))] if L else None
def kind(n): return next((k for k in ('농촌', '어촌', '광산', '임업') if str(n).startswith(k)), '그밖')
def season(d): return ('봄', '여름', '가을', '겨울')[int((d % 360) // 90)]
def cellm(r):
    # 식량 칸(`_capOf` 정본 항)이 빈 식량 자리에 한 사람 더를 T1763 처럼 나눠 넣을 때의 몫(일꾼 한 명당 · 채집꾼 ½ 무게 아님 — 사람 하나)
    m = {}
    m['farmer'] = g(r, 'pFarm') / g(r, 'cfF') if (g(r, 'cfF') or 0) > 0 else None
    m['hunter'] = g(r, 'pHunt') / g(r, 'cfH') if (g(r, 'cfH') or 0) > 0 else None
    fr, fc = g(r, 'pFishRaw') or 0, g(r, 'pFish') or 0
    m['fisher'] = (0 if fr > fc + 1e-9 else fr / g(r, 'cfFi')) if (g(r, 'cfFi') or 0) > 0 else None
    orw, oc, sh = g(r, 'pForRaw') or 0, g(r, 'pFor') or 0, g(r, 'pShare') or 0
    nf = int((g(r, 'cfFo') or 0) * 0.5)
    m['forager'] = (0 if orw > oc + 1e-9 else 0.5 * orw / nf * sh) if nf > 0 else None
    fr_ = {'farmer': g(r, 'capFarm') - g(r, 'jFarm'), 'fisher': g(r, 'capFish') - g(r, 'jFish'), 'hunter': g(r, 'capHunt') - g(r, 'jHunt'), 'forager': g(r, 'capForage') - g(r, 'jForage')}
    W = sum(max(0, fr_[j]) for j in m if m[j] is not None)
    if W <= 0: return None
    return sum(max(0, fr_[j]) * m[j] for j in m if m[j] is not None) / W
out = []
for arg in sys.argv[1:]:
    name, f = arg.split('=', 1); J = json.load(open(f)); c = {x: i for i, x in enumerate(J['cols'])}
    vn = J['vill']; vname = (lambda i: vn[i]['name'] if isinstance(vn[i], dict) and 'name' in vn[i] else vn[i]) if isinstance(vn, list) else (lambda i: vn[str(i)])
    globals()["g"] = lambda r, k: (r[c[k]] if k in c and c[k] < len(r) and r[c[k]] is not None else None)
    byV = C.defaultdict(list)
    for r in J['rows']: byV[r[c['vi']]].append(r)
    P = []   # (종류, 철, 해, m, a, d1, 같은철)
    for vi, L in byV.items():
        L.sort(key=lambda r: r[c['d']]); hist = []
        B = C.OrderedDict()
        for r in L:
            d = r[c['d']]; B.setdefault(d // 30, []).append(r)
        keys = list(B); prev = None
        for k in keys:
            R = B[k]; pr = st.mean(g(r, 'prodFE') or 0 for r in R); cn = st.mean(g(r, 'cntF') or 0 for r in R)
            d1 = [x for x in (cellm(r) for r in R) if x is not None]; d0 = R[0][c['d']]
            win = [h for h in hist if h[0] > d0 - 365]; sw = sum(h[2] for h in win); a = sum(h[1] for h in win) / sw if sw > 0 else None
            if prev and abs(cn - prev[1]) >= 2 and a:
                m = (pr - prev[0]) / (cn - prev[1])
                P.append((kind(vname(vi)), season(prev[3]), 1 + prev[3] // 365, m, a, prev[2], season(prev[3]) == season(R[-1][c['d']]), vname(vi), prev[3], cn - prev[1]))
            prev = (pr, cn, st.mean(d1) if d1 else None, d0)
            for r in R: hist.append((r[c['d']], g(r, 'prodFE') or 0, g(r, 'cntF') or 0))
    out.append((name, P))
H = '| 판 | 묶음 | 쌍 | m_emp 가운데 · 10 · 90 % | m ÷ a 가운데 | m ÷ 칸 몫(d1) 가운데 · 10 · 50 · 90 % | 칸 몫 > m % | m < 먹는 양 1.0 % |'
print(H); print('|' + '---|' * 8)
def row(name, lab, S):
    if not S: return
    ms = [s[3] for s in S]; ra = [s[3] / s[4] for s in S if s[4]]; rk = [s[3] / s[5] for s in S if s[5]]
    gt = [s for s in S if s[5] is not None]
    f = lambda x: '—' if x is None else f'{x:.2f}'
    print(f'| {name} | {lab} | {len(S)} | {f(st.median(ms))} · {f(q(ms,.1))} · {f(q(ms,.9))} | {f(st.median(ra)) if ra else "—"} | {f(st.median(rk)) if rk else "—"} · {f(q(rk,.1))} · {f(q(rk,.5))} · {f(q(rk,.9))} | {100*sum(s[5]>s[3] for s in gt)/max(1,len(gt)):.0f} | {100*sum(s[3]<1 for s in S)/len(S):.0f} |')
for name, P in out:
    row(name, '전부', P); row(name, '같은 철 안 쌍', [s for s in P if s[6]]); row(name, '일꾼 늘 때만', [s for s in P if s[9] > 0])
    for k in ('농촌', '어촌', '광산', '임업'): row(name, k, [s for s in P if s[0] == k])
    for se in ('봄', '여름', '가을', '겨울'): row(name, '철 ' + se, [s for s in P if s[1] == se])
    for y in (1, 2): row(name, f'해 {y}', [s for s in P if s[2] == y])
