import { describe, it, expect } from 'vitest';
import {
  KognitosError,
  ApiError,
  AuthenticationError,
  NotFoundError,
  RateLimitError,
  ConnectionError,
  TimeoutError,
} from './errors.js';

describe('Error hierarchy', () => {
  it('KognitosError is base class for all SDK errors', () => {
    const err = new KognitosError('test');
    expect(err).toBeInstanceOf(Error);
    expect(err).toBeInstanceOf(KognitosError);
    expect(err.name).toBe('KognitosError');
    expect(err.message).toBe('test');
  });

  it('ApiError carries status, code, and details', () => {
    const err = new ApiError(500, { message: 'Server error', code: 13, details: [{ info: 'x' }] });
    expect(err).toBeInstanceOf(KognitosError);
    expect(err).toBeInstanceOf(ApiError);
    expect(err.name).toBe('ApiError');
    expect(err.status).toBe(500);
    expect(err.code).toBe(13);
    expect(err.details).toEqual([{ info: 'x' }]);
    expect(err.message).toBe('Server error');
  });

  it('ApiError defaults when fields missing', () => {
    const err = new ApiError(502, {});
    expect(err.message).toBe('API error (502)');
    expect(err.code).toBe(502);
    expect(err.details).toEqual([]);
  });

  it('AuthenticationError has default message', () => {
    const err = new AuthenticationError();
    expect(err).toBeInstanceOf(KognitosError);
    expect(err.name).toBe('AuthenticationError');
    expect(err.message).toContain('Authentication failed');
  });

  it('AuthenticationError accepts custom message', () => {
    const err = new AuthenticationError('Token expired');
    expect(err.message).toBe('Token expired');
  });

  it('NotFoundError extends ApiError', () => {
    const err = new NotFoundError(404, { message: 'Not found', code: 5 });
    expect(err).toBeInstanceOf(ApiError);
    expect(err.name).toBe('NotFoundError');
    expect(err.status).toBe(404);
  });

  it('RateLimitError carries retryAfter', () => {
    const err = new RateLimitError(429, { message: 'Too many' }, 30);
    expect(err).toBeInstanceOf(ApiError);
    expect(err.name).toBe('RateLimitError');
    expect(err.retryAfter).toBe(30);
  });

  it('RateLimitError works without retryAfter', () => {
    const err = new RateLimitError(429, { message: 'Too many' });
    expect(err.retryAfter).toBeUndefined();
  });

  it('ConnectionError wraps network errors with cause', () => {
    const cause = new TypeError('Failed to fetch');
    const err = new ConnectionError('Network error', cause);
    expect(err).toBeInstanceOf(KognitosError);
    expect(err.name).toBe('ConnectionError');
    expect(err.cause).toBe(cause);
    expect(err.message).toBe('Network error');
  });

  it('TimeoutError includes the timeout duration', () => {
    const err = new TimeoutError(30000);
    expect(err).toBeInstanceOf(KognitosError);
    expect(err.name).toBe('TimeoutError');
    expect(err.message).toContain('30000ms');
  });
});
