import {useState, type ReactNode} from 'react';
import {Avatar} from '@astryxdesign/core/Avatar';
import {Badge} from '@astryxdesign/core/Badge';
import {Banner} from '@astryxdesign/core/Banner';
import {Button} from '@astryxdesign/core/Button';
import {ButtonGroup} from '@astryxdesign/core/ButtonGroup';
import {Card} from '@astryxdesign/core/Card';
import {CheckboxInput} from '@astryxdesign/core/CheckboxInput';
import {Dialog} from '@astryxdesign/core/Dialog';
import {Divider} from '@astryxdesign/core/Divider';
import {DropdownMenu} from '@astryxdesign/core/DropdownMenu';
import {Heading} from '@astryxdesign/core/Heading';
import {HStack} from '@astryxdesign/core/HStack';
import {Kbd} from '@astryxdesign/core/Kbd';
import {NumberInput} from '@astryxdesign/core/NumberInput';
import {ProgressBar} from '@astryxdesign/core/ProgressBar';
import {RadioList, RadioListItem} from '@astryxdesign/core/RadioList';
import {SegmentedControl, SegmentedControlItem} from '@astryxdesign/core/SegmentedControl';
import {SelectableCard} from '@astryxdesign/core/SelectableCard';
import {Selector} from '@astryxdesign/core/Selector';
import {Slider} from '@astryxdesign/core/Slider';
import {StatusDot} from '@astryxdesign/core/StatusDot';
import {Switch} from '@astryxdesign/core/Switch';
import {Tab, TabList} from '@astryxdesign/core/TabList';
import {Text} from '@astryxdesign/core/Text';
import {TextArea} from '@astryxdesign/core/TextArea';
import {TextInput} from '@astryxdesign/core/TextInput';
import {Theme, type DefinedTheme} from '@astryxdesign/core/theme';
import {ToggleButton} from '@astryxdesign/core/ToggleButton';
import {Token} from '@astryxdesign/core/Token';
import {VStack} from '@astryxdesign/core/VStack';
import {cardstockTheme} from 'astryx-skeumorphic/themes/cardstock';
import {hifiTheme} from 'astryx-skeumorphic/themes/hifi';
import {toyboxTheme} from 'astryx-skeumorphic/themes/toybox';
import {neonTheme} from 'astryx-skeumorphic/themes/neon';
import {bubbleTheme} from 'astryx-skeumorphic/themes/bubble';
import {holidayTheme} from 'astryx-skeumorphic/themes/holiday';
import {potteryTheme} from 'astryx-skeumorphic/themes/pottery';
import {impastoTheme} from 'astryx-skeumorphic/themes/impasto';

type Mode = 'light' | 'dark';
interface Concept {
  id: string;
  name: string;
  theme: DefinedTheme;
  line: string;
}

const CONCEPTS: Concept[] = [
  {
    id: 'cardstock',
    name: 'Cardstock',
    theme: cardstockTheme,
    line: 'Heavy cotton cards on a felt desk. Smooth board buttons, short press.',
  },
  {
    id: 'hifi',
    name: 'Hi-Fi',
    theme: hifiTheme,
    line: 'Screwed-down brushed metal, backlit displays, fader sliders.',
  },
  {
    id: 'toybox',
    name: 'Toybox',
    theme: toyboxTheme,
    line: 'Glossy moulded plastic on pegboard. Chunky keys, deep press.',
  },
  {
    id: 'neon',
    name: 'Neon',
    theme: neonTheme,
    line: 'Tubes and lit acrylic on brick. A press strikes the light.',
  },
  {
    id: 'bubble',
    name: 'Bubble',
    theme: bubbleTheme,
    line: 'Soap film on bath water. Buttons squash and wobble back.',
  },
  {
    id: 'holiday',
    name: 'Holiday',
    theme: holidayTheme,
    line: 'Ribboned gifts, snow-capped buttons, candy-cane fills.',
  },
  {
    id: 'pottery',
    name: 'Pottery',
    theme: potteryTheme,
    line: 'Speckled stoneware on terracotta. Glazed tile buttons.',
  },
  {
    id: 'impasto',
    name: 'Impasto',
    theme: impastoTheme,
    line: 'Oil on canvas after Degas. Buttons are dabs of thick paint.',
  },
];

function Ground({concept, mode, className = '', children}: {
  concept: Concept;
  mode: Mode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Theme theme={concept.theme} mode={mode}>
      <div className={`ground ${className}`}>{children}</div>
    </Theme>
  );
}

