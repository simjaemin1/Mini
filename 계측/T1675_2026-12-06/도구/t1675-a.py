# T1675 할 일 1(앞 반) — 문턱 = 골 깊이 + 여유분(누적 치우침 · 흩어짐 · 가뭄 몫) · 두 판 원자료 위
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from t1675_lib import *

def drawdown(a):
    pk = -1e18; dd = 0.0
    for h in a:
        if h > pk: pk = h
        elif pk - h > dd: dd = pk - h
    return dd

def split_buf(D, r):
    """문턱 셈 날 d0 의 여유분을 (치우침 쌓임 · 흩어짐 · 가뭄 몫)으로 — 단위 날치/인(= × t9n ÷ (H+1))"""
    d0 = r['d']; row = r['row']; Y = row['Y'] or 365; L = min(row['hL'] or 0, Y)
    if L < 3: return None
    xs = []
    for d in range(d0 - L + 1, d0 + 1):   # hX(d-1) = x(d)
        rr = D.get(d)
        if rr is None or rr['x'] is None: return None
        xs.append(rr['x'])
    mu = (xs[-1] - xs[0]) / (len(xs) - 1)
    dd = drawdown(xs); dds = drawdown([x - mu * i for i, x in enumerate(xs)])
    w = L / Y; sc = row['t9n'] / r['den']
    bias = w * (dd - dds) * sc; scat = w * dds * sc
    dr = max(0.0, row['bf'] * sc - w * dd * sc)   # 가뭄 몫 = 나머지(첫 해만 > 0)
    return dict(bias=bias, scat=scat, dr=dr, dd=dd, mu=mu, w=w, chk=row['bf'] * sc - (bias + scat + dr))

def rows_split(V, names):
    out = []
    for nm in names:
        for r in thr_rows(V[nm]):
            s = split_buf(V[nm], r)
            if s: out.append(dict(r, **s, nm=nm))
    return out

if __name__ == '__main__':
    P = sys.argv[1:3]; OUT = sys.argv[3]
    o = ['# T1675 할 일 1 — 문턱 229 → 69 를 골 깊이 · 여유분(치우침 쌓임 · 흩어짐 · 가뭄 몫)으로 (시드 1020 × 730날 · 날치/인 · 문턱이 셈된 날 · 가운데 값)\n',
         '문턱 = 골 깊이 + 여유분 · 골 깊이 = max(0, 곳간 S − 창 안 골 minW) ÷ ((집 사람 H+1) × 1인 하루치) · 여유분 = bf × t9n ÷ (H+1) · bf = w × (지난해 x 고리의 꼭대기 → 바닥 가장 깊은 차) + (1−w) × 가장 긴 가뭄.',
         '여유분 가르기: 고리 창 안 x(날마다 쌓이는 뜻밖의 차)에서 직선 쏠림 μ(하루 평균)를 걷어 낸 뒤 꼭대기 → 바닥 = **흩어짐** · 나머지(원래 − 걷어 낸 뒤) = **치우침 쌓임** · 첫 해 w<1 의 (1−w) × 가뭄 = **가뭄 몫**. 가운데 값은 줄마다 따로 가운데라 합이 문턱 가운데와 안 맞을 수 있다(평균 줄을 같이 적는다).\n']
    for tag, names in (('고비 일곱', NAMES), ('전 마을', None)):
        o.append('## %s\n' % tag)
        o.append('| 판 | 칸 | 해 | 문턱 가운데 | 골 깊이 | 여유분 | 치우침 쌓임 | 흩어짐 | 가뭄 몫 | (평균) 문턱 / 깊이 / 여유분 / 치우침 / 흩어짐 / 가뭄 | 하루 쏠림 μ 가운데 |'); o.append('|---|---|---|---|---|---|---|---|---|---|---|')
        for lab, p in zip(('기준(T1619 켬)', '새(+ T1671)'), P):
            rec, V = load(p); nm = names or list(V)
            R = rows_split(V, nm)
            for yl, lo, hi in (('해 1', 0, 365), ('해 2', 365, 730), ('두 해', 0, 730)):
                S = [r for r in R if lo <= r['d'] < hi]
                if not S: continue
                o.append('| %s | %d | %s | %s | %s | %s | %s | %s | %s | %s / %s / %s / %s / %s / %s | %s |' % (lab, len(S), yl, f(med([r['thr'] for r in S]), 1), f(med([r['dep'] for r in S]), 1), f(med([r['buf'] for r in S]), 1), f(med([r['bias'] for r in S]), 1), f(med([r['scat'] for r in S]), 1), f(med([r['dr'] for r in S]), 1),
                    f(mean([r['thr'] for r in S]), 0), f(mean([r['dep'] for r in S]), 0), f(mean([r['buf'] for r in S]), 0), f(mean([r['bias'] for r in S]), 0), f(mean([r['scat'] for r in S]), 0), f(mean([r['dr'] for r in S]), 0), f(med([r['mu'] for r in S]), 3)))
        o.append('')
    open(OUT, 'w').write('\n'.join(o) + '\n'); print('\n'.join(o))
