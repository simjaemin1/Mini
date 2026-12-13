# T2124 표: python3 tab124.py <판 폴더(obs.b*.json)> [--json out] — 100날마다 사람 · 출생 · 옮겨 옴 · 죽음 갈래 · 떠남 · 마을 수 · 식량 날 · 집 빈 칸 · 도구 0 마을-날 · 출생 문 갈래
import json, glob, sys, statistics as st
D = sys.argv[1]
P, B, MV, T0, G, Z, M, FD = {}, {}, {}, {}, {}, {}, {}, {}
CUM = {}
for f in sorted(glob.glob(D + '/obs.b*.json'), key=lambda x: int(x.split('.b')[-1].split('.')[0])):
    d = json.load(open(f))
    for k, tgt in [('PP', P), ('B', B), ('MV', MV), ('T0', T0), ('G', G), ('Z', Z), ('M', M), ('FD', FD)]:
        for day, v in d.get(k, {}).items():
            if k in ('PP', 'M') and int(day) in tgt: continue   # 마디 경계 날은 앞 마디 것(뒤 마디 첫 날은 되살린 뒤 한 번 더 셈)
            tgt[int(day)] = v
    for v, c in d.get('CUM', {}).items():
        o = CUM.setdefault(v, {'born': 0, 'in': 0, 'out': 0, 'from': {}})
        for k in ('born', 'in', 'out'): o[k] += c[k]
        for a, n in c['from'].items(): o['from'][a] = o['from'].get(a, 0) + n
def tot(day, k): return sum((r.get(k) or 0) for r in M[day].values()) if day in M else None
out = []
last = max(P) if P else 0
for e in range(100, last + 1, 100):
    s = e - 100
    R = M.get(e, {})
    fdays = sorted(((r['fe'] or 0) / r['N'], n) for n, r in R.items() if r['N'] > 0 and r['fe'] is not None)
    row = dict(day=e, pop=P.get(e), born=sum(B.get(d, 0) for d in range(s + 1, e + 1)), moved=sum(MV.get(d, 0) for d in range(s + 1, e + 1)),
               fd=tot(e, 'fd'), old=tot(e, 'nat'), war=tot(e, 'war'), dead=tot(e, 'dead'), emig=tot(e, 'emig'),
               vil=sum(1 for r in R.values() if r['N'] > 0), empty=sum(1 for r in R.values() if r['N'] == 0),
               foodMed=round(st.median([x for x, _ in fdays]), 1) if fdays else None, foodLow5=[(round(x, 1), n) for x, n in fdays[:5]],
               houseEmpty=round(sum(max(0, r['h'] - r['N']) for r in R.values()), 1), houseFull=sum(1 for r in R.values() if r['N'] > 0 and r['N'] >= r['h'] - 0.5),
               tool0=sum(T0.get(d, 0) for d in range(s + 1, e + 1)), zeroFood=sum(Z.get(d, 0) for d in range(s + 1, e + 1)),
               gate={k: sum(G.get(d, {}).get(k, 0) for d in range(s + 1, e + 1)) for k in ('open', 'house', 'K', 'other', 'empty')})
    out.append(row)
for r in out:
    print(r['day'], 'pop', r['pop'], 'born', r['born'], 'moved', r['moved'], 'fd', r['fd'], 'old', r['old'], 'war', r['war'], 'emig', r['emig'], 'vil', r['vil'], 'empty', r['empty'], 'food med', r['foodMed'], 'low', r['foodLow5'][:3], 'houseEmpty', r['houseEmpty'], 'full', r['houseFull'], 'tool0', r['tool0'], 'Z', r['zeroFood'], 'gate', r['gate'])
if '--json' in sys.argv: json.dump(dict(rows=out, cum=CUM, last=last, M_last=M.get(max(M)) if M else None, M_all={k: M[k] for k in sorted(M)}), open(sys.argv[sys.argv.index('--json') + 1], 'w'), ensure_ascii=False)
