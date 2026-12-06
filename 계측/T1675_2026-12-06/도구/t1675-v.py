# T1675 할 일 5(후보를 원자료 위에 대 봄 · 식은 안 고친다) + 고비 일곱 한 줄씩(할 일 1 · 2) — 기준 판 확장 probe(W 곁셈) 위
#   python3 -I t1675-v.py <기준 확장 probe.json> <새 판 probe.json> <표 폴더>
#   W 칸: 0 옛 N 180 · 1 옛 N 창 · 2 옛 N+1 창 · 3~5 새 · 6~8 ㉮ · 9~11 ㉯ · 12 x' 여유분(새) · 13 x'(새 누적) · 19 hL · 20 x' 꼭대기→바닥 · 21 x'㉮ 누적 · 22 x'㉯ 누적
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from t1675_lib import *
BASE, NEWP, OUTD = sys.argv[1:4]
EMPTY = ['어촌5', '농촌6', '농촌11', '농촌14', '농촌18']

def drawdown(a):
    pk = -1e18; dd = 0.0
    for h in a:
        if h > pk: pk = h
        elif pk - h > dd: dd = pk - h
    return dd

def actmin(D, d, h):
    m = None
    for k in range(0, h + 1):
        r = D.get(d + k)
        if r is None or r['S'] is None: return None
        m = r['S'] if m is None else min(m, r['S'])
    return m

def per_village(D):
    """문턱 셈 날마다 후보 문턱 · 문 몫(min(1, 곳간 ÷ 문턱 곳간)) · 그날 하루 치우침 줄"""
    days = sorted(D); out = []; dx = {'새': [], '㉮': [], '㉯': []}
    prev = None
    for d in days:
        r = D[d]
        if 'W' in r and prev is not None and prev[0] == d - 1:
            W0, W1 = prev[1], r['W']
            for tag, i in (('새', 13), ('㉮', 21), ('㉯', 22)): dx[tag].append((d, W1[i] - W0[i]))
        prev = (d, r['W']) if 'W' in r else None
    for t in thr_rows(D):
        row = t['row']
        if 'W' not in row: continue
        W = row['W']; d = t['d']; Y = row['Y'] or 365; L = int(min(row['hL'] or 0, Y)); w = L / Y
        sc = row['t9n'] / t['den']; unit = t['den'] * t['per']; S = row['S']
        # x' 고리의 꼭대기 → 바닥을 probe 날 값으로 다시 셈(새 식 칸 20 과 견줘 검사) · ㉮ ㉯ 도 같은 꼴
        ser = {i: [D[c]['W'][i] for c in range(d - L, d) if c in D and 'W' in D[c]] for i in (13, 21, 22)}
        ddN = drawdown(ser[13]) if ser[13] else 0.0
        bufN = W[12]
        bufA = bufN + w * (drawdown(ser[21]) - W[20]) if ser[21] else bufN
        bufB = bufN + w * (drawdown(ser[22]) - W[20]) if ser[22] else bufN
        dep = lambda ix: max(0.0, S - W[ix]) / unit
        c = dict(d=d, fe=row['fe'], unit=unit, r=row['r'], chkdd=(ddN - W[20]) if ser[13] else None, w=w,
                 thr={'옛': t['thr'], '새': dep(5) + bufN * sc, '㉮': dep(8) + bufA * sc, '㉯': dep(11) + bufB * sc, '㉰': t['dep'] + bufN * sc},
                 dep={'옛': t['dep'], '새': dep(5), '㉮': dep(8), '㉯': dep(11), '㉰': t['dep']},
                 buf={'옛': t['buf'], '새': bufN * sc, '㉮': bufA * sc, '㉯': bufB * sc, '㉰': bufN * sc})
        xs = ser[13]
        if len(xs) >= 3:   # x' 여유분을 치우침 쌓임(직선 쏠림) ↔ 흩어짐으로 — t1675-a.py 와 같은 꼴
            mu = (xs[-1] - xs[0]) / (len(xs) - 1); dds = drawdown([x - mu * i for i, x in enumerate(xs)])
            c['xsplit'] = (w * (ddN - dds) * sc, w * dds * sc, max(0.0, bufN * sc - w * ddN * sc))
        c['door'] = {k: (min(1.0, c['fe'] / (v * unit)) if v > 0 else 1.0) for k, v in c['thr'].items()}
        out.append(c)
    return out, dx

