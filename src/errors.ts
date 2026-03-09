import type { components } from './generated/api.js';

type RpcStatus = components['schemas']['rpcStatus'];

export class KognitosError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'KognitosError';
  }
}

export class ApiError extends KognitosError {
  readonly status: number;
  readonly code: number;
  readonly details: unknown[];

  constructor(status: number, body: RpcStatus | { message?: string; code?: number; details?: unknown[] }) {
    super(body.message ?? `API error (${status})`);
    this.name = 'ApiError';
    this.status = status;
    this.code = body.code ?? status;
    this.details = body.details ?? [];
  }
}

export class AuthenticationError extends KognitosError {
  constructor(message = 'Authentication failed — check your token') {
    super(message);
    this.name = 'AuthenticationError';
  }
}

export class NotFoundError extends ApiError {
  constructor(status: number, body: RpcStatus) {
    super(status, body);
    this.name = 'NotFoundError';
  }
}

export class RateLimitError extends ApiError {
  readonly retryAfter: number | undefined;

  constructor(status: number, body: RpcStatus, retryAfter?: number) {
    super(status, body);
    this.name = 'RateLimitError';
    this.retryAfter = retryAfter;
  }
}

export class ConnectionError extends KognitosError {
  readonly cause: Error;

  constructor(message: string, cause: Error) {
    super(message);
    this.name = 'ConnectionError';
    this.cause = cause;
  }
}

export class TimeoutError extends KognitosError {
  constructor(timeoutMs: number) {
    super(`Request timed out after ${timeoutMs}ms`);
    this.name = 'TimeoutError';
  }
}
