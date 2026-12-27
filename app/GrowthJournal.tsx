import {useState} from 'react';
import {Avatar} from '@astryxdesign/core/Avatar';
import {Badge} from '@astryxdesign/core/Badge';
import {Button} from '@astryxdesign/core/Button';
import {Card} from '@astryxdesign/core/Card';
import {CheckboxInput} from '@astryxdesign/core/CheckboxInput';
import {Dialog} from '@astryxdesign/core/Dialog';
import {Divider} from '@astryxdesign/core/Divider';
import {Grid} from '@astryxdesign/core/Grid';
import {Heading} from '@astryxdesign/core/Heading';
import {HStack} from '@astryxdesign/core/HStack';
import {Icon} from '@astryxdesign/core/Icon';
import {ProgressBar} from '@astryxdesign/core/ProgressBar';
import {SegmentedControl, SegmentedControlItem} from '@astryxdesign/core/SegmentedControl';
import {Slider} from '@astryxdesign/core/Slider';
import {StackItem} from '@astryxdesign/core/Stack';
import {Text} from '@astryxdesign/core/Text';
import {TextArea} from '@astryxdesign/core/TextArea';
import {Token} from '@astryxdesign/core/Token';
import {VStack} from '@astryxdesign/core/VStack';

const FACTS = [
  {label: 'Age', value: '14 months'},
  {label: 'Height', value: '77 cm'},
  {label: 'Words', value: '9'},
  {label: 'Teeth', value: '6'},
];

const LEARNING = [
  {skill: 'Walking alone', done: 85, note: 'Four steps to the sofa'},
  {skill: 'Using a spoon', done: 40, note: 'Mostly on the floor'},
  {skill: 'Pointing at things', done: 95, note: 'Every single dog'},
  {skill: 'Stacking blocks', done: 60, note: 'Three high, then a crash'},
];

const FIRSTS = [
  {title: 'First steps', when: '3 December', detail: 'Sofa to bookcase, then a very proud sit down.', tint: 'yellow'},
  {title: 'First word', when: '18 November', detail: '“Ball”, about the moon.', tint: 'blue'},
  {title: 'First haircut', when: '2 November', detail: 'One curl kept in the envelope.', tint: 'pink'},
] as const;

/** A child's early years, kept like an album. */
export function GrowthJournal() {
  const [mood, setMood] = useState('sunny');
  const [sleep, setSleep] = useState(11);
  const [note, setNote] = useState('');
  const [today, setToday] = useState({story: true, bath: true, outside: false});
  const [isAdding, setAdding] = useState(false);

  return (
    <VStack gap={8}>
      <HStack gap={3} vAlign="center" hAlign="between" wrap="wrap">
        <HStack gap={3} vAlign="center">
          <Avatar name="Juniper Hale" size="lg" />
          <VStack gap={0}>
            <Heading level={1}>Juniper’s first years</Heading>
            <Text color="secondary">Kept by Sam and Noor</Text>
          </VStack>
        </HStack>
        <Button label="Add a memory" variant="primary" onClick={() => setAdding(true)} />
      </HStack>

      <HStack gap={6} wrap="wrap">
        {FACTS.map(fact => (
          <VStack key={fact.label} gap={0}>
            <Text color="secondary">{fact.label}</Text>
            <Heading level={2}>{fact.value}</Heading>
          </VStack>
        ))}
      </HStack>

      <Grid columns={{minWidth: 340, max: 2}} gap={8}>
        <Card>
          <VStack gap={3}>
            <Heading level={3}>Today</Heading>
            <VStack gap={4}>
              <SegmentedControl label="Mood" layout="fill" value={mood} onChange={setMood}>
                <SegmentedControlItem value="sunny" label="Sunny" />
                <SegmentedControlItem value="sleepy" label="Sleepy" />
                <SegmentedControlItem value="stormy" label="Stormy" />
              </SegmentedControl>
              <Slider
                label="Sleep"
                min={6}
                max={16}
                value={sleep}
                onChange={(hours: number) => setSleep(hours)}
                valueDisplay="text"
                formatValue={hours => `${hours} hours`}
              />
              <HStack gap={5} wrap="wrap">
                <CheckboxInput label="Bedtime story" value={today.story} onChange={story => setToday({...today, story})} />
                <CheckboxInput label="Bath" value={today.bath} onChange={bath => setToday({...today, bath})} />
                <CheckboxInput label="Played outside" value={today.outside} onChange={outside => setToday({...today, outside})} />
              </HStack>
              <TextArea
                label="Something to remember"
                placeholder="A small thing you would hate to forget"
                value={note}
                onChange={setNote}
                rows={3}
              />
              <HStack gap={3}>
                <Button label="Save the day" variant="primary" />
                <Button label="Start over" onClick={() => setNote('')} />
              </HStack>
            </VStack>
          </VStack>
        </Card>

        <VStack gap={3} paddingBlockStart={4}>
          <HStack gap={2} hAlign="between" vAlign="center">
            <Heading level={3}>Learning now</Heading>
            <Badge variant="green" label="4 skills" />
          </HStack>
          <VStack gap={4}>
            {LEARNING.map(({skill, done, note: detail}) => (
              <VStack key={skill} gap={1}>
                <HStack gap={2} hAlign="between">
                  <Text>{skill}</Text>
                  <Text color="secondary">{detail}</Text>
                </HStack>
                <ProgressBar label={skill} isLabelHidden value={done} />
              </VStack>
            ))}
            <Divider />
            <HStack gap={2} wrap="wrap">
              <Token label="Loves dogs" color="orange" />
              <Token label="Hates hats" color="purple" />
              <Token label="Left handed?" color="teal" />
            </HStack>
          </VStack>
        </VStack>
      </Grid>

      <VStack gap={3}>
        <Heading level={3}>Firsts</Heading>
        <Grid columns={{minWidth: 240, max: 3}} gap={6}>
          {FIRSTS.map(first => (
            <Card key={first.title} variant={first.tint}>
              <VStack gap={0}>
                <Text color="secondary">{first.when}</Text>
                <Heading level={4}>{first.title}</Heading>
                <Text>{first.detail}</Text>
              </VStack>
            </Card>
          ))}
        </Grid>
      </VStack>

      <Divider />

      <HStack gap={4} vAlign="center" wrap="wrap">
        <StackItem size="fill">
          <VStack gap={0}>
            <Heading level={3}>The first year is ready to print</Heading>
            <Text color="secondary">52 pages, from the hospital bracelet to the birthday cake.</Text>
          </VStack>
        </StackItem>
        <Button label="Look through it" icon={<Icon icon="externalLink" />} />
      </HStack>

      <Dialog isOpen={isAdding} onOpenChange={setAdding}>
        <VStack gap={4}>
          <Heading level={2}>What happened?</Heading>
          <TextArea label="In your words" value={note} onChange={setNote} rows={4} />
          <HStack gap={3}>
            <Button label="Keep it" variant="primary" onClick={() => setAdding(false)} />
            <Button label="Not now" onClick={() => setAdding(false)} />
          </HStack>
        </VStack>
      </Dialog>
    </VStack>
  );
}
