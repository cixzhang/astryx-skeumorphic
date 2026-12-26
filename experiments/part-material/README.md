# Can a theme draw one part at a time?

A test, not part of the package. Cardstock's cards and buttons are drawn from
plain data (`contract.ts`), each on its own layer behind its content, with no
page canvas. The shaders are Cardstock's own. React Native could send the same data.

```sh
node experiments/part-material/build.mjs   # dist/part-material/{strict,plus,place}
```

| Build | The part is told |
| --- | --- |
| `strict` | role, size, one radius, fill, dark, press, on, disabled |
| `plus` | also four corners, and hover |
| `place` | also where it is on the page |

## What it showed

Compared with Cardstock's scene, in Chromium with software rendering:

- **Light mode needs only `strict`**, apart from joined buttons: a
  `ButtonGroup` needs four corners.
- **Dark mode needs `place`.** Its lamp lights parts by where they are. Without
  it every part is lit alike, and some are visibly too bright.
- **A press matches**, at rest, held and released. Nothing is drawn while idle.
- **Lost:** stickers, the folder tab's cut edge, and veins that differ between
  two cards of one colour. These are not one part's business.
- **Core's `Card` clips its content**, so a layer inside it cannot cast a
  shadow. `overflow-clip-margin` gets round that here, but needs checking in Safari.
- **Layers and a page canvas do not mix.** A card's layer covers anything the
  canvas draws inside it, so a theme has to use one or the other.
- Components Core uses inside others, such as the button of a `DropdownMenu`,
  are missed by a swizzle. Core would have to place the layer itself.

Not tested: a real GPU, Safari, wells, knobs and fills, or long pages.
