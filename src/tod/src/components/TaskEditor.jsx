import { useEffect, useRef, useState } from 'react';
import { localDate, suggestDueTime } from '../tickets';

export default function TaskEditor({ task, onSave, onClose }) {
  const dialog = useRef(null);
  const [error, setError] = useState('');
  const [date, time] = task?.deadline?.split('T') ?? [];
  const [dueDate, setDueDate] = useState(() => task ? date || '' : localDate(Date.now(), 1));
  const [tickets, setTickets] = useState(task?.tickets ?? 1);
  const [dueTime, setDueTime] = useState(() => task ? time ?? '' : suggestDueTime(tickets));
  const autoTime = useRef(!task);
  const prefix = task ? 'edit-modal' : 'modal';
  const today = localDate(Date.now());

  useEffect(() => {
    dialog.current.showModal();
    dialog.current.querySelector('[name=title]').focus();
  }, []);

  function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const title = form.get('title').trim();
    if (title.length < 3) return setError('Title must be at least 3 characters long.');
    const tags = form.get('tags').split(',').map((tag) => tag.trim()).filter(Boolean);
    if (tags.length > 10 || tags.some((tag) => tag.length > 20)) return setError('Use up to 10 tags of 20 characters each.');
    const deadline = dueDate ? dueDate + (dueTime ? `T${dueTime}` : '') : null;
    if (deadline && deadline !== task?.deadline && dueDate < localDate(Date.now())) {
      return setError('Choose today or a later date.');
    }
    const priority = form.get('priority');
    onSave({
      ...(task ?? { id: Date.now(), createdAt: new Date().toISOString(), status: 'To-Do' }),
      title, tags, deadline, tickets: Number(tickets),
      user: form.get('user').trim(), remarks: form.get('remarks').trim(), description: form.get('description').trim(),
      priority: priority.charAt(0).toUpperCase() + priority.slice(1),
    });
  }

  return (
    <dialog ref={dialog} className="modal-content task-editor" aria-labelledby="editor-heading" onCancel={onClose}
      onClick={(event) => { if (event.target === dialog.current) onClose(); }}>
      <div className="modal-header">
        <h2 id="editor-heading">{task ? 'Edit Task' : 'Add New Task'}</h2>
        <button type="button" className="modal-close" aria-label="Close modal" onClick={onClose}>×</button>
      </div>
      <form className="modal-body" onSubmit={submit}>
        <div className="form-group">
          <label htmlFor={`${prefix}-title`}>Title *</label>
          <input id={`${prefix}-title`} name="title" required maxLength="100" defaultValue={task?.title} placeholder="Enter task title" />
        </div>
        <div className="form-group">
          <label htmlFor="task-user">User</label>
          <input id="task-user" name="user" maxLength="100" defaultValue={task?.user} placeholder="Client name" />
        </div>
        <div className="form-row allocation">
          <div className="form-group">
            <label htmlFor={`${prefix}-priority`}>Priority *</label>
            <select id={`${prefix}-priority`} name="priority" required defaultValue={task?.priority.toLowerCase() ?? 'medium'}>
              <option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option>
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="task-tickets">Tickets *</label>
            <input type="number" id="task-tickets" required min="1" max="9999" step="1" value={tickets}
              onChange={({ target }) => {
                setTickets(target.value);
                if (autoTime.current && target.validity.valid) setDueTime(suggestDueTime(target.valueAsNumber));
              }} aria-describedby="budget" />
            <small className="form-help" id="budget">{tickets ? `${tickets * 10} min allocated` : '10 min per ticket'}</small>
          </div>
        </div>
        <div className="form-row">
          <div className="form-group">
            <label htmlFor={`${prefix}-due-date`}>Due by</label>
            <input type="date" id={`${prefix}-due-date`} value={dueDate} min={date && date < today ? date : today}
              onChange={(e) => setDueDate(e.target.value)} />
          </div>
          <div className="form-group">
            <label htmlFor="due-time">Due time</label>
            <input type="time" id="due-time" name="dueTime" value={dueTime} disabled={!dueDate}
              onChange={(e) => {
                autoTime.current = false;
                setDueTime(e.target.value);
              }} />
          </div>
        </div>
        <div className="form-group">
          <label htmlFor={`${prefix}-description`}>Description</label>
          <textarea id={`${prefix}-description`} name="description" rows="2" maxLength="500" defaultValue={task?.description} />
        </div>
        <div className="form-group">
          <label htmlFor="task-remarks">Remarks</label>
          <textarea id="task-remarks" name="remarks" rows="3" maxLength="2000" defaultValue={task?.remarks} />
        </div>
        <div className="form-group">
          <label htmlFor={`${prefix}-tags`}>Tags</label>
          <input id={`${prefix}-tags`} name="tags" defaultValue={task?.tags.join(', ')} placeholder="Separate tags with commas" />
        </div>
        {error && <span className="error-message" role="alert">{error}</span>}
        <div className="modal-actions">
          <button type="button" className="btn-cancel" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn-primary">{task ? 'Update Task' : 'Add Task'}</button>
        </div>
      </form>
    </dialog>
  );
}
