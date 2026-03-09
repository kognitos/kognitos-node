import { describe, it, expect, vi } from 'vitest';
import { HttpClient } from '../http.js';
import { Runs } from './runs.js';

function createTrackedClient(): {
  client: HttpClient;
  calls: Array<{ url: string; method: string; body?: string }>;
} {
  const calls: Array<{ url: string; method: string; body?: string }> = [];
  const fetchMock = vi.fn().mockImplementation((url: string, init: RequestInit) => {
    calls.push({ url, method: init.method ?? 'GET', body: init.body as string | undefined });
    return Promise.resolve({
      ok: true,
      status: 200,
      headers: new Headers(),
      json: () => Promise.resolve({ runs: [], next_page_token: '', total_size: 0 }),
      text: () => Promise.resolve(JSON.stringify({ runs: [], next_page_token: '', total_size: 0 })),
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

describe('Runs', () => {
  describe('list', () => {
    it('calls correct endpoint with all path params', async () => {
      const { client, calls } = createTrackedClient();
      const runs = new Runs(client);

      await runs.list({
        organizationId: 'org-1',
        workspaceId: 'ws-1',
        automationId: 'auto-1',
      });

      expect(calls[0].url).toContain('/api/v1/organizations/org-1/workspaces/ws-1/automations/auto-1/runs');
      expect(calls[0].method).toBe('GET');
    });
  });

  describe('get', () => {
    it('calls correct endpoint with run ID', async () => {
      const { client, calls } = createTrackedClient();
      const runs = new Runs(client);

      await runs.get({
        organizationId: 'org-1',
        workspaceId: 'ws-1',
        automationId: 'auto-1',
        runId: 'run-1',
      });

      expect(calls[0].url).toContain('/automations/auto-1/runs/run-1');
    });
  });

  describe('pause', () => {
    it('POSTs pause reason to correct endpoint', async () => {
      const { client, calls } = createTrackedClient();
      const runs = new Runs(client);

      await runs.pause({
        organizationId: 'org-1',
        workspaceId: 'ws-1',
        automationId: 'auto-1',
        runId: 'run-1',
        reason: 'Debugging',
      });

      expect(calls[0].method).toBe('POST');
      expect(calls[0].url).toContain('/runs/run-1:pause');
      const body = JSON.parse(calls[0].body!);
      expect(body.reason).toBe('Debugging');
    });
  });

  describe('continue', () => {
    it('POSTs to continue endpoint', async () => {
      const { client, calls } = createTrackedClient();
      const runs = new Runs(client);

      await runs.continue({
        organizationId: 'org-1',
        workspaceId: 'ws-1',
        automationId: 'auto-1',
        runId: 'run-1',
      });

      expect(calls[0].method).toBe('POST');
      expect(calls[0].url).toContain('/runs/run-1:continue');
    });
  });

  describe('listEvents', () => {
    it('calls events endpoint with pagination', async () => {
      const { client, calls } = createTrackedClient();
      const runs = new Runs(client);

      await runs.listEvents({
        organizationId: 'org-1',
        workspaceId: 'ws-1',
        automationId: 'auto-1',
        runId: 'run-1',
        pageSize: 50,
      });

      expect(calls[0].url).toContain('/runs/run-1/events');
      expect(calls[0].url).toContain('page_size=50');
    });
  });

  describe('getAggregates', () => {
    it('calls workspace-level aggregates endpoint', async () => {
      const { client, calls } = createTrackedClient();
      const runs = new Runs(client);

      await runs.getAggregates({
        organizationId: 'org-1',
        workspaceId: 'ws-1',
      });

      expect(calls[0].url).toContain('/workspaces/ws-1:automationRunAggregates');
    });
  });

  describe('getDailyAggregates', () => {
    it('passes date params as flattened query', async () => {
      const { client, calls } = createTrackedClient();
      const runs = new Runs(client);

      await runs.getDailyAggregates({
        organizationId: 'org-1',
        workspaceId: 'ws-1',
        startDate: { year: 2024, month: 1, day: 1 },
        endDate: { year: 2024, month: 12, day: 31 },
        timeZone: 'America/New_York',
      });

      const url = calls[0].url;
      expect(url).toContain(':dailyRunAggregates');
      // Query params are snake_cased by HttpClient
      expect(url).toContain('start_date.year=2024');
      expect(url).toContain('start_date.month=1');
      expect(url).toContain('end_date.day=31');
      expect(url).toContain('time_zone=America');
    });
  });
});
