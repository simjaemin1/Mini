# T2149 덧 — 궤주 문 표(끔 대조 판 · t2149-rout-hook) · 싸움마다 rout 줄 → 바로 뒤 battle 줄과 짝
import json, glob, sys, statistics as S, collections
ev = []
for f in sorted(glob.glob(sys.argv[1] + '/w-*.jsonl')):
    for l in open(f):
        try: ev.append(json.loads(l))
        except Exception: pass
pairs = []; last = None; seen = set()
for e in ev:
    if e['k'] == 'rout': last = e
    elif e['k'] == 'battle':
        key = (e['day'], e['id'], e['atk'])
        if key in seen: continue
        seen.add(key)
        if last and last.get('start') and last['start']['A'] == e['res']['atkStart'] and last['start']['B'] == e['res']['defStart']: pairs.append((e, last))
        last = None
T = ['base', 'odds', 'contag', 'champ', 'relcas', 'abs', 'commit', 'wound', 'form', 'broken']
rows = []
for b, r in pairs:
    A, B = r['A'], r['B']; f0 = A['first'][0] if A['first'] else None
    neg = min(((k, f0[k]) for k in T if k != 'base' and f0[k] < 0), key=lambda x: x[1], default=(None, 0)) if f0 else (None, 0)
    rows.append(dict(day=b['day'], atk=b['atk'], df=b['def'], win=b['atkWin'], aS=r['start']['A'], bS=r['start']['B'], aBreak=A['nBreak'], bBreak=B['nBreak'],
        firstType=f0 and f0['type'], firstTgt=f0 and f0['tgt'], firstNeg=neg[0], firstNegV=neg[1], firstFN=f0 and f0['fN'], firstEN=f0 and f0['eN'],
        aAvg=A['avg'], aContagShare=(sum(1 for x in A['first'] if x['contag'] < 0) / max(1, len(A['first']))), army=A['army'], bMinT=B['minT'], bMinAt=B['minAt']))
out = dict(n=len(rows), rows=rows)
if rows:
    out['firstNeg'] = collections.Counter(r['firstNeg'] for r in rows).most_common()
    out['firstType'] = collections.Counter(r['firstType'] for r in rows).most_common()
    out['aAvg'] = {k: round(S.mean(r['aAvg'][k] for r in rows if r['aAvg']), 3) for k in T + ['tgt', 'fN', 'eN']}
    out['bBreakTot'] = sum(r['bBreak'] for r in rows); out['bMinT'] = dict(min=min(r['bMinT'] for r in rows if r['bMinT'] is not None), med=S.median(r['bMinT'] for r in rows if r['bMinT'] is not None))
    bm = [r['bMinAt'] for r in rows if r['bMinAt']]
    out['bMinAtAvg'] = {k: round(S.mean(x[k] for x in bm), 3) for k in T + ['tgt', 'fN', 'eN']}
    out['army'] = collections.Counter(r['army'] for r in rows).most_common(5)
json.dump(out, open(sys.argv[2], 'w'), ensure_ascii=False, indent=0)
print({k: v for k, v in out.items() if k != 'rows'})
for r in rows[:40]: print(r['day'], r['atk'], '→', r['df'], 'W' if r['win'] else 'L', r['aS'], r['bS'], '공꺾임', r['aBreak'], '방꺾임', r['bBreak'], '첫', r['firstType'], r['firstTgt'], r['firstNeg'], r['firstNegV'], 'fN/eN', r['firstFN'], r['firstEN'], '방 최저', r['bMinT'])
