# python3 tab58.py <팔...> — T1958 겨울 표(/home/user/t1958/<팔>/obs): 밤 관찰기 + t1859-cold + t1655 날 줄
import json,sys,statistics as S
def med(a): return S.median(a) if a else '—'
NM={'offr':'끔(0.30 · 0.65)','h07s065':'곱 0.7 · 몫 0.65','h10s065':'곱 1.0 · 몫 0.65','h07s03':'곱 0.7 · 몫 0.3','h10s00':'곱 1.0 · 몫 0'}
BN=['불 꺼진 집(f < 0.01)','땔감 모자람(f < 0.5)','땔감 조금 모자람(f < 1)']
out=[];out2=[]
out.append('| 팔 | 집 칸 | 몸-밤 | 1단계 | 2단계 | 극단 | 잃은 HP 몸-밤 | 하룻밤 잃은 HP 가운데(잃은 밤) · 최대 | 아침 HP 가운데 · 가장 낮음 |')
out.append('|---|---|---|---|---|---|---|---|---|')
out2.append('| 팔 | 날 | 추위 죽음(_coldDeadTot) | 죽은 날 · 몇째 밤 | 겨울 끝 사람 | 굶어 죽음 | 나무꾼 하루 평균 | 통나무 재고(끝날) | 땔감 모자란 마을-날(f<1) |')
out2.append('|---|---|---|---|---|---|---|---|---|')
for a in sys.argv[1:]:
    D='/home/user/t1958/%s/obs/'%a
    j=json.load(open(D+'night-%s.json'%a))
    for i,b in enumerate(j['bin']):
        L=[x for x in b['lost'] if x>0]
        out.append('| %s | %s | %d | %d | %d | %d | %d | %s · %s | %s · %s |'%(NM.get(a,a),BN[i],b['nights'],b['st'][1],b['st'][2],b['st'][3],len(L),med(L),max(L) if L else 0,med(b['morn']),min(b['morn']) if b['morn'] else '—'))
    C=[json.loads(l) for l in open(D+'cold-k.jsonl')]
    cd0={};cd1={};lj=[];wood=0;short=0
    for x in C:
        s=0
        for r in x['r']:
            vid=r[0];cd=r[12] if len(r)>12 else 0
            cd0.setdefault(vid,cd);cd1[vid]=cd
            s+=r[8]
            if r[7] is not None and r[7]<1: short+=1
        lj.append(s)
    wood=sum((r[10] or 0) for r in C[-1]['r'])
    T=[json.loads(l) for l in open(D+'t1655-k-1020.days.jsonl')]
    f0={r[0]:r[5] for r in T[0]['rows']}; fd=sum(r[5]-f0.get(r[0],0) for r in T[-1]['rows'])   # 누계 칸 — 끝 − 처음
    N=sum(r[1] for r in T[-1]['rows'])
    cdead=sum(cd1[v]-cd0[v] for v in cd1)
    dl=' · '.join('%d(%d째)'%(d[0],d[2]) for d in j['deaths'][:8]) or '—'
    out2.append('| %s | %d ~ %d | %d | %s | %d | %d | %.0f | %.0f | %d |'%(NM.get(a,a),T[0]['day'],T[-1]['day'],cdead,dl,N,fd,sum(lj)/len(lj),wood,short))
print('\n'.join(out)+'\n\n'+'\n'.join(out2))
