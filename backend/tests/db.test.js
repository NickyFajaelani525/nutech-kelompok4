describe('database pool configuration', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    jest.resetModules();
    process.env = { ...originalEnv };
    delete process.env.DB_HOST;
    delete process.env.DB_PORT;
    delete process.env.DB_NAME;
    delete process.env.DB_USER;
    delete process.env.DB_PASSWORD;
    delete process.env.DB_PASSWORD_FILE;
    delete process.env.DB_SSL;
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  function loadPool() {
    const Pool = jest.fn((config) => ({ config }));
    jest.doMock('pg', () => ({ Pool }));
    const pool = require('../src/db');
    jest.dontMock('pg');
    return { pool, Pool };
  }

  it('uses local defaults when database environment variables are absent', () => {
    const { pool, Pool } = loadPool();

    expect(Pool).toHaveBeenCalledWith({
      host: 'localhost',
      port: 5432,
      database: 'nutech_db',
      user: 'nutech_user',
      password: 'nutech_dev_password',
      ssl: false,
    });
    expect(pool.config.host).toBe('localhost');
  });

  it('uses configured connection values, password file, and SSL', () => {
    process.env.DB_HOST = 'postgres';
    process.env.DB_PORT = '5544';
    process.env.DB_NAME = 'app_db';
    process.env.DB_USER = 'app_user';
    process.env.DB_PASSWORD_FILE = '/run/secrets/db_password';
    process.env.DB_SSL = 'true';
    const readFileSync = jest.spyOn(require('node:fs'), 'readFileSync').mockReturnValue('secret\n');

    const { Pool } = loadPool();

    expect(readFileSync).toHaveBeenCalledWith('/run/secrets/db_password', 'utf8');
    expect(Pool).toHaveBeenCalledWith({
      host: 'postgres',
      port: 5544,
      database: 'app_db',
      user: 'app_user',
      password: 'secret',
      ssl: { rejectUnauthorized: false },
    });
    readFileSync.mockRestore();
  });

  it('uses the environment password when no password file is configured', () => {
    process.env.DB_PASSWORD = 'environment-secret';
    const { Pool } = loadPool();

    expect(Pool.mock.calls[0][0].password).toBe('environment-secret');
  });
});
