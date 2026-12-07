# T1768 ③ 굶은 마을 날 줄 — 일꾼이 는 앞뒤 30날 한 명당 실제 거둠 · 날 걸음 m_emp(앞 30날 ↔ 뒤 30날) · a · 칸 몫 · 사람 · 쓴 K
#   python3 starve.py <obs.json> <마을이름> … (굶기 시작 날 = 처음 starveN > 0)
import json, sys, statistics as st
sys.argv, files = sys.argv, sys.argv[1]
import importlib.util; sp = importlib.util.spec_from_file_location('mm', __file__.rsplit('/', 1)[0] + '/memp.py')
J = json.load(open(files)); c = {x: i for i, x in enumerate(J['cols'])}
g = lambda r, k: (r[c[k]] if k in c and c[k] < len(r) and r[c[k]] is not None else None)
src = open(__file__.rsplit('/', 1)[0] + '/memp.py').read(); ns = {'g': g}
exec(src[src.index('def cellm'):src.index('out = []')], ns); cellm = ns['cellm']
vn = J['vill']; name = lambda i: vn[i]['name'] if isinstance(vn[i], dict) else vn[i]
for want in sys.argv[2:]:
    vi = next(i for i in range(len(vn)) if name(i) == want)
    L = sorted([r for r in J['rows'] if r[c['vi']] == vi], key=lambda r: r[c['d']]); D = {r[c['d']]: r for r in L}
    s0 = next((r[c['d']] for r in L if (g(r, 'starveN') or 0) > 0), None)
    days = [r[c['d']] for r in L]
    P = lambda a, b: [g(D[d], 'prodFE') or 0 for d in range(a, b) if d in D]; Cn = lambda a, b: [g(D[d], 'cntF') or 0 for d in range(a, b) if d in D]
    print(f'\n### {want} — 굶기 시작 {s0}\n')
    print('| 날 | 사람 | 쓴 K | 식량 일꾼 | 한 명당 실제(앞 30 · 뒤 30) | m_emp(앞 30 ↔ 뒤 30) | a(365날) | 칸 몫 | 굶는 사람 |'); print('|---|---|---|---|---|---|---|---|---|')
    lo = (s0 - 180) if s0 else 200; hi = (s0 + 20) if s0 else 400
    first_below = None; run = []
    for d in range(max(31, lo), hi):
        if d not in D or d + 30 > days[-1]: continue
        pa, pb, ca, cb = P(d - 30, d), P(d, d + 30), Cn(d - 30, d), Cn(d, d + 30)
        if not pa or not pb: continue
        dc = st.mean(cb) - st.mean(ca); m = (st.mean(pb) - st.mean(pa)) / dc if abs(dc) >= 1 else None
        hist = [(x, g(D[x], 'prodFE') or 0, g(D[x], 'cntF') or 0) for x in range(d - 365, d) if x in D]; sw = sum(h[2] for h in hist); a = sum(h[1] for h in hist) / sw if sw else None
        r = D[d]; run.append((d, m))
        if d % 10 == 0:
            f = lambda x: '—' if x is None else f'{x:.2f}'
            print(f'| {d} | {r[c["N0"]]} | {f(g(r,"K"))} | {f(g(r,"cntF"))} | {f(st.mean(pa)/max(1e-9,st.mean(ca)))} · {f(st.mean(pb)/max(1e-9,st.mean(cb)))} | {f(m)} | {f(a)} | {f(cellm(r))} | {g(r,"starveN") or 0} |')
    if s0:
        # 굶기 앞에서 m_emp < 1.0 이 이어진 가장 이른 날(이어짐 = 그 날부터 굶기까지 셀 수 있는 m 이 다 1 밑)
        ms = [(d, m) for d, m in run if d < s0 and m is not None]
        k = None
        for d, m in reversed(ms):
            if m < 1.0: k = d
            else: break
        print(f'\nm_emp < 1.0 이 끊김 없이 이어진 첫 날: {k} → 굶기 {None if k is None else s0 - k}날 앞')
        k8 = None
        for i in range(len(ms)):
            tail = ms[i:]
            if sum(m < 1.0 for _, m in tail) >= 0.8 * len(tail): k8 = ms[i][0]; break
        print(f'm_emp < 1.0 이 그 뒤 날의 80 % 넘게인 첫 날: {k8} → 굶기 {None if k8 is None else s0 - k8}날 앞')
