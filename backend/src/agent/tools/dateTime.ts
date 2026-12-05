import { tool } from "ai";
import { z } from "zod";

export const getDateTime = tool({
  description: "Get Current Date Time",
  inputSchema: z.object({}),
  execute: async () => {
    return new Date().toISOString();
  },
});
