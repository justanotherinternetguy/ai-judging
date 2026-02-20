import Link from "next/link";
import { notFound } from "next/navigation";
import { getSubmissionWithEvaluation } from "@/lib/evaluation-service";

interface EvaluationSectionScore {
  sectionId: string;
  sectionLabel: string;
  maxPoints: number;
  score: number;
  comment: string;
  items: { itemId: string; score: number; comment: string }[];
}

async function getData(id: string) {
  try {
    return await getSubmissionWithEvaluation(id);
  } catch {
    return null;
  }
}

export default async function SubmissionResultPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const data = await getData(id);
  if (!data) notFound();

  const { submission, evaluation } = data;
  if (!evaluation) {
    return (
      <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100">
        <main className="mx-auto max-w-2xl px-4 py-12">
          <p className="text-zinc-600 dark:text-zinc-400">
            No evaluation yet for this submission.
          </p>
          <Link href="/" className="text-sm text-blue-600 dark:text-blue-400 mt-4 inline-block">
            Back to submit
          </Link>
        </main>
      </div>
    );
  }

  const scores = evaluation.scores as EvaluationSectionScore[];
  const totalMax = scores.reduce((acc, s) => acc + s.maxPoints, 0);

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100">
      <main className="mx-auto max-w-3xl px-4 py-12">
        <Link href="/" className="text-sm text-blue-600 dark:text-blue-400 mb-6 inline-block">
          ← Back to submit
        </Link>

        <h1 className="text-2xl font-semibold tracking-tight mb-2">
          Evaluation result
        </h1>
        <p className="text-zinc-600 dark:text-zinc-400 mb-8">
          {submission.projectType} project · evaluated {new Date(evaluation.createdAt).toLocaleString()}
        </p>

        <div className="rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-6 mb-8">
          <div className="flex items-baseline gap-2 mb-1">
            <span className="text-3xl font-bold">{evaluation.totalScore}</span>
            <span className="text-zinc-500">/ {totalMax} pts</span>
          </div>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Model: {evaluation.llmModel}
          </p>
        </div>

        <div className="mb-8">
          <h2 className="text-lg font-medium mb-2">Overall feedback</h2>
          <p className="rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-4 text-sm whitespace-pre-wrap">
            {evaluation.overallComment}
          </p>
        </div>

        <div className="space-y-6">
          <h2 className="text-lg font-medium">Rubric breakdown</h2>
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

        <div className="mt-8 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-4">
          <h3 className="text-sm font-medium mb-2">Abstract</h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400 whitespace-pre-wrap">
            {submission.abstract}
          </p>
        </div>
      </main>
    </div>
  );
}
