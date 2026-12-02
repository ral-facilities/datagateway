import '@testing-library/jest-dom';
import failOnConsole from 'vitest-fail-on-console';

failOnConsole({
  allowMessage: (message) => {
    // first should be resolved by MUIv6 upgrade, second by MUI9.4 upgrade
    return /loadingPosition="start" should be used in combination with startIcon|You are providing a disabled `button` child to the Tooltip component/.test(
      message
    );
  },
});

vi.setConfig({ testTimeout: 20_000 });

// see https://github.com/testing-library/react-testing-library/issues/1197
// and https://github.com/testing-library/user-event/issues/1115
vi.stubGlobal('jest', { advanceTimersByTime: vi.advanceTimersByTime.bind(vi) });

// Add in ResizeObserver as it's not in jsdom's environment
vi.stubGlobal(
  'ResizeObserver',
  vi.fn(() => ({
    observe: vi.fn(),
    unobserve: vi.fn(),
    disconnect: vi.fn(),
  }))
);

function noOp(): void {
  // required as work-around for jsdom environment not implementing window.URL.createObjectURL method
}

if (typeof window.URL.createObjectURL === 'undefined') {
  Object.defineProperty(window.URL, 'createObjectURL', { value: noOp });
}
window.scrollTo = vi.fn();

export const flushPromises = (): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve));

vi.mock('loglevel');

// Recreate jest behaviour by mocking with __mocks__ by mocking globally here
vi.mock('axios');
vi.mock('react-i18next');

// Mock lodash.debounce to return the function we want to call.
vi.mock('lodash.debounce', () => ({
  default: (fn: (args: unknown) => unknown) => fn,
}));
