#!/bin/bash
for f in t1407 band probe world farm t1449; do
 a=$(md5sum /root/t1566runs/main/lab-off-1020/$f.json | cut -d' ' -f1); b=$(md5sum /root/t1566runs/br/lab-off-1020/$f.json | cut -d' ' -f1)
 [ "$a" = "$b" ] && echo "$f.json 같음" || echo "$f.json 다름"
done
