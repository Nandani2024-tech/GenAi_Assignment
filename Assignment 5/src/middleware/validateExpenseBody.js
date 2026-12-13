/**
 * Validates POST /expenses/chat request payloads before invoking the agent.
 */
export function validateExpenseBody(req, res, next) {
  const body = req.body;

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return res.status(400).json({ error: "Request body must be a JSON object." });
  }

  const { prompt, authorizeAddExpense } = body;

  if (typeof prompt !== "string" || prompt.trim().length === 0) {
    return res.status(400).json({ error: "prompt must be a non-empty string." });
  }

  if (authorizeAddExpense !== undefined && typeof authorizeAddExpense !== "boolean") {
    return res.status(400).json({ error: "authorizeAddExpense must be a boolean if provided." });
  }

  req.expenseRequest = {
    prompt: prompt.trim(),
    authorizeAddExpense: authorizeAddExpense === true,
  };

  return next();
}
