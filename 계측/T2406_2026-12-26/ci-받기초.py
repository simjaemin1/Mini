import json,glob,datetime as D,collections,re
P=lambda s:D.datetime.fromisoformat(s.replace('Z','+00:00'))
J=collections.defaultdict(list);seen=set();ck=collections.Counter();lg=[]
ok=[];hang=[]
for f in glob.glob('/tmp/ci/raw/*'):
  for l in open(f):
    j=json.loads(l)
    if j['id'] in seen: continue
    seen.add(j['id'])
    n=re.sub(r' \d+/\d+','',j['name'])
    tot=0;co=None
    for s in j['steps']:
      if s[2] and s[3]:
        d=(P(s[3])-P(s[2])).total_seconds(); tot+=d
        if 'checkout' in s[0] and not s[0].startswith('Post'):
          co=d; (ok if s[1]=='success' else hang).append((d,j['name'],j['started_at']))
        if '이 조각 몫 차례로' in s[0] and d>50: lg.append((d,s[1],j['name'],j['id']))
    if j['conclusion'] in('success','failure') and co: J[n].append(tot)
ok.sort(); print('jobs',len(seen),'checkout ok',len(ok),'p50',ok[len(ok)//2][0],'p99',ok[int(.99*len(ok))][0],'top',[x[0] for x in ok[-8:]])
print('hang>500',[x for x in hang if x[0]>500])
for k,v in J.items(): v.sort(); print(k,len(v),'p50',v[len(v)//2],'max',v[-3:])
lg.sort(reverse=True); print(len(lg),lg[:8]); open('/tmp/ci/longjobs.txt','w').write('\n'.join(sorted({str(x[3]) for x in lg}))+'\n')
