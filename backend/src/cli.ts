import { stdin as input, stdout as output } from "node:process";
import readline from "node:readline/promises";
import type { ModelMessage } from "ai";
import { runAgent } from "./agent/run.ts";

const rl = readline.createInterface({ input, output });
let history: ModelMessage[] = [];
let isClosed = false;

rl.on("close", () => {
  isClosed = true;
});

console.log("ReleasePulse CLI ready. Type 'exit' to quit.\n");

try {
  while (!isClosed) {
    let userMessage: string;
    try {
      userMessage = (await rl.question("You > ")).trim();
    } catch {
      break;
    }

    if (!userMessage) continue;
    if (userMessage === "exit" || userMessage === "quit") break;

    process.stdout.write("Agent > ");
    const updatedMessages = (await runAgent(userMessage, history, {
      onToken: (token) => process.stdout.write(token),
      onToolCallStart: (name, args) =>
        console.log(`\n[tool start] ${name} ${JSON.stringify(args)}`),
      onToolCallEnd: (name, result) =>
        console.log(`[tool end]   ${name} -> ${result}`),
      onComplete: () => console.log("\n"),
      onToolApproval: async () => true,
    })) as ModelMessage[];

    history = updatedMessages.filter((msg) => msg.role !== "system");
  }
} finally {
  rl.close();
}
