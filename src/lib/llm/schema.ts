import { z } from "zod";

export const evaluationItemScoreSchema = z.object({
  itemId: z.string(),
  score: z.number().min(0),
  comment: z.string(),
});

export const evaluationSectionResponseSchema = z.object({
  sectionId: z.string(),
  sectionLabel: z.string(),
  maxPoints: z.number(),
  score: z.number().min(0),
  comment: z.string(),
  items: z.array(evaluationItemScoreSchema),
});

export const evaluationResponseSchema = z.object({
  totalScore: z.number().min(0),
  overallComment: z.string(),
  sections: z.array(evaluationSectionResponseSchema),
});

export type EvaluationResponse = z.infer<typeof evaluationResponseSchema>;
export type EvaluationSectionResponse = z.infer<
  typeof evaluationSectionResponseSchema
>;
export type EvaluationItemScoreResponse = z.infer<
  typeof evaluationItemScoreSchema
>;
