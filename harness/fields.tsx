// A page with one of every field Astryx has, for scripts/check-fields.mjs. It
// takes the place of the demo app and is not part of the site.
import type {ReactElement} from 'react';
import {AppShell} from '@astryxdesign/core/AppShell';
import {CheckboxInput} from '@astryxdesign/core/CheckboxInput';
import {CheckboxList, CheckboxListItem} from '@astryxdesign/core/CheckboxList';
import {ComplexSelector} from '@astryxdesign/core/ComplexSelector';
import {DateInput} from '@astryxdesign/core/DateInput';
import {DateRangeInput} from '@astryxdesign/core/DateRangeInput';
import {DateTimeInput, type ISODateTimeString} from '@astryxdesign/core/DateTimeInput';
import {FileInput} from '@astryxdesign/core/FileInput';
import {Grid} from '@astryxdesign/core/Grid';
import {InputGroup, InputGroupText} from '@astryxdesign/core/InputGroup';
import {ListInput} from '@astryxdesign/core/ListInput';
import {MultiSelector} from '@astryxdesign/core/MultiSelector';
import {NumberInput} from '@astryxdesign/core/NumberInput';
import {PowerSearch} from '@astryxdesign/core/PowerSearch';
import {RadioList, RadioListItem} from '@astryxdesign/core/RadioList';
import {Selector} from '@astryxdesign/core/Selector';
import {Slider} from '@astryxdesign/core/Slider';
import {Switch} from '@astryxdesign/core/Switch';
import {Text} from '@astryxdesign/core/Text';
import {TextArea} from '@astryxdesign/core/TextArea';
import {TextInput} from '@astryxdesign/core/TextInput';
import {TimeInput, type ISOTimeString} from '@astryxdesign/core/TimeInput';
import {Tokenizer} from '@astryxdesign/core/Tokenizer';
import {createStaticSource, Typeahead} from '@astryxdesign/core/Typeahead';
import {VStack} from '@astryxdesign/core/VStack';

const PEOPLE = ['Ada', 'Noor', 'Theo'].map(label => ({id: label, label}));
const SOURCE = createStaticSource(PEOPLE);
const OPTIONS = ['Ada', 'Noor', 'Theo'];
const stay = () => {};
const status = {type: 'error', message: 'Not free that day'} as const;

/** Keyed by the component's name in Astryx. Each shows a mistake. */
const FIELDS: Record<string, ReactElement> = {
  CheckboxInput: <CheckboxInput label="Checkbox" value onChange={stay} status={status} />,
  CheckboxList: (
    <CheckboxList label="Checkbox list" value={['a']} onChange={stay} status={status}>
      <CheckboxListItem label="Ada" value="a" />
      <CheckboxListItem label="Noor" value="b" />
    </CheckboxList>
  ),
  ComplexSelector: (
    <ComplexSelector label="Complex selector" value="a" triggerLabel="Ada" onChange={stay} status={status}>
      {() => <Text>Ada</Text>}
    </ComplexSelector>
  ),
  DateInput: <DateInput label="Date" value="2027-01-15" onChange={stay} status={status} statusVariant="tooltip" />,
  DateRangeInput: <DateRangeInput label="Date range" value={{start: '2027-01-15', end: '2027-01-18'}} onChange={stay} status={status} />,
  DateTimeInput: <DateTimeInput label="Date and time" value={'2027-01-15T10:40' as ISODateTimeString} onChange={stay} status={status} />,
  FileInput: <FileInput label="File" value={null} onChange={stay} status={status} />,
  InputGroup: (
    <InputGroup label="Input group" status={status}>
      <InputGroupText>https://</InputGroupText>
      <TextInput label="Site" isLabelHidden value="studio" onChange={stay} />
    </InputGroup>
  ),
  ListInput: (
    <ListInput
      label="List"
      value={[{id: 'a', name: 'Ada'}]}
      onChange={stay}
      getItemKey={item => item.id}
      createItem={() => ({id: 'b', name: ''})}
      columns={[{key: 'name', header: 'Name', renderInput: ({item}) => <TextInput label="Name" isLabelHidden value={item.name} onChange={stay} />}]}
      status={status}
    />
  ),
  MultiSelector: <MultiSelector label="Multi selector" options={OPTIONS} value={['Ada']} onChange={stay} status={status} />,
  NumberInput: <NumberInput label="Number" value={4} onChange={stay} status={status} />,
  PowerSearch: (
    <PowerSearch
      label="Power search"
      filters={[{field: 'who', operator: 'is', value: {type: 'string', value: 'Ada'}}]}
      onChange={stay}
      config={{name: 'Fields', fields: [{key: 'who', label: 'Who', operators: [{key: 'is', label: 'is', value: {type: 'string'}}]}]}}
      status={status}
    />
  ),
  RadioList: (
    <RadioList label="Radio list" value="a" onChange={stay} status={status}>
      <RadioListItem label="Ada" value="a" />
      <RadioListItem label="Noor" value="b" />
    </RadioList>
  ),
  Selector: <Selector label="Selector" options={OPTIONS} value="Ada" onChange={stay} status={status} />,
  Slider: <Slider label="Slider" value={40} onChange={stay} status={status} />,
  Switch: <Switch label="Switch" value onChange={stay} status={status} />,
  TextArea: <TextArea label="Text area" value="Second verse, slower" rows={2} onChange={stay} status={status} />,
  TextInput: <TextInput label="Text" value="Ada" onChange={stay} status={status} />,
  TimeInput: <TimeInput label="Time" value={'10:40' as ISOTimeString} onChange={stay} status={status} />,
  Tokenizer: <Tokenizer label="Tokenizer" searchSource={SOURCE} value={PEOPLE.slice(0, 2)} onChange={stay} status={status} />,
  Typeahead: <Typeahead label="Typeahead" searchSource={SOURCE} value={PEOPLE[0]} onChange={stay} status={status} />,
};

export function App() {
  return (
    <AppShell variant="section">
      <VStack padding={6}>
        <Grid columns={{minWidth: 300, max: 3}} gap={6}>
          {Object.entries(FIELDS).map(([name, field]) => (
            <div key={name} data-field={name}>{field}</div>
          ))}
        </Grid>
      </VStack>
    </AppShell>
  );
}
