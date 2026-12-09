import { tool } from "ai";
import { z } from "zod";
import { getIndex } from "../../rag/vector-store.ts";

export const searchPastIncidents = tool({
  description: `Search private database and things related to incidents that happened in the past`,
  inputSchema: z.object({
    query: z
      .string()
      .describe(`Natural language query describing what you need to know.`),
  }),
  execute: async ({ query }) => {
    try {
      const index = getIndex();
      const results = await index.query({
        data: query,
        topK: 3,
        includeMetadata: true,
      });

      return {
        results: results.map((r) => ({
          source: r.metadata?.source ?? r.id,
          content: r.metadata?.content ?? "",
          score: r.score,
        })),
      };
    } catch (e) {
      return { error: `oops something bad happened` };
    }
  },
});
