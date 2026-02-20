"use client";

import { useState, useRef } from "react";
import { QueueItem } from "./QueueTab";
import { SubmissionPopup } from "./SubmissionPopup";

interface SubmissionRowProps {
  item: QueueItem;
  onRemove: () => void;
}

export function SubmissionRow({ item, onRemove }: SubmissionRowProps) {
  const [showPopup, setShowPopup] = useState(false);
  const rowRef = useRef<HTMLDivElement>(null);

  const getStatusColor = () => {
    switch (item.status) {
      case "pending":
        return "text-zinc-500 dark:text-zinc-400";
      case "processing":
        return "text-blue-600 dark:text-blue-400";
      case "completed":
        return "text-green-600 dark:text-green-400";
      case "error":
        return "text-red-600 dark:text-red-400";
    }
  };

  const getStatusText = () => {
    switch (item.status) {
      case "pending":
        return "Pending";
      case "processing":
        return "Processing...";
      case "completed":
        return "Completed";
      case "error":
        return "Error";
    }
  };

  const handleRowClick = () => {
    if (item.status === "completed" && item.submissionId) {
      setShowPopup(prev => !prev);
    }
  };

  return (
    <>
      <div
        ref={rowRef}
        className={`px-6 py-4 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors relative group ${
          item.status === "completed" && item.submissionId ? "cursor-pointer" : ""
        } ${showPopup ? "bg-zinc-100 dark:bg-zinc-800" : ""}`}
        onClick={handleRowClick}
      >
        <div className="flex items-center justify-between gap-4">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-3">
              <span className={`text-sm font-medium ${getStatusColor()}`}>
                {getStatusText()}
              </span>
              <span className="text-sm text-zinc-600 dark:text-zinc-400 truncate">
                {item.fileName}
              </span>
              <span className="text-xs text-zinc-500 dark:text-zinc-500">
                ({item.projectType})
              </span>
            </div>
            {item.error && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                {item.error}
              </p>
            )}
          </div>

          <div className="flex items-center gap-4">
            {item.status === "completed" && item.totalScore !== undefined && (
              <div className="text-right">
                <div className="text-lg font-semibold">
                  {item.totalScore}
                  {item.maxScore !== undefined && (
                    <span className="text-sm font-normal text-zinc-500 dark:text-zinc-500">
                      {" "}/ {item.maxScore}
                    </span>
                  )}
                </div>
                <div className="text-xs text-zinc-500 dark:text-zinc-500">
                  pts
                </div>
              </div>
            )}
            
            {item.status === "pending" && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onRemove();
                }}
                className="text-xs text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300"
              >
                Remove
              </button>
            )}
          </div>
        </div>

        {item.status === "processing" && (
          <div className="mt-2">
            <div className="w-full h-1 bg-zinc-200 dark:bg-zinc-700 rounded-full overflow-hidden">
              <div className="h-full bg-blue-600 dark:bg-blue-400 rounded-full animate-pulse" style={{ width: "100%" }} />
            </div>
          </div>
        )}
      </div>

      {showPopup && item.submissionId && (
        <SubmissionPopup 
          submissionId={item.submissionId} 
          onClose={() => setShowPopup(false)}
        />
      )}
    </>
  );
}
