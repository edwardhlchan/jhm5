import React from 'react';
import { changeStage, stages } from '../tickets';
import TaskDetails from './TaskDetails';
import './DashboardView.css';

const DashboardView = ({ tasks, setTasks, tags, setSortBy, sortBy, filterByTags, setFilterByTags, onEditTask }) => {
  const [hidden, setHidden] = React.useState([]);
  const visible = Object.keys(stages).filter((stage) => !hidden.includes(stage));
  const allocated = (status) => tasks.reduce((sum, task) => sum + (!status || task.status === status ? task.tickets ?? 0 : 0), 0);
  const [selectedTask, setSelectedTask] = React.useState(null);
  const [collapsedColumns, setCollapsedColumns] = React.useState({
    'To-Do': false,
    'In Progress': false,
    Done: false,
  });

  const toggleColumn = (status) => {
    setCollapsedColumns((prev) => ({
      ...prev,
      [status]: !prev[status],
    }));
  };

  const handleDelete = (id) => {
    setTasks((all) => all.filter((task) => task.id !== id));
  };

  const handleStatusChange = (id, status) => {
    setTasks((all) => all.map((task) => (task.id === id ? changeStage(task, status) : task)));
  };

  const toggleTagFilter = (tag) => {
    if (filterByTags.includes(tag)) {
      setFilterByTags(filterByTags.filter((t) => t !== tag));
    } else {
      setFilterByTags([...filterByTags, tag]);
    }
  };

  return (
    <div className="dashboard-view">
      {/* Filter controls for sorting and filtering tasks by status and tags */}
      <div className="filters">
        <select aria-label="Sort tasks" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
          <option value="deadline">Sort by due date</option>
          <option value="priority">Sort by Priority</option>
          <option value="title">Sort by Title</option>
        </select>
        <div className="stage-filters" role="group" aria-label="Show stages">
          {Object.entries(stages).map(([stage, label]) => (
            <label key={stage}>
              <input type="checkbox" checked={!hidden.includes(stage)} onChange={(event) =>
                setHidden(event.target.checked ? hidden.filter((s) => s !== stage) : [...hidden, stage])} />
              {label}
            </label>
          ))}
        </div>
        <div className="tag-filters">
          <span className="filter-label">Filter by Tags:</span>
          <div className="tag-filter-options">
            {tags.map((tag) => (
              <button
                key={tag}
                className={`tag-filter-btn ${filterByTags.includes(tag) ? 'active' : ''}`}
                onClick={() => toggleTagFilter(tag)}
              >
                {tag}
              </button>
            ))}
            {filterByTags.length > 0 && (
              <button className="clear-tags-btn" onClick={() => setFilterByTags([])}>
                Clear All
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Kanban board with collapsible columns for each task status */}
      <div className="task-board" style={{ '--columns': visible.length || 1 }}>
        {visible.map((status) => {
          const statusTasks = tasks.filter((task) => task.status === status);
          const count = statusTasks.length;
          const isCollapsed = collapsedColumns[status];

          return (
            <div key={status} className={`task-column ${isCollapsed ? 'collapsed' : ''}`}>
              <h2 onClick={() => toggleColumn(status)} className="column-header">
                {stages[status]}
                <span className="task-count">({count})</span>
                <button
                  type="button" aria-label={`Toggle ${stages[status]}`} aria-expanded={!isCollapsed} className="column-toggle-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleColumn(status);
                  }}
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    height="24"
                    viewBox="0 -960 960 960"
                    width="24"
                    fill="currentColor"
                    className={`toggle-icon ${isCollapsed ? 'collapsed' : 'expanded'}`}
                  >
                    <path d="M480-344 240-584l56-56 184 184 184-184 56 56-240 240Z" />
                  </svg>
                </button>
              </h2>
              {!isCollapsed && (
                <div className="task-list">
                  {statusTasks.map((task) => (
                    <button
                      key={task.id}
                      type="button"
                      className="task-item"
                      aria-haspopup="dialog"
                      onClick={() => setSelectedTask(task)}
                    >
                      {task.title}
                      {task.user && <span className="task-user">User: {task.user}</span>}
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
      <footer className="ticket-footer">
        <span>Total tickets: <b>{allocated()}</b></span>
        <span>Finished tickets: <b>{allocated('Done')}</b></span>
        <span>In progress tickets: <b>{allocated('In Progress')}</b></span>
      </footer>
      {selectedTask && (
        <TaskDetails
          task={selectedTask}
          onClose={() => setSelectedTask(null)}
          onEdit={onEditTask}
          onDelete={handleDelete}
          onStatusChange={handleStatusChange}
        />
      )}
    </div>
  );
};

export default DashboardView;
