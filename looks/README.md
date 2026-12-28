# Making a theme really good

The demo in `app/` is plain Astryx and is the same in every theme. A theme gets
two things to work with:

| Where | What it can change |
| --- | --- |
| `themes/<slug>/` | Tokens, `--skeu-*` local tokens and part styles, in CSS |
| `looks/<slug>/` | An `index.ts` that exports the look, and its helpers. No components |

`npm run check:pure` and `npm run check:swap` fail if anything else is needed.
If a look seems to need a change in `app/`, find a way to do it in the theme.

## Drawing with WebGL

`scene/` draws the real components on one canvas behind them. The `Skeu` wrapper
turns it on with a look: a material, the extra parts it draws, and any CSS that
goes with it. `reference/` is the smallest working example: copy it to
`looks/<slug>/`, name its export after the folder, and add a line to
`harness/themes.ts`.

Themes change on a live page. Whatever a material sets on an element, such as a
`translate`, its `dispose` has to take off again.

- A **material** is a function that gets a WebGL2 kit and returns `draw(frame)`.
  See `scene/types.ts` for everything a frame holds and `scene/kit.ts` for the
  helpers.
- `frame.shapes` has every card, well, fill, key and knob, measured this frame,
  with its colour, corner radii, press, hover and focus. Shapes follow CSS
  transforms, so a `translate` animation in the theme moves both the drawing
  and its text.
- Return `true` from `draw` only while something moves by itself. An idle page
  should draw nothing unless motion is the point of the material.
- Several passes are fine. `kit.target()` gives an offscreen buffer, such as a
  map of the light each lamp throws.
- Dialogs, menus, lists, drawers and toasts open above the page's canvas, so
  each gets one of its own, drawn by the same material in a frame apart from the
  page. The layer itself is a `sheet` whose target is `dialog`, `popover`,
  `drawer` or `toast`: give it whatever a card gets, such as a ribbon. Its shadow
  and anything outside its edge stay in CSS. A layer's own background image is
  hidden, so draw that too.
- So does a scroller in the page, such as a side panel. It has no `sheet` of its
  own, only the page's ground. One frame may hold several layers and scrollers
  side by side: `frame.roots` says where each starts, and `shape.place` where a
  shape's scene is in the window.
- The scene alone sizes and places canvases and fills the page, the same for
  every look. A material asks the frame: `isPage`, `place`, `windowWidth`,
  `windowHeight`, `view`, `dpr`, and `words()` for where text lies on the bare
  ground. A look's CSS paints the page and never lays it out. `check:pure` fails
  on `gl.canvas`, on reading the window or the scrolling, on `vh`, and on a height, display or
  margin for the app shell. If a look needs more, add it to the frame.
- What only some looks need is **asked for in the look**, and costs the others
  nothing: `followsScroll`, `followsTouch` (`frame.strokes`, which `createTrail`
  can remember) and `hasLooseEdges` (clear corners on dialogs and menus). Add
  the next one the same way, off by default.
- Cards of a theme nested in the page are drawn that way as well, on the same
  hidden canvas as other looks. So set the GL state you rely on in every `draw`,
  and bind every texture there: another look may have drawn since.
- The CSS look is the fallback for no WebGL, more contrast and forced colours,
  and for anything the scene leaves alone, such as tooltips and sticky bars.
  Keep the two in the same family.

## A button that is loading

It shows this in its own material, and its words stay. `shape.busy` eases from 0
to 1 and `shape.rounds` counts rounds, 2.4 seconds each. In a shader, `simmer()`
is a soft band that crosses the button once a round, and `u_busy` holds the two
numbers. Add `BUSY_CSS` to the look's `css`, which keeps the words and hides the
spinner over them. Pale words need the band to stay dark: hold them to 4.5:1 at
its brightest. Bakery has a timing of its own, in `looks/bakery/proof.ts`.

## A field that is wrong or right

Every input's box is the target `field`. `statusOf(shape)` says `error`,
`warning`, `success` or nothing for a field, for one in a group, and for a
message. Keep the lines few: a field with a status has no coloured edge, and a
message is only words under it unless the theme says otherwise. To give messages
the theme's material, add `MESSAGE_PART` to the look's extra parts and draw the
sheet `field-status`, as every theme but Bubble and Bakery does. One attached to
its field lies under it.

## Drawing an indicator

A theme can hand Astryx its own spinner, checkbox, radio or check through
`indicators` in `defineTheme`. Seven themes have a spinner this way, in
`themes/<slug>/indicators.js`. Each is a short film, so it costs a page nothing
to play. `node scripts/bake-spinners.mjs [slug]` draws them into
`themes/<slug>/film.js`: Bakery's and Pottery's with the shaders of their looks,
the others from the little scenes in `scripts/spinners/films.mjs`. Few details
survive at 14 pixels: one shape, one light, one change. Bubble draws its spinner
live, with the shader of its buttons, and keeps the film for when nothing is drawn.

