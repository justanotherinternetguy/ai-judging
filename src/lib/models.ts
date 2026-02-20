import type { ProjectType } from "./rubric";

export interface Submission {
  id: string;
  createdAt: Date;
  projectType: ProjectType;
  title?: string | null;
  abstract: string;
  paperPdfPath: string;
  extractedText: string;
}

export interface EvaluationItemScore {
  itemId: string;
  score: number;
  comment: string;
}

export interface EvaluationSectionScore {
  sectionId: string;
  sectionLabel: string;
  maxPoints: number;
  score: number;
  comment: string;
  items: EvaluationItemScore[];
}

export interface Evaluation {
  id: string;
  createdAt: Date;
  rubricType: ProjectType;
  totalScore: number;
  overallComment: string;
  llmModel: string;
  rawResponse?: unknown;
  scores: EvaluationSectionScore[];
  comments: Record<string, string>;
  submissionId: string;
}

