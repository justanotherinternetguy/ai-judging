import OpenAI from "openai";
import { evaluationResponseSchema, type EvaluationResponse } from "./schema";
import { buildSystemPrompt, buildUserPrompt } from "./prompt";
import type { RubricDefinition } from "@/lib/rubric";
import type { EvaluationSectionScore } from "@/lib/models";

const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;
const DEFAULT_MODEL = "arcee-ai/trinity-large-preview:free";

export interface ExtractAbstractInput {
  pdfText: string;
  onThinking?: (chunk: string) => void;
}

export async function extractAbstractFromPdf(
  input: ExtractAbstractInput,
): Promise<string> {
  const model = process.env.LLM_MODEL ?? DEFAULT_MODEL;
  
  if (!OPENROUTER_API_KEY) {
    throw new Error(
      "OPENROUTER_API_KEY is not set. Set it in .env to use the LLM judge.",
    );
  }

  const openai = new OpenAI({
    apiKey: OPENROUTER_API_KEY,
    baseURL: "https://openrouter.ai/api/v1",
  });

  const systemPrompt = `You are an expert at extracting abstracts from academic papers and research documents. 
Your task is to identify and extract the abstract section from the provided document text. 
Return ONLY the abstract text itself, with no additional commentary, labels, or explanations.
If no clear abstract is found, extract the most relevant summary or introduction paragraph that serves as an abstract.`;

  const userPrompt = `Extract the abstract from the following document text. Return only the abstract text, nothing else:

${input.pdfText.substring(0, 10000)}${input.pdfText.length > 10000 ? "\n\n[Document truncated for length...]" : ""}`;

  let fullContent = "";
  let accumulatedThinking = "";

  // Use streaming if callback is provided
  if (input.onThinking) {
    const stream = await openai.chat.completions.create({
      model,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      temperature: 0.3,
      stream: true,
    });

    let finishReason: string | null = null;
    for await (const chunk of stream) {
      const delta = chunk.choices[0]?.delta?.content;
      if (delta) {
        fullContent += delta;
        accumulatedThinking += delta;
        
        // Call the callback with accumulated thinking
        const displayThinking = accumulatedThinking.length > 2000
          ? "..." + accumulatedThinking.slice(-2000)
          : accumulatedThinking;
        input.onThinking(displayThinking);
      }
      
      if (chunk.choices[0]?.finish_reason) {
        finishReason = chunk.choices[0].finish_reason;
      }
    }
    
    if (finishReason && finishReason !== "stop") {
      throw new Error(
        `LLM stream ended unexpectedly with reason: ${finishReason}. ` +
        `Content received: ${fullContent.substring(0, 500)}`
      );
    }
  } else {
    // Non-streaming mode
    const completion = await openai.chat.completions.create({
      model,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      temperature: 0.3,
    });

    fullContent = completion.choices[0]?.message?.content || "";
  }

  if (!fullContent) {
    throw new Error("LLM returned no abstract content");
  }

  // Clean up the response - remove any markdown formatting or extra text
  let cleaned = fullContent.trim();
  
  // Remove markdown code blocks if present
  cleaned = cleaned.replace(/^```[\w]*\s*/i, "");
  cleaned = cleaned.replace(/\s*```\s*$/i, "");
  
  // Remove common prefixes like "Abstract:" or "The abstract is:"
  cleaned = cleaned.replace(/^(abstract|the abstract is?):\s*/i, "");
  
  return cleaned.trim();
}

export interface EvaluateProjectInput {
  projectContent: string;
  rubric: RubricDefinition;
  onThinking?: (chunk: string) => void;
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
  if (!raw || raw.trim().length === 0) {
    throw new Error("LLM returned empty response");
  }

  let cleaned = raw.trim();
  
