import type { RequestOptions } from '../http.js';
import type { PaginatedResponse, PaginationParams } from '../pagination.js';
import type {
  Automation,
  AutomationConnectionUsage,
  AutomationRevision,
  AutomationSchedule,
  AutomationStage,
  AutomationTrigger,
  AutomationVisualization,
  BookConnection,
  DefaultInputsHistoryEntry,
  Value,
} from '../types.js';
import { Resource, wsPath, autoPath } from './base.js';

// ---------------------------------------------------------------------------
// Scope interfaces
// ---------------------------------------------------------------------------

export interface AutoScope {
  organizationId: string;
  workspaceId: string;
  automationId: string;
}

// ---------------------------------------------------------------------------
// Operation params
// ---------------------------------------------------------------------------

export interface InvokeParams extends AutoScope {
  stage: AutomationStage;
  inputs?: Record<string, Value>;
}

export interface QueryParams extends AutoScope {
  stage: AutomationStage;
}

export interface AddConnectionsParams extends AutoScope {
  connections: Record<string, BookConnection>;
  stage?: AutomationStage;
}

export interface RemoveConnectionsParams extends AutoScope {
  removals: Array<{ connectionId: string; connectionAlias: string }>;
}

export interface SwitchConnectionsParams extends AutoScope {
  switches: Array<{ oldConnectionId: string; newConnectionId: string; connectionAlias: string }>;
}

export interface ConnectionUsageParams {
  organizationId: string;
  workspaceId: string;
  connectionIds: string[];
}

export interface TraceConnectionUsageParams {
  organizationId: string;
  workspaceId: string;
  connectionId: string;
}

export interface DeleteConnectionParams {
  organizationId: string;
  workspaceId: string;
  connectionId: string;
}

export interface CreateScheduleParams extends AutoScope {
  schedule: Partial<AutomationSchedule>;
}

export interface UpdateScheduleParams extends AutoScope {
  schedule: Partial<AutomationSchedule>;
}

export interface CreateTriggerParams extends AutoScope {
  trigger: Partial<AutomationTrigger>;
}

export interface RevisionScope extends AutoScope {
  revisionId: string;
}

// ---------------------------------------------------------------------------
// Response types
// ---------------------------------------------------------------------------

export interface InvokeResponse {
  runId?: string;
}

export interface ExtractConnectionsResponse {
  connections?: Array<{
    book?: string;
    bookVersion?: string;
    connectionAlias?: string;
    connectionId?: string;
  }>;
}

export interface ConnectionUsageResponse {
  connectionCounts?: Record<string, number>;
}

export interface TraceConnectionUsageResponse {
  automations?: AutomationConnectionUsage[];
}

// ---------------------------------------------------------------------------
// Resource
// ---------------------------------------------------------------------------

export class Automations extends Resource {
  // --- CRUD ---

  async list(
    params: { organizationId: string; workspaceId: string } & PaginationParams,
    opts?: RequestOptions,
  ): Promise<PaginatedResponse<Automation>> {
    return this.paginatedGet<Automation>(
      `${wsPath(params.organizationId, params.workspaceId)}/automations`,
      'automations',
      params,
      opts,
    );
  }

  async get(params: AutoScope, opts?: RequestOptions): Promise<Automation> {
    return this.client.get<Automation>(
      autoPath(params.organizationId, params.workspaceId, params.automationId),
      undefined,
      opts,
    );
  }

  async query(params: QueryParams, opts?: RequestOptions): Promise<Automation> {
    return this.client.get<Automation>(
      `${autoPath(params.organizationId, params.workspaceId, params.automationId)}:query`,
      { stage: params.stage },
      opts,
    );
  }

  async invoke(params: InvokeParams, opts?: RequestOptions): Promise<InvokeResponse> {
    return this.client.post<InvokeResponse>(
      `${autoPath(params.organizationId, params.workspaceId, params.automationId)}:invoke`,
      { stage: params.stage, inputs: params.inputs },
      undefined,
      opts,
    );
  }

  // --- Revisions ---

  async listRevisions(
    params: AutoScope & PaginationParams,
    opts?: RequestOptions,
  ): Promise<PaginatedResponse<AutomationRevision>> {
    return this.paginatedGet<AutomationRevision>(
      `${autoPath(params.organizationId, params.workspaceId, params.automationId)}/revisions`,
      'revisions',
      params,
      opts,
    );
  }

  async getRevision(params: RevisionScope, opts?: RequestOptions): Promise<AutomationRevision> {
    return this.client.get<AutomationRevision>(
      `${autoPath(params.organizationId, params.workspaceId, params.automationId)}/revisions/${encodeURIComponent(params.revisionId)}`,
      undefined,
      opts,
    );
  }

  // --- Visualization ---

  async getVisualization(params: AutoScope, opts?: RequestOptions): Promise<AutomationVisualization> {
    return this.client.get<AutomationVisualization>(
      `${autoPath(params.organizationId, params.workspaceId, params.automationId)}/visualization`,
      undefined,
      opts,
    );
  }

  // --- Connections ---

  async addConnections(params: AddConnectionsParams, opts?: RequestOptions): Promise<Automation> {
    return this.client.post<Automation>(
      `${autoPath(params.organizationId, params.workspaceId, params.automationId)}:addConnections`,
      { connections: params.connections, stage: params.stage },
      undefined,
      opts,
    );
  }

