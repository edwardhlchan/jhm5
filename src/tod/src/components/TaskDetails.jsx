import { useEffect, useRef } from 'react';

export default function TaskDetails({ task, onClose, onEdit, onDelete, onStatusChange }) {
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
        {task.description && <p className="task-description">{task.description}</p>}
        <p>Priority: {task.priority}</p>
        <p>Deadline: {task.deadline || 'None'}</p>
        {task.tags.length > 0 && <p>Tags: {task.tags.join(', ')}</p>}
        <div className="status-buttons" role="group" aria-label="Status">
          {['To-Do', 'In Progress', 'Done'].map((status) => (
            <button
              type="button"
              key={status}
              aria-pressed={task.status === status}
              onClick={() => {
                close();
                if (task.status !== status) onStatusChange(task.id, status);
              }}
            >
              {status}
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
