import type { ServiceItem } from "../types.ts";

const STATUS_BADGE_STYLES: Record<string, string> = {
  healthy: "border-emerald-800 bg-emerald-950/60 text-emerald-300",
  degraded: "border-amber-800 bg-amber-950/60 text-amber-300",
  down: "border-red-800 bg-red-950/60 text-red-300",
  unknown: "border-zinc-700 bg-zinc-900 text-zinc-400",
};

interface ServicesTableProps {
  services: ServiceItem[];
  serviceStatuses: Record<string, string>;
  loading: boolean;
  onSelectService: (service: ServiceItem) => void;
}

export function ServicesTable({
  services,
  serviceStatuses,
  loading,
  onSelectService,
}: ServicesTableProps) {
  return (
    <section className="overflow-hidden rounded-lg border border-zinc-800 bg-zinc-900/40">
      <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-2.5">
        <h2 className="text-xs font-medium uppercase tracking-wider text-zinc-400">
          Monitored Services
        </h2>
        <span className="text-xs text-zinc-500">Click a service to triage</span>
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
                  onClick={() => onSelectService(service)}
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
                        onSelectService(service);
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
  );
}
