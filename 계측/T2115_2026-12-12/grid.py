import json
from PIL import Image, ImageDraw, ImageFont
d=json.load(open('run.json'))
S={s['f']:s for s in d['shots']}
OUT='/mnt/project-files/T2110/불빛_시안2/'
FP='/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc'
font=ImageFont.truetype(FP,22); small=ImageFont.truetype(FP,18)
names={'가_20m':'㉮ 한데 불 20 m','나_3m':'㉯ 한데 불 3 m','다_큰마을':'㉰ 마을 가운데(어촌1)'}
arms=[('끔','끔'),('작게','작게 =1'),('크게','크게 =2')]
W,H=640,480; CAP=56
def cap(dr,x,y,a,b):
    dr.text((x+8,y+4),a,fill='black',font=font); dr.text((x+8,y+31),b,fill='#444',font=small)
G=Image.new('RGB',(W*3,(H+CAP)*3),'white'); dr=ImageDraw.Draw(G)
for r,(sp,lab) in enumerate(names.items()):
    for c,(a,al) in enumerate(arms):
        f=f't2115-{sp}-{a}.png'; s=S[f]
        G.paste(Image.open(f).crop((160,0,1440,960) if sp=='가_20m' else (160,120,1440,1080)).resize((W,H)),(c*W,r*(H+CAP)+CAP))
        g=s['glow']; fc=s['fireClient']; lit=(fc.get('lit') if isinstance(fc,dict) else fc)
        b=(f"빛난 불 {g['lit']} · 지붕 아래 건너뜀 {g['n']-g['lit']} · R {g['R']}" if g else "꼬리표 끔 = 지금 화면") + (f" · 서버 불 lit={str(s['fireDb']['lit']).lower()}" if sp!='다_큰마을' else " · 화덕 2 = 지붕 아래")
        cap(dr,c*W,r*(H+CAP),f"{lab} · {al} · 하늘 {s['sky']} · 어둠 {s['dark']}",b)
G.save(OUT+'한눈에-세자리x세팔.png')
D=Image.new('RGB',(W*2,(H+CAP)*2),'white'); dd=ImageDraw.Draw(D)
for r,(a1,a2,lab) in enumerate([('작게','작게_문빛','작게 =1'),('크게','크게_문빛','크게 =2')]):
    for c,(a,t) in enumerate([(a1,'문 빛 끔'),(a2,'문 빛 켬')]):
        f=f't2115-다_큰마을-{a}.png'; s=S[f]; g=s['glow']
        D.paste(Image.open(f).crop((160,120,1440,1080)).resize((W,H)),(c*W,r*(H+CAP)+CAP))
        cap(dd,c*W,r*(H+CAP),f"㉰ {lab} · {t} · 하늘 {s['sky']}",f"문 칸 빛 {g['doors']} · 빛난 불 {g['lit']} · 지붕 아래 {g['n']-g['lit']} · R {g['R']}")
D.save(OUT+'한눈에-덧-문빛.png')
print('ok')
