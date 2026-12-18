import { useEffect, useRef, useState } from 'react';
import { changeStage, localDate } from '../tickets';
import useLocalStorage from '../hooks/useLocalStorage';
import Icon from './Icon';
import TaskDetails, { DeleteTask } from './TaskDetails';
import './TaskEditor.css';

export default function TaskEditor({ task, priorities, tags, onSave, onClose, onDelete }) {
  const dialog = useRef(null);
  const [expanded, setExpanded] = useLocalStorage('tdl.detailsExpanded', false);
  const [error, setError] = useState('');
  const [tickets, setTickets] = useState(task ? task.tickets ?? '' : 1);
  const date = task?.deadline?.slice(0, 10);
  const prefix = task ? 'edit-modal' : 'modal';
  const today = localDate(Date.now());
  const options = [...new Set([task?.priority, ...priorities].filter(Boolean))];
  const defaultPriority = task?.priority || options.find(p => p.toLowerCase() === 'medium') || options[0];
  const tagField = useRef(null);

  useEffect(() => {
    const panel = dialog.current;
    const opener = document.activeElement;
    panel.showModal();
    panel.querySelector('[name=title]').focus();
    return () => {
      panel.close();
      if (opener instanceof HTMLElement && opener.isConnected) {
        queueMicrotask(() => opener.focus({ preventScroll: true }));
      }
    };
  }, []);

  function close() {
    dialog.current.close();
    onClose();
  }

  function stepTickets(delta) {
    setTickets(Math.max(1, Math.min(9999, Math.trunc(Number(tickets)) + delta)));
  }

  function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const saved = task ? { ...task } : { id: Date.now(), createdAt: new Date().toISOString(), status: 'To-Do' };
    const button = event.nativeEvent.submitter;
    // Stage-only changes must not rewrite untouched fields on legacy tasks.
    for (const field of ['title', 'user', 'remarks', 'description']) {
      const value = form.get(field);
      if (!task || value !== (task[field] ?? '')) saved[field] = value.trim();
    }
    if ((!task || saved.title !== task.title) && saved.title.length < 3) {
      return setError('Title must be at least 3 characters long.');
    }
    if (!task || form.get('tags') !== (task.tags ?? []).join(', ')) {
      saved.tags = [...new Set(form.get('tags').split(',').map(tag => tag.trim()).filter(Boolean))];
      if (saved.tags.length > 10 || saved.tags.some(tag => tag.length > 20)) {
        setExpanded(true);
        return setError('Use up to 10 tags of 20 characters each.');
      }
    }
    const dueDate = form.get('dueDate');
    if (!task || dueDate !== (date ?? '')) {
      if (dueDate && dueDate < localDate(Date.now())) return setError('Choose today or a later date.');
      saved.deadline = dueDate || null;
    }
    if (tickets !== '') saved.tickets = Number(tickets);
    if (!task || form.get('priority') !== defaultPriority) saved.priority = form.get('priority');
    dialog.current.close();
    onSave(button?.name === 'stage' ? changeStage(saved, button.value) : saved);
  }

  return (
    <dialog ref={dialog} className="task-editor" aria-label={task?.title ?? 'Add Task'} onCancel={onClose}>
      <header>
        <h2>{task ? 'Task details' : 'Add task'}</h2>
        <button type="button" aria-label="Close" onClick={close}><Icon name="close" /></button>
      </header>
      <form onSubmit={submit}>
        <div className="editor-fields">
          <label>Title *
            <input id={`${prefix}-title`} name="title" required maxLength="100" defaultValue={task?.title} placeholder="Enter task title" />
          </label>
          <label>User
            <input name="user" maxLength="100" defaultValue={task?.user} placeholder="Client name" />
          </label>
          <div className="allocation">
            <label>Priority *
              <select id={`${prefix}-priority`} name="priority" required defaultValue={defaultPriority}>
                {options.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
            </label>
            <div>
              <label htmlFor="task-tickets">Tickets{(!task || task.tickets != null) && ' *'}</label>
              <div className="ticket-stepper">
                <button type="button" aria-label="Decrease tickets" disabled={tickets <= 1} onClick={() => stepTickets(-1)}>−</button>
                <input type="number" inputMode="numeric" id="task-tickets" required={!task || task.tickets != null} placeholder="–" min="1" max="9999" step="1"
                  value={tickets} onChange={event => setTickets(event.target.value)} />
                <button type="button" aria-label="Increase tickets" disabled={tickets >= 9999} onClick={() => stepTickets(1)}>+</button>
              </div>
            </div>
            <label>Due by
              <input type="date" id={`${prefix}-due-date`} name="dueDate" min={date && date < today ? date : today}
                defaultValue={task ? date || '' : localDate(Date.now(), 1)} />
            </label>
          </div>
          <p className="editor-note">{tickets === '' ? 'No allocation' : `${Number(tickets) * 10} min allocated`} · 10 min per ticket</p>
          <div className="extras">
            <button type="button" aria-expanded={expanded} aria-controls="extra-fields" onClick={() => setExpanded(!expanded)}>
              <Icon name="chevron" />{expanded ? 'Hide details' : 'Show details'}
            </button>
            <div id="extra-fields" hidden={!expanded}>
              <label>Description
                <textarea id={`${prefix}-description`} name="description" rows="2" maxLength="500" defaultValue={task?.description} />
              </label>
              <label>Remarks
                <textarea id="task-remarks" name="remarks" rows="2" maxLength="2000" defaultValue={task?.remarks} />
              </label>
              <label>Tags
                <input id={`${prefix}-tags`} name="tags" ref={tagField} defaultValue={task?.tags?.join(', ')} placeholder="Separate tags with commas" />
              </label>
              <div className="tag-options">
                {tags.map(tag => <button type="button" key={tag} onClick={() => {
                  const field = tagField.current;
                  const values = field.value.split(',').map(value => value.trim()).filter(Boolean);
                  field.value = [...new Set([...values, tag])].join(', ');
                  field.focus();
                }}>{tag}</button>)}
              </div>
            </div>
          </div>
        </div>
        <div className="modal-actions">
          {error && <p className="error-message" role="alert">{error}</p>}
          {task && <DeleteTask task={task} onDelete={onDelete} />}
          <button type="button" onClick={close}>Cancel</button>
          <button type="submit" className="btn-primary">{task ? 'Update Task' : 'Add Task'}</button>
        </div>
        {task && <TaskDetails task={task} />}
      </form>
    </dialog>
  );
}
