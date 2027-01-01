import subprocess,json,csv,concurrent.futures as cf,os
R='repos/simjaemin1/Mini'
def gh(*a,raw=False):
    for _ in range(3):
        r=subprocess.run(['gh','api',*a],capture_output=True)
        if r.returncode==0: return r.stdout.decode('utf8','replace') if raw else json.loads(r.stdout)
    return None
rows=[l.rstrip('\n').split('\t') for l in open('runs.tsv')]
todo=[]
for r in rows:
    wf,id,num,att,st,con=r[:6]
    for a in range(1,int(att)+1):
        if a<int(att) or con in('failure','cancelled'): todo.append((r,a))
def f(t):
    r,a=t; out=[]
    for p in(1,2):
        j=gh(f'{R}/actions/runs/{r[1]}/attempts/{a}/jobs?per_page=100&page={p}')
        if not j: break
        out+=j['jobs']
        if len(j['jobs'])<100: break
    bad=[(x['id'],x['name'],x['started_at']) for x in out if x['conclusion']=='failure']
    for i,n,s in bad:
        L=gh(f'{R}/actions/jobs/{i}/logs',raw=True)
        open(f'log-{r[2]}-{a}-{i}.txt','w').write(L or 'NOLOG')
    return [(r[0],r[2],a,r[5],r[6],r[7],r[8],r[9],*b) for b in bad]
with cf.ThreadPoolExecutor(8) as ex: res=[y for x in ex.map(f,todo) for y in x]
json.dump(res,open('bad.json','w'),ensure_ascii=False)
for x in sorted(res,key=lambda x:x[1]): print(*x,sep='\t')
