cd /home/user/bg
TMPDIR=/tmp/t2027s3/mk node scripts/server-baseline-check.js --make 계측/서버기준선_2026-12-09_bandit.json --seeds 1020,7,42 --days 400 --par 1 --vclock > /tmp/t2027s3/mk.out 2>&1; echo "rc=$?" >> /tmp/t2027s3/mk.out
