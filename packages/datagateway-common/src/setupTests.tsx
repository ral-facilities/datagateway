import {
  QueryCache,
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query';
import '@testing-library/jest-dom';
import { History, createMemoryHistory } from 'history';
import React from 'react';
import { Provider } from 'react-redux';
import { Router } from 'react-router-dom';
import type { Action } from 'redux';
import configureStore from 'redux-mock-store';
import thunk from 'redux-thunk';
import failOnConsole from 'vitest-fail-on-console';
import { BioPortalTerm } from './app.types';
import { queryCacheConfig } from './queryClientSettingsUpdater.component';
import type { StateType } from './state/app.types';
import { initialState } from './state/reducers/dgcommon.reducer';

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

if (typeof window.URL.createObjectURL === 'undefined') {
  // required as work-around for jsdom environment not implementing window.URL.createObjectURL method
  Object.defineProperty(window.URL, 'createObjectURL', {
    value: () => 'testObjectUrl',
  });
}

if (typeof window.URL.revokeObjectURL === 'undefined') {
  // required as work-around for jsdom environment not implementing window.URL.createObjectURL method
  Object.defineProperty(window.URL, 'revokeObjectURL', {
    value: () => {},
  });
}
window.scrollTo = vi.fn();

// Add in ResizeObserver as it's not in jsdom's environment
vi.stubGlobal(
  'ResizeObserver',
  vi.fn(() => ({
    observe: vi.fn(),
    unobserve: vi.fn(),
    disconnect: vi.fn(),
  }))
);

// these are used for testing async actions
export let actions: Action[] = [];
export const resetActions = (): void => {
  actions = [];
};
export const getState = (): Partial<StateType> => ({ dgcommon: initialState });
export const dispatch = (action: Action): void | Promise<void> => {
  if (typeof action === 'function') {
    action(dispatch, getState);
    return Promise.resolve();
  } else {
    actions.push(action);
  }
};

// mock retry function to ensure it doesn't slow down query failure tests
vi.mock('./api/retryICATErrors', () => ({
  __esModule: true,
  useRetryICATErrors: vi.fn(() => () => false),
}));

// Mock Date.toLocaleDateString so that it always uses en-GB as locale and UTC timezone
// instead of using the system default, which can be different depending on the environment.
// save a reference to the original implementation of Date.toLocaleDateString

const toLocaleDateString = Date.prototype.toLocaleDateString;

vi.spyOn(Date.prototype, 'toLocaleDateString').mockImplementation(function (
  this: Date
) {
  // when toLocaleDateString is called with no argument
  // pass in 'en-GB' as the locale & UTC as timezone
  // so that Date.toLocaleDateString() is equivalent to
  // Date.toLocaleDateString('en-GB', { timeZone: 'UTC' })
  return toLocaleDateString.call(this, 'en-GB', { timeZone: 'UTC' });
});

export const createTestQueryClient = (): QueryClient =>
  new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        // set retryDelay = 0 to make retries quick for custom retry functions
        retryDelay: 0,
      },
    },
    queryCache: new QueryCache(queryCacheConfig),
  });

export const createReactQueryWrapper = (
  history: History = createMemoryHistory(),
  queryClient: QueryClient = createTestQueryClient()
): React.JSXElementConstructor<{ children: React.ReactNode }> => {
  const state = {
    dgcommon: {
      ...initialState,
      facilityName: 'TEST',
      urls: {
        apiUrl: 'https://example.com/api',
        icatUrl: 'https://example.com/icat',
        idsUrl: 'https://example.com/ids',
        downloadApiUrl: 'https://example.com/topcat',
        dataCiteUrl: 'https://example.com/datacite',
        doiMinterUrl: 'https://example.com/doi-minter',
        rorApiUrl: 'https://example.com/ror',
      },
    },
  };

  const mockStore = configureStore([thunk]);

  const wrapper: React.JSXElementConstructor<{
    children: React.ReactNode;
  }> = ({ children }) => (
    <Provider store={mockStore(state)}>
      <Router history={history}>
        <QueryClientProvider client={queryClient}>
          {children}
        </QueryClientProvider>
      </Router>
    </Provider>
  );
  return wrapper;
};

export const createBioPortalTerm = (
  id: number,
  synonyms?: string[]
): BioPortalTerm => ({
  '@id': `https://example.com/${id}`,
  prefLabel: `technique ${id}`,
  synonym: synonyms,
  links: { descendants: `https://example.com/${1}/descendants` },
});

// Recreate jest behaviour by mocking with __mocks__ by mocking globally here
vi.mock('axios');
vi.mock('react-i18next');
