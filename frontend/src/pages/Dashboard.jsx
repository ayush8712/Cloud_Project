import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import CreateProjectModal from '../components/CreateProjectModal';

const PROJECT_COLORS = [
  '#6366f1', '#06b6d4', '#10b981', '#f59e0b',
  '#ef4444', '#ec4899', '#8b5cf6', '#f97316',
];

const PROJECT_EMOJIS = ['📋', '🚀', '💡', '🎯', '🔥', '⚡', '🌟', '🎨'];

function getEmoji(color) {
  const idx = PROJECT_COLORS.indexOf(color);
  return idx >= 0 ? PROJECT_EMOJIS[idx] : '📋';
}

function getGreeting() {
  const h = new Date().getHours();
  if (h < 5)  return 'Good night';
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

export default function Dashboard() {
  const { user } = useAuth();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading]   = useState(true);
  const [showModal, setShowModal]   = useState(false);
  const [editProject, setEditProject] = useState(null);

  const fetchProjects = useCallback(async () => {
    try {
      const { data } = await api.get('/api/projects');
      setProjects(data);
    } catch (err) {
      console.error('Failed to load projects', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchProjects(); }, [fetchProjects]);

  const openCreate = () => { setEditProject(null); setShowModal(true); };
  const openEdit   = (e, project) => {
    e.preventDefault(); e.stopPropagation();
    setEditProject(project); setShowModal(true);
  };
  const closeModal = () => { setShowModal(false); setEditProject(null); };

  const handleSaved = (saved) => {
    setProjects((prev) =>
      editProject
        ? prev.map((p) => (p.id === saved.id ? { ...p, ...saved } : p))
        : [{ ...saved, task_count: 0, completed_count: 0 }, ...prev]
    );
    closeModal();
  };

  const handleDelete = async (e, id) => {
    e.preventDefault(); e.stopPropagation();
    if (!window.confirm('Delete this project and all its tasks?')) return;
    try {
      await api.delete(`/api/projects/${id}`);
      setProjects((prev) => prev.filter((p) => p.id !== id));
    } catch {
      alert('Failed to delete project.');
    }
  };

  // Stats
  const totalTasks     = projects.reduce((s, p) => s + (Number(p.task_count) || 0), 0);
  const completedTasks = projects.reduce((s, p) => s + (Number(p.completed_count) || 0), 0);
  const inProgress     = totalTasks - completedTasks;

  return (
    <main className="page">
      {/* ── Header ── */}
      <div className="page-header">
        <div>
          <h1 className="page-title">
            {getGreeting()}, {user?.name?.split(' ')[0]} 👋
          </h1>
          <p className="page-subtitle">Here's an overview of your workspace.</p>
        </div>
        <button
          id="new-project-btn"
          className="btn btn-primary"
          onClick={openCreate}
          style={{ width: 'auto' }}
        >
          + New Project
        </button>
      </div>

      {/* ── Stats ── */}
      <div className="stats-grid">
        {[
          { icon: '📁', label: 'Projects',   value: projects.length, cls: 'indigo' },
          { icon: '📝', label: 'Total Tasks', value: totalTasks,      cls: 'cyan'   },
          { icon: '⏳', label: 'In Progress', value: inProgress,      cls: 'amber'  },
          { icon: '✅', label: 'Completed',   value: completedTasks,  cls: 'emerald'},
        ].map(({ icon, label, value, cls }) => (
          <div key={label} className="stat-card">
            <div className={`stat-icon ${cls}`}>{icon}</div>
            <div>
              <div className="stat-value">{value}</div>
              <div className="stat-label">{label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* ── Projects ── */}
      <div className="section-header">
        <h2 className="section-title">Your Projects</h2>
        <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
          {projects.length} project{projects.length !== 1 ? 's' : ''}
        </span>
      </div>

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '4rem' }}>
          <div className="spinner" />
        </div>
      ) : projects.length === 0 ? (
        <div className="empty-state">
          <span className="empty-state-icon">📋</span>
          <h3>No projects yet</h3>
          <p>Create your first project to start tracking tasks.</p>
          <button className="btn btn-primary" onClick={openCreate} style={{ width: 'auto' }}>
            + Create your first project
          </button>
        </div>
      ) : (
        <div className="projects-grid">
          {projects.map((project) => {
            const count     = Number(project.task_count) || 0;
            const completed = Number(project.completed_count) || 0;
            const progress  = count > 0 ? Math.round((completed / count) * 100) : 0;

            return (
              <Link
                key={project.id}
                to={`/board/${project.id}`}
                className="project-card"
                style={{ '--project-color': project.color }}
              >
                <div className="project-card-top">
                  <div className="project-icon">{getEmoji(project.color)}</div>
                  <div className="project-actions">
                    <button
                      className="btn-icon"
                      onClick={(e) => openEdit(e, project)}
                      title="Edit project"
                    >
                      ✎
                    </button>
                    <button
                      className="btn-icon"
                      onClick={(e) => handleDelete(e, project.id)}
                      title="Delete project"
                      style={{ color: 'var(--danger)' }}
                    >
                      🗑
                    </button>
                  </div>
                </div>

                <div className="project-name">{project.name}</div>
                <div className="project-desc">
                  {project.description || 'No description provided.'}
                </div>

                <div className="progress-bar-bg">
                  <div className="progress-bar-fill" style={{ width: `${progress}%` }} />
                </div>

                <div className="project-meta">
                  <span>{count} task{count !== 1 ? 's' : ''}</span>
                  <span>{progress}% complete</span>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {showModal && (
        <CreateProjectModal
          project={editProject}
          onClose={closeModal}
          onSave={handleSaved}
        />
      )}
    </main>
  );
}
