/**
 * Builds the Express controller for POST /support/reply.
 */
export function createSupportController(supportResponder) {
  return async function handleSupportReply(req, res) {
    try {
      const responseText = await supportResponder.draftReply(req.validatedSupportInput);

      if (typeof responseText !== "string" || responseText.trim().length === 0) {
        return res.status(502).json({ error: "Failed to generate a valid support response." });
      }

      return res.status(200).json({ response: responseText.trim() });
    } catch (error) {
      console.error("Support reply generation failed:", error?.message || "Unexpected error");
      return res.status(502).json({
        error: "Support reply service is temporarily unavailable.",
      });
    }
  };
}
