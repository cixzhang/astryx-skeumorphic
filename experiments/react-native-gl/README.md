# The web themes on a phone

An Expo app that draws Butter, Bakery and Clouds behind Astryx's React Native
components. The looks are the web package's own, unchanged: the same shaders, the
same press, the same clouds. A test, not part of the package.

## Run it on iOS

On a Mac with Xcode, from this folder:

```sh
npm install
npx expo run:ios            # the simulator
npx expo run:ios --device   # a phone, which is the one that says how fast it is
```

It has native code, so it does not open in Expo Go. For a phone, change
`ios.bundleIdentifier` in `app.json` to one of yours.

## How it works

- `Scene` puts one `expo-gl` canvas behind the scrolling content, and hands the
  look a frame, as the web scene does.
- `Part` says what a component is. The web scene finds parts by their class
  names. React Native has none, so each component is wrapped.
- `looks.ts` gives Astryx the web theme's colours and corners, and clears each
  component's own surface so that the drawing shows.
- `skins.json` holds those colours, recorded from the web themes in a browser.

## What is not known yet

It type-checks, renders in Jest with Astryx's real components, bundles for iOS,
and generates its Xcode project. The drawing has been seen only in a browser,
with plain stand-ins for the components. **It has not run on a simulator or a
phone.** Look at these first:

- **The shaders.** iOS compiles them with Apple's OpenGL ES, not with Safari's WebGL.
- **Speed**, most of all Clouds, which never stops moving.
- **Scrolling.** The canvas is as tall as the content. A long screen needs one
  the size of the window instead.

## What is missing

- **Sliders and switches.** Astryx's rules cannot clear their surfaces yet.
- **The other five themes.** Cardstock, Pottery, Bubble, Holiday and Neon also ask the
  page where words are, what stands beside a part, or for a painted texture.
- **Dialogs and sheets**, which need a scene of their own.
- **The web themes' fonts.**
