const express = require('express');
const db = require('../db');
const auth = require('../middleware/auth');

const router = express.Router();

function isMember(projectId, userId) {
  return db
    .prepare('SELECT 1 FROM project_members WHERE project_id = ? AND user_id = ?')
    .get(projectId, userId);
}

router.get('/tasks/:id/comments', auth, (req, res) => {
  const taskId = Number(req.params.id);
  const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(taskId);

  if (!task) {
    return res.status(404).json({ error: 'Task not found' });
  }
  if (!isMember(task.project_id, req.user.id)) {
    return res.status(403).json({ error: 'You are not a member of this project' });
  }

  const comments = db
    .prepare(
      `SELECT c.*, u.name AS user_name FROM comments c
       JOIN users u ON u.id = c.user_id
       WHERE c.task_id = ?
       ORDER BY c.created_at`
    )
    .all(taskId);
  res.json(comments);
});

router.post('/tasks/:id/comments', auth, (req, res) => {
  const taskId = Number(req.params.id);
  const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(taskId);

  if (!task) {
    return res.status(404).json({ error: 'Task not found' });
  }
  if (!isMember(task.project_id, req.user.id)) {
    return res.status(403).json({ error: 'You are not a member of this project' });
  }

  const { text } = req.body;
  if (!text || !text.trim()) {
    return res.status(400).json({ error: 'Comment text is required' });
  }

  const result = db
    .prepare('INSERT INTO comments (task_id, user_id, text) VALUES (?, ?, ?)')
    .run(taskId, req.user.id, text.trim());

  const notify = new Set();
  if (task.assigned_to) notify.add(task.assigned_to);
  notify.add(task.created_by);
  notify.delete(req.user.id);

  const insertNote = db.prepare('INSERT INTO notifications (user_id, message) VALUES (?, ?)');
  for (const userId of notify) {
    insertNote.run(userId, req.user.name + ' commented on "' + task.title + '"');
  }

  const comment = db
    .prepare(
      `SELECT c.*, u.name AS user_name FROM comments c
       JOIN users u ON u.id = c.user_id
       WHERE c.id = ?`
    )
    .get(Number(result.lastInsertRowid));
  res.status(201).json(comment);
});

module.exports = router;