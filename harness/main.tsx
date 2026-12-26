// The one page every look shares. The theme and the swizzles arrive through
// the build (see vite.config.ts); nothing here or in app/ names either.
import '@astryxdesign/core/reset.css';
import '@astryxdesign/core/astryx.css';
import 'virtual:look.css';
import {Theme} from '@astryxdesign/core/theme';
import {useEffect, useState} from 'react';
import {createRoot} from 'react-dom/client';
import {isDarkOnly, theme} from 'virtual:look';
import {App} from '../app/App';

// The address holds the mode, as #light or #dark, so a link or the gallery
// around this page can set it. Without one, the page follows the system.
const system = matchMedia('(prefers-color-scheme: dark)');
const readIsDark = () => (/^#(light|dark)$/.test(location.hash) ? location.hash === '#dark' : system.matches);

function Page() {
  const [isDark, setIsDark] = useState(readIsDark);
  useEffect(() => {
    const update = () => setIsDark(readIsDark());
    window.addEventListener('hashchange', update);
    system.addEventListener('change', update);
    return () => {
      window.removeEventListener('hashchange', update);
      system.removeEventListener('change', update);
    };
  }, []);
  const change = (next: boolean) => {
    setIsDark(next);
    location.replace(location.href.split('#')[0] + (next ? '#dark' : '#light'));
  };
  return (
    <Theme theme={theme} mode={isDark || isDarkOnly ? 'dark' : 'light'}>
      <App isDark={isDark} onDarkChange={isDarkOnly ? undefined : change} />
    </Theme>
  );
}

createRoot(document.getElementById('root')!).render(<Page />);
