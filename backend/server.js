require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json());

app.get('/api/health', (req, res) => {
  res.json({ ok: true, message: 'Server is working' });
});

app.use('/api/auth', require('./routes/auth'));
app.use('/api/projects', require('./routes/projects'));
app.use('/api', require('./routes/tasks'));
app.use('/api', require('./routes/comments'));
app.use('/api/notifications', require('./routes/notifications'));

// Frontend files (only these 3, so .env and database stay private)
const root = path.join(__dirname, '..');
app.get('/', (req, res) => res.sendFile(path.join(root, 'index.html')));
app.get('/script.js', (req, res) => res.sendFile(path.join(root, 'script.js')));
app.get('/style.css', (req, res) => res.sendFile(path.join(root, 'style.css')));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log('Server running on http://localhost:' + PORT);
});