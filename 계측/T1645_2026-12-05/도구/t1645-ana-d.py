# T1645 덧붙임 하나 · 할 일 1 — ⓓ(창 k 날 안 가장 큰 내림) 여유분을 k 를 훑어 셈 + 마을마다 뜻밖의 차의 하루 평균(치우침)
#   python3 -I t1645-ana-d.py <raw 폴더> <표 .md>
#   k(오늘부터 앞 골까지 날 수)는 계측기에 없다(t19 가 골 날을 안 적는다) → k 를 30 ~ 365 로 훑는다. k = 365(한 해) = 지금 식(재현 검사).
import sys, os, json, statistics as st, importlib.util
here = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('ana', os.path.join(here, 't1645-ana.py'))
RAW, OUT = sys.argv[1], sys.argv[2]
NAMES = ['농촌9', '농촌14', '광산2', '농촌11', '농촌10', '농촌18', '농촌20']
SEEDS = [1020, 7, 42]
KS = [30, 60, 90, 120, 180, 270, 365]

def deepest_k(hx, lo, hi, k):
    """[lo, hi) 안에서 꼭대기 · 바닥이 k 날 안(바닥 날 − 꼭대기 날 ≤ k)인 가장 큰 내림 — 미끄러지는 창 최대(덱)."""
    from collections import deque
    dq, best = deque(), 0.0
    for t in range(lo, hi):
        if t not in hx: continue
        while dq and dq[0] < t - k: dq.popleft()
        if dq: best = max(best, hx[dq[0]] - hx[t])
        while dq and hx[dq[-1]] <= hx[t]: dq.pop()
        dq.append(t)
    return best

def village(rec, j):
    hx, prev, rows, xs = {}, None, [], []
    for i, day in enumerate(rec['days']):
        V = day['V']; d, x = V['d'][j], V['x'][j]
        if d is None or (prev is not None and d < prev): hx, prev = {}, None; continue
        if prev is not None and d > prev:
            for k in range(prev, d): hx[k] = x
            if d - prev == 1: xs.append(x - xprev)
        prev, xprev = d, x
        q, mw, t9d, t9n = V['q'][j], V['mw'][j], V['t9d'][j], V['t9n'][j]
        if q is None or t9d != d or not t9n: continue
        Y, S, H, fe = V['Y'][j], V['S'][j], V['H'][j], V['fe'][j]
        L = min(V['hL'][j], Y); w = L / Y; C = t9n
        base = max(0.0, S - mw); Dr = rec.get('Dr') or 0.0
        bk = {k: w * (deepest_k(hx, d - L, d, k) if L > 0 else 0) + (1 - w) * Dr for k in KS}
        rows.append(dict(i=i, d=d, fe=fe, q=q, base=base, C=C, den=H + 1, bk=bk))
    return rows, xs

def r_of(fe, q): return 1.0 if not (fe < q) else max(0.0, min(1.0, fe / q))
med = lambda a: st.median(a) if a else float('nan')
mean = lambda a: sum(a) / len(a) if a else float('nan')
f = lambda x, p=1: '–' if x != x else '%.*f' % (p, x)

pool, bias, chk = {}, {}, 0.0
for s in SEEDS:
    p = os.path.join(RAW, 'NEW_%d' % s, 'probe.json')
    if not os.path.exists(p): continue
    rec = json.load(open(p))
    for nm in NAMES:
        if nm not in rec['vil']: continue
        R, xs = village(rec, rec['vil'].index(nm))
        for e in R: chk = max(chk, abs(e['base'] + e['bk'][365] * e['C'] - e['q']) / max(1, e['q']))
        pool[(s, nm)] = R; bias[(s, nm)] = (mean(xs), len(xs), sum(xs))

o = ['# T1645 덧붙임 하나 · 할 일 1 — ⓓ 여유분(창 k 날 안 가장 큰 내림) · 치우침 표\n',
     '계측기에 골 날(k)이 없어 k 를 훑었다. 같은 날 · 같은 곳간에 식만 대 본 것(되먹임 없음). k = 365 = 지금 식 — 재현 상대 최대 차 %.5f.\n' % chk,
     '## 1. 여유분 가운데(날치/인 = buf × 마을 하루치 ÷ (집 사람+1)) · 문턱 높이 가운데 · 문 몫 평균 — 고비 일곱 × 시드 셋 전체\n',
     '| k(날) | 여유분 가운데 | k=365 대비 | 문턱 가운데 | 문 몫 평균 | 농촌20 여유분 가운데 | 농촌18 처음 80날 문 몫 |', '|' + '---|' * 7]
allR = [e for R in pool.values() for e in R]
b365 = med([e['bk'][365] * e['C'] / e['den'] for e in allR])
for k in KS:
    bm = med([e['bk'][k] * e['C'] / e['den'] for e in allR])
    hm = med([(e['base'] + e['bk'][k] * e['C']) / e['den'] for e in allR])
    rm = mean([r_of(e['fe'], e['base'] + e['bk'][k] * e['C']) for e in allR])
    r20 = med([e['bk'][k] * e['C'] / e['den'] for (s, nm), R in pool.items() if nm == '농촌20' for e in R])
    r18 = mean([r_of(e['fe'], e['base'] + e['bk'][k] * e['C']) for (s, nm), R in pool.items() if nm == '농촌18' for e in R if e['i'] < 80])
    o.append('| %d | %s | %s | %s | %s | %s | %s |' % (k, f(bm), f(bm / b365, 2) if b365 else '–', f(hm), f(rm, 3), f(r20), f(r18, 3)))
o.append('\n## 2. 마을 × 시드 여유분 가운데(날치/인) k 별\n')
o.append('| 시드 | 마을 | ' + ' | '.join('k=%d' % k for k in KS) + ' |'); o.append('|' + '---|' * (2 + len(KS)))
for (s, nm), R in pool.items():
    o.append('| %d | %s | ' % (s, nm) + ' | '.join(f(med([e['bk'][k] * e['C'] / e['den'] for e in R])) for k in KS) + ' |')
o.append('\n## 3. 치우침 — 뜻밖의 차(장부 x 줄)의 하루 평균(날치/날 · 마을 하루치 단위) · 0 이 아니면 앞날 장부가 한쪽으로 틀린다\n')
o.append('| 시드 | 마을 | 날 | 하루 평균 | 한 해(365)로 쌓으면 | 이력 전체 합 |'); o.append('|' + '---|' * 6)
for (s, nm), (m, n, tot) in bias.items():
    o.append('| %d | %s | %d | %s | %s | %s |' % (s, nm, n, f(m, 3), f(m * 365), f(tot)))
open(OUT, 'w').write('\n'.join(o) + '\n')
