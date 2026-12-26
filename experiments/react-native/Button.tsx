/**
 * The one piece a theme cannot reach: Astryx's Button does not tell the theme it
 * is being pressed. This wrapper listens for the touch, and swaps the button's
 * theme rule for the pressed one until the finger lifts.
 */
import React from 'react';
import {View} from 'react-native';
import {AstryxProvider, Button as AstryxButton, useAstryx} from '@astryxdesign/react-native';
import type {ButtonProps} from '@astryxdesign/react-native';
import {pressedButton, TRAVEL} from './cardstock';

export function Button(props: ButtonProps): React.JSX.Element {
  const {mode} = useAstryx();
  const [isTouched, setTouched] = React.useState(false);
  const {variant = 'secondary'} = props;
  const isKey = variant === 'primary' || variant === 'secondary';
  const isDown = isTouched && isKey && !props.isDisabled && !props.isLoading;
  const release = () => setTouched(false);
  return (
    <View
      onTouchStart={() => setTouched(true)}
      onTouchEnd={release}
      onTouchCancel={release}
      style={{transform: [{translateY: isDown ? TRAVEL : 0}]}}>
      <AstryxProvider components={isDown ? pressedButton[mode] : undefined}>
        <AstryxButton {...props} />
      </AstryxProvider>
    </View>
  );
}
