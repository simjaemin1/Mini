import json, sqlite3, math
from PIL import Image, ImageDraw, ImageFont
F='/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc'
db=sqlite3.connect('/tmp/t2135-base320.db')
names={r[0]:r[1] for r in db.execute('select id,name from villages')}
byname={v:k for k,v in names.items()}
owner={}
for i,v,cx,cy in db.execute("select id,village_id,cx,cy from village_buildings where type='terr' order by id"):
    owner.setdefault((cx,cy),v)
hall={v:(cx,cy) for v,cx,cy in db.execute("select village_id,cx,cy from village_buildings where type='hall'")}
econ={r[0]:json.loads(r[1]) for r in db.execute('select id,econ_state from villages')}
OX,OY=409984,49984
bush={'어촌1':[(42603,75513,'T2146 뒤 판 · T2158 첫 판 눈총 덤불')]}
S=7; R=48
tiles=[]
for nm in ['광산1','임업2','농촌22','어촌1']:
    vid=byname[nm]; hx,hy=hall[vid]
    size=econ[vid]['land'].get('size',138)
    tr=math.sqrt(size*25/math.pi)  # 칸 단위 반경
    W=(2*R+1)*S
    im=Image.new('RGB',(W,W+40),(24,24,24)); d=ImageDraw.Draw(im)
    def P(cx,cy): return ((cx-hx+R)*S,(cy-hy+R)*S)
    mine={k for k,v in owner.items() if v==vid and abs(k[0]-hx)<=R and abs(k[1]-hy)<=R}
    others={k for k,v in owner.items() if v!=vid and abs(k[0]-hx)<=R and abs(k[1]-hy)<=R}
    outc=0
    for (x,y) in others:
        a=P(x,y); d.rectangle([a[0],a[1],a[0]+S-1,a[1]+S-1],fill=(45,55,45))
    for (x,y) in mine:
        a=P(x,y); inside=math.hypot(x-hx,y-hy)<=tr
        if not inside: outc+=1
        d.rectangle([a[0],a[1],a[0]+S-1,a[1]+S-1],fill=(70,95,70) if inside else (140,70,60))
    # 뒤 선 = 땅 칸 테두리(초록)
    for (x,y) in mine:
        a=P(x,y)
        if (x,y-1) not in mine: d.line([a[0],a[1],a[0]+S,a[1]],fill=(175,225,145),width=2)
        if (x+1,y) not in mine: d.line([a[0]+S,a[1],a[0]+S,a[1]+S],fill=(175,225,145),width=2)
        if (x,y+1) not in mine: d.line([a[0],a[1]+S,a[0]+S,a[1]+S],fill=(175,225,145),width=2)
        if (x-1,y) not in mine: d.line([a[0],a[1],a[0],a[1]+S],fill=(175,225,145),width=2)
    # 앞 선 = 원(호박색 점선)
    c=P(hx+0.5,hy+0.5)
    for k in range(0,72,2):
        t0=k/72*2*math.pi; t1=(k+1)/72*2*math.pi
        d.line([c[0]+math.cos(t0)*tr*S,c[1]+math.sin(t0)*tr*S,c[0]+math.cos(t1)*tr*S,c[1]+math.sin(t1)*tr*S],fill=(222,202,132),width=2)
    for (x,y,lab) in bush.get(nm,[]):
        cx,cy=(x)//32,(y)//32
        a=P(cx+0.5,cy+0.5); d.ellipse([a[0]-6,a[1]-6,a[0]+6,a[1]+6],outline=(255,60,60),width=3)
    f=ImageFont.truetype(F,15)
    tot=len([1 for k,v in owner.items() if v==vid])
    d.text((6,W+4),f'{nm} · 땅 칸 {tot} · 원 밖 땅 칸 {outc}(붉은 칸)',font=f,fill=(230,230,230))
    tiles.append(im)
W=tiles[0].width; H=tiles[0].height
out=Image.new('RGB',(W*2+10,H*2+80),(12,12,12)); d=ImageDraw.Draw(out)
for i,t in enumerate(tiles): out.paste(t,((i%2)*(W+10),(i//2)*(H+10)+50))
f=ImageFont.truetype(F,17)
d.text((8,6),'T2158 마을 땅 선 앞 ↔ 뒤 — 호박색 점선 = 앞(땅 반경 원 · 지움) · 초록 = 뒤(서버 땅 칸 테두리 · 화면 선 · 칸이 읽는 땅)',font=f,fill=(240,240,240))
d.text((8,28),'붉은 칸 = 원 밖이지만 서버 땅(앞에선 손님이 선 밖이라 믿음) · 붉은 동그라미 = 어촌1 눈총 덤불(원 밖 · 땅 안)',font=f,fill=(240,200,200))
out.save('/mnt/project-files/T2158/앞뒤-네마을-땅선.png')
print(out.size)
