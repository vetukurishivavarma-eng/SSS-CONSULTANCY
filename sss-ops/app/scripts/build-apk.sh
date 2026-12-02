#!/bin/sh
# Local APK build. Needs JDK 17 (JAVA_HOME), ANDROID_HOME and the release keystore:
#   SSS_KEYSTORE=/path/sss-ops.keystore SSS_KEYSTORE_PASSWORD=... SSS_KEY_ALIAS=sss-ops sh scripts/build-apk.sh
set -e
cd "$(dirname "$0")/.."
npx expo prebuild --platform android --no-install
G=android/app/build.gradle
grep -q "sssRelease" $G || sed -i "s|    signingConfigs {|    signingConfigs {\n        sssRelease {\n            storeFile file(System.getenv('SSS_KEYSTORE'))\n            storePassword System.getenv('SSS_KEYSTORE_PASSWORD')\n            keyAlias System.getenv('SSS_KEY_ALIAS') ?: 'sss-ops'\n            keyPassword System.getenv('SSS_KEYSTORE_PASSWORD')\n        }|" $G
awk 'BEGIN{r=0} /buildTypes \{/{b=1} b&&/release \{/{r=1} r&&/signingConfig signingConfigs.debug/{sub(/signingConfigs.debug/,"signingConfigs.sssRelease");r=0} {print}' $G > $G.tmp && mv $G.tmp $G
cd android && ./gradlew assembleRelease --no-daemon --max-workers=1 -PreactNativeArchitectures=armeabi-v7a,arm64-v8a -Pexpo.useLegacyPackaging=true
ls -la app/build/outputs/apk/release/
