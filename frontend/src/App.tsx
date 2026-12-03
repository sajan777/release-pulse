import { type FormEvent, useEffect, useState } from "react";

interface ChatApiResponse {
  ok: boolean;
  database?: string;
  reply?: string;
  error?: string;
}

const API_BASE = import.meta.env.VITE_API_URL ?? "";

export default function App() {
  const [backendStatus, setBackendStatus] = useState<string>("checking...");
  const [message, setMessage] = useState("");
  const [reply, setReply] = useState<string | null>(null);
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
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = message.trim();
    if (!trimmed) return;

    setLoading(true);
    setError(null);

    try {
      const res = await fetch(`${API_BASE}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: trimmed }),
      });
      const data = (await res.json()) as ChatApiResponse;

      if (!res.ok || !data.ok) {
        setError(data.error ?? "Request failed");
      } else {
        setReply(data.reply ?? "");
        setMessage("");
      }
    } catch {
      setError("Could not reach Express backend on port 3001");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col gap-6 px-6 py-12">
      <header className="flex items-center justify-between border-b border-zinc-800 pb-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">ReleasePulse</h1>
          <p className="text-sm text-zinc-400">
            AI Incident &amp; Release Copilot
          </p>
        </div>
        <span className="rounded-full border border-zinc-800 bg-zinc-900 px-3 py-1 text-xs text-zinc-300">
          Backend: {backendStatus}
        </span>
      </header>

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
          {loading ? "Sending..." : "Send"}
        </button>
      </form>

      {error && (
        <p className="rounded-lg border border-red-900/60 bg-red-950/40 px-4 py-3 text-sm text-red-300">
          {error}
        </p>
      )}

      {reply && (
        <section className="rounded-lg border border-zinc-800 bg-zinc-900/60 p-4 text-sm text-zinc-200">
          {reply}
        </section>
      )}
    </main>
  );
}
