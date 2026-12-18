import { useEffect, useState } from 'react';
import useCloudflareKV from './hooks/useCloudflareKV';
import useLocalStorage from './hooks/useLocalStorage';
import DashboardView from './components/DashboardView.jsx';
import StatisticsView from './components/StatisticsView.jsx';
import SettingsView from './components/SettingsView.jsx';
import TaskEditor from './components/TaskEditor.jsx';
import Icon from './components/Icon.jsx';
import { changeStage } from './tickets';
import './App.css';

function focusTask(id) {
  requestAnimationFrame(() => {
    const card = document.querySelector(`[data-task-id="${CSS.escape(String(id))}"]`);
    (card ?? document.querySelector('.add-task-btn'))?.focus();
  });
}

function DeletionNotice({ task, onUndo, onDismiss }) {
  useEffect(() => {
    document.querySelector('.undo-notice button')?.focus({ preventScroll: true });
    const timeout = setTimeout(() => onDismiss(null), 10000);
    return () => clearTimeout(timeout);
  }, [onDismiss, task]);

  return (
    <div className="undo-notice" role="status">
      <span>Deleted “{task.title}”</span>
      <button onClick={onUndo}>Undo</button>
      <button aria-label="Dismiss" onClick={() => onDismiss(null)}><Icon name="close" /></button>
    </div>
  );
}

export default function App() {
  const [tasks, setTasks, { loading, syncing, usingLocalStorage }] = useCloudflareKV('tasks', []);
  const [tags, setTags] = useCloudflareKV('tags', ['Work', 'Personal']);
  const [priorities, setPriorities] = useCloudflareKV('priorities', ['Low', 'Medium', 'High']);
  const [filterByTags, setFilterByTags] = useCloudflareKV('filterByTags', []);
  const [preferences, setPreferences] = useLocalStorage('tod.preferences', {});
  const [view, setView] = useState('Dashboard');
  const [editor, setEditor] = useState(null);
  const [deleted, setDeleted] = useState(null);
  const [sortBy, setSortBy] = useState('deadline');
  const theme = preferences?.theme === 'dark' ? 'dark' : 'light';
  const collapsed = Boolean(preferences?.sidebarCollapsed);
  const availableTags = [...new Set([...tags, ...tasks.flatMap(task => task.tags ?? [])])];

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  function updatePreference(key, value) {
    setPreferences(current => ({ ...current, [key]: value }));
  }

  function save(saved) {
    setTasks(all => editor.task ? all.map(task => task.id === saved.id ? saved : task) : [...all, saved]);
    setEditor(null);
    if (editor.task) focusTask(saved.id);
  }

  function remove(task) {
    setDeleted({ task, index: tasks.indexOf(task) });
    setTasks(all => all.filter(item => item.id !== task.id));
    setEditor(null);
  }

  function restore() {
    const { task, index } = deleted;
    setTasks(all => [...all.slice(0, index), task, ...all.slice(index)]);
    setDeleted(null);
    focusTask(task.id);
  }

  function changeTags(next) {
    setTags(next);
    setFilterByTags(selected => selected.filter(tag => next.includes(tag) || !tags.includes(tag)));
  }

  if (loading) {
    return <div className="loading-state" role="status"><span className="spinner" />Loading To-Do data…</div>;
  }

  return (
    <div className={`app${collapsed ? ' collapsed' : ''}`}>
      <nav className="sidebar" aria-label="Workspace">
        <div className="brand"><span><Icon name="logo" /></span><strong>To-Do</strong></div>
        {['Dashboard', 'Statistics', 'Settings'].map(name => (
          <button key={name} aria-label={name} title={name} aria-current={view === name ? 'page' : undefined}
            onClick={() => { setView(name); window.scrollTo(0, 0); }}>
            <Icon name={name} /><span>{name}</span>
          </button>
        ))}
        <button className="collapse" onClick={() => updatePreference('sidebarCollapsed', !collapsed)} aria-expanded={!collapsed}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
          <Icon name="collapse" /><span>Collapse</span>
        </button>
      </nav>
      <main>
        <header className="app-header">
          <h1>{view}</h1>
          <span className="mode"><Icon name={usingLocalStorage ? 'local' : 'cloud'} />{usingLocalStorage ? 'Local fallback' : 'Cloud synced'}</span>
          <button className="theme-toggle" onClick={() => updatePreference('theme', theme === 'dark' ? 'light' : 'dark')}
            aria-label="Toggle theme" aria-pressed={theme === 'dark'} title={theme === 'dark' ? 'Light theme' : 'Dark theme'}>
            <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
          </button>
          <button className="btn-primary add-task-btn" onClick={() => setEditor({})}>
            <Icon name="plus" />Add Task
          </button>
        </header>
        {syncing && <div className="sync-status" role="status"><span className="spinner" />Syncing to Cloud…</div>}
        {view === 'Dashboard' && (
          <DashboardView tasks={tasks} priorities={priorities} tags={availableTags} sortBy={sortBy} setSortBy={setSortBy}
            filterByTags={filterByTags} setFilterByTags={setFilterByTags} onOpen={task => setEditor({ task })}
            onMove={(id, status) => setTasks(all => all.map(task => task.id === id ? changeStage(task, status) : task))} />
        )}
        {view === 'Statistics' && <StatisticsView tasks={tasks} priorities={priorities} />}
        {view === 'Settings' && <SettingsView tags={tags} priorities={priorities} setPriorities={setPriorities} setTags={changeTags} />}
      </main>
      {editor && <TaskEditor task={editor.task} priorities={priorities} tags={availableTags}
        onClose={() => setEditor(null)} onSave={save} onDelete={remove} />}
      {deleted && <DeletionNotice task={deleted.task} onUndo={restore} onDismiss={setDeleted} />}
    </div>
  );
}
