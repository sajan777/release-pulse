import { type FormEvent, useCallback, useEffect, useState } from "react";
import { ServicesTable } from "./components/ServicesTable.tsx";
import { TicketsTable } from "./components/TicketsTable.tsx";
import { useDebouncedValue } from "./hooks/useDebouncedValue.ts";
import type {
  ActionTicket,
  ChatApiResponse,
  ChatEntry,
  ServiceItem,
  ServicesApiResponse,
  TicketSeverity,
  TicketsApiResponse,
  TicketStatus,
  ToolCallSummary,
} from "./types.ts";

const API_BASE = import.meta.env.VITE_API_URL ?? "";
const TICKETS_PAGE_LIMIT = 5;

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

  const [tickets, setTickets] = useState<ActionTicket[]>([]);
  const [ticketsTotal, setTicketsTotal] = useState(0);
  const [ticketsPage, setTicketsPage] = useState(1);
  const [ticketsTotalPages, setTicketsTotalPages] = useState(1);
  const [ticketsLoading, setTicketsLoading] = useState(false);
  const [mutatingTicketId, setMutatingTicketId] = useState<string | null>(null);
  const [ticketSearch, setTicketSearch] = useState("");
  const debouncedTicketSearch = useDebouncedValue(ticketSearch, 350);
  const [ticketStatusFilter, setTicketStatusFilter] = useState<
    "" | TicketStatus
  >("");
  const [ticketSeverityFilter, setTicketSeverityFilter] = useState<
    "" | TicketSeverity
  >("");

  const fetchTickets = useCallback(
    async (signal?: AbortSignal) => {
      setTicketsLoading(true);

      const params = new URLSearchParams({
        page: String(ticketsPage),
        limit: String(TICKETS_PAGE_LIMIT),
      });
      if (ticketStatusFilter) params.set("status", ticketStatusFilter);
      if (ticketSeverityFilter) params.set("severity", ticketSeverityFilter);
      if (debouncedTicketSearch.trim()) {
        params.set("search", debouncedTicketSearch.trim());
      }

      try {
        const res = await fetch(
          `${API_BASE}/api/tickets?${params.toString()}`,
          { signal },
        );
        const data = (await res.json()) as TicketsApiResponse;
        if (res.ok && data.ok) {
          setTickets(data.items);
          setTicketsTotal(data.total);
          setTicketsTotalPages(data.totalPages);
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
      } finally {
        setTicketsLoading(false);
      }
    },
    [
      ticketsPage,
      ticketStatusFilter,
      ticketSeverityFilter,
      debouncedTicketSearch,
    ],
  );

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

  useEffect(() => {
    const controller = new AbortController();
    void fetchTickets(controller.signal);

    return () => {
      controller.abort();
    };
  }, [fetchTickets]);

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

        const touchedTickets = data.toolCalls?.some(
          (call) => call.toolName === "createActionTicket",
        );
        if (touchedTickets) {
          void fetchTickets();
        }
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

  async function handleToggleTicketStatus(ticket: ActionTicket) {
    const nextStatus: TicketStatus =
      ticket.status === "open" ? "resolved" : "open";
    setMutatingTicketId(ticket.id);
    setError(null);

    try {
      const res = await fetch(`${API_BASE}/api/tickets/${ticket.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Failed to update ticket");
      } else {
        await fetchTickets();
      }
    } catch {
      setError("Failed to update ticket");
    } finally {
      setMutatingTicketId(null);
    }
  }

  async function handleDeleteTicket(ticketId: string) {
    setMutatingTicketId(ticketId);
    setError(null);

    try {
      const res = await fetch(`${API_BASE}/api/tickets/${ticketId}`, {
        method: "DELETE",
      });
      const data = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Failed to delete ticket");
      } else {
        if (tickets.length === 1 && ticketsPage > 1) {
          setTicketsPage((prev) => prev - 1);
        } else {
          await fetchTickets();
        }
      }
    } catch {
      setError("Failed to delete ticket");
    } finally {
      setMutatingTicketId(null);
    }
  }

  function handleNewThread() {
    setThreadId(null);
    setChatHistory([]);
    setError(null);
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-4xl flex-col gap-6 px-6 py-10">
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

      <ServicesTable
        services={services}
        serviceStatuses={serviceStatuses}
        loading={loading}
        onSelectService={handleServiceClick}
      />

      <TicketsTable
        tickets={tickets}
        total={ticketsTotal}
        page={ticketsPage}
        totalPages={ticketsTotalPages}
        loading={ticketsLoading}
        mutatingId={mutatingTicketId}
        search={ticketSearch}
        statusFilter={ticketStatusFilter}
        severityFilter={ticketSeverityFilter}
        onSearchChange={(value) => {
          setTicketSearch(value);
          setTicketsPage(1);
        }}
        onStatusFilterChange={(value) => {
          setTicketStatusFilter(value);
          setTicketsPage(1);
        }}
        onSeverityFilterChange={(value) => {
          setTicketSeverityFilter(value);
          setTicketsPage(1);
        }}
        onPageChange={setTicketsPage}
        onToggleStatus={(ticket) => void handleToggleTicketStatus(ticket)}
        onDelete={(id) => void handleDeleteTicket(id)}
      />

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
