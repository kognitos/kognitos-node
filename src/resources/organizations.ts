import type { RequestOptions } from '../http.js';
import type { PaginatedResponse, PaginationParams } from '../pagination.js';
import type {
  Organization,
  OrganizationPreferences,
  UserWithRoles,
  Role,
  Invitation,
  Workspace,
} from '../types.js';
import { Resource, orgPath } from './base.js';

export interface OrgScope {
  organizationId: string;
}

export interface OrgUserScope extends OrgScope {
  userId: string;
}

export interface OrgInvitationScope extends OrgScope {
  invitationId: string;
}

export interface CountWorkspaceUsersParams extends OrgScope {
  workspaceIds: string[];
}

export interface CountWorkspaceUsersResponse {
  userCounts?: Record<string, number>;
}

export class Organizations extends Resource {
  async list(params?: PaginationParams, opts?: RequestOptions): Promise<PaginatedResponse<Organization>> {
    return this.paginatedGet<Organization>('/api/v1/me/organizations', 'userOrganizations', params, opts);
  }

  async get(params: OrgScope, opts?: RequestOptions): Promise<Organization> {
    return this.client.get<Organization>(orgPath(params.organizationId), undefined, opts);
  }

  async getPreferences(params: OrgScope, opts?: RequestOptions): Promise<OrganizationPreferences> {
    return this.client.get<OrganizationPreferences>(
      `${orgPath(params.organizationId)}/preferences`,
      undefined,
      opts,
    );
  }

  async listUsers(
    params: OrgScope & PaginationParams,
    opts?: RequestOptions,
  ): Promise<PaginatedResponse<UserWithRoles>> {
    return this.paginatedGet<UserWithRoles>(`${orgPath(params.organizationId)}/users`, 'users', params, opts);
  }

  async getUser(params: OrgUserScope, opts?: RequestOptions): Promise<UserWithRoles> {
    return this.client.get<UserWithRoles>(
      `${orgPath(params.organizationId)}/users/${encodeURIComponent(params.userId)}`,
      undefined,
      opts,
    );
  }

  async listRoles(params: OrgScope, opts?: RequestOptions): Promise<PaginatedResponse<Role>> {
    return this.paginatedGet<Role>(`${orgPath(params.organizationId)}/roles`, 'roles', undefined, opts);
  }

  async listInvitations(
    params: OrgScope & PaginationParams,
    opts?: RequestOptions,
  ): Promise<PaginatedResponse<Invitation>> {
    return this.paginatedGet<Invitation>(
      `${orgPath(params.organizationId)}/invites`,
      'invitations',
      params,
      opts,
    );
  }

  async getInvitation(params: OrgInvitationScope, opts?: RequestOptions): Promise<Invitation> {
    return this.client.get<Invitation>(
      `${orgPath(params.organizationId)}/invitations/${encodeURIComponent(params.invitationId)}`,
      undefined,
      opts,
    );
  }

  async listWorkspaces(
    params: OrgScope & PaginationParams,
    opts?: RequestOptions,
  ): Promise<PaginatedResponse<Workspace>> {
    return this.paginatedGet<Workspace>(
      `${orgPath(params.organizationId)}/workspaces`,
      'workspaces',
      params,
      opts,
    );
  }

  async countWorkspaceUsers(
    params: CountWorkspaceUsersParams,
    opts?: RequestOptions,
  ): Promise<CountWorkspaceUsersResponse> {
    return this.client.post<CountWorkspaceUsersResponse>(
      `${orgPath(params.organizationId)}/workspaces:countUsers`,
      { workspaceIds: params.workspaceIds },
      undefined,
      opts,
    );
  }
}
