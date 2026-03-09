import type { RequestOptions } from '../http.js';
import type { PaginatedResponse, PaginationParams } from '../pagination.js';
import type {
  Exception,
  ExceptionAutomationCount,
  ExceptionGroup,
  ExceptionGroupCount,
  ExecutionOutputsResponse,
  GuideEntry,
} from '../types.js';
import { Resource, wsPath, autoPath } from './base.js';

export interface ExScope {
  organizationId: string;
  workspaceId: string;
}

export interface ExceptionScope extends ExScope {
  exceptionId: string;
}

export interface GuideEntryScope extends ExScope {
  automationId: string;
}

export interface GuideEntryItemScope extends GuideEntryScope {
  guideEntryId: string;
}

export interface ExecutionOutputsScope extends ExScope {
  executionId: string;
}

export class Exceptions extends Resource {
  async list(
    params: ExScope & PaginationParams,
    opts?: RequestOptions,
  ): Promise<PaginatedResponse<Exception>> {
    return this.paginatedGet<Exception>(
      `${wsPath(params.organizationId, params.workspaceId)}/exceptions`,
      'exceptions',
      params,
      opts,
    );
  }

  async get(params: ExceptionScope, opts?: RequestOptions): Promise<Exception> {
    return this.client.get<Exception>(
      `${wsPath(params.organizationId, params.workspaceId)}/exceptions/${encodeURIComponent(params.exceptionId)}`,
      undefined,
      opts,
    );
  }

  async listGroups(
    params: ExScope & PaginationParams,
    opts?: RequestOptions,
  ): Promise<PaginatedResponse<ExceptionGroup>> {
    return this.paginatedGet<ExceptionGroup>(
      `${wsPath(params.organizationId, params.workspaceId)}/exceptionGroups`,
      'groups',
      params,
      opts,
    );
  }

  async countByAutomation(
    params: ExScope & PaginationParams,
    opts?: RequestOptions,
  ): Promise<PaginatedResponse<ExceptionAutomationCount>> {
    return this.paginatedGet<ExceptionAutomationCount>(
      `${wsPath(params.organizationId, params.workspaceId)}/exceptions:countByAutomation`,
      'automationCounts',
      params,
      opts,
    );
  }

  async countByGroup(
    params: ExScope & PaginationParams,
    opts?: RequestOptions,
  ): Promise<PaginatedResponse<ExceptionGroupCount>> {
    return this.paginatedGet<ExceptionGroupCount>(
      `${wsPath(params.organizationId, params.workspaceId)}/exceptions:countByGroup`,
      'groupCounts',
      params,
      opts,
    );
  }

  async listGuideEntries(
    params: GuideEntryScope & PaginationParams,
    opts?: RequestOptions,
  ): Promise<PaginatedResponse<GuideEntry>> {
    return this.paginatedGet<GuideEntry>(
      `${autoPath(params.organizationId, params.workspaceId, params.automationId)}/guideEntries`,
      'guideEntries',
      params,
      opts,
    );
  }

  async getGuideEntry(params: GuideEntryItemScope, opts?: RequestOptions): Promise<GuideEntry> {
    return this.client.get<GuideEntry>(
      `${autoPath(params.organizationId, params.workspaceId, params.automationId)}/guideEntries/${encodeURIComponent(params.guideEntryId)}`,
      undefined,
      opts,
    );
  }

  async getExecutionOutputs(
    params: ExecutionOutputsScope,
    opts?: RequestOptions,
  ): Promise<ExecutionOutputsResponse> {
    return this.client.get<ExecutionOutputsResponse>(
      `${wsPath(params.organizationId, params.workspaceId)}/executions/${encodeURIComponent(params.executionId)}/outputs`,
      undefined,
      opts,
    );
  }
}
