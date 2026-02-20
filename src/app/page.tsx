"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function SubmitProjectPage() {
  const router = useRouter();
  const [abstract, setAbstract] = useState("");
  const [projectType, setProjectType] = useState<"SCIENCE" | "ENGINEERING">("SCIENCE");
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!file) {
      setError("Please select a PDF file.");
      return;
    }
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.set("abstract", abstract);
      formData.set("projectType", projectType);
      formData.set("paper", file);
      const res = await fetch("/api/submissions", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Submission failed");
        return;
      }
      router.push(`/submissions/${data.submission.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Submission failed");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100">
      <main className="mx-auto max-w-2xl px-4 py-12">
        <h1 className="text-2xl font-semibold tracking-tight mb-2">
          Science Fair Project Judge
        </h1>
        <p className="text-zinc-600 dark:text-zinc-400 mb-8">
          Submit your abstract and paper PDF. Choose science or engineering;
          the AI will score your project using the official rubric.
        </p>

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
            <textarea
              id="abstract"
              required
              value={abstract}
              onChange={(e) => setAbstract(e.target.value)}
              rows={6}
              className="w-full rounded-lg border border-zinc-300 dark:border-zinc-600 bg-white dark:bg-zinc-900 px-3 py-2 text-sm resize-y"
              placeholder="Paste or type your project abstract..."
            />
          </div>

          <div>
            <label htmlFor="paper" className="block text-sm font-medium mb-2">
              Paper (PDF)
            </label>
            <input
              id="paper"
              type="file"
              accept="application/pdf"
              required
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              className="w-full text-sm file:mr-4 file:rounded-lg file:border-0 file:bg-zinc-200 dark:file:bg-zinc-700 file:px-4 file:py-2"
            />
          </div>

          {error && (
            <p className="text-red-600 dark:text-red-400 text-sm">{error}</p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 py-3 font-medium disabled:opacity-50"
          >
            {submitting ? "Evaluating…" : "Submit for evaluation"}
          </button>
        </form>
      </main>
    </div>
  );
}