  async removeConnections(params: RemoveConnectionsParams, opts?: RequestOptions): Promise<Automation> {
    return this.client.post<Automation>(
      `${autoPath(params.organizationId, params.workspaceId, params.automationId)}:removeConnections`,
      { removals: params.removals },
      undefined,
      opts,
    );
  }

  async switchConnections(params: SwitchConnectionsParams, opts?: RequestOptions): Promise<Automation> {
    return this.client.post<Automation>(
      `${autoPath(params.organizationId, params.workspaceId, params.automationId)}:switchConnections`,
      { switches: params.switches },
      undefined,
      opts,
    );
  }

  async upgradeConnections(params: AutoScope, opts?: RequestOptions): Promise<Automation> {
    return this.client.post<Automation>(
      `${autoPath(params.organizationId, params.workspaceId, params.automationId)}:upgradeConnections`,
      { upgrades: [] },
      undefined,
      opts,
    );
  }

  async extractCodeConnections(
    params: AutoScope,
    opts?: RequestOptions,
  ): Promise<ExtractConnectionsResponse> {
    return this.client.get<ExtractConnectionsResponse>(
      `${autoPath(params.organizationId, params.workspaceId, params.automationId)}:extractCodeConnections`,
      undefined,
      opts,
    );
  }

  async countConnectionUsage(
    params: ConnectionUsageParams,
    opts?: RequestOptions,
  ): Promise<ConnectionUsageResponse> {
    return this.client.post<ConnectionUsageResponse>(
      `${wsPath(params.organizationId, params.workspaceId)}/automations:countConnectionUsage`,
      { connectionIds: params.connectionIds },
      undefined,
      opts,
    );
  }

  async traceConnectionUsage(
    params: TraceConnectionUsageParams,
    opts?: RequestOptions,
  ): Promise<TraceConnectionUsageResponse> {
    return this.client.post<TraceConnectionUsageResponse>(
      `${wsPath(params.organizationId, params.workspaceId)}/automations:traceConnectionUsage`,
      { connectionId: params.connectionId },
      undefined,
      opts,
    );
  }

  async deleteConnection(params: DeleteConnectionParams, opts?: RequestOptions): Promise<void> {
    await this.client.delete(
      `${wsPath(params.organizationId, params.workspaceId)}/automations:deleteConnection`,
      { connectionId: params.connectionId },
      opts,
    );
  }

  // --- Schedule ---

  async getSchedule(params: AutoScope, opts?: RequestOptions): Promise<AutomationSchedule> {
    return this.client.get<AutomationSchedule>(
      `${autoPath(params.organizationId, params.workspaceId, params.automationId)}/schedule`,
      undefined,
      opts,
    );
  }

  async createSchedule(params: CreateScheduleParams, opts?: RequestOptions): Promise<AutomationSchedule> {
    return this.client.post<AutomationSchedule>(
      `${autoPath(params.organizationId, params.workspaceId, params.automationId)}/schedule`,
      params.schedule,
      undefined,
      opts,
    );
  }

  async updateSchedule(params: UpdateScheduleParams, opts?: RequestOptions): Promise<AutomationSchedule> {
    return this.client.patch<AutomationSchedule>(
      `${autoPath(params.organizationId, params.workspaceId, params.automationId)}/schedule`,
      params.schedule,
      opts,
    );
  }

  async deleteSchedule(params: AutoScope, opts?: RequestOptions): Promise<void> {
    await this.client.delete(
      `${autoPath(params.organizationId, params.workspaceId, params.automationId)}/schedule`,
      undefined,
      opts,
    );
  }

  async enableSchedule(params: AutoScope, opts?: RequestOptions): Promise<AutomationSchedule> {
    return this.client.post<AutomationSchedule>(
      `${autoPath(params.organizationId, params.workspaceId, params.automationId)}:enableAutomationSchedule`,
      {},
      undefined,
      opts,
    );
  }

  async disableSchedule(params: AutoScope, opts?: RequestOptions): Promise<AutomationSchedule> {
    return this.client.post<AutomationSchedule>(
      `${autoPath(params.organizationId, params.workspaceId, params.automationId)}:disableAutomationSchedule`,
      {},
      undefined,
      opts,
    );
  }

  // --- Triggers ---

  async listTriggers(
    params: AutoScope,
    opts?: RequestOptions,
  ): Promise<{ automationTriggers: AutomationTrigger[] }> {
    const data = await this.client.get<{ automationTriggers?: AutomationTrigger[] }>(
      `${autoPath(params.organizationId, params.workspaceId, params.automationId)}/triggers`,
      undefined,
      opts,
    );
    return { automationTriggers: data.automationTriggers ?? [] };
  }

  async createTrigger(params: CreateTriggerParams, opts?: RequestOptions): Promise<AutomationTrigger> {
    return this.client.post<AutomationTrigger>(
      `${autoPath(params.organizationId, params.workspaceId, params.automationId)}/triggers`,
      params.trigger,
      undefined,
      opts,
    );
  }

  // --- Default Inputs History ---

  async listDefaultInputsHistory(
    params: AutoScope & PaginationParams,
    opts?: RequestOptions,
  ): Promise<PaginatedResponse<DefaultInputsHistoryEntry>> {
    return this.paginatedGet<DefaultInputsHistoryEntry>(
      `${autoPath(params.organizationId, params.workspaceId, params.automationId)}:listDefaultInputsHistory`,
      'defaultInputsHistoryEntries',
      params,
      opts,
    );
  }
}
