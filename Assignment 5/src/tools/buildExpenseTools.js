import { AsyncLocalStorage } from "node:async_hooks";
import { tool } from "langchain";
import { z } from "zod";

export const mutationPermissionStore = new AsyncLocalStorage();

export function buildExpenseTools(ledger) {
  const getTotalExpenses = tool(
    async () => {
      console.log("[NandaniExpenseTool] get_total_expenses args={}");
      return JSON.stringify(ledger.getTotalExpenditure());
    },
    {
      name: "get_total_expenses",
      description: "Returns total INR spent across all recorded expenses this month.",
      schema: z.object({}),
    }
  );

  const getCategoryExpenses = tool(
    async ({ category }) => {
      console.log(`[NandaniExpenseTool] get_category_expenses args=${JSON.stringify({ category })}`);
      return JSON.stringify(ledger.getCategoryExpenditure(category));
    },
    {
      name: "get_category_expenses",
      description: "Returns total INR spent for one category (e.g. food, travel, shopping) or indicates if not recorded.",
      schema: z.object({
        category: z.string().trim().min(1).describe("Expense category to query."),
      }),
    }
  );

  const getExpenseBreakdown = tool(
    async () => {
      console.log("[NandaniExpenseTool] get_expense_breakdown args={}");
      return JSON.stringify(ledger.getCategoryBreakdown());
    },
    {
      name: "get_expense_breakdown",
      description: "Returns spending grouped by category in INR from highest to lowest, plus top spending category.",
      schema: z.object({}),
    }
  );

  const getBudgetStatus = tool(
    async ({ proposedAmount }) => {
      console.log(`[NandaniExpenseTool] get_budget_status args=${JSON.stringify({ proposedAmount })}`);
      return JSON.stringify(ledger.getBudgetSummary(proposedAmount));
    },
    {
      name: "get_budget_status",
      description:
        "Returns monthly INR budget, total spent, and remaining balance. Optionally accepts proposedAmount to check if an extra purchase fits within remaining budget.",
      schema: z.object({
        proposedAmount: z
          .number()
          .positive()
          .finite()
          .optional()
          .describe("Optional proposed INR purchase amount to test against remaining budget."),
      }),
    }
  );

  const addExpense = tool(
    async ({ category, amount }) => {
      const ctx = mutationPermissionStore.getStore();
      const isAuthorized = ctx?.authorizeAddExpense === true;
      console.log(
        `[NandaniExpenseTool] add_expense args=${JSON.stringify({ category, amount })} authorized=${isAuthorized}`
      );
      return JSON.stringify(ledger.addExpense({ category, amount, isAuthorized }));
    },
    {
      name: "add_expense",
      description:
        "Bonus tool: adds a new in-memory expense in INR if explicitly authorized by the user. Changes reset on restart.",
      schema: z.object({
        category: z.string().trim().min(1).describe("Category for the new expense."),
        amount: z.number().positive().finite().describe("Positive finite amount in INR."),
      }),
    }
  );

  return [
    getTotalExpenses,
    getCategoryExpenses,
    getExpenseBreakdown,
    getBudgetStatus,
    addExpense,
  ];
}
