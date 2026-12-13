export function createCareerController(careerAgent) {
  return async function handleCareerAnalyze(req, res) {
    try {
      const responseText = await careerAgent.analyze(req.careerProfile);

      if (typeof responseText !== "string" || responseText.trim().length === 0) {
        return res.status(502).json({ error: "Career agent returned an empty analysis." });
      }

      return res.status(200).json({ response: responseText.trim() });
    } catch (error) {
      console.error("Career analysis error:", error?.message || "Unknown error");
      return res.status(502).json({
        error: "Career research service is currently unavailable.",
      });
    }
  };
}
