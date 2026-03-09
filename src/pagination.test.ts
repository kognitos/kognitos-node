import { describe, it, expect, vi } from 'vitest';
import {
  autoPaginate,
  collectAll,
  extractPaginatedItems,
  type FetchPage,
  type PaginatedResponse,
  type NextPageFn,
} from './pagination.js';

describe('extractPaginatedItems', () => {
  it('extracts items from response by key', () => {
    const response = {
      automations: [{ name: 'auto-1' }, { name: 'auto-2' }],
      nextPageToken: 'token-abc',
      totalSize: 10,
    };

    const result = extractPaginatedItems<{ name: string }>(response, 'automations');

    expect(result.data).toHaveLength(2);
    expect(result.data[0].name).toBe('auto-1');
    expect(result.nextPageToken).toBe('token-abc');
    expect(result.totalSize).toBe(10);
  });

  it('returns empty array when key is missing', () => {
    const response = { nextPageToken: '', totalSize: 0 };
    const result = extractPaginatedItems<unknown>(response, 'automations');

    expect(result.data).toHaveLength(0);
    expect(result.nextPageToken).toBe('');
    expect(result.totalSize).toBe(0);
  });

  it('defaults nextPageToken and totalSize when missing', () => {
    const response = { items: [1, 2, 3] };
    const result = extractPaginatedItems<number>(response, 'items');

    expect(result.data).toEqual([1, 2, 3]);
    expect(result.nextPageToken).toBe('');
    expect(result.totalSize).toBe(0);
  });
});

describe('autoPaginate (FetchPage overload)', () => {
  it('yields all items across multiple pages', async () => {
    const fetchPage: FetchPage<string> = vi
      .fn()
      .mockResolvedValueOnce({ data: ['a', 'b'], nextPageToken: 'page2', totalSize: 5 })
      .mockResolvedValueOnce({ data: ['c', 'd'], nextPageToken: 'page3', totalSize: 5 })
      .mockResolvedValueOnce({ data: ['e'], nextPageToken: '', totalSize: 5 });

    const items: string[] = [];
    for await (const item of autoPaginate(fetchPage, 2)) {
      items.push(item);
    }

    expect(items).toEqual(['a', 'b', 'c', 'd', 'e']);
    expect(fetchPage).toHaveBeenCalledTimes(3);
    expect(fetchPage).toHaveBeenCalledWith(2, undefined);
    expect(fetchPage).toHaveBeenCalledWith(2, 'page2');
    expect(fetchPage).toHaveBeenCalledWith(2, 'page3');
  });

  it('handles single page response', async () => {
    const fetchPage: FetchPage<number> = vi
      .fn()
      .mockResolvedValueOnce({ data: [1, 2, 3], nextPageToken: '', totalSize: 3 });

    const items: number[] = [];
    for await (const item of autoPaginate(fetchPage, 10)) {
      items.push(item);
    }

    expect(items).toEqual([1, 2, 3]);
    expect(fetchPage).toHaveBeenCalledTimes(1);
  });

  it('handles empty response', async () => {
    const fetchPage: FetchPage<number> = vi
      .fn()
      .mockResolvedValueOnce({ data: [], nextPageToken: '', totalSize: 0 });

    const items: number[] = [];
    for await (const item of autoPaginate(fetchPage, 10)) {
      items.push(item);
    }

    expect(items).toEqual([]);
    expect(fetchPage).toHaveBeenCalledTimes(1);
  });
});