/** The same small panel in every material, for a fair comparison. */
function LampPanel() {
  const [level, setLevel] = useState(62);
  const [isOn, setOn] = useState(true);
  const [scene, setScene] = useState('evening');
  return (
    <Card>
      <VStack gap={4}>
        <HStack gap={2} hAlign="between" vAlign="center">
          <Heading level={3}>Reading lamp</Heading>
          <Switch label="Lamp power" isLabelHidden value={isOn} onChange={setOn} />
        </HStack>
        <Slider
          label="Brightness"
          value={level}
          onChange={(v: number) => setLevel(v)}
          isDisabled={!isOn}
          valueDisplay="text"
          formatValue={v => `${v}%`}
        />
        <SegmentedControl label="Scene" layout="fill" value={scene} onChange={setScene}>
          <SegmentedControlItem value="day" label="Day" />
          <SegmentedControlItem value="evening" label="Dusk" />
          <SegmentedControlItem value="night" label="Night" />
        </SegmentedControl>
        <HStack gap={3}>
          <Button label="Save scene" variant="primary" />
          <Button label="Reset" onClick={() => setLevel(62)} />
        </HStack>
      </VStack>
    </Card>
  );
}

function Bench() {
  const [name, setName] = useState('Mara Lindqvist');
  const [room, setRoom] = useState('Studio B');
  const [people, setPeople] = useState(4);
  const [notes, setNotes] = useState('');
  const [wantsPiano, setPiano] = useState(true);
  const [wantsEngineer, setEngineer] = useState(false);
  const [slot, setSlot] = useState('evening');
  const [levels, setLevels] = useState([72, 45, 58]);
  const [range, setRange] = useState<[number, number]>([25, 70]);
  const [armed, setArmed] = useState({loop: true, click: false, mute: false});
  const [isRecording, setRecording] = useState(true);
  const [tab, setTab] = useState('takes');
  const [kit, setKit] = useState('drums');
  const [isDialogOpen, setDialogOpen] = useState(false);

  return (
    <div className="bench-grid">
      <div className="w7">
        <Card>
          <VStack gap={4}>
            <Heading level={3}>Book a room</Heading>
            <TextInput label="Name" value={name} onChange={setName} />
            <HStack gap={3}>
              <Selector
                label="Room"
                width="100%"
                options={['Studio A', 'Studio B', 'Live room']}
                value={room}
                onChange={setRoom}
              />
              <NumberInput label="People" width="100%" value={people} onChange={setPeople} min={1} max={12} />
            </HStack>
            <RadioList label="Slot" orientation="horizontal" value={slot} onChange={(v: string) => setSlot(v)}>
              <RadioListItem value="morning" label="Morning" />
              <RadioListItem value="afternoon" label="Afternoon" />
              <RadioListItem value="evening" label="Evening" />
            </RadioList>
            <HStack gap={5} wrap="wrap">
              <CheckboxInput label="Tuned piano" value={wantsPiano} onChange={setPiano} />
              <CheckboxInput label="House engineer" value={wantsEngineer} onChange={setEngineer} />
            </HStack>
            <TextArea label="Notes" placeholder="Anything the desk should know" value={notes} onChange={setNotes} rows={2} />
            <HStack gap={3} wrap="wrap">
              <Button label="Book room" variant="primary" onClick={() => setDialogOpen(true)} />
              <Button label="Check dates" />
              <Button label="Clear" variant="ghost" onClick={() => setNotes('')} />
              <Button label="Sold out" isDisabled />
            </HStack>
          </VStack>
        </Card>
      </div>

      <div className="w5">
        <Card>
          <VStack gap={5}>
            <HStack gap={2} hAlign="between" vAlign="center">
              <Heading level={3}>Mixer</Heading>
              <HStack gap={2} vAlign="center">
                <StatusDot variant={isRecording ? 'error' : 'neutral'} label="Recording status" />
                <Text>{isRecording ? 'Recording' : 'Stopped'}</Text>
              </HStack>
            </HStack>
            {['Vocals', 'Guitar', 'Room'].map((label, i) => (
              <Slider
                key={label}
                label={label}
                value={levels[i]}
                valueDisplay="text"
                onChange={(v: number) => setLevels(levels.map((l, j) => (j === i ? v : l)))}
              />
            ))}
            <Slider label="Trim" value={range} onChange={(v: [number, number]) => setRange(v)} />
            <HStack gap={2} wrap="wrap">
              <ToggleButton label="Loop" isPressed={armed.loop} onPressedChange={loop => setArmed({...armed, loop})} />
              <ToggleButton label="Click" isPressed={armed.click} onPressedChange={click => setArmed({...armed, click})} />
              <ToggleButton label="Mute" isPressed={armed.mute} onPressedChange={mute => setArmed({...armed, mute})} />
            </HStack>
            <Divider />
            <Switch label="Record" labelSpacing="spread" labelPosition="start" value={isRecording} onChange={setRecording} />
            <Switch label="Talkback" labelSpacing="spread" labelPosition="start" value={false} />
          </VStack>
        </Card>
      </div>

      <div className="w8">
        <Card>
          <VStack gap={4}>
            <TabList value={tab} onChange={setTab} hasDivider>
              <Tab value="takes" label="Takes" />
              <Tab value="files" label="Files" />
              <Tab value="people" label="People" />
            </TabList>
            {[
              {who: 'Ines Okafor', what: 'Second verse, slower', done: 82, tag: 'Keeper', color: 'green'},
              {who: 'Theo Brandt', what: 'Guitar overdub', done: 46, tag: 'Review', color: 'yellow'},
              {who: 'Mara Lindqvist', what: 'Room tone', done: 18, tag: 'New', color: 'blue'},
              {who: 'Priya Nair', what: 'Harmony stack', done: 64, tag: 'Review', color: 'yellow'},
              {who: 'Ines Okafor', what: 'Closing chorus', done: 91, tag: 'Keeper', color: 'green'},
            ].map(row => (
              <HStack key={row.what} gap={3} vAlign="center">
                <Avatar name={row.who} />
                <div style={{flex: 1, minWidth: 0}}>
                  <VStack gap={2}>
                    <HStack gap={2} hAlign="between" vAlign="center">
                      <Text>{row.what}</Text>
                      <Badge variant={row.color as 'green'} label={row.tag} />
                    </HStack>
                    <ProgressBar label={`${row.what} progress`} isLabelHidden value={row.done} />
                  </VStack>
                </div>
              </HStack>
            ))}
            <HStack gap={3} vAlign="center" wrap="wrap">
              <ButtonGroup label="Transport">
                <Button label="Back" />
                <Button label="Play" />
                <Button label="Next" />
              </ButtonGroup>
              <DropdownMenu
                button={{label: 'Export'}}
                items={[{label: 'Mixdown'}, {label: 'Stems'}, {label: 'Session file'}]}
              />
              <Button label="Delete take" variant="destructive" />
            </HStack>
          </VStack>
        </Card>
      </div>

      <div className="w4">
        <VStack gap={5}>
          {[
            {id: 'drums', title: 'Drum kit', note: 'Five piece, mics included'},
            {id: 'keys', title: 'Electric piano', note: 'Stage model, two amps'},
          ].map(option => (
            <SelectableCard
              key={option.id}
              label={option.title}
              isSelected={kit === option.id}
              onChange={() => setKit(option.id)}>
              <VStack gap={1}>
                <Heading level={4}>{option.title}</Heading>
                <Text color="secondary">{option.note}</Text>
              </VStack>
            </SelectableCard>
          ))}
          <Card variant="muted">
            <VStack gap={3}>
              <Text>A muted card is a tray cut into the page.</Text>
              <HStack gap={2} wrap="wrap">
                <Token label="Vinyl" />
                <Token label="Tape" color="orange" />
                <Token label="Digital" color="teal" />
              </HStack>
              <HStack gap={2} vAlign="center">
                <Kbd keys="shift+R" />
                <Text>starts a take</Text>
              </HStack>
            </VStack>
          </Card>
          <Banner status="warning" title="Studio A is closed Friday for a rewire." />
        </VStack>
      </div>

      <Dialog isOpen={isDialogOpen} onOpenChange={setDialogOpen}>
        <VStack gap={4}>
          <Heading level={2}>Hold {room} for {name}?</Heading>
          <Text>The desk keeps the room for 24 hours. Nothing is charged until you confirm.</Text>
          <HStack gap={3}>
            <Button label="Hold the room" variant="primary" onClick={() => setDialogOpen(false)} />
            <Button label="Not yet" onClick={() => setDialogOpen(false)} />
          </HStack>
        </VStack>
      </Dialog>
    </div>
  );
}