def main():
    rec, V = load(BASE); NEWV = load(NEWP)[1]; last = max(max(D) for D in V.values())
    os.makedirs(OUTD, exist_ok=True)
    PV = {nm: per_village(V[nm]) for nm in V}
    C = ['옛', '새', '㉮', '㉯', '㉰']
    chk = [c['chkdd'] for nm in PV for c in PV[nm][0] if c['chkdd'] is not None]
    o = ['# T1675 할 일 5 — 후보를 원자료 위에 대 봄(식은 안 고친다 · 기준 판 T1619 켬의 날마다 상태 위 같은 상태 곁셈)\n',
         '후보: **옛** = 지금 문(T1619 · 기준 판 실제 값) · **새** = T1671 식 그대로(`_t1671Base` 이력 날 비율 평균) · **㉮** = 첫 해 바닥 Σ 흐름 ÷ Σ 사람-날(철 모양 곱 · 한 해 찬 뒤는 새와 같음) · **㉯** = ㉮ + 마을 안 사람 수 ↔ 1인 흐름 기울기(줄어드는 쪽만 · 그 마을 이력에서) · **㉰** = 견줌 — 하루 장부는 새 식, 문의 골만 옛 절대 양(골 깊이 옛 + 여유분 x\' 고리).',
         '문턱 = 골 깊이((S − 창 안 골(N+1)) ÷ ((집 사람 H+1) × 1인 하루치)) + 여유분(그 식 예상으로 쌓은 뜻밖의 차 고리의 꼭대기 → 바닥 × N ÷ (H+1)) · 날치/인. 예상한 골 차 = 그 식이 사람 N 그대로 걸은 창 안 골 − 실제 곳간의 가장 낮은 값(365날 창 · 해 1 날 / 180날 창 · 해 2 날 0 ~ 549) ÷ 그날 하루치 · 양수 = 얕게 봄. 하루 |치우침| = 고비 일곱 마을마다 그 식 x\' 의 하루 늘음 평균(두 해) 의 |·| 가운데(T1671 의 0.64 → 0.14 와 같은 자). 문 몫 = min(1, 곳간 ÷ 문턱 곳간)(제품 `t1306Ratio` 꼴) · 문 닫힘 = 문 몫 ≤ 0.5.',
         '검사: probe 날 값으로 다시 셈한 x\' 꼭대기 → 바닥 ↔ 곁셈 칸(20): %d 칸 · |차| 가운데 %s · 90 %% %s(probe 는 하루 한 번 · 고리는 날 닫힘 값이라 조금 다르다)\n' % (len(chk), f(med([abs(x) for x in chk]), 3), f(sorted(abs(x) for x in chk)[int(0.9 * len(chk))] if chk else float('nan'), 3))]
    gm = {'옛': (1, 0), '새': (4, 3), '㉮': (7, 6), '㉯': (10, 9), '㉰': (1, 0)}
    def gaps(names, mode, hz, lo, hi):
        x = []
        for nm in names:
            D = V[nm]
            for d in range(lo, hi):
                r = D.get(d)
                if not r or 'W' not in r or not r['n'] or not r['pC'] or d + hz > last: continue
                a = actmin(D, d, hz)
                if a is None: continue
                x.append((r['W'][gm[mode][0] if hz == 365 else gm[mode][1]] - a) / r['pC'])
        return x
    def bias(names, tag):
        if tag in ('옛',): return None
        t = {'㉰': '새'}.get(tag, tag)
        return med([abs(mean([v for d, v in PV[nm][1][t]])) for nm in names if PV[nm][1][t]])
    o.append('| 범위 | 후보 | 골 차 가운데 365날 · 해 1 | 골 차 가운데 180날 · 해 2 | 문턱 가운데 해 1 / 해 2 / 두 해 | = 깊이 + 여유분(두 해 가운데) | 문 몫 평균 | 하루 |치우침| | 열 마을 문 닫힌 날 / 셈 날 |')
    o.append('|---|---|---|---|---|---|---|---|---|')
    ten = [nm for nm in EMPTY if nm in V]
    # 굶어 죽음 많은 다섯(새 판) — t1675-d 와 같은 고름
    fdn = lambda nm: (NEWV[nm][max(NEWV[nm])]['fd'] or 0)
    ten += sorted([nm for nm in NEWV if nm not in EMPTY], key=lambda nm: -fdn(nm))[:5]
    res = {}
    for scope, names in (('고비 일곱', NAMES), ('전 마을', list(V))):
        for tag in C:
            cs = [c for nm in names for c in PV[nm][0]]
            g1 = gaps(names, tag, 365, 0, 365); g2 = gaps(names, tag, 180, 365, 550)
            th = lambda lo, hi: med([c['thr'][tag] for c in cs if lo <= c['d'] < hi])
            tc = [c for nm in ten if nm in PV for c in PV[nm][0]]
            closed = sum(1 for c in tc if c['door'][tag] <= 0.5)
            b = bias(names, tag)
            res[(scope, tag)] = dict(g1=med(g1), g2=med(g2), thr=th(0, 730), b=b, closed=closed, n10=len(tc))
            o.append('| %s | %s | %s (n=%d) | %s (n=%d) | %s / %s / %s | %s + %s | %s | %s | %d / %d |' % (scope, tag, f(med(g1), 1), len(g1), f(med(g2), 1), len(g2), f(th(0, 365), 1), f(th(365, 730), 1), f(th(0, 730), 1),
                     f(med([c['dep'][tag] for c in cs]), 1), f(med([c['buf'][tag] for c in cs]), 1), f(mean([c['door'][tag] for c in cs]), 3), '–' if b is None else f(b, 2), closed, len(tc)))
    o.append('\n열 마을 = 새 판의 빈 마을 다섯 + 굶어 죽음 많은 다섯(%s) · 같은 상태(기준 판) 날 위에서 센 것 — 새 판에서 그 마을들은 일찍 비어 날이 다르다.' % ' · '.join(ten))
    # 열 마을 마을별 — 문 닫힌 날
    o.append('\n| 마을 | 셈 날 | ' + ' | '.join('%s 닫힘' % t for t in C) + ' |'); o.append('|---|---|' + '---|' * len(C))
    for nm in ten:
        cs = PV[nm][0] if nm in PV else []
        o.append('| %s | %d | %s |' % (nm, len(cs), ' | '.join(str(sum(1 for c in cs if c['door'][t] <= 0.5)) for t in C)))
    o.append('\n## 같은 상태 새 식 여유분(x\' 고리) 가르기 — 치우침 쌓임 · 흩어짐 · 가뭄 몫(t1675-a.py 와 같은 꼴 · 날치/인)\n')
    o.append('| 범위 | 해 | 칸 | 여유분 가운데(평균) | 치우침 쌓임 | 흩어짐 | 가뭄 몫 |'); o.append('|---|---|---|---|---|---|---|')
    for scope, names in (('고비 일곱', NAMES), ('전 마을', list(V))):
        for yl, lo, hi in (('해 1', 0, 365), ('해 2', 365, 730), ('두 해', 0, 730)):
            cs = [c for nm in names for c in PV[nm][0] if 'xsplit' in c and lo <= c['d'] < hi]
            if not cs: continue
            o.append('| %s | %s | %d | %s (%s) | %s (%s) | %s (%s) | %s (%s) |' % (scope, yl, len(cs), f(med([c['buf']['새'] for c in cs]), 1), f(mean([c['buf']['새'] for c in cs]), 1),
                     *[x for i in range(3) for x in (f(med([c['xsplit'][i] for c in cs]), 1), f(mean([c['xsplit'][i] for c in cs]), 1))]))
    open(os.path.join(OUTD, '후보_대봄.md'), 'w').write('\n'.join(o) + '\n'); print('\n'.join(o))

    # ---- 고비 일곱 한 줄씩(할 일 1 · 2) — 마을마다 해 1 · 해 2
    p = ['# T1675 고비 일곱 한 줄씩 — 문턱(기준 실제 · 같은 상태 새 식 · 새 판 실제) · 골 깊이 · 여유분 · 예상한 골 차(날치/인 · 가운데)\n',
         '| 마을 | 해 | 기준 문턱 = 깊이 + 여유분 | 같은 상태 새 식 = 깊이 + 여유분 | 새 판 문턱 = 깊이 + 여유분 | 식만 바꾼 차 | 되먹임 | 골 차 옛 / 새 (해 1 = 365날 창 · 해 2 = 180날 창) |', '|---|---|---|---|---|---|---|---|']
    for nm in NAMES:
        cs = PV[nm][0]; nr = thr_rows(NEWV[nm]) if nm in NEWV else []
        for yl, lo, hi, hz, glo, ghi in (('해 1', 0, 365, 365, 0, 365), ('해 2', 365, 730, 180, 365, 550)):
            a = [c for c in cs if lo <= c['d'] < hi]; b = [r for r in nr if lo <= r['d'] < hi]
            bo = med([c['thr']['옛'] for c in a]); sn = med([c['thr']['새'] for c in a]); nw = med([r['thr'] for r in b])
            p.append('| %s | %s | %s = %s + %s | %s = %s + %s | %s = %s + %s | %s | %s | %s / %s |' % (nm, yl, f(bo, 1), f(med([c['dep']['옛'] for c in a]), 1), f(med([c['buf']['옛'] for c in a]), 1),
                     f(sn, 1), f(med([c['dep']['새'] for c in a]), 1), f(med([c['buf']['새'] for c in a]), 1), f(nw, 1), f(med([r['dep'] for r in b]), 1), f(med([r['buf'] for r in b]), 1),
                     f(sn - bo, 1), f(nw - sn, 1), f(med(gaps([nm], '옛', hz, glo, ghi)), 1), f(med(gaps([nm], '새', hz, glo, ghi)), 1)))
    open(os.path.join(OUTD, '고비일곱_한줄씩.md'), 'w').write('\n'.join(p) + '\n'); print('\n'.join(p))

if __name__ == '__main__': main()
