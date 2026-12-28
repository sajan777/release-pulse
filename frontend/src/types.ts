export interface ServiceItem {
  serviceName: string;
  environment: string;
}

export interface ServicesApiResponse {
  ok: boolean;
  services?: ServiceItem[];
  error?: string;
}

export interface ToolCallSummary {
  logId: string;
  toolName: string;
  inputArgs: Record<string, unknown>;
  outputResult: Record<string, unknown>;
  status: "success" | "error";
  durationMs: number;
}

export interface ChatApiResponse {
  ok: boolean;
  database?: string;
  threadId?: string;
  userMessageId?: string;
  assistantMessageId?: string;
  reply?: string;
  toolCalls?: ToolCallSummary[];
  error?: string;
}

export interface ChatEntry {
  id: string;
  role: "user" | "assistant";
  content: string;
  toolCalls?: ToolCallSummary[];
}

export type TicketStatus = "open" | "resolved";
export type TicketSeverity = "sev1" | "sev2" | "sev3";

export interface ActionTicket {
  id: string;
  ticketCode: string;
  serviceName: string;
  title: string;
  severity: TicketSeverity;
  status: TicketStatus;
  summary: string;
  recommendedAction: string;
  assignee: string;
  createdAt: string;
}

export interface TicketsApiResponse {
  ok: boolean;
  items: ActionTicket[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  error?: string;
}

export interface ThreadItem {
  id: string;
  title: string;
  createdAt: string;
}

export interface ThreadsApiResponse {
  ok: boolean;
  threads: ThreadItem[];
  hasMore: boolean;
  nextCursor: string | null;
  error?: string;
}

export interface ThreadDetailMessage {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  createdAt: string;
}

export interface ThreadDetailToolLog {
  id: string;
  messageId: string | null;
  toolName: string;
  inputArgs: Record<string, unknown>;
  outputResult: Record<string, unknown> | null;
  status: "pending" | "success" | "error";
  durationMs: number | null;
}

export interface ThreadDetailApiResponse {
  ok: boolean;
  thread: ThreadItem;
  messages: ThreadDetailMessage[];
  toolCallLogs: ThreadDetailToolLog[];
  error?: string;
}
