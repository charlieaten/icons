set -eu
export NODE_ENV=production
mkdir -p ../bigbundles
for mode in component reference string; do
 for subset in full sub; do
  for tree in 0 1; do
   name=$mode-$subset-$tree
   sed "s/MODE/$mode/;s/VARIANT/$name/" App.js > index.js
   echo "$name"
   out=../bigbundles/$name
   mkdir -p "$out"
   ICONS=$mode/$subset EXPO_UNSTABLE_TREE_SHAKING=$tree EXPO_UNSTABLE_METRO_OPTIMIZE_GRAPH=$tree node node_modules/expo/bin/cli export:embed --entry-file index.js --platform ios --bytecode --dev false --minify true --max-workers 4 --bundle-output "$out/$name.jsbundle" --assets-dest "$out" > "$out.log" 2>&1
  done
 done
done
