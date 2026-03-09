import { describe, it, expect, vi } from 'vitest';
import { HttpClient } from '../http.js';
import { Workspaces } from './workspaces.js';

function createTrackedClient(): { client: HttpClient; calls: Array<{ url: string; init: RequestInit }> } {
  const calls: Array<{ url: string; init: RequestInit }> = [];
  const fetchMock = vi.fn().mockImplementation((url: string, init: RequestInit) => {
    calls.push({ url, init });
    return Promise.resolve({
      ok: true,
      status: 200,
      headers: new Headers(),
      json: () => Promise.resolve({ workspaces: [], next_page_token: '', total_size: 0 }),
      text: () => Promise.resolve(JSON.stringify({ workspaces: [], next_page_token: '', total_size: 0 })),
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

function createMockClient(body: Record<string, unknown>): HttpClient {
  const fetchMock = vi.fn().mockResolvedValue({
    ok: true,
    status: 200,
    headers: new Headers(),
    json: () => Promise.resolve(body),
    text: () => Promise.resolve(JSON.stringify(body)),
  });
  return new HttpClient({
    token: 'pat_test',
    region: 'us',
    fetch: fetchMock as unknown as typeof fetch,
  });
}

describe('Workspaces', () => {
  describe('list', () => {
    it('calls correct endpoint with org ID', async () => {
      const { client, calls } = createTrackedClient();
      const ws = new Workspaces(client);

      await ws.list({ organizationId: 'org-1' });

      expect(calls).toHaveLength(1);
      expect(calls[0].url).toContain('/api/v1/organizations/org-1/workspaces');
      expect(calls[0].init.method).toBe('GET');
    });

    it('passes pagination params', async () => {
      const { client, calls } = createTrackedClient();
      const ws = new Workspaces(client);

      await ws.list({ organizationId: 'org-1', pageSize: 5, pageToken: 'tok' });

      const url = new URL(calls[0].url);
      expect(url.searchParams.get('page_size')).toBe('5');
      expect(url.searchParams.get('page_token')).toBe('tok');
    });

    it('returns deserialized workspace data', async () => {
      const client = createMockClient({
        workspaces: [{ name: 'ws-1', display_name: 'Dev', create_time: '2024-01-01' }],
        next_page_token: 'n',
        total_size: 1,
      });
      const ws = new Workspaces(client);

      const result = await ws.list({ organizationId: 'org-1' });

      expect(result.data).toHaveLength(1);
      expect(result.data[0]).toEqual({ name: 'ws-1', displayName: 'Dev', createTime: '2024-01-01' });
      expect(result.nextPageToken).toBe('n');
    });
  });

  describe('get', () => {
    it('calls correct endpoint', async () => {
      const { client, calls } = createTrackedClient();
      const ws = new Workspaces(client);

      await ws.get({ organizationId: 'org-1', workspaceId: 'ws-1' });

      expect(calls[0].url).toContain('/api/v1/organizations/org-1/workspaces/ws-1');
    });
  });

  describe('getPreferences', () => {
    it('calls correct endpoint', async () => {
      const { client, calls } = createTrackedClient();
      const ws = new Workspaces(client);

      await ws.getPreferences({ organizationId: 'org-1', workspaceId: 'ws-1' });

      expect(calls[0].url).toContain('/api/v1/organizations/org-1/workspaces/ws-1/preferences');
    });
  });

  describe('listUsers', () => {
    it('calls correct endpoint with pagination', async () => {
      const { client, calls } = createTrackedClient();
      const ws = new Workspaces(client);

      await ws.listUsers({ organizationId: 'org-1', workspaceId: 'ws-1', pageSize: 10 });

      expect(calls[0].url).toContain('/api/v1/organizations/org-1/workspaces/ws-1/users');
      expect(calls[0].url).toContain('page_size=10');
    });
  });

  describe('listRoles', () => {
    it('calls correct endpoint', async () => {
      const { client, calls } = createTrackedClient();
      const ws = new Workspaces(client);

      await ws.listRoles({ organizationId: 'org-1', workspaceId: 'ws-1' });

      expect(calls[0].url).toContain('/api/v1/organizations/org-1/workspaces/ws-1/roles');
    });
  });

  describe('listInvitations', () => {
    it('calls correct endpoint', async () => {
      const { client, calls } = createTrackedClient();
      const ws = new Workspaces(client);

      await ws.listInvitations({ organizationId: 'org-1', workspaceId: 'ws-1' });

      expect(calls[0].url).toContain('/api/v1/organizations/org-1/workspaces/ws-1/invites');
    });
  });
});
