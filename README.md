# astryx-skeuomorphic

Skeuomorphic themes for [Astryx](https://github.com/meta/astryx). Cards have
grain and thickness, buttons travel when pressed, sliders ride in a groove.

**[Try them live](https://cixzhang.github.io/astryx-skeuomorphic/)**

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="harness/pictures/all-light.jpg">
  <img alt="A cursor drags a slider and presses buttons while the page changes through all eight themes" src="harness/pictures/themes.webp" width="100%">
</picture>

| Theme | Material | Press |
| --- | --- | --- |
| `cardstock` | Smooth white paper, cutouts and a few stickers, like an album | Sinks 3px |
| `clouds` | Banks of cloud over open sky, with stars by night. They part where you touch them | Thins out; loading, it is a thundercloud |
| `neon` | Amber displays and backlit switches in a control room | Lights the room |
| `bubble` | Soap film on bath water | Squashes and wobbles |
| `holiday` | Gifts in satin ribbon, gold foil and a little snow | Sinks 4px, shakes off snow |
| `pottery` | White porcelain with coloured, translucent cutouts | Sinks 2px |
| `bakery` | Egg-washed buns on a stucco wall | Dents, then rises again |
| `butter` | Astryx's Butter, with pats in printed wax paper for buttons | Squishes and melts under the paper |

Each has a light and a dark mode, except `neon`, which is always dark. All are
drawn with WebGL.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="harness/pictures/all-dark.jpg">
  <img alt="The same demo page in every theme" src="harness/pictures/all-light.jpg">
</picture>

## Use a theme

For a React app that uses Astryx 0.7. The package is not on npm yet, so install
it from GitHub:

```bash
npm install github:cixzhang/astryx-skeuomorphic
```

```tsx
import {Theme} from '@astryxdesign/core/theme';
import {Skeu} from 'astryx-skeuomorphic';
import {cardstock} from 'astryx-skeuomorphic/looks/cardstock';
import {cardstockTheme} from 'astryx-skeuomorphic/themes/cardstock';
import '@astryxdesign/core/reset.css';
import '@astryxdesign/core/astryx.css';
import 'astryx-skeuomorphic/themes/cardstock.css';
import 'astryx-skeuomorphic/themes/cardstock.fonts.css'; // optional

<Theme theme={cardstockTheme}>
  <Skeu look={cardstock}>
    <App /> {/* with Astryx's AppShell in it */}
  </Skeu>
</Theme>;
```

`Theme` is Astryx's and brings the CSS look. `Skeu` draws the material behind it
with WebGL, in the main area of the `AppShell` you already have. It replaces no
component. Give the shell `variant="section"`: the other variants lay a flat
colour over the page. Without WebGL, or for a reader who asks for more contrast,
the CSS look shows. For only the CSS look, leave `Skeu` out.

To change theme while the app runs, change `theme` and `look` together. The app
is not mounted again, so it keeps its state, focus and scroll position.
`onlyMode(theme)` says if a theme has a single mode, such as `neon`, so you can
leave out a dark mode switch. [harness/main.tsx](harness/main.tsx) does both.

### Several themes on one page

A `Theme` inside another can be drawn in its own material too. Give `Skeu` the
looks by theme name:

```tsx
const LOOKS = {neon, pottery}; // outside the component, so it stays the same object

<Skeu look={cardstock} looks={LOOKS}>
```

It finds each theme by the `data-astryx-theme` that Astryx sets, and draws its
cards and banners, with what is on them. All of them share one more WebGL canvas,
however many themes there are. What is not on a card or a banner keeps its CSS
look, and so does the shadow outside a card. Leave `look` out to draw only these,
as the panel of the site does.

### What a device needs

| | |
| --- | --- |
| Browser | Safari 17.5, Chrome 123, Firefox 146 or newer, for `light-dark()` and `@scope` |
| Graphics | WebGL 2. Without it, the CSS look shows |
| Settings | More contrast or forced colours show the CSS look. Reduced motion keeps the drawing and stops its idle movement |

`Skeu` tells you which one a reader gets, so an app can say so as the site does:
`<Skeu look={cardstock} onStatus={status => …}>`. The status is `drawn`,
`unsupported`, `failed`, `lost` or `contrast`.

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

## Contributions welcome

Anyone can help: [report something that looks wrong, or suggest a
theme](https://github.com/cixzhang/astryx-skeuomorphic/issues/new/choose), or open
a pull request. [CONTRIBUTING.md](CONTRIBUTING.md) covers setup, the checks and
adding a theme.

## Licence

[MIT](LICENSE). The fonts in `themes/*/fonts` are under the SIL Open Font
License 1.1; each licence is beside its files.
