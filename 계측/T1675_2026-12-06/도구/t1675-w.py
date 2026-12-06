# T1675 할 일 1(같은 상태 · 되먹임) · 2 · 3 · 5 — 기준 판(T1619 켬) + 확장 계측기 probe.json(W: 같은 상태에서 새 식 · ㉮ · ㉯ 곁셈 · G: 마을-날 예상 누적 격자)
#   python3 -I t1675-w.py <기준 확장 probe.json> <새 판 probe.json> <표 폴더>
import sys, os, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from t1675_lib import *
BASE, NEWP, OUTD = sys.argv[1:4]
H1, H2 = 365, 180
MODES = {'옛': (1, 2, 0), '새': (4, 5, 3), '㉮': (7, 8, 6), '㉯': (10, 11, 9)}   # W 칸: (N 전창 · N+1 전창 · N 180날)
def q25(a):
    a = sorted(fin(a)); return a[len(a) // 4] if a else float('nan')
def q75(a):
    a = sorted(fin(a)); return a[(3 * len(a)) // 4] if a else float('nan')

def actmin(D, d, h):
    m = None
    for k in range(0, h + 1):
        r = D.get(d + k)
        if r is None or r['S'] is None: return None
        m = r['S'] if m is None else min(m, r['S'])
    return m

def kstar(D, d, h):
    m = None; ks = 0
    for k in range(0, h + 1):
        r = D.get(d + k)
        if r is None or r['S'] is None: return None
        if m is None or r['S'] < m: m = r['S']; ks = k
    return ks, m

def main():
    rec, V = load(BASE); last = max(max(D) for D in V.values())
    os.makedirs(OUTD, exist_ok=True)
    # ---- 검증: 곁에서 셈한 옛 식이 제품 앞날 장부(Ahead)와 맞는가 · 문 칸(t19.minW)과 맞는가
    chk = [r['W'][18] for D in V.values() for r in D.values() if 'W' in r and r['W'][18] is not None]
    dm = [abs(r['W'][2] - r['mw']) for D in V.values() for r in D.values() if 'W' in r and r['mw'] is not None and r['t9d'] == r['d'] and r['t9n'] == r['n']]
    vchk = '곁셈 옛 식(N) ↔ 제품 앞날 장부 minW: %d 칸 · |차| 가운데 %.3f · 최대 %.3f · 0.5 넘는 칸 %d | 곁셈 옛 식(N+1) ↔ 문 칸 t19.minW: %d 칸 · |차| 가운데 %.3f · 0.5 넘는 칸 %d(%.1f %%)' % (len(chk), med([abs(x) for x in chk]), max([abs(x) for x in chk]), sum(abs(x) > 0.5 for x in chk), len(dm), med(dm), sum(x > 0.5 for x in dm), 100 * sum(x > 0.5 for x in dm) / max(1, len(dm)))
    # ---- 할 일 1 — 같은 상태 문턱
    def rows_for(names):
        out = []
        for nm in names:
            for r in thr_rows(V[nm]):
                row = r['row']
                if 'W' not in row: continue
                W = row['W']; den = r['den']; per = r['per']; S = row['S']
                sc = row['t9n'] / den
                r = dict(r, nm=nm)
                for tag, ix in (('새', 5), ('㉮', 8), ('㉯', 11)): r['dep_' + tag] = max(0.0, S - W[ix]) / (den * per)
                r['buf_new'] = W[12] * sc
                r['buf_old'] = row['bf'] * sc
                r['dep_옛'] = r['dep']
                out.append(r)
        return out
    o1 = ['# T1675 할 일 1 — 문턱 229 → 69 · 같은 상태(기준 판의 날마다 상태에 새 식을 대어) 식만 바꾼 차 ↔ 되먹임\n',
          '날치/인 · 문턱이 셈된 날 · 가운데(평균). 같은 상태 줄 = 기준 판(T1619 켬)의 그날 곳간 · 이력 · 사람 위에서 T1671 식(제품 `_t1671Base` · `_t1671Pp` 글자 그대로)으로 셈한 문턱 = 골 깊이(새 식 minW) + 여유분(새 식 예상으로 쌓은 x\' 고리의 꼭대기 → 바닥). 되먹임 = 새 판 실제 문턱 − 같은 상태 새 식 문턱(문이 다르게 열려 마을 상태가 달라진 몫).',
          '검증: ' + vchk + '\n']
    NEWV = load(NEWP)[1]
    def newrows(names):
        return [r for nm in names for r in thr_rows(NEWV[nm])]
    o1.append('| 범위 | 해 | 칸 | 기준 실제 문턱 | = 깊이 + 여유분 | 같은 상태 새 식 문턱 | = 깊이 + 여유분(x\' 고리) | (여유분 옛 x 고리 그대로) | 새 판 실제 문턱 | = 깊이 + 여유분 | 식만 바꾼 차 | 되먹임 |'); o1.append('|---|---|---|---|---|---|---|---|---|---|---|---|')
    summ = {}
    for scope, names in (('고비 일곱', NAMES), ('전 마을', list(V))):
        R = rows_for(names); NR = newrows(names)
        for yl, lo, hi in (('해 1', 0, 365), ('해 2', 365, 730), ('두 해', 0, 730)):
            S = [r for r in R if lo <= r['d'] < hi]; T = [r for r in NR if lo <= r['d'] < hi]
            if not S or not T: continue
            b = med([r['thr'] for r in S]); s = med([r['dep_새'] + r['buf_new'] for r in S]); n = med([r['thr'] for r in T])
            summ[(scope, yl)] = (b, s, n)
            o1.append('| %s | %s | %d / %d | %s | %s + %s | %s | %s + %s | %s + %s | %s | %s + %s | %s | %s |' % (scope, yl, len(S), len(T), f(b, 1), f(med([r['dep'] for r in S]), 1), f(med([r['buf_old'] for r in S]), 1), f(s, 1), f(med([r['dep_새'] for r in S]), 1), f(med([r['buf_new'] for r in S]), 1), f(med([r['dep_새'] for r in S]), 1), f(med([r['buf_old'] for r in S]), 1), f(n, 1), f(med([r['dep'] for r in T]), 1), f(med([r['buf'] for r in T]), 1), f(s - b, 1), f(n - s, 1)))
    o1.append('\n(평균) 같은 줄을 평균으로: ')
    for scope, names in (('고비 일곱', NAMES), ('전 마을', list(V))):
        R = rows_for(names); NR = newrows(names)
        o1.append('%s — 기준 %s · 같은 상태 새 식 %s(깊이 %s + 여유분 %s) · 새 판 %s' % (scope, f(mean([r['thr'] for r in R]), 0), f(mean([r['dep_새'] + r['buf_new'] for r in R]), 0), f(mean([r['dep_새'] for r in R]), 0), f(mean([r['buf_new'] for r in R]), 0), f(mean([r['thr'] for r in NR]), 0)))
    open(os.path.join(OUTD, '문턱_같은상태.md'), 'w').write('\n'.join(o1) + '\n'); print('\n'.join(o1))

    # ---- 할 일 2 — 예상한 골 − 실제 골
    o2 = ['# T1675 할 일 2 — 예상한 골 − 실제 골(날치 = ÷ 그날 하루치 · 사람 N 그대로 · 기준 판 상태 위 같은 상태 셈)\n',
          '예상한 골 = 그날 장부가 앞날을 걸어 본 창 안 가장 낮은 곳간(밭 세계 끝 `rel` 안) · 실제 골 = 그날부터 창 끝까지 실제 곳간 S 의 가장 낮은 값 · 창이 자료(0 ~ 729날) 안에 다 드는 날만: 365날 창 = 해 1 날(0 ~ 364) · 180날 창 = 날 0 ~ 549(해 1 = 0 ~ 364 · 해 2 = 365 ~ 549). 양수 = 얕게 본 것. 흩어짐 = 사분위(25 ~ 75 %).\n',
          '| 범위 | 창 · 해 | 식 | 칸 | 차 가운데 | 25 % ~ 75 % | 평균 | 얕게 본 날 몫 |', '|---|---|---|---|---|---|---|---|']
    gapdata = {}
    for scope, names in (('고비 일곱', NAMES), ('전 마을', list(V))):
        for wl, hz, yl, lo, hi in (('365날', 365, '해 1', 0, 365), ('180날', 180, '해 1', 0, 365), ('180날', 180, '해 2', 365, 550), ('180날', 180, '두 해', 0, 550)):
            ix = 1 if hz == 365 else 0
            acc = {m: [] for m in MODES}
            for nm in names:
                D = V[nm]
                for d in range(lo, hi):
                    r = D.get(d)
                    if not r or 'W' not in r or not r['n'] or not r['pC'] or d + hz > last: continue
                    a = actmin(D, d, hz)
                    if a is None: continue
                    for m, ixs in MODES.items(): acc[m].append((r['W'][ixs[2] if hz == 180 else ixs[0]] - a) / r['pC'])
            for m in MODES:
                x = acc[m]; gapdata[(scope, wl, yl, m)] = x
                o2.append('| %s | %s · %s | %s | %d | %s | %s ~ %s | %s | %s |' % (scope, wl, yl, m, len(x), f(med(x), 1), f(q25(x), 1), f(q75(x), 1), f(mean(x), 1), f(sum(1 for v in x if v > 0) / max(1, len(x)), 2)))
    # 새 판(T1671 켬)에서 문이 읽은 골(N+1) ↔ 실제 골
    o2.append('\n새 판(T1671 켬 · 두 번째 판)에서 문 칸이 읽은 골(사람 N+1 · 365날 창 · 해 1 날) − 실제 골: ')
    for scope, names in (('고비 일곱', NAMES), ('전 마을', list(NEWV))):
        x = []
        for nm in names:
            D = NEWV[nm]
            for d in range(0, 365):
                r = D.get(d)
                if not r or r['t9d'] != d or r['mw'] is None or not r['pC'] or d + 365 > last: continue
                a = actmin(D, d, 365)
                if a is not None: x.append((r['mw'] - a) / r['pC'])
        o2.append('%s %d 칸 · 가운데 %s · 사분위 %s ~ %s' % (scope, len(x), f(med(x), 1), f(q25(x), 1), f(q75(x), 1)))
    open(os.path.join(OUTD, '골_예상_실제.md'), 'w').write('\n'.join(o2) + '\n'); print('\n'.join(o2))

    # ---- 할 일 3 — 얕게 본 몫을 줄로(새 식 · 180날 창 · 격자 표본)
    LN = ['① 첫 해 평균', '② 사람 ↔ 1인 흐름', '③ 뒤에 는 사람', '④ 밭', '⑤ 썩음', '⑥a 1인 흐름 남은 차', '⑥b 먹은 양 차', '⑥c 골 날 어긋남']
    acc = {}; tot = {}
    for scope, names in (('고비 일곱', NAMES), ('전 마을', list(V))):
        for yl, lo, hi in (('해 1', 0, 365), ('해 2', 365, 550)):
            rows = []
            for nm in names:
                D = V[nm]
                for d in range(lo, hi):
                    r = D.get(d)
                    if not r or 'G' not in r or 'W' not in r or d + H2 > last or not r['n'] or not r['pC']: continue
                    ks = kstar(D, d, H2)
                    if ks is None: continue
                    k, amin = ks
                    if k == 0: continue
                    cf = cn = ca = cb = ph = None
                    def at(arr, kk):
                        i = kk / 15.0
                        if i <= 0: return 0.0
                        j = int(i)
                        lo_ = arr[j - 1] if j >= 1 else 0.0
                        hi_ = arr[j] if j < len(arr) else arr[-1]
                        return lo_ + (hi_ - lo_) * (i - j)
                    G = r['G']; cf, cn, ca, cb, cr = [at(g, k) for g in G]
                    Sf = Sn = Se = Sr = Sno = 0.0; cnt = 0
                    for c in range(d, d + k):
                        L = D.get(c + 1, {}).get('L')
                        if not L or L['d'] != c + 1: continue
                        cnt += 1; Sf += L['farm']; Sn += L['dS'] - L['farm'] + L['eat'] + L['rot']; Se += L['eat']; Sr += L['rot']; Sno += L['N0']
                    if cnt < 0.9 * k: continue
                    sc = k / cnt; Sf *= sc; Sn *= sc; Se *= sc; Sr *= sc; Sno *= sc
                    N = r['n']; per = r['pC'] / N; Nbar = Sno / k
                    PSk = r['S'] + cf + N * cn - k * N * per - cr
                    total = r['W'][3] - amin
                    l1 = Nbar * (cn - ca); l2 = Nbar * (ca - cb); l3 = (Nbar - N) * (k * per - cn); l4 = cf - Sf; l5 = Sr - cr
                    l6a = Nbar * cb - Sn; l6b = Se - Sno * per; l6c = -(PSk - r['W'][3])
                    parts = [l1, l2, l3, l4, l5, l6a, l6b, l6c]
                    res = total - sum(parts)
                    rows.append((total / r['pC'], [p / r['pC'] for p in parts], res / r['pC'], k))
            acc[(scope, yl)] = rows
    o3 = ['# T1675 할 일 3 — 얕게 본 몫을 줄로 (새 식 · 사람 N 그대로 · 180날 창 · 같은 상태 · 날치 = ÷ 그날 하루치 · 3날마다 표본)\n',
          '얕게 본 몫 = 예상한 골(새 식) − 실제 골 = 실제 골 날 k* 에서 (예상 곳간 − 실제 곳간) − (그날 예상 곳간 − 예상한 골). 줄: ① 새 식 바닥(이력 날 비율의 평균) ↔ ㉮(Σ 흐름 ÷ Σ 사람-날)의 예상 차 · ② ㉮ ↔ ㉯(마을 안 사람 수 ↔ 1인 흐름 기울기 · 줄어드는 쪽만)의 예상 차 · ③ 예상한 날 뒤로 더 는 사람 (사람 늘어난 몫) × (하루치 − 1인 예상 흐름) · ④ 심어 둔 밭 예상 − 실제 밭 거둠 · ⑤ 실제 썩음 − 예상 썩음 · ⑥ 그 밖 = ⑥a ㉯ 로도 못 가른 1인 흐름 차 · ⑥b 실제 먹은 양 − 사람 × 하루치 · ⑥c 예상한 골 날이 실제 골 날과 다른 몫. 양수 = 얕게 본 쪽. 합이 전체와 안 맞는 나머지는 격자 보간 오차(`나머지`).\n',
          '| 범위 | 해 | 칸 | 얕게 본 몫 평균(가운데) | ' + ' | '.join(LN) + ' | 나머지 |', '|' + '---|' * (5 + len(LN))]
    for (scope, yl), rows in acc.items():
        if not rows: continue
        n = len(rows)
        o3.append('| %s | %s | %d | %s(%s) | %s | %s |' % (scope, yl, n, f(mean([r[0] for r in rows]), 1), f(med([r[0] for r in rows]), 1), ' | '.join('%s(%s)' % (f(mean([r[1][i] for r in rows]), 1), f(med([r[1][i] for r in rows]), 1)) for i in range(len(LN))), f(mean([r[2] for r in rows]), 1)))
        o3.append('| | | | 몫(평균 ÷ 전체) | ' + ' | '.join(f(mean([r[1][i] for r in rows]) / mean([r[0] for r in rows]), 2) if mean([r[0] for r in rows]) else '–' for i in range(len(LN))) + ' | ' + f(mean([r[2] for r in rows]) / mean([r[0] for r in rows]), 2) + ' |')
    # ② 마을 안 기울기
    o3.append('\n## ② 같은 마을 안에서 사람 수 ↔ 1인 순 흐름(철을 걷어 낸 뒤) 기울기 — 마을마다 한 수\n')
    o3.append('기울기 = 마을 이력(한 해)에서 z = (1인 순 흐름 ÷ 철 모양)을 사람 수에 가중 최소제곱(가중 = 사람 × 철 모양) · 단위 하루치/인(사람 한 명 늘 때 1인 흐름이 하루치의 몇 배 변하나) · 마을 사이 표(`표/크기_1인흐름.md`): 9–16명 1.480 → 65명 이상 1.055 하루치/인(기울기 ≈ −0.005/인).\n')
    o3.append('| 날 | 마을 수 | 기울기 가운데 | 25 ~ 75 % | 줄어든 마을 몫 | 사람 +10 일 때 1인 흐름 변화(가운데) | 사람 수 폭 가운데(가중 평균 N) |'); o3.append('|---|---|---|---|---|---|---|')
    for dday in (364, 729):
        bs = []; ns = []
        for nm, D in V.items():
            r = D.get(dday)
            if r and 'W' in r and r['n'] and r['W'][19] >= 300: bs.append(r['W'][15]); ns.append(r['W'][16])
        if bs: o3.append('| %d | %d | %s | %s ~ %s | %s | %s | %s |' % (dday, len(bs), f(med(bs), 4), f(q25(bs), 4), f(q75(bs), 4), f(sum(1 for b in bs if b < 0) / len(bs), 2), f(10 * med(bs), 3), f(med(ns), 1)))
    open(os.path.join(OUTD, '얕게본몫_줄.md'), 'w').write('\n'.join(o3) + '\n'); print('\n'.join(o3))
    return V, rec, NEWV, gapdata, rows_for
if __name__ == '__main__': main()
