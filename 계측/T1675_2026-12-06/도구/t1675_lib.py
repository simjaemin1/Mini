# T1675 공용 — probe.json 을 마을별 날 줄로 읽는다 (python3 -I 로 import 하려면 sys.path 에 이 폴더를 넣는다)
import json, re, statistics as st
NAMES = ['농촌9', '농촌14', '광산2', '농촌11', '농촌10', '농촌18', '농촌20']
Y1 = 365
fin = lambda a: [x for x in a if x is not None and x == x]
mean = lambda a: (sum(fin(a)) / len(fin(a))) if fin(a) else float('nan')
med = lambda a: st.median(fin(a)) if fin(a) else float('nan')
sd = lambda a: st.pstdev(fin(a)) if len(fin(a)) > 1 else float('nan')
def f(x, p=2):
    return '–' if x is None or x != x else '%.*f' % (p, x)

def load(path):
    """-> (rec, V) · V[이름] = {d: {...}} 날 d(econ 날)별 칸"""
    rec = json.load(open(path)); V = {}
    for j, nm in enumerate(rec['vil']):
        D = {}
        for day in rec['days']:
            X = day['V']; d = X['d'][j]
            if d is None: continue
            L = X['L'][j]; row = dict(d=d, n=X['n'][j], S=X['S'][j], mw=X['mw'][j], bf=X['bf'][j], q=X['q'][j], r=X['r'][j], x=X['x'][j], pC=X['pC'][j], H=X['H'][j], hL=X['hL'][j], Y=X['Y'][j], t9d=X['t9d'][j], t9n=X['t9n'][j], k=X['k'][j], fd=X['fd'][j], dt=X['dt'][j], b=X['b'][j], hA=X['hA'][j], fe=X['fe'][j])
            if L is not None and L['d'] == d: row['L'] = L
            if 'W' in X and X['W'][j] is not None: row['W'] = X['W'][j]
            if 'G' in X and X['G'][j] is not None: row['G'] = X['G'][j]
            D[d] = row
        V[nm] = D
    return rec, V

def thr_rows(D):
    """문턱이 셈된 날(t9d==d)의 칸 — 날치/인 · 단위 = (집 사람 H+1) × 1인 하루치"""
    out = []
    for d in sorted(D):
        r = D[d]
        if r['q'] is None or r['t9d'] != d or not r['t9n'] or r['H'] is None or not r['pC'] or not r['n']: continue
        den = r['H'] + 1; per = r['pC'] / max(1, r['n'])
        buf = r['bf'] * r['t9n'] / den
        thr = r['q'] / (den * per)
        out.append(dict(d=d, thr=thr, buf=buf, dep=thr - buf, r=r['r'], den=den, per=per, row=r))
    return out
