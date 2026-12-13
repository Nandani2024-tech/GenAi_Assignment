const INITIAL_EXPENSES = [
  { id: 1, category: "food", amount: 450 },
  { id: 2, category: "travel", amount: 1200 },
  { id: 3, category: "shopping", amount: 2500 },
  { id: 4, category: "food", amount: 800 },
  { id: 5, category: "entertainment", amount: 1500 },
  { id: 6, category: "travel", amount: 600 },
  { id: 7, category: "food", amount: 950 },
  { id: 8, category: "shopping", amount: 3000 },
  { id: 9, category: "utilities", amount: 1800 },
  { id: 10, category: "entertainment", amount: 700 },
];

const DEFAULT_MONTHLY_BUDGET = 20000;

/**
 * Deterministic INR expense ledger isolating starter data from mutations.
 */
export class ExpenseLedger {
  constructor(seedExpenses = INITIAL_EXPENSES, monthlyBudget = DEFAULT_MONTHLY_BUDGET) {
    this.monthlyBudget = monthlyBudget;
    this.entries = seedExpenses.map((e) => ({ ...e }));
  }

  getTotalExpenditure() {
    const total = this.entries.reduce((acc, row) => acc + row.amount, 0);
    return { currency: "INR", total, count: this.entries.length };
  }

  getCategoryExpenditure(categoryName) {
    if (typeof categoryName !== "string" || !categoryName.trim()) {
      return { found: false, currency: "INR", category: "", total: 0, message: "Blank category provided." };
    }

    const target = categoryName.trim().toLowerCase();
    const matches = this.entries.filter((row) => row.category.toLowerCase() === target);

    if (matches.length === 0) {
      return {
        found: false,
        currency: "INR",
        category: target,
        total: 0,
        message: `No recorded category named '${target}'.`,
      };
    }

    const total = matches.reduce((acc, row) => acc + row.amount, 0);
    return { found: true, currency: "INR", category: target, total, entries: matches.length };
  }

  getCategoryBreakdown() {
    const grouped = new Map();
    for (const row of this.entries) {
      const key = row.category.toLowerCase();
      grouped.set(key, (grouped.get(key) || 0) + row.amount);
    }

    const breakdown = Array.from(grouped.entries())
      .map(([category, amount]) => ({ category, amount }))
      .sort((a, b) => b.amount - a.amount);

    const total = breakdown.reduce((acc, item) => acc + item.amount, 0);
    return {
      currency: "INR",
      total,
      topCategory: breakdown[0] || null,
      categories: breakdown,
    };
  }

  getBudgetSummary(proposedAmount) {
    const { total: totalSpent } = this.getTotalExpenditure();
    const remaining = this.monthlyBudget - totalSpent;

    const summary = {
      currency: "INR",
      monthlyBudget: this.monthlyBudget,
      totalSpent,
      remainingBudget: remaining,
      overBudget: remaining < 0,
    };

    if (proposedAmount !== undefined) {
      const newRemaining = remaining - proposedAmount;
      return {
        ...summary,
        proposedAmount,
        withinBudget: newRemaining >= 0,
        projectedRemaining: newRemaining,
        shortfall: newRemaining < 0 ? Math.abs(newRemaining) : 0,
      };
    }

    return summary;
  }

  addExpense({ category, amount, isAuthorized }) {
    if (isAuthorized !== true) {
      return {
        added: false,
        authorized: false,
        message: "Authorization required: set authorizeAddExpense to true in the API request to modify expenses.",
      };
    }

    if (typeof category !== "string" || !category.trim()) {
      return { added: false, authorized: true, message: "Category must be a non-empty string." };
    }

    if (typeof amount !== "number" || !Number.isFinite(amount) || amount <= 0) {
      return { added: false, authorized: true, message: "Amount must be a positive finite number." };
    }

    const nextId = this.entries.reduce((max, item) => Math.max(max, item.id), 0) + 1;
    const created = { id: nextId, category: category.trim().toLowerCase(), amount };
    this.entries.push(created);

    return {
      added: true,
      authorized: true,
      currency: "INR",
      expense: created,
      budgetStatus: this.getBudgetSummary(),
      persistenceNotice: "Recorded in memory only; changes will reset when the server restarts.",
    };
  }
}
