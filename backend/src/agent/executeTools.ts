import type { ToolName } from "../types/index.ts";
import { tools } from "./tools/index.ts";

export async function executeTool(
  name: string,
  args: Record<string, unknown>,
): Promise<string> {
  const tool = tools[name as ToolName];
  if (!tool) {
    return JSON.stringify({ error: `Unknown tool: ${name}` });
  }

  const execute = tool.execute;
  if (!execute) {
    return JSON.stringify({ error: `Tool "${name}" has no execute handler` });
  }

  try {
    const result = await execute(args as never, {
      toolCallId: "",
      messages: [],
      context: args,
    });

    return typeof result === "string" ? result : JSON.stringify(result);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Tool execution failed";
    return JSON.stringify({ error: message });
  }
}
