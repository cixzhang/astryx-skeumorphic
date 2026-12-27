// The site: a panel to pick a theme and install it, beside the demo in a frame.
// The panel wears the theme that is on, and each card the theme it stands for.
import '@astryxdesign/core/reset.css';
import '@astryxdesign/core/astryx.css';
import {AppShell} from '@astryxdesign/core/AppShell';
import {Banner} from '@astryxdesign/core/Banner';
import {Button} from '@astryxdesign/core/Button';
import {CodeBlock} from '@astryxdesign/core/CodeBlock';
import {Divider} from '@astryxdesign/core/Divider';
import {Heading} from '@astryxdesign/core/Heading';
import {HStack} from '@astryxdesign/core/HStack';
import {Layout, LayoutContent, LayoutHeader, LayoutPanel} from '@astryxdesign/core/Layout';
import {Link} from '@astryxdesign/core/Link';
import {ScrollableArea} from '@astryxdesign/core/ScrollableArea';
import {SelectableCard} from '@astryxdesign/core/SelectableCard';
import {SelectableCardGroup} from '@astryxdesign/core/SelectableCardGroup';
import {Text} from '@astryxdesign/core/Text';
import {VStack} from '@astryxdesign/core/VStack';
import {useMediaQuery} from '@astryxdesign/core/hooks';
import {Theme, type DefinedTheme} from '@astryxdesign/core/theme';
import {useEffect, useRef, useState} from 'react';
import {createRoot} from 'react-dom/client';
import {onlyMode} from '../scene/onlyMode';
import {Skeu} from '../scene/Skeu';
import type {Look} from '../scene/types';
import './site.css';
import {LOOKS} from './themes';

const THEMES = import.meta.glob<Record<string, DefinedTheme>>(
  ['../themes/*/*.js', '!../themes/{hifi,toybox,impasto}/*'], {eager: true});
import.meta.glob(['../themes/*/*.css', '!../themes/{hifi,toybox,impasto}/*'], {eager: true});

const REPO = 'https://github.com/cixzhang/astryx-skeuomorphic';
const SHOWN = LOOKS.filter(l => !l.isHidden && !l.isOffSite)
  .map(look => ({...look, theme: (THEMES[`../themes/${look.slug}/index.js`] ?? THEMES[`../themes/${look.slug}/${look.slug}.js`])[`${look.slug}Theme`]}));
/** What the cards are drawn with. */
const DRAWN = import.meta.glob<Record<string, Look>>(['../looks/*/index.ts', '!../looks/{hifi,toybox,impasto,reference}/*']);
type Mode = 'light' | 'dark';

const fromHash = () => SHOWN.find(l => l.slug === location.hash.slice(1)) ?? SHOWN[0];

/** What to say when a device cannot show the themes as they are meant to look. */
const NOTES: Record<string, [title: string, description: string]> = {
  old: ['This browser is too old for these themes', 'They need Safari 17.5, Chrome 123, Firefox 146, or anything newer.'],
  unsupported: ['You’re seeing the plain version', 'The materials need WebGL 2, which is off or missing in this browser.'],
  failed: ['You’re seeing the plain version of this theme', 'This device’s graphics couldn’t draw it. Others may still work.'],
  lost: ['You’re seeing the plain version', 'The browser stopped the graphics. Reload the page to bring them back.'],
  contrast: ['You’re seeing the plain version', 'Your device is set to higher contrast or its own colours.'],
  slow: ['Motion may stutter', 'This browser isn’t using a graphics chip. Turning on graphics acceleration in its settings can help.'],
};
const isOld = !CSS.supports('color', 'light-dark(red, red)') || !('CSSScopeRule' in window);

const usage = (slug: string) => `import {Theme} from '@astryxdesign/core/theme';
import {${slug}Theme} from 'astryx-skeuomorphic/themes/${slug}';
import {Skeu} from 'astryx-skeuomorphic';
import {${slug}} from 'astryx-skeuomorphic/looks/${slug}';
import '@astryxdesign/core/reset.css';
import '@astryxdesign/core/astryx.css';
import 'astryx-skeuomorphic/themes/${slug}.css';
import 'astryx-skeuomorphic/themes/${slug}.fonts.css'; // optional

<Theme theme={${slug}Theme}>
  <Skeu look={${slug}}>
    <App />
  </Skeu>
</Theme>`;

const SHELL = `// In your app
<AppShell variant="section">`;

