import type { RequestOptions } from '../http.js';
import type { PaginatedResponse, PaginationParams } from '../pagination.js';
import type {
  BookDescriptor,
  BookProcedureDescriptor,
  BookConnectionDescriptor,
  ConceptDescriptor,
  TriggerInstance,
} from '../types.js';
import { Resource, wsPath } from './base.js';

export interface BookScope {
  name: string;
  version: string;
}

export interface WsBookScope {
  organizationId: string;
  workspaceId: string;
  bookName: string;
  bookVersion: string;
}

export interface WsBookConnectionScope extends WsBookScope {
  connectionId: string;
}

export interface SearchBookMatch {
  book?: BookDescriptor;
  score?: number;
}

export interface SearchConceptMatch {
  concept?: ConceptDescriptor;
  score?: number;
}

export interface SearchProcedureMatch {
  procedure?: BookProcedureDescriptor;
  score?: number;
}

export class Books extends Resource {
  // --- Global book operations ---

  async list(params?: PaginationParams, opts?: RequestOptions): Promise<PaginatedResponse<BookDescriptor>> {
    return this.paginatedGet<BookDescriptor>('/api/v1/books', 'books', params, opts);
  }

  async listLatest(opts?: RequestOptions): Promise<{ books: BookDescriptor[] }> {
    const data = await this.client.get<{ books?: BookDescriptor[] }>('/api/v1/books:latest', undefined, opts);
    return { books: data.books ?? [] };
  }

  async getVersions(params: { name: string }, opts?: RequestOptions): Promise<{ versions: string[] }> {
    const data = await this.client.get<{ versions?: string[] }>(
      `/api/v1/books/${encodeURIComponent(params.name)}/versions`,
      undefined,
      opts,
    );
    return { versions: data.versions ?? [] };
  }

  async get(params: BookScope, opts?: RequestOptions): Promise<BookDescriptor> {
    return this.client.get<BookDescriptor>(
      `/api/v1/books/${encodeURIComponent(params.name)}/${encodeURIComponent(params.version)}`,
      undefined,
      opts,
    );
  }

  async getConcepts(params: BookScope, opts?: RequestOptions): Promise<{ concepts: ConceptDescriptor[] }> {
    const data = await this.client.get<{ concepts?: ConceptDescriptor[] }>(
      `/api/v1/books/${encodeURIComponent(params.name)}/${encodeURIComponent(params.version)}/concepts`,
      undefined,
      opts,
    );
    return { concepts: data.concepts ?? [] };
  }

  async getProcedures(
    params: BookScope,
    opts?: RequestOptions,
  ): Promise<{ procedures: BookProcedureDescriptor[] }> {
    const data = await this.client.get<{ procedures?: BookProcedureDescriptor[] }>(
      `/api/v1/books/${encodeURIComponent(params.name)}/${encodeURIComponent(params.version)}/procedures`,
      undefined,
      opts,
    );
    return { procedures: data.procedures ?? [] };
  }

  async search(params: { query: string }, opts?: RequestOptions): Promise<{ results: SearchBookMatch[] }> {
    const data = await this.client.post<{ results?: SearchBookMatch[] }>(
      '/api/v1/books:search',
      { query: params.query },
      undefined,
      opts,
    );
    return { results: data.results ?? [] };
  }

  // --- Workspace-scoped book operations ---

  async listWorkspaceBooks(
    params: { organizationId: string; workspaceId: string } & PaginationParams,
    opts?: RequestOptions,
  ): Promise<PaginatedResponse<BookDescriptor>> {
    return this.paginatedGet<BookDescriptor>(
      `${wsPath(params.organizationId, params.workspaceId)}/books`,
      'books',
      params,
      opts,
    );
  }

  async listWorkspaceBookConnections(
    params: WsBookScope & PaginationParams,
    opts?: RequestOptions,
  ): Promise<PaginatedResponse<BookConnectionDescriptor>> {
    return this.paginatedGet<BookConnectionDescriptor>(
      `${wsPath(params.organizationId, params.workspaceId)}/books/${encodeURIComponent(params.bookName)}/${encodeURIComponent(params.bookVersion)}/connections`,
      'bookConnections',
      params,
      opts,
    );
  }

