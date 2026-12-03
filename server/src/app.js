// Builds the Express app. Kept separate from index.js so tests can import it without starting a server.
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const config = require('./config');
const errorHandler = require('./middleware/errorHandler');

const app = express();
app.set('trust proxy', 1); // Render sits behind a proxy; needed so rate limiting sees the real client IP

app.use(helmet());
app.use(cors({ origin: config.clientOrigins }));
app.use(express.json({ limit: '100kb' }));

app.get('/api/health', (req, res) => res.json({ status: 'ok', time: new Date().toISOString() }));
app.use('/api/sections', require('./routes/sections'));
app.use('/api/annotate', require('./routes/annotate'));
app.use('/api/auth', require('./routes/auth'));
app.use('/api/decks', require('./routes/decks'));

app.use((req, res) => res.status(404).json({ error: 'Route not found' }));
app.use(errorHandler);

module.exports = app;
