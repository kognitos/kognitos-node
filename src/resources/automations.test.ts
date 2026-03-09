import { describe, it, expect, vi } from 'vitest';
import { HttpClient } from '../http.js';
import { Automations } from './automations.js';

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
      json: () => Promise.resolve({ automations: [], next_page_token: '', total_size: 0 }),
      text: () => Promise.resolve(JSON.stringify({ automations: [], next_page_token: '', total_size: 0 })),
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

describe('Automations', () => {
  describe('list', () => {
    it('calls correct endpoint with org and workspace IDs', async () => {
      const { client, calls } = createTrackedClient();
      const automations = new Automations(client);

      await automations.list({ organizationId: 'org-1', workspaceId: 'ws-1' });

      expect(calls).toHaveLength(1);
      expect(calls[0].url).toContain('/api/v1/organizations/org-1/workspaces/ws-1/automations');
      expect(calls[0].method).toBe('GET');
    });

    it('passes pagination and filter params', async () => {
      const { client, calls } = createTrackedClient();
      const automations = new Automations(client);

      await automations.list({
        organizationId: 'org-1',
        workspaceId: 'ws-1',
        pageSize: 10,
        filter: 'state=ACTIVE',
      });

      const url = new URL(calls[0].url);
      expect(url.searchParams.get('page_size')).toBe('10');
      expect(url.searchParams.get('filter')).toBe('state=ACTIVE');
    });
  });

  describe('get', () => {
    it('calls correct endpoint', async () => {
      const { client, calls } = createTrackedClient();
      const automations = new Automations(client);

      await automations.get({
        organizationId: 'org-1',
        workspaceId: 'ws-1',
        automationId: 'auto-1',
      });

      expect(calls[0].url).toContain('/api/v1/organizations/org-1/workspaces/ws-1/automations/auto-1');
    });
  });

  describe('query', () => {
    it('calls query endpoint with stage param', async () => {
      const { client, calls } = createTrackedClient();
      const automations = new Automations(client);

      await automations.query({
        organizationId: 'org-1',
        workspaceId: 'ws-1',
        automationId: 'auto-1',
        stage: 'AUTOMATION_STAGE_PUBLISHED',
      });

      expect(calls[0].url).toContain('/automations/auto-1:query');
      expect(calls[0].url).toContain('stage=AUTOMATION_STAGE_PUBLISHED');
    });
  });

  describe('invoke', () => {
    it('POSTs to invoke endpoint with stage and inputs', async () => {
      const { client, calls } = createTrackedClient();
      const automations = new Automations(client);

      await automations.invoke({
        organizationId: 'org-1',
        workspaceId: 'ws-1',
        automationId: 'auto-1',
        stage: 'AUTOMATION_STAGE_DRAFT',
        inputs: { text: 'hello' } as Record<string, unknown> as Record<string, never>,
      });

      expect(calls[0].method).toBe('POST');
      expect(calls[0].url).toContain('/automations/auto-1:invoke');

      const body = JSON.parse(calls[0].body!);
      expect(body.stage).toBe('AUTOMATION_STAGE_DRAFT');
      expect(body.inputs).toEqual({ text: 'hello' });
    });
  });

  describe('listRevisions', () => {
    it('calls revisions endpoint', async () => {
      const { client, calls } = createTrackedClient();
      const automations = new Automations(client);

      await automations.listRevisions({
        organizationId: 'org-1',
        workspaceId: 'ws-1',
        automationId: 'auto-1',
      });

      expect(calls[0].url).toContain('/automations/auto-1/revisions');
    });
  });

  describe('getRevision', () => {
    it('calls revision endpoint with ID', async () => {
      const { client, calls } = createTrackedClient();
      const automations = new Automations(client);

      await automations.getRevision({
        organizationId: 'org-1',
        workspaceId: 'ws-1',
        automationId: 'auto-1',
        revisionId: 'rev-1',
      });

      expect(calls[0].url).toContain('/automations/auto-1/revisions/rev-1');
    });
  });

  describe('addConnections', () => {
    it('POSTs connections payload', async () => {
      const { client, calls } = createTrackedClient();
      const automations = new Automations(client);

      await automations.addConnections({
        organizationId: 'org-1',
        workspaceId: 'ws-1',
        automationId: 'auto-1',
        connections: {
          myAlias: { connectionId: 'conn-1', endpoint: 'https://example.com' } as Record<
            string,
            unknown
          > as never,
        },
      });

      expect(calls[0].method).toBe('POST');
      expect(calls[0].url).toContain(':addConnections');
      const body = JSON.parse(calls[0].body!);
      expect(body.connections.my_alias).toBeDefined();
    });
  });

  describe('schedule operations', () => {
    it('getSchedule calls GET on schedule endpoint', async () => {
      const { client, calls } = createTrackedClient();
      const automations = new Automations(client);

      await automations.getSchedule({
        organizationId: 'org-1',
        workspaceId: 'ws-1',
        automationId: 'auto-1',
      });

      expect(calls[0].method).toBe('GET');
      expect(calls[0].url).toContain('/automations/auto-1/schedule');
    });

    it('enableSchedule calls POST on enable endpoint', async () => {
      const { client, calls } = createTrackedClient();
      const automations = new Automations(client);

      await automations.enableSchedule({
        organizationId: 'org-1',
        workspaceId: 'ws-1',
        automationId: 'auto-1',
      });

      expect(calls[0].method).toBe('POST');
      expect(calls[0].url).toContain(':enableAutomationSchedule');
    });

    it('deleteSchedule calls DELETE on schedule endpoint', async () => {
      const { client, calls } = createTrackedClient();
      const automations = new Automations(client);

      await automations.deleteSchedule({
        organizationId: 'org-1',
        workspaceId: 'ws-1',
        automationId: 'auto-1',
      });

      expect(calls[0].method).toBe('DELETE');
      expect(calls[0].url).toContain('/automations/auto-1/schedule');
    });
  });

  describe('countConnectionUsage', () => {
    it('POSTs connection IDs to workspace-level endpoint', async () => {
      const { client, calls } = createTrackedClient();
      const automations = new Automations(client);

      await automations.countConnectionUsage({
        organizationId: 'org-1',
        workspaceId: 'ws-1',
        connectionIds: ['conn-1', 'conn-2'],
      });

      expect(calls[0].method).toBe('POST');
      expect(calls[0].url).toContain('/automations:countConnectionUsage');
      const body = JSON.parse(calls[0].body!);
      expect(body.connection_ids).toEqual(['conn-1', 'conn-2']);
    });
  });

  describe('deleteConnection', () => {
    it('DELETEs with connection ID query param', async () => {
      const { client, calls } = createTrackedClient();
      const automations = new Automations(client);

      await automations.deleteConnection({
        organizationId: 'org-1',
        workspaceId: 'ws-1',
        connectionId: 'conn-1',
      });

      expect(calls[0].method).toBe('DELETE');
      expect(calls[0].url).toContain(':deleteConnection');
      expect(calls[0].url).toContain('connection_id=conn-1');
    });
  });
});
