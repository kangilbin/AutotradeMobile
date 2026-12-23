#!/usr/bin/env bash
# SideStore/AltStore 설치용 Release .ipa 빌드
# 서명은 SideStore가 설치할 때 다시 하므로 여기서는 서명 없이 빌드한다.
set -euo pipefail

cd "$(dirname "$0")/.."

SCHEME="autoTradeApp"
WORKSPACE="ios/${SCHEME}.xcworkspace"
DERIVED="ios/build/ipa"
OUT_DIR="ios/build"
VERSION=$(node -p "require('./app.json').expo.version")
IPA="${OUT_DIR}/${SCHEME}-${VERSION}.ipa"

# ios 폴더는 git 제외 대상이라 없으면 prebuild로 다시 생성
if [ ! -d "$WORKSPACE" ]; then
  echo "▶ ios 폴더가 없어 prebuild 실행"
  npx expo prebuild --platform ios
fi

echo "▶ Release 빌드 (v${VERSION})"
xcodebuild \
  -workspace "$WORKSPACE" \
  -scheme "$SCHEME" \
  -configuration Release \
  -sdk iphoneos \
  -destination 'generic/platform=iOS' \
  -derivedDataPath "$DERIVED" \
  CODE_SIGNING_ALLOWED=NO \
  -quiet

# .app 이름은 PRODUCT_NAME을 따르므로 스킴명과 다를 수 있다 → 폴더에서 찾는다
APP=$(find "${DERIVED}/Build/Products/Release-iphoneos" -maxdepth 1 -name "*.app" | head -n 1)
if [ -z "$APP" ]; then
  echo "✖ 빌드 결과물(.app)을 찾을 수 없음" >&2
  exit 1
fi

echo "▶ .ipa 패키징"
STAGE=$(mktemp -d)
trap 'rm -rf "$STAGE"' EXIT
mkdir "${STAGE}/Payload"
cp -R "$APP" "${STAGE}/Payload/"
rm -f "$IPA"
(cd "$STAGE" && zip -qry "$OLDPWD/$IPA" Payload)

echo "✔ 완료: $IPA"
open -R "$IPA"
