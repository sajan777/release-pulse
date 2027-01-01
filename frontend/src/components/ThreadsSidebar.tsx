import { useEffect, useRef } from "react";
import { useFocusTransitionContext } from "../context/FocusTransitionContext.tsx";
import type { ThreadItem } from "../types.ts";

interface ThreadsSidebarProps {
  threads: ThreadItem[];
  activeThreadId: string | null;
  hasMore: boolean;
  loadingInitial: boolean;
  loadingMore: boolean;
  disabled: boolean;
  onSelectThread: (threadId: string) => void;
  onNewThread: () => void;
  onLoadMore: () => void;
}

/** Formats an ISO timestamp into a compact short date/time label. */
function formatThreadTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** Sidebar listing recent threads with IntersectionObserver cursor pagination. */
export function ThreadsSidebar({
  threads,
  activeThreadId,
  hasMore,
  loadingInitial,
  loadingMore,
  disabled,
  onSelectThread,
  onNewThread,
  onLoadMore,
}: ThreadsSidebarProps) {
  const listContainerRef = useRef<HTMLDivElement | null>(null);
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const { onRequestFocus } = useFocusTransitionContext();

  useEffect(() => {
    const sentinel = sentinelRef.current;
    const root = listContainerRef.current;
    if (!sentinel || !root || !hasMore) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const first = entries[0];
        if (
          first?.isIntersecting &&
          hasMore &&
          !loadingMore &&
          !loadingInitial
        ) {
          onLoadMore();
        }
      },
      { root, threshold: 0.1 },
    );

    observer.observe(sentinel);

    return () => {
      observer.disconnect();
    };
  }, [hasMore, loadingMore, loadingInitial, onLoadMore]);

  return (
    <aside className="flex flex-col rounded-lg border border-zinc-800 bg-zinc-900/40 lg:sticky lg:top-6 lg:max-h-[calc(100vh-3rem)]">
      <div className="flex items-center justify-between border-b border-zinc-800 px-3 py-2.5">
        <h2 className="text-xs font-medium uppercase tracking-wider text-zinc-400">
          Threads
        </h2>
        <button
          type="button"
          onClick={() => {
            onNewThread();
            onRequestFocus("chat-input", true);
          }}
          disabled={disabled}
          className="rounded border border-zinc-700 bg-zinc-900 px-2.5 py-1 text-xs font-medium text-zinc-200 transition hover:border-zinc-500 hover:bg-zinc-800 disabled:opacity-50"
        >
          + New Thread
        </button>
      </div>

      <div
        ref={listContainerRef}
        className="flex max-h-64 flex-col gap-1 overflow-y-auto p-2 lg:max-h-[calc(100vh-8rem)]"
      >
        {loadingInitial && threads.length === 0 ? (
          <p className="px-2 py-4 text-center text-xs text-zinc-500">
            Loading threads...
          </p>
        ) : threads.length === 0 ? (
          <p className="px-2 py-4 text-center text-xs text-zinc-500">
            No conversations yet.
          </p>
        ) : (
          threads.map((thread) => {
            const isActive = thread.id === activeThreadId;
            return (
              <button
                key={thread.id}
                type="button"
                disabled={disabled}
                onClick={() => {
                  onSelectThread(thread.id);
                  onRequestFocus("chat-input", true);
                }}
                className={`flex w-full flex-col gap-0.5 rounded-md border px-2.5 py-2 text-left transition disabled:opacity-50 ${
                  isActive
                    ? "border-zinc-600 bg-zinc-800/90 text-zinc-100"
                    : "border-transparent text-zinc-400 hover:border-zinc-800 hover:bg-zinc-900/80 hover:text-zinc-200"
                }`}
              >
                <span className="truncate text-xs font-medium">
                  {thread.title}
                </span>
                <span className="text-[11px] text-zinc-500">
                  {formatThreadTime(thread.createdAt)}
                </span>
              </button>
            );
          })
        )}

        <div ref={sentinelRef} className="h-2 shrink-0" />

        {loadingMore && (
          <p className="py-2 text-center text-[11px] text-zinc-500">
            Loading more...
          </p>
        )}
      </div>
    </aside>
  );
}
