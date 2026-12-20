const express = require('express');
const db = require('../db');
const auth = require('../middleware/auth');

const router = express.Router();

const STATUSES = ['To Do', 'In Progress', 'Done'];

function isMember(projectId, userId) {
  return db
    .prepare('SELECT 1 FROM project_members WHERE project_id = ? AND user_id = ?')
    .get(projectId, userId);
}

const TASK_SELECT = `
  SELECT t.*, u.name AS assigned_name
  FROM tasks t
  LEFT JOIN users u ON u.id = t.assigned_to
`;

router.get('/projects/:id/tasks', auth, (req, res) => {
  const projectId = Number(req.params.id);
  if (!isMember(projectId, req.user.id)) {
    return res.status(403).json({ error: 'You are not a member of this project' });
  }

  const tasks = db
    .prepare(TASK_SELECT + ' WHERE t.project_id = ? ORDER BY t.created_at')
    .all(projectId);
  res.json(tasks);
});

router.post('/projects/:id/tasks', auth, (req, res) => {
  const projectId = Number(req.params.id);
  if (!isMember(projectId, req.user.id)) {
    return res.status(403).json({ error: 'You are not a member of this project' });
  }

  const { title, description, assigned_to } = req.body;
  if (!title) {
    return res.status(400).json({ error: 'Task title is required' });
  }

  let assignee = null;
  if (assigned_to) {
    assignee = Number(assigned_to);
    if (!isMember(projectId, assignee)) {
      return res.status(400).json({ error: 'Assigned user must be a project member' });
    }
  }

  const result = db
    .prepare(
      'INSERT INTO tasks (project_id, title, description, assigned_to, created_by) VALUES (?, ?, ?, ?, ?)'
    )
    .run(projectId, title, description || '', assignee, req.user.id);
  const taskId = Number(result.lastInsertRowid);

  if (assignee && assignee !== req.user.id) {
    db.prepare('INSERT INTO notifications (user_id, message) VALUES (?, ?)').run(
      assignee,
      req.user.name + ' assigned you the task "' + title + '"'
    );
  }

  res.status(201).json(db.prepare(TASK_SELECT + ' WHERE t.id = ?').get(taskId));
});

router.put('/tasks/:id', auth, (req, res) => {
  const taskId = Number(req.params.id);
  const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(taskId);

  if (!task) {
    return res.status(404).json({ error: 'Task not found' });
  }
  if (!isMember(task.project_id, req.user.id)) {
    return res.status(403).json({ error: 'You are not a member of this project' });
  }

  const title = req.body.title !== undefined ? req.body.title : task.title;
  const description =
    req.body.description !== undefined ? req.body.description : task.description;
  const status = req.body.status !== undefined ? req.body.status : task.status;

  if (!title) {
    return res.status(400).json({ error: 'Task title cannot be empty' });
  }
  if (!STATUSES.includes(status)) {
    return res.status(400).json({ error: 'Status must be To Do, In Progress or Done' });
  }

  let assignee = task.assigned_to;
  if ('assigned_to' in req.body) {
    assignee = req.body.assigned_to ? Number(req.body.assigned_to) : null;
    if (assignee && !isMember(task.project_id, assignee)) {
      return res.status(400).json({ error: 'Assigned user must be a project member' });
    }
  }

  db.prepare(
    'UPDATE tasks SET title = ?, description = ?, status = ?, assigned_to = ? WHERE id = ?'
  ).run(title, description, status, assignee, taskId);

  if (assignee && assignee !== task.assigned_to && assignee !== req.user.id) {
    db.prepare('INSERT INTO notifications (user_id, message) VALUES (?, ?)').run(
      assignee,
      req.user.name + ' assigned you the task "' + title + '"'
    );
  }

  res.json(db.prepare(TASK_SELECT + ' WHERE t.id = ?').get(taskId));
});

module.exports = router;