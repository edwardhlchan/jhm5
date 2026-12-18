import { useState } from 'react';
import Icon from './Icon';
import './SettingsView.css';

function Labels({ name, heading, items, onChange, children }) {
  const [error, setError] = useState('');
  function add(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const value = form.elements.label.value.trim();
    if (!value || (name === 'tag' && value.includes(','))) return setError(`Enter a single ${name}.`);
    if (items.some(item => item.toLowerCase() === value.toLowerCase())) return setError(`That ${name} already exists.`);
    onChange([...items, value]);
    form.reset();
    setError('');
  }
  return (
    <section className="settings-section">
      <h2>{heading}</h2>
      <p>{children}</p>
      <form onSubmit={add}>
        <input name="label" aria-label={`New ${name}`} placeholder={`New ${name}`} required maxLength={name === 'tag' ? 20 : 40} />
        <button className="btn-primary" aria-label={`Add ${name}`}><Icon name="plus" />Add</button>
      </form>
      {error && <p className="error-message" role="alert">{error}</p>}
      <ul>
        {items.map(item => (
          <li key={item}>
            <span>{item}</span>
            <button aria-label={`Remove ${name} ${item}`} disabled={name === 'priority' && items.length === 1}
              onClick={() => { onChange(items.filter(value => value !== item)); setError(''); }}>
              <Icon name="close" />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function SettingsView({ tags, setTags, priorities, setPriorities }) {
  return (
    <div className="settings-view">
      <Labels heading="Tags" name="tag" items={tags} onChange={setTags}>
        Manage shortcuts for the task form. Tags on existing tasks stay available for filtering.
      </Labels>
      <Labels heading="Priorities" name="priority" items={priorities} onChange={setPriorities}>
        Listed from lowest to highest. Removing a priority keeps it on existing tasks.
      </Labels>
    </div>
  );
}
