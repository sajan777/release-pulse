import type { ModelMessage } from "ai";
import {
  attachMessageToToolCallLogs,
  createMessage,
  createToolCallLog,
  getThreadMessages,
} from "../db/chatRepository.ts";
import { runAgent } from "./run.ts";

export interface CompletedToolCallSummary {
  logId: string;
  toolName: string;
  inputArgs: Record<string, unknown>;
  outputResult: Record<string, unknown>;
  status: "success" | "error";
  durationMs: number;
}

export interface ChatTurnResult {
  threadId: string;
  userMessageId: string;
  assistantMessageId: string;
  reply: string;
  toolCalls: CompletedToolCallSummary[];
}

function parseToolOutput(raw: string): Record<string, unknown> {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (
      typeof parsed === "object" &&
      parsed !== null &&
      !Array.isArray(parsed)
    ) {
      return parsed as Record<string, unknown>;
    }
    return { value: parsed };
  } catch {
    return { raw };
  }
}

function toConversationHistory(
  rows: Array<{ role: string; content: string }>,
): ModelMessage[] {
  return rows.flatMap((row): ModelMessage[] => {
    if (row.role === "user") return [{ role: "user", content: row.content }];
    if (row.role === "assistant") {
      return [{ role: "assistant", content: row.content }];
    }
    return [];
  });
}

/** Runs a persisted ReleasePulse agent turn and logs tool calls to PostgreSQL. */
export async function runChatTurn(params: {
  threadId: string;
  userMessage: string;
}): Promise<ChatTurnResult> {
  // 1. Load prior messages before inserting the new user message (runAgent appends it)
  const previousRows = await getThreadMessages(params.threadId);
  const conversationHistory = toConversationHistory(previousRows);
  const userMessageRow = await createMessage(
    params.threadId,
    "user",
    params.userMessage,
  );

  // 2. Run the agent and log each finished tool call directly to Postgres
  const toolCalls: CompletedToolCallSummary[] = [];
  let reply = "";

  await runAgent(params.userMessage, conversationHistory, {
    onToken: () => {},
    onToolCallStart: () => {},
    onToolApproval: async () => true,
    onToolCallEnd: async (toolName, rawResult, args = {}, durationMs = 1) => {
      const outputResult = parseToolOutput(rawResult);
      const status = "error" in outputResult ? "error" : "success";

      const log = await createToolCallLog({
        threadId: params.threadId,
        toolName,
        inputArgs: args,
        outputResult,
        status,
        durationMs,
      });

      toolCalls.push({
        logId: log.id,
        toolName,
        inputArgs: args,
        outputResult,
        status,
        durationMs,
      });
    },
    onComplete: (response) => {
      reply = response;
    },
  });

  // 3. Save assistant reply and link the turn's tool logs to it
  const finalReply =
    reply.trim() || "Completed tool checks with no additional text response.";
  const assistantMessageRow = await createMessage(
    params.threadId,
    "assistant",
    finalReply,
  );

  await attachMessageToToolCallLogs(
    toolCalls.map((tc) => tc.logId),
    assistantMessageRow.id,
  );

  return {
    threadId: params.threadId,
    userMessageId: userMessageRow.id,
    assistantMessageId: assistantMessageRow.id,
    reply: finalReply,
    toolCalls,
  };
}
