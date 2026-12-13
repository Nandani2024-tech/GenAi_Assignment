function hasNonEmptyString(value) {
  return typeof value === "string" && value.trim().length > 0;
}

/**
 * Validates POST /interview/evaluate request payloads before model invocation.
 */
export function validateEvaluationBody(req, res, next) {
  const payload = req.body;

  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return res.status(400).json({ error: "Payload must be a JSON object." });
  }

  const { topic, difficulty, question, candidateAnswer, referenceAnswer } = payload;

  if (!hasNonEmptyString(topic)) {
    return res.status(400).json({ error: "topic must be a non-empty string." });
  }
  if (!hasNonEmptyString(difficulty)) {
    return res.status(400).json({ error: "difficulty must be a non-empty string." });
  }
  if (!hasNonEmptyString(question)) {
    return res.status(400).json({ error: "question must be a non-empty string." });
  }
  if (!hasNonEmptyString(candidateAnswer)) {
    return res.status(400).json({ error: "candidateAnswer must be a non-empty string." });
  }

  if (referenceAnswer !== undefined && !hasNonEmptyString(referenceAnswer)) {
    return res.status(400).json({
      error: "referenceAnswer must be a non-empty string when supplied.",
    });
  }

  req.evaluationInput = {
    topic: topic.trim(),
    difficulty: difficulty.trim(),
    question: question.trim(),
    candidateAnswer: candidateAnswer.trim(),
    ...(referenceAnswer !== undefined ? { referenceAnswer: referenceAnswer.trim() } : {}),
  };

  return next();
}
