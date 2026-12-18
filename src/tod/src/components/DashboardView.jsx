import { useEffect, useRef, useState } from 'react';
import { elapsed, localDate, stages, ticketsUsed } from '../tickets';
import useLocalStorage from '../hooks/useLocalStorage';
import Icon from './Icon';
import './DashboardView.css';

function toggle(items, item) {
  return items.includes(item) ? items.filter(value => value !== item) : [...items, item];
}

function Filters({ tags, selected, setSelected, hidden, setHidden }) {
  const [open, setOpen] = useState(false);
  const menu = useRef(null);
  const trigger = useRef(null);
  const count = selected.length + hidden.length;
  useEffect(() => {
    if (!open) return;
    function dismiss(event) {
      if (!menu.current.contains(event.target)) setOpen(false);
    }
    document.addEventListener('pointerdown', dismiss);
    return () => document.removeEventListener('pointerdown', dismiss);
  }, [open]);
  return (
    <div className="filters" ref={menu} onKeyDown={event => {
      if (event.key === 'Escape') {
        setOpen(false);
        trigger.current.focus();
      }
    }} onBlur={event => {
      if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false);
    }}>
      <button ref={trigger} aria-expanded={open} onClick={() => setOpen(!open)}>
        <Icon name="filter" />Filter{count > 0 && ` (${count})`}
      </button>
      {open && (
        <div className="filter-panel">
          <fieldset>
            <legend>Show stages</legend>
            {Object.entries(stages).map(([stage, label]) => (
              <label key={stage}>
                <input type="checkbox" checked={!hidden.includes(stage)} onChange={() => setHidden(toggle(hidden, stage))} />{label}
              </label>
            ))}
          </fieldset>
          <fieldset>
            <legend>Match any tag</legend>
            {[...new Set([...tags, ...selected])].map(tag => (
              <label key={tag}>
                <input type="checkbox" checked={selected.includes(tag)} onChange={() => setSelected(toggle(selected, tag))} />{tag}
              </label>
            ))}
            {!tags.length && !selected.length && <p>No tags yet</p>}
          </fieldset>
          <button disabled={!count} onClick={() => { setHidden([]); setSelected([]); }}>Clear filters</button>
        </div>
      )}
    </div>
  );
}

function DueDate({ task, today, tomorrow }) {
  const date = task.deadline?.slice(0, 10);
  const overdue = date && date < today && task.status !== 'Done';
  let label = 'No date';
  if (date === today) label = 'Today';
  else if (date === tomorrow) label = 'Tomorrow';
  else if (date) label = new Date(`${date}T12:00:00`).toLocaleDateString('en', {
    day: 'numeric', month: 'short', year: date.slice(0, 4) !== today.slice(0, 4) ? 'numeric' : undefined,
  });
  return <span className={overdue ? 'overdue' : ''} title={date}><Icon name="date" />{overdue && 'Overdue · '}{label}</span>;
}

function TaskCard({ task, onOpen, now, today, tomorrow, onDragStart, onDragEnd }) {
  const used = ticketsUsed(task, now);
  const over = task.tickets && used > task.tickets;
  const seconds = Math.floor(elapsed(task, now) / 1000);
  const initials = task.user?.trim().split(/\s+/).slice(0, 2).map(word => word[0]).join('').toUpperCase();
  return (
    <button className="task-item" data-task-id={String(task.id)} aria-haspopup="dialog" onClick={() => onOpen(task)} draggable
      onDragStart={onDragStart} onDragEnd={onDragEnd}>
      <strong>{task.title}</strong>
      <span className="task-user">
        {initials && <span className="avatar" aria-hidden="true">{initials}</span>}
        <span>{task.user || 'No user'}</span>
      </span>
      <span className="task-meta">
        <span className={task.priority === 'High' ? 'high' : ''}>
          <Icon name={['Low', 'Medium', 'High'].includes(task.priority) ? task.priority : 'flag'} />{task.priority}
        </span>
        <DueDate task={task} today={today} tomorrow={tomorrow} />
      </span>
      <span className="task-usage">
        <span className={over ? 'overdue' : ''}>{used} / {task.tickets ?? '–'} tickets{over ? ' · Over' : ''}</span>
        {task.status === 'In Progress' && (
          <span className="timer" title="Time worked (minutes:seconds)">
            <Icon name="clock" />{Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}
          </span>
        )}
      </span>
    </button>
  );
}

