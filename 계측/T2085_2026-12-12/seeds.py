# seeds.py <판 폴더...> — T2085 ① 시드 표: 판 JSON(rows · eight · fd) + 관찰기(t2085-obs: vd · low · dark · t1518)
import json, glob, sys, os
NM = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../T2082_2026-12-12/nightmin-0-400.json')))
WIN = {int(d) for d, v in NM.items() if v < -2}
for a in sys.argv[1:]:
  s = json.load(open([g for g in glob.glob(f'{a}/sbc-*.json') if 'fd-deaths' not in g][0])); fd = json.load(open(glob.glob(f'{a}/*fd-deaths.json')[0]))
  o = json.load(open(glob.glob(f'{a}/obs.*.json')[0])); ck = json.load(open(f'{a}/check.json'))['res']; c = list(ck.values())[0]
  R = {r[0]: r[1] for r in s['rows'] if isinstance(r[1], list)}
  P = lambda d: sum(R[d]) if d in R else None
  emptyAny = sum(1 for d, ps in R.items() for x in ps if x == 0)
  vd = o['vd']; last = max(r[0] for r in vd)
  L = [r for r in vd if r[0] == last]
  lj = sum(r[3] for r in L); n = sum(r[2] for r in L); wood = sum(r[5] for r in L); gate = sum(1 for r in L if r[6] > 0 and r[2] >= r[6])
  ljm = sum(r[3] for r in vd) / max(1, sum(r[2] for r in vd))
  darkW = sum(1 for r in o['dark'].values() if r['d'] in WIN)
  f01W = sum(1 for l in o['low'] if l[0] in WIN and l[2] < 0.1)
  print(json.dumps({'run': os.path.basename(a.rstrip('/')), 'pop100': P(100), 'pop365': P(365), 'pop400': P(400), 'starve': fd['fdDeadTot'], 'emptyEnd': s['empty'], 'emptyVilDays': emptyAny,
    'move': s['bodyExit']['walk'].get('move'), 'deadTot': s['deadTot'], 'froze': (o.get('t1518') or {}).get('froze'), 'darkWinter': darkW, 'f01Winter': f01W,
    'ljShare400': round(lj / max(1, n), 3), 'ljShareMean': round(ljm, 3), 'wood400': round(wood), 'gate400': gate, 'same': c.get('same'), 'econDay': c.get('econDay'), 'side': [c.get('sideDay'), c.get('sideFields')]}, ensure_ascii=False))
