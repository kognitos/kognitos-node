import type { components } from './generated/api.js';

// ---------------------------------------------------------------------------
// Type utility: recursively convert snake_case keys to camelCase
// ---------------------------------------------------------------------------

type SnakeToCamel<S extends string> = S extends `${infer T}_${infer U}`
  ? `${T}${Capitalize<SnakeToCamel<U>>}`
  : S;

export type CamelCaseKeys<T> = T extends readonly (infer U)[]
  ? CamelCaseKeys<U>[]
  : T extends Record<string, unknown>
    ? { [K in keyof T as K extends string ? SnakeToCamel<K> : K]: CamelCaseKeys<T[K]> }
    : T;

// ---------------------------------------------------------------------------
// Schema helpers
// ---------------------------------------------------------------------------

type Schema<K extends keyof components['schemas']> = CamelCaseKeys<components['schemas'][K]>;

// ---------------------------------------------------------------------------
// Core entities
// ---------------------------------------------------------------------------

export type Organization = Schema<'v1Organization'>;
export type Workspace = Schema<'v1Workspace'>;
export type Automation = Schema<'v1Automation'>;
export type AutomationRevision = Schema<'v1AutomationRevision'>;
export type Run = Schema<'v1Run'>;
export type RunState = Schema<'v1RunState'>;
export type RunEvent = Schema<'v1RunEvent'>;
export type Event = Schema<'v1Event'>;
export type BookConnection = Schema<'v1BookConnection'>;

// ---------------------------------------------------------------------------
// Schedules & triggers
// ---------------------------------------------------------------------------

export type AutomationSchedule = Schema<'v1AutomationSchedule'>;
export type AutomationTrigger = Schema<'v1AutomationTrigger'>;

// ---------------------------------------------------------------------------
// Books
// ---------------------------------------------------------------------------

export type BookDescriptor = Schema<'v2BookDescriptor'>;
export type BookProcedureDescriptor = Schema<'v2BookProcedureDescriptor'>;
export type BookConnectionDescriptor = Schema<'v2BookConnectionDescriptor'>;
export type ConceptDescriptor = Schema<'v2ConceptDescriptor'>;
export type TriggerInstance = Schema<'v2TriggerInstance'>;

// ---------------------------------------------------------------------------
// Connections
// ---------------------------------------------------------------------------

export type ConnectionDescriptor = Schema<'v2BookConnectionResponse'>;
export type Discoverable = Schema<'v2Discoverable'>;

// ---------------------------------------------------------------------------
// Files
// ---------------------------------------------------------------------------

export type File = Schema<'v1File'>;

// ---------------------------------------------------------------------------
// Exceptions & Guide entries
// ---------------------------------------------------------------------------

export type Exception = Schema<'v1Exception'>;
export type ExceptionGroup = Schema<'v1ExceptionGroup'>;
export type ExceptionAutomationCount = Schema<'v1ExceptionAutomationCount'>;
export type ExceptionGroupCount = Schema<'v1ExceptionGroupCount'>;
export type GuideEntry = Schema<'v1GuideEntry'>;

// ---------------------------------------------------------------------------
// Users & Roles
// ---------------------------------------------------------------------------

export type UserBasicInfo = Schema<'v1UserBasicInfo'>;
export type UserWithRoles = Schema<'v1UserWithRoles'>;
export type Role = Schema<'v1Role'>;
export type Invitation = Schema<'v1Invitation'>;

// ---------------------------------------------------------------------------
// Values
// ---------------------------------------------------------------------------

export type Value = Schema<'commonV1Value'>;

// ---------------------------------------------------------------------------
// Analytics
// ---------------------------------------------------------------------------

export type AutomationRunAggregate = Schema<'v1AutomationRunAggregateEntry'>;
export type RunAggregateStats = Schema<'v1AutomationRunAggregate'>;
export type DailyRunAggregate = Schema<'v1DailyRunAggregate'>;
export type InsightsResponse = Schema<'dashboardsQueryInsightsResponse'>;
export type MetricResult = Schema<'v1MetricResult'>;

// ---------------------------------------------------------------------------
// Visualization
// ---------------------------------------------------------------------------

export type AutomationVisualization = Schema<'v1AutomationVisualization'>;

// ---------------------------------------------------------------------------
// Execution outputs
// ---------------------------------------------------------------------------

export type ExecutionOutputsResponse = Schema<'v1GetExecutionOutputsResponse'>;
export type ExecutionOutput = Schema<'v1ExecutionOutput'>;

// ---------------------------------------------------------------------------
// Connection usage
// ---------------------------------------------------------------------------

export type AutomationConnectionUsage = Schema<'v1AutomationConnectionUsage'>;

// ---------------------------------------------------------------------------
// Default inputs history
// ---------------------------------------------------------------------------

export type DefaultInputsHistoryEntry = Schema<'v1DefaultInputsHistoryEntry'>;

// ---------------------------------------------------------------------------
// Agent messages
// ---------------------------------------------------------------------------

export type AgentMessage = Schema<'v1AgentMessage'>;

// ---------------------------------------------------------------------------
// Preferences
// ---------------------------------------------------------------------------

export type OrganizationPreferences = Schema<'v1OrganizationPreferences'>;
export type WorkspacePreferences = Schema<'v1WorkspacePreferences'>;

// ---------------------------------------------------------------------------
// Enums
// ---------------------------------------------------------------------------

export type AutomationStage = components['schemas']['v1AutomationStage'];
export type InvocationSource = components['schemas']['v1InvocationSource'];

// ---------------------------------------------------------------------------
// Error type
// ---------------------------------------------------------------------------

export type RpcStatus = Schema<'rpcStatus'>;

// ---------------------------------------------------------------------------
// Re-export raw generated types for advanced use
// ---------------------------------------------------------------------------

export type { components, paths } from './generated/api.js';
