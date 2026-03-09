import { describe, it, expect, vi } from 'vitest';
import { HttpClient } from '../http.js';
import { Agents, type AgentScope } from './agents.js';

const scope: AgentScope = {
  organizationId: 'org-1',
  workspaceId: 'ws-1',
  automationId: 'auto-1',
  runId: 'run-1',
  agentId: 'agent-1',
};

const basePath = '/api/v1/organizations/org-1/workspaces/ws-1/automations/auto-1/runs/run-1/agents/agent-1';

function createTrackedClient(): { client: HttpClient; calls: Array<{ url: string; init: RequestInit }> } {
  const calls: Array<{ url: string; init: RequestInit }> = [];
  const fetchMock = vi.fn().mockImplementation((url: string, init: RequestInit) => {
    calls.push({ url, init });
    return Promise.resolve({
      ok: true,
      status: 200,
      headers: new Headers(),
      json: () => Promise.resolve({ events: [], next_page_token: '', total_size: 0 }),
      text: () => Promise.resolve(JSON.stringify({ events: [], next_page_token: '', total_size: 0 })),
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

describe('Agents', () => {
  describe('listEvents', () => {
    it('calls correct endpoint', async () => {
      const { client, calls } = createTrackedClient();
      const agents = new Agents(client);

      await agents.listEvents(scope);

      expect(calls).toHaveLength(1);
      expect(calls[0].url).toContain(`${basePath}/events`);
      expect(calls[0].init.method).toBe('GET');
    });

    it('passes pagination params', async () => {
      const { client, calls } = createTrackedClient();
      const agents = new Agents(client);

      await agents.listEvents({ ...scope, pageSize: 5 });

      expect(calls[0].url).toContain('page_size=5');
    });
  });

  describe('getEvent', () => {
    it('calls correct endpoint with event ID', async () => {
      const { client, calls } = createTrackedClient();
      const agents = new Agents(client);

      await agents.getEvent({ ...scope, eventId: 'evt-99' });

      expect(calls[0].url).toContain(`${basePath}/events/evt-99`);
    });
  });

  describe('sendEvent', () => {
    it('POSTs message to events endpoint', async () => {
      const { client, calls } = createTrackedClient();
      const agents = new Agents(client);

      await agents.sendEvent({ ...scope, message: { text: 'hello' } as never });

      expect(calls[0].url).toContain(`${basePath}/events`);
      expect(calls[0].init.method).toBe('POST');
      const body = JSON.parse(calls[0].init.body as string);
      expect(body.text).toBe('hello');
    });
  });

  describe('cancelGeneration', () => {
    it('POSTs to cancelGeneration endpoint', async () => {
      const { client, calls } = createTrackedClient();
      const agents = new Agents(client);

      await agents.cancelGeneration(scope);

      expect(calls[0].url).toContain(`${basePath}/events:cancelGeneration`);
      expect(calls[0].init.method).toBe('POST');
    });
  });

  describe('streamEvents', () => {
    it('returns an async generator that calls the stream endpoint', async () => {
      const encoder = new TextEncoder();
      const lines = [
        JSON.stringify({ event: { id: '1', state: 'active' } }),
        JSON.stringify({ event: { id: '2', state: 'done' } }),
      ];
      const chunks = lines.map((l) => encoder.encode(l + '\n'));
      let chunkIndex = 0;

      const mockReader = {
        read: vi.fn().mockImplementation(() => {
          if (chunkIndex < chunks.length) {
            return Promise.resolve({ done: false, value: chunks[chunkIndex++] });
          }
          return Promise.resolve({ done: true, value: undefined });
        }),
        releaseLock: vi.fn(),
      };

      const fetchMock = vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        headers: new Headers({ Authorization: 'Bearer pat_test' }),
        body: { getReader: () => mockReader },
      });

      const client = new HttpClient({
        token: 'pat_test',
        region: 'us',
        fetch: fetchMock as unknown as typeof fetch,
      });

      const agents = new Agents(client);
      const events: Array<{ id: string; state: string }> = [];

      for await (const event of agents.streamEvents(scope)) {
        events.push(event as { id: string; state: string });
      }

      expect(events).toHaveLength(2);
      expect(events[0]).toEqual({ id: '1', state: 'active' });
      expect(events[1]).toEqual({ id: '2', state: 'done' });
      expect(fetchMock.mock.calls[0][0]).toContain(`${basePath}/events:stream`);
    });
  });
});
