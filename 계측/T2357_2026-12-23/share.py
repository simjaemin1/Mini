# T2357 — 광산 마을 일곱의 사람 · 광부 · 광부 몫 · 식량 날 · 캔 원석을 날마다 판끼리 견줌. python3 share.py <날,날…> <이름=폴더> …
import json, sys
DS = [int(x) for x in sys.argv[1].split(',')]; R = {}
for a in sys.argv[2:]:
    n, p = a.split('='); m = R[n] = {}
    for l in open(p + '/obs.jsonl'):
        o = json.loads(l)
        assert 'err' not in o, o
        if 'v' in o and 'N' in o: m.setdefault(o['d'], {})[o['v']] = o
print('| 날 | 판 | 광산 마을 사람 | 광부 | 광부 몫 % | 광부 0 인 마을 | 식량 30일 밑 · 18일 밑 마을-날(처음 ~) | 캔 원석 합(처음 ~) | 구리 · 주석 · 철 | 온 세계 사람 · 광부 |'); print('|' + '---|' * 10)
for d in DS:
    for n, m in R.items():
        if d not in m: continue
        a = [o for v, o in m[d].items() if v.startswith('광산')]; N = sum(o['N'] for o in a); M = sum(o['jobs'].get('miner', 0) for o in a)
        b3 = b18 = 0; ore = {}
        for q in m:
            if q > d: continue
            for v, o in m[q].items():
                if not v.startswith('광산'): continue
                f = o['fe'] / max(1, o['N']); b3 += f < 30; b18 += f < 18
                for k, x in (o.get('today') or {}).items(): ore[k] = ore.get(k, 0) + x
        print(f"| {d} | {n} | {N} | {M} | {100*M/N:.1f} | {sum(1 for o in a if not o['jobs'].get('miner'))}/7 | {b3} · {b18} | {sum(ore.values()):.1f} | {' · '.join('%.1f' % ore.get(k, 0) for k in ('copper','tin','iron'))} | {sum(o['N'] for o in m[d].values())} · {sum(o['jobs'].get('miner',0) for o in m[d].values())} |")
