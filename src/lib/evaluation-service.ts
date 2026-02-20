import { prisma } from "@/lib/db";
import { getRubricForProjectType, type ProjectType } from "@/lib/rubric";
import { savePdf } from "@/lib/storage";
import { extractTextFromPdf } from "@/lib/pdf";
import { evaluateProject } from "@/lib/llm/client";
import type { EvaluationSectionScore } from "@/lib/models";

export interface CreateSubmissionInput {
  projectType: ProjectType;
  abstract: string;
  pdfFile: File | { arrayBuffer: () => Promise<ArrayBuffer>; name: string; type: string };
  title?: string | null;
}

export async function createSubmission(input: CreateSubmissionInput) {
  const { relativePath } = await savePdf(input.pdfFile);
  const extractedText = await extractTextFromPdf(relativePath);

  const submission = await prisma.submission.create({
    data: {
      projectType: input.projectType,
      abstract: input.abstract,
      paperPdfPath: relativePath,
      extractedText,
      title: input.title ?? null,
    },
  });
  return submission;
}

export async function runEvaluation(submissionId: string) {
  const submission = await prisma.submission.findUniqueOrThrow({
    where: { id: submissionId },
  });

  const rubric = getRubricForProjectType(submission.projectType as ProjectType);
  const projectContent = `--- ABSTRACT ---\n${submission.abstract}\n\n--- PAPER ---\n${submission.extractedText}`;

  const result = await evaluateProject({
    projectContent,
    rubric,
  });

  const evaluation = await prisma.evaluation.create({
    data: {
      submissionId,
      rubricType: submission.projectType,
      totalScore: result.totalScore,
      overallComment: result.overallComment,
      llmModel: result.llmModel,
      rawResponse: JSON.stringify(result.rawResponse),
      scores: JSON.parse(JSON.stringify(result.scores)),
      comments: JSON.parse(JSON.stringify(result.comments)),
    },
  });
  return evaluation;
}

export async function getSubmissionWithEvaluation(id: string) {
  const submission = await prisma.submission.findUniqueOrThrow({
    where: { id },
    include: { evaluations: { orderBy: { createdAt: "desc" }, take: 1 } },
  });
  const evaluation = submission.evaluations[0] ?? null;
  return {
    submission: {
      id: submission.id,
      createdAt: submission.createdAt,
      projectType: submission.projectType,
      title: submission.title,
      abstract: submission.abstract,
      paperPdfPath: submission.paperPdfPath,
    },
    evaluation: evaluation
      ? {
          id: evaluation.id,
          createdAt: evaluation.createdAt,
          rubricType: evaluation.rubricType,
          totalScore: evaluation.totalScore,
          overallComment: evaluation.overallComment,
          llmModel: evaluation.llmModel,
          scores: evaluation.scores as unknown as EvaluationSectionScore[],
          comments: evaluation.comments as unknown as Record<string, string>,
        }
      : null,
  };
}
