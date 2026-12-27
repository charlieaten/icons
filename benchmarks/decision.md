# Public API decision

Use named components at the package root. A component is a typed value that works in JSX and as a button prop. The renderer, glyph subsetting and SVG generation stay shared. Keep the reference and string APIs on explicit subpaths for experiments and migrations.

## Weighing the alternatives

All three receive the same font, styling and accessibility behavior. The table uses eight designs and tree shaking on both web catalogs. Native values come from the Lucide Expo release app with Metro optimization and font subsetting enabled.

| Measure | Component | Reference | String |
|---|---:|---:|---:|
| Lucide web SVGs retained | 8 | 8 | 2,204 |
| Tabler web SVGs retained | 8 | 8 | 7,027 |
| Lucide web gzip bytes | 1,148 | 1,205 | 116,330 |
| Tabler web gzip bytes | 1,042 | 1,095 | 429,887 |
| Hermes bytes | 1,521,413 | 1,521,423 | 1,520,735 |
| Font bytes | 2,668 | 2,668 | 2,668 |
| Median native layout callback, ms | 35.49 | 37.08 | 45.35 |
| P95 native layout callback, ms | 254.04 | 47.46 | 289.13 |
| Median peak footprint, MiB | 78.41 | 78.56 | 78.58 |

The reference API has the lowest observed p95. Repeated mounts within one process are correlated and three fresh launches give limited evidence about rare delays. The native comparison does not establish a reliable speed winner. Peak footprint was similar among optimized variants. Subsetting saved bytes on disk but did not consistently lower peak memory. Without either optimization the component Hermes bundle was the largest at 2,007,099 bytes versus 1,748,600 for strings. Users should enable native subsetting.

The string API saves a small amount of native JS and is useful for server-driven names. Its runtime registry keeps every web SVG. Reducing that registry would require an explicit list or an extra consumer build step. Dynamic native names also cause a conservative full-font fallback. Both named alternatives use static imports for discovery and ordinary ESM tree shaking on web. The component version avoids a second renderer import and fits existing React composition patterns. These are the deciding factors.

## Migration

The old string branch's root Icon import moves to @local/icons/string. Existing @local/icons/component and @local/icons/reference imports keep working. The baseline Heart and Bookmark components are now HeartIcon and BookmarkIcon at the root. No app JSX transform is required. Use the Metro wrapper to generate the native subset. See README.md here for reproduction, releases and measurement limits.
