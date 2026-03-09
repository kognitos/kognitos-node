import {
  ApiError,
  AuthenticationError,
  ConnectionError,
  NotFoundError,
  RateLimitError,
  TimeoutError,
} from './errors.js';
import { convertKeysToCamelCase, convertKeysToSnakeCase, camelToSnake } from './case.js';

export type Region = 'us' | 'eu' | 'uk';
export type Env = 'prod' | 'dev';

export interface RetryConfig {
  /** Maximum number of retries on transient failures. Default: 2. */
  maxRetries: number;
  /** Initial delay in ms before first retry. Default: 500. */
  initialDelayMs: number;
  /** Maximum delay in ms between retries. Default: 5000. */
  maxDelayMs: number;
}

export interface HttpClientConfig {
  token: string;
  region: Region;
  env?: Env;
  az?: string;
  /** Request timeout in ms. Default: 30000. Set to 0 to disable. */
  timeout?: number;
  /** Retry configuration. Set to false to disable retries. */
  retry?: Partial<RetryConfig> | false;
  /** Custom fetch implementation (for testing or non-standard runtimes). */
  fetch?: typeof globalThis.fetch;
}

export interface RequestOptions {
  signal?: AbortSignal;
  headers?: Record<string, string>;
  /** Override the default timeout for this request. Set to 0 to disable. */
  timeout?: number;
  /** Override the default retry config for this request. Set to false to disable. */
  retry?: Partial<RetryConfig> | false;
}

const DEFAULT_TIMEOUT_MS = 30_000;

const DEFAULT_RETRY: RetryConfig = {
  maxRetries: 2,
  initialDelayMs: 500,
  maxDelayMs: 5_000,
};

declare const __PACKAGE_VERSION__: string;

/** SDK version, injected at build time from package.json. */
export const VERSION: string = typeof __PACKAGE_VERSION__ !== 'undefined' ? __PACKAGE_VERSION__ : '0.0.0-dev';

const USER_AGENT = `kognitos-node/${VERSION}`;

const RETRYABLE_STATUS_CODES = new Set([408, 429, 500, 502, 503, 504]);

function buildBaseUrl(region: Region, env: Env, az: string): string {
  const envSuffix = env === 'prod' ? '' : `.${env}`;
  return `https://app.${region}-${az}${envSuffix}.kognitos.com`;
}

function isRetryable(status: number): boolean {
  return RETRYABLE_STATUS_CODES.has(status);
}

