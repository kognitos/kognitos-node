import { describe, it, expect, vi } from 'vitest';
import { HttpClient } from '../http.js';
import { Connections, type ConnScope } from './connections.js';

const scope: ConnScope = {
  organizationId: 'org-1',
  workspaceId: 'ws-1',
  connectionId: 'conn-1',
};

const connBase = '/api/v1/organizations/org-1/workspaces/ws-1/connections/conn-1';

function createTrackedClient(
  responseBody: Record<string, unknown> = { connections: [], next_page_token: '', total_size: 0 },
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

describe('Connections', () => {
  describe('list', () => {
    it('calls correct endpoint', async () => {
      const { client, calls } = createTrackedClient();
      const conn = new Connections(client);

      await conn.list({ organizationId: 'org-1', workspaceId: 'ws-1' });

      expect(calls[0].url).toContain('/api/v1/organizations/org-1/workspaces/ws-1/connections');
      expect(calls[0].init.method).toBe('GET');
    });

    it('passes pagination params', async () => {
      const { client, calls } = createTrackedClient();
      const conn = new Connections(client);

      await conn.list({ organizationId: 'org-1', workspaceId: 'ws-1', pageSize: 25 });

      expect(calls[0].url).toContain('page_size=25');
    });
  });

  describe('get', () => {
    it('calls correct endpoint with connection ID', async () => {
      const { client, calls } = createTrackedClient({ name: 'conn-1' });
      const conn = new Connections(client);

      await conn.get(scope);

      expect(calls[0].url).toContain(connBase);
    });

    it('encodes connection ID in URL', async () => {
      const { client, calls } = createTrackedClient({ name: 'c' });
      const conn = new Connections(client);

      await conn.get({ ...scope, connectionId: 'conn/special' });

      expect(calls[0].url).toContain('connections/conn%2Fspecial');
    });
  });

  describe('authorize', () => {
    it('PUTs to authorize endpoint', async () => {
      const { client, calls } = createTrackedClient({ name: 'conn-1' });
      const conn = new Connections(client);

      await conn.authorize({ ...scope, body: { token: 'abc' } });

      expect(calls[0].url).toContain(`${connBase}/authorize`);
      expect(calls[0].init.method).toBe('PUT');
      const body = JSON.parse(calls[0].init.body as string);
      expect(body.token).toBe('abc');
    });
  });

  describe('discover', () => {
    it('POSTs to discover endpoint and normalizes response', async () => {
      const { client, calls } = createTrackedClient({ discoverables: [{ name: 'd1' }] });
      const conn = new Connections(client);

      const result = await conn.discover(scope);

      expect(calls[0].url).toContain(`${connBase}/discover`);
      expect(calls[0].init.method).toBe('POST');
      expect(result.discoverables).toEqual([{ name: 'd1' }]);
    });

    it('normalizes missing discoverables to empty array', async () => {
      const { client } = createTrackedClient({});
      const conn = new Connections(client);

      const result = await conn.discover(scope);

      expect(result).toEqual({ discoverables: [] });
    });
  });

  describe('listDiscoverables', () => {
    it('calls correct endpoint', async () => {
      const { client, calls } = createTrackedClient({ discoverables: [], next_page_token: '' });
      const conn = new Connections(client);

      await conn.listDiscoverables(scope);

      expect(calls[0].url).toContain(`${connBase}/discoverables`);
    });
  });

  describe('listProcedures', () => {
    it('calls correct endpoint', async () => {
      const { client, calls } = createTrackedClient({ procedures: [], next_page_token: '' });
      const conn = new Connections(client);

      await conn.listProcedures(scope);

      expect(calls[0].url).toContain(`${connBase}/procedures`);
    });
  });

  describe('searchProcedures', () => {
    it('POSTs search query', async () => {
      const { client, calls } = createTrackedClient({ results: [{ name: 'p1' }] });
      const conn = new Connections(client);

      const result = await conn.searchProcedures({ ...scope, query: 'upload' });

      expect(calls[0].url).toContain(`${connBase}/procedures:search`);
      expect(calls[0].init.method).toBe('POST');
      expect(result.results).toEqual([{ name: 'p1' }]);
    });

    it('normalizes missing results', async () => {
      const { client } = createTrackedClient({});
      const conn = new Connections(client);

      const result = await conn.searchProcedures({ ...scope, query: 'x' });

      expect(result).toEqual({ results: [] });
    });
  });

  describe('deleteTriggerInstance', () => {
    it('DELETEs trigger instance', async () => {
      const calls: Array<{ url: string; init: RequestInit }> = [];
      const fetchMock = vi.fn().mockImplementation((url: string, init: RequestInit) => {
        calls.push({ url, init });
        return Promise.resolve({
          ok: true,
          status: 204,
          headers: new Headers(),
          json: () => Promise.resolve(null),
          text: () => Promise.resolve(''),
        });
      });

      const client = new HttpClient({
        token: 'pat_test',
        region: 'us',
        fetch: fetchMock as unknown as typeof fetch,
      });

      const conn = new Connections(client);
      await conn.deleteTriggerInstance({ ...scope, triggerInstanceId: 'trig-1' });

      expect(calls[0].url).toContain(`${connBase}/triggers/trig-1`);
      expect(calls[0].init.method).toBe('DELETE');
    });
  });

  describe('getUserInfo', () => {
    it('calls correct endpoint', async () => {
      const { client, calls } = createTrackedClient({ email: 'test@example.com', name: 'Test' });
      const conn = new Connections(client);

      const result = await conn.getUserInfo(scope);

      expect(calls[0].url).toContain(`${connBase}/user-info`);
      expect(result).toEqual({ email: 'test@example.com', name: 'Test' });
    });
  });
});
