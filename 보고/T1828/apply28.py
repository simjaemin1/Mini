p='sim/economy-sim.js';s=open(p,encoding='utf8').read()
src=open('/home/user/Mini/sim/economy-sim.js',encoding='utf8').read()
old="  const sR = t1650Target(PF.at, R * PF.base, Math.max(PF.hi || 0, S + (matU + sapU) * keep));   // 값 비가 R* 인 곳간(그 위로는 값 비 < R*)\n"
assert s.count(old)==1
new=[l for l in src.split('\n') if 'T1828_SAP_FUTURE ? t1828Mem' in l][0]+'\n'
s=s.replace(old,new)
a=src.index('// ★★[T1828 계측 값');b=src.index('const T1672 = { SAP_R: 0.45 };')
anchor='const T1672 = { SAP_R: 0.45 };'
assert s.count(anchor)==1
s=s.replace(anchor,src[a:b]+anchor)
assert s.count("T1746_SAPLING_VALUE, t1746SapCap,")==1
s=s.replace("T1746_SAPLING_VALUE, t1746SapCap,","T1746_SAPLING_VALUE, t1746SapCap, T1828_SAP_FUTURE, t1828MatureDays, t1828Mem,")
open(p,'w',encoding='utf8').write(s)