const OWN = `import {defineTheme} from '@astryxdesign/core/theme';
import {cardstockTheme} from 'astryx-skeuomorphic/themes/cardstock';

export const slateTheme = defineTheme({
  name: 'slate',
  extends: cardstockTheme,
  localTokens: {
    '--skeu-travel': '4px',
    '--skeu-key': ['#e3e6e8', '#3a4248'],
  },
});`;

const choose = (slug: string) => {
  location.hash = slug;
};

function Picker({slug, mode, isStrip}: {slug: string; mode: Mode; isStrip: boolean}) {
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const show = () => list.current?.querySelector('input:checked')?.closest('.astryx-card')?.scrollIntoView({block: 'nearest', inline: 'center'});
    // The row can only scroll once it has been measured.
    const wait = setTimeout(show, 150);
    return () => clearTimeout(wait);
  }, [slug, isStrip]);
  return (
    <SelectableCardGroup
      ref={list}
      label="Theme"
      isLabelHidden
      orientation={isStrip ? 'horizontal' : 'vertical'}
      controlStyle={isStrip ? undefined : {gap: 'var(--spacing-5)'}}
      value={slug}
      onChange={choose}
    >
      {SHOWN.map(({slug: value, name, line, theme}) => {
        return (
          <Theme key={value} theme={theme} mode={onlyMode(theme) ?? mode}>
            <SelectableCard value={value} label={name} padding={isStrip ? 4 : 5} renderIndicator={() => null}>
              <HStack gap={3} vAlign="center" hAlign="between">
                <VStack gap={0.5}>
                  <Heading level={isStrip ? 4 : 3}>{name}</Heading>
                  {!isStrip && <Text type="supporting" color="secondary">{line}</Text>}
                </VStack>
                {!isStrip && (
                  <Button
                    label={value === slug ? 'Showing' : 'Try it'}
                    aria-label={value === slug ? `Showing ${name}` : `Try ${name}`}
                    variant="secondary"
                    className="whole"
                    onClick={() => choose(value)}
                  />
                )}
              </HStack>
            </SelectableCard>
          </Theme>
        );
      })}
    </SelectableCardGroup>
  );
}

function Install({slug, name}: {slug: string; name: string}) {
  return (
    <VStack gap={6}>
      <VStack gap={4}>
        <Heading level={2}>Install {name}</Heading>
        <Text color="secondary">For a React app that uses Astryx 0.7.</Text>
        <CodeBlock title="1. Add the package" code="npm install github:cixzhang/astryx-skeuomorphic" language="bash" size="sm" width="100%" isWrapped hasCopyButton />
        <CodeBlock title="2. Wrap your app" code={usage(slug)} language="tsx" size="sm" width="100%" hasCopyButton />
        <CodeBlock title="3. Let the material show through" code={SHELL} language="tsx" size="sm" width="100%" hasCopyButton />
        <Text type="supporting" color="secondary">
          Switching themes in your app? Change the theme and the look at the same time.
        </Text>
        <Text type="supporting" color="secondary">
          Browsers without WebGL 2 show a simpler version of the theme. You don’t need to do anything for that.
        </Text>
      </VStack>
      <VStack gap={4}>
        <Heading level={2}>Make your own</Heading>
        <Text color="secondary">Every theme extends Cardstock and changes its material tokens, so yours can too.</Text>
        <CodeBlock title="A slate theme" code={OWN} language="tsx" size="sm" width="100%" hasCopyButton />
      </VStack>
      <Divider />
      <Text type="supporting" color="secondary">
        <Link type="supporting" hasUnderline href={REPO}>Source and docs on GitHub</Link>. Something look wrong?{' '}
        <Link type="supporting" hasUnderline href={`${REPO}/issues/new`}>Report an issue</Link>. MIT licence; fonts under the SIL Open Font License.
      </Text>
    </VStack>
  );
}

