import { generateText, streamText, type ModelMessage } from "ai";
import { createGoogleGenerativeAI } from "@ai-sdk/google";

import { SYSTEM_PROMPT } from "./system/prompt.ts";
import env from "../env.ts";
import type { AgentCallbacks, ToolCallInfo } from "../types/index.ts";
import { tools } from "./tools/index.ts";
import { executeTool } from "./executeTools.ts";

const MAX_AGENT_ITERATIONS = 8;

const google = createGoogleGenerativeAI({
  apiKey: env.GEMINI_API_KEY,
});

export async function runAgent(
  userMessage: string,
  conversationHistory: ModelMessage[] = [],
  callbacks?: AgentCallbacks,
  abortSignal?: AbortSignal,
): Promise<ModelMessage[]> {
  const messages: ModelMessage[] = [
    ...conversationHistory,
    { role: "user", content: userMessage },
  ];

  let fullResponse = "";
  let iterations = 0;

  while (iterations < MAX_AGENT_ITERATIONS) {
    if (abortSignal?.aborted) break;

    iterations += 1;
    const result = streamText({
      model: google(env.GEMINI_MODEL),
      messages,
      tools,
      instructions: SYSTEM_PROMPT,
      telemetry: {
        isEnabled: true,
      },
      abortSignal,
    });

    const toolCalls: ToolCallInfo[] = [];
    let currentText = "";
    let streamError: Error | null = null;

    try {
      for await (const chunk of result.stream) {
        if (abortSignal?.aborted) break;
        if (chunk.type === "text-delta") {
          currentText += chunk.text;
          callbacks?.onToken(chunk.text);
        }
        if (chunk.type === "tool-call") {
          const input = "input" in chunk ? chunk.input : {};
          toolCalls.push({
            toolCallId: chunk.toolCallId,
            toolName: chunk.toolName,
            args: input as Record<string, unknown>,
          });
          await callbacks?.onToolCallStart(chunk.toolName, input);
        }
      }
    } catch (error) {
      if (abortSignal?.aborted) break;
      streamError = error as Error;
      if (
        !currentText &&
        !streamError.message.includes("No output generated")
      ) {
        throw streamError;
      }
    }

    fullResponse += currentText;

    if (abortSignal?.aborted) break;

    if (streamError && !currentText) {
      fullResponse = "Unable to generate a response. Try again?";
      callbacks?.onToken(fullResponse);
      break;
    }

    const finishReason = await result.finishReason;
    if (finishReason !== "tool-calls" || toolCalls.length === 0) {
      const responseMessage = await result.responseMessages;
      messages.push(...responseMessage);
      break;
    }

    const responseMessage = await result.responseMessages;
    messages.push(...responseMessage);

    for (const tc of toolCalls) {
      const startedAt = performance.now();
      const result = await executeTool(tc.toolName, tc.args);
      const durationMs = Math.max(1, Math.round(performance.now() - startedAt));
      await callbacks?.onToolCallEnd(tc.toolName, result, tc.args, durationMs);

      messages.push({
        role: "tool",
        content: [
          {
            type: "tool-result",
            toolCallId: tc.toolCallId,
            toolName: tc.toolName,
            output: {
              type: "text",
              value: result,
            },
          },
        ],
      });
    }
  }

  callbacks?.onComplete(fullResponse);
  return messages;
}
