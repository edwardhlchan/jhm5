import React, { useState, useMemo, useEffect } from 'react';
import useCloudflareKV from './hooks/useCloudflareKV';
import useLocalStorage from './hooks/useLocalStorage';
import DashboardView from './components/DashboardView.jsx';
import StatisticsView from './components/StatisticsView.jsx';
import SettingsView from './components/SettingsView.jsx';
import TaskEditor from './components/TaskEditor.jsx';
import './App.css';

function App() {
  const [tasks, setTasks, { loading: tasksLoading, syncing: tasksSyncing, usingLocalStorage: tasksLocal }] = useCloudflareKV('tasks', []);
  const [tags, setTags, { syncing: tagsSyncing }] = useCloudflareKV('tags', ['Work', 'Personal']);
  const [priorities, setPriorities, { syncing: prioritiesSyncing }] = useCloudflareKV('priorities', ['Low', 'Medium', 'High']);
  const [preferences, setPreferences] = useLocalStorage('tod.preferences', {});
  const theme = preferences?.theme === 'dark' ? 'dark' : 'light';
  const [view, setView] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [editor, setEditor] = useState(null);
  const [sortBy, setSortBy] = useState('deadline');
  const [filterByTags, setFilterByTags, { syncing: filterSyncing }] = useCloudflareKV('filterByTags', []);

  // Show loading indicator while initial data loads
  const isLoading = tasksLoading;
  const isSyncing = tasksSyncing || tagsSyncing || prioritiesSyncing || filterSyncing;

  const toggleTheme = () => {
    setPreferences({ ...preferences, theme: theme === 'light' ? 'dark' : 'light' });
  };

  const handleViewChange = (newView) => {
    setView(newView);
    setSidebarOpen(false); // Close sidebar when changing views
  };

  useEffect(() => {
    document.documentElement.className = theme;
  }, [theme]);

  // Complex filtering and sorting logic for task display
  // Handles status filtering, tag filtering, and multiple sort options
  const filteredAndSortedTasks = useMemo(() => {
    let filtered = [...tasks];
    if (filterByTags.length > 0) {
      filtered = filtered.filter((task) => 
        filterByTags.some(tag => task.tags.includes(tag))
      );
    }

    return filtered.sort((a, b) => {
      if (sortBy === 'deadline') {
        const due = (task) => task.deadline ? task.deadline.length === 10 ? task.deadline + 'T23:59' : task.deadline : 'z';
        return due(a).localeCompare(due(b));
      }
      if (sortBy === 'priority') {
        const priorityOrder = priorities.reduce((acc, p, i) => ({ ...acc, [p]: i }), {});
        return priorityOrder[a.priority] - priorityOrder[b.priority];
      }
      if (sortBy === 'title') {
        return a.title.localeCompare(b.title);
      }
      return 0;
    });
  }, [tasks, sortBy, filterByTags, priorities]);

  const renderView = () => {
    switch (view) {
      case 'statistics':
        return <StatisticsView tasks={tasks} />;
      case 'settings':
        return <SettingsView tags={tags} setTags={setTags} priorities={priorities} setPriorities={setPriorities} />;
      default:
        return (
          <DashboardView
            tasks={filteredAndSortedTasks}
            setTasks={setTasks}
            tags={tags}
            setSortBy={setSortBy}
            sortBy={sortBy}
            filterByTags={filterByTags}
            setFilterByTags={setFilterByTags}
            onEditTask={(task) => setEditor({ task })}
          />
        );
    }
  };

  return (
    <div className={`app ${theme}`}>
      {/* Cloudflare KV Sync Indicator */}
      {isSyncing && (
        <div style={{
          position: 'fixed',
          top: '10px',
          right: '10px',
          background: 'rgba(59, 130, 246, 0.9)',
          color: 'white',
          padding: '8px 16px',
          borderRadius: '4px',
          fontSize: '14px',
          zIndex: 10000,
          display: 'flex',
          alignItems: 'center',
          gap: '8px'
        }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10" opacity="0.25"/>
            <path d="M12 2 A10 10 0 0 1 22 12" strokeLinecap="round">
              <animateTransform attributeName="transform" type="rotate" from="0 12 12" to="360 12 12" dur="1s" repeatCount="indefinite"/>
            </path>
          </svg>
          Syncing to Cloud...
        </div>
      )}
      
      {/* Loading Indicator */}
      {isLoading ? (
        <div style={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          height: '100vh',
          flexDirection: 'column',
          gap: '20px'
        }}>
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10" opacity="0.25"/>
            <path d="M12 2 A10 10 0 0 1 22 12" strokeLinecap="round">
              <animateTransform attributeName="transform" type="rotate" from="0 12 12" to="360 12 12" dur="1s" repeatCount="indefinite"/>
            </path>
          </svg>
          <p>Loading from Cloudflare KV...</p>
        </div>
      ) : (
        <>
      <header className="app-header">
        <div className="hamburger" onClick={() => setSidebarOpen(!sidebarOpen)}>
          <svg width="24" height="24" viewBox="0 -960 960 960" fill="currentColor">
            <path d="M120-240v-80h720v80H120Zm0-200v-80h720v80H120Zm0-200v-80h720v80H120Z"/>
          </svg>
        </div>
        <h1>To-Do List {tasksLocal && <span style={{fontSize: '0.6em', opacity: 0.7}}>(Local)</span>}</h1>
        <div className="header-actions">
          <button className="add-task-btn" onClick={() => setEditor({})}>
            <svg width="16" height="16" viewBox="0 -960 960 960" fill="currentColor">
              <path d="M440-440H200v-80h240v-240h80v240h240v80H520v240h-80v-240Z"/>
            </svg>
            Add Task
          </button>
          <button className="theme-toggle" onClick={toggleTheme} aria-label="Toggle theme">
            {theme === 'light' ? (
              <svg className="theme-icon" viewBox="0 -960 960 960" fill="currentColor">
                <path d="M480-120q-150 0-255-105T120-480q0-150 105-255t255-105q14 0 27.5 1t26.5 3q-41 29-65.5 75.5T444-660q0 90 63 153t153 63q55 0 101-24.5t75-65.5q2 13 3 26.5t1 27.5q0 150-105 255T480-120Zm0-80q88 0 158-48.5T740-375q-20 5-40 8t-40 3q-123 0-209.5-86.5T364-660q0-20 3-40t8-40q-78 32-126.5 102T200-480q0 116 82 198t198 82Zm-10-270Z"/>
              </svg>
            ) : (
              <svg className="theme-icon" viewBox="0 -960 960 960" fill="currentColor">
                <path d="M440-800v-120h80v120h-80Zm0 760v-120h80v120h-80Zm360-400v-80h120v80H800Zm-760 0v-80h120v80H40Zm708-252-56-56 70-72 58 58-72 70ZM198-140l-58-58 72-70 56 56-70 72Zm564 0-70-72 56-56 72 70-58 58ZM212-692l-72-70 58-58 70 72-56 56Zm268 452q-100 0-170-70t-70-170q0-100 70-170t170-70q100 0 170 70t70 170q0 100-70 170t-170 70Zm0-80q67 0 113.5-46.5T640-480q0-67-46.5-113.5T480-640q-67 0-113.5 46.5T320-480q0 67 46.5 113.5T480-320Zm0-160Z"/>
              </svg>
            )}
          </button>
        </div>
      </header>
      <div className="app-body">
        {sidebarOpen && <div className="overlay" onClick={() => setSidebarOpen(false)}></div>}
        <nav className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
          <ul>
            <li onClick={() => handleViewChange('dashboard')}>Dashboard</li>
            <li onClick={() => handleViewChange('statistics')}>Statistics</li>
            <li onClick={() => handleViewChange('settings')}>Settings</li>
          </ul>
        </nav>
        <main className="main-content">{renderView()}</main>
      </div>
      
      {editor && (
        <TaskEditor task={editor.task} onClose={() => setEditor(null)} onSave={(saved) => {
          setTasks((all) => editor.task ? all.map((t) => t.id === saved.id ? saved : t) : [...all, saved]);
          setEditor(null);
        }} />
      )}
        </>
      )}
    </div>
  );
}

export default App;
