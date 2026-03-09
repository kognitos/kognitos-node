import { describe, it, expect, vi } from 'vitest';
import { HttpClient } from '../http.js';
import { Triggers } from './triggers.js';

const wsBase = '/api/v1/organizations/org-1/workspaces/ws-1';

function createTrackedClient(
  responseBody: Record<string, unknown> = { trigger_instances: [], next_page_token: '', total_size: 0 },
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

describe('Triggers', () => {
  describe('list', () => {
    it('calls correct endpoint', async () => {
      const { client, calls } = createTrackedClient();
      const triggers = new Triggers(client);

      await triggers.list({ organizationId: 'org-1', workspaceId: 'ws-1' });

      expect(calls[0].url).toContain(`${wsBase}/triggers`);
      expect(calls[0].init.method).toBe('GET');
    });

    it('passes pagination params', async () => {
      const { client, calls } = createTrackedClient();
      const triggers = new Triggers(client);

      await triggers.list({ organizationId: 'org-1', workspaceId: 'ws-1', pageSize: 20 });

      expect(calls[0].url).toContain('page_size=20');
    });
  });

  describe('addAutomations', () => {
    it('POSTs automation IDs to trigger', async () => {
      const { client, calls } = createTrackedClient({
        trigger_instance: { id: 'trig-1', automation_ids: ['a1', 'a2'] },
      });
      const triggers = new Triggers(client);

      const result = await triggers.addAutomations({
        organizationId: 'org-1',
        workspaceId: 'ws-1',
        triggerInstanceId: 'trig-1',
        automationIds: ['a1', 'a2'],
      });

      expect(calls[0].url).toContain(`${wsBase}/triggers/trig-1/automations`);
      expect(calls[0].init.method).toBe('POST');
      const body = JSON.parse(calls[0].init.body as string);
      expect(body.automation_ids).toEqual(['a1', 'a2']);
      expect(result.triggerInstance).toEqual({ id: 'trig-1', automationIds: ['a1', 'a2'] });
    });

    it('encodes trigger instance ID in URL', async () => {
      const { client, calls } = createTrackedClient({ trigger_instance: { id: 't/1' } });
      const triggers = new Triggers(client);

      await triggers.addAutomations({
        organizationId: 'org-1',
        workspaceId: 'ws-1',
        triggerInstanceId: 'trig/special',
        automationIds: ['a1'],
      });

      expect(calls[0].url).toContain('triggers/trig%2Fspecial/automations');
    });
  });
});
