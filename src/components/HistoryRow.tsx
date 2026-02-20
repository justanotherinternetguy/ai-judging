"use client";

import { useState } from "react";
import { SubmissionPopup } from "./SubmissionPopup";

export interface HistoryItem {
  submission: {
    id: string;
    createdAt: Date | string;
    projectType: "SCIENCE" | "ENGINEERING";
    title: string | null;
    abstract: string;
    paperPdfPath: string;
  };
  evaluation: {
    id: string;
    createdAt: Date | string;
    rubricType: "SCIENCE" | "ENGINEERING";
    totalScore: number;
    overallComment: string;
    llmModel: string;
    scores: Array<{
      sectionId: string;
      sectionLabel: string;
      maxPoints: number;
      score: number;
      comment: string;
      items: Array<{ itemId: string; score: number; comment: string }>;
    }>;
    comments: Record<string, string>;
  } | null;
}

interface HistoryRowProps {
  item: HistoryItem;
}

export function HistoryRow({ item }: HistoryRowProps) {
  const [showPopup, setShowPopup] = useState(false);

  // Extract PDF filename from paperPdfPath
  const getPdfName = () => {
    if (item.submission.paperPdfPath === "raw-text") {
      return "Raw Text Input";
    }
    // Extract filename from path (handles both "pdfs/filename.pdf" and "filename.pdf")
    const pathParts = item.submission.paperPdfPath.split(/[/\\]/);
    const fileName = pathParts[pathParts.length - 1];
    // Remove timestamp prefix if present (format: timestamp-filename.pdf)
    const match = fileName.match(/^\d+-(.+)$/);
    return match ? match[1] : fileName;
  };

  // Get preview text (truncated abstract)
  const getPreview = () => {
    const abstract = item.submission.abstract || "";
    if (abstract.length <= 150) return abstract;
    return abstract.substring(0, 150) + "...";
  };

  // Calculate max score from evaluation scores
  const getMaxScore = () => {
    if (!item.evaluation) return undefined;
    return item.evaluation.scores.reduce((acc, s) => acc + s.maxPoints, 0);
  };

  const handleRowClick = () => {
    if (item.evaluation) {
      setShowPopup(prev => !prev);
    }
  };

  return (
    <>
      <div
        className={`px-6 py-4 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors relative group ${
          item.evaluation ? "cursor-pointer" : ""
        } ${showPopup ? "bg-zinc-100 dark:bg-zinc-800" : ""}`}
        onClick={handleRowClick}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-3 mb-1">
              <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                {item.submission.title || "Untitled"}
              </span>
              <span className="text-xs text-zinc-500 dark:text-zinc-500">
                ({item.submission.projectType})
              </span>
            </div>
            <div className="text-sm text-zinc-600 dark:text-zinc-400 mb-1">
              {getPdfName()}
            </div>
            <div className="text-xs text-zinc-500 dark:text-zinc-500 line-clamp-2">
              {getPreview()}
            </div>
          </div>

          <div className="flex items-center gap-4 flex-shrink-0">
            {item.evaluation && (
              <div className="text-right">
                <div className="text-lg font-semibold">
                  {item.evaluation.totalScore}
                  {getMaxScore() !== undefined && (
                    <span className="text-sm font-normal text-zinc-500 dark:text-zinc-500">
                      {" "}/ {getMaxScore()}
                    </span>
                  )}
                </div>
                <div className="text-xs text-zinc-500 dark:text-zinc-500">
                  pts
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {showPopup && item.evaluation && (
        <SubmissionPopup 
          submissionId={item.submission.id} 
          onClose={() => setShowPopup(false)}
        />
      )}
    </>
  );
}
