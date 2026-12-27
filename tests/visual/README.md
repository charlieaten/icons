# Visual regression test

Rows cover a filled heart, bookmark, stroked circle, wide silhouette, two-color artwork and a tint override. Columns are component, reference and string. Both renderers use fixed square boxes. Native font scaling is disabled for measurement.

Run npm run visual to regenerate web SVG markup, rasterize it at 3× with resvg, check the exact web baseline and compare against the recorded iOS simulator screenshot. This is a raster test of server-rendered SVG, not a browser screenshot. Each 64 pt tile sums absolute RGB differences divided by its total distance from white. The acceptance limit is 6% per tile to accommodate edge antialiasing. The sensor cannot detect new native regressions without a fresh screenshot.

For a fresh native check set VISUAL_APP to the absolute folder of a test Expo app with Nano Icons 1.1.0 linked. Run npm run visual to write visual.jsx and parity/ there. Bundle visual.jsx as the release entry, launch, wait for the fonts and capture a portrait 3× screenshot (no padding, screen mask or safe-area container). Run IOS_SCREENSHOT=/absolute/screenshot.png npm run visual. Pass -- --update only when deliberately refreshing the baselines. The original iOS capture uses Expo 59, RN 0.89.1, iOS 27.3, 440×956 points. The grid begins at (16,120). Android has no recorded screenshot yet.
