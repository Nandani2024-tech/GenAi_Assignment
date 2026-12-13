export const SCORING_LEVELS = Object.freeze([
  { range: "9-10", label: "Correct", criteria: "Accurate, clear, and complete for the target difficulty." },
  { range: "6-8", label: "Mostly correct", criteria: "Core idea is right with minor gaps or missing nuance." },
  { range: "3-5", label: "Partially correct", criteria: "Shows partial intuition but omits essential concepts." },
  { range: "0-2", label: "Incorrect or Irrelevant", criteria: "Contains fundamental errors or does not answer the question." },
]);

export function formatRubricText() {
  return SCORING_LEVELS.map((band) => `- ${band.range} (${band.label}): ${band.criteria}`).join("\n");
}
