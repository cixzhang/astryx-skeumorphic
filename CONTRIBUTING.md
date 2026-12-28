# Contributing

Contributions are welcome, and you don't need to write shaders to help:

- **Try it on your device.** The checks run without a graphics card, so a picture
  from a real phone or tablet finds what they miss.
  [Report what looks wrong](https://github.com/cixzhang/astryx-skeuomorphic/issues/new/choose).
- **Fix something small.** Open a pull request. No need to ask first.
- **Suggest or build a theme.** Open an issue before you build one, so we can agree on
  the material first.

## Set up

Fork the repository on GitHub first. You need Node 22.18 or later (24 is what the
site is built with).

```bash
git clone https://github.com/<you>/astryx-skeuomorphic.git   # your fork
cd astryx-skeuomorphic
npm install
npx playwright install chromium   # once; the checks open real pages
npm run dev                       # then open the address with #bubble/light on it
```

The address picks the theme and mode, as in `#neon/dark`. Add `/css` to see the
theme with nothing drawn.

## Where things are

| Path | What it is |
| --- | --- |
| `themes/<slug>/` | A theme: tokens, part styles, fonts. The `.css`, `.js` and `.d.ts` files are built |
| `looks/<slug>/` | How `Skeu` draws the theme: its WebGL material, as data. [How to make one](looks/README.md) |
| `scene/` | The shared WebGL scene every material draws in |
| `lib/` | Built from `scene/` and `looks/` |
| `app/` | The demo, in plain Astryx: its components and its charts. It never knows which theme it is in |
| `harness/` | Puts a theme on the demo: the list of looks, the site (`site.tsx`) and its pictures |
| `scripts/` | The builds and the checks |
| `experiments/` | Tests that are not part of the package |

Astryx's charts have only canary releases. The demo uses one exact version, with our own version of Core
(`overrides` in `package.json`). They are for the demo alone: nobody who installs a theme gets them.

`cardstock` is the base. The other themes extend it, so a change to its tokens
or to `physics.ts` can reach all of them.

## Commit what you build

People install straight from GitHub, so `lib/` and the built files in `themes/`
are committed. Never edit or merge them by hand. After any change to `themes/`,
`scene/` or `looks/`, and after a merge conflict in a built file:

```bash
npm run build
```

## Check it

```bash
npm run build:demo && npm run check
```

This takes a few minutes. The checks read `dist/`, so build the demo again after
each change. The build takes a second. To check faster, name the themes you
changed:

```bash
npm run check:contrast -- bubble
```

| Check | Fails when |
| --- | --- |
| `typecheck` | Types are wrong, or Astryx would not accept the package |
| `check:pure` | The demo uses anything but Astryx components and their props, a look brings components, or a look measures the window or lays out the page itself |
| `check:fields` | Astryx has a kind of field that `harness/fields.tsx` does not show, or a theme's scene leaves one undrawn |
| `check:material` | An app with no `AppShell`, or a part labelled with `data-skeu-shape` or `data-skeu-material`, or a chart, is not drawn |
| `check:swap` | A theme changes what a screen reader finds, its scene does not draw, or changing theme on a live page rebuilds the app or leaves something behind |
| `check:radii` | Nested corners do not share a centre |
| `check:contrast` | Text is under 4.5:1 against the pixels behind it (3:1 if large) |

The checks draw without a graphics card, so they miss some faults. Before you
finish, look at all three pages in light and dark, open a dialog, a menu, a list
and a toast, and try it on a phone or tablet.

Two things have only gone wrong on real devices:

- **A thin box round a picture.** In a shader, do not call `texture()` on a
  texture with mipmaps after an early `return` or inside an `if`. Use
  `textureLod()`.
- **Parts that differ in menus.** Dialogs, menus, lists, toasts and inner
  scrollers are drawn on canvases of their own.
  Compare them with the same part on the page.

## Names

What an app may write starts with `data-skeu-` or is `--skeu-light`, and is in the
README. The scene's own marks start with `data-_skeu-`. The other `--skeu-*`
properties are tokens a theme gives to itself.

## Add a theme

1. Create `themes/<slug>/<slug>Theme.ts`, extending `cardstockTheme`. Set your
   own tooltip colours: Cardstock's do not suit other themes.
   Beside it, `<slug>Theme.doc.mjs` holds the name and description Astryx shows.
2. Put fonts in `themes/<slug>/fonts/` with their licence, and load them in
   `<slug>.fonts.css`. Use only open licences.
3. In `package.json`, add the theme to `exports` (three lines) and to
   `build:themes`.
4. Copy `looks/reference/` to `looks/<slug>/` and make it yours.
5. Add a line to `LOOKS` in `harness/themes.ts`.
6. Add it to the table in the README.

## Pictures and the site

The README, link previews and the site's icon use the pictures in
`harness/pictures/`. When a theme on the site looks different, make them again and
commit them:

```bash
npm run build:demo && npm run build:pictures
```

The moving picture, `themes.webp`, was recorded by hand, so this does not make it
again.

Every push to `main` builds and deploys the
[site](https://cixzhang.github.io/astryx-skeuomorphic/) through
`.github/workflows/pages.yml`. It needs Settings > Pages > Source set to "GitHub
Actions". To see the whole site first, run `npm run build:demo` and serve `dist/`
with any static server, such as `npx serve dist`.

## Pull requests

`main` is protected: work on a branch and open a pull request. It is squashed into
one commit when merged, so start the next piece of work on a new branch from
`main`. Say what you checked, and on which devices.

Every check above runs on the pull request, through `.github/workflows/checks.yml`.
It also builds `lib/` and `themes/` again and fails if they differ from what you
committed. On your first pull request, the checks wait until a maintainer starts them.

Keep dependencies out unless there is no other way.
