import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  createRoot: vi.fn(),
  render: vi.fn(),
}));

vi.mock('react-dom/client', () => ({ createRoot: mocks.createRoot }));
vi.mock('../src/App.jsx', () => ({ default: () => null }));

describe('frontend entry point', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="root"></div>';
    mocks.createRoot.mockReset();
    mocks.render.mockReset();
    mocks.createRoot.mockReturnValue({ render: mocks.render });
    vi.resetModules();
  });

  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('mounts the application in the root element', async () => {
    await import('../src/main.jsx');

    expect(mocks.createRoot).toHaveBeenCalledWith(document.getElementById('root'));
    expect(mocks.render).toHaveBeenCalledTimes(1);
  });
});
