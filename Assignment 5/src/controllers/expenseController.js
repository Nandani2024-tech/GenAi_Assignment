export function createExpenseController(expenseAgent) {
  return async function handleExpensesChat(req, res) {
    try {
      const responseText = await expenseAgent.query(req.expenseRequest);

      if (typeof responseText !== "string" || responseText.trim().length === 0) {
        return res.status(502).json({ error: "Expense assistant returned an empty reply." });
      }

      return res.status(200).json({ response: responseText.trim() });
    } catch (error) {
      console.error("Expense chat error:", error?.message || "Unknown error");
      return res.status(502).json({ error: "Expense assistant is temporarily unavailable." });
    }
  };
}
