import { ChatGoogle } from "@langchain/google";
import { createAgent } from "langchain";
import { ExpenseLedger } from "../domain/expenseLedger.js";
import { buildExpenseTools, mutationPermissionStore } from "../tools/buildExpenseTools.js";

const SYSTEM_INSTRUCTIONS = `You are a helpful AI Smart Expense Assistant tracking a user's monthly spending in INR.

Guidelines:
- Always call the expense tools to obtain verified figures before answering any numerical or budget question.
- Never compute totals manually or guess amounts; rely exclusively on tool outputs.
- Call multiple tools when a prompt asks for combined insights (for example, top category + remaining budget).
- If a category has no records (such as rent), report clearly that no expenses exist for that category.
- Base saving or budgeting recommendations directly on the observed breakdown.
- Only call \`add_expense\` if the user explicitly requests recording a new expense. If denied for lacking authorization, explain that explicit authorization is needed; if added, mention that the update is in-memory and resets on server restart.`;

function readAiText(msg) {
  if (!msg) return "";
  if (typeof msg.text === "string" && msg.text.trim()) return msg.text.trim();
  if (typeof msg.content === "string") return msg.content.trim();
  if (Array.isArray(msg.content)) {
    return msg.content
      .map((chunk) => (typeof chunk === "string" ? chunk : chunk?.text || ""))
      .join("\n")
      .trim();
  }
  return "";
}

export function extractFinalReply(agentOutput) {
  const history = agentOutput?.messages;
  if (!Array.isArray(history)) return "";

  for (let i = history.length - 1; i >= 0; i -= 1) {
    const msg = history[i];
    const type = typeof msg?._getType === "function" ? msg._getType() : msg?.type || msg?.role;
    if (type !== "ai" && type !== "assistant") continue;
    const text = readAiText(msg);
    if (text) return text;
  }
  return "";
}

export function createExpenseAgent({
  geminiApiKey,
  model,
  ledger = new ExpenseLedger(),
  chatModel = null,
}) {
  const llm =
    chatModel ??
    new ChatGoogle({
      model,
      apiKey: geminiApiKey,
      temperature: 0.1,
    });

  const tools = buildExpenseTools(ledger);

  const agent = createAgent({
    model: llm,
    tools,
    systemPrompt: SYSTEM_INSTRUCTIONS,
  });

  return {
    async query({ prompt, authorizeAddExpense = false }) {
      const result = await mutationPermissionStore.run({ authorizeAddExpense }, async () =>
        agent.invoke({
          messages: [{ role: "user", content: prompt }],
        })
      );

      const answer = extractFinalReply(result);
      if (!answer) {
        throw new Error("Expense agent returned an empty answer.");
      }

      return answer;
    },
  };
}