  // Remove markdown code blocks if present
  cleaned = cleaned.replace(/^```json\s*/i, "");
  cleaned = cleaned.replace(/^```\s*/i, "");
  cleaned = cleaned.replace(/\s*```\s*$/i, "");
  cleaned = cleaned.trim();
  
  // Try to extract JSON object if there's extra text
  // Look for first { and last } to extract JSON object
  const firstBrace = cleaned.indexOf("{");
  const lastBrace = cleaned.lastIndexOf("}");
  
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    cleaned = cleaned.substring(firstBrace, lastBrace + 1);
  }
  
  // If still no JSON object found, try to find it in the content
  if (!cleaned.startsWith("{")) {
    const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      cleaned = jsonMatch[0];
    }
  }
  
  if (!cleaned || cleaned.trim().length === 0) {
    throw new Error(`Failed to extract JSON from LLM response. Raw content: ${raw.substring(0, 200)}...`);
  }
  
  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned);
  } catch (error) {
    throw new Error(
      `Failed to parse JSON from LLM response. Error: ${error instanceof Error ? error.message : String(error)}. ` +
      `Content preview: ${cleaned.substring(0, 500)}`
    );
  }
  
  try {
    return evaluationResponseSchema.parse(parsed);
  } catch (error) {
    throw new Error(
      `LLM response validation failed: ${error instanceof Error ? error.message : String(error)}. ` +
      `Response: ${JSON.stringify(parsed, null, 2).substring(0, 1000)}`
    );
  }
}

function toSectionScores(
  response: EvaluationResponse,
): EvaluationSectionScore[] {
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

  if (!OPENROUTER_API_KEY) {
    throw new Error(
      "OPENROUTER_API_KEY is not set. Set it in .env to use the LLM judge.",
    );
  }

  const openai = new OpenAI({
    apiKey: OPENROUTER_API_KEY,
    baseURL: "https://openrouter.ai/api/v1",
  });

  let fullContent = "";
  let accumulatedThinking = "";

  // Use streaming if callback is provided
  if (input.onThinking) {
    const stream = await openai.chat.completions.create({
      model,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      response_format: { type: "json_object" },
      temperature: 0.2,
      stream: true,
    });

    let finishReason: string | null = null;
    for await (const chunk of stream) {
      const delta = chunk.choices[0]?.delta?.content;
      if (delta) {
        fullContent += delta;
        accumulatedThinking += delta;
        
        // Call the callback with accumulated thinking
        // Limit the displayed thinking to last 2000 chars to avoid overwhelming the UI
        const displayThinking = accumulatedThinking.length > 2000
          ? "..." + accumulatedThinking.slice(-2000)
          : accumulatedThinking;
        input.onThinking(displayThinking);
      }
      
      // Track finish reason
      if (chunk.choices[0]?.finish_reason) {
        finishReason = chunk.choices[0].finish_reason;
      }
    }
    
    // Check if stream completed properly
    if (finishReason && finishReason !== "stop") {
      throw new Error(
        `LLM stream ended unexpectedly with reason: ${finishReason}. ` +
        `Content received: ${fullContent.substring(0, 500)}`
      );
    }
  } else {
    // Non-streaming mode (backward compatibility)
    const completion = await openai.chat.completions.create({
      model,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      response_format: { type: "json_object" },
      temperature: 0.2,
    });

    fullContent = completion.choices[0]?.message?.content || "";
  }

  if (!fullContent) {
    throw new Error("LLM returned no content");
  }

  const response = parseAndValidate(fullContent);
  const sectionScores = toSectionScores(response);
  
  // Calculate totalScore from section scores to ensure accuracy
  // The LLM's totalScore might be incorrect, so we calculate it ourselves
  const calculatedTotalScore = sectionScores.reduce((sum, section) => sum + section.score, 0);
  
  return {
    totalScore: calculatedTotalScore,
    overallComment: response.overallComment,
    scores: sectionScores,
    comments: toCommentsMap(response),
    llmModel: model,
    rawResponse: response,
  };
}
