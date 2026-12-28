// An app with no app shell and parts of its own, for scripts/check-material.mjs.
// It takes the place of the demo app and is not part of the site.
import {useState, type CSSProperties} from 'react';
import {Button} from '@astryxdesign/core/Button';

const box = (more: CSSProperties): CSSProperties => ({padding: 24, display: 'flex', gap: 16, alignItems: 'center', ...more});
const key: CSSProperties = {width: 160, height: 48, borderRadius: 12, border: 0, font: 'inherit'};
/** A small chart, as an app would write one: a gridline, a line, bars and a gradient. */
const Chart = ({id}: {id: string}) => (
  <svg id={id} viewBox="0 0 200 100" width="200" height="100" role="img" aria-label="A chart">
    <path className="rule" d="M0 80H200" stroke="#888" strokeWidth="1" />
    <path className="bar" d="M20 100V44A4 4 0 0 1 24 40H56A4 4 0 0 1 60 44V100Z" fill="#c62828" />
    <path className="line" d="M80 90L120 30L180 60" fill="none" stroke="#c62828" strokeWidth="3" />
    <text x="150" y="20">Label</text>
  </svg>
);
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
        <section style={box({})}>
          <Chart id="chart" />
          <div data-skeu-shape="none"><Chart id="chart-none" /></div>
          <div id="backing" style={{background: '#f3e6cf', borderRadius: 12}}><Chart id="chart-backed" /></div>
          <div style={{background: 'linear-gradient(#fff, #eee)'}}><Chart id="chart-stuck" /></div>
          <button id="tile" className="tile" style={{width: 90, height: 60, borderRadius: 10, border: 0, color: '#fff', textAlign: 'right', fontSize: 12}}>Tile</button>
          <style>{'.tile { background: #c62828 } .tile:hover { background: #1565c0 }'}</style>
          <div id="track" style={{width: 160, height: 12, borderRadius: 6, background: '#ddd'}}>
            <div id="fill" style={{width: '60%', height: 12, borderRadius: 6, background: '#c62828'}} />
          </div>
        </section>
        <section id="solid" style={box({background: '#8fb8a0', minHeight: 160})}>
          <Button label="On a colour" />
        </section>
      </div>
    </main>
  );
}
