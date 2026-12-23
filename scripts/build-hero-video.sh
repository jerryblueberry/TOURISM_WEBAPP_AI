#!/bin/sh
# Turns a raw clip into the home page hero files: silent, seamless loop, small enough for the web.
# Usage: FFMPEG=/path/to/ffmpeg sh scripts/build-hero-video.sh <clip> <seconds> <version>
# Then set HERO_VERSION in frontend/src/app/components/HeroVideo.js to the same version.
set -e
SRC="$1"
LEN="$2"
VER="$3"
FF="${FFMPEG:-ffmpeg}"
OUT="$(dirname "$0")/../frontend/public/hero-video"

# The last second fades into the first second, so the loop has no visible jump.
OFFSET=$(echo "$LEN - 2" | bc)
build() { # name, scale/crop filter, crf, max bitrate
  "$FF" -hide_banner -loglevel error -y -i "$SRC" -an -map_metadata -1 -filter_complex \
    "[0:v]$2:in_range=full:out_range=tv,fps=30,format=yuv420p,split[a][b];\
[a]trim=start=1:end=$LEN,setpts=PTS-STARTPTS[main];[b]trim=start=0:end=1,setpts=PTS-STARTPTS[head];\
[main][head]xfade=transition=fade:duration=1:offset=$OFFSET,format=yuv420p[v]" \
    -map "[v]" -c:v libx264 -profile:v high -preset slow -crf "$3" -maxrate "$4" -bufsize 6M \
    -color_range tv -movflags +faststart "$OUT/$1-$VER.mp4"
  "$FF" -hide_banner -loglevel error -y -i "$OUT/$1-$VER.mp4" -frames:v 1 -update 1 -c:v libwebp -quality 74 "$OUT/$1-$VER.webp"
}

build hero-wide "scale=1920:1080" 27 3M
build hero-tall "crop=ih*9/16:ih,scale=720:1280" 27 1800k
ls -la "$OUT"
