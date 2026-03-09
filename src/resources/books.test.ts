import { describe, it, expect, vi } from 'vitest';
import { HttpClient } from '../http.js';
import { Books } from './books.js';

function createTrackedClient(
  responseBody: Record<string, unknown> = { books: [], next_page_token: '', total_size: 0 },
): { client: HttpClient; calls: Array<{ url: string; init: RequestInit }> } {
  const calls: Array<{ url: string; init: RequestInit }> = [];
  const fetchMock = vi.fn().mockImplementation((url: string, init: RequestInit) => {
    calls.push({ url, init });
    return Promise.resolve({
      ok: true,
      status: 200,
      headers: new Headers(),
      json: () => Promise.resolve(responseBody),
      text: () => Promise.resolve(JSON.stringify(responseBody)),
    });
  });

  return {
    client: new HttpClient({
      token: 'pat_test',
      region: 'us',
      fetch: fetchMock as unknown as typeof fetch,
    }),
    calls,
  };
}

describe('Books', () => {
  describe('list', () => {
    it('calls /api/v1/books', async () => {
      const { client, calls } = createTrackedClient();
      const books = new Books(client);

      await books.list();

      expect(calls[0].url).toContain('/api/v1/books');
      expect(calls[0].init.method).toBe('GET');
    });

    it('passes pagination', async () => {
      const { client, calls } = createTrackedClient();
      const books = new Books(client);

      await books.list({ pageSize: 10 });

      expect(calls[0].url).toContain('page_size=10');
    });
  });

  describe('listLatest', () => {
    it('calls /api/v1/books:latest and normalizes empty response', async () => {
      const { client, calls } = createTrackedClient({});
      const books = new Books(client);

      const result = await books.listLatest();

      expect(calls[0].url).toContain('/api/v1/books:latest');
      expect(result).toEqual({ books: [] });
    });

    it('returns books when present', async () => {
      const { client } = createTrackedClient({ books: [{ name: 'book-1' }] });
      const books = new Books(client);

      const result = await books.listLatest();

      expect(result.books).toEqual([{ name: 'book-1' }]);
    });
  });

  describe('getVersions', () => {
    it('calls correct endpoint and normalizes empty response', async () => {
      const { client, calls } = createTrackedClient({});
      const books = new Books(client);

      const result = await books.getVersions({ name: 'my-book' });

      expect(calls[0].url).toContain('/api/v1/books/my-book/versions');
      expect(result).toEqual({ versions: [] });
    });

    it('encodes book name in URL', async () => {
      const { client, calls } = createTrackedClient({ versions: ['1.0'] });
      const books = new Books(client);

      await books.getVersions({ name: 'book with spaces' });

      expect(calls[0].url).toContain('/api/v1/books/book%20with%20spaces/versions');
    });
  });

  describe('get', () => {
    it('calls correct endpoint', async () => {
      const { client, calls } = createTrackedClient({ name: 'b', version: '1.0' });
      const books = new Books(client);

      await books.get({ name: 'mybook', version: '2.0' });

      expect(calls[0].url).toContain('/api/v1/books/mybook/2.0');
    });
  });

  describe('getConcepts', () => {
    it('returns concepts array', async () => {
      const { client, calls } = createTrackedClient({ concepts: [{ name: 'c1' }] });
      const books = new Books(client);

      const result = await books.getConcepts({ name: 'b', version: '1' });

      expect(calls[0].url).toContain('/api/v1/books/b/1/concepts');
      expect(result.concepts).toEqual([{ name: 'c1' }]);
    });

    it('normalizes missing concepts to empty array', async () => {
      const { client } = createTrackedClient({});
      const books = new Books(client);

      const result = await books.getConcepts({ name: 'b', version: '1' });

      expect(result).toEqual({ concepts: [] });
    });
  });

  describe('getProcedures', () => {
    it('returns procedures array', async () => {
      const { client, calls } = createTrackedClient({ procedures: [{ name: 'p1' }] });
      const books = new Books(client);

      const result = await books.getProcedures({ name: 'b', version: '1' });

      expect(calls[0].url).toContain('/api/v1/books/b/1/procedures');
      expect(result.procedures).toEqual([{ name: 'p1' }]);
    });
  });

  describe('search', () => {
    it('POSTs search query and returns results', async () => {
      const { client, calls } = createTrackedClient({ results: [{ book: { name: 'b1' }, score: 0.9 }] });
      const books = new Books(client);

      const result = await books.search({ query: 'salesforce' });

      expect(calls[0].url).toContain('/api/v1/books:search');
      expect(calls[0].init.method).toBe('POST');
      expect(result.results).toHaveLength(1);
      expect(result.results[0].score).toBe(0.9);
    });

    it('normalizes missing results to empty array', async () => {
      const { client } = createTrackedClient({});
      const books = new Books(client);

      const result = await books.search({ query: 'nothing' });

      expect(result).toEqual({ results: [] });
    });
  });

  describe('workspace-scoped operations', () => {
    const wsParams = { organizationId: 'org-1', workspaceId: 'ws-1' };
    const wsBookParams = { ...wsParams, bookName: 'mybook', bookVersion: '1.0' };
    const wsBase = '/api/v1/organizations/org-1/workspaces/ws-1';

    it('listWorkspaceBooks calls correct endpoint', async () => {
      const { client, calls } = createTrackedClient();
      const books = new Books(client);

      await books.listWorkspaceBooks(wsParams);

      expect(calls[0].url).toContain(`${wsBase}/books`);
    });

    it('listWorkspaceBookConnections calls correct endpoint', async () => {
      const { client, calls } = createTrackedClient({ book_connections: [], next_page_token: '' });
      const books = new Books(client);

      await books.listWorkspaceBookConnections(wsBookParams);

      expect(calls[0].url).toContain(`${wsBase}/books/mybook/1.0/connections`);
    });

    it('createWorkspaceBookConnection POSTs body', async () => {
      const { client, calls } = createTrackedClient({ name: 'conn-1' });
      const books = new Books(client);

      await books.createWorkspaceBookConnection({ ...wsBookParams, body: { key: 'value' } });

      expect(calls[0].url).toContain(`${wsBase}/books/mybook/1.0/connections`);
      expect(calls[0].init.method).toBe('POST');
      const body = JSON.parse(calls[0].init.body as string);
      expect(body.key).toBe('value');
    });

    it('updateWorkspaceBookConnection PUTs to correct path', async () => {
      const { client, calls } = createTrackedClient({ name: 'conn-1' });
      const books = new Books(client);

      await books.updateWorkspaceBookConnection({ ...wsBookParams, connectionId: 'conn-1', body: { x: 1 } });

      expect(calls[0].url).toContain(`${wsBase}/books/mybook/1.0/connections/conn-1`);
      expect(calls[0].init.method).toBe('PUT');
    });

    it('upgradeWorkspaceBookConnection PUTs to upgrade path', async () => {
      const { client, calls } = createTrackedClient({ name: 'conn-1' });
      const books = new Books(client);

      await books.upgradeWorkspaceBookConnection({ ...wsBookParams, connectionId: 'conn-1' });

      expect(calls[0].url).toContain(`${wsBase}/books/mybook/1.0/connections/conn-1/upgrade`);
      expect(calls[0].init.method).toBe('PUT');
    });

    it('createWorkspaceBookConnectionTrigger POSTs trigger', async () => {
      const { client, calls } = createTrackedClient({ trigger_instance: { id: 'trig-1' } });
      const books = new Books(client);

      const result = await books.createWorkspaceBookConnectionTrigger({
        ...wsBookParams,
        connectionId: 'conn-1',
        trigger: { id: 'draft' } as never,
      });

      expect(calls[0].url).toContain(`${wsBase}/books/mybook/1.0/connections/conn-1/triggers`);
      expect(calls[0].init.method).toBe('POST');
      expect(result.triggerInstance).toEqual({ id: 'trig-1' });
    });

    it('getWorkspaceBookConcepts returns concepts', async () => {
      const { client, calls } = createTrackedClient({ concepts: [{ name: 'c1' }] });
      const books = new Books(client);

      const result = await books.getWorkspaceBookConcepts(wsBookParams);

      expect(calls[0].url).toContain(`${wsBase}/books/mybook/1.0/concepts`);
      expect(result.concepts).toEqual([{ name: 'c1' }]);
    });

    it('getWorkspaceBookProcedures returns procedures', async () => {
      const { client, calls } = createTrackedClient({ procedures: [{ name: 'p1' }] });
      const books = new Books(client);

      const result = await books.getWorkspaceBookProcedures(wsBookParams);

      expect(calls[0].url).toContain(`${wsBase}/books/mybook/1.0/procedures`);
      expect(result.procedures).toEqual([{ name: 'p1' }]);
    });

    it('searchWorkspaceBooks POSTs search query', async () => {
      const { client, calls } = createTrackedClient({ results: [] });
      const books = new Books(client);

      await books.searchWorkspaceBooks({ ...wsParams, query: 'test' });

      expect(calls[0].url).toContain(`${wsBase}/books:search`);
      expect(calls[0].init.method).toBe('POST');
    });

    it('searchWorkspaceConcepts POSTs to concepts:search', async () => {
      const { client, calls } = createTrackedClient({ results: [] });
      const books = new Books(client);

      await books.searchWorkspaceConcepts({ ...wsParams, query: 'invoice' });

      expect(calls[0].url).toContain(`${wsBase}/concepts:search`);
    });

    it('searchWorkspaceProcedures POSTs to procedures:search', async () => {
      const { client, calls } = createTrackedClient({ results: [] });
      const books = new Books(client);

      await books.searchWorkspaceProcedures({ ...wsParams, query: 'upload' });

      expect(calls[0].url).toContain(`${wsBase}/procedures:search`);
    });
  });
});
