import { useState } from 'react';
import api from '../services/api';

export default function CreateTaskModal({ task, projectId, defaultStatus, onClose, onSave }) {
  const [form, setForm] = useState({
    title:       task?.title       || '',
    description: task?.description || '',
    priority:    task?.priority    || 'medium',
    status:      task?.status      || defaultStatus || 'todo',
    due_date:    task?.due_date    || '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState('');

  const handleChange = (e) =>
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) { setError('Task title is required.'); return; }

    setLoading(true);
    setError('');
    try {
      const payload = { ...form, due_date: form.due_date || null };
      const { data } = task
        ? await api.put(`/api/tasks/${task.id}`, payload)
        : await api.post('/api/tasks', { ...payload, project_id: projectId });
      onSave(data);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save task.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="modal-overlay"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="modal">
        <div className="modal-header">
          <h2 className="modal-title">
            {task ? '✎ Edit Task' : '+ New Task'}
          </h2>
          <button className="modal-close" onClick={onClose} aria-label="Close">✕</button>
        </div>

        {error && <div className="error-message"><span>⚠</span> {error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="task-title">Task title *</label>
            <input
              id="task-title"
              name="title"
              type="text"
              className="form-input"
              placeholder="e.g. Design the landing page"
              value={form.title}
              onChange={handleChange}
              autoFocus
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="task-desc">Description</label>
            <textarea
              id="task-desc"
              name="description"
              className="form-textarea"
              placeholder="Add more details…"
              value={form.description}
              onChange={handleChange}
              rows={3}
            />
          </div>

          <div className="form-grid-2">
            <div className="form-group">
              <label className="form-label" htmlFor="task-priority">Priority</label>
              <select
                id="task-priority"
                name="priority"
                className="form-select"
                value={form.priority}
                onChange={handleChange}
              >
                <option value="low">🟢 Low</option>
                <option value="medium">🟡 Medium</option>
                <option value="high">🔴 High</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="task-status">Status</label>
              <select
                id="task-status"
                name="status"
                className="form-select"
                value={form.status}
                onChange={handleChange}
              >
                <option value="todo">To Do</option>
                <option value="inprogress">In Progress</option>
                <option value="done">Done</option>
              </select>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="task-due">Due date</label>
            <input
              id="task-due"
              name="due_date"
              type="date"
              className="form-input"
              value={form.due_date || ''}
              onChange={handleChange}
              style={{ colorScheme: 'dark' }}
            />
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button
              id="save-task-btn"
              type="submit"
              className="btn btn-primary"
              style={{ width: 'auto' }}
              disabled={loading}
            >
              {loading ? 'Saving…' : task ? 'Save Changes' : 'Create Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
