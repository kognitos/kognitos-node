import type { HttpClient, RequestOptions } from '../http.js';
import { extractPaginatedItems, type PaginatedResponse, type PaginationParams } from '../pagination.js';

export abstract class Resource {
  constructor(protected readonly client: HttpClient) {}

  protected paginatedGet<T>(
    path: string,
    itemsKey: string,
    params?: PaginationParams,
    opts?: RequestOptions,
  ): Promise<PaginatedResponse<T>> {
    const query: Record<string, unknown> = {};
    if (params?.pageSize !== undefined) query.pageSize = params.pageSize;
    if (params?.pageToken !== undefined) query.pageToken = params.pageToken;
    if (params?.filter !== undefined) query.filter = params.filter;
    return this.client
      .get<Record<string, unknown>>(path, query, opts)
      .then((data) => extractPaginatedItems<T>(data, itemsKey));
  }
}

export function orgPath(organizationId: string): string {
  return `/api/v1/organizations/${encodeURIComponent(organizationId)}`;
}

export function wsPath(organizationId: string, workspaceId: string): string {
  return `${orgPath(organizationId)}/workspaces/${encodeURIComponent(workspaceId)}`;
}

export function autoPath(organizationId: string, workspaceId: string, automationId: string): string {
  return `${wsPath(organizationId, workspaceId)}/automations/${encodeURIComponent(automationId)}`;
}

export function runPath(
  organizationId: string,
  workspaceId: string,
  automationId: string,
  runId: string,
): string {
  return `${autoPath(organizationId, workspaceId, automationId)}/runs/${encodeURIComponent(runId)}`;
}