/** Follows the demo: its own dark mode switch, and how it says it is drawn. */
function useDemo(slug: string) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [mode, setMode] = useState<Mode>(matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  const [status, setStatus] = useState(isOld ? 'old' : '');
  const latest = useRef(mode);
  latest.current = mode;
  useEffect(() => {
    const el = frame.current!;
    let wait = 0;
    let marks: MutationObserver | undefined;
    const follow = () => {
      const {hash} = el.contentWindow!.location;
      if (hash) setMode(hash.endsWith('/dark') ? 'dark' : 'light');
    };
    const listen = () => {
      follow();
      el.contentWindow!.addEventListener('hashchange', follow);
      const page = el.contentDocument!.documentElement;
      const read = () => {
        clearTimeout(wait);
        const next = page.dataset.status ?? '';
        // Lost graphics often come back by themselves.
        if (next === 'lost') wait = window.setTimeout(setStatus, 2000, next);
        else setStatus(next);
      };
      marks?.disconnect();
      if (isOld) return;
      marks = new MutationObserver(read);
      marks.observe(page, {attributes: true, attributeFilter: ['data-status']});
      read();
    };
    el.addEventListener('load', listen);
    return () => {
      clearTimeout(wait);
      marks?.disconnect();
      el.removeEventListener('load', listen);
    };
  }, []);
  useEffect(() => {
    // Only the hash changes, so the demo keeps its place and swaps the look.
    // Replace, so that Back goes to the last theme and not through the frame.
    frame.current!.contentWindow!.location.replace(new URL(`./demo/index.html#${slug}/${latest.current}`, location.href));
  }, [slug]);
  return {frame, mode, status};
}

/** The looks of the drawn cards, loaded once the page is up. */
function useLooks() {
  const [looks, setLooks] = useState<Record<string, Look>>();
  useEffect(() => {
    Promise.all(Object.entries(DRAWN).map(async ([path, load]) => {
      const slug = path.split('/')[2];
      return [slug, (await load())[slug]] as const;
    })).then(found => setLooks(Object.fromEntries(found)), console.error);
  }, []);
  return looks;
}

function Site() {
  const looks = useLooks();
  const [{slug, name, theme}, setLook] = useState(fromHash);
  const [isInstalling, setInstalling] = useState(false);
  const isNarrow = useMediaQuery('(max-width: 860px)');
  const {frame, mode, status} = useDemo(slug);
  useEffect(() => {
    const update = () => {
      setLook(fromHash());
      setInstalling(false);
    };
    addEventListener('hashchange', update);
    return () => removeEventListener('hashchange', update);
  }, []);
  const note = NOTES[status];
  const showsInstall = isNarrow && isInstalling;
  // Beside a theme with one mode, the other cards take that mode too.
  const shownMode = onlyMode(theme) ?? mode;
  const picker = <Picker slug={slug} mode={shownMode} isStrip={isNarrow} />;
  return (
    <Theme theme={theme} mode={shownMode}>
      <Skeu look={looks?.[slug]} looks={looks}>
      <AppShell height="fill" variant="section" contentPadding={0}>
        <Layout
          height="fill"
          header={isNarrow ? (
            <LayoutHeader hasDivider padding={0}>
              <VStack gap={0}>
                <HStack hAlign="between" vAlign="center" gap={3} paddingInline={4} paddingBlockStart={2}>
                  <Heading level={1} className="short">Skeuomorphic Astryx themes</Heading>
                  <Button label={isInstalling ? 'See demo' : 'Install'} size="sm" className="whole" onClick={() => setInstalling(!isInstalling)} />
                </HStack>
                {/* It cuts off what reaches past it, so leave room for Neon's bezel and every shadow. */}
                <ScrollableArea axis="inline" label="Themes" paddingInline={4} paddingBlockEnd={4} paddingBlockStart={3}>
                  <div className="strip">{picker}</div>
                </ScrollableArea>
              </VStack>
            </LayoutHeader>
          ) : undefined}
          start={isNarrow ? undefined : (
            <LayoutPanel width={400} hasDivider padding={6} label="Themes" role="complementary">
              <VStack gap={6}>
                <VStack gap={2}>
                  <Heading level={1}>Skeuomorphic Astryx themes</Heading>
                  <Text color="secondary">
                    Seven themes that make <Link href="https://github.com/meta/astryx">Astryx</Link> look like real
                    materials. Press the buttons, drag the sliders and scroll.
                  </Text>
                </VStack>
                {picker}
                <Install slug={slug} name={name} />
              </VStack>
            </LayoutPanel>
          )}
          content={
            <LayoutContent padding={0} isScrollable={showsInstall}>
              {showsInstall && <VStack paddingInline={4} paddingBlock={5}><Install slug={slug} name={name} /></VStack>}
              <div className="stage" hidden={showsInstall} style={showsInstall ? {display: 'none'} : undefined}>
                {note && <Banner key={status} status="warning" container="section" title={note[0]} description={note[1]} isDismissable />}
                <iframe ref={frame} className="frame" title={`Demo app in the ${name} theme`} />
              </div>
            </LayoutContent>
          }
        />
      </AppShell>
      </Skeu>
    </Theme>
  );
}

createRoot(document.getElementById('root')!).render(<Site />);
