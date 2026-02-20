"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { LoadingBar, type ProgressData } from "@/components/LoadingBar";
import { QueueTab } from "@/components/QueueTab";
import { HistoryTab } from "@/components/HistoryTab";

function generateSessionId(): string {
  return `${Date.now()}-${Math.random().toString(36).substring(2, 15)}`;
}

type Tab = "single" | "queue" | "history";

export default function SubmitProjectPage() {
  const [activeTab, setActiveTab] = useState<Tab>("single");
  const router = useRouter();
  const [abstract, setAbstract] = useState("");
  const [projectType, setProjectType] = useState<"SCIENCE" | "ENGINEERING">("SCIENCE");
  const [inputType, setInputType] = useState<"pdf" | "text">("pdf");
  const [file, setFile] = useState<File | null>(null);
  const [rawText, setRawText] = useState("");
  const [extractAbstract, setExtractAbstract] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [progress, setProgress] = useState<ProgressData | null>(null);
  const [clearing, setClearing] = useState(false);
  const eventSourceRef = useRef<EventSource | null>(null);

  useEffect(() => {
    // Cleanup EventSource on unmount
    return () => {
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
        eventSourceRef.current = null;
      }
    };
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setProgress(null);
    
    if (inputType === "pdf" && !file) {
      setError("Please select a PDF file.");
      return;
    }
    
    if (inputType === "text" && !rawText.trim()) {
      setError("Please enter the paper text.");
      return;
    }
    
    // Abstract is required unless extracting from PDF
    if (!extractAbstract && !abstract.trim()) {
      setError("Please provide an abstract or enable abstract extraction.");
      return;
    }
    
    // Can only extract abstract from PDF
    if (extractAbstract && inputType === "text") {
      setError("Abstract extraction is only available for PDF uploads.");
      return;
    }

    const sessionId = generateSessionId();
    setSubmitting(true);

    // Set up SSE connection for progress updates
    let eventSource: EventSource | null = null;
    let submissionCompleted = false;

    try {
      // Start SSE connection
      eventSource = new EventSource(`/api/progress/${sessionId}/stream`);
      eventSourceRef.current = eventSource;

      eventSource.onopen = () => {
        // Connection opened successfully
      };

      eventSource.onmessage = (event) => {
        try {
          if (!event.data || event.data.trim().length === 0) {
            return; // Skip empty messages
          }
          
          // Handle SSE data format (may have "data: " prefix)
          let jsonData = event.data;
          if (jsonData.startsWith("data: ")) {
            jsonData = jsonData.substring(6);
          }
          
          const data = JSON.parse(jsonData);
          if (data.type === "connected") {
            return;
          }
          setProgress(data as ProgressData);
          
          // Close if we got completion status and submission is done
          if ((data.status === "complete" || data.status === "error") && submissionCompleted) {
            if (eventSource) {
              eventSource.close();
              eventSourceRef.current = null;
            }
          }
        } catch (err) {
          console.error("Failed to parse progress update:", err, "Raw data:", event.data);
          // Don't throw - just log the error to avoid breaking the UI
        }
      };

      eventSource.onerror = (err) => {
        // EventSource error event fires during normal operation
        // Only log if it's a real error (not just connection closed)
        const target = err.target as EventSource;
        if (target.readyState === EventSource.CLOSED && !submissionCompleted) {
          // Connection closed unexpectedly before submission completed
          console.warn("EventSource closed unexpectedly");
        }
        // Otherwise, ignore - EventSource will handle reconnection automatically
      };

      // Submit the form
      const formData = new FormData();
      formData.set("abstract", abstract);
      formData.set("projectType", projectType);
      formData.set("inputType", inputType);
      formData.set("extractAbstract", extractAbstract ? "true" : "false");
      if (inputType === "pdf" && file) {
        formData.set("paper", file);
      } else if (inputType === "text") {
        formData.set("rawText", rawText);
      }
      formData.set("progressSessionId", sessionId);

      const res = await fetch("/api/submissions", {
        method: "POST",
        body: formData,
      });
      
      const data = await res.json();
      submissionCompleted = true;
      
      if (!res.ok) {
        if (eventSource) {
          eventSource.close();
          eventSourceRef.current = null;
        }
        setError(data.error ?? "Submission failed");
        setSubmitting(false);
        return;
      }
      
      // Wait a moment for final progress update, then close and redirect
      setTimeout(() => {
        if (eventSource) {
          eventSource.close();
          eventSourceRef.current = null;
        }
        router.push(`/submissions/${data.submission.id}`);
      }, 500);
    } catch (err) {
      if (eventSource) {
        eventSource.close();
        eventSourceRef.current = null;
      }
      setError(err instanceof Error ? err.message : "Submission failed");
      setSubmitting(false);
    }
  }

  async function handleClearDb() {
    if (!confirm("Are you sure you want to clear the entire database? This action cannot be undone.")) {
      return;
    }

    setClearing(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/clear-db", {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to clear database");
        return;
      }
      alert("Database cleared successfully!");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to clear database");
    } finally {
      setClearing(false);
    }
  }

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100">
      <main className="mx-auto max-w-4xl px-4 py-12">
        <div className="flex justify-between items-start mb-2">
          <h1 className="text-2xl font-semibold tracking-tight">
            Science Fair Project Judge
          </h1>
          <button
            type="button"
            onClick={handleClearDb}
            disabled={clearing}
            className="text-sm px-3 py-1.5 rounded-lg border border-red-300 dark:border-red-700 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950 disabled:opacity-50"
          >
            {clearing ? "Clearing..." : "Clear DB"}
          </button>
        </div>
        <p className="text-zinc-600 dark:text-zinc-400 mb-6">
          Submit your abstract and paper PDF. Choose science or engineering;
          the AI will score your project using the official rubric.
        </p>

        {/* Tabs */}
        <div className="flex gap-2 mb-6 border-b border-zinc-200 dark:border-zinc-700">
          <button
            type="button"
            onClick={() => setActiveTab("single")}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
              activeTab === "single"
                ? "border-zinc-900 dark:border-zinc-100 text-zinc-900 dark:text-zinc-100"
                : "border-transparent text-zinc-500 dark:text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-300"
            }`}
          >
            Single Submit
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("queue")}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
              activeTab === "queue"
                ? "border-zinc-900 dark:border-zinc-100 text-zinc-900 dark:text-zinc-100"
                : "border-transparent text-zinc-500 dark:text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-300"
            }`}
          >
            Queue
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("history")}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
              activeTab === "history"
                ? "border-zinc-900 dark:border-zinc-100 text-zinc-900 dark:text-zinc-100"
                : "border-transparent text-zinc-500 dark:text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-300"
            }`}
          >
            History
          </button>
        </div>

        {activeTab === "single" ? (
          <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label htmlFor="projectType" className="block text-sm font-medium mb-2">
              Project type
            </label>
            <select
              id="projectType"
              value={projectType}
              onChange={(e) =>
                setProjectType(e.target.value as "SCIENCE" | "ENGINEERING")
              }
              className="w-full rounded-lg border border-zinc-300 dark:border-zinc-600 bg-white dark:bg-zinc-900 px-3 py-2 text-sm"
            >
              <option value="SCIENCE">Science project</option>
              <option value="ENGINEERING">Engineering project</option>
            </select>
          </div>

          <div>
            <label htmlFor="abstract" className="block text-sm font-medium mb-2">
              Abstract
            </label>
            {inputType === "pdf" && (
              <label className="flex items-center gap-2 mb-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={extractAbstract}
                  onChange={(e) => {
                    setExtractAbstract(e.target.checked);
                    if (e.target.checked) {
                      setAbstract(""); // Clear abstract when enabling extraction
                    }
                  }}
                  className="w-4 h-4"
                />
                <span className="text-sm text-zinc-600 dark:text-zinc-400">
                  Extract abstract from PDF automatically
                </span>
              </label>
            )}
            <textarea
              id="abstract"
              required={!extractAbstract}
              disabled={extractAbstract && inputType === "pdf"}
              value={abstract}
              onChange={(e) => {
                setAbstract(e.target.value);
                if (e.target.value.trim()) {
                  setExtractAbstract(false); // Disable extraction if user types abstract
                }
              }}
              rows={6}
              className="w-full rounded-lg border border-zinc-300 dark:border-zinc-600 bg-white dark:bg-zinc-900 px-3 py-2 text-sm resize-y disabled:opacity-50 disabled:cursor-not-allowed"
              placeholder={
                extractAbstract && inputType === "pdf"
                  ? "Abstract will be extracted from PDF..."
                  : "Paste or type your project abstract..."
              }
            />
            {extractAbstract && inputType === "pdf" && (
              <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-500">
                The abstract will be automatically extracted from your PDF after scanning.
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">
              Paper input method
            </label>
            <div className="flex gap-4 mb-3">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="inputType"
                  value="pdf"
                  checked={inputType === "pdf"}
                  onChange={(e) => setInputType(e.target.value as "pdf" | "text")}
                  className="w-4 h-4"
                />
                <span className="text-sm">Upload PDF</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="inputType"
                  value="text"
                  checked={inputType === "text"}
                  onChange={(e) => setInputType(e.target.value as "pdf" | "text")}
                  className="w-4 h-4"
                />
                <span className="text-sm">Paste raw text</span>
              </label>
            </div>
            {inputType === "pdf" ? (
              <input
                id="paper"
                type="file"
                accept="application/pdf"
                required={inputType === "pdf"}
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                className="w-full text-sm file:mr-4 file:rounded-lg file:border-0 file:bg-zinc-200 dark:file:bg-zinc-700 file:px-4 file:py-2"
              />
            ) : (
              <textarea
                id="rawText"
                required={inputType === "text"}
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                rows={12}
                className="w-full rounded-lg border border-zinc-300 dark:border-zinc-600 bg-white dark:bg-zinc-900 px-3 py-2 text-sm resize-y font-mono"
                placeholder="Paste the raw text content of your paper here..."
              />
            )}
          </div>

          {error && (
            <p className="text-red-600 dark:text-red-400 text-sm">{error}</p>
          )}

          {submitting && <LoadingBar progress={progress} />}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 py-3 font-medium disabled:opacity-50"
          >
            {submitting ? "Evaluating…" : "Submit for evaluation"}
          </button>
          
        </form>
        ) : activeTab === "queue" ? (
          <QueueTab />
        ) : (
          <HistoryTab />
        )}
      </main>
    </div>
  );
}
