"use client";

export interface ProgressData {
  page: number;
  totalPages: number;
  wordsScanned: number;
  status: "scanning" | "extracting_abstract" | "evaluating" | "complete" | "error";
  error?: string;
  llmThinking?: string;
}

export function LoadingBar({ progress }: { progress: ProgressData | null }) {
  if (!progress) {
    return (
      <div className="w-full space-y-2">
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Initializing PDF scan...
        </p>
        <div className="w-full h-2 bg-zinc-200 dark:bg-zinc-800 rounded-full overflow-hidden">
          <div className="h-full bg-zinc-900 dark:bg-zinc-100 rounded-full animate-progress" />
        </div>
      </div>
    );
  }

  const percentage =
    progress.totalPages > 0
      ? Math.round((progress.page / progress.totalPages) * 100)
      : 0;

  if (progress.status === "error") {
    return (
      <div className="w-full space-y-2">
        <p className="text-sm text-red-600 dark:text-red-400">
          Error: {progress.error || "Failed to scan PDF"}
        </p>
      </div>
    );
  }

  if (progress.status === "extracting_abstract") {
    return (
      <div className="w-full space-y-3">
        <div className="flex justify-between items-center text-sm">
          <p className="text-zinc-600 dark:text-zinc-400 font-medium">
            Extracting abstract from PDF...
          </p>
        </div>
        <div className="w-full h-2 bg-zinc-200 dark:bg-zinc-800 rounded-full overflow-hidden">
          <div className="h-full bg-zinc-900 dark:bg-zinc-100 rounded-full animate-pulse" style={{ width: "100%" }} />
        </div>
        {progress.llmThinking && (
          <div className="mt-3 p-3 bg-zinc-100 dark:bg-zinc-900 rounded-lg border border-zinc-200 dark:border-zinc-800">
            <p className="text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-2">AI Thinking:</p>
            <div className="text-xs text-zinc-600 dark:text-zinc-400 whitespace-pre-wrap font-mono max-h-48 overflow-y-auto">
              {progress.llmThinking}
            </div>
          </div>
        )}
      </div>
    );
  }

  if (progress.status === "evaluating") {
    return (
      <div className="w-full space-y-3">
        <div className="flex justify-between items-center text-sm">
          <p className="text-zinc-600 dark:text-zinc-400 font-medium">
            AI is evaluating your project...
          </p>
        </div>
        <div className="w-full h-2 bg-zinc-200 dark:bg-zinc-800 rounded-full overflow-hidden">
          <div className="h-full bg-zinc-900 dark:bg-zinc-100 rounded-full animate-pulse" style={{ width: "100%" }} />
        </div>
        {progress.llmThinking && (
          <div className="mt-3 p-3 bg-zinc-100 dark:bg-zinc-900 rounded-lg border border-zinc-200 dark:border-zinc-800">
            <p className="text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-2">AI Thinking:</p>
            <div className="text-xs text-zinc-600 dark:text-zinc-400 whitespace-pre-wrap font-mono max-h-48 overflow-y-auto">
              {progress.llmThinking}
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="w-full space-y-2">
      <div className="flex justify-between items-center text-sm">
        <p className="text-zinc-600 dark:text-zinc-400">
          {progress.status === "complete"
            ? "PDF scan complete!"
            : `Scanning page ${progress.page} of ${progress.totalPages}`}
        </p>
        <p className="text-zinc-600 dark:text-zinc-400">
          {progress.wordsScanned.toLocaleString()} words scanned
        </p>
      </div>
      <div className="w-full h-2 bg-zinc-200 dark:bg-zinc-800 rounded-full overflow-hidden">
        <div
          className="h-full bg-zinc-900 dark:bg-zinc-100 rounded-full transition-all duration-300"
          style={{
            width: progress.status === "complete" ? "100%" : `${percentage}%`,
          }}
        />
      </div>
      {progress.status === "scanning" && (
        <p className="text-xs text-zinc-500 dark:text-zinc-500">
          {percentage}% complete
        </p>
      )}
    </div>
  );
}
