const express = require('express');
const bodyParser = require('body-parser');
const axios = require('axios');
const { v4: uuidv4 } = require('uuid');

const app = express();
app.use(bodyParser.json());

const PORT = process.env.PORT || 3002;
// URL до users-service: берём из переменной окружения или используем сервисное имя из docker-compose
const USERS_SERVICE_URL = process.env.USERS_SERVICE_URL || 'http://users-service:3001';

const orders = {};

// Health
app.get('/health', (req, res) => res.send('OK'));

// GET /orders - список
app.get('/orders', (req, res) => {
    res.json(Object.values(orders));
});

// GET /orders/:id
app.get('/orders/:id', (req, res) => {
    const order = orders[req.params.id];
    if (!order) return res.status(404).json({ error: 'Order not found' });
    res.json(order);
});

// POST /orders - создать заказ. Тело: { userId, items: [...] }
app.post('/orders', async (req, res) => {
    const { userId, items } = req.body;
    if (!userId || !Array.isArray(items)) return res.status(400).json({ error: 'userId and items[] are required' });

    try {
        // запросим пользователя у users-service
        const userResp = await axios.get(`${USERS_SERVICE_URL}/users/${userId}`);
        const user = userResp.data;

        const id = uuidv4();
        const order = {
            id,
            userId,
            userSnapshot: user, // сохраняем snapshot пользователя внутри заказа
            items,
            createdAt: new Date().toISOString()
        };
        orders[id] = order;
        res.status(201).json(order);
    } catch (err) {
        if (err.response && err.response.status === 404) {
            return res.status(400).json({ error: 'User not found in users-service' });
        }
        console.error('Error contacting users-service:', err.message);
        res.status(502).json({ error: 'Failed to contact users-service' });
    }
});

// PUT /orders/:id - обновить (например, items)
app.put('/orders/:id', (req, res) => {
    const order = orders[req.params.id];
    if (!order) return res.status(404).json({ error: 'Order not found' });
    const { items } = req.body;
    if (items) order.items = items;
    order.updatedAt = new Date().toISOString();
    res.json(order);
});

// DELETE /orders/:id
app.delete('/orders/:id', (req, res) => {
    const order = orders[req.params.id];
    if (!order) return res.status(404).json({ error: 'Order not found' });
    delete orders[req.params.id];
    res.status(204).send();
});

app.listen(PORT, () => {
    console.log(`orders-service listening on ${PORT}, users url: ${USERS_SERVICE_URL}`);
});