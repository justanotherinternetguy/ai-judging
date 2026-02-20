import { NextResponse } from "next/server";
import { createSubmission, runEvaluation, getAllSubmissionsWithEvaluations } from "@/lib/evaluation-service";
import { z } from "zod";
import { randomUUID } from "crypto";

const PROJECT_TYPE = z.enum(["SCIENCE", "ENGINEERING"]);

export async function GET() {
  try {
    const data = await getAllSubmissionsWithEvaluations();
    return NextResponse.json(data);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to fetch submissions";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const abstract = formData.get("abstract");
    const projectTypeRaw = formData.get("projectType");
    const inputTypeRaw = formData.get("inputType");
    const pdfFile = formData.get("paper");
    const rawText = formData.get("rawText");
    const progressSessionId = formData.get("progressSessionId");
    const extractAbstractRaw = formData.get("extractAbstract");

    const abstractStr = typeof abstract === "string" ? abstract.trim() : "";
    const extractAbstract = extractAbstractRaw === "true" || extractAbstractRaw === true;
    
    // Abstract is required unless we're extracting it from PDF
    if (!abstractStr && !extractAbstract) {
      return NextResponse.json(
        { error: "abstract is required unless extracting from PDF" },
        { status: 400 },
      );
    }
    
    // Can only extract abstract from PDF, not raw text
    if (extractAbstract && inputTypeRaw === "text") {
      return NextResponse.json(
        { error: "Abstract extraction is only available for PDF uploads" },
        { status: 400 },
      );
    }

    const projectType = PROJECT_TYPE.safeParse(projectTypeRaw);
    if (!projectType.success) {
      return NextResponse.json(
        { error: "projectType must be SCIENCE or ENGINEERING" },
        { status: 400 },
      );
    }

    const inputType = inputTypeRaw === "text" ? "text" : "pdf";

    if (inputType === "pdf") {
      if (!pdfFile || !(pdfFile instanceof File)) {
        return NextResponse.json(
          { error: "paper PDF file is required" },
          { status: 400 },
        );
      }
    } else {
      const rawTextStr = typeof rawText === "string" ? rawText.trim() : "";
      if (!rawTextStr) {
        return NextResponse.json(
          { error: "raw text is required" },
          { status: 400 },
        );
      }
    }

    const sessionId =
      typeof progressSessionId === "string"
        ? progressSessionId
        : randomUUID();

    const submission = await createSubmission({
      projectType: projectType.data,
      abstract: abstractStr || undefined, // Pass undefined if empty and extracting
      pdfFile: inputType === "pdf" ? pdfFile as File : undefined,
      rawText: inputType === "text" ? (rawText as string) : undefined,
      progressSessionId: sessionId,
      extractAbstract: extractAbstract,
    });

    const evaluation = await runEvaluation(submission.id, sessionId);

    return NextResponse.json({
      submission: {
        id: submission.id,
        createdAt: submission.createdAt,
        projectType: submission.projectType,
        title: submission.title,
        abstract: submission.abstract,
      },
      evaluation: {
        id: evaluation.id,
        createdAt: evaluation.createdAt,
        rubricType: evaluation.rubricType,
        totalScore: evaluation.totalScore,
        overallComment: evaluation.overallComment,
        llmModel: evaluation.llmModel,
        scores: evaluation.scores,
        comments: evaluation.comments,
      },
      progressSessionId: sessionId,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Submission failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
