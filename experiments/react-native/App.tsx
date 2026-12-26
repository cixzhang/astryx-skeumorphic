import React from 'react';
import {useColorScheme, View} from 'react-native';
import {AstryxProvider, Card, Heading, Text} from '@astryxdesign/react-native';
import {Button} from './Button';
import {cardstock} from './cardstock';

export default function App(): React.JSX.Element {
  const mode = useColorScheme() === 'dark' ? 'dark' : 'light';
  const theme = cardstock[mode];
  const paper = theme[mode].color.backgroundBody;
  return (
    <AstryxProvider theme={theme} mode={mode}>
      <View style={{flex: 1, padding: 24, paddingTop: 96, gap: 24, backgroundColor: paper}}>
        <Card>
          <View style={{gap: 12}}>
            <Heading level={3}>First steps</Heading>
            <Text>Sofa to bookcase, then a very proud sit down.</Text>
            <View style={{flexDirection: 'row', gap: 12}}>
              <Button label="Save the day" variant="primary" onPress={() => undefined} />
              <Button label="Start over" onPress={() => undefined} />
            </View>
          </View>
        </Card>
        <Card variant="blue">
          <Text>A sheet of coloured paper</Text>
        </Card>
      </View>
    </AstryxProvider>
  );
}
