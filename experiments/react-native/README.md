# Can a theme work in React Native without a canvas?

A test, not part of the package. One Cardstock button and two cards for
`@astryxdesign/react-native`, with no other package. Colours, corners and depths
come from the web theme's own tokens, and the edges are React Native box shadows.

## Run it

From this repository. The app and the packed file are for the test only, so delete
both afterwards:

```sh
npm pack
npx -y --package @astryxdesign/react-native@canary astryx-react-native create cardstock-test
cp experiments/react-native/*.ts experiments/react-native/*.tsx cardstock-test/
cd cardstock-test
npm install ../astryx-skeuomorphic-0.1.0.tgz --legacy-peer-deps
npx astryx-react-native run ios      # or: run android
```

`--legacy-peer-deps` is needed because this package asks for the web Astryx.

## What it showed

- **Most of Cardstock needs no drawing code.** Astryx's React Native themes take
  tokens and a list of box shadows for each component, inset ones included.
  That is enough for the paper edge, the lit top and the key's side wall.
- **A theme cannot style a press.** Astryx's `Button` has the state but does not
  pass it to theme rules, so `Button.tsx` wraps it. If Astryx passed `pressed`,
  the wrapper would go and this would be a theme alone.
- **A rule's shadow has no light and dark pair**, so this makes one theme for each.
- **Rules reach 30 components.** Sliders, checkboxes, dialogs, menus and tabs
  are not among them yet.
- **Not possible this way:** veins, stickers, and the effects that define Bubble,
  Neon, Pottery and Impasto. Those need an image or a drawing layer.

It type-checks, renders in Jest, and bundles for iOS and Android. It has been
looked at only in a browser, through `react-native-web`: not on a phone or a
simulator.
