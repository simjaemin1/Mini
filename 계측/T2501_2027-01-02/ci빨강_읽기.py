import json,re
bad=json.load(open('bad.json'))
for b in sorted(bad,key=lambda x:(x[0],x[1],x[2])):
    wf,num,a,con,br,sha,at,ev,jid,name,st=b
    if name.startswith('CI 문'): continue
    t=open(f'log-{num}-{a}-{jid}.txt').read().split('\n')
    cur='?';hit=[]
    for l in t:
        l=re.sub(r'^\S+Z ','',l)
        m=re.search(r'#####\s+(\S+)',l)
        if m: cur=m.group(1)
        if '✗' in l: hit.append((cur,l.strip()[:170]))
    d={}
    for c,l in hit: d.setdefault(c,[]).append(l)
    print(f'\n== {wf} {num}.{a} {con} {br[-8:]} {sha} {st} {name[:18]}')
    for c,ls in d.items():
        print('  ',c); [print('      ',x) for x in ls[:4]]
