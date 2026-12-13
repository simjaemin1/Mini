# T2124 마을 표: python3 vil124.py <끔 폴더> <켬 폴더> [날] — 켬에서 끔보다 사람이 적은 마을: 굶어 · 늙어 · 싸움 · 떠난 수(_emigTot) · 옮겨 간 수 · 받은 마을 · 식량 날 가장 낮은 날
import json, glob, sys
def load(D):
    M, CUM = {}, {}
    for f in sorted(glob.glob(D + '/obs.b*.json'), key=lambda x: int(x.split('.b')[-1].split('.')[0])):
        d = json.load(open(f))
        for day, v in d.get('M', {}).items():
            if int(day) not in M: M[int(day)] = v
        for v, c in d.get('CUM', {}).items():
            o = CUM.setdefault(v, {'born': 0, 'in': 0, 'out': 0, 'from': {}})
            for k in ('born', 'in', 'out'): o[k] += c[k]
            for a, n in c['from'].items(): o['from'][a] = o['from'].get(a, 0) + n
    return M, CUM
Mo, Co = load(sys.argv[1]); Mn, Cn = load(sys.argv[2])
day = int(sys.argv[3]) if len(sys.argv) > 3 else min(max(Mo), max(Mn))
to = {}
for dst, c in Cn.items():
    for src, n in c['from'].items(): to.setdefault(src, {})[dst] = to.get(src, {}).get(dst, 0) + n
rows = []
for v, r in Mn[day].items():
    o = Mo[day].get(v)
    if not o or r['N'] >= o['N']: continue
    low = min(((x[v]['fe'] or 0) / x[v]['N'], d) for d, x in Mn.items() if d <= day and v in x and x[v]['N'] > 0 and x[v]['fe'] is not None)
    rows.append(dict(v=v, off=o['N'], on=r['N'], fd=r['fd'], old=r['nat'], war=r['war'], emig=r['emig'], out=Cn.get(v, {}).get('out', 0), inn=Cn.get(v, {}).get('in', 0), born=Cn.get(v, {}).get('born', 0),
                     to=sorted(to.get(v, {}).items(), key=lambda x: -x[1])[:3], lowFood=(round(low[0], 1), low[1]), offFd=o['fd'], offWar=o['war'], offEmig=o['emig']))
rows.sort(key=lambda x: x['on'] - x['off'])
print('날', day, '· 켬에서 준 마을', len(rows))
for r in rows: print(r)
if '--json' in sys.argv: json.dump(dict(day=day, rows=rows), open(sys.argv[sys.argv.index('--json') + 1], 'w'), ensure_ascii=False, indent=1)
