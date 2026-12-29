# finished face -> moving hair (long-haired women) -> shape keys -> phone size -> packed file
cd /home/claude/w; R=/home/claude/swipe-left-to-survive
for i in "$@";do
 s=ch/$i.clean.glb;[ -f $s ]||s=ch/$i.raw.glb
 [ $i = mia ] && s=ch/mia.jaw.glb
 case $i in jade|chloe|ivy_mercer|camila_reyes|christy|mia) python3 $R/test/tools/hair/slts_body_hair.py $i $s pk/$i.h.glb >/dev/null; npx gltfpack -i pk/$i.h.glb -o pk/$i.u.glb -noq -kn -km -ke -si 1 && mv pk/$i.u.glb pk/$i.h.glb;; *) cp $s pk/$i.h.glb;; esac
 python3 fc/expr.py $i pk/$i.h.glb pk/$i.e.glb && python3 fc/slim.py pk/$i.e.glb pk/$i.s.glb 3072 >/dev/null && npx gltfpack -i pk/$i.s.glb -o /tmp/sr/e_$i.glb -cc -kn -km -vtf -ke; rm -f pk/$i.e.glb pk/$i.s.glb
done
