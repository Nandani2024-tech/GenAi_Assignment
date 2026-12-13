export function createHelpdeskController(helpdeskAgent) {
  return async function handleHelpdeskChat(req, res) {
    try {
      const reply = await helpdeskAgent.ask(req.helpdeskPrompt);
      if (typeof reply !== "string" || reply.trim().length === 0) {
        return res.status(502).json({ error: "Helpdesk agent produced an empty reply." });
      }
      return res.status(200).json({ response: reply.trim() });
    } catch (error) {
      console.error("Helpdesk chat error:", error?.message || "Unknown error");
      return res.status(502).json({ error: "Helpdesk service is temporarily unavailable." });
    }
  };
}
