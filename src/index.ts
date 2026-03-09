// ---------------------------------------------------------------------------
// kognitos — Kognitos Node.js / TypeScript SDK
// ---------------------------------------------------------------------------

export { Kognitos, type KognitosConfig } from './kognitos.js';

// Errors
export {
  KognitosError,
  ApiError,
  AuthenticationError,
  NotFoundError,
  RateLimitError,
  ConnectionError,
  TimeoutError,
} from './errors.js';

// HTTP
export { VERSION } from './http.js';
export type { Region, Env, RequestOptions, RetryConfig, HttpClientConfig } from './http.js';

// Pagination
export type { PaginationParams, PaginatedResponse, Page, FetchPage, NextPageFn } from './pagination.js';
export { autoPaginate, collectAll } from './pagination.js';

// Streaming
export type { StreamOptions } from './streaming.js';

// Case conversion utilities
export { snakeToCamel, camelToSnake, convertKeysToCamelCase, convertKeysToSnakeCase } from './case.js';

// Types — all entity types
export type {
  // Core
  Organization,
  Workspace,
  Automation,
  AutomationRevision,
  Run,
  RunState,
  RunEvent,
  Event,
  BookConnection,
  // Schedules & triggers
  AutomationSchedule,
  AutomationTrigger,
  // Books
  BookDescriptor,
  BookProcedureDescriptor,
  BookConnectionDescriptor,
  ConceptDescriptor,
  TriggerInstance,
  // Connections
  ConnectionDescriptor,
  Discoverable,
  // Files
  File,
  // Exceptions
  Exception,
  ExceptionGroup,
  ExceptionAutomationCount,
  ExceptionGroupCount,
  GuideEntry,
  // Users & Roles
  UserBasicInfo,
  UserWithRoles,
  Role,
  Invitation,
  // Values
  Value,
  // Analytics
  AutomationRunAggregate,
  DailyRunAggregate,
  InsightsResponse,
  MetricResult,
  // Visualization
  AutomationVisualization,
  // Execution
  ExecutionOutputsResponse,
  ExecutionOutput,
  AutomationConnectionUsage,
  DefaultInputsHistoryEntry,
  // Agent
  AgentMessage,
  // Preferences
  OrganizationPreferences,
  WorkspacePreferences,
  // Enums
  AutomationStage,
  InvocationSource,
  // Error
  RpcStatus,
  // Utility
  CamelCaseKeys,
  // Raw generated types
  components,
  paths,
} from './types.js';

// Resource param/response types
export type {
  OrgScope,
  OrgUserScope,
  OrgInvitationScope,
  CountWorkspaceUsersParams,
  CountWorkspaceUsersResponse,
} from './resources/organizations.js';
export type { WsScope } from './resources/workspaces.js';
export type {
  AutoScope,
  InvokeParams,
  QueryParams,
  AddConnectionsParams,
  RemoveConnectionsParams,
  SwitchConnectionsParams,
  ConnectionUsageParams,
  TraceConnectionUsageParams,
  DeleteConnectionParams,
  CreateScheduleParams,
  UpdateScheduleParams,
  CreateTriggerParams,
  RevisionScope,
  InvokeResponse,
  ExtractConnectionsResponse,
  ConnectionUsageResponse,
  TraceConnectionUsageResponse,
} from './resources/automations.js';
export type {
  RunScope,
  PauseRunParams,
  DailyAggregatesParams,
  RunAggregatesResponse,
  DailyAggregatesResponse,
} from './resources/runs.js';
export type { AgentScope, AgentEventScope, SendEventParams, StreamEventsParams } from './resources/agents.js';
export type {
  BookScope,
  WsBookScope,
  WsBookConnectionScope,
  SearchBookMatch,
  SearchConceptMatch,
  SearchProcedureMatch,
} from './resources/books.js';
export type {
  ConnScope,
  ConnTriggerScope,
  SearchProceduresParams,
  UserInfoResponse,
} from './resources/connections.js';
export type {
  FileScope,
  UploadFileParams,
  GenerateUploadUrlParams,
  GenerateUploadUrlResponse,
  GenerateDownloadUrlResponse,
  FileUploadResponse,
} from './resources/files.js';
export type {
  ExScope,
  ExceptionScope,
  GuideEntryScope,
  GuideEntryItemScope,
  ExecutionOutputsScope,
} from './resources/exceptions.js';
export type {
  TriggerScope,
  AddTriggerAutomationParams,
  AddTriggerAutomationResponse,
} from './resources/triggers.js';
export type {
  QueryInsightsParams,
  QueryAutomationEstimatesParams,
  AutomationEstimatesResponse,
  QueryMetricsParams,
  QueryMetricsResponse,
  ConfigureEstimatesParams,
  ConfigureEstimatesResponse,
} from './resources/analytics.js';

// Default export
export { Kognitos as default } from './kognitos.js';
