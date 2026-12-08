cd /home/user/Mini
for a in a d; do ( s=$(date +%s); SBC_HOOK=1 node scripts/t1308-long-run.js --resume /tmp/t1918/srv-$a > /tmp/t1918/srv-$a.out 2>&1; echo "EXIT $? $(( $(date +%s)-s ))s" >> /tmp/t1918/srv-$a.out ) & done; wait
