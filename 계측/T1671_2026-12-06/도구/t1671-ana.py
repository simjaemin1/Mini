# T1671 — 장부 팔(T1671_LEDGER_FLOW) 켬 ↔ 끔 판 표 (시드 1020 × 730날 · 계측기 t1671-probe.js · probe.json 둘을 읽는다)
#   python3 -I t1671-ana.py <기준 probe.json> <새 probe.json> <표 .md>
# 단위: 날치/날 = (곳간 차 금액) ÷ 그날 하루치 pC · 뜻밖의 차 dx = (그날 닫힘 − 예상) ÷ pC · 닫힘 = dS − gap · 예상 pN = pF + pNf + pCv − C − pRot(probe 의 parts · 켬 판은 pNf = 1인 흐름 × 사람 · pCv = 0)
#   여유분 = bf × N ÷ (집 사람 + 1)(날치/인) · 문턱 = q ÷ ((집 사람 + 1) × 사람 하루치)(날치/인) · 문 몫 = `_t1306R`. 고비 일곱 = NAMES · 날 = 문턱이 셈된 날(t9d == d).
import sys, json, re, statistics as st
BASE, NEW, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
NAMES = ['농촌9', '농촌14', '광산2', '농촌11', '농촌10', '농촌18', '농촌20']
fin = lambda a: [x for x in a if x == x and x is not None]
mean = lambda a: (sum(fin(a)) / len(fin(a))) if fin(a) else float('nan')
med = lambda a: st.median(fin(a)) if fin(a) else float('nan')
sd = lambda a: st.pstdev(fin(a)) if len(fin(a)) > 1 else float('nan')
f = lambda x, p=2: '–' if x != x else '%.*f' % (p, x)
Y1 = 365

def cat(sig):
    fn = sig.split('<')[0]
    if fn.startswith('tickTradeV2Steps'): return 'tstep'
    if re.match(r'(_caravanTrade|_homeDepositV2|_caravanStepV2|tickCaravansV2|_xz|basket)', fn) or 'tickCaravansV2' in sig or 'settleMarketsV2' in sig: return 'road'
    return 'x'

