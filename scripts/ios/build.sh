#!/bin/bash
# Builds the app for the simulated devices of .github/workflows/ios.yml.
#   keys    prints the names under which the builds are kept
#   native  everything but our own code, which takes a Mac 17 minutes
#   app     puts today's code into that, on any computer
set -euo pipefail

short() { shasum -a 256 | cut -c1-20; }

case "$1" in
  keys)
    native="$({
      npx fingerprint fingerprint:generate --platform ios | jq -er .hash
      git ls-files -s app.json scripts/ios/build.sh
    } | short)"
    app="$({
      git ls-files -s -- . ':!scripts' ':!tests' ':!.github' ':!supabase' ':!.eas' ':!.claude' ':!*.md' ':!todo.txt'
      git ls-files -s scripts/ios/build.sh scripts/lessons.js
    } | short)"
    echo "native=ios-native-$native"
    echo "app=ios-app-$app"
    ;;

  native)
    npx expo prebuild --platform ios
    xcodebuild -workspace ios/NumBlitz.xcworkspace -scheme NumBlitz \
      -configuration Release -sdk iphonesimulator \
      -destination 'generic/platform=iOS Simulator' \
      -derivedDataPath build/derived ARCHS=arm64 COMPILER_INDEX_STORE_ENABLE=NO \
      build > build.log 2>&1 || { grep -E "error:|error " build.log | head -40; tail -60 build.log; exit 1; }
    mkdir -p build/native
    mv build/derived/Build/Products/Release-iphonesimulator/NumBlitz.app build/native/
    ;;

  app)
    EXPO_PUBLIC_SUPABASE_API_KEY="$(jq -r .build.production.env.EXPO_PUBLIC_SUPABASE_API_KEY eas.json)"
    export EXPO_PUBLIC_SUPABASE_API_KEY
    rm -rf build/NumBlitz.app build/update
    cp -R build/native/NumBlitz.app build/
    test -s build/NumBlitz.app/main.jsbundle
    rm build/NumBlitz.app/main.jsbundle
    npx expo export:embed --platform ios --dev false --minify false --bytecode --reset-cache \
      --entry-file node_modules/expo-router/entry.js \
      --bundle-output build/NumBlitz.app/main.jsbundle --assets-dest build/NumBlitz.app
    test -s build/NumBlitz.app/main.jsbundle
    # The same code once more, as an update that the test server can send.
    npx expo export --platform ios --output-dir build/update
    test -s build/update/metadata.json
    node scripts/lessons.js build/update/lessons.json
    python3 - build/NumBlitz.app/Expo.plist <<'PYTHON'
import plistlib, sys
with open(sys.argv[1], "rb") as file:
    settings = plistlib.load(file)
settings["EXUpdatesURL"] = "http://localhost:4010/updates"
with open(sys.argv[1], "wb") as file:
    plistlib.dump(settings, file)
PYTHON
    ;;
esac
