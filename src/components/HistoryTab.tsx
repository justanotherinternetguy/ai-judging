"use client";

import { useState, useEffect } from "react";
import { HistoryRow, type HistoryItem } from "./HistoryRow";

export function HistoryTab() {
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchHistory() {
      try {
        setLoading(true);
        setError(null);
        const res = await fetch("/api/submissions");
        if (!res.ok) {
          throw new Error("Failed to fetch history");
        }
        const data = await res.json();
        setHistory(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load history");
      } finally {
        setLoading(false);
      }
    }

    fetchHistory();
  }, []);

  return (
    <div className="space-y-6">
      {loading && (
        <div className="text-center py-12 text-zinc-500 dark:text-zinc-400">
          <p>Loading history...</p>
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950 p-4">
          <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
        </div>
      )}

      {!loading && !error && history.length > 0 && (
        <div className="rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 overflow-hidden">
          <div className="px-6 py-4 border-b border-zinc-200 dark:border-zinc-700">
            <h2 className="text-lg font-medium">
              History ({history.length} {history.length === 1 ? "item" : "items"})
            </h2>
          </div>

          <div className="divide-y divide-zinc-200 dark:divide-zinc-700">
            {history.map((item) => (
              <HistoryRow
                key={item.submission.id}
                item={item}
              />
            ))}
          </div>
        </div>
      )}

      {!loading && !error && history.length === 0 && (
        <div className="text-center py-12 text-zinc-500 dark:text-zinc-400">
          <p>No submissions in history yet. Submit a project to see it here.</p>
        </div>
      )}
    </div>
  );
}
