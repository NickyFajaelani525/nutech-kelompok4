const client = require('prom-client');

const register = new client.Registry();
client.collectDefaultMetrics({ register });

const httpRequestsTotal = new client.Counter({
  name: 'http_requests_total',
  help: 'Total number of HTTP requests processed',
  labelNames: ['method', 'route', 'status'],
  registers: [register],
});

const httpRequestDurationSeconds = new client.Histogram({
  name: 'http_request_duration_seconds',
  help: 'Duration of HTTP requests in seconds',
  labelNames: ['method', 'route', 'status'],
  buckets: [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5],
  registers: [register],
});

const httpActiveConnections = new client.Gauge({
  name: 'http_active_connections',
  help: 'Number of active HTTP connections currently being handled',
  registers: [register],
});

function resolveRouteLabel(req) {
  if (req.route && req.route.path) {
    return `${req.baseUrl || ''}${req.route.path}`;
  }
  return req.path || 'unknown';
}

function metricsMiddleware(req, res, next) {
  if (req.path === '/metrics') {
    next();
    return;
  }

  const endTimer = httpRequestDurationSeconds.startTimer();
  httpActiveConnections.inc();

  let decremented = false;
  const finalize = () => {
    if (decremented) {
      return;
    }
    decremented = true;
    const labels = {
      method: req.method,
      route: resolveRouteLabel(req),
      status: String(res.statusCode),
    };
    httpRequestsTotal.inc(labels);
    endTimer(labels);
    httpActiveConnections.dec();
  };

  res.on('finish', finalize);
  res.on('close', finalize);
  next();
}

async function metricsHandler(req, res) {
  try {
    res.set('Content-Type', register.contentType);
    const metrics = await register.metrics();
    res.status(200).send(metrics);
  } catch (err) {
    res.status(500).json({ error: 'Failed to collect metrics' });
  }
}

module.exports = {
  register,
  httpRequestsTotal,
  httpRequestDurationSeconds,
  httpActiveConnections,
  metricsMiddleware,
  metricsHandler,
};
