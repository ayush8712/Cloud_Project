const express = require('express');
const db = require('../db');
const auth = require('../middleware/auth');

const router = express.Router();

// GET /api/projects — list with task counts
router.get('/', auth, (req, res) => {
  try {
    const projects = db.all(
      `SELECT p.*,
         COUNT(t.id) as task_count,
         SUM(CASE WHEN t.status = 'done' THEN 1 ELSE 0 END) as completed_count
       FROM projects p
       LEFT JOIN tasks t ON t.project_id = p.id
       WHERE p.user_id = ?
       GROUP BY p.id
       ORDER BY p.created_at DESC`,
      [req.user.id]
    );
    res.json(projects);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/projects
router.post('/', auth, (req, res) => {
  try {
    const { name, description, color } = req.body;
    if (!name) return res.status(400).json({ error: 'Project name is required' });

    const result = db.run(
      'INSERT INTO projects (user_id, name, description, color) VALUES (?, ?, ?, ?)',
      [req.user.id, name, description || '', color || '#6366f1']
    );

    const project = db.get('SELECT * FROM projects WHERE id = ?', [result.lastInsertRowid]);
    res.status(201).json({ ...project, task_count: 0, completed_count: 0 });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// PUT /api/projects/:id
router.put('/:id', auth, (req, res) => {
  try {
    const project = db.get(
      'SELECT * FROM projects WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.id]
    );
    if (!project) return res.status(404).json({ error: 'Project not found' });

    const { name, description, color } = req.body;
    db.run(
      'UPDATE projects SET name = ?, description = ?, color = ? WHERE id = ?',
      [
        name || project.name,
        description !== undefined ? description : project.description,
        color || project.color,
        req.params.id,
      ]
    );

    const updated = db.get('SELECT * FROM projects WHERE id = ?', [req.params.id]);
    res.json(updated);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// DELETE /api/projects/:id
router.delete('/:id', auth, (req, res) => {
  try {
    const project = db.get(
      'SELECT * FROM projects WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.id]
    );
    if (!project) return res.status(404).json({ error: 'Project not found' });

    db.run('DELETE FROM projects WHERE id = ?', [req.params.id]);
    res.json({ message: 'Project deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
