import type { RequestOptions } from '../http.js';
import type { PaginatedResponse, PaginationParams } from '../pagination.js';
import type { TriggerInstance } from '../types.js';
import { Resource, wsPath } from './base.js';

export interface TriggerScope {
  organizationId: string;
  workspaceId: string;
}

export interface AddTriggerAutomationParams extends TriggerScope {
  triggerInstanceId: string;
  automationIds: string[];
}

export interface AddTriggerAutomationResponse {
  triggerInstance?: TriggerInstance;
}

export class Triggers extends Resource {
  async list(
    params: TriggerScope & PaginationParams,
    opts?: RequestOptions,
  ): Promise<PaginatedResponse<TriggerInstance>> {
    return this.paginatedGet<TriggerInstance>(
      `${wsPath(params.organizationId, params.workspaceId)}/triggers`,
      'triggerInstances',
      params,
      opts,
    );
  }

  async addAutomations(
    params: AddTriggerAutomationParams,
    opts?: RequestOptions,
  ): Promise<AddTriggerAutomationResponse> {
    return this.client.post<AddTriggerAutomationResponse>(
      `${wsPath(params.organizationId, params.workspaceId)}/triggers/${encodeURIComponent(params.triggerInstanceId)}/automations`,
      { automationIds: params.automationIds },
      undefined,
      opts,
    );
  }
}
