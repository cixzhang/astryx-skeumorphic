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
    <App />
  </Skeu>
</Theme>;
```

`Theme` is Astryx's and brings the CSS look. `Skeu` draws the material behind it
with WebGL, in the main area of your `AppShell`, or behind the whole app if it has
none. It replaces no component. Without WebGL, or for a reader who asks for more contrast,
the CSS look shows. For only the CSS look, leave `Skeu` out.

To change theme while the app runs, change `theme` and `look` together. The app
is not mounted again, so it keeps its state, focus and scroll position.
`onlyMode(theme)` says if a theme has a single mode, such as `neon`, so you can
leave out a dark mode switch. [harness/main.tsx](harness/main.tsx) does both.

### Without the wrapper

If only some of your themes are drawn, you may not want `Skeu` around the app, or its
code, until one is chosen. Putting it there later would mount the app again. `mountSkeu`
draws the same from outside. Call it in an effect, once the theme is on the page:

```tsx
useLayoutEffect(() => {
  if (look) return mountSkeu(document.getElementById('root')!, {look});
}, [look]);
```

The first argument is any element around the app. It takes `look`, `looks` and `onStatus`
as `Skeu` does, and returns a function that leaves the page as it was. To load it only when
needed, `import('astryx-skeuomorphic')` along with the look, and keep both in state. Use one or the other, not both on one app.

### Your own elements

`Skeu` draws Astryx's components without being told. It also finds the cards you made
yourself: a box with rounded corners in the theme's card colour is a card, and one in its
muted colour is cut into the page. For anything else, say what it is with
`data-skeu-shape`:

```tsx
<div style={{borderRadius: 16, background: 'var(--color-background-card)'}}>
  <button data-skeu-shape="button" aria-pressed={isOn} style={{borderRadius: 12, background: '#c62828', color: '#fff'}}>
    Record
  </button>
</div>
```

| `data-skeu-shape` | Drawn as |
| --- | --- |
| `button` | A key that moves when pressed, like `Button`. A plain `<button>` may be a row or a cell of a chart, so it always needs this |
| `card` | A sheet lying on the page, like `Card`, in any colour |
| `inset` | A place cut into the page, like a muted `Card` |
| `page` | Nothing: its flat background steps aside, so the drawn page shows |
| `none` | Nothing: a box that would be found keeps your CSS, and so do those in it |

A box is found if it is at least 96 by 44 pixels, with corners of 6 or more, and does
not lie over something else. `Skeu` leaves a floating one to your CSS, as the drawing is
behind the page and what is under the box would show through. Where a theme has one colour
for cards and for muted ones, a box in it is a card.

A card is drawn to suit what is in it. In `pottery` its pierced rim is as wide as the space
you leave, and goes where a picture or a map runs to the edge.

What a part is made of follows from your CSS and its state. To choose it yourself, add
`data-skeu-material`:

| `data-skeu-material` | Made of | Its colour |
| --- | --- | --- |
| None | The theme's plain material | Its own `background-color`, or the theme's if it has none |
| `neutral` | The same | The theme's, whatever your CSS says |
| `accent` | What the theme makes a primary `Button` of | The theme's, whatever your CSS says |
| `light` | The accent material with light coming through it | Its own `background-color`, or the accent if it has none |

`card` and `button` take a material. An `inset` is always the theme's own.

`light` is for the themes that are about light: a lamp in `neon`, thin porcelain with a
light behind it in `pottery`, and a cloud with the sun or moon behind it in `clouds`. In
these, a `button` of a colour lights up by itself while it has `aria-pressed`,
`aria-checked`, `aria-selected` or `aria-current`, unless you name its material. The
others need not have a look for it. `cardstock` has tracing paper behind a window cut in
the card, and `butter` a thin pat held up to a window. In `bubble`, `bakery` and
`holiday`, `light` looks like `accent` in the part's own colour.

Set `--skeu-light` on the element to make it stronger or weaker than 1. In `neon`,
`data-skeu-material="light"` on an element that is not drawn leaves it as it is and casts light
in its text colour on what is around it.

- **Size and corners** come from your CSS. The drawing replaces the element's
  background, border and shadow. Text and layout stay yours, and so does the text's
  colour: use `var(--color-on-accent)` on `accent`.
- **States:** a `button` follows the pointer, `:disabled` and
  `aria-disabled="true"`. With `aria-pressed="true"` it stays down. A background
  that only changes on `:hover` is not used, as the material has its own.
- **Colour:** clear materials, `bubble` and `butter`, make a colour paler, and
  `neon` makes it darker. Check that your label can still be read.
- **With no drawing:** the attributes do nothing, and your CSS shows as it was.
- **Names:** `data-skeu-shape`, `data-skeu-material` and `--skeu-light` are all there is for
  an app to set. What starts with `data-_skeu-` is `Skeu`'s own and may change at any time.

An Astryx component needs no label. If a `Button` with another size would do, use
that instead: it gets the theme's type, focus ring and loading state too.

### Charts, illustrations and coloured areas

`Skeu` finds these by itself too, in your own markup or from Astryx's charts, and
makes each shape of the theme's material, in the colour you gave it:

- **Drawings:** an inline `<svg>` of at least 60 by 24 pixels. Smaller ones are icons.
- **Coloured areas:** a tile, badge, row, swatch or bar with a flat `background-color`, and the
  track a bar lies in. It has the material but does not press: for that, use `Button` or
  `data-skeu-shape="button"`. Greys, and large blocks with square corners, stay as they are.
- **Colours that say something:** an area in `--color-accent`, `-success`, `-warning` or `-error`
  is lit in `neon`, and lets light through in `pottery`. The others draw it as any colour.

Labels and dashed or thin lines stay flat, and an area with words on it keeps close to the colour they were chosen for. For series, use
`--color-data-categorical-*`: each theme sets its own, checked for colour blindness.

The browser goes on painting what the scene cannot draw, and what lies over that: text,
patterns, masks, filters, images, `<canvas>`, and more than 400 shapes. A drawing on a
gradient or a picture stays as it is, and so does one that is changing shape until it
rests. To leave one alone, put `data-skeu-shape="none"` on it or around it.

### Page backgrounds

A flat background would hide the drawing, with everything on it. So a large, square
cornered area in one of the theme's own page colours (`--color-background-body`,
`-surface` or `-card`) steps aside by itself. Mark one in another colour with
`data-skeu-shape="page"`. These stay solid, and what is on them keeps its CSS look:

- an area with a background picture or gradient
- an unmarked area in a colour of your own
- a `position: fixed` bar, or a `sticky` one that the page scrolls under

### If your app uses StyleX

StyleX names a class after what it does, so your app and Astryx can end up with the
same class. Yours is then loaded last and beats the theme: a selected tab may lose
its text colour, for example. Give your own classes a prefix:

```ts
stylex.vite({classNamePrefix: 'app-'})
```

### Several themes on one page

A `Theme` inside another can be drawn in its own material too. Give `Skeu` the
looks by theme name:

```tsx
const LOOKS = {neon, pottery}; // outside the component, so it stays the same object

<Skeu look={cardstock} looks={LOOKS}>
```

It finds each theme by the `data-astryx-theme` that Astryx sets (our Butter's is
`butter-material`, as Astryx has a `butter` of its own), and draws its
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
