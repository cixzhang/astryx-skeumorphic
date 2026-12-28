import {useRef, useState} from 'react';
import {Avatar} from '@astryxdesign/core/Avatar';
import {AvatarGroup, AvatarGroupOverflow} from '@astryxdesign/core/AvatarGroup';
import {Button} from '@astryxdesign/core/Button';
import {Calendar, type DateRange} from '@astryxdesign/core/Calendar';
import {Card} from '@astryxdesign/core/Card';
import {
  ChatComposer,
  ChatMessage,
  ChatMessageBubble,
  ChatMessageList,
} from '@astryxdesign/core/Chat';
import {Collapsible, CollapsibleGroup} from '@astryxdesign/core/Collapsible';
import {ComplexSelector} from '@astryxdesign/core/ComplexSelector';
import {DateTimeInput, type ISODateTimeString} from '@astryxdesign/core/DateTimeInput';
import {FileInput} from '@astryxdesign/core/FileInput';
import {Grid} from '@astryxdesign/core/Grid';
import {Heading} from '@astryxdesign/core/Heading';
import {HStack} from '@astryxdesign/core/HStack';
import {MultiSelector} from '@astryxdesign/core/MultiSelector';
import {NumberInput} from '@astryxdesign/core/NumberInput';
import {Pagination} from '@astryxdesign/core/Pagination';
import {PowerSearch, type PowerSearchConfig, type PowerSearchFilter} from '@astryxdesign/core/PowerSearch';
import {Step, Stepper} from '@astryxdesign/core/Stepper';
import {proportional, Table} from '@astryxdesign/core/Table';
import {Text} from '@astryxdesign/core/Text';
import {useToast} from '@astryxdesign/core/Toast';
import {useAnimatedLayout} from '@astryxdesign/core/hooks';
import {createStaticSource, Typeahead} from '@astryxdesign/core/Typeahead';
import {VStack} from '@astryxdesign/core/VStack';

const PACKING = [
  {id: 'blanket', thing: 'Dog blanket', who: 'Sam', count: '1'},
  {id: 'cups', thing: 'Sippy cups', who: 'Noor', count: '3'},
  {id: 'boots', thing: 'Rain boots', who: 'Sam', count: '1 pair'},
  {id: 'books', thing: 'Bedtime books', who: 'Noor', count: '4'},
  {id: 'monitor', thing: 'Baby monitor', who: 'Grandma', count: '1'},
  {id: 'snacks', thing: 'Train snacks', who: 'Sam', count: 'Too many'},
  {id: 'pyjamas', thing: 'Warm pyjamas', who: 'Noor', count: '2'},
  {id: 'blocks', thing: 'Stacking blocks', who: 'Grandma', count: '12'},
];
const ROWS = 4;
const PACKING_SEARCH: PowerSearchConfig = {
  name: 'Packing',
  contentSearchFieldKey: 'text',
  fields: [
    {key: 'text', label: 'Thing or person', operators: [{key: 'contains', label: 'contains', value: {type: 'string'}}]},
    {
      key: 'who',
      label: 'Who',
      operators: [{key: 'is', label: 'is', value: {type: 'enum', values: ['Sam', 'Noor', 'Grandma'].map(who => ({value: who, label: who}))}}],
    },
  ],
};

const STATIONS = ['Harbour Street', 'Old Mill', 'Central', 'Park Gate', 'Riverside'].map(label => ({id: label, label}));
const STATION_SOURCE = createStaticSource(STATIONS);
/** The last train that gets there before bedtime. */
const LAST_TRAIN = '17:00';

const NOTES = [
  {id: 'sleep', title: 'Sleep', detail: 'Down at seven, up at six. The blanket goes everywhere.'},
  {id: 'food', title: 'Food', detail: 'Yoghurt, toast and anything on someone else’s plate.'},
  {id: 'doctor', title: 'If something is wrong', detail: 'Call Sam first, then the number on the fridge.'},
];

