import OpenAI from "openai";
import {
  evaluationResponseSchema,
  type EvaluationResponse,
} from "./schema";
import { buildSystemPrompt, buildUserPrompt } from "./prompt";
import type { RubricDefinition } from "@/lib/rubric";
import type { EvaluationSectionScore } from "@/lib/models";

const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
const DEFAULT_MODEL = "gpt-4o-mini";

export interface EvaluateProjectInput {
  projectContent: string;
  rubric: RubricDefinition;
}

export interface EvaluateProjectResult {
  totalScore: number;
  overallComment: string;
  scores: EvaluationSectionScore[];
  comments: Record<string, string>;
  llmModel: string;
  rawResponse: unknown;
}

function parseAndValidate(raw: string): EvaluationResponse {
  const stripped = raw.replace(/^```json\s*/i, "").replace(/\s*```\s*$/i, "").trim();
  const parsed = JSON.parse(stripped) as unknown;
  return evaluationResponseSchema.parse(parsed);
}

function toSectionScores(response: EvaluationResponse): EvaluationSectionScore[] {
  return response.sections.map((s) => ({
    sectionId: s.sectionId,
    sectionLabel: s.sectionLabel,
    maxPoints: s.maxPoints,
    score: s.score,
    comment: s.comment,
    items: s.items.map((i) => ({
      itemId: i.itemId,
      score: i.score,
      comment: i.comment,
    })),
  }));
}

function toCommentsMap(response: EvaluationResponse): Record<string, string> {
  const out: Record<string, string> = {};
  for (const s of response.sections) {
    out[s.sectionId] = s.comment;
    for (const i of s.items) {
      out[i.itemId] = i.comment;
    }
  }
  return out;
}

export async function evaluateProject(
  input: EvaluateProjectInput,
): Promise<EvaluateProjectResult> {
  const model = process.env.LLM_MODEL ?? DEFAULT_MODEL;
  const systemPrompt = buildSystemPrompt(input.rubric);
  const userPrompt = buildUserPrompt(input.rubric, input.projectContent);

  if (!OPENAI_API_KEY) {
    throw new Error(
      "OPENAI_API_KEY is not set. Set it in .env to use the LLM judge.",
    );
  }

  const openai = new OpenAI({ apiKey: OPENAI_API_KEY });

  const completion = await openai.chat.completions.create({
    model,
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
    response_format: { type: "json_object" },
    temperature: 0.2,
  });

  const content = completion.choices[0]?.message?.content;
  if (!content) {
    throw new Error("LLM returned no content");
  }

  const response = parseAndValidate(content);
  return {
    totalScore: response.totalScore,
    overallComment: response.overallComment,
    scores: toSectionScores(response),
    comments: toCommentsMap(response),
    llmModel: model,
    rawResponse: response,
  };
}
