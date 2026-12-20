import json,sys
for d in sys.argv[1:]:
    r=json.load(open(d+'/run.json'))
    rows=[json.loads(l) for l in open(d+'/body.jsonl')]
    by={}
    for x in rows: by.setdefault(x['name'],[]).append(x)
    names=sorted(by)
    for gi,g in enumerate(r['guests']):
        v=by.get(names[gi],[]) if gi<len(names) else []
        down=[a for a in g.get('acts',[]) if any('쓰러' in s for s in a['acts'])]
        first=[x for x in v if x['hp']<100][:1]
        print(d.split('/')[-1],g.get('vname'),g.get('place'),'downs',g.get('downs'),down[:1],'end',g.get('endWhy'),'ms',g.get('ms'),
          '| minC',min((x['C'] for x in v if x['C'] is not None),default=None),'maxC',max((x['C'] for x in v if x['C'] is not None),default=None),'minhp',min((x['hp'] for x in v),default=None),'maxcold',max((x['cold'] for x in v),default=None),
          'thirst',(v[0]['thirst'],v[-1]['thirst']) if v else None,'first<100', (first[0]['dayPh'],first[0]['C']) if first else None, 'n',len(v))
