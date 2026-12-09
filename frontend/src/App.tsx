import { type FormEvent, useEffect, useState } from "react";

interface ServiceItem {
  serviceName: string;
  environment: string;
}

interface ServicesApiResponse {
  ok: boolean;
  services?: ServiceItem[];
  error?: string;
}

interface ToolCallSummary {
  logId: string;
  toolName: string;
  inputArgs: Record<string, unknown>;
  outputResult: Record<string, unknown>;
  status: "success" | "error";
  durationMs: number;
}

interface ChatApiResponse {
  ok: boolean;
  database?: string;
  threadId?: string;
  userMessageId?: string;
  assistantMessageId?: string;
  reply?: string;
  toolCalls?: ToolCallSummary[];
  error?: string;
}

interface ChatEntry {
  id: string;
  role: "user" | "assistant";
  content: string;
  toolCalls?: ToolCallSummary[];
}

const API_BASE = import.meta.env.VITE_API_URL ?? "";

const STATUS_BADGE_STYLES: Record<string, string> = {
  healthy: "border-emerald-800 bg-emerald-950/60 text-emerald-300",
  degraded: "border-amber-800 bg-amber-950/60 text-amber-300",
  down: "border-red-800 bg-red-950/60 text-red-300",
  unknown: "border-zinc-700 bg-zinc-900 text-zinc-400",
};

