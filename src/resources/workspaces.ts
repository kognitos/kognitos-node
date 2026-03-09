import type { RequestOptions } from '../http.js';
import type { PaginatedResponse, PaginationParams } from '../pagination.js';
import type { Workspace, WorkspacePreferences, UserWithRoles, Role, Invitation } from '../types.js';
import { Resource, wsPath, orgPath } from './base.js';

export interface WsScope {
  organizationId: string;
  workspaceId: string;
}

export class Workspaces extends Resource {
  async list(
    params: { organizationId: string } & PaginationParams,
    opts?: RequestOptions,
  ): Promise<PaginatedResponse<Workspace>> {
    return this.paginatedGet<Workspace>(
      `${orgPath(params.organizationId)}/workspaces`,
      'workspaces',
      params,
      opts,
    );
  }

  async get(params: WsScope, opts?: RequestOptions): Promise<Workspace> {
    return this.client.get<Workspace>(wsPath(params.organizationId, params.workspaceId), undefined, opts);
  }

  async getPreferences(params: WsScope, opts?: RequestOptions): Promise<WorkspacePreferences> {
    return this.client.get<WorkspacePreferences>(
      `${wsPath(params.organizationId, params.workspaceId)}/preferences`,
      undefined,
      opts,
    );
  }

  async listUsers(
    params: WsScope & PaginationParams,
    opts?: RequestOptions,
  ): Promise<PaginatedResponse<UserWithRoles>> {
    return this.paginatedGet<UserWithRoles>(
      `${wsPath(params.organizationId, params.workspaceId)}/users`,
      'users',
      params,
      opts,
    );
  }

  async listRoles(params: WsScope, opts?: RequestOptions): Promise<PaginatedResponse<Role>> {
    return this.paginatedGet<Role>(
      `${wsPath(params.organizationId, params.workspaceId)}/roles`,
      'roles',
      undefined,
      opts,
    );
  }

  async listInvitations(
    params: WsScope & PaginationParams,
    opts?: RequestOptions,
  ): Promise<PaginatedResponse<Invitation>> {
    return this.paginatedGet<Invitation>(
      `${wsPath(params.organizationId, params.workspaceId)}/invites`,
      'invitations',
      params,
      opts,
    );
  }
}
