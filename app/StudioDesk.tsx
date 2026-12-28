import {useEffect, useState} from 'react';
import {Avatar} from '@astryxdesign/core/Avatar';
import {Badge} from '@astryxdesign/core/Badge';
import {Banner} from '@astryxdesign/core/Banner';
import {Button} from '@astryxdesign/core/Button';
import {ButtonGroup} from '@astryxdesign/core/ButtonGroup';
import type {ISODateString} from '@astryxdesign/core/Calendar';
import {Card} from '@astryxdesign/core/Card';
import {CheckboxInput} from '@astryxdesign/core/CheckboxInput';
import {CodeBlock} from '@astryxdesign/core/CodeBlock';
import {DateInput} from '@astryxdesign/core/DateInput';
import {Dialog} from '@astryxdesign/core/Dialog';
import {Divider} from '@astryxdesign/core/Divider';
import {DropdownMenu} from '@astryxdesign/core/DropdownMenu';
import {Grid} from '@astryxdesign/core/Grid';
import {Heading} from '@astryxdesign/core/Heading';
import {HStack} from '@astryxdesign/core/HStack';
import {Icon} from '@astryxdesign/core/Icon';
import {Kbd} from '@astryxdesign/core/Kbd';
import {NumberInput} from '@astryxdesign/core/NumberInput';
import {ProgressBar} from '@astryxdesign/core/ProgressBar';
import {RadioList, RadioListItem} from '@astryxdesign/core/RadioList';
import {SegmentedControl, SegmentedControlItem} from '@astryxdesign/core/SegmentedControl';
import {SelectableCard} from '@astryxdesign/core/SelectableCard';
import {Selector} from '@astryxdesign/core/Selector';
import {Slider} from '@astryxdesign/core/Slider';
import {Spinner} from '@astryxdesign/core/Spinner';
import {StackItem} from '@astryxdesign/core/Stack';
import {StatusDot} from '@astryxdesign/core/StatusDot';
import {Switch} from '@astryxdesign/core/Switch';
import {Tab, TabList} from '@astryxdesign/core/TabList';
import {Text} from '@astryxdesign/core/Text';
import {TextArea} from '@astryxdesign/core/TextArea';
import {TextInput} from '@astryxdesign/core/TextInput';
import {Tokenizer} from '@astryxdesign/core/Tokenizer';
import {ToggleButton} from '@astryxdesign/core/ToggleButton';
import {Token} from '@astryxdesign/core/Token';
import {createStaticSource} from '@astryxdesign/core/Typeahead';
import {VStack} from '@astryxdesign/core/VStack';
const PLAYER = `<!-- The latest take -->
<audio
  controls
  src="/takes/closing-chorus.mp3"
></audio>`;

const PLAYERS = ['Ada Moreau', 'Noor Haddad', 'Theo Lind', 'Imani Cole'].map(label => ({id: label, label}));
const PLAYER_SOURCE = createStaticSource(PLAYERS);
/** How many a room has headphones for. */
const HEADPHONES = 2;
const SEATS = 4;

