import type { RubricDefinition } from "@/lib/rubric";

function formatRubricForPrompt(rubric: RubricDefinition): string {
  const lines: string[] = [];
  for (const section of rubric.sections) {
    lines.push(`${section.label} (${section.maxPoints} pts total)`);
    for (const item of section.items) {
      lines.push(`  - ${item.label} (up to ${item.maxPoints} pts) [id: ${item.id}]`);
    }
    lines.push("");
  }
  return lines.join("\n");
}

function buildJsonSchemaExample(rubric: RubricDefinition): string {
  const sections = rubric.sections.map((s) => ({
    sectionId: s.id,
    sectionLabel: s.label,
    maxPoints: s.maxPoints,
    score: 0,
    comment: "Brief section justification",
    items: s.items.map((i) => ({
      itemId: i.id,
      score: 0,
      comment: "Brief criterion justification",
    })),
  }));
  return JSON.stringify({ totalScore: 0, overallComment: "...", sections }, null, 2);
}

export function buildSystemPrompt(rubric: RubricDefinition): string {
  const kind =
    rubric.type === "SCIENCE"
      ? "science (hypothesis-driven research)"
      : "engineering (problem-solving and prototype)";
  return `You are an experienced science fair judge. Evaluate the given project strictly according to the provided rubric. The project is a ${kind} project.

Your response must be valid JSON only, with no surrounding text or markdown. Use the exact structure provided. For each rubric item, assign points from 0 up to the maximum for that item, and write a short justification. Section scores must equal the sum of item scores in that section. Total score must equal the sum of all section scores.`;
}

export function buildUserPrompt(
  rubric: RubricDefinition,
  projectContent: string,
): string {
  const rubricText = formatRubricForPrompt(rubric);
  const jsonExample = buildJsonSchemaExample(rubric);

  return `## Rubric to apply

${rubricText}

## Required JSON shape

Return only a single JSON object in this exact shape (use the rubric's section and item ids):

${jsonExample}

## Project to evaluate

--- ABSTRACT ---
${projectContent.split("--- ABSTRACT ---")[1]?.split("--- PAPER ---")[0]?.trim() ?? projectContent}

--- PAPER ---
${projectContent.includes("--- PAPER ---") ? projectContent.split("--- PAPER ---")[1]?.trim() ?? "" : "(no full paper text)"}`;
}
