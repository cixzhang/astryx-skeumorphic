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
          <div id="card" data-skeu-shape="card" style={box({borderRadius: 16, background: CARD})}>
            <button id="plain" data-skeu-shape="button" style={{...key, background: 'none'}}>Plain</button>
            <button id="colored" data-skeu-shape="button" style={{...key, background: '#c62828', color: '#fff'}} />
            {['neutral', 'accent', 'light'].map(material => (
              <button key={material} id={material} data-skeu-shape="button" data-skeu-material={material} style={{...key, width: 120, background: '#c62828', color: 'transparent'}}>{material}</button>
            ))}
            <Button label="Main" variant="primary" />
          </div>
          <div id="inset" data-skeu-shape="inset" style={box({borderRadius: 16, background: CARD})}>Inset</div>
          <div id="turned" data-skeu-shape={isCard ? 'card' : undefined} style={box({borderRadius: 16, background: '#8fb8a0'})}>
            <button id="turn" onClick={() => setIsCard(!isCard)}>Turn</button>
          </div>
        </section>
        <section style={box({})}>
          {['neutral', 'accent', 'light'].map(material => (
            <div key={material} id={`${material}-card`} data-skeu-shape="card" data-skeu-material={material} style={box({borderRadius: 16, background: '#c62828', color: 'transparent', width: 200})}>{material}</div>
          ))}
          <span id="shines" data-skeu-material="light" style={{color: '#c62828'}}>Shines</span>
        </section>
        <section style={box({})}>
          <div id="found" style={box({borderRadius: 16, background: CARD})}>
            <button id="on" data-skeu-shape="button" aria-pressed="true" style={{...key, width: 60, background: '#c62828'}} />
            <button id="named" data-skeu-shape="button" data-skeu-material="neutral" aria-pressed="true" style={{...key, width: 60, background: '#c62828'}} />
          </div>
          <div id="found-inset" style={box({borderRadius: 16, width: 160, background: 'var(--color-background-muted)'})}>Cut in</div>
          <div id="none" data-skeu-shape="none" style={box({borderRadius: 16, background: CARD})}>Left alone</div>
          <div id="square" style={box({background: CARD})}>Square</div>
          <button id="raw" style={{...key, background: '#c62828'}}>Raw</button>
          <div style={{position: 'relative'}}>
            <div style={{height: 60, width: 160, background: '#8fb8a0'}} />
            <div id="over" style={box({borderRadius: 16, background: CARD, marginTop: -40})}>Over</div>
          </div>
        </section>
        <section id="marked" data-skeu-shape="page" style={box({background: '#8fb8a0'})}>
          <Button label="On a marked page" />
        </section>
        <section id="solid" style={box({background: '#8fb8a0', minHeight: 160})}>
          <Button label="On a colour" />
        </section>
      </div>
    </main>
  );
}