export default function App() {
  const [backendStatus, setBackendStatus] = useState<string>("checking...");
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [serviceStatuses, setServiceStatuses] = useState<
    Record<string, string>
  >({});
  const [threadId, setThreadId] = useState<string | null>(null);
  const [chatHistory, setChatHistory] = useState<ChatEntry[]>([]);
  const [message, setMessage] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/api/chat`)
      .then((res) => res.json() as Promise<ChatApiResponse>)
      .then((data) => {
        setBackendStatus(
          data.ok ? `connected (db: ${data.database})` : "error",
        );
      })
      .catch(() => setBackendStatus("unreachable"));

    fetch(`${API_BASE}/api/services`)
      .then((res) => res.json() as Promise<ServicesApiResponse>)
      .then((data) => {
        if (data.ok && data.services) {
          setServices(data.services);
        }
      })
      .catch(() => {});
  }, []);

  function syncServiceStatuses(toolCalls: ToolCallSummary[] = []) {
    const updates: Record<string, string> = {};

    for (const call of toolCalls) {
      if (call.toolName !== "fetchServiceHealth") continue;
      const name = call.outputResult.serviceName;
      const status = call.outputResult.status;
      if (typeof name === "string" && typeof status === "string") {
        updates[name] = status;
      }
    }

    if (Object.keys(updates).length > 0) {
      setServiceStatuses((prev) => ({ ...prev, ...updates }));
    }
  }

  async function sendPrompt(promptText: string) {
    const trimmed = promptText.trim();
    if (!trimmed || loading) return;

    setLoading(true);
    setError(null);

    const tempUserId = crypto.randomUUID();
    setChatHistory((prev) => [
      ...prev,
      { id: tempUserId, role: "user", content: trimmed },
    ]);

    try {
      const res = await fetch(`${API_BASE}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: trimmed,
          ...(threadId ? { threadId } : {}),
        }),
      });
      const data = (await res.json()) as ChatApiResponse;

      if (!res.ok || !data.ok) {
        setError(data.error ?? "Request failed");
      } else {
        if (data.threadId) {
          setThreadId(data.threadId);
        }
        syncServiceStatuses(data.toolCalls);
        setChatHistory((prev) => [
          ...prev,
          {
            id: data.assistantMessageId ?? crypto.randomUUID(),
            role: "assistant",
            content: data.reply ?? "",
            toolCalls: data.toolCalls,
          },
        ]);
        setMessage("");
      }
    } catch {
      setError("Could not reach Express backend on port 3001");
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void sendPrompt(message);
  }

  function handleServiceClick(service: ServiceItem) {
    if (loading) return;
    const prompt = `Check ${service.serviceName} health in ${service.environment}`;
    setMessage(prompt);
    void sendPrompt(prompt);
  }

  function handleNewThread() {
    setThreadId(null);
    setChatHistory([]);
    setError(null);
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col gap-6 px-6 py-10">
      <header className="flex items-center justify-between border-b border-zinc-800 pb-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">ReleasePulse</h1>
          <p className="text-sm text-zinc-400">
            AI Incident &amp; Release Copilot
          </p>
        </div>
        <div className="flex items-center gap-2">
          {threadId && (
            <button
              type="button"
              onClick={handleNewThread}
              disabled={loading}
              className="rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1 text-xs text-zinc-300 transition hover:border-zinc-700 hover:text-zinc-100 disabled:opacity-50"
            >
              New Thread
            </button>
          )}
          <span className="rounded-full border border-zinc-800 bg-zinc-900 px-3 py-1 text-xs text-zinc-300">
            Backend: {backendStatus}
          </span>
        </div>
      </header>

      <section className="overflow-hidden rounded-lg border border-zinc-800 bg-zinc-900/40">
        <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-2.5">
          <h2 className="text-xs font-medium uppercase tracking-wider text-zinc-400">
            Monitored Services
          </h2>
          <span className="text-xs text-zinc-500">
            Click a service to triage
          </span>
        </div>
        <table className="w-full text-left text-sm">
          <thead className="border-b border-zinc-800/80 text-xs text-zinc-400">
            <tr>
              <th className="px-4 py-2 font-medium">Service</th>
              <th className="px-4 py-2 font-medium">Env</th>
              <th className="px-4 py-2 font-medium">Status</th>
              <th className="px-4 py-2 text-right font-medium">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800/60">
            {services.length === 0 ? (
              <tr>
                <td
                  colSpan={4}
                  className="px-4 py-4 text-center text-xs text-zinc-500"
                >
                  No services loaded.
                </td>
              </tr>
            ) : (
              services.map((service) => {
                const status = serviceStatuses[service.serviceName];
                const badgeClass = status
                  ? (STATUS_BADGE_STYLES[status] ?? STATUS_BADGE_STYLES.unknown)
                  : "border-zinc-800 bg-zinc-900 text-zinc-500";

                return (
                  <tr
                    key={service.serviceName}
                    onClick={() => handleServiceClick(service)}
                    className="cursor-pointer transition hover:bg-zinc-800/50"
                  >
                    <td className="px-4 py-2.5 font-mono text-xs text-zinc-100">
                      {service.serviceName}
                    </td>
                    <td className="px-4 py-2.5 text-xs text-zinc-400">
                      {service.environment}
                    </td>
                    <td className="px-4 py-2.5">
                      <span
                        className={`inline-block rounded-full border px-2 py-0.5 text-xs ${badgeClass}`}
                      >
                        {status ?? "not checked"}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <button
                        type="button"
                        disabled={loading}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleServiceClick(service);
                        }}
                        className="rounded border border-zinc-700 bg-zinc-800 px-2.5 py-1 text-xs text-zinc-200 transition hover:bg-zinc-700 disabled:opacity-50"
                      >
                        Check
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </section>

      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          type="text"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Ask about a service or release..."
          className="flex-1 rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-zinc-600 focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading}
          className="rounded-lg bg-zinc-100 px-4 py-2 text-sm font-medium text-zinc-950 transition hover:bg-zinc-200 disabled:opacity-50"
        >
          {loading ? "Triaging..." : "Send"}
        </button>
      </form>

      {error && (
        <p className="rounded-lg border border-red-900/60 bg-red-950/40 px-4 py-3 text-sm text-red-300">
          {error}
        </p>
      )}

      {chatHistory.length > 0 && (
        <section className="flex flex-col gap-3">
          {chatHistory.map((entry) => (
            <article
              key={entry.id}
              className={`rounded-lg border p-4 text-sm ${
                entry.role === "user"
                  ? "border-zinc-800 bg-zinc-900/30 text-zinc-300"
                  : "border-zinc-800 bg-zinc-900/70 text-zinc-100"
              }`}
            >
              <div className="mb-1.5 text-xs font-medium uppercase tracking-wider text-zinc-500">
                {entry.role === "user" ? "You" : "ReleasePulse"}
              </div>
              <div className="whitespace-pre-wrap leading-relaxed">
                {entry.content}
              </div>
              {entry.toolCalls && entry.toolCalls.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5 border-t border-zinc-800/80 pt-2.5">
                  {entry.toolCalls.map((call) => (
                    <span
                      key={call.logId}
                      className="rounded border border-zinc-800 bg-zinc-950 px-2 py-0.5 font-mono text-xs text-zinc-400"
                    >
                      {call.toolName} ({call.durationMs}ms)
                    </span>
                  ))}
                </div>
              )}
            </article>
          ))}
        </section>
      )}
    </main>
  );
}
