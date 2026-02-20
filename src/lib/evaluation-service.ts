import { prisma } from "@/lib/db";
import { getRubricForProjectType, type ProjectType } from "@/lib/rubric";
import { savePdf } from "@/lib/storage";
import { extractTextFromPdf, type ProgressCallback } from "@/lib/pdf";
import { evaluateProject, extractAbstractFromPdf } from "@/lib/llm/client";
import type { EvaluationSectionScore } from "@/lib/models";
import { setProgress } from "@/lib/progress-store";

export interface CreateSubmissionInput {
  projectType: ProjectType;
  abstract?: string;
  pdfFile?: File | { arrayBuffer: () => Promise<ArrayBuffer>; name: string; type: string };
  rawText?: string;
  title?: string | null;
  progressSessionId?: string;
  extractAbstract?: boolean;
}

export async function createSubmission(input: CreateSubmissionInput) {
  let relativePath: string;
  let extractedText: string;
  let abstract = input.abstract || "";

  // Handle raw text input (skip PDF processing)
  if (input.rawText) {
    extractedText = input.rawText.trim();
    relativePath = "raw-text"; // Placeholder path for raw text submissions
    
    // Abstract is required for raw text
    if (!abstract) {
      throw new Error("Abstract is required for raw text submissions");
    }
    
    // For raw text, immediately transition to evaluating
    if (input.progressSessionId) {
      setProgress(input.progressSessionId, {
        page: 0,
        totalPages: 0,
        wordsScanned: 0,
        status: "evaluating",
        llmThinking: "",
      });
    }
  } else if (input.pdfFile) {
    // Handle PDF file upload
    const saveResult = await savePdf(input.pdfFile);
    relativePath = saveResult.relativePath;
    
    // Initialize progress if session ID provided
    if (input.progressSessionId) {
      setProgress(input.progressSessionId, {
        page: 0,
        totalPages: 0,
        wordsScanned: 0,
        status: "scanning",
      });
    }
    
    // Set up progress callback if session ID provided
    let progressCallback: ProgressCallback | undefined;
    if (input.progressSessionId) {
      progressCallback = (progress) => {
        setProgress(input.progressSessionId!, {
          page: progress.page,
          totalPages: progress.totalPages,
          wordsScanned: progress.wordsScanned,
          status: "scanning",
        });
      };
    }

    try {
      extractedText = await extractTextFromPdf(relativePath, progressCallback);
      
      // Extract abstract from PDF if requested and not provided
      if (input.extractAbstract && !abstract) {
        if (input.progressSessionId) {
          setProgress(input.progressSessionId, {
            page: 0,
            totalPages: 0,
            wordsScanned: 0,
            status: "extracting_abstract",
            llmThinking: "",
          });
        }
        
        try {
          // Set up thinking callback for abstract extraction
          const onThinking = input.progressSessionId
            ? (chunk: string) => {
                setProgress(input.progressSessionId!, {
                  page: 0,
                  totalPages: 0,
                  wordsScanned: 0,
                  status: "extracting_abstract",
                  llmThinking: chunk,
                });
              }
            : undefined;
          
          abstract = await extractAbstractFromPdf({
            pdfText: extractedText,
            onThinking,
          });
        } catch (error) {
          // Mark progress as error
          if (input.progressSessionId) {
            setProgress(input.progressSessionId, {
              page: 0,
              totalPages: 0,
              wordsScanned: 0,
              status: "error",
              error: error instanceof Error ? error.message : "Failed to extract abstract",
            });
          }
          throw new Error(`Failed to extract abstract from PDF: ${error instanceof Error ? error.message : "Unknown error"}`);
        }
      }
      
      // Validate that we have an abstract at this point
      if (!abstract || abstract.trim().length === 0) {
        throw new Error("Abstract is required. Please provide an abstract or enable abstract extraction.");
      }
      
      // Mark PDF scanning/abstract extraction as complete, transition to evaluating
      if (input.progressSessionId) {
        setProgress(input.progressSessionId, {
          page: 0,
          totalPages: 0,
          wordsScanned: 0,
          status: "evaluating",
          llmThinking: "",
        });
      }
    } catch (error) {
      // Mark progress as error
      if (input.progressSessionId) {
        setProgress(input.progressSessionId, {
          page: 0,
          totalPages: 0,
          wordsScanned: 0,
          status: "error",
          error: error instanceof Error ? error.message : "Unknown error",
        });
      }
      throw error;
    }
  } else {
    throw new Error("Either pdfFile or rawText must be provided");
  }

  const submission = await prisma.submission.create({
    data: {
      projectType: input.projectType,
      abstract: abstract.trim(),
      paperPdfPath: relativePath,
      extractedText,
      title: input.title ?? null,
    },
  });
  return submission;
}

export async function runEvaluation(
  submissionId: string,
  progressSessionId?: string,
) {
  const submission = await prisma.submission.findUniqueOrThrow({
    where: { id: submissionId },
  });

  const rubric = getRubricForProjectType(submission.projectType as ProjectType);
  const projectContent = `--- ABSTRACT ---\n${submission.abstract}\n\n--- PAPER ---\n${submission.extractedText}`;

  // Set up thinking callback if progress session ID provided
  const onThinking = progressSessionId
    ? (chunk: string) => {
        setProgress(progressSessionId, {
          page: 0,
          totalPages: 0,
          wordsScanned: 0,
          status: "evaluating",
          llmThinking: chunk,
        });
      }
    : undefined;

  const result = await evaluateProject({
    projectContent,
    rubric,
    onThinking,
  });

  // Mark evaluation as complete
  if (progressSessionId) {
    setProgress(progressSessionId, {
      page: 0,
      totalPages: 0,
      wordsScanned: 0,
      status: "complete",
    });
  }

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

export async function getAllSubmissionsWithEvaluations() {
  const submissions = await prisma.submission.findMany({
    include: { evaluations: { orderBy: { createdAt: "desc" }, take: 1 } },
    orderBy: { createdAt: "desc" },
  });
  
  return submissions.map((submission) => {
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
  });
}
