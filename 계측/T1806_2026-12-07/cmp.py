import json,sys
def load(f):
    o={}
    for l in open(f):
        try: x=json.loads(l)
        except: continue
        o[x['d']]={k:x.get(k) for k in ('pop','fd','fdV','car','tl','tr','st7')}
    return o
a=load(sys.argv[1]); b=load(sys.argv[2])
n=0
for d in sorted(set(a)&set(b)):
    if a[d]!=b[d]:
        ks=[k for k in a[d] if a[d][k]!=b[d][k]]; print('DIFF day',d,ks); n+=1
        if n>3: break
print('days compared',len(set(a)&set(b)),'diff',n)
