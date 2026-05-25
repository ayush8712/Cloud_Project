const express = require('express');
const db = require('../db');
const auth = require('../middleware/auth');

const router = express.Router();

// GET /api/tasks?projectId=X
router.get('/', auth, (req, res) => {
  try {
    const { projectId } = req.query;
    if (!projectId) return res.status(400).json({ error: 'projectId query param is required' });

    const project = db.get(
      'SELECT * FROM projects WHERE id = ? AND user_id = ?',
      [projectId, req.user.id]
    );
    if (!project) return res.status(404).json({ error: 'Project not found' });

    const tasks = db.all(
      'SELECT * FROM tasks WHERE project_id = ? ORDER BY created_at ASC',
      [projectId]
    );
    res.json(tasks);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/tasks
router.post('/', auth, (req, res) => {
  try {
    const { project_id, title, description, priority, due_date, status } = req.body;
    if (!project_id || !title) {
      return res.status(400).json({ error: 'project_id and title are required' });
    }

    const project = db.get(
      'SELECT * FROM projects WHERE id = ? AND user_id = ?',
      [project_id, req.user.id]
    );
    if (!project) return res.status(404).json({ error: 'Project not found' });

    const result = db.run(
      'INSERT INTO tasks (project_id, user_id, title, description, status, priority, due_date) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [
        project_id,
        req.user.id,
        title,
        description || '',
        status || 'todo',
        priority || 'medium',
        due_date || null,
      ]
    );

    const task = db.get('SELECT * FROM tasks WHERE id = ?', [result.lastInsertRowid]);
    res.status(201).json(task);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// PUT /api/tasks/:id
router.put('/:id', auth, (req, res) => {
  try {
    const task = db.get(
      'SELECT * FROM tasks WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.id]
    );
    if (!task) return res.status(404).json({ error: 'Task not found' });

    const { title, description, status, priority, due_date } = req.body;

    db.run(
      `UPDATE tasks
       SET title = ?, description = ?, status = ?, priority = ?, due_date = ?
       WHERE id = ?`,
      [
        title || task.title,
        description !== undefined ? description : task.description,
        status || task.status,
        priority || task.priority,
        due_date !== undefined ? due_date : task.due_date,
        req.params.id,
      ]
    );

    const updated = db.get('SELECT * FROM tasks WHERE id = ?', [req.params.id]);
    res.json(updated);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// DELETE /api/tasks/:id
router.delete('/:id', auth, (req, res) => {
  try {
    const task = db.get(
      'SELECT * FROM tasks WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.id]
    );
    if (!task) return res.status(404).json({ error: 'Task not found' });

    db.run('DELETE FROM tasks WHERE id = ?', [req.params.id]);
    res.json({ message: 'Task deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
