# Assignment 5 — AI Smart Expense Assistant (Nandani)

An Express backend combining an in-memory `ExpenseLedger` (`src/domain/expenseLedger.js`) with a multi-tool LangChain `createAgent()` using `ChatGoogle`.

## Custom Tools

- `get_total_expenses` — Total INR expenditure across all expenses.
- `get_category_expenses` — Total for a specific category, or not-found message for unrecorded categories.
- `get_expense_breakdown` — Category totals sorted descending plus top spending category.
- `get_budget_status` — Budget, total spent, remaining balance, and optional `proposedAmount` shortfall check.
- `add_expense` *(Bonus)* — Validates positive finite INR amounts and enforces `authorizeAddExpense: true` in application logic before mutating in-memory entries.

## Structure

```text
Assignment 5/
├── .env.example
├── .gitignore
├── package.json
├── README.md
├── src/
│   ├── config.js
│   ├── index.js
│   ├── agent/expenseAgent.js
│   ├── controllers/expenseController.js
│   ├── domain/expenseLedger.js
│   ├── middleware/validateExpenseBody.js
│   └── tools/buildExpenseTools.js
└── tests/
    └── verifyExpenses.js
```

## Setup & Usage

1. Install packages:
   ```bash
   npm install
   ```
2. Configure `.env` from `.env.example` (`PORT=3010`, `GEMINI_API_KEY`, `GEMINI_MODEL=gemini-2.5-flash`).
3. Start server:
   ```bash
   npm start
   ```
4. Run verification:
   - Offline ledger, Zod schemas, and multi-tool agent tests:
     ```bash
     npm test
     ```
   - Live Gemini tests:
     ```bash
     npm run test:live
     ```

## API

### `POST /expenses/chat`

Request:
```json
{
  "prompt": "Where am I spending the most money and how much budget is left?"
}
```
Optional field for bonus expense mutation: `"authorizeAddExpense": true`

Response (`200 OK`):
```json
{
  "response": "..."
}
```
