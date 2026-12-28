# @local/icons

To use this checkout before publication, run npm pack here and install its archive in the app. For a published Git revision with GitHub read access over HTTPS, use the desired revision in place of main.

```sh
pnpm add "@local/icons@git+https://github.com/charlieaten/icons.git#main"
```

The repository includes ready-to-use JavaScript, declarations, SVG sources and fonts. Consumers do not run a package build. Commit the app lockfile to pin the resolved revision. Native apps also install react-native-nano-icons and configure Metro as shown below. Only maintainers changing the catalog need to run npm run generate and commit the generated files.

Import named components for a Nano Icons font on iOS and Android and inline SVGs on web.

```tsx
import { HeartIcon, type IconComponent } from '@local/icons'

function ButtonIcon({ icon: Glyph }: { icon: IconComponent }) {
  return <Glyph size={18} color="#09564c" />
}

<ButtonIcon icon={HeartIcon} />
```

The component API is the default. The explicit component and string entries remain available. If you used the original string experiment, move its root Icon import to @local/icons/string.


```tsx
import { HeartIcon } from '@local/icons/component'
import { Icon as Named } from '@local/icons/string'

<HeartIcon size={24} color="red" />
<Named icon="heart" size={24} color="red" />
```

Each entry exports IconProps, IconComponent and IconRef types. All support size (default 24), color, accessibilityLabel, testID and forwarded refs. Native accepts ColorValue, forwards a native view ref and defaults to fixed icon sizing. Pass allowFontScaling={true} to follow system text scaling. Put native layout and transforms on a wrapping View. Web accepts string colors and className, targets the SVG element, maps testID to data-testid and hides unlabeled icons by default. Set accessibilityLabel for meaningful standalone icons. For an icon button, label the button and leave the glyph decorative. Native TypeScript consumers should include react-native in customConditions with bundler resolution.

## Development

Run npm ci --legacy-peer-deps, npm run generate, npm test and npm run bench. Add kebab-case SVG files to assets/. The compiler generates one set of SVG shapes, one native glyph module, two adapters and conditional declarations. core/ owns common behavior. experiments/ contains only API-specific exports. Tests cover types, DOM rendering, SSR, mocked native prop and ref forwarding and real font compilation. The small esbuild benchmark compares both APIs on one catalog and excludes React and Nano Icons. It does not measure device rendering.

## Metro

Install react-native-nano-icons in the consuming native app and rebuild the client. Wrap the final Metro config to enable native subsetting.

```js
const { getDefaultConfig } = require('expo/metro-config')
const { withIcons } = require('@local/icons/metro')
module.exports = withIcons(getDefaultConfig(__dirname))
```

Ignore .icons/ in the app. Metro scans the union of imports across APIs at startup. In development, changes update the subset automatically. Pass { sources: ['src', 'App.tsx'] } as the second argument to limit scanning. Static aliases and named re-exports work. Dynamic string names retain the entire set. Dynamic import and require are unsupported. Without the wrapper, the complete font is used. Web always uses the full source catalog with bundler tree shaking for component imports.

## Verification

Run npm run visual for SVG and recorded iOS regression checks. See [visual fixture instructions](tests/visual/README.md) for fresh screenshots. Run npm run bench:large to generate the Lucide results or npm run bench:large -- tabler for Tabler. See [benchmark instructions](benchmarks/README.md) for the Expo app and on-device matrix.

## Collections

Set collections in icons.config.json at the package root, install the named data packages there, then run npm run generate. The checked-in configuration contains local artwork and a Lucide subset. This example adds two Lucide icons alongside local artwork.

```json
{
  "collections": {
    "default": "./assets",
    "lucide": {"source":"@iconify-json/lucide","include":["heart","menu"]}
  }
}
```

Use LucideHeartIcon from @local/icons/component, or "lucide-heart" with @local/icons/string. Namespaces let same-named designs coexist. The default namespace has no prefix. Direct directory paths load SVGs at one level. A string value like "@iconify-json/lucide" includes all visible canonical designs. An explicit include list also resolves aliases. Use trusted artwork and check the licenses of any collections you ship.

The compiler stages a deterministic catalog in generated/assets. Files there are generated and can be replaced. Identifier collisions and missing glyphs stop the build. Each consumer still ships only its scanned native subset with the Metro wrapper. The full collection is available to TypeScript and the web bundler.

## Development updates

The Metro wrapper listens to the development server's watcher. Each saved source replaces just that file's import list. When the union changes, Nano Icons recompiles the active font and Metro reloads the affected modules. Removing the last use removes the unused glyph. Explicit watch: false disables the subscription. Release exports perform a clean scan with no watcher. Set sources to the folders containing app code, including any shared packages Metro watches.

Run npm run watch in the icons package while editing SVGs or icons.config.json. The compiler watches configured local directories and serializes builds. Unchanged SVGR transforms are reused from .icon-cache and identical JavaScript and declarations are left untouched. Nano Icons recompiles the TTF as a unit when its inputs change. Metro listens for the resulting glyph map, including when the package lives outside the app. Rebuild manually after updating an installed Iconify dependency.

Verified in an Expo 59 debug app with Metro 0.88.2 and an iOS 27.3 simulator. Adding and removing a second import updated the running grid. Replacing the first SVG and restoring it also updated the glyph without a Metro restart.

## Lucide

Import Lucide components by their short names on native and web.

```tsx
import { BadgeCheck, Download, Earth } from "@local/icons/lucide"
```

These exports use the Lucide collection in icons.config.json. Metro recognizes named imports, aliases and named re-exports for font subsetting.

For a typed name prop, use the Lucide component.

```tsx
import { Lucide } from "@local/icons/lucide"

<Lucide name="cake-slice" size={16} color={foregroundColor} />
```

Metro subsets literal names and literal conditional branches. Unresolved names retain the configured Lucide collection. Without a plugin this API uses the full SVG registry on web.

## Optional Vite subsetting

Add the plugin in the web app's Vite config for both client and SSR builds.

```ts
import { icons } from '@local/icons/vite'
import { defineConfig } from 'vite'

export default defineConfig({ plugins: [icons()] })
```

For JSX imports of Lucide from @local/icons/lucide, the plugin rewrites literal names
and conditional expressions with literal branches to tree-shakeable SVG imports.
Aliases work. For data-driven menus, store the icon element in each item, for example
`{ icon: <Lucide name="mail" size={18} /> }`. Render it with `{item.icon}`.
Unresolved names, spread props and untransformed calls use the full registry.
One such call can keep all configured shapes in a bundle. Without the plugin
the same API works through the full registry.

## Collection entry points

Each named collection generates two ways of rendering the same glyph. For example,
add `"tabler": {"source":"@iconify-json/tabler","include":["heart","logic-or"]}`
to the collections in icons.config.json, install the collection and run npm run generate.

```tsx
import { Heart, Tabler } from '@local/icons/tabler'

function Comparison() {
  return <>
    <Heart size={20} />
    <Tabler name="heart" size={20} />
  </>
}
```

The import path uses the configured namespace. The renderer uses its PascalCase name.
The default collection remains at the package root. Component, string, metro and vite
are reserved entry names. Numeric-leading and conflicting short names gain an Icon
prefix. The generated declarations list the exact aliases and valid names.

Metro and the optional Vite plugin recognize each collection's renderer. Both also
understand the generic string API. A dynamic name retains that collection, or the full
catalog for generic strings. Named imports work with standard ESM tree shaking.
Restart bundlers after changing the set of configured collections.
