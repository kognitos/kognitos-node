import { describe, it, expect, vi } from 'vitest';
import { HttpClient } from '../http.js';
import { Organizations } from './organizations.js';

function createMockClient(responses: Record<string, unknown>[]): HttpClient {
  const fetchMock = vi.fn();
  for (const body of responses) {
    fetchMock.mockResolvedValueOnce({
      ok: true,
      status: 200,
      headers: new Headers(),
      json: () => Promise.resolve(body),
      text: () => Promise.resolve(JSON.stringify(body)),
    });
  }

  const client = new HttpClient({
    token: 'pat_test',
    region: 'us',
    fetch: fetchMock as unknown as typeof fetch,
  });

  return client;
}

function createTrackedClient(): { client: HttpClient; calls: Array<{ url: string; init: RequestInit }> } {
  const calls: Array<{ url: string; init: RequestInit }> = [];
  const fetchMock = vi.fn().mockImplementation((url: string, init: RequestInit) => {
    calls.push({ url, init });
    return Promise.resolve({
      ok: true,
      status: 200,
      headers: new Headers(),
      json: () => Promise.resolve({ user_organizations: [], next_page_token: '', total_size: 0 }),
      text: () =>
        Promise.resolve(JSON.stringify({ user_organizations: [], next_page_token: '', total_size: 0 })),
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

describe('Organizations', () => {
  describe('list', () => {
    it('calls correct endpoint and returns organizations', async () => {
      const { client, calls } = createTrackedClient();
      const orgs = new Organizations(client);

      const result = await orgs.list();

      expect(calls).toHaveLength(1);
      expect(calls[0].url).toContain('/api/v1/me/organizations');
      expect(calls[0].init.method).toBe('GET');
      expect(result.data).toEqual([]);
    });

    it('passes pagination params as query', async () => {
      const { client, calls } = createTrackedClient();
      const orgs = new Organizations(client);

      await orgs.list({ pageSize: 10, pageToken: 'abc' });

      const url = new URL(calls[0].url);
      expect(url.searchParams.get('page_size')).toBe('10');
      expect(url.searchParams.get('page_token')).toBe('abc');
    });

    it('deserializes organization data with camelCase keys', async () => {
      const client = createMockClient([
        {
          user_organizations: [
            { name: 'organizations/org-1', title: 'My Org', create_time: '2024-01-01T00:00:00Z' },
          ],
          next_page_token: 'next',
          total_size: 1,
        },
      ]);
      const orgs = new Organizations(client);

      const result = await orgs.list();

      expect(result.data).toHaveLength(1);
      expect(result.data[0]).toEqual({
        name: 'organizations/org-1',
        title: 'My Org',
        createTime: '2024-01-01T00:00:00Z',
      });
      expect(result.nextPageToken).toBe('next');
      expect(result.totalSize).toBe(1);
    });
  });

  describe('get', () => {
    it('calls correct endpoint with org ID', async () => {
      const { client, calls } = createTrackedClient();
      const orgs = new Organizations(client);

      await orgs.get({ organizationId: 'org-123' });

      expect(calls).toHaveLength(1);
      expect(calls[0].url).toContain('/api/v1/organizations/org-123');
    });
  });

  describe('getPreferences', () => {
    it('calls correct endpoint', async () => {
      const { client, calls } = createTrackedClient();
      const orgs = new Organizations(client);

      await orgs.getPreferences({ organizationId: 'org-123' });

      expect(calls[0].url).toContain('/api/v1/organizations/org-123/preferences');
    });
  });

  describe('listUsers', () => {
    it('calls correct endpoint with pagination', async () => {
      const { client, calls } = createTrackedClient();
      const orgs = new Organizations(client);

      await orgs.listUsers({ organizationId: 'org-123', pageSize: 25 });

      expect(calls[0].url).toContain('/api/v1/organizations/org-123/users');
      expect(calls[0].url).toContain('page_size=25');
    });
  });

  describe('getUser', () => {
    it('calls correct endpoint', async () => {
      const { client, calls } = createTrackedClient();
      const orgs = new Organizations(client);

      await orgs.getUser({ organizationId: 'org-123', userId: 'user-456' });

      expect(calls[0].url).toContain('/api/v1/organizations/org-123/users/user-456');
    });
  });

  describe('listWorkspaces', () => {
    it('calls me/organizations endpoint for user workspaces', async () => {
      const { client, calls } = createTrackedClient();
      const orgs = new Organizations(client);

      await orgs.listWorkspaces({ organizationId: 'org-123' });

      expect(calls[0].url).toContain('/api/v1/organizations/org-123/workspaces');
    });
  });
});
