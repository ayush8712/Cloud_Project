import { useState, useEffect, useCallback } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import api from '../services/api';
import CreateTaskModal from '../components/CreateTaskModal';

const COLUMNS = [
  { id: 'todo',       label: 'To Do',       dotClass: 'todo' },
  { id: 'inprogress', label: 'In Progress',  dotClass: 'inprogress' },
  { id: 'done',       label: 'Done',         dotClass: 'done' },
];

function formatDate(dateStr) {
  if (!dateStr) return null;
  const d = new Date(dateStr + 'T00:00:00'); // prevent UTC shift
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function isOverdue(dateStr) {
  if (!dateStr) return false;
  const d = new Date(dateStr + 'T00:00:00');
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return d < today;
}

/* ── Single Task Card ── */
function TaskCard({ task, onMoveLeft, onMoveRight, onEdit, onDelete }) {
  const colIdx = COLUMNS.findIndex((c) => c.id === task.status);
  const canLeft  = colIdx > 0;
  const canRight = colIdx < COLUMNS.length - 1;

  return (
    <div className="task-card">
      <div className={`task-priority-bar ${task.priority}`} />

      <div className="task-header">
        <span className="task-title">{task.title}</span>
        <div className="task-actions">
          <button
            className="btn-icon"
            style={{ fontSize: '0.78rem', padding: '0.22rem 0.4rem' }}
            onClick={() => onEdit(task)}
            title="Edit task"
          >
            ✎
          </button>
          <button
            className="btn-icon"
            style={{ fontSize: '0.78rem', padding: '0.22rem 0.4rem', color: 'var(--danger)' }}
            onClick={() => onDelete(task.id)}
            title="Delete task"
          >
            ✕
          </button>
        </div>
      </div>

      {task.description && (
        <p className="task-description">{task.description}</p>
      )}

      <div className="task-footer">
        <span className={`priority-badge ${task.priority}`}>
          {task.priority === 'high' ? '↑' : task.priority === 'low' ? '↓' : '→'}{' '}
          {task.priority}
        </span>
        {task.due_date && (
          <span
            className={`task-due-date ${isOverdue(task.due_date) && task.status !== 'done' ? 'overdue' : ''}`}
          >
            📅 {formatDate(task.due_date)}
          </span>
        )}
      </div>

      {(canLeft || canRight) && (
        <div className="task-move-row">
          {canLeft && (
            <button className="task-move-btn" onClick={() => onMoveLeft(task)}>
              ← {COLUMNS[colIdx - 1].label}
            </button>
          )}
          {canRight && (
            <button className="task-move-btn" onClick={() => onMoveRight(task)}>
              {COLUMNS[colIdx + 1].label} →
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/* ── Board Page ── */
export default function Board() {
  const { projectId } = useParams();
  const navigate = useNavigate();

  const [project, setProject]   = useState(null);
  const [tasks, setTasks]       = useState([]);
  const [loading, setLoading]   = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editTask, setEditTask]   = useState(null);
  const [defaultStatus, setDefaultStatus] = useState('todo');

  const fetchData = useCallback(async () => {
    try {
      const [{ data: projects }, { data: taskList }] = await Promise.all([
        api.get('/api/projects'),
        api.get(`/api/tasks?projectId=${projectId}`),
      ]);
      const proj = projects.find((p) => p.id === Number(projectId));
      if (!proj) { navigate('/dashboard'); return; }
      setProject(proj);
      setTasks(taskList);
    } catch {
      navigate('/dashboard');
    } finally {
      setLoading(false);
    }
  }, [projectId, navigate]);

  useEffect(() => { fetchData(); }, [fetchData]);

  /* ── Task actions ── */
  const moveTask = async (task, newStatus) => {
    try {
      const { data } = await api.put(`/api/tasks/${task.id}`, { status: newStatus });
      setTasks((prev) => prev.map((t) => (t.id === task.id ? data : t)));
    } catch {
      alert('Failed to move task.');
    }
  };

  const deleteTask = async (taskId) => {
    if (!window.confirm('Delete this task?')) return;
    try {
      await api.delete(`/api/tasks/${taskId}`);
      setTasks((prev) => prev.filter((t) => t.id !== taskId));
    } catch {
      alert('Failed to delete task.');
    }
  };

  const openAddTask = (status) => {
    setEditTask(null);
    setDefaultStatus(status);
    setShowModal(true);
  };

  const openEditTask = (task) => {
    setEditTask(task);
    setDefaultStatus(task.status);
    setShowModal(true);
  };

  const handleTaskSaved = (saved) => {
    setTasks((prev) =>
      editTask
        ? prev.map((t) => (t.id === saved.id ? saved : t))
        : [...prev, saved]
    );
    setShowModal(false);
    setEditTask(null);
  };

  if (loading) {
    return <div className="loading-screen"><div className="spinner" /></div>;
  }

  return (
    <div className="board-page">
      {/* ── Board Header ── */}
      <div className="board-header">
        <Link to="/dashboard" className="board-back-btn">← Back</Link>

        <div className="board-project-info">
          <span
            className="board-project-dot"
            style={{ background: project?.color || 'var(--primary)' }}
          />
          <span className="board-project-name">{project?.name}</span>
        </div>

        <button
          id="board-add-task-btn"
          className="btn btn-primary btn-sm"
          onClick={() => openAddTask('todo')}
          style={{ width: 'auto', marginLeft: 'auto' }}
        >
          + Add Task
        </button>
      </div>

      {/* ── Kanban Columns ── */}
      <div className="board-columns">
        {COLUMNS.map((col) => {
          const colTasks = tasks.filter((t) => t.status === col.id);
          const colIdx   = COLUMNS.findIndex((c) => c.id === col.id);

          return (
            <div key={col.id} className="board-column">
              {/* Column header */}
              <div className="column-header">
                <div className="column-title-row">
                  <span className={`column-dot ${col.dotClass}`} />
                  <span className="column-title">{col.label}</span>
                </div>
                <span className="column-count">{colTasks.length}</span>
              </div>

              {/* Tasks */}
              <div className="column-body">
                {colTasks.map((task) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    onMoveLeft={() => moveTask(task, COLUMNS[colIdx - 1].id)}
                    onMoveRight={() => moveTask(task, COLUMNS[colIdx + 1].id)}
                    onEdit={openEditTask}
                    onDelete={deleteTask}
                  />
                ))}

                <button
                  className="column-add-btn"
                  onClick={() => openAddTask(col.id)}
                >
                  + Add task
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {showModal && (
        <CreateTaskModal
          task={editTask}
          projectId={Number(projectId)}
          defaultStatus={defaultStatus}
          onClose={() => { setShowModal(false); setEditTask(null); }}
          onSave={handleTaskSaved}
        />
      )}
    </div>
  );
}
