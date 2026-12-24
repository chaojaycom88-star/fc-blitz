#!/usr/bin/env bash
# APK 만들기. 우분투: apt install aapt apksigner zipalign dalvik-exchange android-sdk-platform-23 python3-pil
# 사용법: KEYSTORE=서명키.jks KEYPASS=비밀번호 android/build.sh <versionCode> <versionName> <결과.apk>
set -euo pipefail
CODE=$1 NAME=$2 OUT=$(realpath -m "$3")
A=$(cd "$(dirname "$0")" && pwd); R=$(dirname "$A"); B=$(mktemp -d); trap 'rm -rf "$B"' EXIT
JAR=${ANDROID_JAR:-/usr/lib/android-sdk/platforms/android-23/android.jar}
export _JAVA_OPTIONS= JAVA_TOOL_OPTIONS=
mkdir -p "$B"/{www,classes,stubs,res,gen}
cp -r "$R"/{index.html,css,fonts,js,vendor,art,icon.png,icon-mask.png,manifest.webmanifest} "$B/www/"
mkdir "$B/assets"; mv "$B/www" "$B/assets/www"
cp -r "$A/res/." "$B/res/"; "${PYTHON:-python3}" "$A/icons.py" "$R" "$B/res"
aapt2 compile --dir "$B/res" -o "$B/res.zip"
aapt2 link -o "$B/a.apk" -I "$JAR" --manifest "$A/AndroidManifest.xml" -A "$B/assets" -0 webp -0 woff2 -0 png \
  --min-sdk-version 24 --target-sdk-version 35 --version-code "$CODE" --version-name "$NAME" "$B/res.zip"
javac -nowarn -Xlint:-options -encoding UTF-8 -source 8 -target 8 -bootclasspath "$JAR" -d "$B/stubs" $(find "$A/stubs" -name '*.java')
javac -nowarn -Xlint:-options -encoding UTF-8 -source 8 -target 8 -bootclasspath "$JAR" -cp "$B/stubs" -d "$B/classes" $(find "$A/java" -name '*.java')
dalvik-exchange --dex --min-sdk-version=24 --output="$B/classes.dex" "$B/classes"
(cd "$B" && zip -q -j a.apk classes.dex)
zipalign -f -p 4 "$B/a.apk" "$B/b.apk"
apksigner sign --ks "$KEYSTORE" --ks-pass env:KEYPASS --min-sdk-version 24 --out "$OUT" "$B/b.apk"
rm -f "$OUT.idsig"; ls -l "$OUT"
