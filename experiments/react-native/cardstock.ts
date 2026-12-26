/**
 * Cardstock for React Native, as plain theme data: no canvas, no added package.
 * Colours and corners are read from the web theme's own tokens, and the edges are
 * its shadow recipes (`themes/cardstock/physics.ts`) as React Native box shadows.
 */
import {neutralTheme, tokenOverridesFromCssVariables, withTokenOverrides} from '@astryxdesign/react-native';
import type {ThemeComponentOverrides, ThemeDefinition} from '@astryxdesign/react-native';
import type {BoxShadowValue} from 'react-native';
import {cardstockTheme as web} from 'astryx-skeuomorphic/themes/cardstock';

type Mode = 'light' | 'dark';
type Color = `#${string}`;
const MODES = ['light', 'dark'] as const;

const variables = {...web.localTokens, ...web.tokens} as Record<string, string>;
const tokens = {
  light: tokenOverridesFromCssVariables(variables, 'light'),
  dark: tokenOverridesFromCssVariables(variables, 'dark'),
};

/** One of the web theme's `--skeu-*` colours, as React Native writes it. */
function ink(name: string, mode: Mode): Color {
  // The reader keeps only the names it knows, so the colour travels under one.
  const read = tokenOverridesFromCssVariables({...variables, '--color-accent': `var(--skeu-${name})`}, mode);
  return read.color!.accent as Color;
}

const line = (offsetY: number, blurRadius: number, color: Color, rest?: Partial<BoxShadowValue>): BoxShadowValue => ({
  offsetX: 0,
  offsetY,
  blurRadius,
  color,
  ...rest,
});

/** `amount` of black mixed into a face: the side wall of a raised part. */
function shaded(face: string, amount: number): Color {
  const part = (at: number) =>
    Math.round(parseInt(face.slice(at, at + 2), 16) * (1 - amount))
      .toString(16)
      .padStart(2, '0');
  return `#${part(1)}${part(3)}${part(5)}`;
}

const TRAVEL = 2;

/** A sheet of paper: a lit top edge, its thickness, and a small shadow. */
const sheet = (mode: Mode): BoxShadowValue[] => [
  line(1, 0, ink('light', mode), {inset: true}),
  line(1, 0, ink('sheet-side', mode)),
  line(1.5, 3, ink('cast', mode)),
];

/** A key cut from the same paper, up or pressed down. */
function key(face: string, isDown: boolean, mode: Mode): BoxShadowValue[] {
  return [
    line(1, 0, isDown ? '#00000000' : ink('key-light', mode), {inset: true}),
    line(isDown ? 2 : -1, isDown ? 4 : 1, ink('shade', mode), {inset: true}),
    line(0, 0, shaded(face, 0.02), {spreadDistance: 1}),
    line(isDown ? 0 : TRAVEL, 0, shaded(face, 0.09), {spreadDistance: 1}),
    line(isDown ? 1 : TRAVEL + 2, isDown ? 1 : TRAVEL + 3, ink('cast', mode)),
  ];
}

type Variant = 'primary' | 'secondary';
const faceOf = (variant: Variant, mode: Mode): string =>
  variant === 'primary' ? tokens[mode].color!.accent! : ink('key', mode);

export {TRAVEL};

const buttons = (mode: Mode, isDown: boolean): ThemeComponentOverrides => ({
  Button: (['primary', 'secondary'] as const).map(variant => ({
    when: {variant},
    root: {
      backgroundColor: faceOf(variant, mode) as Color,
      boxShadow: key(faceOf(variant, mode), isDown, mode),
    },
  })),
});

/** A rule's shadow is one list for both modes, so each mode gets a theme of its own. */
const components = (mode: Mode): ThemeComponentOverrides => ({
  Card: [{when: {}, root: {boxShadow: sheet(mode)}}],
  ...buttons(mode, false),
});

export const pressedButton: Record<Mode, ThemeComponentOverrides> = {
  light: buttons('light', true),
  dark: buttons('dark', true),
};

const base = withTokenOverrides(neutralTheme, tokens);

export const cardstock = Object.fromEntries(
  MODES.map(mode => [mode, {...base, name: `cardstock-${mode}`, components: components(mode)}]),
) as Record<Mode, ThemeDefinition>;
