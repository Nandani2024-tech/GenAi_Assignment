import assert from "node:assert/strict";
import { AIMessage, FakeToolCallingModel } from "langchain";
import { getConfig } from "../src/config.js";
import { ExpenseLedger } from "../src/domain/expenseLedger.js";
import { buildExpenseTools, mutationPermissionStore } from "../src/tools/buildExpenseTools.js";
import { createExpenseAgent } from "../src/agent/expenseAgent.js";
import { buildExpenseApp } from "../src/index.js";

async function withServer(app, fn) {
  const server = await new Promise((resolve) => {
    const s = app.listen(0, "127.0.0.1", () => resolve(s));
  });
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  try {
    await fn(baseUrl);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

async function postChat(baseUrl, body) {
  const res = await fetch(`${baseUrl}/expenses/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
  const data = await res.json();
  return { status: res.status, data };
}

function verifyLedgerCalculations() {
  const ledger = new ExpenseLedger();

  assert.equal(ledger.getTotalExpenditure().total, 13500);
  assert.equal(ledger.getCategoryExpenditure("FOOD").total, 2200);
  assert.equal(ledger.getCategoryExpenditure("travel").total, 1800);
  assert.equal(ledger.getCategoryExpenditure("shopping").total, 5500);
  assert.equal(ledger.getCategoryExpenditure("entertainment").total, 2200);
  assert.equal(ledger.getCategoryExpenditure("utilities").total, 1800);

  const rent = ledger.getCategoryExpenditure("rent");
  assert.equal(rent.found, false);

  const breakdown = ledger.getCategoryBreakdown();
  assert.equal(breakdown.topCategory.category, "shopping");
  assert.equal(breakdown.topCategory.amount, 5500);

  const budget = ledger.getBudgetSummary();
  assert.equal(budget.remainingBudget, 6500);

  const proposed = ledger.getBudgetSummary(8000);
  assert.equal(proposed.withinBudget, false);
  assert.equal(proposed.shortfall, 1500);

  const denied = ledger.addExpense({ category: "food", amount: 250, isAuthorized: false });
  assert.equal(denied.added, false);

  const isolated = new ExpenseLedger();
  const added = isolated.addExpense({ category: "food", amount: 250, isAuthorized: true });
  assert.equal(added.added, true);
  assert.equal(isolated.getTotalExpenditure().total, 13750);

  console.log("PASS: ExpenseLedger deterministic math and mutation guards passed.");
}

async function verifyToolsAndAgent() {
  const ledger = new ExpenseLedger();
  const tools = buildExpenseTools(ledger);
  const map = Object.fromEntries(tools.map((t) => [t.name, t]));

  assert.equal(JSON.parse(await map.get_total_expenses.invoke({})).total, 13500);
  assert.equal(JSON.parse(await map.get_category_expenses.invoke({ category: "food" })).total, 2200);
  assert.equal(JSON.parse(await map.get_expense_breakdown.invoke({})).topCategory.category, "shopping");
  assert.equal(JSON.parse(await map.get_budget_status.invoke({ proposedAmount: 8000 })).shortfall, 1500);

  await assert.rejects(async () => map.get_category_expenses.invoke({ category: " " }));
  await assert.rejects(async () => map.get_budget_status.invoke({ proposedAmount: 0 }));

  const unauthorizedAdd = JSON.parse(
    await mutationPermissionStore.run({ authorizeAddExpense: false }, () =>
      map.add_expense.invoke({ category: "food", amount: 100 })
    )
  );
  assert.equal(unauthorizedAdd.added, false);

class ScriptedToolModel extends FakeToolCallingModel {
  constructor(toolCalls, buildFinalReply, indexRef = undefined) {
    super({ toolCalls, indexRef });
    this.buildFinalReply = buildFinalReply;
  }

  bindTools(tools) {
    const bound = new ScriptedToolModel(this.toolCalls, this.buildFinalReply, this.indexRef);
    bound.tools = [...this.tools, ...tools];
    return bound;
  }

  async _generate(messages, options, runManager) {
    const toolMsgs = messages.filter((m) => m._getType?.() === "tool");
    if (toolMsgs.length > 0) {
      const text = this.buildFinalReply(toolMsgs);
      return {
        generations: [{ text, message: new AIMessage(text) }],
        llmOutput: {},
      };
    }
    return super._generate(messages, options, runManager);
  }
}

  const stubModel = new ScriptedToolModel(
    [
      [
        { name: "get_total_expenses", args: {}, id: "t1" },
        { name: "get_budget_status", args: { proposedAmount: 8000 }, id: "t2" },
      ],
      [],
    ],
    (toolMsgs) => {
      const combined = toolMsgs.map((m) => String(m.content)).join(" ");
      assert.ok(combined.includes("13500"));
      assert.ok(combined.includes("1500"));
      return "You have spent INR 13,500 out of INR 20,000, leaving INR 6,500. Spending another INR 8,000 would exceed your budget by INR 1,500.";
    }
  );

  const agent = createExpenseAgent({
    geminiApiKey: "stub-key",
    model: "gemini-2.5-flash",
    ledger: new ExpenseLedger(),
    chatModel: stubModel,
  });

  await withServer(buildExpenseApp(agent), async (baseUrl) => {
    const bad1 = await postChat(baseUrl, { prompt: " " });
    assert.equal(bad1.status, 400);

    const bad2 = await postChat(baseUrl, { prompt: "Ok", authorizeAddExpense: "true" });
    assert.equal(bad2.status, 400);

    const bad3 = await postChat(baseUrl, "{ bad");
    assert.equal(bad3.status, 400);

    const ok = await postChat(baseUrl, { prompt: "Can I spend another INR 8,000?" });
    assert.equal(ok.status, 200);
    assert.ok(ok.data.response.includes("1,500"));
  });

  await withServer(
    buildExpenseApp({
      async query() {
        throw new Error("Simulated upstream outage");
      },
    }),
    async (baseUrl) => {
      const { status, data } = await postChat(baseUrl, { prompt: "Total?" });
      assert.equal(status, 502);
      assert.equal(data.error.includes("Simulated"), false);
    }
  );

  console.log("PASS: Zod tool validation, multi-tool agent, and 502 handling passed.");
}

async function verifyLivePrompts() {
  const config = getConfig();
  const agent = createExpenseAgent({
    geminiApiKey: config.geminiApiKey,
    model: config.model,
  });

  await withServer(buildExpenseApp(agent), async (baseUrl) => {
    const prompts = [
      "How much have I spent?",
      "How much did I spend on food?",
      "Which category is highest?",
      "How much budget remains?",
      "Can I spend another INR 8,000?",
      "How can I reduce expenses?",
      "How much did I spend on rent?",
    ];

    for (const prompt of prompts) {
      const { status, data } = await postChat(baseUrl, { prompt });
      assert.equal(status, 200);
      console.log(`\nPrompt: ${prompt}\nResponse:`, JSON.stringify(data, null, 2));
    }
  });
}

verifyLedgerCalculations();
await verifyToolsAndAgent();
if (process.argv.includes("--live")) {
  await verifyLivePrompts();
}
