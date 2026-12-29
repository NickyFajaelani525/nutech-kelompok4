describe('server startup', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    jest.resetModules();
    process.env = { ...originalEnv };
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  it('starts the app on the configured port and logs deployment metadata', () => {
    process.env.PORT = '8088';
    process.env.DEPLOY_ENV = 'staging';
    process.env.APP_VERSION = 'test-version';
    const listen = jest.fn((_port, onListening) => onListening());
    const log = jest.spyOn(console, 'log').mockImplementation(() => {});
    jest.doMock('../src/app', () => ({ listen }));

    require('../src/server');

    expect(listen).toHaveBeenCalledWith(8088, expect.any(Function));
    expect(log).toHaveBeenCalledWith(
      'NuTech Digital backend running on port 8088 (env=staging, version=test-version)'
    );
    log.mockRestore();
    jest.dontMock('../src/app');
  });

  it('uses default port and deployment metadata', () => {
    delete process.env.PORT;
    delete process.env.DEPLOY_ENV;
    delete process.env.APP_VERSION;
    const listen = jest.fn();
    jest.spyOn(console, 'log').mockImplementation(() => {});
    jest.doMock('../src/app', () => ({ listen }));

    require('../src/server');

    expect(listen).toHaveBeenCalledWith(3000, expect.any(Function));
    jest.restoreAllMocks();
    jest.dontMock('../src/app');
  });
});
