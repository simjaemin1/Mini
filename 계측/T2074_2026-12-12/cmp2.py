import json,subprocess,os,statistics as st
o=json.load(open('obs/real-1440.json'));g=[b for b in o['bodies'].values() if b['v']==2]
rows=[]
for b in g:
  n=b['nights'][-1]
  real=n['morn'] if n.get('done') else n['hpMin']   # 아침 전에 밖으로 나간 몸 = 밤 마지막 체력(마을 몸은 낮에 안 아묾)
  preN=max(0,round(b['dt']-n['dt']))
  env=dict(os.environ,T2070_WARM='0',T2074_HOUSE=f"{b['x']},{b['y']},{b['sh']}",T2074_DSHIFT='56',T1958_COLD_SHELTER='0',T2074_PRE=f'1056.15,0.92,{preN}' if os.environ.get('PRE','1')=='1' else '')
  out=subprocess.run(['node','t2074-bot.js','night2','0',str(n['t0']),str(n['ph0']),str(round(n['dt'])),'vil'],env=env,capture_output=True,text=True).stdout
  r=json.loads([l for l in out.splitlines() if l.startswith('{')][0])
  rows.append(dict(sh=b['sh'],wx=b['wx'],job=b['job'],real=real,done=bool(n.get('done')),pre=preN,hp0=n['hp0'],bot=r['morning'],botwx=r['wx'],minC=n['minC'],dt=round(n['dt']),ph0=n['ph0'],ph1=n['ph1']))
json.dump(rows,open('cmp2.json','w'))
def grp(f):
  s=[r for r in rows if f(r)]
  if not s: return 'n 0'
  d=[r['bot']-(r['real']-(r['hp0']-100)) for r in s]
  return f"n {len(s)} · 실제 아침 {st.median([r['real'] for r in s])} (최저 {min(r['real'] for r in s)}) · 봇 {st.median([r['bot'] for r in s])} (최저 {min(r['bot'] for r in s)}) · 차 가운데 {st.median(d):+} · 차 최대 {max(d,key=abs):+}"
print('PRE',os.environ.get('PRE','1'));print('all   ',grp(lambda r:True))
print('sh 1  ',grp(lambda r:r['sh']>=0.9999))
print('done  ',grp(lambda r:r['done']));print('sh<1  ',grp(lambda r:r['sh']<0.9999))
print('hp0<100',sum(1 for r in rows if r['hp0']<100),'wx>0',sum(1 for r in rows if r['wx']>0), 'dt range',min(r['dt'] for r in rows),max(r['dt'] for r in rows),'ph0',min(r['ph0'] for r in rows),max(r['ph0'] for r in rows))
