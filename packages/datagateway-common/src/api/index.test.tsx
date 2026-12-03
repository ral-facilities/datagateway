import { act, renderHook, waitFor } from '@testing-library/react';
import axios from 'axios';
import React from 'react';
import { RouterProvider, createBrowserRouter } from 'react-router';
import { MockInstance } from 'vitest';
import {
  FiltersType,
  Investigation,
  QueryParams,
  SearchResultSource,
  SortType,
} from '../app.types';
import * as handleICATError from '../handleICATError';
import { createReactQueryWrapper } from '../setupTests';
import {
  getApiParams,
  nestedValue,
  parseQueryToSearch,
  parseSearchToQuery,
  useCustomFilter,
  useCustomFilterCount,
  useIds,
  usePushFilter,
  usePushFilters,
  usePushPage,
  usePushQueryParams,
  usePushResults,
  usePushSearchEndDate,
  usePushSearchRestrict,
  usePushSearchStartDate,
  usePushSearchText,
  usePushSearchToggles,
  useSingleSort,
  useSort,
  useUpdateQueryParam,
  useUpdateView,
} from './index';

describe('generic api functions', () => {
  let handleICATErrorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    handleICATErrorSpy = vi
      .spyOn(handleICATError, 'default')
      .mockImplementation(vi.fn());
  });

  afterEach(() => {
    vi.mocked(axios.get).mockClear();
  });

  describe('nestedValue', () => {
    it('nestedValue returns correct nested data', () => {
      const investigation: Investigation = {
        id: 0,
        name: 'test',
        title: 'Investigation title',
        visitId: '1',
        facility: {
          id: 1,
          name: 'Test Facility',
        },
      };
      expect(nestedValue(investigation, 'facility.name')).toEqual(
        'Test Facility'
      );
    });

    it('nestedValue returns correct nested data including array indices', () => {
      const investigation: Investigation = {
        id: 0,
        name: 'test',
        title: 'Investigation title',
        visitId: '1',
        investigationInstruments: [
          {
            id: 0,
            instrument: {
              id: 1,
              name: 'Instrument 1',
            },
          },
        ],
      };
      expect(
        nestedValue(
          investigation,
          'investigationInstruments[0].instrument.name'
        )
      ).toEqual('Instrument 1');
    });

    it('nestedValue returns correct data for non nested data with . in the dataKey', () => {
      const investigation: SearchResultSource = {
        id: 0,
        name: 'test',
        title: 'Investigation title',
        visitId: '1',
        'type.name': 'type',
      };
      expect(nestedValue(investigation, 'type.name')).toEqual('type');
    });

    it('nestedValue returns empty string when provided with a falsy entry', () => {
      const investigation: Investigation = {
        id: 0,
        name: 'test',
        title: 'Investigation title',
        visitId: '1',
      };
      expect(nestedValue(investigation, 'summary')).toEqual('');
    });
  });

  describe('parseSearchToQuery', () => {
    it('parses query string successfully', () => {
      const query =
        '?view=table&search=test&page=1&results=10&filters={"name"%3A{"value"%3A"test"%2C"type"%3A"include"}}&sort={"name"%3A"asc"}&doiType={"view"%3A"session","open"%3Atrue}';

      expect(parseSearchToQuery(query)).toEqual({
        view: 'table',
        search: 'test',
        page: 1,
        restrict: false,
        results: 10,
        filters: { name: { value: 'test', type: 'include' } },
        sort: { name: 'asc' },
        searchText: null,
        dataset: true,
        datafile: true,
        investigation: true,
        startDate: null,
        endDate: null,
        currentTab: 'investigation',
        doiType: { view: 'session', open: true },
      });
    });

    it('parses query string with search parameters successfully', () => {
      const query =
        'view=table&searchText=testText&datafile=false&startDate=2021-10-17&endDate=2021-10-25&restrict=true';

      expect(parseSearchToQuery(query)).toEqual({
        view: 'table',
        search: null,
        page: null,
        restrict: true,
        results: null,
        filters: {},
        sort: {},
        searchText: 'testText',
        dataset: true,
        datafile: false,
        investigation: true,
        startDate: new Date('2021-10-17T00:00:00Z'),
        endDate: new Date('2021-10-25T00:00:00Z'),
        currentTab: 'investigation',
        doiType: null,
      });
    });

    it('parses query string with invalid search parameters successfully', () => {
      const query =
        'view=table&searchText=testText&datafile=false&startDate=2021-10-34&endDate=2021-14-25';

      //Use JSON.stringify so wont fail due to startDate/endDate not being the same instance
      expect(JSON.stringify(parseSearchToQuery(query))).toEqual(
        JSON.stringify({
          view: 'table',
          search: null,
          page: null,
          results: null,
          filters: {},
          sort: {},
          searchText: 'testText',
          dataset: true,
          datafile: false,
          investigation: true,
          startDate: new Date(NaN),
          endDate: new Date(NaN),
          currentTab: 'investigation',
          restrict: false,
          doiType: null,
        })
      );
    });

    it('logs errors if filter or search params are wrong', () => {
      console.error = vi.fn();

      const query = '?filters={"name"%3A"test"&sort=["name","asc"';
      parseSearchToQuery(query);

      expect(console.error).toHaveBeenCalledWith(
        'Filter query provided in an incorrect format.'
      );
      expect(console.error).toHaveBeenCalledWith(
        'Sort query provided in an incorrect format.'
      );
    });
  });

  describe('parseQueryToSearch', () => {
    it('parses query object successfully', () => {
      const query: QueryParams = {
        view: 'table',
        search: 'test',
        page: 1,
        results: 10,
        restrict: false,
        filters: { name: { value: 'test', type: 'include' } },
        sort: { name: 'asc' },
        searchText: null,
        dataset: true,
        datafile: true,
        investigation: true,
        startDate: null,
        endDate: null,
        currentTab: 'investigation',
      };

      const params = new URLSearchParams(
        '?view=table&search=test&page=1&results=10&filters=%7B%22name%22%3A%7B%22value%22%3A%22test%22%2C%22type%22%3A%22include%22%7D%7D&sort=%7B%22name%22%3A%22asc%22%7D'
      );

      expect(parseQueryToSearch(query).toString()).toEqual(params.toString());
    });

    it('parses query object with search parameters successfully', () => {
      const query: QueryParams = {
        view: 'table',
        search: null,
        page: null,
        restrict: true,
        results: null,
        filters: {},
        sort: {},
        searchText: 'testText',
        dataset: true,
        datafile: false,
        investigation: true,
        startDate: new Date('2021-10-17T00:00:00Z'),
        endDate: new Date('2021-10-25T00:00:00Z'),
        currentTab: 'investigation',
      };

      const params = new URLSearchParams(
        '?view=table&restrict=true&searchText=testText&datafile=false&startDate=2021-10-17&endDate=2021-10-25'
      );

      expect(parseQueryToSearch(query).toString()).toEqual(params.toString());
    });

    it('parses query object with invalid search parameters successfully', () => {
      const query: QueryParams = {
        view: 'table',
        search: null,
        page: null,
        restrict: false,
        results: null,
        filters: {},
        sort: {},
        searchText: 'testText',
        dataset: true,
        datafile: false,
        investigation: true,
        startDate: new Date('2021-10-34T00:00:00Z'),
        endDate: new Date('2021-14-25T00:00:00Z'),
        currentTab: 'investigation',
      };

      const params = new URLSearchParams(
        '?view=table&searchText=testText&datafile=false&startDate=Invalid+Date&endDate=Invalid+Date'
      );

      expect(parseQueryToSearch(query).toString()).toEqual(params.toString());
    });
  });

  describe('getApiParams', () => {
    it('parses all filter types to api params successfully', () => {
      const sortAndFilters: { sort: SortType; filters: FiltersType } = {
        filters: {
          name: { value: "test'", type: 'include' },
          title: { value: "test'", type: 'exclude' },
          doi: { value: "test'", type: 'exact' },
          startDate: {
            startDate: '2021-08-05',
            endDate: '2021-08-06',
          },
          type: ['1', '2', '3'],
        },
        sort: { name: 'asc' },
      };

      const params = new URLSearchParams();
      params.append('order', JSON.stringify('name asc'));
      params.append('order', JSON.stringify('id asc'));
      params.append('where', JSON.stringify({ name: { ilike: "test''" } }));
      params.append('where', JSON.stringify({ title: { nilike: "test''" } }));
      params.append('where', JSON.stringify({ doi: { eq: "test''" } }));
      params.append(
        'where',
        JSON.stringify({ startDate: { gte: '2021-08-05 00:00:00' } })
      );
      params.append(
        'where',
        JSON.stringify({ startDate: { lte: '2021-08-06 23:59:59' } })
      );
      params.append('where', JSON.stringify({ type: { in: ['1', '2', '3'] } }));

      expect(getApiParams(sortAndFilters).toString()).toEqual(
        params.toString()
      );
    });

    it('parses all filter types to api params successfully when ignoreIDSort is true', () => {
      const sortAndFilters: { sort: SortType; filters: FiltersType } = {
        filters: {
          name: { value: 'test', type: 'include' },
          title: { value: 'test', type: 'exclude' },
          doi: { value: 'test', type: 'exact' },
          startDate: {
            startDate: '2021-08-05',
            endDate: '2021-08-06',
          },
          type: ['1', '2', '3'],
        },
        sort: { name: 'asc' },
      };

      const params = new URLSearchParams();
      params.append('order', JSON.stringify('name asc'));
      params.append('where', JSON.stringify({ name: { ilike: 'test' } }));
      params.append('where', JSON.stringify({ title: { nilike: 'test' } }));
      params.append('where', JSON.stringify({ doi: { eq: 'test' } }));
      params.append(
        'where',
        JSON.stringify({ startDate: { gte: '2021-08-05 00:00:00' } })
      );
      params.append(
        'where',
        JSON.stringify({ startDate: { lte: '2021-08-06 23:59:59' } })
      );
      params.append('where', JSON.stringify({ type: { in: ['1', '2', '3'] } }));

      expect(getApiParams(sortAndFilters, true).toString()).toEqual(
        params.toString()
      );
    });
  });

  describe('push functions', () => {
    let wrapper: React.JSXElementConstructor<{
      children: React.ReactNode;
    }>;
    let router: ReturnType<typeof createBrowserRouter>;
    let navigateSpy: MockInstance<typeof router.navigate>;
    beforeEach(() => {
      wrapper = ({ children }) => {
        router = createBrowserRouter([{ path: '*', element: children }]);
        navigateSpy = vi.spyOn(router, 'navigate');
        return <RouterProvider router={router} />;
      };
    });

    afterEach(() => {
      vi.restoreAllMocks();
      vi.resetModules();
      window.history.pushState({}, 'Test', '/');
      vi.doUnmock('./index.tsx');
      navigateSpy.mockClear();
    });

    describe('useSort', () => {
      it('returns callback that can push a new sort to the url query', () => {
        const { result } = renderHook(() => useSort(), {
          wrapper,
        });

        act(() => {
          result.current('name', 'asc', 'push');
        });

        expect(navigateSpy).toHaveBeenCalledWith(
          {
            search: `?sort=${encodeURIComponent('{"name":"asc"}')}`,
          },
          expect.objectContaining({ replace: false })
        );
      });

      it('returns callback that can replace the sort with a new one in the url query', () => {
        const { result } = renderHook(() => useSort(), {
          wrapper,
        });

        act(() => {
          result.current('name', 'asc', 'replace');
        });

        expect(navigateSpy).toHaveBeenCalledWith(
          {
            search: `?sort=${encodeURIComponent('{"name":"asc"}')}`,
          },
          expect.objectContaining({ replace: true })
        );
      });

      it('returns callback that when called removes a null sort from the url query', () => {
        vi.doMock('./index.tsx', async () => ({
          ...(await vi.importActual('./index.tsx')),
          parseSearchToQuery: vi.fn(() => '?sort=%7B%22name%22%3A%22asc%22%7D'),
        }));

        const { result } = renderHook(() => useSort(), {
          wrapper,
        });

        act(() => {
          result.current('name', null, 'push');
        });

        expect(navigateSpy).toHaveBeenCalledWith(
          {
            search: '?',
          },
          expect.objectContaining({ replace: false })
        );
      });

      it('returns callback that, when called without shift modifier, replaces sort with the new one', () => {
        window.history.pushState(
          {},
          'Test',
          '?sort=%7B%22name%22%3A%22asc%22%7D'
        );
        const { result } = renderHook(() => useSort(), {
          wrapper,
        });

        act(() => {
          result.current('title', 'asc', 'push', false);
        });

        expect(navigateSpy).toHaveBeenCalledWith(
          {
            search: `?sort=${encodeURIComponent('{"title":"asc"}')}`,
          },
          expect.objectContaining({ replace: false })
        );
      });

      it('returns callback that, when called with shift modifier, appends new sort to the existing one', () => {
        window.history.pushState(
          {},
          'Test',
          '?sort=%7B%22name%22%3A%22asc%22%7D'
        );

        const { result } = renderHook(() => useSort(), {
          wrapper,
        });

        act(() => {
          result.current('title', 'asc', 'push', true);
        });

        expect(navigateSpy).toHaveBeenCalledWith(
          {
            search: `?sort=${encodeURIComponent('{"name":"asc","title":"asc"}')}`,
          },
          expect.objectContaining({ replace: false })
        );
      });
    });

    describe('usePushFilter', () => {
      it('returns callback that when called pushes a new filter to the url query', () => {
        const { result } = renderHook(() => usePushFilter(), {
          wrapper,
        });

        act(() => {
          result.current('name', { value: 'test', type: 'include' });
        });

        expect(navigateSpy).toHaveBeenCalledWith(
          {
            search: `?filters=${encodeURIComponent(
              '{"name":{"value":"test","type":"include"}}'
            )}`,
          },
          expect.objectContaining({ replace: false })
        );
      });

      it('returns callback that when called removes a null sort from the url query', () => {
        vi.doMock('./index.tsx', async () => ({
          ...(await vi.importActual('./index.tsx')),
          parseSearchToQuery: vi.fn(
            () =>
              '?filters=%7B%22name%22%3A%7B%22value%22%3A%22test%22%2C%22type%22%3A%22include%22%7D%7D'
          ),
        }));

        const { result } = renderHook(() => usePushFilter(), {
          wrapper,
        });

        act(() => {
          result.current('name', null);
        });

        expect(navigateSpy).toHaveBeenCalledWith(
          {
            search: '?',
          },
          expect.objectContaining({ replace: false })
        );
      });

      it('can pass a filter prefix to the callback', () => {
        const { result } = renderHook(() => usePushFilter('prefix.'), {
          wrapper,
        });

        act(() => {
          result.current('name', { value: 'test', type: 'include' });
        });

        expect(navigateSpy).toHaveBeenCalledWith(
          {
            search: `?filters=${encodeURIComponent(
              '{"prefix.name":{"value":"test","type":"include"}}'
            )}`,
          },
          expect.objectContaining({ replace: false })
        );

        vi.doMock('./index.tsx', async () => ({
          ...(await vi.importActual('./index.tsx')),
          parseSearchToQuery: vi.fn(
            () =>
              '?filters=%7B%22prefix.name%22%3A%7B%22value%22%3A%22test%22%2C%22type%22%3A%22include%22%7D%7D'
          ),
        }));

        act(() => {
          result.current('name', null);
        });

        expect(navigateSpy).toHaveBeenCalledWith(
          {
            search: '?',
          },
          expect.objectContaining({ replace: false })
        );
      });
    });

    describe('usePushFilters', () => {
      it('returns callback that when called pushes multiple new filters to the url query', () => {
        const { result } = renderHook(() => usePushFilters(), {
          wrapper,
        });

        act(() => {
          result.current([
            { filterKey: 'name', filter: { value: 'test', type: 'include' } },
            { filterKey: 'title', filter: { value: 'test2', type: 'include' } },
          ]);
        });

        expect(navigateSpy).toHaveBeenCalledWith(
          {
            search: `?filters=${encodeURIComponent(
              '{"name":{"value":"test","type":"include"},"title":{"value":"test2","type":"include"}}'
            )}`,
          },
          expect.any(Object)
        );
      });

      it('returns callback that when called removes multiple null filters from the url query', () => {
        vi.doMock('./index.tsx', async () => ({
          ...(await vi.importActual('./index.tsx')),
          parseSearchToQuery: vi.fn(
            () =>
              '?filters=%7B%22name%22%3A%7B%22value%22%3A%22test%22%2C%22type%22%3A%22include%22%7D%2C%22title%22%3A%7B%22value%22%3A%22test2%22%2C%22type%22%3A%22include%22%7D%7D'
          ),
        }));

        const { result } = renderHook(() => usePushFilters(), {
          wrapper,
        });

        act(() => {
          result.current([
            { filterKey: 'name', filter: null },
            { filterKey: 'title', filter: null },
          ]);
        });

        expect(navigateSpy).toHaveBeenCalledWith(
          {
            search: '?',
          },
          expect.any(Object)
        );
      });
    });

    describe('usePushPage', () => {
      it('returns callback that when called pushes a new page to the url query', () => {
        const { result } = renderHook(() => usePushPage(), {
          wrapper,
        });

        act(() => {
          result.current(1);
        });

        expect(navigateSpy).toHaveBeenCalledWith('?page=1', expect.any(Object));
      });
    });

    describe('usePushResults', () => {
      it('returns callback that when called pushes a new page to the url query', () => {
        const { result } = renderHook(() => usePushResults(), {
          wrapper,
        });

        act(() => {
          result.current(10);
        });

        expect(navigateSpy).toHaveBeenCalledWith(
          '?results=10',
          expect.any(Object)
        );
      });
    });

    describe('useUpdateQueryParam', () => {
      it('returns callback that when called removes all filters from the url query (push)', () => {
        vi.doMock('./index.tsx', async () => ({
          ...(await vi.importActual('./index.tsx')),
          parseSearchToQuery: vi.fn(() => '?'),
        }));

        const { result } = renderHook(
          () => useUpdateQueryParam('filters', 'push'),
          {
            wrapper,
          }
        );

        act(() => {
          result.current({
            name: { value: 'test', type: 'include' },
            title: { value: 'test2', type: 'include' },
          });
        });

        expect(navigateSpy).toHaveBeenCalledWith(
          {
            search:
              '?filters=%7B%22name%22%3A%7B%22value%22%3A%22test%22%2C%22type%22%3A%22include%22%7D%2C%22title%22%3A%7B%22value%22%3A%22test2%22%2C%22type%22%3A%22include%22%7D%7D',
          },
          expect.objectContaining({ replace: false })
        );
      });

      it('returns callback that when called removes all sorts from the url query (push)', () => {
        vi.doMock('./index.tsx', async () => ({
          ...(await vi.importActual('./index.tsx')),
          parseSearchToQuery: vi.fn(() => '?'),
        }));

        const { result } = renderHook(
          () => useUpdateQueryParam('sort', 'push'),
          {
            wrapper,
          }
        );

        act(() => {
          result.current({ name: 'asc' });
        });

        expect(navigateSpy).toHaveBeenCalledWith(
          {
            search: '?sort=%7B%22name%22%3A%22asc%22%7D',
          },
          expect.objectContaining({ replace: false })
        );
      });

      it('returns callback that when called removes page number from the url query (push)', () => {
        vi.doMock('./index.tsx', async () => ({
          ...(await vi.importActual('./index.tsx')),
          parseSearchToQuery: vi.fn(() => '?'),
        }));

        const { result } = renderHook(
          () => useUpdateQueryParam('page', 'push'),
          {
            wrapper,
          }
        );

        act(() => {
          result.current(2);
        });

        expect(navigateSpy).toHaveBeenCalledWith(
          {
            search: '?page=2',
          },
          expect.objectContaining({ replace: false })
        );
      });

      it('returns callback that when called removes results number from the url query (push)', () => {
        vi.doMock('./index.tsx', async () => ({
          ...(await vi.importActual('./index.tsx')),
          parseSearchToQuery: vi.fn(() => '?'),
        }));

        const { result } = renderHook(
          () => useUpdateQueryParam('results', 'push'),
          {
            wrapper,
          }
        );

        act(() => {
          result.current(10);
        });

        expect(navigateSpy).toHaveBeenCalledWith(
          {
            search: '?results=10',
          },
          expect.objectContaining({ replace: false })
        );
      });

      it('returns callback that when called removes all filters from the url query (replace)', () => {
        vi.doMock('./index.tsx', async () => ({
          ...(await vi.importActual('./index.tsx')),
          parseSearchToQuery: vi.fn(() => '?'),
        }));

        const { result } = renderHook(
          () => useUpdateQueryParam('filters', 'replace'),
          {
            wrapper,
          }
        );

        act(() => {
          result.current({
            name: { value: 'test', type: 'include' },
            title: { value: 'test2', type: 'include' },
          });
        });

        expect(navigateSpy).toHaveBeenCalledWith(
          {
            search:
              '?filters=%7B%22name%22%3A%7B%22value%22%3A%22test%22%2C%22type%22%3A%22include%22%7D%2C%22title%22%3A%7B%22value%22%3A%22test2%22%2C%22type%22%3A%22include%22%7D%7D',
          },
          expect.objectContaining({ replace: true })
        );
      });

      it('returns callback that when called removes all sorts from the url query (replace)', () => {
        vi.doMock('./index.tsx', async () => ({
          ...(await vi.importActual('./index.tsx')),
          parseSearchToQuery: vi.fn(() => '?'),
        }));

        const { result } = renderHook(
          () => useUpdateQueryParam('sort', 'replace'),
          {
            wrapper,
          }
        );

        act(() => {
          result.current({ name: 'asc' });
        });

        expect(navigateSpy).toHaveBeenCalledWith(
          {
            search: '?sort=%7B%22name%22%3A%22asc%22%7D',
          },
          expect.objectContaining({ replace: true })
        );
      });

      it('returns callback that when called removes page number from the url query (replace)', () => {
        vi.doMock('./index.tsx', async () => ({
          ...(await vi.importActual('./index.tsx')),
          parseSearchToQuery: vi.fn(() => '?'),
        }));

        const { result } = renderHook(
          () => useUpdateQueryParam('page', 'replace'),
          {
            wrapper,
          }
        );

        act(() => {
          result.current(2);
        });

        expect(navigateSpy).toHaveBeenCalledWith(
          {
            search: '?page=2',
          },
          expect.objectContaining({ replace: true })
        );
      });

      it('returns callback that when called removes results number from the url query (replace)', () => {
        vi.doMock('./index.tsx', async () => ({
          ...(await vi.importActual('./index.tsx')),
          parseSearchToQuery: vi.fn(() => '?'),
        }));

        const { result } = renderHook(
          () => useUpdateQueryParam('results', 'replace'),
          {
            wrapper,
          }
        );

        act(() => {
          result.current(10);
        });

        expect(navigateSpy).toHaveBeenCalledWith(
          {
            search: '?results=10',
          },
          expect.objectContaining({ replace: true })
        );
      });
    });

    describe('useUpdateView', () => {
      it('returns callback that when called pushes a new view to the url query', () => {
        const { result } = renderHook(() => useUpdateView('push'), {
          wrapper,
        });

        act(() => {
          result.current('table');
        });

        expect(navigateSpy).toHaveBeenCalledWith(
          '?view=table',
          expect.objectContaining({ replace: false })
        );
      });

      it('returns callback that when called replaces the current view with a new one in the url query', () => {
        const { result } = renderHook(() => useUpdateView('replace'), {
          wrapper,
        });

        act(() => {
          result.current('table');
        });

        expect(navigateSpy).toHaveBeenCalledWith(
          '?view=table',
          expect.objectContaining({ replace: true })
        );
      });
    });

    describe('usePushSearchText', () => {
      it('returns callback that when called pushes search text to the url query', () => {
        const { result } = renderHook(() => usePushSearchText(), {
          wrapper,
        });

        act(() => {
          result.current('test');
        });

        expect(navigateSpy).toHaveBeenCalledWith(
          {
            search: '?searchText=test',
          },
          expect.any(Object)
        );
      });
    });

    describe('usePushSearchToggles', () => {
      it('returns callback that when called pushes search toggles to the url query', () => {
        const { result } = renderHook(() => usePushSearchToggles(), {
          wrapper,
        });

        act(() => {
          result.current(false, false, false);
        });

        expect(navigateSpy).toHaveBeenCalledWith(
          '?dataset=false&datafile=false&investigation=false',
          expect.any(Object)
        );
      });
    });

    describe('usePushStartDate', () => {
      it('returns callback that when called pushes startDate to the url query', () => {
        const { result } = renderHook(() => usePushSearchStartDate(), {
          wrapper,
        });

        act(() => {
          result.current(new Date('2021-10-17T00:00:00Z'));
        });

        expect(navigateSpy).toHaveBeenCalledWith(
          expect.stringContaining('?startDate=2021-10-17'),
          expect.any(Object)
        );
      });
      it('returns callback that when called with null can remove startDate from the url query', () => {
        const { result } = renderHook(() => usePushSearchStartDate(), {
          wrapper,
        });

        act(() => {
          result.current(new Date('2021-10-17T00:00:00Z'));
          result.current(null);
        });

        expect(navigateSpy).toHaveBeenCalledWith('?', expect.any(Object));
      });
    });

    describe('usePushEndDate', () => {
      it('returns callback that when called pushes endDate to the url query', () => {
        const { result } = renderHook(() => usePushSearchEndDate(), {
          wrapper,
        });

        act(() => {
          result.current(new Date('2021-10-25T00:00:00Z'));
        });

        expect(navigateSpy).toHaveBeenCalledWith(
          expect.stringContaining('?endDate=2021-10-25'),
          expect.any(Object)
        );
      });
      it('returns callback that when called with null can remove endDate from the url query', () => {
        const { result } = renderHook(() => usePushSearchEndDate(), {
          wrapper,
        });

        act(() => {
          result.current(new Date('2021-10-25T00:00:00Z'));
          result.current(null);
        });

        expect(navigateSpy).toHaveBeenCalledWith('?', expect.any(Object));
      });
    });

    describe('usePushQueryParams', () => {
      it('returns callback that when called pushes query params to the url query', () => {
        window.history.replaceState(
          {},
          '',
          '/?view=table&searchText=testText&datafile=false&startDate=2021-10-17&endDate=2021-10-25'
        );

        const { result } = renderHook(() => usePushQueryParams(), {
          wrapper,
        });

        act(() => {
          result.current({
            view: 'card',
            restrict: true,
            searchText: 'newText',
            dataset: false,
            datafile: true,
            investigation: false,
            startDate: null,
            currentTab: 'dataset',
          });
        });

        expect(navigateSpy).toHaveBeenCalledWith(
          {
            search:
              '?view=card&searchText=newText&dataset=false&investigation=false&endDate=2021-10-25&currentTab=dataset&restrict=true',
          },
          expect.any(Object)
        );
      });
    });

    describe('useSingleSort', () => {
      it('returns callback that can push a new sort to the url query', () => {
        const { result } = renderHook(() => useSingleSort(), {
          wrapper,
        });

        act(() => {
          result.current('name', 'asc', 'push');
        });

        expect(navigateSpy).toHaveBeenCalledWith(
          {
            search: `?sort=${encodeURIComponent('{"name":"asc"}')}`,
          },
          expect.objectContaining({ replace: false })
        );
      });

      it('returns callback that can replace the sort with a new one in the url query', () => {
        const { result } = renderHook(() => useSingleSort(), {
          wrapper,
        });

        act(() => {
          result.current('name', 'asc', 'replace');
        });

        expect(navigateSpy).toHaveBeenCalledWith(
          {
            search: `?sort=${encodeURIComponent('{"name":"asc"}')}`,
          },
          expect.objectContaining({ replace: true })
        );
      });

      it('returns callback that when called removes a null sort from the url query', () => {
        vi.doMock('./index.tsx', async () => ({
          ...(await vi.importActual('./index.tsx')),
          parseSearchToQuery: vi.fn(() => '?sort=%7B%22name%22%3A%22asc%22%7D'),
        }));

        const { result } = renderHook(() => useSingleSort(), {
          wrapper,
        });

        act(() => {
          result.current('name', null, 'push');
        });

        expect(navigateSpy).toHaveBeenCalledWith(
          {
            search: '?',
          },
          expect.objectContaining({ replace: false })
        );
      });
    });

    describe('usePushSearchRestrict', () => {
      it('returns callback that when called pushes search restrict to the url query', () => {
        const { result } = renderHook(() => usePushSearchRestrict(), {
          wrapper,
        });

        act(() => {
          result.current(true);
        });

        expect(navigateSpy).toHaveBeenCalledWith(
          '?restrict=true',
          expect.any(Object)
        );
      });
    });
  });

  describe('useIds', () => {
    it('sends axios request to fetch ids and returns successful response', async () => {
      vi.mocked(axios.get).mockResolvedValue({
        data: [{ id: 1 }, { id: 2 }, { id: 3 }],
      });

      const { result } = renderHook(
        () =>
          useIds('investigation', [
            { filterType: 'distinct', filterValue: '"name"' },
          ]),
        {
          wrapper: createReactQueryWrapper(),
        }
      );

      await waitFor(() => expect(result.current.isSuccess).toBe(true));

      const params = new URLSearchParams();
      params.append('order', JSON.stringify('id asc'));
      params.append('distinct', JSON.stringify(['name', 'id']));

      expect(axios.get).toHaveBeenCalledWith(
        'https://example.com/api/investigations',
        expect.objectContaining({
          params,
        })
      );
      expect(vi.mocked(axios.get).mock.calls[0][1]?.params.toString()).toBe(
        params.toString()
      );
      expect(result.current.data).toEqual([1, 2, 3]);
    });

    it('does not send axios request to fetch ids when set to disabled', async () => {
      const { result } = renderHook(
        () => useIds('investigation', undefined, false),
        {
          wrapper: createReactQueryWrapper(),
        }
      );

      expect(result.current.status).toBe('pending');
      expect(result.current.fetchStatus).toBe('idle');

      expect(axios.get).not.toHaveBeenCalled();
    });

    it('sends axios request to fetch ids and calls handleICATError on failure', async () => {
      vi.mocked(axios.get).mockRejectedValue({
        message: 'Test error',
      });
      const { result } = renderHook(() => useIds('investigation'), {
        wrapper: createReactQueryWrapper(),
      });

      await waitFor(() => expect(result.current.isError).toBe(true));

      expect(handleICATErrorSpy).toHaveBeenCalledWith(
        {
          message: 'Test error',
        },
        undefined
      );
    });
  });

  describe('useCustomFilter', () => {
    it('sends axios request to fetch filters and returns successful response', async () => {
      vi.mocked(axios.get).mockResolvedValue({
        data: [{ title: '1' }, { title: '2' }, { title: '3' }],
      });

      const { result } = renderHook(
        () =>
          useCustomFilter('investigation', 'title', [
            { filterType: 'distinct', filterValue: '"name"' },
          ]),
        {
          wrapper: createReactQueryWrapper(),
        }
      );

      await waitFor(() => expect(result.current.isSuccess).toBe(true));

      const params = new URLSearchParams();
      params.append('distinct', JSON.stringify(['name', 'title']));

      expect(axios.get).toHaveBeenCalledWith(
        'https://example.com/api/investigations',
        expect.objectContaining({
          params,
        })
      );
      expect(vi.mocked(axios.get).mock.calls[0][1]?.params.toString()).toBe(
        params.toString()
      );
      expect(result.current.data).toEqual(['1', '2', '3']);
    });

    it('sends axios request to fetch filters and calls handleICATError on failure', async () => {
      vi.mocked(axios.get).mockRejectedValue({
        message: 'Test error',
      });
      const { result } = renderHook(
        () => useCustomFilter('investigation', 'title'),
        {
          wrapper: createReactQueryWrapper(),
        }
      );

      await waitFor(() => expect(result.current.isError).toBe(true));

      expect(handleICATErrorSpy).toHaveBeenCalledWith(
        {
          message: 'Test error',
        },
        undefined
      );
    });
  });

  describe('useCustomFilterCount', () => {
    it('sends axios request to fetch filter counts and returns successful response', async () => {
      const filterKey = 'title';
      vi.mocked(axios.get).mockImplementation((_url, options) =>
        Promise.resolve({
          data: JSON.parse(options?.params.get('where'))[filterKey].eq ?? 0,
        })
      );

      const { result } = renderHook(
        () => useCustomFilterCount('investigation', 'title', ['1', '2', '3']),
        {
          wrapper: createReactQueryWrapper(),
        }
      );

      await waitFor(() =>
        expect(result.current.every((query) => query.isSuccess)).toBe(true)
      );

      const params = new URLSearchParams();
      params.append(
        'where',
        JSON.stringify({
          [filterKey]: { eq: '1' },
        })
      );
      expect(axios.get).toHaveBeenNthCalledWith(
        1,
        'https://example.com/api/investigations/count',
        expect.objectContaining({
          params,
        })
      );
      expect(vi.mocked(axios.get).mock.calls[0][1]?.params.toString()).toBe(
        params.toString()
      );

      params.set(
        'where',
        JSON.stringify({
          [filterKey]: { eq: '2' },
        })
      );
      expect(axios.get).toHaveBeenNthCalledWith(
        2,
        'https://example.com/api/investigations/count',
        expect.objectContaining({
          params,
        })
      );
      expect(vi.mocked(axios.get).mock.calls[1][1]?.params.toString()).toBe(
        params.toString()
      );

      params.set(
        'where',
        JSON.stringify({
          [filterKey]: { eq: '3' },
        })
      );
      expect(axios.get).toHaveBeenNthCalledWith(
        3,
        'https://example.com/api/investigations/count',
        expect.objectContaining({
          params,
        })
      );
      expect(vi.mocked(axios.get).mock.calls[2][1]?.params.toString()).toBe(
        params.toString()
      );

      expect(result.current.map((query) => query.data)).toEqual([
        '1',
        '2',
        '3',
      ]);
    });

    it('sends axios request to fetch filter counts and calls handleICATError on failure', async () => {
      vi.mocked(axios.get).mockRejectedValue({
        message: 'Test error',
      });

      const { result } = renderHook(
        () => useCustomFilterCount('investigation', 'title', ['1', '2', '3']),
        {
          wrapper: createReactQueryWrapper(),
        }
      );

      await waitFor(() =>
        expect(result.current.every((query) => query.isError)).toBe(true)
      );

      expect(handleICATErrorSpy).toHaveBeenCalledTimes(3);
      expect(result.current.map((query) => query.error)).toEqual(
        Array(3).fill({ message: 'Test error' })
      );
    });
  });
});
