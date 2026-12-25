// The one page every look shares. The theme and the swizzles arrive through
// the build (see vite.config.ts); nothing here or in app/ names either.
import '@astryxdesign/core/reset.css';
import '@astryxdesign/core/astryx.css';
import 'virtual:look.css';
import {Theme} from '@astryxdesign/core/theme';
import {useEffect, useState} from 'react';
import {createRoot} from 'react-dom/client';
import {theme} from 'virtual:look';
import {App} from '../app/App';

type Mode = 'light' | 'dark' | 'system';
const readMode = (): Mode => {
  const hash = location.hash.slice(1);
  return hash === 'light' || hash === 'dark' ? hash : 'system';
};

function Page() {
  const [mode, setMode] = useState(readMode);
  useEffect(() => {
    const update = () => setMode(readMode());
    window.addEventListener('hashchange', update);
    return () => window.removeEventListener('hashchange', update);
  }, []);
  return (
    <Theme theme={theme} mode={mode}>
      <App />
    </Theme>
  );
}

createRoot(document.getElementById('root')!).render(<Page />);
