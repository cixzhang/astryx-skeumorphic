# astryx-skeumorphic

Skeuomorphic themes for [Astryx](https://github.com/meta/astryx). Cards have
grain and thickness, buttons travel when pressed, sliders ride in a groove.

| Theme | Material | Press |
| --- | --- | --- |
| `cardstock` | Smooth, heavy cards in warm greys, like an album | Sinks 3px |
| `hifi` | Brushed aluminium, backlit displays, fader caps | Sinks 3px, fast |
| `toybox` | Glossy moulded plastic on pegboard | Sinks 5px |
| `neon` | Tubes and lit acrylic on painted brick | Strikes the light |
| `bubble` | Soap film on bath water | Squashes and wobbles |
| `holiday` | Ribboned gifts, snow caps, candy cane | Sinks 4px, shakes off snow |
| `pottery` | Glazed tiles and speckled stoneware | Sinks 4px |
| `impasto` | Oil paint after Degas | Flattens and spreads |

Each has a light and a dark mode. These are first concepts, not finished themes.

## Use a theme

The package is not on npm yet, so install it from GitHub:

```bash
npm install github:cixzhang/astryx-skeumorphic
```

```tsx
import {Theme} from '@astryxdesign/core/theme';
import {cardstockTheme} from 'astryx-skeumorphic/themes/cardstock';
import 'astryx-skeumorphic/themes/cardstock.css';
import 'astryx-skeumorphic/themes/cardstock.fonts.css'; // optional

<Theme theme={cardstockTheme}>
  <App />
</Theme>;
```

`AppShell` paints the page behind your content. Use `variant="section"`: the
other variants lay a flat colour over it.

### With swizzles

Some themes also replace a few Astryx components, mostly to draw the page with
WebGL. Swap those imports and nothing else; the props are the same:

```diff
-import {AppShell} from '@astryxdesign/core/AppShell';
+import {AppShell} from 'astryx-skeumorphic/swizzles/<theme>/AppShell';
```

Without WebGL, or for a reader who asks for more contrast, the CSS look shows.

## How it works

The themes are CSS first. One lamp hangs above the page, and
every part is one of four things, defined once in `themes/cardstock/physics.ts`:

- **sheet**, lying on the page: cards, dialogs, menus
- **key**, standing proud and travelling when pressed: buttons, toggles
- **well**, cut into the page: fields, tracks, checkboxes, muted cards
- **line**, scored into the page: dividers

Colour, texture and depth come from `--skeu-*` tokens. The other
themes extend `cardstock`, change those tokens, and add a few part styles. To make your own material:

```ts
import {defineTheme} from '@astryxdesign/core/theme';
import {cardstockTheme} from 'astryx-skeumorphic/themes/cardstock';

export const slateTheme = defineTheme({
  name: 'slate',
  extends: cardstockTheme,
  localTokens: {'--skeu-travel': '4px', '--skeu-key': ['#e3e6e8', '#3a4248']},
});
```

`localTokens` in `themes/cardstock/cardstockTheme.ts` is the full list.

Textures are inline SVGs, so there are no images to load. Page grounds stay low
in contrast because text sits on them. The page,
card and button textures switch off when a reader asks for more contrast; small
trims, such as `holiday`'s ribbon, stay.

## Develop

One demo, in `app/`, is written in plain Astryx and knows nothing of its theme.
Each look in `harness/themes.ts` builds that same demo with its own theme and
swizzles, so anything you see change is something an app gets by installing it.

```bash
npm install
SKEU_LOOK=neon npm run dev   # one look, live
npm run build                # the committed CSS and JS in themes/ and lib/
npm run build:demo           # every look and a gallery, in dist/
npm run check                # everything below
```

- `check:pure` reads the source. The app may use only Astryx components and
  their props: no raw elements, styles or theme names. Each swizzle must fit
  where Core's component goes.
- `check:swap` runs every look and compares its accessible structure with the
  plain page, before and after pressing things.
- `check:radii` finds nested corners that do not share a centre.
- `check:contrast` measures text against the pixels behind it.

To work on a theme, start with [swizzles/README.md](swizzles/README.md).