export default function DashboardView({ tasks, tags, priorities, sortBy, setSortBy, filterByTags, setFilterByTags, onMove, onOpen }) {
  const [layout, setLayout] = useLocalStorage('tdl.layout', 'board');
  const [hidden, setHidden] = useState([]);
  const [collapsed, setCollapsed] = useState([]);
  const [target, setTarget] = useState(null);
  const drag = useRef(null);
  const [now, setNow] = useState(Date.now);
  const running = tasks.some(task => task.status === 'In Progress');
  useEffect(() => {
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), running ? 1000 : 60000);
    return () => clearInterval(timer);
  }, [running]);
  const today = localDate(now);
  const tomorrow = localDate(now, 1);
  const visible = Object.keys(stages).filter(stage => !hidden.includes(stage));
  const filtered = tasks.filter(task => !filterByTags.length || filterByTags.some(tag => task.tags?.includes(tag)));
  filtered.sort((a, b) => {
    if (sortBy === 'title') return a.title.localeCompare(b.title);
    if (sortBy === 'priority') return priorities.indexOf(b.priority) - priorities.indexOf(a.priority);
    return (a.deadline?.slice(0, 10) || 'z').localeCompare(b.deadline?.slice(0, 10) || 'z');
  });
  const allocated = status => filtered.reduce((sum, t) => sum + (!status || t.status === status ? t.tickets ?? 0 : 0), 0);

  function endDrag() {
    drag.current = null;
    setTarget(null);
  }

  return (
    <div className="dashboard-view">
      <section className="ticket-totals" aria-label="Ticket totals">
        <span><b>{allocated()}</b>Total tickets</span>
        <span><b>{allocated('In Progress')}</b>In progress</span>
        <span><b>{allocated('Done')}</b>Finished</span>
      </section>
      <div className="board-tools">
        <div className="view-switch" role="group" aria-label="Layout">
          <button aria-pressed={layout === 'board'} onClick={() => setLayout('board')}><Icon name="Dashboard" />Board</button>
          <button aria-pressed={layout === 'list'} onClick={() => setLayout('list')}><Icon name="list" />List</button>
        </div>
        <Filters tags={tags} selected={filterByTags} setSelected={setFilterByTags} hidden={hidden} setHidden={setHidden} />
        <label className="sort"><Icon name="sort" />
          <select aria-label="Sort tasks" value={sortBy} onChange={e => setSortBy(e.target.value)}>
            <option value="deadline">Due date</option><option value="priority">Priority</option><option value="title">Title</option>
          </select>
        </label>
      </div>
      {!visible.length && <button onClick={() => setHidden([])}>Show all stages</button>}
      <div className={`task-board ${layout}`} style={{ '--columns': visible.length || 1 }}>
        {visible.map(status => {
          const group = filtered.filter(task => task.status === status);
          const closed = collapsed.includes(status);
          return (
            <section key={status} aria-label={stages[status]} data-stage={status}
              className={`task-column${target === status ? ' drop-target' : ''}`}
              onDragOver={event => {
                if (drag.current === null) return;
                event.preventDefault();
                event.dataTransfer.dropEffect = 'move';
                setTarget(status);
              }}
              onDrop={event => {
                event.preventDefault();
                if (drag.current !== null) onMove(drag.current, status);
                if (closed) setCollapsed(toggle(collapsed, status));
                endDrag();
              }}>
              <h2><button className="stage" aria-expanded={!closed} onClick={() => setCollapsed(toggle(collapsed, status))}>
                <Icon name={status} />{stages[status]}<span>{group.length}</span><Icon name="chevron" />
              </button></h2>
              {!closed && <div className="task-list">
                {group.map(task => (
                  <TaskCard key={task.id} task={task} onOpen={onOpen} now={now} today={today} tomorrow={tomorrow}
                    onDragStart={event => {
                      drag.current = task.id;
                      event.dataTransfer.effectAllowed = 'move';
                      event.dataTransfer.setData('text/plain', String(task.id));
                    }} onDragEnd={endDrag} />
                ))}
                {!group.length && <p className="empty-stage">{filterByTags.length ? 'No matching tasks' : ['Add a task to get started', 'No work in progress', 'No finished tasks'][Object.keys(stages).indexOf(status)]}</p>}
              </div>}
            </section>
          );
        })}
      </div>
    </div>
  );
}
