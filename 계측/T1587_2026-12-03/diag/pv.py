import json,sys
# pv.py <idA> <idB> <index> — 두 판의 probe.jsonl 을 (날,프레임) 순으로 나란히
def load(i,ix):
    r=[]
    for l in open(f'/tmp/t1587-a/runs/{i}/probe.jsonl'):
        o=json.loads(l)
        if o.get('v')==ix: r.append(o)
    return r
a,b,ix=sys.argv[1],sys.argv[2],int(sys.argv[3])
skip={'res','v','db','tj','t731','rich','terr','pot','dry','mCl','mSt','claim','clearCrew','site','frontier','t1207','bxQ','tasks'}
for tag,i in (('A',a),('B',b)):
    print('==',tag,i)
    for o in load(i,ix): print(o['res'],o['f'],'d%d.%d'%(o['day'],o['df']),'tj%d/%d'%(o['tj'],o['t731']),{k:o[k] for k in o if k not in skip},o['tasks'])
