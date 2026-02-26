const express = require('express');
const bodyParser = require('body-parser');
const { v4: uuidv4 } = require('uuid');

const app = express();
app.use(bodyParser.json());

const PORT = process.env.PORT || 3001;

// In-memory storage (для лабы достаточно)
const users = {};

// Health
app.get('/health', (req, res) => res.send('OK'));

// GET /users - список
app.get('/users', (req, res) => {
    res.json(Object.values(users));
});

// GET /users/:id - получить пользователя
app.get('/users/:id', (req, res) => {
    const user = users[req.params.id];
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json(user);
});

// POST /users - создать пользователя
app.post('/users', (req, res) => {
    const { name, email } = req.body;
    if (!name || !email) return res.status(400).json({ error: 'name and email are required' });
    const id = uuidv4();
    const user = { id, name, email, createdAt: new Date().toISOString() };
    users[id] = user;
    res.status(201).json(user);
});

// PUT /users/:id - обновить
app.put('/users/:id', (req, res) => {
    const user = users[req.params.id];
    if (!user) return res.status(404).json({ error: 'User not found' });
    const { name, email } = req.body;
    if (name) user.name = name;
    if (email) user.email = email;
    user.updatedAt = new Date().toISOString();
    res.json(user);
});

// DELETE /users/:id
app.delete('/users/:id', (req, res) => {
    const user = users[req.params.id];
    if (!user) return res.status(404).json({ error: 'User not found' });
    delete users[req.params.id];
    res.status(204).send();
});

app.listen(PORT, () => {
    console.log(`users-service listening on ${PORT}`);
});