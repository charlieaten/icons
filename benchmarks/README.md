# Large collection benchmark

Run npm ci --legacy-peer-deps and npm run bench:large from the icons root. The script builds a temporary package from the current core, adapters and the pinned @iconify-json/lucide release. It selects the 2,204 visible canonical icons and measures full and incremental compilation. The warm run uses precisely the same inputs. Timings depend on the machine. The subset checks require all three APIs to produce exactly the same eight keys.

## Web

web.json records minified ESM bytes, gzip bytes and retained SVG components. Each fixture renders 1, 8 or 64 distinct icons. React is external. The tree-shaking switch controls esbuild's treeShaking setting. The string registry keeps every SVG available at runtime. We measured the public APIs as implemented without injecting a compiler to specialize web string calls.

## Expo release app

Use a fresh copy of expo/ outside the source tree, with a dedicated parent directory for the Xcode build, generated bundles and measurements. Set APP to that absolute copy path and UDID to a booted iOS simulator ID. Run from the icons root.

```sh
BENCH_APP="$APP" npm run bench:large
cp benchmarks/web.json "$APP/../web.json"
cd "$APP"
export CI=1
npm ci --legacy-peer-deps
npx expo prebuild -p ios --no-install
(cd ios && pod install)
python3 instrument.py
sh compile.sh
sh exports.sh
sh package.sh
```

Install ../dd/Build/Products/Release-iphonesimulator/IconLab.app on the chosen simulator. Run python3 collect.py "$UDID" and launch or restart local.icons.benchlab once for each READY line. Stop the app after DONE to end sampling. Collection skips existing bigraw/ files, so use a fresh parent directory for each independent measurement. Run python3 summarize.py and python3 report.py in the app directory.

The host selects a single bundled Hermes file per process. Each process reports its actual variant, Hermes presence and NanoIconView availability. The combined byte count is one Hermes file plus its one TTF. It excludes native frameworks, the other test variants and archive compression. OFF disables both Expo graph optimization and Metro tree shaking. ON enables both. The artifact checks verify an unused Lucide glyph name is present only in the full font's JS map and its named export survives only with tree shaking off. A generated marker string also identifies each measured variant.

Each of three passes uses a fixed shuffled order. A warmup grid of eight icons stays mounted for one second. The app then mounts 400 icons, repeating heart, bookmark, search, map pin, camera, star, user and settings. Ten more keyed remounts follow, with a 130 ms delay after each layout callback. The first large mount is discarded from timing. Time to useLayoutEffect and time to onLayout are overlapping measures from the state update. Neither measures a presented frame. The report pools 30 observations per variant and reports their medians and nearest-rank layout p95. The independent unit is the process, with three launches per variant.

A native sampler reads physical footprint every 50 ms. Each process uses the preceding 300 ms as a baseline. The peak includes the initial large mount, repeated mounts and a 450 ms final hold. Memory figures use medians of per-process samples and deltas. They include native and JS resources and can miss short spikes. Simulator measurements are sensitive to host load and do not establish a physical-device ranking.

## Second collection

Run npm run bench:large -- tabler to repeat the esbuild and native compilation checks with all visible Tabler icons. Results go to web-tabler.json. The on-device matrix uses Lucide only. The generated Expo entries use explicit subpaths to keep all three experiments independently measurable even if the package default changes.

## Recorded run

See results/summary.csv for all 12 release cases and results/launches.csv for per-process aggregates. Toolchain versions were Expo 59.0.7, Metro 0.88.2, React Native 0.89.1, Hermes 260318099.0.9 and Nano Icons 1.1.0, on an iPhone 18 Pro simulator running iOS 27.3. The recorder used 3 randomized passes, with all 36 bundle identity checks passing. The underlying app was a Release simulator build. No physical phone or Android performance data was collected.

For Lucide, the observed cold package build took 6.79 seconds. A warm build using identical inputs took 0.38 seconds. These are single-run observations, not guaranteed build times. The full 729,984-byte TTF and subset 2,668-byte TTF were common across APIs. The timings and memory figures measure the full app. Some long callback delays affected the p95. Treat small differences with caution.

The Tabler 1.2.54 run compiled all 7,027 visible icons. Every adapter yielded 2,484,440 bytes of font before subsetting and 2,852 bytes afterward. The first pass skipped logic-or, so the compiler retried the missing glyph after converting its quadratic path to a cubic equivalent. The cold build including the retry took 115.4 s and the warm run took 5.6 s. The fallback is checked by a raster comparison in tests/catalog.js. Source catalogs are not redistributed in these results.