`astryx theme build` leaves indicators out of a single theme's module, so
`themes/<slug>/index.js` puts them back, and `package.json` exports that file.

## Drawing icons

The seven site themes redraw Astryx's own icons, in `themes/<slug>/icons.js`.
`node scripts/build-icons.mjs [slug]` writes them, from the `STYLES` at its top:

1. **Morph** the lines. Ours are in `scripts/icon-morphs.mjs`: `facet` cuts
   curves into flats, `fuller` swells them, `rounder` blows corners out. To add one, write a function from a
   contour and an amount to a contour, and name it in a style's `morph`.
2. **Ink** them, with a round, square or slanted nib, or a `brush`.
3. **Fill** what is inside, with TopoIcon from Astryx Lab.

It fetches Lab from npm while it runs, so the themes need neither it nor WebGL
for their icons. Most icons show at 16 pixels, so look at every one that small.
A shape that a morph spoils can have `lines` of its own.

Astryx draws the tick of a checkbox and the steps of a Stepper itself, not from
its icons. The script writes those to `themes/<slug>/marks.js`, as masks that the
theme lays over them.

On a drawn page they are drawn too, in the theme's material. A look's `icons` is
a shader with one function, `vec4 icon(vec2 p)`; the top of `HEAD` in
`scene/icons.ts` lists what it can ask: how much ink is at a point, how far the
nearest edge is, which way it faces. Use the effect the theme's lettering has:
Bakery chars, Holiday gilds, Cardstock presses, Neon glows. Keep to the theme's
own colours, and keep a line as strong as it is in CSS. An icon with more than
two colours, a gradient or a transform stays as the browser shows it, and so
does one on something that paints a background the scene does not draw.

## Drawing charts and illustrations

A look's `pictures` is a shader with one function, `vec4 picture(vec2 p)`, called for
each solid shape in a chart or an illustration, and each coloured area. `scene/pictures.ts` finds the
shapes and draws paint and grooves itself; the top of its shader lists what `picture`
can ask. Keep the flat face of a large area in its own colour, as a chart means
something by it, and put the material in the edge and the grain. A line is two or
three pixels wide: `grown` thickens it a little, and `u_thick` says how much room there is.

A chart is there to be read, so the scene draws its marks nearly flat, and brings the
material up only where a pointer is. Material that does not answer to a touch is
decoration, so give it something to do: `felt(p)` is how much this spot is touched,
`u_pointer` where, and `u_tap` is 1 at a press and fades. Paper lifts, dough browns,
foil catches the light. A look that draws its own marks defines `OWN_CHART`, with a `mark`
and a `wash` for the fill under a line, as Neon does with its lamps
and its reeded glass (`fallen(p)` is how far below the line a spot is). The end of a bar
stays exact and easy to see, whatever the rest does.

`u_isSignal` is 1 for a colour that says something, such as an error. Use it where the
theme is about light, and leave it otherwise. The scene itself keeps the face of an area
with words on it near its own colour, so they can be read.

The colours of a theme's charts come from `themes/cardstock/dataColors.js`,
which takes a theme's own version of any of them. Most charts show only the first one or
two, blue and orange, so those are the ones to tune. Butter has Astryx's.

`index.js` adds the icons as well as the indicators. In a theme's source they
would bring in all of Cardstock (#48). For the same reason a theme extends
`themes/cardstock/base`, which is Cardstock without its icons.

## What good means here

- **Real, not cartoonish.** Light comes from one place and everything agrees
  about it. Edges have thickness. No thick outlines, no painted-on shine.
- **Quiet backgrounds.** Muted colour, no high-contrast texture. Text sits there.
- **Nested corners share a centre.** Outer radius = inner radius + gap.
  `check:radii` measures parts that hug each other, open menu included.
- **Text stays readable.** `check:contrast` measures the drawn page.
- **It feels right to press.** A press moves the thing you pressed.
- **Reduced motion is honoured** through `frame.reducesMotion`.
- **It stays smooth.** Bake what does not change into a texture once.

Look at your work often, at phone width too, in light and dark, on all three
pages of the demo. Zoom into details at 2x.

## Before you finish

[CONTRIBUTING.md](../CONTRIBUTING.md) has the commands and the checks.

Change `scene/` only for something every material could use, and keep it
backwards compatible: other themes share it. `cardstock` is the base the other
themes extend, so a change to `physics.ts` or to its tokens reaches all of them.
