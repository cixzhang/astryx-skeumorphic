import {Button as CoreButton, type ButtonProps} from '@astryxdesign/core/Button';
import {usePartLayer} from './layer.ts';

export function Button(props: ButtonProps) {
  const ref = usePartLayer(props.variant === 'ghost' ? null : 'key');
  return <CoreButton {...props} ref={ref as React.RefObject<never>} />;
}
