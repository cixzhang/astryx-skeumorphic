import {expect, jest, test} from '@jest/globals';
import React from 'react';
import {StyleSheet} from 'react-native';
import {act, create, type ReactTestRenderer} from 'react-test-renderer';
import {App} from '../src/App';

jest.mock('expo-gl', () => ({GLView: 'GLView'}));

/** Everything painted by the components themselves, once their styles are merged. */
function painted(tree: ReactTestRenderer) {
  const found: string[] = [];
  const walk = (node: any) => {
    if (!node || typeof node === 'string') return;
    if (node.props.testID === 'gl-diagnostics') return; // the overlay paints itself on purpose
    const {backgroundColor: ground, boxShadow: shadow, borderColor: border, borderWidth: width} = (StyleSheet.flatten(node.props.style) ?? {}) as any;
    if (ground && ground !== 'transparent' && !node.props.contentInsetAdjustmentBehavior) found.push(`${node.type} ${ground}`);
    if (shadow?.length) found.push(`${node.type} has a shadow`);
    if (width && border && border !== 'transparent') found.push(`${node.type} has a ${border} border`);
    node.children?.forEach(walk);
  };
  walk(tree.toJSON());
  return found;
}

test('Astryx’s components leave their surfaces to the scene, in every theme and mode', () => {
  let tree!: ReactTestRenderer;
  act(() => void (tree = create(<App />)));
  const choose = (label: string, value: string) => act(() =>
    tree.root.findAll(node => node.props.label === label && node.props.onChange)[0].props.onChange(value));
  for (const mode of ['light', 'dark']) {
    choose('Mode', mode);
    for (const name of ['butter', 'bakery', 'clouds']) {
      choose('Theme', name);
      expect(painted(tree)).toEqual([]);
    }
  }
});
