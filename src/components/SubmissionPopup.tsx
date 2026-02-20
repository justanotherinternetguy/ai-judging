"use client";

import { useEffect, useRef, useState } from "react";

interface SubmissionPopupProps {
  submissionId: string;
  onClose: () => void;
}

export function SubmissionPopup({ submissionId, onClose }: SubmissionPopupProps) {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const popupRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    async function fetchData() {
      try {
        const res = await fetch(`/api/submissions/${submissionId}`);
        if (!res.ok) throw new Error("Failed to fetch");
        const result = await res.json();
        setData(result);
      } catch (error) {
        console.error("Failed to fetch submission:", error);
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, [submissionId]);

  if (loading) {
    return (
      <div
        ref={popupRef}
        className="fixed z-50 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg shadow-xl p-6 max-w-3xl max-h-[80vh] overflow-y-auto left-1/2 -translate-x-1/2 top-4"
        style={{
          width: "min(800px, calc(100vw - 32px))",
        }}
      >
        <div className="text-center py-8 text-zinc-500 dark:text-zinc-400">
          Loading...
        </div>
      </div>
    );
  }

  if (!data || !data.evaluation) {
    return null;
  }

  const { submission, evaluation } = data;
  const scores = evaluation.scores as Array<{
    sectionId: string;
    sectionLabel: string;
    maxPoints: number;
    score: number;
    comment: string;
    items: Array<{ itemId: string; score: number; comment: string }>;
  }>;
  const totalMax = scores.reduce((acc, s) => acc + s.maxPoints, 0);

  return (
    <div
      ref={popupRef}
      className="fixed z-50 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg shadow-xl p-6 max-w-3xl max-h-[80vh] overflow-y-auto left-1/2 -translate-x-1/2 top-4"
      style={{
        width: "min(800px, calc(100vw - 32px))",
      }}
    >
      <div className="space-y-6">
        <div className="flex justify-between items-start">
          <div>
            <h2 className="text-xl font-semibold mb-2">Evaluation Result</h2>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              {submission.projectType} project · evaluated {new Date(evaluation.createdAt).toLocaleString()}
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-zinc-500 dark:text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 transition-colors"
            aria-label="Close"
          >
            <svg
              className="w-6 h-6"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        <div className="rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 p-4">
          <div className="flex items-baseline gap-2 mb-1">
            <span className="text-3xl font-bold">{evaluation.totalScore}</span>
            <span className="text-zinc-500">/ {totalMax} pts</span>
          </div>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Model: {evaluation.llmModel}
          </p>
        </div>

        <div>
          <h3 className="text-lg font-medium mb-2">Overall feedback</h3>
          <p className="rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-4 text-sm whitespace-pre-wrap">
            {evaluation.overallComment}
          </p>
        </div>

        <div className="space-y-4">
          <h3 className="text-lg font-medium">Rubric breakdown</h3>
          {scores.map((section) => (
            <section
              key={section.sectionId}
              className="rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 overflow-hidden"
            >
              <div className="px-4 py-3 border-b border-zinc-200 dark:border-zinc-700 flex justify-between items-center">
                <span className="font-medium">{section.sectionLabel}</span>
                <span className="text-sm text-zinc-500">
                  {section.score} / {section.maxPoints} pts
                </span>
              </div>
              {section.comment && (
                <p className="px-4 py-2 text-sm text-zinc-600 dark:text-zinc-400 border-b border-zinc-100 dark:border-zinc-800">
                  {section.comment}
                </p>
              )}
              <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {section.items.map((item) => (
                  <li key={item.itemId} className="px-4 py-3">
                    <div className="flex justify-between gap-4 mb-1">
                      <span className="text-sm font-medium">{item.itemId}</span>
                      <span className="text-sm text-zinc-500">{item.score} pts</span>
                    </div>
                    <p className="text-sm text-zinc-600 dark:text-zinc-400">
                      {item.comment}
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        <div className="rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-4">
          <h3 className="text-sm font-medium mb-2">Abstract</h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400 whitespace-pre-wrap">
            {submission.abstract}
          </p>
        </div>
      </div>
    </div>
  );
}
