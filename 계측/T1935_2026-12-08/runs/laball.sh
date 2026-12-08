for p in "1020 off" "1020 on" "1020 fake" "7 off" "7 on" "7 fake"; do echo $p; done | xargs -P 2 -L 1 /tmp/t1935/lab.sh
echo DONE > /tmp/t1935/lab.done
