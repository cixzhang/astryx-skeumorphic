# astryx-skeuomorphic

Skeuomorphic themes for [Astryx](https://github.com/meta/astryx). Cards have
grain and thickness, buttons travel when pressed, sliders ride in a groove.

**[Try them live](https://cixzhang.github.io/astryx-skeuomorphic/)**

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="harness/pictures/all-dark.jpg">
  <img alt="The same demo page in six of the themes" src="harness/pictures/all-light.jpg">
</picture>

| Theme | Material | Press |
| --- | --- | --- |
| `cardstock` | Smooth white paper, cutouts and a few stickers, like an album | Sinks 3px |
| `hifi` | Brushed metal, warm lit displays, keys set in slots | Sinks into its slot |
| `toybox` | Thick satin plastic, caps and trays | Sinks 5px |
| `neon` | Amber displays and backlit switches in a control room | Lights the room |
| `bubble` | Soap film on bath water | Squashes and wobbles |
| `holiday` | Gifts in satin ribbon, gold foil and a little snow | Sinks 4px, shakes off snow |
| `pottery` | White porcelain with coloured, translucent cutouts | Sinks 2px |
| `impasto` | Swipes of oil paint on bare canvas | Flattens and smears |

Each has a light and a dark mode, and is drawn with WebGL. `hifi` and `impasto`
are still being worked on, so they are not on the site yet.

## Use a theme

For a React app that uses Astryx 0.7. The package is not on npm yet, so install
it from GitHub:

```bash
npm install github:cixzhang/astryx-skeuomorphic
```

```tsx
import {Theme} from '@astryxdesign/core/theme';
import {cardstockTheme} from 'astryx-skeuomorphic/themes/cardstock';
import {AppShell} from 'astryx-skeuomorphic/swizzles/cardstock/AppShell';
import '@astryxdesign/core/reset.css';
import '@astryxdesign/core/astryx.css';
import 'astryx-skeuomorphic/themes/cardstock.css';
import 'astryx-skeuomorphic/themes/cardstock.fonts.css'; // optional

<Theme theme={cardstockTheme}>
  <AppShell variant="section">
    <App />
  </AppShell>
</Theme>;
```

Every theme has its own `AppShell`, which draws the page with WebGL. It takes the
same props as Astryx's. Use `variant="section"`: the other variants lay a flat
colour over the page. Without WebGL, or for a reader who asks for more contrast,
the CSS look shows. To use only the CSS look, import `AppShell` from
`@astryxdesign/core/AppShell` instead.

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
import {cardstockTheme} from 'astryx-skeuomorphic/themes/cardstock';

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
npm run build:demo           # every look and the site, in dist/
npm run build:pictures       # the site's and this page's pictures, from dist/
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

The site is built and deployed by `.github/workflows/pages.yml` on every push to
`main`.

## Licence

[MIT](LICENSE). The fonts in `themes/*/fonts` are under the SIL Open Font
License 1.1; each licence is beside its files.
