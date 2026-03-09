import { describe, it, expect, vi } from 'vitest';
import { HttpClient } from './http.js';
import { streamNdjson } from './streaming.js';

function createStreamingClient(lines: string[]): HttpClient {
  const encoder = new TextEncoder();
  const chunks = lines.map((line) => encoder.encode(line + '\n'));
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
    headers: new Headers(),
    body: { getReader: () => mockReader },
  });

  return new HttpClient({
    token: 'pat_test',
    region: 'us',
    fetch: fetchMock as unknown as typeof fetch,
  });
}

describe('streamNdjson', () => {
  it('yields parsed items from NDJSON stream', async () => {
    const client = createStreamingClient([
      JSON.stringify({ event: { id: '1', state: 'active' } }),
      JSON.stringify({ event: { id: '2', state: 'done' } }),
    ]);

    const events: Array<{ id: string; state: string }> = [];
    for await (const event of streamNdjson<{ id: string; state: string }>(
      client,
      '/api/v1/test/events:stream',
      'event',
    )) {
      events.push(event);
    }

    expect(events).toHaveLength(2);
    expect(events[0]).toEqual({ id: '1', state: 'active' });
    expect(events[1]).toEqual({ id: '2', state: 'done' });
  });

  it('skips keepalive messages without the extract key', async () => {
    const client = createStreamingClient([
      JSON.stringify({ event: { id: '1' } }),
      JSON.stringify({ keepalive: true }),
      JSON.stringify({ event: { id: '2' } }),
    ]);

    const events: Array<{ id: string }> = [];
    for await (const event of streamNdjson<{ id: string }>(client, '/api/v1/test/events:stream', 'event')) {
      events.push(event);
    }

    expect(events).toHaveLength(2);
    expect(events[0].id).toBe('1');
    expect(events[1].id).toBe('2');
  });

  it('skips malformed JSON lines', async () => {
    const client = createStreamingClient([
      JSON.stringify({ event: { id: '1' } }),
      'not valid json {{{',
      JSON.stringify({ event: { id: '2' } }),
    ]);

    const events: Array<{ id: string }> = [];
    for await (const event of streamNdjson<{ id: string }>(client, '/api/v1/test/events:stream', 'event')) {
      events.push(event);
    }

    expect(events).toHaveLength(2);
  });

  it('skips empty lines', async () => {
    const client = createStreamingClient([
      JSON.stringify({ event: { id: '1' } }),
      '',
      '   ',
      JSON.stringify({ event: { id: '2' } }),
    ]);

    const events: Array<{ id: string }> = [];
    for await (const event of streamNdjson<{ id: string }>(client, '/api/v1/test/events:stream', 'event')) {
      events.push(event);
    }

    expect(events).toHaveLength(2);
  });

  it('converts snake_case keys in streamed data to camelCase', async () => {
    const client = createStreamingClient([JSON.stringify({ event: { event_id: '1', run_state: 'active' } })]);

    const events: Array<Record<string, unknown>> = [];
    for await (const event of streamNdjson<Record<string, unknown>>(
      client,
      '/api/v1/test/events:stream',
      'event',
    )) {
      events.push(event);
    }

    expect(events[0]).toEqual({ eventId: '1', runState: 'active' });
  });

  it('handles empty stream', async () => {
    const client = createStreamingClient([]);

    const events: unknown[] = [];
    for await (const event of streamNdjson(client, '/api/v1/test/events:stream', 'event')) {
      events.push(event);
    }

    expect(events).toHaveLength(0);
  });
});
