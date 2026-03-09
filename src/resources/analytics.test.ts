import { describe, it, expect, vi } from 'vitest';
import { HttpClient } from '../http.js';
import { Analytics } from './analytics.js';

const orgBase = '/api/v1/organizations/org-1';

function createTrackedClient(responseBody: Record<string, unknown> = {}): {
  client: HttpClient;
  calls: Array<{ url: string; init: RequestInit }>;
} {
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

describe('Analytics', () => {
  describe('queryInsights', () => {
    it('calls correct endpoint with time window params', async () => {
      const { client, calls } = createTrackedClient({ runs: 100, exceptions: 5 });
      const analytics = new Analytics(client);

      const result = await analytics.queryInsights({
        organizationId: 'org-1',
        startTime: '2024-01-01',
        endTime: '2024-01-31',
        timeZone: 'America/New_York',
      });

      expect(calls[0].url).toContain(`${orgBase}/dashboards:queryInsights`);
      expect(calls[0].init.method).toBe('GET');
      const url = new URL(calls[0].url);
      expect(url.searchParams.get('time_window.start_time')).toBe('2024-01-01');
      expect(url.searchParams.get('time_window.end_time')).toBe('2024-01-31');
      expect(url.searchParams.get('time_window.time_zone')).toBe('America/New_York');
      expect(result).toEqual({ runs: 100, exceptions: 5 });
    });

    it('omits timeZone when not provided', async () => {
      const { client, calls } = createTrackedClient({});
      const analytics = new Analytics(client);

      await analytics.queryInsights({
        organizationId: 'org-1',
        startTime: '2024-01-01',
        endTime: '2024-01-31',
      });

      const url = new URL(calls[0].url);
      expect(url.searchParams.has('time_window.time_zone')).toBe(false);
    });
  });

  describe('queryAutomationEstimates', () => {
    it('calls correct endpoint', async () => {
      const { client, calls } = createTrackedClient({
        estimates: [{ automation_id: 'a1', estimated_time_saved_seconds: 3600 }],
      });
      const analytics = new Analytics(client);

      const result = await analytics.queryAutomationEstimates({ organizationId: 'org-1' });

      expect(calls[0].url).toContain(`${orgBase}/dashboards:queryAutomationEstimates`);
      expect(result.estimates).toHaveLength(1);
      expect(result.estimates![0]).toEqual({ automationId: 'a1', estimatedTimeSavedSeconds: 3600 });
    });
  });

  describe('queryMetrics', () => {
    it('calls correct endpoint with params', async () => {
      const { client, calls } = createTrackedClient({
        results: [{ metric_name: 'runs_total', value: 42 }],
        next_page_token: 'next',
      });
      const analytics = new Analytics(client);

      const result = await analytics.queryMetrics({
        organizationId: 'org-1',
        metricNames: ['runs_total', 'exceptions_total'],
        startTime: '2024-01-01',
        endTime: '2024-01-31',
      });

      expect(calls[0].url).toContain(`${orgBase}/metrics:query`);
      const url = new URL(calls[0].url);
      expect(url.searchParams.get('metric_names')).toBe('runs_total,exceptions_total');
      expect(url.searchParams.get('start_time')).toBe('2024-01-01');
      expect(result.results).toHaveLength(1);
      expect(result.results[0]).toEqual({ metricName: 'runs_total', value: 42 });
      expect(result.nextPageToken).toBe('next');
    });

    it('normalizes missing results to empty array', async () => {
      const { client } = createTrackedClient({});
      const analytics = new Analytics(client);

      const result = await analytics.queryMetrics({ organizationId: 'org-1' });

      expect(result.results).toEqual([]);
      expect(result.nextPageToken).toBeUndefined();
    });
  });

  describe('configureAutomationEstimates', () => {
    it('POSTs configuration to workspace endpoint', async () => {
      const { client, calls } = createTrackedClient({
        automation_estimates: [{ automation_id: 'a1' }],
      });
      const analytics = new Analytics(client);

      const result = await analytics.configureAutomationEstimates({
        organizationId: 'org-1',
        workspaceId: 'ws-1',
        body: { estimatedTimeSavedSeconds: 7200 },
      });

      expect(calls[0].url).toContain(
        '/api/v1/organizations/org-1/workspaces/ws-1/dashboards:configureAutomationEstimates',
      );
      expect(calls[0].init.method).toBe('POST');
      expect(result.automationEstimates).toHaveLength(1);
      expect(result.automationEstimates![0]).toEqual({ automationId: 'a1' });
    });
  });
});
