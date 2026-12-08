( for s in 1020 7 42; do echo "/tmp/t1935/n/l800.sh $s"; done; for p in "1020 off" "1020 on" "1020 fake" "7 off" "7 on" "7 fake"; do echo "/tmp/t1935/n/lab.sh $p"; done ) | xargs -P ${P:-1} -I{} bash -c "{}"
echo DONE > /tmp/t1935/n/all.done
