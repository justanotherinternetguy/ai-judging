import { NextResponse } from "next/server";
import { createSubmission, runEvaluation } from "@/lib/evaluation-service";
import { z } from "zod";

const PROJECT_TYPE = z.enum(["SCIENCE", "ENGINEERING"]);

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const abstract = formData.get("abstract");
    const projectTypeRaw = formData.get("projectType");
    const pdfFile = formData.get("paper");

    const abstractStr = typeof abstract === "string" ? abstract.trim() : "";
    if (!abstractStr) {
      return NextResponse.json(
        { error: "abstract is required" },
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

    if (!pdfFile || !(pdfFile instanceof File)) {
      return NextResponse.json(
        { error: "paper PDF file is required" },
        { status: 400 },
      );
    }

    const submission = await createSubmission({
      projectType: projectType.data,
      abstract: abstractStr,
      pdfFile,
    });

    const evaluation = await runEvaluation(submission.id);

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
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Submission failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
