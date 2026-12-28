// The one page every look shares. The app is plain Astryx and is rendered once:
// a change of look gives `Theme` and `Skeu` new props and leaves the rest alone.
import '@astryxdesign/core/reset.css';
import '@astryxdesign/core/astryx.css';
import '@astryxdesign/charts/charts.css';
import {Theme, type DefinedTheme} from '@astryxdesign/core/theme';
import {useEffect, useState} from 'react';
import {createRoot} from 'react-dom/client';
import {App} from '../app/App';
import {onlyMode, Skeu, type Look, type SkeuStatus} from '../scene/index';
import {LOOKS} from './themes';

const THEMES = import.meta.glob<Record<string, DefinedTheme>>(['../themes/*/*.js']);
const STYLES = import.meta.glob(['../themes/*/*.css']);
const DRAWN = import.meta.glob<Record<string, Look>>('../looks/*/index.ts');

const system = matchMedia('(prefers-color-scheme: dark)');

/**
 * The address holds the look and the mode, as #bubble/dark, so a link or the
 * site around this page can set them. Without a mode, the page follows the
 * system. `/css` on the end leaves the drawing out, to see the CSS alone.
 */
const readHash = () => {
  const [slug, mode, extra] = location.hash.slice(1).split('/');
  const look = LOOKS.find(l => l.slug === slug) ?? LOOKS[0];
  return {
    slug: look.slug,
    theme: look.theme ?? look.slug,
    isDark: mode ? mode === 'dark' : system.matches,
    isCssOnly: extra === 'css',
  };
};

async function load({slug, theme, isCssOnly}: ReturnType<typeof readHash>) {
  const [themes, looks] = await Promise.all([
    (THEMES[`../themes/${theme}/index.js`] ?? THEMES[`../themes/${theme}/${theme}.js`])(),
    DRAWN[`../looks/${slug}/index.ts`](),
    STYLES[`../themes/${theme}/${theme}.css`](),
    STYLES[`../themes/${theme}/${theme}.fonts.css`](),
  ]);
  return {theme: themes[`${theme}Theme`], look: isCssOnly ? null : looks[slug]};
}

const read = async () => {
  const wanted = readHash();
  return {...wanted, ...(await load(wanted))};
};

/**
 * Tells the site around this page how it is drawn, for its banner. A computer
 * can also draw with no graphics chip in use, which works, but not smoothly.
 */
const tell = (status: SkeuStatus) => {
  document.documentElement.dataset.status = status === 'drawn' && isSlow() ? 'slow' : status;
};
let slow: boolean | null = null;
const isSlow = () => {
  if (slow == null) {
    const gl = document.createElement('canvas').getContext('webgl2');
    // Safari and Firefox may hide the name. Then nothing is said.
    const info = gl?.getExtension('WEBGL_debug_renderer_info');
    slow = /swiftshader|llvmpipe|softpipe|basic render/i.test(String(info && gl!.getParameter(info.UNMASKED_RENDERER_WEBGL)));
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
  }
  return slow;
};

function Page({first}: {first: Awaited<ReturnType<typeof read>>}) {
  const [{slug, theme, look, isDark, isCssOnly}, setShown] = useState(first);
  useEffect(() => {
    let latest = 0;
    // What is on stays on until the next look has loaded.
    const update = async () => {
      const turn = ++latest;
      const next = await read();
      if (turn === latest) setShown(next);
    };
    window.addEventListener('hashchange', update);
    system.addEventListener('change', update);
    return () => {
      latest = -1;
      window.removeEventListener('hashchange', update);
      system.removeEventListener('change', update);
    };
  }, []);
  const change = (next: boolean) => {
    setShown(shown => ({...shown, isDark: next}));
    location.replace(`#${slug}/${next ? 'dark' : 'light'}${isCssOnly ? '/css' : ''}`);
  };
  const mode = onlyMode(theme);
  return (
    <Theme theme={theme} mode={mode ?? (isDark ? 'dark' : 'light')}>
      <Skeu look={look} onStatus={tell}>
        <App isDark={isDark} onDarkChange={mode ? undefined : change} />
      </Skeu>
    </Theme>
  );
}

createRoot(document.getElementById('root')!).render(<Page first={await read()} />);
