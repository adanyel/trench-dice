# Turns the three renders into the two pictures the app loads. usage: pack.sh RENDERS OUT_DIR
set -e
magick "$1/fire.png" -background black -flatten -sampling-factor 4:2:0 -quality 80 -strip "$2/light.jpg"
magick \( "$1/cold.png" -background black -flatten -colorspace Gray \) \( "$1/cold.png" -alpha extract \) \( "$1/near.png" -alpha extract \) \
  -set colorspace sRGB -combine -sampling-factor 4:4:4 -quality 82 -strip "$2/shape.jpg"