  async createWorkspaceBookConnection(
    params: WsBookScope & { body: Record<string, unknown> },
    opts?: RequestOptions,
  ): Promise<BookConnectionDescriptor> {
    return this.client.post<BookConnectionDescriptor>(
      `${wsPath(params.organizationId, params.workspaceId)}/books/${encodeURIComponent(params.bookName)}/${encodeURIComponent(params.bookVersion)}/connections`,
      params.body,
      undefined,
      opts,
    );
  }

  async updateWorkspaceBookConnection(
    params: WsBookConnectionScope & { body: Record<string, unknown> },
    opts?: RequestOptions,
  ): Promise<BookConnectionDescriptor> {
    return this.client.put<BookConnectionDescriptor>(
      `${wsPath(params.organizationId, params.workspaceId)}/books/${encodeURIComponent(params.bookName)}/${encodeURIComponent(params.bookVersion)}/connections/${encodeURIComponent(params.connectionId)}`,
      params.body,
      opts,
    );
  }

  async upgradeWorkspaceBookConnection(
    params: WsBookConnectionScope,
    opts?: RequestOptions,
  ): Promise<BookConnectionDescriptor> {
    return this.client.put<BookConnectionDescriptor>(
      `${wsPath(params.organizationId, params.workspaceId)}/books/${encodeURIComponent(params.bookName)}/${encodeURIComponent(params.bookVersion)}/connections/${encodeURIComponent(params.connectionId)}/upgrade`,
      {},
      opts,
    );
  }

  async createWorkspaceBookConnectionTrigger(
    params: WsBookConnectionScope & { trigger: Partial<TriggerInstance> },
    opts?: RequestOptions,
  ): Promise<{ triggerInstance: TriggerInstance }> {
    const data = await this.client.post<{ triggerInstance?: TriggerInstance }>(
      `${wsPath(params.organizationId, params.workspaceId)}/books/${encodeURIComponent(params.bookName)}/${encodeURIComponent(params.bookVersion)}/connections/${encodeURIComponent(params.connectionId)}/triggers`,
      params.trigger,
      undefined,
      opts,
    );
    return { triggerInstance: data.triggerInstance as TriggerInstance };
  }

  async getWorkspaceBookConcepts(
    params: WsBookScope,
    opts?: RequestOptions,
  ): Promise<{ concepts: ConceptDescriptor[] }> {
    const data = await this.client.get<{ concepts?: ConceptDescriptor[] }>(
      `${wsPath(params.organizationId, params.workspaceId)}/books/${encodeURIComponent(params.bookName)}/${encodeURIComponent(params.bookVersion)}/concepts`,
      undefined,
      opts,
    );
    return { concepts: data.concepts ?? [] };
  }

  async getWorkspaceBookProcedures(
    params: WsBookScope,
    opts?: RequestOptions,
  ): Promise<{ procedures: BookProcedureDescriptor[] }> {
    const data = await this.client.get<{ procedures?: BookProcedureDescriptor[] }>(
      `${wsPath(params.organizationId, params.workspaceId)}/books/${encodeURIComponent(params.bookName)}/${encodeURIComponent(params.bookVersion)}/procedures`,
      undefined,
      opts,
    );
    return { procedures: data.procedures ?? [] };
  }

  async searchWorkspaceBooks(
    params: { organizationId: string; workspaceId: string; query: string },
    opts?: RequestOptions,
  ): Promise<{ results: SearchBookMatch[] }> {
    const data = await this.client.post<{ results?: SearchBookMatch[] }>(
      `${wsPath(params.organizationId, params.workspaceId)}/books:search`,
      { query: params.query },
      undefined,
      opts,
    );
    return { results: data.results ?? [] };
  }

  async searchWorkspaceConcepts(
    params: { organizationId: string; workspaceId: string; query: string },
    opts?: RequestOptions,
  ): Promise<{ results: SearchConceptMatch[] }> {
    const data = await this.client.post<{ results?: SearchConceptMatch[] }>(
      `${wsPath(params.organizationId, params.workspaceId)}/concepts:search`,
      { query: params.query },
      undefined,
      opts,
    );
    return { results: data.results ?? [] };
  }

  async searchWorkspaceProcedures(
    params: { organizationId: string; workspaceId: string; query: string },
    opts?: RequestOptions,
  ): Promise<{ results: SearchProcedureMatch[] }> {
    const data = await this.client.post<{ results?: SearchProcedureMatch[] }>(
      `${wsPath(params.organizationId, params.workspaceId)}/procedures:search`,
      { query: params.query },
      undefined,
      opts,
    );
    return { results: data.results ?? [] };
  }
}
