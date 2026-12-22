import json,collections
def q(a,p): a=sorted(x for x in a if x is not None); return a[int((len(a)-1)*p)] if a else None
for n in ['old','new']:
    d=json.load(open(f'/mnt/project-files/T2336/{n}-run.json'))
    for g in d['guests']:
        if g.get('err'): print(n,g['vname'],g['err']); continue
        f=g.get('fish') or {}; b=f.get('bites',[]); r=collections.Counter(x.get('res','모름') for x in b)
        hit=r['낚음']+r['빈바늘']
        print('|',n,'|',g['vname'],'|',f.get('casts'),'|',f.get('early'),'|',len(b),'|',hit,'|',round(100*hit/max(1,len(b))),'|',dict(r),'|',q([x['got'] for x in b],.5),'|',q([x.get('seen') for x in b],.5),'|',q([x.get('press') for x in b],.5),'|',len(g.get('catches',[])),len(g.get('casts',[])),'| 먹기',g['ms'].get('먹기'),'| 허기',min([x['hunger'] for x in g['gauges'] if x['hunger'] is not None] or [None]),g['end']['hunger'],'|')
