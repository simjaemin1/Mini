# ㉮ 남은 둘(셋째 판은 상자 재시작에 끊김 → 다시) 뒤 ㉯ · ㉰
cd /home/user/Mini-fw
for k in 3 4; do
  rm -rf /tmp/t2262-a$k && timeout 1500 node 계측/T2262_2026-12-14/night3.js --day 691 --base /tmp/t2250-base691.db --guests 임업2 --outdir /tmp/t2262-a$k --cap 18 > /tmp/t2262-a$k.log 2>&1
  sleep 5
done
bash 계측/T2262_2026-12-14/chainB.sh
