const express = require('express');
const cors = require('cors');

// Import modul berikut diaktifkan bertahap pada Tahap 2 & Tahap 3:
// const { requestLogger } = require('./middleware/logger');
// const { metricsMiddleware, metricsHandler } = require('./metrics');
const healthRouter = require('./routes/health');
// const productsRouter = require('./routes/products');
// const ordersRouter = require('./routes/orders');

// CATATAN: app.disable('x-powered-by') belum dipasang dan cors() masih terbuka
// untuk memicu temuan Security Hotspot awal pada SonarQube.
const app = express();

app.use(cors());
app.use(express.json());
// app.use(metricsMiddleware);
// app.use(requestLogger);

// app.get('/metrics', metricsHandler);
app.use('/health', healthRouter);
// app.use('/api/products', productsRouter);
// app.use('/api/orders', ordersRouter);

app.use((req, res) => {
  res.status(404).json({ error: 'Endpoint not found' });
});

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  res.status(500).json({ error: 'Internal server error' });
});

module.exports = app;
