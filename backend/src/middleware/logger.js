function log(level, details = {}) {
  const entry = {
    timestamp: new Date().toISOString(),
    level,
    method: details.method || null,
    url: details.url || null,
    status: details.status !== undefined ? details.status : null,
    duration_ms: details.duration_ms !== undefined ? details.duration_ms : null,
    message: details.message || '',
  };

  process.stdout.write(`${JSON.stringify(entry)}\n`);
}

function getLevelForStatus(status) {
  if (status >= 500) {
    return 'ERROR';
  }
  if (status >= 400) {
    return 'WARN';
  }
  return 'INFO';
}

function requestLogger(req, res, next) {
  const start = process.hrtime.bigint();

  res.on('finish', () => {
    const durationMs = Number(process.hrtime.bigint() - start) / 1e6;
    const status = res.statusCode;

    log(getLevelForStatus(status), {
      method: req.method,
      url: req.originalUrl || req.url,
      status,
      duration_ms: Number(durationMs.toFixed(2)),
      message: `${req.method} ${req.originalUrl || req.url} completed`,
    });
  });

  next();
}

module.exports = {
  log,
  requestLogger,
};
