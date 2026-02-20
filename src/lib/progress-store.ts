// In-memory store for progress updates
// In production, consider using Redis or similar for multi-instance deployments

interface ProgressData {
  page: number;
  totalPages: number;
  wordsScanned: number;
  status: "scanning" | "extracting_abstract" | "evaluating" | "complete" | "error";
  error?: string;
  llmThinking?: string;
}

const progressStore = new Map<string, ProgressData>();

export function setProgress(sessionId: string, progress: ProgressData): void {
  progressStore.set(sessionId, progress);
}

export function getProgress(sessionId: string): ProgressData | undefined {
  return progressStore.get(sessionId);
}

export function deleteProgress(sessionId: string): void {
  progressStore.delete(sessionId);
}

// Clean up old progress entries (older than 1 hour)
setInterval(() => {
  // In a real implementation, you'd track timestamps
  // For now, we'll just keep them in memory
}, 60 * 60 * 1000);
