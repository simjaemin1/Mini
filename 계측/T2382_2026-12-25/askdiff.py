# T2382 — asklog.js 자취 두 폴더(켬 · 끔)를 견준다: python3 askdiff.py <켬 폴더> <끔 폴더>
import sys,glob,collections as C
rd=lambda d:[l.rstrip('\n').split('\t') for l in open(glob.glob(d+'/*.tsv')[0]) if l.count('\t')>=8]
a,b=rd(sys.argv[1]),rd(sys.argv[2])
A=[tuple(r) for r in a if r[0]=='open'];B=[tuple(r) for r in b if r[0]=='open']
print('선 부탁 켬',len(A),'끔',len(B))
key=lambda r:(int(r[3]),r[4])
ca,cb=C.Counter(map(key,A)),C.Counter(map(key,B))
D={k:ca[k]-cb[k] for k in set(ca)|set(cb)}
up={k:v for k,v in D.items() if v>0};dn={k:v for k,v in D.items() if v<0}
print('늘어난 (마을,품목)',len(up),sum(up.values()),'줄어든',len(dn),sum(dn.values()))
print('품목별',C.Counter({i:0}) if 0 else dict((i,(sum(v for k,v in up.items() if k[1]==i),sum(v for k,v in dn.items() if k[1]==i))) for i in {k[1] for k in D if D[k]}))
print('큰 늘음',sorted(up.items(),key=lambda x:-x[1])[:10]);print('큰 줄음',sorted(dn.items(),key=lambda x:x[1])[:10])
# 날마다 누계 차
da,db=C.Counter(int(r[1]) for r in A),C.Counter(int(r[1]) for r in B)
c=0;tr=[]
for d in range(0,401):
    c+=da[d]-db[d]
    if da[d]!=db[d]: tr.append((d,da[d]-db[d],c))
print('누계 차 자취',tr)
sa,sb=set(A),set(B)
print('같은 줄',len(sa&sb),'켬만',len(sa-sb),'끔만',len(sb-sa))
print('마지막 갈린 줄'); 
for r in sorted(sa^sb,key=lambda r:int(r[1]))[-12:]: print('켬' if r in sa else '끔',r)
