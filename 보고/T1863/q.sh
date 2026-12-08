cd /tmp/t1863
while read -r line; do
  while [ $(pgrep -fc "lab63[.]js") -ge 3 ]; do sleep 5; done
  (bash run63.sh $line &) ; sleep 3
done < $1
while pgrep -f "lab63[.]js" >/dev/null; do sleep 10; done
