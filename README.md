# astryx-skeumorphic

Skeuomorphic themes for [Astryx](https://github.com/meta/astryx). Cards have
grain and thickness, buttons travel when pressed, sliders ride in a groove.

| Theme | Material | Press |
| --- | --- | --- |
| `cardstock` | Cotton cards on a wool felt desk | Sinks 3px |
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

`AppShell` paints the felt, metal or pegboard behind your page. Without it, copy
the `.ground` rule from `playground/src/playground.css`.

## How it works

It is all theme: no component is swizzled. One lamp hangs above the page, and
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

```bash
npm install
npm run dev               # playground with every theme
npm run build             # rebuild the CSS and JS beside each theme
npm run typecheck
npm run build:playground && npm run check:contrast
```

The built files in `themes/*/` are committed so that installing from GitHub
works. Edit the `*Theme.ts` sources, then run `npm run build`.
