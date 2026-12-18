# ㉮ 임업2 날 691 첫 밤 넷(뒤 = 이 가지) — T2257 판틀 그대로 + 길 답 규칙
cd /home/user/Mini-fw
for k in 1 2 3 4; do
  rm -rf /tmp/t2262-a$k && timeout 1500 node 계측/T2262_2026-12-14/night3.js --day 691 --base /tmp/t2250-base691.db --guests 임업2 --outdir /tmp/t2262-a$k --cap 18 > /tmp/t2262-a$k.log 2>&1
  sleep 5
done
echo DONE