describe('autoPaginate (firstPage + nextPageFn overload)', () => {
  it('yields items from first page then fetches subsequent pages', async () => {
    const firstPage: PaginatedResponse<string> = {
      data: ['a', 'b'],
      nextPageToken: 'page2',
      totalSize: 5,
    };

    const nextPageFn: NextPageFn<string> = vi
      .fn()
      .mockResolvedValueOnce({ data: ['c', 'd'], nextPageToken: 'page3', totalSize: 5 })
      .mockResolvedValueOnce({ data: ['e'], nextPageToken: '', totalSize: 5 });

    const items: string[] = [];
    for await (const item of autoPaginate(firstPage, nextPageFn)) {
      items.push(item);
    }

    expect(items).toEqual(['a', 'b', 'c', 'd', 'e']);
    expect(nextPageFn).toHaveBeenCalledTimes(2);
    expect(nextPageFn).toHaveBeenCalledWith('page2');
    expect(nextPageFn).toHaveBeenCalledWith('page3');
  });

  it('yields only first page items when no nextPageToken', async () => {
    const firstPage: PaginatedResponse<number> = {
      data: [1, 2, 3],
      nextPageToken: '',
      totalSize: 3,
    };
    const nextPageFn = vi.fn();

    const items: number[] = [];
    for await (const item of autoPaginate(firstPage, nextPageFn)) {
      items.push(item);
    }

    expect(items).toEqual([1, 2, 3]);
    expect(nextPageFn).not.toHaveBeenCalled();
  });

  it('handles empty first page', async () => {
    const firstPage: PaginatedResponse<number> = {
      data: [],
      nextPageToken: '',
      totalSize: 0,
    };
    const nextPageFn = vi.fn();

    const items: number[] = [];
    for await (const item of autoPaginate(firstPage, nextPageFn)) {
      items.push(item);
    }

    expect(items).toEqual([]);
    expect(nextPageFn).not.toHaveBeenCalled();
  });
});

describe('collectAll (FetchPage overload)', () => {
  it('collects all items across pages', async () => {
    const fetchPage: FetchPage<string> = vi
      .fn()
      .mockResolvedValueOnce({ data: ['a', 'b'], nextPageToken: 'page2', totalSize: 4 })
      .mockResolvedValueOnce({ data: ['c', 'd'], nextPageToken: '', totalSize: 4 });

    const result = await collectAll(fetchPage, 2);

    expect(result.data).toEqual(['a', 'b', 'c', 'd']);
    expect(result.totalSize).toBe(4);
  });

  it('respects limit parameter', async () => {
    const fetchPage: FetchPage<string> = vi
      .fn()
      .mockResolvedValueOnce({ data: ['a', 'b'], nextPageToken: 'page2', totalSize: 10 })
      .mockResolvedValueOnce({ data: ['c'], nextPageToken: 'page3', totalSize: 10 });

    const result = await collectAll(fetchPage, 2, 3);

    expect(result.data).toEqual(['a', 'b', 'c']);
    expect(result.totalSize).toBe(10);
  });
});

describe('collectAll (firstPage + nextPageFn overload)', () => {
  it('collects all items starting from first page', async () => {
    const firstPage: PaginatedResponse<string> = {
      data: ['a', 'b'],
      nextPageToken: 'page2',
      totalSize: 4,
    };
    const nextPageFn: NextPageFn<string> = vi
      .fn()
      .mockResolvedValueOnce({ data: ['c', 'd'], nextPageToken: '', totalSize: 4 });

    const result = await collectAll(firstPage, nextPageFn);

    expect(result.data).toEqual(['a', 'b', 'c', 'd']);
    expect(result.totalSize).toBe(4);
    expect(nextPageFn).toHaveBeenCalledWith('page2');
  });

  it('respects limit parameter', async () => {
    const firstPage: PaginatedResponse<string> = {
      data: ['a', 'b'],
      nextPageToken: 'page2',
      totalSize: 10,
    };
    const nextPageFn: NextPageFn<string> = vi
      .fn()
      .mockResolvedValueOnce({ data: ['c', 'd', 'e'], nextPageToken: 'page3', totalSize: 10 });

    const result = await collectAll(firstPage, nextPageFn, 4);

    expect(result.data).toEqual(['a', 'b', 'c', 'd']);
  });

  it('returns only first page items when no nextPageToken', async () => {
    const firstPage: PaginatedResponse<string> = {
      data: ['a', 'b'],
      nextPageToken: '',
      totalSize: 2,
    };
    const nextPageFn = vi.fn();

    const result = await collectAll(firstPage, nextPageFn);

    expect(result.data).toEqual(['a', 'b']);
    expect(nextPageFn).not.toHaveBeenCalled();
  });
});
