import type { HttpClient, RequestOptions } from '../http.js';
import type { PaginatedResponse, PaginationParams } from '../pagination.js';
import type { Event, AgentMessage } from '../types.js';
import { streamNdjson, type StreamOptions } from '../streaming.js';
import { Resource, runPath } from './base.js';

export interface AgentScope {
  organizationId: string;
  workspaceId: string;
  automationId: string;
  runId: string;
  agentId: string;
}

export interface AgentEventScope extends AgentScope {
  eventId: string;
}

export interface SendEventParams extends AgentScope {
  message: AgentMessage;
}

export interface StreamEventsParams extends AgentScope {
  signal?: AbortSignal;
  maxReconnects?: number;
  reconnectDelayMs?: number;
}

function agentPath(p: AgentScope): string {
  return `${runPath(p.organizationId, p.workspaceId, p.automationId, p.runId)}/agents/${encodeURIComponent(p.agentId)}`;
}

export class Agents extends Resource {
  constructor(client: HttpClient) {
    super(client);
  }

  async listEvents(
    params: AgentScope & PaginationParams,
    opts?: RequestOptions,
  ): Promise<PaginatedResponse<Event>> {
    return this.paginatedGet<Event>(`${agentPath(params)}/events`, 'events', params, opts);
  }

  async getEvent(params: AgentEventScope, opts?: RequestOptions): Promise<Event> {
    return this.client.get<Event>(
      `${agentPath(params)}/events/${encodeURIComponent(params.eventId)}`,
      undefined,
      opts,
    );
  }

  async sendEvent(params: SendEventParams, opts?: RequestOptions): Promise<Event> {
    return this.client.post<Event>(`${agentPath(params)}/events`, params.message, undefined, opts);
  }

  async cancelGeneration(params: AgentScope, opts?: RequestOptions): Promise<void> {
    await this.client.post(`${agentPath(params)}/events:cancelGeneration`, {}, undefined, opts);
  }

  streamEvents(params: StreamEventsParams): AsyncGenerator<Event, void, undefined> {
    const streamOpts: StreamOptions = {
      signal: params.signal,
      maxReconnects: params.maxReconnects,
      reconnectDelayMs: params.reconnectDelayMs,
    };
    return streamNdjson<Event>(
      this.client,
      `${agentPath(params)}/events:stream`,
      'event',
      params.signal,
      streamOpts,
    );
  }
}
