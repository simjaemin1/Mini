#!/usr/bin/env python3
"""Recorded-only analysis. No product code or experimental rule changes."""
import json,pathlib,collections,hashlib,gzip,sys
P=pathlib.Path(sys.argv[1] if len(sys.argv)>1 else '계측/T1700_2026-12-08')
def read(f):
 p=P/(f+'.jsonl');g=P/(f+'.jsonl.gz')
 text=p.read_text() if p.exists() else gzip.decompress(g.read_bytes()).decode() if g.exists() else ''
 return [json.loads(s) for s in text.splitlines()]
D=read('days'); F=json.loads((P/'final.json').read_text());E=read('departures')
# Econ tick observations use actual day argument; report the exact available interval.
D=[r for r in D if 1<=r['day']<=200]
assert len({(r['name'],r['day']) for r in D})==len(D)
assert len(D)==51*200 and len({r['name'] for r in D})==51
assert all(n==200 for n in collections.Counter(r['name'] for r in D).values())
assert {r['day'] for r in D}==set(range(1,201))
assert all(r['tracked'] for r in read('harvests'))
names=sorted({r['name'] for r in D}); affected={r['name'] for r in D if r['cells']>0 and r['bodyFarmers']==0}
rows=[]
for lo in range(1,201,10):
 A=[r for r in D if lo<=r['day']<lo+10];Z=[r for r in A if r['cells']>0 and r['bodyFarmers']==0]
 if A:rows.append({'first':lo,'last':min(200,lo+9),'villageDays':len(A),'bodyZeroVillageDays':len(Z),'villages':len({r['name']for r in Z}),'bodyZeroCellDays':sum(r['cells'] for r in Z),'econZeroVillageDays':sum(r['cells']>0 and r['econFarmers']==0 for r in A),'bothZeroVillageDays':sum(r['cells']>0 and r['econFarmers']==0 and r['bodyFarmers']==0 for r in A)})
coh=[c for c in F['cohorts'] if c['day']<=200];rem={c['id']:c for c in F['final'] if c.get('id')};cat=collections.Counter()
for c in coh:cat['harvested' if c['harvested'] and c.get('harvestDay',999)<=200 else ('ripe' if rem[c['id']]['ripe'] else 'unripe') if c['id'] in rem else 'missing']+=1
assert sum(cat.values())==len(coh)
# Fewer than 3 affected villages: detailed decision table is restricted to 농촌14.
S=[e for e in E if e['day']<=200 and (len(affected)>=3 or e['name']=='농촌14')]
gates=collections.Counter();flips=0;defined=0;precedence=0;unresolved=0;normal=0;famine=0;noFarmer=0
for e in S:
 t=e.get('trace') or {};gate=(t.get('gates') or ['outside_autoSwitch'])[-1];gates[str(gate)]+=1
 s=e.get('standing');rank=t.get('rank');kind=t.get('kind')
 e['counterfactual']={'status':'no_rank_precedence'}
 if not rank or kind not in ['famine_food_per_day','normal_100day_value']:
  precedence+=1;continue
 farm=next((v for j,v in rank if j=='farmer'),None)
 if farm is None:noFarmer+=1;e['counterfactual']={'status':'farmer_not_candidate'};continue
 if not s or s['ripe'] or s['unresolvedReady']:
  unresolved+=1;e['counterfactual']={'status':'zero_or_unknown_days_to_harvest'};continue
 bonus=s['futureFoodPerDay']
 if kind=='normal_100day_value':
  term=t.get('terms') or {};pw=(t.get('prices') or {}).get('food')
  if pw is None or not term.get('period'):unresolved+=1;continue
  bonus*=pw*term['period'];normal+=1
 else:famine+=1
 defined+=1;top=max(rank,key=lambda a:a[1]);flip=farm+bonus>top[1];flips+=flip
 e['counterfactual']={'status':'defined','baseFarm':farm,'bonus':bonus,'topJob':top[0],'top':top[1],'flip':flip,'scoreUnit':kind}
out={'coverage':{'rows':len(D),'names':len(names),'dayMin':min(r['day']for r in D),'dayMax':max(r['day']for r in D),'perVillage':dict(collections.Counter(r['name']for r in D))},'affected':sorted(affected),'windows':rows,'cohorts':{'total':len(coh),**cat},'departuresAll':len(E),'departuresAnalysed':len(S),'gateCounts':dict(gates),'counterfactual':{'defined':defined,'flips':flips,'percentDefined':100*flips/defined if defined else None,'observedFlipLowerBoundPercentAll':100*flips/len(S) if S else None,'precedenceNoRank':precedence,'farmerExcluded':noFarmer,'unresolved':unresolved,'normal':normal,'famine':famine},'cap':F['cap'],'simulationDay':F['day'],'counts':F['counts'],'matches':F['matches']}
(P/'table.json').write_text(json.dumps(out,ensure_ascii=False,indent=2));(P/'decisions-analysed.json.gz').write_bytes(gzip.compress(json.dumps(S,ensure_ascii=False,indent=1).encode(),mtime=0))
L=['| 날 | 관측 마을날 | 작물+몸농부0 | 마을 수 | 돌봄 몸 없는 칸날 | econ농부0 | 둘다0 |','|---|---:|---:|---:|---:|---:|---:|']
for r in rows:L.append('| '+f"{r['first']}–{r['last']} | {r['villageDays']} | {r['bodyZeroVillageDays']} | {r['villages']} | {r['bodyZeroCellDays']} | {r['econZeroVillageDays']} | {r['bothZeroVillageDays']} |")
(P/'10날표.md').write_text('\n'.join(L)+'\n')
print(json.dumps({k:out[k] for k in ['coverage','cohorts','departuresAll','gateCounts','counterfactual']},ensure_ascii=False))
