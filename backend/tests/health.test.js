jest.mock('../src/db', () => ({
  query: jest.fn(),
}));

const request = require('supertest');
const pool = require('../src/db');
const app = require('../src/app');

describe('Health Endpoint', () => {
  beforeEach(() => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('GET /health returns 200 with metadata when database is connected', async () => {
    pool.query.mockResolvedValueOnce({ rows: [{ '?column?': 1 }] });

    const res = await request(app).get('/health');

    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.database).toBe('connected');
    expect(typeof res.body.uptime).toBe('number');
    expect(res.body.environment).toBeDefined();
    expect(res.body.version).toBeDefined();
    expect(res.body.timestamp).toBeDefined();
    expect(pool.query).toHaveBeenCalledWith('SELECT 1');
  });

  test('GET /health returns 503 when database connection fails', async () => {
    pool.query.mockRejectedValueOnce(new Error('DB unreachable'));

    const res = await request(app).get('/health');

    expect(res.status).toBe(503);
    expect(res.body.status).toBe('error');
    expect(res.body.database).toBe('disconnected');
    expect(console.error).toHaveBeenCalled();
  });

  test('GET /unknown-route returns 404', async () => {
    const res = await request(app).get('/unknown-route');

    expect(res.status).toBe(404);
    expect(res.body.error).toBe('Endpoint not found');
  });
});
