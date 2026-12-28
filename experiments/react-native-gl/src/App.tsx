import {AstryxAppRoot, Badge, Button, Card, Heading, ProgressBar, SegmentedControl, SegmentedControlItem, Text, TextInput} from '@astryxdesign/react-native';
import React, {useEffect, useState} from 'react';
import {ScrollView, useColorScheme, useWindowDimensions, View} from 'react-native';
import {LOOKS, RULES, SKINS, THEMES, type Name} from './looks';
import {Part, Scene} from './Scene';

const NAMES: Name[] = ['butter', 'bakery', 'clouds'];
const TITLES = {butter: 'Butter', bakery: 'Bakery', clouds: 'Clouds'};
const row = {flexDirection: 'row', gap: 12, alignItems: 'center', justifyContent: 'space-between'} as const;

/** A row of choices: the groove, and the chosen one standing in it. */
function Choice({label, value, options, onChange}: {label: string; value: string; options: Record<string, string>; onChange: (value: string) => void}) {
  const all = Object.keys(options), at = all.indexOf(value);
  return (
    <Part kind="well" target="segmented-control" extra={[{
      kind: 'key', target: 'segmented-control-item', isOn: true,
      place: ({x, y, width, height}) => ({x: x + 3 + at * ((width - 6) / all.length), y: y + 3, width: (width - 6) / all.length, height: height - 6}),
    }]}>
      <SegmentedControl label={label} layout="fill" value={value} onChange={onChange}>
        {all.map(key => <SegmentedControlItem key={key} value={key} label={options[key]} />)}
      </SegmentedControl>
    </Part>
  );
}

export function App() {
  const system = useColorScheme() === 'dark' ? 'dark' : 'light';
  const [name, setName] = useState<Name>('butter');
  const [mode, setMode] = useState<string>(system);
  const [mood, setMood] = useState('sleepy');
  const [word, setWord] = useState('Ball, about the moon');
  const [blocks, setBlocks] = useState(62);
  // CI cannot tap: with this set, each theme shows for 25 seconds in turn.
  useEffect(() => {
    if (process.env.EXPO_PUBLIC_PROBE !== '1') return;
    const timer = setInterval(() => setName(now => NAMES[(NAMES.indexOf(now) + 1) % NAMES.length]), 25_000);
    return () => clearInterval(timer);
  }, []);
  const {height} = useWindowDimensions();
  const isDark = mode === 'dark';
  const [r, g, b] = SKINS[name][isDark ? 'dark' : 'light'].ground.map(v => Math.round(v * 255));
  return (
    <AstryxAppRoot theme={THEMES[name]} components={RULES[name]} mode={isDark ? 'dark' : 'light'}>
      <ScrollView style={{flex: 1, backgroundColor: `rgb(${r}, ${g}, ${b})`}} contentInsetAdjustmentBehavior="never">
        <Scene name={name} look={LOOKS[name]} skin={SKINS[name][isDark ? 'dark' : 'light']} isDark={isDark}
          style={{minHeight: height, paddingTop: 72, paddingBottom: 48, paddingHorizontal: 18, gap: 20}}>
          <Heading level={1}>{TITLES[name]}</Heading>
          <Choice label="Theme" value={name} options={TITLES} onChange={next => setName(next as Name)} />
          <Part kind="sheet" target="card" variant="default">
            <Card>
              <View style={{gap: 20}}>
                <Choice label="Mood" value={mood} options={{sunny: 'Sunny', sleepy: 'Sleepy', stormy: 'Stormy'}} onChange={setMood} />
                <View style={{gap: 6}}>
                  <Text weight="semibold">First word</Text>
                  <Part kind="well" target="field"><TextInput label="First word" isLabelHidden value={word} onChange={setWord} /></Part>
                </View>
                <View style={{gap: 6}}>
                  <View style={row}><Text weight="semibold">Stacking blocks</Text><Text color="secondary">{`${blocks}%`}</Text></View>
                  <Part kind="well" target="progress-bar-track" extra={[{
                    kind: 'fill', target: 'progress-bar-fill', variant: 'accent', place: box => ({...box, width: (box.width * blocks) / 100}),
                  }]}><ProgressBar label="Stacking blocks" isLabelHidden value={blocks} /></Part>
                </View>
              </View>
            </Card>
          </Part>
          <View style={{...row, justifyContent: 'flex-start'}}>
            <Part kind="sheet" target="chip" variant="orange"><Badge label="Loves dogs" variant="orange" /></Part>
            <Part kind="sheet" target="chip" variant="purple"><Badge label="Hates hats" variant="purple" /></Part>
            <Part kind="sheet" target="chip" variant="green"><Badge label="New word" variant="green" /></Part>
          </View>
          <View style={row}>
            <Part kind="key" target="button" variant="primary"><Button size="lg" variant="primary" label="Add a block" onPress={() => setBlocks(n => Math.min(100, n + 8))} /></Part>
            <Part kind="key" target="button" variant="secondary"><Button size="lg" variant="secondary" label="Start over" onPress={() => setBlocks(10)} /></Part>
          </View>
          <Choice label="Mode" value={mode} options={{light: 'Light', dark: 'Dark'}} onChange={setMode} />
        </Scene>
      </ScrollView>
    </AstryxAppRoot>
  );
}
