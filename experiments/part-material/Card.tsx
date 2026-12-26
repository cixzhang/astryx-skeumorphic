import {Card as CoreCard, type CardProps} from '@astryxdesign/core/Card';
import {usePartLayer} from './layer.ts';

export function Card(props: CardProps) {
  const isSheet = props.variant !== 'transparent' && props.variant !== 'muted';
  const ref = usePartLayer(isSheet ? 'sheet' : null);
  return <CoreCard {...props} ref={ref as React.RefObject<HTMLDivElement>} />;
}
