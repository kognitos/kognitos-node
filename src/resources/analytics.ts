import type { RequestOptions } from '../http.js';
import type { InsightsResponse, MetricResult } from '../types.js';
import { Resource, orgPath, wsPath } from './base.js';

export interface QueryInsightsParams {
  organizationId: string;
  startTime: string;
  endTime: string;
  timeZone?: string;
}

export interface QueryAutomationEstimatesParams {
  organizationId: string;
}

export interface AutomationEstimatesResponse {
  estimates?: Array<{
    automationId?: string;
    estimatedTimeSavedSeconds?: number;
    estimatedCostSaved?: number;
  }>;
}

export interface QueryMetricsParams {
  organizationId: string;
  metricNames?: string[];
  startTime?: string;
  endTime?: string;
}

export interface QueryMetricsResponse {
  results: MetricResult[];
  nextPageToken?: string;
}

export interface ConfigureEstimatesParams {
  organizationId: string;
  workspaceId: string;
  body: Record<string, unknown>;
}

export interface ConfigureEstimatesResponse {
  automationEstimates?: Array<Record<string, unknown>>;
}

export class Analytics extends Resource {
  async queryInsights(params: QueryInsightsParams, opts?: RequestOptions): Promise<InsightsResponse> {
    return this.client.get<InsightsResponse>(
      `${orgPath(params.organizationId)}/dashboards:queryInsights`,
      {
        'timeWindow.startTime': params.startTime,
        'timeWindow.endTime': params.endTime,
        'timeWindow.timeZone': params.timeZone,
      },
      opts,
    );
  }

  async queryAutomationEstimates(
    params: QueryAutomationEstimatesParams,
    opts?: RequestOptions,
  ): Promise<AutomationEstimatesResponse> {
    return this.client.get<AutomationEstimatesResponse>(
      `${orgPath(params.organizationId)}/dashboards:queryAutomationEstimates`,
      undefined,
      opts,
    );
  }

  async queryMetrics(params: QueryMetricsParams, opts?: RequestOptions): Promise<QueryMetricsResponse> {
    const data = await this.client.get<{ results?: MetricResult[]; nextPageToken?: string }>(
      `${orgPath(params.organizationId)}/metrics:query`,
      {
        metricNames: params.metricNames?.join(','),
        startTime: params.startTime,
        endTime: params.endTime,
      },
      opts,
    );
    return { results: data.results ?? [], nextPageToken: data.nextPageToken };
  }

  async configureAutomationEstimates(
    params: ConfigureEstimatesParams,
    opts?: RequestOptions,
  ): Promise<ConfigureEstimatesResponse> {
    return this.client.post<ConfigureEstimatesResponse>(
      `${wsPath(params.organizationId, params.workspaceId)}/dashboards:configureAutomationEstimates`,
      params.body,
      undefined,
      opts,
    );
  }
}
