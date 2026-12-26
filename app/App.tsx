import {useState} from 'react';
import {AppShell} from '@astryxdesign/core/AppShell';
import {HStack} from '@astryxdesign/core/HStack';
import {Switch} from '@astryxdesign/core/Switch';
import {Tab, TabList} from '@astryxdesign/core/TabList';
import {VStack} from '@astryxdesign/core/VStack';
import {GrowthJournal} from './GrowthJournal';
import {StudioDesk} from './StudioDesk';

interface AppProps {
  isDark: boolean;
  onDarkChange: (isDark: boolean) => void;
}

/** Ordinary Astryx, with no idea which theme it is in. check-pure.mjs keeps it so. */
export function App({isDark, onDarkChange}: AppProps) {
  const [page, setPage] = useState('journal');
  return (
    <AppShell height="auto" variant="section" contentPadding={6}>
      <VStack gap={4}>
        <HStack hAlign="end">
          <Switch label="Dark mode" labelPosition="start" value={isDark} onChange={onDarkChange} />
        </HStack>
        <TabList value={page} onChange={setPage}>
          <Tab value="journal" label="Growth journal" />
          <Tab value="desk" label="Studio desk" />
        </TabList>
        {page === 'journal' ? <GrowthJournal /> : <StudioDesk />}
      </VStack>
    </AppShell>
  );
}
