# Renders dice, symbols of the six, their embers and the icon into the app. usage: make.sh WORK_DIR
# PYTHON must have bpy, numpy, scipy and pillow. About half an hour on four cores.
set -e
here=$(cd "$(dirname "$0")" && pwd); work=$1; py=${PYTHON:-python3}; mkdir -p "$work"
"$py" "$here/skull.py" "$work" & "$py" "$here/goat.py" "$work" & wait
for skin in flesh bone iron brass obsidian marble plague lapis ember trench relic sultan serpent spikes thorns fangs gore hide altar brimstone poison fire; do
  "$py" "$here/faces.py" -- "$work/f-$skin.png" $skin 220 14
  "$py" "$here/faces.py" -- "$work/b-$skin.png" $skin 220 14 blank
done
for skin in marble ember; do "$py" "$here/faces.py" -- "$work/ic-$skin-die.png" $skin 1024 24 skull,5,3 cube; done
for of in gore poison; do "$py" "$here/faces.py" -- "$work/$of-coat.png" $of 240 14 blank,blank,blank,blank; done
"$py" "$here/coat.py" "$work" "$here/../../app"
"$py" "$here/pack.py" "$work" "$here/../../app"
"$py" "$here/contrast.py" "$here/../../app" # once: only on pictures just packed
"$py" "$here/samples.py" "$here/../../app"
"$py" "$here/pips.py" "$here/../../app/pieces/carved"
"$py" "$here/cut.py" "$here/../../app/pieces/cut.webp"
