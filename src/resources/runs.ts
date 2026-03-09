import type { RequestOptions } from '../http.js';
import type { PaginatedResponse, PaginationParams } from '../pagination.js';
import type { AutomationRunAggregate, DailyRunAggregate, Run, RunEvent } from '../types.js';
import { Resource, autoPath, runPath, wsPath } from './base.js';

export interface RunScope {
  organizationId: string;
  workspaceId: string;
  automationId: string;
  runId: string;
}

export interface PauseRunParams extends RunScope {
  reason: string;
}

export interface WsScope {
  organizationId: string;
  workspaceId: string;
}

export interface DailyAggregatesParams extends WsScope {
  startDate?: { year: number; month: number; day: number };
  endDate?: { year: number; month: number; day: number };
  timeZone?: string;
  filter?: string;
}

export interface RunAggregatesResponse {
  automationRunAggregates: AutomationRunAggregate[];
}

export interface DailyAggregatesResponse {
  dailyRunAggregates: DailyRunAggregate[];
}

export class Runs extends Resource {
  async list(
    params: { organizationId: string; workspaceId: string; automationId: string } & PaginationParams,
    opts?: RequestOptions,
  ): Promise<PaginatedResponse<Run>> {
    return this.paginatedGet<Run>(
      `${autoPath(params.organizationId, params.workspaceId, params.automationId)}/runs`,
      'runs',
      params,
      opts,
    );
  }

  async get(params: RunScope, opts?: RequestOptions): Promise<Run> {
    return this.client.get<Run>(
      runPath(params.organizationId, params.workspaceId, params.automationId, params.runId),
      undefined,
      opts,
    );
  }

  async pause(params: PauseRunParams, opts?: RequestOptions): Promise<Run> {
    return this.client.post<Run>(
      `${runPath(params.organizationId, params.workspaceId, params.automationId, params.runId)}:pause`,
      { reason: params.reason },
      undefined,
      opts,
    );
  }

  async continue(params: RunScope, opts?: RequestOptions): Promise<Run> {
    return this.client.post<Run>(
      `${runPath(params.organizationId, params.workspaceId, params.automationId, params.runId)}:continue`,
      {},
      undefined,
      opts,
    );
  }

  async listEvents(
    params: RunScope & PaginationParams,
    opts?: RequestOptions,
  ): Promise<PaginatedResponse<RunEvent>> {
    return this.paginatedGet<RunEvent>(
      `${runPath(params.organizationId, params.workspaceId, params.automationId, params.runId)}/events`,
      'events',
      params,
      opts,
    );
  }

  async getAggregates(params: WsScope, opts?: RequestOptions): Promise<RunAggregatesResponse> {
    const data = await this.client.get<{ automationRunAggregates?: AutomationRunAggregate[] }>(
      `${wsPath(params.organizationId, params.workspaceId)}:automationRunAggregates`,
      undefined,
      opts,
    );
    return { automationRunAggregates: data.automationRunAggregates ?? [] };
  }

  async getDailyAggregates(
    params: DailyAggregatesParams,
    opts?: RequestOptions,
  ): Promise<DailyAggregatesResponse> {
    const query: Record<string, unknown> = {
      timeZone: params.timeZone ?? 'UTC',
      filter: params.filter,
    };
    if (params.startDate) {
      query['startDate.year'] = params.startDate.year;
      query['startDate.month'] = params.startDate.month;
      query['startDate.day'] = params.startDate.day;
    }
    if (params.endDate) {
      query['endDate.year'] = params.endDate.year;
      query['endDate.month'] = params.endDate.month;
      query['endDate.day'] = params.endDate.day;
    }
    const data = await this.client.get<{ dailyRunAggregates?: DailyRunAggregate[] }>(
      `${wsPath(params.organizationId, params.workspaceId)}:dailyRunAggregates`,
      query,
      opts,
    );
    return { dailyRunAggregates: data.dailyRunAggregates ?? [] };
  }
}
