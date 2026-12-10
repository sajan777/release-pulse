import type { tools } from "../agent/tools/index.ts";

export interface AgentCallbacks {
  onToken: (token: string) => void;
  onToolCallStart: (name: string, args: unknown) => void | Promise<void>;
  onToolCallEnd: (
    name: string,
    result: string,
    args?: Record<string, unknown>,
    durationMs?: number,
  ) => void | Promise<void>;
  onComplete: (response: string) => void;
  onToolApproval: (name: string, args: unknown) => Promise<boolean>;
  onTokenUsage?: (usage: TokenUsageInfo) => void;
}

export interface TokenUsageInfo {
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  contextWindow: number;
  threshold: number;
  percentage: number;
}

export type ToolName = keyof typeof tools;

export interface ToolCallInfo {
  toolCallId: string;
  toolName: string;
  args: Record<string, unknown>;
}

export type ServiceTelemetry = {
  status: "healthy" | "degraded" | "down";
  errorRatePct: number;
  p95LatencyMs: number | null;
  activeRelease: string;
  recentDeploySha: string;
  failingSignal: string | null;
};
export type ServiceMetadata = {
  errorRatePct: number;
  p95LatencyMs: number | null;
  activeRelease: string;
  recentDeploySha: string;
};

export type MessageRole = "user" | "assistant" | "system";
export type ToolCallStatus = "pending" | "success" | "error";

export type TicketStatus = "open" | "resolved";
export type TicketSeverity = "sev1" | "sev2" | "sev3";

export interface ListTicketsParams {
  status?: TicketStatus;
  severity?: TicketSeverity;
  search?: string;
  page: number;
  limit: number;
}

export interface UpdateTicketInput {
  status?: TicketStatus;
  severity?: TicketSeverity;
  title?: string;
  summary?: string;
  recommendedAction?: string;
  assignee?: string;
}
