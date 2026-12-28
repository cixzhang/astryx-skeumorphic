import {stoneTheme, tokenOverridesFromCssVariables, withTokenOverrides} from '@astryxdesign/react-native';
import type {ColorValue as Color, ThemeComponentOverrides, ThemeDefinition} from '@astryxdesign/react-native';
import type {Look} from 'astryx-skeuomorphic';
import {bakery} from 'astryx-skeuomorphic/looks/bakery';
import {butter} from 'astryx-skeuomorphic/looks/butter';
import {clouds} from 'astryx-skeuomorphic/looks/clouds';
import recorded from './skins.json';

/** What the web theme says in one mode, already resolved: the page, its tokens, and each part's colour and corner. */
export interface Skin {
  ground: number[];
  tokens: Record<string, number[]>;
  parts: Record<string, {kind: string; color: number[]; radius: number}>;
  vars: Record<string, string>;
  words: Record<'primary' | 'secondary' | 'chosen' | 'other', Color>;
}
export type Name = 'butter' | 'bakery' | 'clouds';
export const SKINS = recorded as unknown as Record<Name, Record<'light' | 'dark', Skin>>;
export const LOOKS: Record<Name, Look> = {butter, bakery, clouds};

/** The web theme's colours, corners and sizes, as an Astryx theme. */
export const THEMES = Object.fromEntries((Object.keys(SKINS) as Name[]).map(name => {
  const read = (mode: 'light' | 'dark') => tokenOverridesFromCssVariables(SKINS[name][mode].vars, mode);
  return [name, {...withTokenOverrides(stoneTheme, {light: read('light'), dark: read('dark')}), name}];
})) as Record<Name, ThemeDefinition>;

const root = {backgroundColor: 'transparent', borderColor: 'transparent', boxShadow: []} as const;
const clear = [{when: {}, root}] as const;
/** The scene draws every surface, so Astryx's components leave theirs out. The words on it keep the web theme's colour. */
export const RULES = Object.fromEntries((Object.keys(SKINS) as Name[]).map(name => {
  const ink = (which: keyof Skin['words']) => ({color: {light: SKINS[name].light.words[which], dark: SKINS[name].dark.words[which]}});
  return [name, {
    Button: [{when: {}, root}, ...(['primary', 'secondary'] as const).map(variant => ({when: {variant}, text: ink(variant)}))],
    SegmentedControlItem: [{when: {}, root, text: ink('other')}, {when: {selected: 'true'}, text: ink('chosen')}],
    Card: clear, TextInput: clear, SegmentedControl: clear, Badge: clear,
    ProgressBar: [{when: {}, track: {backgroundColor: 'transparent'}}], ProgressBarTrack: clear, ProgressBarFill: clear,
  }];
})) as unknown as Record<Name, ThemeComponentOverrides>;
