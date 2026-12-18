import { useRef, useState } from 'react';
import { localDate, presets } from '../tickets';
import Icon from './Icon';

export default function TimeRange({ name, range, now, onChange }) {
  const menu = useRef(null);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const start = localDate(Number.isFinite(range.start) ? range.start : now);
  const end = localDate(Number.isFinite(range.end) ? range.end - 1 : now);
  const time = (stamp) => new Date(stamp).toTimeString().slice(0, 5);
  const dates = name === 'Last 24 Hours' ? `${start} ${time(range.start)} – ${end} ${time(range.end - 1)}` : `${start} – ${end}`;

  function close() {
    menu.current.open = false;
    menu.current.querySelector('summary').focus();
  }

  function select(preset) {
    onChange({ name: preset, from, to });
    close();
  }

  return (
    <div className="range-bar">
      <details ref={menu} onKeyDown={(event) => { if (event.key === 'Escape') close(); }}>
        <summary onClick={() => {
          setFrom(start);
          setTo(end);
        }}>
          <Icon name="date" />
          Time Range: <strong>{name}</strong>
          <Icon name="chevron" />
        </summary>
        <form className="range-panel" onSubmit={(event) => { event.preventDefault(); select('Custom'); }}>
          <div className="range-presets">
            {presets.map((preset) => (
              <button type="button" key={preset} aria-pressed={name === preset} onClick={() => select(preset)}>{preset}</button>
            ))}
          </div>
          <label>Start Date<input type="date" value={from} onChange={(e) => setFrom(e.target.value)} required /></label>
          <label>End Date<input type="date" value={to} min={from} onChange={(e) => setTo(e.target.value)} required /></label>
          <button type="submit" className="btn-primary">Apply</button>
        </form>
      </details>
      <span aria-live="polite">{name !== 'All time' && dates}</span>
    </div>
  );
}
