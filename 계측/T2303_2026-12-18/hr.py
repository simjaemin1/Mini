import json,sys
for d in sys.argv[1:]:
    rows=[json.loads(l) for l in open(d+'/body.jsonl')]
    by={}
    for x in rows: by.setdefault(x['name'],[]).append(x)
    for n,v in sorted(by.items()):
        out=[]
        t0=v[0]['dayT']
        for x in v:
            out.append((round((x['dayT']-int(x['dayT']))*24,2),x['C'],x['hp'],x['thirst'],x['hunger'],int(x['indoor']),int(x['nearFire'])))
        # thirst per game hour
        print(d.split('/')[-1],n,'시각 C hp 갈증 허기 (매 6번째)')
        print(' ',out[::6])
