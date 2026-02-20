"use client";

import { useState, useRef, useEffect } from "react";
import { SubmissionRow } from "./SubmissionRow";

export interface QueueItem {
  id: string;
  file: File;
  fileName: string;
  projectType: "SCIENCE" | "ENGINEERING";
  abstract: string;
  extractAbstract: boolean;
  status: "pending" | "processing" | "completed" | "error";
  submissionId?: string;
  evaluationId?: string;
  totalScore?: number;
  maxScore?: number;
  error?: string;
}

export function QueueTab() {
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [projectType, setProjectType] = useState<"SCIENCE" | "ENGINEERING">("SCIENCE");
  const [extractAbstract, setExtractAbstract] = useState(false);
  const [abstract, setAbstract] = useState("");
  const [processing, setProcessing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const addFiles = (files: FileList | null) => {
    if (!files) return;
    
    const newItems: QueueItem[] = Array.from(files)
      .filter(file => file.type === "application/pdf")
      .map((file, index) => ({
        id: `${Date.now()}-${index}-${Math.random().toString(36).substring(2, 15)}`,
        file,
        fileName: file.name,
        projectType,
        abstract: abstract,
        extractAbstract,
        status: "pending" as const,
      }));

    setQueue(prev => [...prev, ...newItems]);
  };

  const removeItem = (id: string) => {
    setQueue(prev => prev.filter(item => item.id !== id));
  };

  const processQueue = async () => {
    if (processing || queue.length === 0) return;
    
    setProcessing(true);
    
    // Process items sequentially
    for (let i = 0; i < queue.length; i++) {
      const item = queue[i];
      if (item.status !== "pending") continue;

      // Update status to processing
      setQueue(prev => prev.map(q => 
        q.id === item.id ? { ...q, status: "processing" } : q
      ));

      try {
        const formData = new FormData();
        formData.set("paper", item.file);
        formData.set("projectType", item.projectType);
        formData.set("extractAbstract", item.extractAbstract ? "true" : "false");
        formData.set("abstract", item.abstract || "");

        const res = await fetch("/api/submissions/queue", {
          method: "POST",
          body: formData,
        });

        const data = await res.json();

        if (!res.ok) {
          throw new Error(data.error || "Submission failed");
        }

        // Update queue item with results
        setQueue(prev => prev.map(q => 
          q.id === item.id ? {
            ...q,
            status: "completed",
            submissionId: data.submission.id,
            evaluationId: data.evaluation.id,
            totalScore: data.evaluation.totalScore,
            maxScore: data.evaluation.maxScore,
          } : q
        ));
      } catch (error) {
        setQueue(prev => prev.map(q => 
          q.id === item.id ? {
            ...q,
            status: "error",
            error: error instanceof Error ? error.message : "Unknown error",
          } : q
        ));
      }
    }

    setProcessing(false);
  };

  const clearQueue = () => {
    setQueue([]);
  };

  return (
    <div className="space-y-6">
      <div className="rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-6">
        <h2 className="text-lg font-medium mb-4">Queue Settings</h2>
        
        <div className="space-y-4">
          <div>
            <label htmlFor="queue-projectType" className="block text-sm font-medium mb-2">
              Project type
            </label>
            <select
              id="queue-projectType"
              value={projectType}
              onChange={(e) => setProjectType(e.target.value as "SCIENCE" | "ENGINEERING")}
              className="w-full rounded-lg border border-zinc-300 dark:border-zinc-600 bg-white dark:bg-zinc-900 px-3 py-2 text-sm"
            >
              <option value="SCIENCE">Science project</option>
              <option value="ENGINEERING">Engineering project</option>
            </select>
          </div>

          <div>
            <label htmlFor="queue-abstract" className="block text-sm font-medium mb-2">
              Abstract (optional - can extract from PDF)
            </label>
            <label className="flex items-center gap-2 mb-2 cursor-pointer">
              <input
                type="checkbox"
                checked={extractAbstract}
                onChange={(e) => {
                  setExtractAbstract(e.target.checked);
                  if (e.target.checked) {
                    setAbstract("");
                  }
                }}
                className="w-4 h-4"
              />
              <span className="text-sm text-zinc-600 dark:text-zinc-400">
                Extract abstract from PDF automatically
              </span>
            </label>
            <textarea
              id="queue-abstract"
              disabled={extractAbstract}
              value={abstract}
              onChange={(e) => {
                setAbstract(e.target.value);
                if (e.target.value.trim()) {
                  setExtractAbstract(false);
                }
              }}
              rows={4}
              className="w-full rounded-lg border border-zinc-300 dark:border-zinc-600 bg-white dark:bg-zinc-900 px-3 py-2 text-sm resize-y disabled:opacity-50 disabled:cursor-not-allowed"
              placeholder={
                extractAbstract
                  ? "Abstract will be extracted from PDF..."
                  : "Paste or type your project abstract (will be used for all PDFs)..."
              }
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">
              Add PDFs to queue
            </label>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/pdf"
              multiple
              onChange={(e) => {
                addFiles(e.target.files);
                if (e.target) e.target.value = ""; // Reset input
              }}
              className="w-full text-sm file:mr-4 file:rounded-lg file:border-0 file:bg-zinc-200 dark:file:bg-zinc-700 file:px-4 file:py-2"
            />
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-500">
              Select multiple PDF files to add to the queue
            </p>
          </div>
        </div>
      </div>

      {queue.length > 0 && (
        <div className="rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 overflow-hidden">
          <div className="px-6 py-4 border-b border-zinc-200 dark:border-zinc-700 flex justify-between items-center">
            <h2 className="text-lg font-medium">
              Queue ({queue.length} {queue.length === 1 ? "item" : "items"})
            </h2>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={processQueue}
                disabled={processing || queue.every(item => item.status !== "pending")}
                className="px-4 py-2 text-sm rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {processing ? "Processing..." : "Start Processing"}
              </button>
              <button
                type="button"
                onClick={clearQueue}
                disabled={processing}
                className="px-4 py-2 text-sm rounded-lg border border-zinc-300 dark:border-zinc-600 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Clear Queue
              </button>
            </div>
          </div>

          <div className="divide-y divide-zinc-200 dark:divide-zinc-700">
            {queue.map((item) => (
              <SubmissionRow
                key={item.id}
                item={item}
                onRemove={() => removeItem(item.id)}
              />
            ))}
          </div>
        </div>
      )}

      {queue.length === 0 && (
        <div className="text-center py-12 text-zinc-500 dark:text-zinc-400">
          <p>No PDFs in queue. Add PDFs above to get started.</p>
        </div>
      )}
    </div>
  );
}
