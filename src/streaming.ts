import type { HttpClient } from './http.js';
import { convertKeysToCamelCase } from './case.js';

export interface StreamOptions {
  /** Maximum number of reconnection attempts on transient failures. Default: 3. */
  maxReconnects?: number;
  /** Initial delay in ms before first reconnect. Default: 1000. */
  reconnectDelayMs?: number;
  /** AbortSignal to cancel the stream. */
  signal?: AbortSignal;
}

const DEFAULT_MAX_RECONNECTS = 3;
const DEFAULT_RECONNECT_DELAY_MS = 1_000;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function* streamNdjson<T>(
  client: HttpClient,
  path: string,
  extractKey: string,
  signal?: AbortSignal,
  streamOpts?: StreamOptions,
): AsyncGenerator<T, void, undefined> {
  const maxReconnects = streamOpts?.maxReconnects ?? DEFAULT_MAX_RECONNECTS;
  const baseDelay = streamOpts?.reconnectDelayMs ?? DEFAULT_RECONNECT_DELAY_MS;
  const effectiveSignal = signal ?? streamOpts?.signal;

  let reconnectCount = 0;

  while (reconnectCount <= maxReconnects) {
    try {
      const response = await client.rawFetch(path, {
        method: 'GET',
        headers: { Accept: 'application/x-ndjson' },
        signal: effectiveSignal,
      });

      if (!response.body) {
        throw new Error('Response body is null — streaming not supported by this runtime');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      // Reset reconnect count on successful connection
      reconnectCount = 0;

      try {
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() ?? '';

          for (const line of lines) {
            const parsed = parseLine<T>(line, extractKey);
            if (parsed !== undefined) {
              yield parsed;
            }
          }
        }

        // Process remaining buffer
        if (buffer.trim()) {
          const parsed = parseLine<T>(buffer, extractKey);
          if (parsed !== undefined) {
            yield parsed;
          }
        }

        // Clean exit — stream ended naturally
        return;
      } finally {
        reader.releaseLock();
      }
    } catch (err) {
      // User-initiated cancellation — don't reconnect
      if (effectiveSignal?.aborted) {
        return;
      }

      // Exhausted reconnect attempts
      if (reconnectCount >= maxReconnects) {
        throw err;
      }

      // Reconnect with exponential backoff
      reconnectCount++;
      const delay = baseDelay * Math.pow(2, reconnectCount - 1);
      await sleep(delay);
    }
  }
}

function parseLine<T>(line: string, extractKey: string): T | undefined {
  const trimmed = line.trim();
  if (!trimmed) return undefined;

  try {
    const raw = JSON.parse(trimmed);
    const msg = convertKeysToCamelCase(raw) as Record<string, unknown>;
    if (msg[extractKey]) {
      return msg[extractKey] as T;
    }
    return undefined;
  } catch {
    return undefined;
  }
}
