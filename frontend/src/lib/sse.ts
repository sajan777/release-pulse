/** Reads a Server-Sent Events stream and invokes onEvent for each parsed block. */
export async function readSseStream(
  body: ReadableStream<Uint8Array>,
  onEvent: (event: string, data: unknown) => void,
): Promise<void> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  const emitBlock = (rawBlock: string) => {
    const trimmed = rawBlock.trim();
    if (!trimmed) return;

    let eventName = "message";
    const dataLines: string[] = [];

    for (const line of trimmed.split("\n")) {
      if (line.startsWith("event:")) {
        eventName = line.slice(6).trim();
      } else if (line.startsWith("data:")) {
        dataLines.push(line.slice(5).trim());
      }
    }

    if (dataLines.length === 0) return;

    const rawPayload = dataLines.join("\n");
    try {
      onEvent(eventName, JSON.parse(rawPayload));
    } catch {
      onEvent(eventName, rawPayload);
    }
  };

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true }).replaceAll("\r\n", "\n");
      const blocks = buffer.split("\n\n");
      buffer = blocks.pop() ?? "";

      for (const block of blocks) {
        emitBlock(block);
      }
    }

    buffer += decoder.decode().replaceAll("\r\n", "\n");
    emitBlock(buffer);
  } finally {
    reader.releaseLock();
  }
}