function jitteredDelay(baseMs: number): number {
  return baseMs + Math.random() * baseMs * 0.5;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export class HttpClient {
  private readonly baseUrl: string;
  private readonly token: string;
  private readonly fetchFn: typeof globalThis.fetch;
  private readonly timeoutMs: number;
  private readonly retryConfig: RetryConfig | false;

  constructor(config: HttpClientConfig) {
    this.baseUrl = buildBaseUrl(config.region, config.env ?? 'prod', config.az ?? '1');
    this.token = config.token;
    this.fetchFn = config.fetch ?? globalThis.fetch.bind(globalThis);
    this.timeoutMs = config.timeout ?? DEFAULT_TIMEOUT_MS;
    this.retryConfig = config.retry === false ? false : { ...DEFAULT_RETRY, ...config.retry };
  }

  private buildUrl(path: string, query?: Record<string, unknown>): string {
    const url = new URL(`${this.baseUrl}${path}`);
    if (query) {
      for (const [key, value] of Object.entries(query)) {
        if (value !== undefined && value !== null) {
          url.searchParams.set(camelToSnake(key), String(value));
        }
      }
    }
    return url.toString();
  }

  private defaultHeaders(): Record<string, string> {
    return {
      Authorization: `Bearer ${this.token}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
      'User-Agent': USER_AGENT,
    };
  }

  private resolveRetryConfig(opts?: RequestOptions): RetryConfig | false {
    if (opts?.retry === false) return false;
    if (this.retryConfig === false) return false;
    if (opts?.retry) return { ...this.retryConfig, ...opts.retry };
    return this.retryConfig;
  }

  private resolveTimeoutMs(opts?: RequestOptions): number {
    if (opts?.timeout !== undefined) return opts.timeout;
    return this.timeoutMs;
  }

  private createTimeoutSignal(timeoutMs: number, userSignal?: AbortSignal): AbortSignal {
    if (timeoutMs <= 0 && !userSignal) {
      return new AbortController().signal;
    }

    if (timeoutMs <= 0 && userSignal) {
      return userSignal;
    }

    const controller = new AbortController();

    const timer = setTimeout(() => {
      controller.abort(new TimeoutError(timeoutMs));
    }, timeoutMs);

    // Clean up the timer if the user cancels first
    if (userSignal) {
      if (userSignal.aborted) {
        clearTimeout(timer);
        controller.abort(userSignal.reason);
      } else {
        userSignal.addEventListener(
          'abort',
          () => {
            clearTimeout(timer);
            controller.abort(userSignal.reason);
          },
          { once: true },
        );
      }
    }

    // Clean up the timer when the signal is aborted (by timeout or otherwise)
    controller.signal.addEventListener(
      'abort',
      () => {
        clearTimeout(timer);
      },
      { once: true },
    );

    return controller.signal;
  }

  private async executeWithRetry<T>(
    method: string,
    url: string,
    init: RequestInit,
    opts: RequestOptions | undefined,
    handleResponse: (response: Response) => Promise<T>,
  ): Promise<T> {
    const retryConfig = this.resolveRetryConfig(opts);
    const maxAttempts = retryConfig === false ? 1 : retryConfig.maxRetries + 1;
    const timeoutMs = this.resolveTimeoutMs(opts);

    let lastError: Error | undefined;

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      try {
        const signal = this.createTimeoutSignal(timeoutMs, opts?.signal);
        const response = await this.fetchFn(url, { ...init, signal });

        // Don't retry auth errors or not-found — they won't resolve
        if (response.status === 401 || response.status === 403) {
          const body = await this.tryParseJson(response);
          throw new AuthenticationError(body?.message as string | undefined);
        }
        if (response.status === 404) {
          const body = await this.tryParseJson(response);
          throw new NotFoundError(response.status, body ?? { message: 'Not found' });
        }

        // Rate limit: retry with Retry-After if available
        if (response.status === 429) {
          const body = await this.tryParseJson(response);
          const retryAfterHeader = response.headers.get('retry-after');
          const retryAfterSec = retryAfterHeader ? parseInt(retryAfterHeader, 10) : undefined;
          const err = new RateLimitError(response.status, body ?? { message: 'Rate limited' }, retryAfterSec);

          if (retryConfig !== false && attempt < maxAttempts - 1) {
            const delayMs = retryAfterSec
              ? retryAfterSec * 1000
              : this.computeRetryDelay(attempt, retryConfig);
            await sleep(delayMs);
            lastError = err;
            continue;
          }
          throw err;
        }

        // Retryable server errors
        if (!response.ok && isRetryable(response.status)) {
          const body = await this.tryParseJson(response);
          const err = new ApiError(response.status, body ?? { message: `HTTP ${response.status}` });

          if (retryConfig !== false && attempt < maxAttempts - 1) {
            await sleep(this.computeRetryDelay(attempt, retryConfig));
            lastError = err;
            continue;
          }
          throw err;
        }

        // Non-retryable client errors
        if (!response.ok) {
          const body = await this.tryParseJson(response);
          throw new ApiError(response.status, body ?? { message: `HTTP ${response.status}` });
        }

        return handleResponse(response);
      } catch (err) {
        // Already a Kognitos error — rethrow unless it's retryable
        if (err instanceof AuthenticationError || err instanceof NotFoundError) {
          throw err;
        }
        if (err instanceof RateLimitError || err instanceof ApiError) {
          // These are handled above in the retry flow — if we reach here, we've exhausted retries
          throw err;
        }
        if (err instanceof TimeoutError) {
          if (retryConfig !== false && attempt < maxAttempts - 1) {
            lastError = err;
            await sleep(this.computeRetryDelay(attempt, retryConfig));
            continue;
          }
          throw err;
        }

        // Abort signal — don't retry user-initiated cancellation
        if (err instanceof DOMException && err.name === 'AbortError') {
          // Check if this was a timeout we set or user cancellation
          if (opts?.signal?.aborted) {
            throw err;
          }
          // It was our timeout
          const timeoutErr = new TimeoutError(timeoutMs);
          if (retryConfig !== false && attempt < maxAttempts - 1) {
            lastError = timeoutErr;
            await sleep(this.computeRetryDelay(attempt, retryConfig));
            continue;
          }
          throw timeoutErr;
        }

        // Network errors (DNS failure, connection refused, etc.)
        if (err instanceof TypeError || (err instanceof Error && err.message.includes('fetch'))) {
          const connErr = new ConnectionError(
            `Network error on ${method} ${url}: ${(err as Error).message}`,
            err as Error,
          );
          if (retryConfig !== false && attempt < maxAttempts - 1) {
            lastError = connErr;
            await sleep(this.computeRetryDelay(attempt, retryConfig));
            continue;
          }
          throw connErr;
        }

        throw err;
      }
    }

    // Should be unreachable, but TypeScript needs it
    throw lastError ?? new Error('Request failed after retries');
  }

  private computeRetryDelay(attempt: number, config: RetryConfig): number {
    const baseDelay = config.initialDelayMs * Math.pow(2, attempt);
    return Math.min(jitteredDelay(baseDelay), config.maxDelayMs);
  }

  private async parseJsonResponse<T>(response: Response): Promise<T> {
    if (response.status === 204) {
      return undefined as T;
    }
    const text = await response.text();
    if (!text || !text.trim()) {
      return undefined as T;
    }
    const json = JSON.parse(text);
    return convertKeysToCamelCase(json) as T;
  }

  private async tryParseJson(response: Response): Promise<Record<string, unknown> | null> {
    try {
      const json = await response.json();
      return convertKeysToCamelCase(json) as Record<string, unknown>;
    } catch {
      return null;
    }
  }

  async get<T>(path: string, query?: Record<string, unknown>, opts?: RequestOptions): Promise<T> {
    const url = this.buildUrl(path, query);
    return this.executeWithRetry(
      'GET',
      url,
      {
        method: 'GET',
        headers: { ...this.defaultHeaders(), ...opts?.headers },
      },
      opts,
      (r) => this.parseJsonResponse<T>(r),
    );
  }

  async post<T>(
    path: string,
    body?: unknown,
    query?: Record<string, unknown>,
    opts?: RequestOptions,
  ): Promise<T> {
    const url = this.buildUrl(path, query);
    return this.executeWithRetry(
      'POST',
      url,
      {
        method: 'POST',
        headers: { ...this.defaultHeaders(), ...opts?.headers },
        body: body !== undefined ? JSON.stringify(convertKeysToSnakeCase(body)) : undefined,
      },
      opts,
      (r) => this.parseJsonResponse<T>(r),
    );
  }

  async put<T>(path: string, body?: unknown, opts?: RequestOptions): Promise<T> {
    const url = this.buildUrl(path);
    return this.executeWithRetry(
      'PUT',
      url,
      {
        method: 'PUT',
        headers: { ...this.defaultHeaders(), ...opts?.headers },
        body: body !== undefined ? JSON.stringify(convertKeysToSnakeCase(body)) : undefined,
      },
      opts,
      (r) => this.parseJsonResponse<T>(r),
    );
  }

  async patch<T>(path: string, body?: unknown, opts?: RequestOptions): Promise<T> {
    const url = this.buildUrl(path);
    return this.executeWithRetry(
      'PATCH',
      url,
      {
        method: 'PATCH',
        headers: { ...this.defaultHeaders(), ...opts?.headers },
        body: body !== undefined ? JSON.stringify(convertKeysToSnakeCase(body)) : undefined,
      },
      opts,
      (r) => this.parseJsonResponse<T>(r),
    );
  }

  async delete<T>(path: string, query?: Record<string, unknown>, opts?: RequestOptions): Promise<T> {
    const url = this.buildUrl(path, query);
    return this.executeWithRetry(
      'DELETE',
      url,
      {
        method: 'DELETE',
        headers: { ...this.defaultHeaders(), ...opts?.headers },
      },
      opts,
      (r) => this.parseJsonResponse<T>(r),
    );
  }

  async rawFetch(path: string, init: RequestInit): Promise<Response> {
    const url = `${this.baseUrl}${path}`;
    const response = await this.fetchFn(url, {
      ...init,
      headers: {
        Authorization: `Bearer ${this.token}`,
        'User-Agent': USER_AGENT,
        ...init.headers,
      },
    });

    if (!response.ok) {
      const body = await this.tryParseJson(response);
      throw new ApiError(response.status, body ?? { message: `HTTP ${response.status}` });
    }

    return response;
  }
}
