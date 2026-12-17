import { useEffect, useRef, useState } from 'react';

import { elapsed, stages, ticketsUsed } from '../tickets';

export default function TaskDetails({ task, onClose, onEdit, onDelete, onStatusChange }) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (task.status !== 'In Progress') return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [task.status]);
  const seconds = Math.floor(elapsed(task, now) / 1000);
  const dialog = useRef(null);

  useEffect(() => {
    dialog.current.showModal();
  }, []);

  const close = () => {
    dialog.current.close();
    onClose();
  };

  return (
    <dialog ref={dialog} className="modal-content task-details" aria-labelledby="task-title" onCancel={close}>
      <div className="modal-header">
        <h2 id="task-title">{task.title}</h2>
        <button type="button" className="modal-close" aria-label="Close" onClick={close}>
          ×
        </button>
      </div>
      <div className="modal-body">
        <p><strong>User:</strong> {task.user || 'Not set'}</p>
        {task.description && <p className="task-description">{task.description}</p>}
        <p>Priority: {task.priority}</p>
        <p>Due by: {task.deadline?.replace('T', ' ') || 'None'}</p>
        <p>Tickets: {task.tickets ? task.tickets + ' (' + task.tickets * 10 + ' min)' : 'Not set'}</p>
        {task.work?.length > 0 && <p>Time worked: {Math.floor(seconds / 60)}m {seconds % 60}s · Tickets used: {ticketsUsed(task, now)}</p>}
        <p className="task-description"><strong>Remarks:</strong> {task.remarks || 'None'}</p>
        {task.tags.length > 0 && <p>Tags: {task.tags.join(', ')}</p>}
        <div className="status-buttons" role="group" aria-label="Status">
          {Object.keys(stages).map((status) => (
            <button
              type="button"
              key={status}
              aria-pressed={task.status === status}
              onClick={() => {
                close();
                if (task.status !== status) onStatusChange(task.id, status);
              }}
            >
              {stages[status]}
            </button>
          ))}
        </div>
        <div className="modal-actions">
          <button
            type="button"
            className="delete-task"
            onClick={() => {
              close();
              onDelete(task.id);
            }}
          >
            Delete
          </button>
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              close();
              onEdit(task);
            }}
          >
            Edit
          </button>
        </div>
      </div>
    </dialog>
  );
}