/** A studio's booking desk, with a bit of every control. */
export function StudioDesk() {
  const [name, setName] = useState('Mara Lindqvist');
  const [room, setRoom] = useState('Studio B');
  const [people, setPeople] = useState(4);
  const [players, setPlayers] = useState(PLAYERS.slice(0, 3));
  const [notes, setNotes] = useState('');
  const [wantsPiano, setPiano] = useState(true);
  const [wantsEngineer, setEngineer] = useState(false);
  const [slot, setSlot] = useState('evening');
  const [levels, setLevels] = useState([72, 45, 58]);
  const [range, setRange] = useState<[number, number]>([25, 70]);
  const [armed, setArmed] = useState({loop: true, click: false, mute: false});
  const [day, setDay] = useState<ISODateString | undefined>('2027-01-15');
  const [isRecording, setRecording] = useState(true);
  const [isTalking, setTalking] = useState(false);
  const [tab, setTab] = useState('takes');
  const [kit, setKit] = useState('drums');
  const [isDialogOpen, setDialogOpen] = useState(false);
  const [sent, setSent] = useState(35);
  const [isSending, setSending] = useState(false);
  useEffect(() => {
    if (!isSending) return;
    const steps = [0, 15, 35, 50, 80, 100];
    const timers = steps.map((step, i) => setTimeout(() => {
      setSent(step);
      if (step === 100) setSending(false);
    }, i * 1000));
    return () => timers.forEach(clearTimeout);
  }, [isSending]);

  return (
      <VStack gap={6}>
        <Heading level={1}>Studio desk</Heading>
        <Grid columns={{minWidth: 340, max: 2}} gap={6}>
          <Card>
            <VStack gap={3}>
              <Heading level={3}>Book a room</Heading>
              <VStack gap={4}>
                <TextInput label="Name" value={name} onChange={setName} />
                <DateInput label="Day" width="100%" value={day} onChange={setDay} />
                <HStack gap={3}>
                  <Selector
                    label="Room"
                    width="100%"
                    options={['Studio A', 'Studio B', 'Live room']}
                    value={room}
                    onChange={setRoom}
                  />
                  <NumberInput
                    label="People"
                    width="100%"
                    value={people}
                    onChange={setPeople}
                    min={1}
                    max={12}
                    status={people > SEATS ? {type: 'warning', message: `Only ${SEATS} seats`} : undefined}
                  />
                </HStack>
                <Tokenizer
                  label="Players"
                  searchSource={PLAYER_SOURCE}
                  value={players}
                  onChange={setPlayers}
                  status={players.length > HEADPHONES ? {type: 'error', message: `${room} has headphones for ${HEADPHONES}`} : players.length ? {type: 'success', message: 'Headphones for everyone'} : undefined}
                />
                <RadioList
                  label="Slot"
                  orientation="horizontal"
                  value={slot}
                  onChange={(v: string) => setSlot(v)}
                >
                  <RadioListItem value="morning" label="Morning" />
                  <RadioListItem value="noon" label="Noon" />
                  <RadioListItem value="evening" label="Evening" />
                </RadioList>
                <HStack gap={5} wrap="wrap">
                  <CheckboxInput label="Tuned piano" value={wantsPiano} onChange={setPiano} />
                  <CheckboxInput
                    label="House engineer"
                    value={wantsEngineer}
                    onChange={setEngineer}
                    status={wantsEngineer && slot === 'evening' ? {type: 'warning', message: 'Costs extra after six'} : undefined}
                  />
                </HStack>
                <TextArea
                  label="Notes"
                  placeholder="Anything the desk should know"
                  value={notes}
                  onChange={setNotes}
                  rows={2}
                />
                <HStack gap={3} wrap="wrap">
                  <Button label="Book room" variant="primary" onClick={() => setDialogOpen(true)} />
                  <Button label="Check dates" />
                  <Button label="Clear" variant="ghost" onClick={() => setNotes('')} />
                  <Button label="Sold out" isDisabled />
                </HStack>
              </VStack>
            </VStack>
          </Card>

          <Card>
            <VStack gap={3}>
              <HStack gap={2} hAlign="between" vAlign="center">
                <Heading level={3}>Mixer</Heading>
                <HStack gap={2} vAlign="center">
                  <StatusDot variant={isRecording ? 'error' : 'neutral'} label="Recording status" />
                  <Text>{isRecording ? 'Recording' : 'Stopped'}</Text>
                </HStack>
              </HStack>
              <VStack gap={4}>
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
                  <ToggleButton
                    label="Loop"
                    isPressed={armed.loop}
                    onPressedChange={loop => setArmed({...armed, loop})}
                  />
                  <ToggleButton
                    label="Click"
                    isPressed={armed.click}
                    onPressedChange={click => setArmed({...armed, click})}
                  />
                  <ToggleButton
                    label="Mute"
                    isPressed={armed.mute}
                    onPressedChange={mute => setArmed({...armed, mute})}
                  />
                </HStack>
                <Divider />
                <Switch
                  label="Record"
                  labelSpacing="spread"
                  labelPosition="start"
                  value={isRecording}
                  onChange={setRecording}
                />
                <Switch label="Talkback" labelSpacing="spread" labelPosition="start" value={isTalking} onChange={setTalking} />
              </VStack>
            </VStack>
          </Card>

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
                  <StackItem size="fill">
                    <VStack gap={2}>
                      <HStack gap={2} hAlign="between" vAlign="center">
                        <Text>{row.what}</Text>
                        <Badge variant={row.color as 'green'} label={row.tag} />
                      </HStack>
                      <ProgressBar label={`${row.what} progress`} isLabelHidden value={row.done} />
                    </VStack>
                  </StackItem>
                </HStack>
              ))}
              <HStack gap={3} vAlign="center" wrap="wrap">
                <ButtonGroup label="Transport">
                  <Button label="Back" tooltip="To the start of the take" />
                  <Button label="Play" tooltip="From where you left off" />
                  <Button label="Next" tooltip="Guitar overdub" />
                </ButtonGroup>
                <DropdownMenu
                  button={{label: 'Export'}}
                  items={[{label: 'Mixdown'}, {label: 'Stems'}, {label: 'Session file'}]}
                />
                <Button label="Delete take" variant="destructive" />
              </HStack>
            </VStack>
          </Card>

          <VStack gap={6}>
            {[
              {id: 'drums', title: 'Drum kit', note: 'Five piece, mics included'},
              {id: 'keys', title: 'Electric piano', note: 'Stage model, two amps'},
            ].map(option => (
              <SelectableCard
                key={option.id}
                label={option.title}
                isSelected={kit === option.id}
                onChange={() => setKit(option.id)}
              >
                <VStack gap={0}>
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
        </Grid>

        <Grid columns={{minWidth: 340, max: 2}} gap={8}>
          <VStack gap={3}>
            <Heading level={3}>On its way</Heading>
            <VStack gap={4}>
              <HStack gap={3} vAlign="center">
                <Spinner size="lg" aria-label="Waiting for Theo" />
                <VStack gap={0}>
                  <Text>Waiting for Theo’s guitar take</Text>
                  <Text color="secondary">It lands here by itself</Text>
                </VStack>
              </HStack>
              <HStack gap={3} vAlign="center">
                <Icon icon="success" size="lg" color="success" />
                <Text>Ada’s strings are in</Text>
              </HStack>
              <ProgressBar label="Mix for Ines" value={sent} hasValueLabel />
              <ProgressBar label="Bass stems, stopped" value={62} variant="error" hasValueLabel />
              <HStack gap={3}>
                <Button label="Send the mix" icon={<Icon icon="upload" />} isLoading={isSending} onClick={() => setSending(true)} />
              </HStack>
            </VStack>
          </VStack>
          <VStack gap={3}>
            <Heading level={3}>Put the player on your site</Heading>
            <CodeBlock title="player.html" language="html" code={PLAYER} size="sm" width="100%" />
          </VStack>
        </Grid>
      <Dialog isOpen={isDialogOpen} onOpenChange={setDialogOpen}>
        <VStack gap={4}>
          <Heading level={2}>
            Hold {room} for {name}?
          </Heading>
          <Text>The desk keeps the room for 24 hours. Nothing is charged until you confirm.</Text>
          <HStack gap={3}>
            <Button label="Hold the room" variant="primary" onClick={() => setDialogOpen(false)} />
            <Button label="Not yet" onClick={() => setDialogOpen(false)} />
          </HStack>
        </VStack>
      </Dialog>
      </VStack>
  );
}