def per_village(rec, j, CAT):
    dxs, rows, ev = [], [], []   # dxs [(day, dx, goodsDay)] · rows 날마다 문턱 칸 · ev 마을 사람 · 문 몫 날 줄
    prev = None
    for day in rec['days']:
        V = day['V']; d = V['d'][j]
        if d is None: prev = None; continue
        if prev is not None and d < prev: prev = None
        L = V['L'][j]
        if L is not None and L['d'] == d and L['pC'] > 0 and prev is not None and d - prev == 1:
            pC = L['pC']; pF, pNf, pCv, C, pRot = L['parts']
            lhs = L['dS'] - L['gap']
            dx = (lhs - (pF + pNf + pCv - C - pRot)) / pC
            ar = 0.0
            for kk, vv in L['sg'].items():
                kk = int(kk)
                if CAT[kk // 2] == 'road' and kk % 2 == 0: ar += vv
            dxs.append((d - 1, dx, ar / pC > 1e-9))
        prev = d
        q, bf, N, H, r = V['q'][j], V['bf'][j], V['t9n'][j], V['H'][j], V['r'][j]
        if q is not None and V['t9d'][j] == d and N and H is not None and V['pC'][j]:
            den = H + 1; per = V['pC'][j] / max(1, V['n'][j])
            rows.append(dict(d=d, buf=bf * N / den if bf is not None else float('nan'), thr=q / (den * per), r=r))
        ev.append((d, V['n'][j], V['r'][j]))
    return dxs, rows, ev

def analyse(path):
    rec = json.load(open(path)); CAT = [cat(x) for x in rec['sigs']]
    R = {}
    for j, nm in enumerate(rec['vil']):
        dxs, rows, ev = per_village(rec, j, CAT)
        if len(dxs) >= 60: R[nm] = dict(dxs=dxs, rows=rows, ev=ev)
    return R

def stop_vs_depart(ev):
    """출생이 멎는 날(문 몫이 처음 0.5 밑) ↔ 첫 떠남 날(사람 수가 처음 줄어든 날 — 죽음 · 떠남 합) · 둘 다 있는 마을만."""
    dep = stop = None; pn = None
    for d, n, r in ev:
        if stop is None and r is not None and r < 0.5: stop = d
        if dep is None and pn is not None and n is not None and n < pn: dep = d
        if n is not None: pn = n
    return stop, dep

def block(R):
    o = {}
    hi = [R[nm] for nm in NAMES if nm in R]
    def mean_dx(rs, lo=0, hi_=2 * Y1): return mean([mean([x for d, x, g in r['dxs'] if lo <= d < hi_]) for r in rs])
    o['hi'] = {y: med([mean([x for d, x, g in R[nm]['dxs'] if lo <= d < h]) for nm in NAMES if nm in R]) for y, (lo, h) in {1: (0, Y1), 2: (Y1, 2 * Y1), 12: (0, 2 * Y1)}.items()}
    o['hiabs'] = {y: med([abs(mean([x for d, x, g in R[nm]['dxs'] if lo <= d < h])) for nm in NAMES if nm in R]) for y, (lo, h) in {1: (0, Y1), 2: (Y1, 2 * Y1), 12: (0, 2 * Y1)}.items()}
    o['all'] = {y: med([mean([x for d, x, g in R[nm]['dxs'] if lo <= d < h]) for nm in R]) for y, (lo, h) in {1: (0, Y1), 2: (Y1, 2 * Y1), 12: (0, 2 * Y1)}.items()}
    o['scG'] = med([sd([x for d, x, g in R[nm]['dxs'] if g]) for nm in NAMES if nm in R])
    o['scN'] = med([sd([x for d, x, g in R[nm]['dxs'] if not g]) for nm in NAMES if nm in R])
    rows7 = [r for nm in NAMES if nm in R for r in R[nm]['rows']]
    o['buf'] = med([r['buf'] for r in rows7]); o['buf20'] = med([r['buf'] for r in R['농촌20']['rows']]) if '농촌20' in R else float('nan')
    o['thr'] = med([r['thr'] for r in rows7]); o['door'] = mean([r['r'] for r in rows7 if r['r'] is not None])
    o['n'] = len(rows7); o['nv'] = len(R)
    return o

def main():
    RB, RN = analyse(BASE), analyse(NEW)
    B, N = block(RB), block(RN)
    o = ['# T1671 — 장부 팔 켬 ↔ 끔 (시드 1020 × 730날 · T1619 켬 · 두 판)\n',
         '기준 = T1619 켬(`T1671_LEDGER_FLOW` 없음) probe `%s` · 새 = T1619 켬 + `T1671_LEDGER_FLOW=1` probe `%s`. 단위 날치/날 · 해 1 = 0 ~ 364날 · 해 2 = 365 ~ 729날. 고비 일곱 = %s.\n' % (BASE, NEW, ' · '.join(NAMES)),
         '| 줄 | 기준(T1619 켬) | 새(+ T1671) |', '|---|---|---|']
    def row(lab, fn): o.append('| %s | %s | %s |' % (lab, fn(B), fn(N)))
    row('뜻밖의 차 하루 평균 · 고비 일곱 가운데 · 두 해', lambda x: f(x['hi'][12]))
    row('  해 1 / 해 2', lambda x: '%s / %s' % (f(x['hi'][1]), f(x['hi'][2])))
    row('뜻밖의 차 \\|하루 평균\\| · 고비 일곱 가운데 · 두 해', lambda x: f(x['hiabs'][12]))
    row('뜻밖의 차 하루 평균 · 전 마을(%d · %d) 가운데 · 두 해' % (B['nv'], N['nv']), lambda x: f(x['all'][12]))
    row('흩어짐(표준편차) · 짐 오는 날 / 안 오는 날 · 고비 일곱 가운데', lambda x: '%s / %s' % (f(x['scG']), f(x['scN'])))
    row('여유분 가운데(날치/인 · 고비 일곱 · 문턱 셈 날 %s)' % 'n', lambda x: '%s (n=%d)' % (f(x['buf'], 1), x['n']))
    row('  농촌20 여유분 가운데', lambda x: f(x['buf20'], 1))
    row('문턱 가운데(날치/인)', lambda x: f(x['thr'], 1))
    row('문 몫 평균(문턱 셈 날 · 고비 일곱)', lambda x: f(x['door'], 3))
    o.append('')
    o.append('## 출생이 멎는 날(문 몫이 처음 0.5 밑) ↔ 첫 줄어든 날(사람 수 첫 감소 · 죽음 + 떠남 합) — 고비 일곱 · 새 판\n')
    o.append('| 마을 | 기준 멎음 / 첫 줄어듦 | 새 멎음 / 첫 줄어듦 | 새: 멎음이 앞인가 |'); o.append('|---|---|---|---|')
    cnt = tot = 0
    for nm in NAMES:
        sb = stop_vs_depart(RB[nm]['ev']) if nm in RB else (None, None)
        sn = stop_vs_depart(RN[nm]['ev']) if nm in RN else (None, None)
        ahead = (sn[0] is not None and sn[1] is not None and sn[0] < sn[1])
        if sn[1] is not None: tot += 1; cnt += 1 if ahead else 0
        o.append('| %s | %s / %s | %s / %s | %s |' % (nm, sb[0], sb[1], sn[0], sn[1], '앞' if ahead else ('줄어듦 없음' if sn[1] is None else '아님')))
    o.append('\n새 판: 멎음이 첫 줄어듦보다 앞인 마을 %d / %d(줄어듦이 있는 마을 가운데)' % (cnt, tot))
    open(OUT, 'w').write('\n'.join(o) + '\n'); print('\n'.join(o))
main()
