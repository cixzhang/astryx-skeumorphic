# Contributing

## Set up

You need Node 22.18 or later (24 is what the site is built with).

```bash
git clone https://github.com/cixzhang/astryx-skeuomorphic.git
cd astryx-skeuomorphic
npm install
npx playwright install chromium   # once; the checks open real pages
SKEU_LOOK=bubble npm run dev      # one theme, live; cardstock if you name none
```

Add `#dark` or `#light` to the address to choose the mode.

## Where things are

| Path | What it is |
| --- | --- |
| `themes/<slug>/` | A theme: tokens, part styles, fonts. The `.css`, `.js` and `.d.ts` files are built |
| `swizzles/<slug>/` | The theme's own `AppShell` and its WebGL material. [How to make one](swizzles/README.md) |
| `scene/` | The shared WebGL scene every material draws in |
| `lib/` | Built from `scene/` and `swizzles/` |
| `app/` | The demo, in plain Astryx. It never knows which theme it is in |
| `harness/` | Puts a theme on the demo: the list of looks, the site's page and its pictures |
| `scripts/` | The builds and the checks |
| `experiments/` | Tests that are not part of the package |

`cardstock` is the base. The other themes extend it, so a change to its tokens
or to `physics.ts` can reach all of them.

## Commit what you build

People install straight from GitHub, so `lib/` and the built files in `themes/`
are committed. Never edit or merge them by hand. After any change to `themes/`,
`scene/` or `swizzles/`, and after a merge conflict in a built file:

```bash
npm run build
```

## Check it

```bash
npm run build:demo && npm run check
```

This takes a few minutes. The checks read `dist/`, so build the demo again after
each change. To go faster, name the themes you changed:

```bash
node scripts/build-demo.mjs bubble
npm run check:contrast -- bubble
```

| Check | Fails when |
| --- | --- |
| `typecheck` | Types are wrong, or Astryx would not accept the package |
| `check:pure` | The demo uses anything but Astryx components and their props, or a swizzle does not fit where Astryx's component goes |
| `check:swap` | A theme changes what a screen reader finds, or its scene does not draw. It needs `dist/css-only/`, which the full demo build makes |
| `check:radii` | Nested corners do not share a centre |
| `check:contrast` | Text is under 4.5:1 against the pixels behind it (3:1 if large) |

The checks draw without a graphics card, so they miss some faults. Before you
finish, look at all three pages in light and dark, open a dialog, a menu, a list
and a toast, and try it on a phone or tablet.

Two things have only gone wrong on real devices:

- **A thin box round a picture.** In a shader, do not call `texture()` on a
  texture with mipmaps after an early `return` or inside an `if`. Use
  `textureLod()`.
- **Parts that differ in menus.** Dialogs, menus, lists and toasts open above
  the canvas and are CSS only. Compare them with the same part on the page.

## Add a theme

1. Create `themes/<slug>/<slug>Theme.ts`, extending `cardstockTheme`. Set your
   own tooltip colours: Cardstock's do not suit other themes.
   Beside it, `<slug>Theme.doc.mjs` holds the name and description Astryx shows.
2. Put fonts in `themes/<slug>/fonts/` with their licence, and load them in
   `<slug>.fonts.css`. Use only open licences.
3. In `package.json`, add the theme to `exports` (three lines) and to
   `build:themes`.
4. Copy `swizzles/reference/` to `swizzles/<slug>/` and make it yours.
5. Add a line to `LOOKS` in `harness/themes.ts`. `isOffSite` keeps it off the
   site until it is ready; `isDarkOnly` is for a theme with no light mode.
6. Add it to the table in the README.

## Pictures and the site

The site and the README share the pictures in `harness/pictures/`. When a theme
on the site looks different, make them again and commit them:

```bash
npm run build:demo && npm run build:pictures
```

Every push to `main` builds and deploys the
[site](https://cixzhang.github.io/astryx-skeuomorphic/) through
`.github/workflows/pages.yml`. It needs Settings > Pages > Source set to "GitHub
Actions". To see the whole site first, run `npm run build:site` and serve `dist/`
with any static server, such as `npx serve dist`.

## Pull requests

`main` is protected: work on a branch and open a pull request. It is squashed into
one commit when merged. If you keep using the branch afterwards, merge `main` into
it first, or the next pull request will list the old commits again.

Say what you checked, and
on which devices. Keep dependencies out unless there is no other way.
