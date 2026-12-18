import { useEffect, useRef, useState } from 'react';
import { elapsed, stages, ticketsUsed } from '../tickets';
import Icon from './Icon';

export default function TaskDetails({ task }) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (task.status !== 'In Progress') return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [task.status]);
  const seconds = Math.floor(elapsed(task, now) / 1000);
  return (
    <div>
      <div className="stage-actions" role="group" aria-label="Change stage and save">
        {Object.entries(stages).map(([stage, label]) => (
          <button key={stage} type="submit" name="stage" value={stage} aria-pressed={task.status === stage}
            disabled={stage === task.status} title={`Save changes and move to ${label}`}>
            <Icon name={stage} />{label}
          </button>
        ))}
      </div>
      <p className="editor-note">Changing stage saves your edits.</p>
      {task.work?.length > 0 && (
        <p className="work-time"><Icon name="clock" />{Math.floor(seconds / 60)}m {seconds % 60}s · {ticketsUsed(task, now)} tickets used</p>
      )}
    </div>
  );
}

export function DeleteTask({ task, onDelete }) {
  const confirmation = useRef(null);
  return (
    <>
      <button type="button" className="delete-task" onClick={() => confirmation.current.showModal()}>Delete</button>
      <dialog className="confirm-delete" role="alertdialog" ref={confirmation} aria-labelledby="delete-title"
        aria-describedby="delete-description" onCancel={event => event.stopPropagation()}>
        <h2 id="delete-title">Delete task?</h2>
        <p id="delete-description">“{task.title}” and its time records will be removed.</p>
        <div>
          <button type="button" onClick={() => confirmation.current.close()}>Cancel</button>
          <button type="button" className="confirm-btn" onClick={() => {
            confirmation.current.close();
            onDelete(task);
          }}>Delete task</button>
        </div>
      </dialog>
    </>
  );
}
