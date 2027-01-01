import { useFocusTarget } from "../context/FocusTransitionContext.tsx";
import type {
  ActionTicket,
  TicketSeverity,
  TicketStatus,
} from "../types.ts";

const SEVERITY_BADGE_STYLES: Record<TicketSeverity, string> = {
  sev1: "border-red-800 bg-red-950/60 text-red-300",
  sev2: "border-amber-800 bg-amber-950/60 text-amber-300",
  sev3: "border-sky-800 bg-sky-950/60 text-sky-300",
};

const TICKET_STATUS_STYLES: Record<TicketStatus, string> = {
  open: "border-amber-800/70 bg-amber-950/40 text-amber-200",
  resolved: "border-emerald-800/70 bg-emerald-950/40 text-emerald-300",
};

interface TicketsTableProps {
  tickets: ActionTicket[];
  total: number;
  page: number;
  totalPages: number;
  loading: boolean;
  mutatingId: string | null;
  search: string;
  statusFilter: "" | TicketStatus;
  severityFilter: "" | TicketSeverity;
  onSearchChange: (value: string) => void;
  onStatusFilterChange: (value: "" | TicketStatus) => void;
  onSeverityFilterChange: (value: "" | TicketSeverity) => void;
  onPageChange: (nextPage: number) => void;
  onToggleStatus: (ticket: ActionTicket) => void;
  onDelete: (ticketId: string) => void;
}

export function TicketsTable({
  tickets,
  total,
  page,
  totalPages,
  loading,
  mutatingId,
  search,
  statusFilter,
  severityFilter,
  onSearchChange,
  onStatusFilterChange,
  onSeverityFilterChange,
  onPageChange,
  onToggleStatus,
  onDelete,
}: TicketsTableProps) {
  const searchInputRef = useFocusTarget<HTMLInputElement>("ticket-search");

  return (
    <section className="overflow-hidden rounded-lg border border-zinc-800 bg-zinc-900/40">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <h2 className="text-xs font-medium uppercase tracking-wider text-zinc-400">
            Action Tickets
          </h2>
          <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-xs text-zinc-400">
            {total}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={searchInputRef}
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search code, service, title... (⌘K)"
            className="w-48 rounded border border-zinc-800 bg-zinc-950 px-2.5 py-1 text-xs text-zinc-200 placeholder:text-zinc-500 focus:border-zinc-600 focus:outline-none"
          />
          <select
            value={statusFilter}
            onChange={(e) =>
              onStatusFilterChange(e.target.value as "" | TicketStatus)
            }
            aria-label="Filter by status"
            className="rounded border border-zinc-800 bg-zinc-950 px-2 py-1 text-xs text-zinc-200 focus:border-zinc-600 focus:outline-none"
          >
            <option value="">All Status</option>
            <option value="open">Open</option>
            <option value="resolved">Resolved</option>
          </select>
          <select
            value={severityFilter}
            onChange={(e) =>
              onSeverityFilterChange(e.target.value as "" | TicketSeverity)
            }
            aria-label="Filter by severity"
            className="rounded border border-zinc-800 bg-zinc-950 px-2 py-1 text-xs text-zinc-200 focus:border-zinc-600 focus:outline-none"
          >
            <option value="">All Severity</option>
            <option value="sev1">sev1</option>
            <option value="sev2">sev2</option>
            <option value="sev3">sev3</option>
          </select>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-zinc-800/80 text-xs text-zinc-400">
            <tr>
              <th className="px-4 py-2 font-medium">Ticket</th>
              <th className="px-4 py-2 font-medium">Service</th>
              <th className="px-4 py-2 font-medium">Severity</th>
              <th className="px-4 py-2 font-medium">Status</th>
              <th className="px-4 py-2 font-medium">Title</th>
              <th className="px-4 py-2 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800/60">
            {loading && tickets.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="px-4 py-4 text-center text-xs text-zinc-500"
                >
                  Loading tickets...
                </td>
              </tr>
            ) : tickets.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="px-4 py-4 text-center text-xs text-zinc-500"
                >
                  No tickets match the current filters.
                </td>
              </tr>
            ) : (
              tickets.map((ticket) => {
                const isMutating = mutatingId === ticket.id;
                const nextActionLabel =
                  ticket.status === "open" ? "Resolve" : "Reopen";

                return (
                  <tr key={ticket.id} className="hover:bg-zinc-800/30">
                    <td className="whitespace-nowrap px-4 py-2.5 font-mono text-xs text-zinc-100">
                      {ticket.ticketCode}
                    </td>
                    <td className="whitespace-nowrap px-4 py-2.5 font-mono text-xs text-zinc-300">
                      {ticket.serviceName}
                    </td>
                    <td className="whitespace-nowrap px-4 py-2.5">
                      <span
                        className={`inline-block rounded-full border px-2 py-0.5 text-xs ${SEVERITY_BADGE_STYLES[ticket.severity]}`}
                      >
                        {ticket.severity}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-2.5">
                      <span
                        className={`inline-block rounded-full border px-2 py-0.5 text-xs ${TICKET_STATUS_STYLES[ticket.status]}`}
                      >
                        {ticket.status}
                      </span>
                    </td>
                    <td
                      className="max-w-xs truncate px-4 py-2.5 text-xs text-zinc-200"
                      title={`${ticket.title}\n\n${ticket.summary}`}
                    >
                      {ticket.title}
                    </td>
                    <td className="whitespace-nowrap px-4 py-2.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={isMutating}
                          onClick={() => onToggleStatus(ticket)}
                          className="rounded border border-zinc-700 bg-zinc-800 px-2 py-1 text-xs text-zinc-200 transition hover:bg-zinc-700 disabled:opacity-50"
                        >
                          {nextActionLabel}
                        </button>
                        <button
                          type="button"
                          disabled={isMutating}
                          onClick={() => onDelete(ticket.id)}
                          className="rounded border border-red-900/60 bg-red-950/40 px-2 py-1 text-xs text-red-300 transition hover:bg-red-950/80 disabled:opacity-50"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between border-t border-zinc-800 px-4 py-2 text-xs text-zinc-400">
        <span>
          Page {page} of {totalPages}
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={page <= 1 || loading}
            onClick={() => onPageChange(page - 1)}
            className="rounded border border-zinc-800 bg-zinc-900 px-2.5 py-1 text-zinc-300 transition hover:border-zinc-700 disabled:opacity-40"
          >
            Prev
          </button>
          <button
            type="button"
            disabled={page >= totalPages || loading}
            onClick={() => onPageChange(page + 1)}
            className="rounded border border-zinc-800 bg-zinc-900 px-2.5 py-1 text-zinc-300 transition hover:border-zinc-700 disabled:opacity-40"
          >
            Next
          </button>
        </div>
      </div>
    </section>
  );
}
