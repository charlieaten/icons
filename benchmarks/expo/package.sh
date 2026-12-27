set -eu
app=../dd/Build/Products/Release-iphonesimulator/IconLab.app
for file in ../bigbundles/*/*.jsbundle; do
 cp "$file" "$app/"
 cp -R "$(dirname "$file")/assets" "$app/"
done
cp "$app/component-full-0.jsbundle" "$app/main.jsbundle"
