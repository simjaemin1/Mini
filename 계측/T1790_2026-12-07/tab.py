# T1790 표 — 서버 뜬 세계 날 1,000 → 1,130 · 팔(바탕 · ⓚ · ⓚ₂) · 50날 덩이(절대 날 · 마디가 본 날만)
#   python3 -I tab.py   (판 /tmp/t1790/{BASE,K,K2} · 마디 seg-*.json.t1738.json(날 줄) · seg-*.json.t1696.json(마을 장부))
import json, os, glob, collections as C
ARMS = [('바탕(+ⓕ+ⓡ)', 'BASE'), ('ⓚ', 'K'), ('ⓚ₂', 'K2')]
def daily(a):
    R = {}
    for f in sorted(glob.glob(f'/tmp/t1790/{a}/seg-*.json.t1738.json')):
        s = int(f.split('seg-')[1].split('.')[0])
        if s < 1000: continue
        o = json.load(open(f)); c = o['cols']
        for r in o['rows']:
            if r[0] > s: R[r[0]] = dict(zip(c, r))
    return R
def ledger(a):
    V = C.defaultdict(lambda: C.defaultdict(lambda: C.Counter())); END = C.defaultdict(dict)
    C0 = json.load(open('/tmp/t1790/cum1000.json'))   # 날 1,000 체크포인트 DB 의 마을 누계(_fdDeadTot · _natDeadTot · _deadTot · _emigTot)
    for f in sorted(glob.glob(f'/tmp/t1790/{a}/seg-*.json.t1696.json')):
        s = int(f.split('seg-')[1].split('.')[0])
        if s < 1000: continue
        o = json.load(open(f))
        for nm, L in o['ledger'].items():
            for b, B in enumerate(L.get('blk') or []):
                if not B: continue
                n = sum(1 for d in range(b * 50 + 1, b * 50 + 51) if d > s and d < len(L['pop']) and L['pop'][d] is not None)
                if not n: continue
                Y = V[nm][b]; Y['n'] += n; Y['fds'] += B['foodDaySum']; Y['born'] += B['born']; Y['pd'] += B['pd']
                if B.get('cum') and (s, b) >= Y.get('_ck', (0, 0)): Y['_ck'] = (s, b); END[nm][b] = B['cum']   # 덩이 끝 누계(뒤 마디가 이김 · 누계는 저장에 실려 이어진다)
    for nm, B in V.items():
        prev = C0.get(nm, [0, 0, 0, 0])
        for b in sorted(B):
            e = END[nm].get(b)
            if e: B[b]['emig'] = e[3] - prev[3]; B[b]['fd'] = e[0] - prev[0]; prev = e
            del B[b]['_ck']
    return V
def q(a, p):
    b = sorted(x for x in a if x == x)
    if not b: return float('nan')
    i = (len(b) - 1) * p; lo = int(i); return b[lo] + (b[min(lo + 1, len(b) - 1)] - b[lo]) * (i - lo)
print('| 팔 | 덩이(날) | 본 날 | 사람(끝) | 출생 | 굶어 죽음 | 굶는 사람 있던 마을-날 | 떠남 | 땔감 모자란 마을-날 | 곳간 날치 세계 · 아래 사분위 · 가운데 | 식량 일꾼 · 나무꾼 · 그 밖(끝) | 출생 0 인 마을-덩이 |')
print('|---|---|---|---|---|---|---|---|---|---|---|---|')
TOP = {}
for name, a in ARMS:
    if not os.path.isdir(f'/tmp/t1790/{a}'): continue
    R = daily(a); V = ledger(a)
    if not R: continue
    ds = sorted(R); prev = R[ds[0]]
    for b in sorted({(d - 1) // 50 for d in ds}):
        rr = [R[d] for d in ds if (d - 1) // 50 == b and d > 1000]
        if not rr: continue
        last = rr[-1]; p0 = R.get(rr[0]['d'] - 1, rr[0])
        born = sum(r['born'] or 0 for r in rr if r['born'] is not None)
        xs = [Y['fds'] / Y['n'] for nm, B in V.items() for bb, Y in B.items() if bb == b and Y['n']]
        z = sum(1 for nm, B in V.items() if b in B and B[b]['n'] and B[b]['pd'] > 0 and B[b]['born'] == 0); nz = sum(1 for nm, B in V.items() if b in B and B[b]['n'] and B[b]['pd'] > 0)
        print(f"| {name} | {b*50+1} ~ {b*50+50} | {len(rr)} | {last['pop']:,} | {born} | {last['fdTot'] - p0['fdTot']} | {sum(r['starveV'] for r in rr)} | {last['emigTot'] - p0['emigTot']} | {sum(r['fuelShortV'] for r in rr)} | {sum(r['foodDays'] for r in rr)/len(rr):.1f} · {q(xs, .25):.1f} · {q(xs, .5):.1f} | {last['jFood']:,} · {last['jLumber']:,} · {last['jOther']:,} | {z} / {nz} |")
        TOP[(name, b)] = sorted(((Y['emig'], nm, Y['born'], Y['fds'] / Y['n'] if Y['n'] else 0) for nm, B in V.items() for bb, Y in B.items() if bb == b and Y['emig'] > 0), reverse=True)[:5]
print('\n덩이마다 떠남이 가장 많은 다섯 마을(떠남 · 같은 덩이 출생 · 곳간 날치):\n')
for (name, b), L in TOP.items():
    print(f"- {name} {b*50+1} ~ {b*50+50}: " + ' · '.join(f'{nm} {e}(출생 {bn} · 날치 {fd:.0f})' for e, nm, bn, fd in L))
