import {useState} from 'react';
import {AppShell} from '@astryxdesign/core/AppShell';
import {HStack} from '@astryxdesign/core/HStack';
import {Switch} from '@astryxdesign/core/Switch';
import {Tab, TabList} from '@astryxdesign/core/TabList';
import {VStack} from '@astryxdesign/core/VStack';
import {GrowthJournal} from './GrowthJournal';
import {StudioDesk} from './StudioDesk';
import {WeekendPlan} from './WeekendPlan';

interface AppProps {
  isDark: boolean;
  /** Left out where there is no choice of mode. */
  onDarkChange?: (isDark: boolean) => void;
}

/** Ordinary Astryx, with no idea which theme it is in. check-pure.mjs keeps it so. */
export function App({isDark, onDarkChange}: AppProps) {
  const [page, setPage] = useState('journal');
  return (
    <AppShell height="auto" variant="section" contentPadding={0}>
      {/* Padded here and not by the shell, or tables would run to the edge of the page. */}
      <VStack gap={6} padding={6}>
        <VStack gap={4}>
          {onDarkChange && (
            <HStack hAlign="end">
              <Switch label="Dark mode" labelPosition="start" value={isDark} onChange={onDarkChange} />
            </HStack>
          )}
          <TabList value={page} onChange={setPage}>
            <Tab value="journal" label="Growth journal" />
            <Tab value="desk" label="Studio desk" />
            <Tab value="weekend" label="Weekend" />
          </TabList>
        </VStack>
        {page === 'journal' && <GrowthJournal />}
        {page === 'desk' && <StudioDesk />}
        {page === 'weekend' && <WeekendPlan />}
      </VStack>
    </AppShell>
  );
}
