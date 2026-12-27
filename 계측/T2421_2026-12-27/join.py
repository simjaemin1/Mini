# T2421(T2382 것 그대로 · 길만) — 시드별로 --make 한 파일 셋(/home/user/t2421w/base/s<시드>.json)을 한 파일로 모으고(-w) 옛 정본과 잎마다 견준다. 저장소 뿌리에서 돌린다. 수는 안 만진다.
import json,sys
old=json.load(open('./계측/서버기준선_2026-12-25_paymin1.json'))
P={s:json.load(open(f'/home/user/t2421w/base/s{s}.json')) for s in ('1020','7','42')}
b=dict(P['1020']);print('머리 열쇠 다름:',set(b)^set(old))
for s in P:
    for k in b:
        if k not in('byseed','sec','seeds','how','made') and P[s][k]!=b[k]: print('시드끼리 다름',s,k,P[s][k],b[k])
b['seeds']=[1020,7,42];b['sec']=sum(p['sec'] for p in P.values())
b['byseed']={s:P[s]['byseed'][s] for s in ('7','42','1020')}
out='계측/서버기준선_2026-12-27_payunit.json'
b['how']=f"node scripts/server-baseline-check.js --make {out} --days 400 --seeds 1020,7,42 --vclock (T2421: 시드마다 따로 --seeds <s> 로 구워 byseed 를 한 파일로 모음 · T2310 · T2382 와 같은 길 · 수 무변)"
def fl(x,p=''):
    if isinstance(x,dict):
        for k in x: yield from fl(x[k],p+'/'+k)
    elif isinstance(x,list) and x and isinstance(x[0],(list,dict)):
        for i,y in enumerate(x): yield p+f'[{i}]',json.dumps(y)
    else: yield p,json.dumps(x,ensure_ascii=False)
A,B=dict(fl(old)),dict(fl(b))
print('잎',len(A),len(B));
for k in sorted(set(A)|set(B)):
    if A.get(k)!=B.get(k): print(k,'|',(A.get(k)or'')[:160],'→',(B.get(k)or'')[:160])
if '-w' in sys.argv:
    t=open('./계측/서버기준선_2026-12-25_paymin1.json').read()
    open('./'+out,'w').write(json.dumps(b,ensure_ascii=False,separators=(',',':'))+('\n' if t.endswith('\n') else ''))
    print('씀',len(t))
