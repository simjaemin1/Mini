for job in "off 7" "fake 7" "df 7" "off 42" "fake 42" "df 42"; do
  while [ $(pgrep -fc "scripts/server-baseline-check.js") -ge 3 ]; do sleep 20; done
  /tmp/t1954/srv.sh $job & sleep 30
done; wait; echo DONE > /tmp/t1954/q.done
