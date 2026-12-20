const express = require('express');
const db = require('../db');
const auth = require('../middleware/auth');

const router = express.Router();
router.use(auth);

function isMember(projectId, userId) {
  return db
    .prepare('SELECT 1 FROM project_members WHERE project_id = ? AND user_id = ?')
    .get(projectId, userId);
}

router.get('/', (req, res) => {
  const projects = db
    .prepare(
      `SELECT p.* FROM projects p
       JOIN project_members m ON m.project_id = p.id
       WHERE m.user_id = ?
       ORDER BY p.created_at DESC`
    )
    .all(req.user.id);
  res.json(projects);
});

router.post('/', (req, res) => {
  const { name, description } = req.body;
  if (!name) {
    return res.status(400).json({ error: 'Project name is required' });
  }

  const create = db.transaction(() => {
    const result = db
      .prepare('INSERT INTO projects (name, description, owner_id) VALUES (?, ?, ?)')
      .run(name, description || '', req.user.id);
    const projectId = Number(result.lastInsertRowid);
    db.prepare('INSERT INTO project_members (project_id, user_id) VALUES (?, ?)').run(
      projectId,
      req.user.id
    );
    return projectId;
  });

  const id = create();
  res.status(201).json(db.prepare('SELECT * FROM projects WHERE id = ?').get(id));
});

router.get('/:id', (req, res) => {
  const projectId = Number(req.params.id);
  if (!isMember(projectId, req.user.id)) {
    return res.status(403).json({ error: 'You are not a member of this project' });
  }

  const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(projectId);
  const members = db
    .prepare(
      `SELECT u.id, u.name, u.email FROM users u
       JOIN project_members m ON m.user_id = u.id
       WHERE m.project_id = ?`
    )
    .all(projectId);

  res.json({ ...project, members });
});

router.post('/:id/members', (req, res) => {
  const projectId = Number(req.params.id);
  const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(projectId);

  if (!project) {
    return res.status(404).json({ error: 'Project not found' });
  }
  if (project.owner_id !== req.user.id) {
    return res.status(403).json({ error: 'Only the project owner can add members' });
  }

  const { email } = req.body;
  const user = db.prepare('SELECT id, name, email FROM users WHERE email = ?').get(email);
  if (!user) {
    return res.status(404).json({ error: 'No user found with that email' });
  }
  if (isMember(projectId, user.id)) {
    return res.status(400).json({ error: 'User is already a member' });
  }

  db.prepare('INSERT INTO project_members (project_id, user_id) VALUES (?, ?)').run(
    projectId,
    user.id
  );
  db.prepare('INSERT INTO notifications (user_id, message) VALUES (?, ?)').run(
    user.id,
    req.user.name + ' added you to the project "' + project.name + '"'
  );

  res.status(201).json(user);
});

module.exports = router;