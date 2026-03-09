import { describe, it, expect, vi } from 'vitest';
import { HttpClient } from '../http.js';
import { Exceptions, type ExScope } from './exceptions.js';

const scope: ExScope = { organizationId: 'org-1', workspaceId: 'ws-1' };
const wsBase = '/api/v1/organizations/org-1/workspaces/ws-1';

function createTrackedClient(
  responseBody: Record<string, unknown> = { exceptions: [], next_page_token: '', total_size: 0 },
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

describe('Exceptions', () => {
  describe('list', () => {
    it('calls correct endpoint', async () => {
      const { client, calls } = createTrackedClient();
      const ex = new Exceptions(client);

      await ex.list(scope);

      expect(calls[0].url).toContain(`${wsBase}/exceptions`);
      expect(calls[0].init.method).toBe('GET');
    });

    it('passes pagination params', async () => {
      const { client, calls } = createTrackedClient();
      const ex = new Exceptions(client);

      await ex.list({ ...scope, pageSize: 10, pageToken: 'tok' });

      expect(calls[0].url).toContain('page_size=10');
      expect(calls[0].url).toContain('page_token=tok');
    });
  });

  describe('get', () => {
    it('calls correct endpoint with exception ID', async () => {
      const { client, calls } = createTrackedClient({ id: 'ex-1', message: 'err' });
      const ex = new Exceptions(client);

      await ex.get({ ...scope, exceptionId: 'ex-1' });

      expect(calls[0].url).toContain(`${wsBase}/exceptions/ex-1`);
    });

    it('encodes exception ID', async () => {
      const { client, calls } = createTrackedClient({ id: 'ex/1' });
      const ex = new Exceptions(client);

      await ex.get({ ...scope, exceptionId: 'ex/1' });

      expect(calls[0].url).toContain(`${wsBase}/exceptions/ex%2F1`);
    });
  });

  describe('listGroups', () => {
    it('calls exceptionGroups endpoint', async () => {
      const { client, calls } = createTrackedClient({ groups: [], next_page_token: '' });
      const ex = new Exceptions(client);

      await ex.listGroups(scope);

      expect(calls[0].url).toContain(`${wsBase}/exceptionGroups`);
    });
  });

  describe('countByAutomation', () => {
    it('calls correct endpoint', async () => {
      const { client, calls } = createTrackedClient({ automation_counts: [], next_page_token: '' });
      const ex = new Exceptions(client);

      await ex.countByAutomation(scope);

      expect(calls[0].url).toContain(`${wsBase}/exceptions:countByAutomation`);
    });
  });

  describe('countByGroup', () => {
    it('calls correct endpoint', async () => {
      const { client, calls } = createTrackedClient({ group_counts: [], next_page_token: '' });
      const ex = new Exceptions(client);

      await ex.countByGroup(scope);

      expect(calls[0].url).toContain(`${wsBase}/exceptions:countByGroup`);
    });
  });

  describe('listGuideEntries', () => {
    it('calls correct endpoint under automation path', async () => {
      const { client, calls } = createTrackedClient({ guide_entries: [], next_page_token: '' });
      const ex = new Exceptions(client);

      await ex.listGuideEntries({ ...scope, automationId: 'auto-1' });

      expect(calls[0].url).toContain(
        '/api/v1/organizations/org-1/workspaces/ws-1/automations/auto-1/guideEntries',
      );
    });
  });

  describe('getGuideEntry', () => {
    it('calls correct endpoint with guide entry ID', async () => {
      const { client, calls } = createTrackedClient({ id: 'ge-1' });
      const ex = new Exceptions(client);

      await ex.getGuideEntry({ ...scope, automationId: 'auto-1', guideEntryId: 'ge-1' });

      expect(calls[0].url).toContain(
        '/api/v1/organizations/org-1/workspaces/ws-1/automations/auto-1/guideEntries/ge-1',
      );
    });
  });

  describe('getExecutionOutputs', () => {
    it('calls correct endpoint with execution ID', async () => {
      const { client, calls } = createTrackedClient({ outputs: [{ name: 'o1' }] });
      const ex = new Exceptions(client);

      await ex.getExecutionOutputs({ ...scope, executionId: 'exec-1' });

      expect(calls[0].url).toContain(`${wsBase}/executions/exec-1/outputs`);
    });
  });
});