const fromHash = () =>
  CONCEPTS.find(c => c.id === window.location.hash.slice(1)) ?? CONCEPTS[0];

export function App() {
  const [concept, setConcept] = useState(fromHash);
  const [mode, setMode] = useState<Mode>(() =>
    window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light',
  );
  const select = (id: string) => {
    window.history.replaceState(null, '', `#${id}`);
    setConcept(CONCEPTS.find(c => c.id === id) ?? CONCEPTS[0]);
  };

  return (
    <>
      <div className="compare">
        {CONCEPTS.map(c => (
          <Ground key={c.id} concept={c} mode={mode}>
            <VStack gap={5}>
              <VStack gap={1}>
                <Heading level={1}>{c.name}</Heading>
                <Text>{c.line}</Text>
              </VStack>
              <LampPanel />
            </VStack>
          </Ground>
        ))}
      </div>
      <Ground concept={concept} mode={mode} className="bench">
        <div className="bench-inner">
          <HStack gap={4} vAlign="center" hAlign="between" wrap="wrap">
            <Heading level={2}>Every part in {concept.name}</Heading>
            <HStack gap={4} wrap="wrap">
              <Selector
                label="Concept"
                isLabelHidden
                width={180}
                options={CONCEPTS.map(c => ({value: c.id, label: c.name}))}
                value={concept.id}
                onChange={select}
              />
              <SegmentedControl label="Colour mode" value={mode} onChange={v => setMode(v as Mode)}>
                <SegmentedControlItem value="light" label="Light" />
                <SegmentedControlItem value="dark" label="Dark" />
              </SegmentedControl>
            </HStack>
          </HStack>
          <Bench />
        </div>
      </Ground>
    </>
  );
}
