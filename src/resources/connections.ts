import type { RequestOptions } from '../http.js';
import type { PaginatedResponse, PaginationParams } from '../pagination.js';
import type { BookConnectionDescriptor, BookProcedureDescriptor, Discoverable } from '../types.js';
import { Resource, wsPath } from './base.js';

export interface ConnScope {
  organizationId: string;
  workspaceId: string;
  connectionId: string;
}

export interface ConnTriggerScope extends ConnScope {
  triggerInstanceId: string;
}

export interface SearchProceduresParams extends ConnScope {
  query: string;
}

export interface UserInfoResponse {
  email?: string;
  name?: string;
  [key: string]: unknown;
}

export class Connections extends Resource {
  async list(
    params: { organizationId: string; workspaceId: string } & PaginationParams,
    opts?: RequestOptions,
  ): Promise<PaginatedResponse<BookConnectionDescriptor>> {
    return this.paginatedGet<BookConnectionDescriptor>(
      `${wsPath(params.organizationId, params.workspaceId)}/connections`,
      'connections',
      params,
      opts,
    );
  }

  async get(params: ConnScope, opts?: RequestOptions): Promise<BookConnectionDescriptor> {
    return this.client.get<BookConnectionDescriptor>(
      `${wsPath(params.organizationId, params.workspaceId)}/connections/${encodeURIComponent(params.connectionId)}`,
      undefined,
      opts,
    );
  }

  async authorize(
    params: ConnScope & { body: Record<string, unknown> },
    opts?: RequestOptions,
  ): Promise<BookConnectionDescriptor> {
    return this.client.put<BookConnectionDescriptor>(
      `${wsPath(params.organizationId, params.workspaceId)}/connections/${encodeURIComponent(params.connectionId)}/authorize`,
      params.body,
      opts,
    );
  }

  async discover(
    params: ConnScope & { body?: Record<string, unknown> },
    opts?: RequestOptions,
  ): Promise<{ discoverables: Discoverable[] }> {
    const data = await this.client.post<{ discoverables?: Discoverable[] }>(
      `${wsPath(params.organizationId, params.workspaceId)}/connections/${encodeURIComponent(params.connectionId)}/discover`,
      params.body ?? {},
      undefined,
      opts,
    );
    return { discoverables: data.discoverables ?? [] };
  }

  async listDiscoverables(
    params: ConnScope & PaginationParams,
    opts?: RequestOptions,
  ): Promise<PaginatedResponse<Discoverable>> {
    return this.paginatedGet<Discoverable>(
      `${wsPath(params.organizationId, params.workspaceId)}/connections/${encodeURIComponent(params.connectionId)}/discoverables`,
      'discoverables',
      params,
      opts,
    );
  }

  async listProcedures(
    params: ConnScope & PaginationParams,
    opts?: RequestOptions,
  ): Promise<PaginatedResponse<BookProcedureDescriptor>> {
    return this.paginatedGet<BookProcedureDescriptor>(
      `${wsPath(params.organizationId, params.workspaceId)}/connections/${encodeURIComponent(params.connectionId)}/procedures`,
      'procedures',
      params,
      opts,
    );
  }

  async searchProcedures(
    params: SearchProceduresParams,
    opts?: RequestOptions,
  ): Promise<{ results: BookProcedureDescriptor[] }> {
    const data = await this.client.post<{ results?: BookProcedureDescriptor[] }>(
      `${wsPath(params.organizationId, params.workspaceId)}/connections/${encodeURIComponent(params.connectionId)}/procedures:search`,
      { query: params.query },
      undefined,
      opts,
    );
    return { results: data.results ?? [] };
  }

  async deleteTriggerInstance(params: ConnTriggerScope, opts?: RequestOptions): Promise<void> {
    await this.client.delete(
      `${wsPath(params.organizationId, params.workspaceId)}/connections/${encodeURIComponent(params.connectionId)}/triggers/${encodeURIComponent(params.triggerInstanceId)}`,
      undefined,
      opts,
    );
  }

  async getUserInfo(params: ConnScope, opts?: RequestOptions): Promise<UserInfoResponse> {
    return this.client.get<UserInfoResponse>(
      `${wsPath(params.organizationId, params.workspaceId)}/connections/${encodeURIComponent(params.connectionId)}/user-info`,
      undefined,
      opts,
    );
  }
}
