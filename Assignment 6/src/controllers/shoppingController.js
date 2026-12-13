export function createShoppingController(shoppingAgent) {
  return async function handleShoppingChat(req, res) {
    try {
      const responseText = await shoppingAgent.chat(req.shoppingPrompt);

      if (typeof responseText !== "string" || responseText.trim().length === 0) {
        return res.status(502).json({ error: "Shopping advisor produced an empty response." });
      }

      return res.status(200).json({ response: responseText.trim() });
    } catch (error) {
      console.error("Shopping chat error:", error?.message || "Unknown error");
      return res.status(502).json({ error: "Shopping advisor is temporarily unavailable." });
    }
  };
}
