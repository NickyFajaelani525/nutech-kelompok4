const express = require('express');
const cors = require('cors');

const { requestLogger } = require('./middleware/logger');
const { metricsMiddleware, metricsHandler } = require('./metrics');
const healthRouter = require('./routes/health');
const productsRouter = require('./routes/products');
const ordersRouter = require('./routes/orders');

const app = express();
app.disable('x-powered-by');

app.use(
  cors({
    origin: process.env.CORS_ORIGIN || 'http://localhost:8080',
  })
);
app.use(express.json());
app.use(metricsMiddleware);
app.use(requestLogger);

app.get('/metrics', metricsHandler);
app.use('/health', healthRouter);
app.use('/api/products', productsRouter);
app.use('/api/orders', ordersRouter);

app.use((req, res) => {
  res.status(404).json({ error: 'Endpoint not found' });
});

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  res.status(500).json({ error: 'Internal server error' });
});

module.exports = app;