/** A family trip, showing the larger components. */
export function WeekendPlan() {
  const toast = useToast();
  const notesRef = useRef<HTMLDivElement>(null);
  const animatedLayout = useAnimatedLayout({containerRef: notesRef});
  const [dates, setDates] = useState<DateRange | null>({start: '2027-01-15', end: '2027-01-18'});
  const [step, setStep] = useState(1);
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState<readonly PowerSearchFilter[]>([]);
  const [train, setTrain] = useState<ISODateTimeString | undefined>('2027-01-15T10:40' as ISODateTimeString);
  const [station, setStation] = useState<(typeof STATIONS)[number] | null>(STATIONS[2]);
  const [luggage, setLuggage] = useState({bags: 3, prams: 1});
  const [helpers, setHelpers] = useState(['Grandma', 'Uncle Theo']);
  const [ticket, setTicket] = useState<File | File[] | null>(null);
  const [replies, setReplies] = useState<string[]>([]);

  const found = PACKING.filter(item =>
    filters.every(({field, value}) => {
      const wanted = 'value' in value ? String(value.value).toLowerCase() : '';
      return field === 'who' ? item.who.toLowerCase() === wanted : `${item.thing} ${item.who}`.toLowerCase().includes(wanted);
    }),
  );
  const isLate = train !== undefined && train.slice(11, 16) > LAST_TRAIN;

  return (
    <VStack gap={8}>
      <HStack gap={3} vAlign="center" hAlign="between" wrap="wrap">
        <VStack gap={0}>
          <Heading level={1}>Weekend at Grandma’s</Heading>
          <Text color="secondary">Three nights, one train, one very large bag</Text>
        </VStack>
        <HStack gap={4} vAlign="center">
          <AvatarGroup>
            <Avatar name="Sam Hale" />
            <Avatar name="Noor Hale" />
            <Avatar name="Juniper Hale" />
            <AvatarGroupOverflow count={2} />
          </AvatarGroup>
          <Button label="Share the plan" variant="primary" onClick={() => toast({body: 'Everyone has the plan now.', uniqueID: 'plan-shared'})} />
        </HStack>
      </HStack>

      <Stepper activeStep={step} onStepClick={setStep} label="Getting ready">
        <Step step={0} label="Dates" />
        <Step step={1} label="Packing" />
        <Step step={2} label="Train" />
        <Step step={3} label="Arrive" />
      </Stepper>

      <Grid columns={{minWidth: 340, max: 2}} gap={8}>
        <Card>
          {/* The calendar brings its own space. */}
          <VStack gap={0}>
            <Heading level={3}>When</Heading>
            <Calendar mode="range" value={dates} onChange={setDates} focusDate="2027-01-15" />
          </VStack>
        </Card>
        <VStack gap={3} paddingBlockStart={4}>
          <Heading level={3}>Who brings what</Heading>
          <VStack gap={4}>
            <PowerSearch
              label="Find a thing"
              isLabelHidden
              placeholder="Find a thing, or who has it"
              config={PACKING_SEARCH}
              filters={filters}
              onChange={next => {
                setFilters(next);
                setPage(1);
              }}
            />
            <Table
              data={found.slice((page - 1) * ROWS, page * ROWS)}
              idKey="id"
              hasHover
              columns={[
                {key: 'thing', header: 'Thing', width: proportional(3, {minWidth: 60})},
                {key: 'who', header: 'Who', width: proportional(2, {minWidth: 60})},
                {key: 'count', header: 'Count', width: proportional(2, {minWidth: 60})},
              ]}
            />
            <Pagination label="Packing list" page={page} onChange={setPage} totalItems={found.length} pageSize={ROWS} />
          </VStack>
        </VStack>
      </Grid>

      <VStack gap={3}>
        <Heading level={3}>Getting there</Heading>
        <Grid columns={{minWidth: 340, max: 2}} gap={4}>
          <DateTimeInput
            label="Train leaves"
            value={train}
            onChange={setTrain}
            status={isLate ? {type: 'warning', message: 'She will be asleep by then'} : undefined}
          />
          <HStack gap={3}>
            <Typeahead label="From" searchSource={STATION_SOURCE} value={station} onChange={setStation} hasEntriesOnFocus width="100%" />
            <ComplexSelector
              label="Luggage"
              width="100%"
              value={luggage}
              onChange={setLuggage}
              triggerLabel={`${luggage.bags} bags, ${luggage.prams} pram${luggage.prams === 1 ? '' : 's'}`}
            >
              {(value, onChange, close) => (
                <VStack gap={3} padding={4}>
                  <NumberInput label="Bags" value={value.bags} min={0} max={9} onChange={bags => onChange({...value, bags})} />
                  <NumberInput label="Prams" value={value.prams} min={0} max={2} onChange={prams => onChange({...value, prams})} />
                  <Button label="That is all" onClick={close} />
                </VStack>
              )}
            </ComplexSelector>
          </HStack>
        </Grid>
      </VStack>

      <Grid columns={{minWidth: 340, max: 2}} gap={8}>
        {/* So does the list of messages. */}
        <VStack gap={0}>
          <Heading level={3}>Family chat</Heading>
          <ChatMessageList align="top">
            <ChatMessage sender="assistant" name="Grandma" avatar={<Avatar name="Rosa Hale" />}>
              <ChatMessageBubble>Is she still scared of the hoover?</ChatMessageBubble>
            </ChatMessage>
            <ChatMessage sender="user">
              <ChatMessageBubble>She rides it now.</ChatMessageBubble>
            </ChatMessage>
            <ChatMessage sender="assistant" name="Grandma" avatar={<Avatar name="Rosa Hale" />}>
              <ChatMessageBubble>Then I will hide the good rug.</ChatMessageBubble>
            </ChatMessage>
            {replies.map((reply, i) => (
              <ChatMessage key={i} sender="user">
                <ChatMessageBubble>{reply}</ChatMessageBubble>
              </ChatMessage>
            ))}
          </ChatMessageList>
          <ChatComposer placeholder="Write to the family" onSubmit={reply => setReplies([...replies, reply])} />
        </VStack>
        <VStack gap={1}>
          <Heading level={3}>Notes for Grandma</Heading>
          <VStack ref={notesRef} gap={4}>
            <CollapsibleGroup type="single" hasDividers defaultValue="sleep">
              {NOTES.map(note => (
                <Collapsible key={note.id} trigger={<Text weight="medium">{note.title}</Text>} value={note.id} animatedLayout={animatedLayout}>
                  <Text>{note.detail}</Text>
                </Collapsible>
              ))}
            </CollapsibleGroup>
            <MultiSelector
              label="Who is helping"
              options={['Grandma', 'Uncle Theo', 'Aunt Ines', 'The dog']}
              value={helpers}
              onChange={setHelpers}
            />
            <FileInput label="Train tickets" mode="dropzone" value={ticket} onChange={setTicket} />
          </VStack>
        </VStack>
      </Grid>
    </VStack>
  );
}
