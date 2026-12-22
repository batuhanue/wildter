#!/bin/sh
# Builds godot/build/wildter.apk (signed). Needs the Godot 4.7 export templates and an Android SDK with build-tools.
# A store release sets ANDROID_KEYSTORE* to a private key; the default is the public side-load key.
set -e
cd "$(dirname "$0")/../.."
export GODOT_ANDROID_KEYSTORE_RELEASE_PATH="${ANDROID_KEYSTORE:-$PWD/android/sideload.keystore}"
export GODOT_ANDROID_KEYSTORE_RELEASE_USER="${ANDROID_KEY_ALIAS:-wildter}"
export GODOT_ANDROID_KEYSTORE_RELEASE_PASSWORD="${ANDROID_KEYSTORE_PASSWORD:-wildter-sideload}"
mkdir -p godot/build
${GODOT:-godot} ${GODOT_ARGS:---headless} --path godot --export-release Android build/wildter.apk
