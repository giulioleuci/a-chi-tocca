#!/bin/sh
# Regenerates docs/screenshots from the app installed on a running Android emulator.
# It erases the app's data to start from the sample classes, so it refuses to run on a real phone.
set -e
PKG=app.p44ee750ce71949eb8a36593424212f87
OUT=$(cd "$(dirname "$0")" && pwd)/screenshots

[ "$(adb shell getprop ro.boot.qemu | tr -d '\r')" = 1 ] || { echo "Not an emulator: stopping." >&2; exit 1; }

# Taps the first element whose text or description is exactly $1 (or starts with $1 when $2 is "prefix").
tap() {
  end='"'
  [ "$2" = prefix ] && end=''
  for try in 1 2 3 4 5; do
    adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1 || true
    box=$(adb exec-out cat /sdcard/ui.xml | tr '>' '\n' | grep -m1 -E "(text|content-desc)=\"$1$end" |
      sed -E 's/.*bounds="\[([0-9]+),([0-9]+)\]\[([0-9]+),([0-9]+)\]".*/\1 \2 \3 \4/') || true
    [ -n "$box" ] && break
    sleep 2
  done
  [ -n "$box" ] || { echo "Not on screen: $1" >&2; exit 1; }
  # shellcheck disable=SC2086
  set -- $box
  adb shell input tap $((($1 + $3) / 2)) $((($2 + $4) / 2))
  sleep 2
}

shot() {
  sleep 1
  adb exec-out screencap -p >"$OUT/$1.png"
  command -v magick >/dev/null && magick "$OUT/$1.png" -resize 540x -strip "$OUT/$1.png"
  echo "$1.png"
}

# A status bar that looks the same every time.
demo() { adb shell am broadcast -a com.android.systemui.demo -e command "$@" >/dev/null; }
adb shell settings put global sysui_demo_allowed 1
demo enter
demo clock -e hhmm 0930
demo battery -e level 100 -e plugged false
demo notifications -e visible false

adb shell pm clear $PKG >/dev/null
adb shell monkey -p $PKG -c android.intent.category.LAUNCHER 1 >/dev/null 2>&1
sleep 6
shot home
tap '3A' prefix
shot estrai
tap 'Estrai'
sleep 2
shot estratto
tap 'Annulla estrazione'
tap 'Forma gruppi'
shot gruppi
tap 'Storico'
tap 'Attesa'
shot attesa
tap 'Giri'
shot giri
# Settings open from the home: restart, since the Home tab returns to the page it was on.
adb shell am force-stop $PKG
adb shell monkey -p $PKG -c android.intent.category.LAUNCHER 1 >/dev/null 2>&1
sleep 6
tap 'Impostazioni'
shot impostazioni
demo exit
