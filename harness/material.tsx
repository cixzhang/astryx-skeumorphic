// An app with no app shell and parts of its own, for scripts/check-material.mjs.
// It takes the place of the demo app and is not part of the site.
import {useState, type CSSProperties} from 'react';
import {Button} from '@astryxdesign/core/Button';

const box = (more: CSSProperties): CSSProperties => ({padding: 24, display: 'flex', gap: 16, alignItems: 'center', ...more});
const key: CSSProperties = {width: 160, height: 48, borderRadius: 12, border: 0, font: 'inherit'};
const CARD = 'var(--color-background-card)';

export function App() {
  const [isCard, setIsCard] = useState(false);
  return (
    <main>
      <div id="app" style={{minHeight: '100vh', background: 'var(--color-background-body)'}}>
        <header id="bar" style={box({background: 'var(--color-background-surface)'})}>
          <Button label="On a bar" />
        </header>
        <section style={box({})}>
          <div id="card" data-material="card" style={box({borderRadius: 16, background: CARD})}>
            <button id="plain" data-material="button" style={{...key, background: 'none'}}>Plain</button>
            <button id="colored" data-material="button" style={{...key, background: '#c62828', color: '#fff'}} />
          </div>
          <div id="inset" data-material="inset" style={box({borderRadius: 16, background: CARD})}>Inset</div>
          <div id="turned" data-material={isCard ? 'card' : undefined} style={box({borderRadius: 16, background: CARD})}>
            <button id="turn" onClick={() => setIsCard(!isCard)}>Turn</button>
          </div>
        </section>
        <section id="marked" data-material="page" style={box({background: '#8fb8a0'})}>
          <Button label="On a marked page" />
        </section>
        <section id="solid" style={box({background: '#8fb8a0', minHeight: 160})}>
          <Button label="On a colour" />
        </section>
      </div>
    </main>
  );
}
