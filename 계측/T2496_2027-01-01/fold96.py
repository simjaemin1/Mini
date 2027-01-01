import json,sys
D=sys.argv[1]  # T2495 판 폴더
from collections import defaultdict
for r in (1,2):
    g=[x for x in json.load(open(f'{D}/run-winter{r}/run.json'))['guests'] if x['vname']=='임업2'][0]
    S=g['segs']; c=defaultdict(float); n=defaultdict(int)
    hu=[(t,d['hu']) for t,d in g['sick']]
    H=lambda t:min(hu,key=lambda q:abs(q[0]-t))[1]
    for i,s in enumerate(S):
        a=s['start'];b=S[i+1]['start'] if i+1<len(S) else 3600;it=s['item'];q=s['guide']
        if '낚기' in it:k='낚기(찌 기다림·채기)'
        elif it.endswith('받으러 가기'):k='받으러 오가기'
        elif it.endswith('받기'):k='받기 단추'
        elif '굽' in it and '걸음' in q:k='불까지 걷기'
        elif '굽' in it:k='굽기 단추·기다림'
        elif '먹기' in it:k='먹기'
        elif '물가로 가기' in it and '마신' not in it:k='물가 걷기(먼 되돌아감)' if '아까' in it or ('걸음입' in q and int((q.split('으로 ')[1].split('걸음')[0]) if '으로 ' in q and q.split('으로 ')[1].split('걸음')[0].isdigit() else 0)>60) else '물가 걷기'
        elif '돌도끼' in it or '모닥불' in q and '걸어 두' not in q and '춥' not in q: k='도끼·불'
        elif '잔가지' in it or '풀 모' in it or '낚싯대' in it:
            k='굽는 동안 여벌 재료' if '낚싯대에 쓸' in q else '낚싯대(없어서)'
        elif '물 마' in it or '마신 물가' in it:k='물'
        elif '마을로 가기' in it:k='이웃 길'
        elif '쉼터' in it:k='추위'
        else:k=it
        c[k]+=b-a;n[k]+=1
    print('판',r,{k:(round(v/60,1),n[k]) for k,v in sorted(c.items(),key=lambda q:-q[1])})
    B=g['fish']['bites']; print(' 던짐',g['fish']['casts'],'입질',len(B),'낚음',sum(b.get('res')=='낚음' for b in B),'누름ms',sorted(b.get('press') or 0 for b in B)[len(B)//2], '더미',g['gain'])
    ct=g['casts']; ca=g['catches']; d=[b[0]-a[0] for a,b in zip(ca,ca[1:]) if b[0]-a[0]<60]; print(' 이어 낚은 사이 가운데',sorted(d)[len(d)//2], len(d))
    for t0,t1 in ((180,750),(750,1030),(1900,2500),(2500,3140)) if r==1 else ((180,740),(1450,1960),(1960,2600)): print('  ',t0//60,'~',t1//60,'분 허기',H(t0),'→',H(t1),'1분에',round((H(t1)-H(t0))/(t1-t0)*60,2))
