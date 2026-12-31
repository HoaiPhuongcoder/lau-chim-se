node wild.js
i=0; for g in "fa tong1 suo3 shadow" "scatter suo5 dong" "tong5 tay" "wan bai tong2 zhong"; do i=$((i+1)); THR=1 SMP=${SMP:-28} python tile.py $g > lg$i 2>&1 & done; wait
for a in frame button bg; do THR=2 FH=1.345 python scene.py $a > ls_$a 2>&1 & done; wait; echo HET
i=0; for g in "Gfa Gtong1 Gsuo3" "Gsuo5 Gdong Gtay" "Gtong5 Gbai Gtong2" "Gwan Gzhong"; do i=$((i+1)); THR=1 SMP=${SMP:-28} python tile.py $g > lh$i 2>&1 & done; wait; echo VANG
