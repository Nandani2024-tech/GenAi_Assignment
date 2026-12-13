# Assignment 6 — AI Shopping Advisor and Market Comparison Agent (Nandani)

An Express backend pairing a `StoreCatalog` domain layer (`src/domain/storeCatalog.js`) and custom Zod tools with `TavilySearch` inside LangChain `createAgent()`.

## Tools

- `search_product` — Internal catalog lookup by name.
- `filter_products` — Filters by category, inclusive `maxPrice`, and optional `minRamGB`, returning stock metadata.
- `check_stock` — Checks internal availability and stock count.
- `calculate_bundle_cost` *(Bonus)* — Computes combined INR cost and checks stock + optional `budgetLimit`.
- `TavilySearch` — External web search reserved for online market comparison requests.

## Structure

```text
Assignment 6/
├── .env.example
├── .gitignore
├── package.json
├── README.md
├── src/
│   ├── config.js
│   ├── index.js
│   ├── agent/shoppingAgent.js
│   ├── controllers/shoppingController.js
│   ├── domain/storeCatalog.js
│   ├── middleware/validateShoppingBody.js
│   └── tools/catalogTools.js
└── tests/
    └── verifyShopping.js
```

## Setup & Usage

1. Install packages:
   ```bash
   npm install
   ```
2. Configure `.env` from `.env.example` (`PORT=3012`, `GEMINI_API_KEY`, `GEMINI_MODEL=gemini-2.5-flash`, `TAVILY_API_KEY`).
3. Start server:
   ```bash
   npm start
   ```
4. Run verification:
   - Offline catalog, Zod schema, and hybrid agent checks:
     ```bash
     npm test
     ```
   - Live Gemini + Tavily tests:
     ```bash
     npm run test:live
     ```

## API

### `POST /shopping/chat`

Request:
```json
{
  "prompt": "I am a software engineering student looking for a laptop within 60000 with at least 16GB RAM. What should I buy from your store?"
}
```

Response (`200 OK`):
```json
{
  "response": "..."
}
```
