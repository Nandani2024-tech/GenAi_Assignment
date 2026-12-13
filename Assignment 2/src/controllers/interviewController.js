export function createInterviewController(evaluator) {
  return async function evaluateInterviewAnswer(req, res) {
    try {
      const responseText = await evaluator.evaluate(req.evaluationInput);

      if (typeof responseText !== "string" || responseText.trim().length === 0) {
        return res.status(502).json({ error: "Evaluation model returned an empty answer." });
      }

      return res.status(200).json({ response: responseText.trim() });
    } catch (error) {
      console.error("Interview evaluation error:", error?.message || "Unknown error");
      return res.status(502).json({
        error: "Unable to complete interview evaluation right now.",
      });
    }
  };
}
