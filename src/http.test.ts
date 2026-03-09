import { describe, it, expect, vi, beforeEach } from 'vitest';
import { HttpClient } from './http.js';
import {
  ApiError,
  AuthenticationError,
  ConnectionError,
  NotFoundError,
  RateLimitError,
  TimeoutError,
} from './errors.js';

function mockResponse(status: number, body: unknown, headers?: Record<string, string>): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    statusText: `Status ${status}`,
    headers: new Headers(headers),
    json: () => Promise.resolve(body),
    text: () => Promise.resolve(JSON.stringify(body)),
    body: null,
  } as unknown as Response;
}

describe('HttpClient', () => {
  let fetchMock: ReturnType<typeof vi.fn>;
  let client: HttpClient;

  beforeEach(() => {
    fetchMock = vi.fn();
    client = new HttpClient({
      token: 'pat_test123',
      region: 'us',
      env: 'prod',
      az: '1',
      timeout: 0, // disable timeout for unit tests
      retry: false, // disable retry for most tests
      fetch: fetchMock as unknown as typeof fetch,
    });
  });

  describe('URL construction', () => {
    it('builds correct prod URL for us region', async () => {
      fetchMock.mockResolvedValue(mockResponse(200, { title: 'Test' }));
      await client.get('/api/v1/organizations/org-123');
      expect(fetchMock.mock.calls[0][0]).toBe('https://app.us-1.kognitos.com/api/v1/organizations/org-123');
    });

    it('builds correct dev URL for eu region', async () => {
      const devClient = new HttpClient({
        token: 'pat_test',
        region: 'eu',
        env: 'dev',
        az: '2',
        timeout: 0,
        retry: false,
        fetch: fetchMock as unknown as typeof fetch,
      });
      fetchMock.mockResolvedValue(mockResponse(200, {}));
      await devClient.get('/api/v1/test');
      expect(fetchMock.mock.calls[0][0]).toBe('https://app.eu-2.dev.kognitos.com/api/v1/test');
    });

    it('builds correct uk URL', async () => {
      const ukClient = new HttpClient({
        token: 'pat_test',
        region: 'uk',
        timeout: 0,
        retry: false,
        fetch: fetchMock as unknown as typeof fetch,
      });
      fetchMock.mockResolvedValue(mockResponse(200, {}));
      await ukClient.get('/api/v1/test');
      expect(fetchMock.mock.calls[0][0]).toBe('https://app.uk-1.kognitos.com/api/v1/test');
    });

    it('appends query params with snake_case conversion', async () => {
      fetchMock.mockResolvedValue(mockResponse(200, {}));
      await client.get('/api/v1/test', { pageSize: 10, pageToken: 'abc' });
      const url = fetchMock.mock.calls[0][0] as string;
      expect(url).toContain('page_size=10');
      expect(url).toContain('page_token=abc');
    });

    it('omits undefined and null query params', async () => {
      fetchMock.mockResolvedValue(mockResponse(200, {}));
      await client.get('/api/v1/test', { pageSize: 10, pageToken: undefined, filter: null });
      const url = fetchMock.mock.calls[0][0] as string;
      expect(url).toContain('page_size=10');
      expect(url).not.toContain('page_token');
      expect(url).not.toContain('filter');
    });
  });

  describe('Headers', () => {
    it('sends bearer token', async () => {
      fetchMock.mockResolvedValue(mockResponse(200, {}));
      await client.get('/api/v1/test');
      expect(fetchMock.mock.calls[0][1].headers.Authorization).toBe('Bearer pat_test123');
    });

    it('sends User-Agent', async () => {
      fetchMock.mockResolvedValue(mockResponse(200, {}));
      await client.get('/api/v1/test');
      expect(fetchMock.mock.calls[0][1].headers['User-Agent']).toMatch(/^kognitos-node\//);
    });

    it('sends Content-Type and Accept', async () => {
      fetchMock.mockResolvedValue(mockResponse(200, {}));
      await client.get('/api/v1/test');
      const headers = fetchMock.mock.calls[0][1].headers;
      expect(headers['Content-Type']).toBe('application/json');
      expect(headers.Accept).toBe('application/json');
    });
  });

  describe('Response handling', () => {
    it('converts snake_case response keys to camelCase', async () => {
      fetchMock.mockResolvedValue(
        mockResponse(200, {
          display_name: 'My Auto',
          create_time: '2024-01-01',
          nested_obj: { inner_key: 'value' },
        }),
      );
      const result = await client.get<Record<string, unknown>>('/api/v1/test');
      expect(result).toEqual({
        displayName: 'My Auto',
        createTime: '2024-01-01',
        nestedObj: { innerKey: 'value' },
      });
    });

    it('handles 204 No Content', async () => {
      fetchMock.mockResolvedValue(mockResponse(204, null));
      const result = await client.delete('/api/v1/test');
      expect(result).toBeUndefined();
    });
  });

  describe('POST body', () => {
    it('sends body with snake_case key conversion', async () => {
      fetchMock.mockResolvedValue(mockResponse(200, { run_id: 'run-1' }));
      await client.post('/api/v1/test', { connectionId: 'conn-1', displayName: 'Test' });
      const body = JSON.parse(fetchMock.mock.calls[0][1].body);
      expect(body).toEqual({ connection_id: 'conn-1', display_name: 'Test' });
    });
  });

  describe('Error handling', () => {
    it('throws AuthenticationError on 401', async () => {
      fetchMock.mockResolvedValue(mockResponse(401, { message: 'Invalid token' }));
      await expect(client.get('/api/v1/test')).rejects.toThrow(AuthenticationError);
    });

    it('throws AuthenticationError on 403', async () => {
      fetchMock.mockResolvedValue(mockResponse(403, { message: 'Forbidden' }));
      await expect(client.get('/api/v1/test')).rejects.toThrow(AuthenticationError);
    });

    it('throws NotFoundError on 404', async () => {
      fetchMock.mockResolvedValue(mockResponse(404, { message: 'Not found', code: 5 }));
      await expect(client.get('/api/v1/test')).rejects.toThrow(NotFoundError);
    });

    it('throws RateLimitError on 429 with retry-after', async () => {
      fetchMock.mockResolvedValue(mockResponse(429, { message: 'Too many' }, { 'retry-after': '30' }));
      try {
        await client.get('/api/v1/test');
        expect.fail('Should have thrown');
      } catch (err) {
        expect(err).toBeInstanceOf(RateLimitError);
        expect((err as RateLimitError).retryAfter).toBe(30);
      }
    });

    it('throws ApiError on 500', async () => {
      fetchMock.mockResolvedValue(mockResponse(500, { message: 'Internal error', code: 13 }));
      try {
        await client.get('/api/v1/test');
        expect.fail('Should have thrown');
      } catch (err) {
        expect(err).toBeInstanceOf(ApiError);
        expect((err as ApiError).status).toBe(500);
      }
    });

    it('throws ApiError on 400 (non-retryable)', async () => {
      fetchMock.mockResolvedValue(mockResponse(400, { message: 'Bad request' }));
      await expect(client.get('/api/v1/test')).rejects.toThrow(ApiError);
    });

    it('handles unparseable JSON gracefully', async () => {
      fetchMock.mockResolvedValue({
        ok: false,
        status: 500,
        headers: new Headers(),
        json: () => Promise.reject(new Error('Not JSON')),
      } as unknown as Response);
      try {
        await client.get('/api/v1/test');
        expect.fail('Should have thrown');
      } catch (err) {
        expect(err).toBeInstanceOf(ApiError);
        expect((err as ApiError).message).toBe('HTTP 500');
      }
    });

    it('wraps network TypeError as ConnectionError', async () => {
      fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));
      await expect(client.get('/api/v1/test')).rejects.toThrow(ConnectionError);
    });
  });

  describe('Retry logic', () => {
    let retryClient: HttpClient;

    beforeEach(() => {
      retryClient = new HttpClient({
        token: 'pat_test',
        region: 'us',
        timeout: 0,
        retry: { maxRetries: 2, initialDelayMs: 1, maxDelayMs: 10 },
        fetch: fetchMock as unknown as typeof fetch,
      });
    });

    it('retries on 500 and succeeds on second attempt', async () => {
      fetchMock
        .mockResolvedValueOnce(mockResponse(500, { message: 'fail' }))
        .mockResolvedValueOnce(mockResponse(200, { ok: true }));

      const result = await retryClient.get<{ ok: boolean }>('/api/v1/test');
      expect(result.ok).toBe(true);
      expect(fetchMock).toHaveBeenCalledTimes(2);
    });

    it('retries on 502, 503, 504', async () => {
      fetchMock
        .mockResolvedValueOnce(mockResponse(502, { message: 'Bad Gateway' }))
        .mockResolvedValueOnce(mockResponse(503, { message: 'Service Unavailable' }))
        .mockResolvedValueOnce(mockResponse(200, { ok: true }));

      const result = await retryClient.get<{ ok: boolean }>('/api/v1/test');
      expect(result.ok).toBe(true);
      expect(fetchMock).toHaveBeenCalledTimes(3);
    });

    it('exhausts retries and throws on persistent failure', async () => {
      fetchMock.mockResolvedValue(mockResponse(500, { message: 'fail' }));

      await expect(retryClient.get('/api/v1/test')).rejects.toThrow(ApiError);
      expect(fetchMock).toHaveBeenCalledTimes(3); // 1 initial + 2 retries
    });

    it('does NOT retry 401 (auth errors)', async () => {
      fetchMock.mockResolvedValue(mockResponse(401, { message: 'Unauthorized' }));
      await expect(retryClient.get('/api/v1/test')).rejects.toThrow(AuthenticationError);
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it('does NOT retry 404 (not found)', async () => {
      fetchMock.mockResolvedValue(mockResponse(404, { message: 'Not found' }));
      await expect(retryClient.get('/api/v1/test')).rejects.toThrow(NotFoundError);
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it('does NOT retry 400 (client error)', async () => {
      fetchMock.mockResolvedValue(mockResponse(400, { message: 'Bad request' }));
      await expect(retryClient.get('/api/v1/test')).rejects.toThrow(ApiError);
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it('retries on 429 using Retry-After header', async () => {
      fetchMock
        .mockResolvedValueOnce(mockResponse(429, { message: 'Rate limited' }, { 'retry-after': '0' }))
        .mockResolvedValueOnce(mockResponse(200, { ok: true }));

      const result = await retryClient.get<{ ok: boolean }>('/api/v1/test');
      expect(result.ok).toBe(true);
      expect(fetchMock).toHaveBeenCalledTimes(2);
    });

    it('retries on network errors', async () => {
      fetchMock
        .mockRejectedValueOnce(new TypeError('Failed to fetch'))
        .mockResolvedValueOnce(mockResponse(200, { ok: true }));

      const result = await retryClient.get<{ ok: boolean }>('/api/v1/test');
      expect(result.ok).toBe(true);
      expect(fetchMock).toHaveBeenCalledTimes(2);
    });

    it('per-request retry override', async () => {
      fetchMock.mockResolvedValue(mockResponse(500, { message: 'fail' }));

      // Disable retry for this specific request
      await expect(retryClient.get('/api/v1/test', undefined, { retry: false })).rejects.toThrow(ApiError);
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });
  });

  describe('Timeout', () => {
    it('throws TimeoutError when request exceeds timeout', async () => {
      const timeoutClient = new HttpClient({
        token: 'pat_test',
        region: 'us',
        timeout: 50,
        retry: false,
        fetch: vi.fn().mockImplementation((_url: string, init: RequestInit) => {
          return new Promise((_resolve, reject) => {
            // Simulate the abort signal firing
            init.signal?.addEventListener('abort', () => {
              reject(new DOMException('The operation was aborted', 'AbortError'));
            });
          });
        }) as unknown as typeof fetch,
      });

      await expect(timeoutClient.get('/api/v1/test')).rejects.toThrow(TimeoutError);
    });

    it('per-request timeout override', async () => {
      const normalClient = new HttpClient({
        token: 'pat_test',
        region: 'us',
        timeout: 60000, // long default
        retry: false,
        fetch: vi.fn().mockImplementation((_url: string, init: RequestInit) => {
          return new Promise((_resolve, reject) => {
            init.signal?.addEventListener('abort', () => {
              reject(new DOMException('The operation was aborted', 'AbortError'));
            });
          });
        }) as unknown as typeof fetch,
      });

      // Short per-request timeout
      await expect(normalClient.get('/api/v1/test', undefined, { timeout: 50 })).rejects.toThrow(
        TimeoutError,
      );
    });
  });
});
