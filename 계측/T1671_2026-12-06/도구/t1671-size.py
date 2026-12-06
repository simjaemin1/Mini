# T1671 회부 ㉡ — 마을 크기(사람 수) ↔ 1인 순 흐름 (원자료 probe.json · 하루 닫힘 칸 L) · python3 -I t1671-size.py <probe.json> ...
import sys, json, re, statistics as st
def cat(sig):
    fn = sig.split('<')[0]
    if fn.startswith('tickTradeV2Steps'): return 'tstep'
    if re.match(r'(_caravanTrade|_homeDepositV2|_caravanStepV2|tickCaravansV2|_xz|basket)', fn) or 'tickCaravansV2' in sig or 'settleMarketsV2' in sig: return 'road'
    return 'x'
BINS = [(1, 8), (9, 16), (17, 32), (33, 64), (65, 10**6)]
for path in sys.argv[1:]:
    rec = json.load(open(path)); out = {b: [] for b in BINS}
    for j, nm in enumerate(rec['vil']):
        prev = None
        for day in rec['days']:
            V = day['V']; d = V['d'][j]
            if d is None: prev = None; continue
            L = V['L'][j]
            if L is not None and L['d'] == d and L['pC'] > 0 and prev is not None and d - prev == 1:
                n = V['n'][j]; nf = L['dS'] - L['farm'] + L['eat'] + L['rot']
                for b in BINS:
                    if b[0] <= n <= b[1]: out[b].append((nf / L['pC'], nf)); break
            prev = d
    print('## ' + path)
    print('| 사람 수 | 마을 날 수 | 1인 순 흐름 평균(하루치/인) | 가운데 | 마을 순 흐름 평균(식량/날) |'); print('|---|---|---|---|---|')
    for b in BINS:
        v = out[b]
        if v: print('| %d–%s | %d | %.3f | %.3f | %.1f |' % (b[0], '' if b[1] > 10**5 else b[1], len(v), sum(x for x, _ in v) / len(v), st.median([x for x, _ in v]), sum(y for _, y in v) / len(v)))
